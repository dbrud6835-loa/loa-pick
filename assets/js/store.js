/* =========================================================================
   로아픽 (LOA PICK) — 데이터 계층
   화면은 이 파일의 LOAStore 만 바라봅니다.
   지금은 localStorage, 나중에는 LOA_CONFIG.apiEndpoint 로 교체하면 됩니다.
   ========================================================================= */
(function () {
  'use strict';

  var CFG = window.LOA_CONFIG;
  var KEY = CFG.storageKey;

  /* ---------- 구글 시트(Apps Script) 연결 ---------- */
  var API = {
    url: function () { return String(CFG.API_URL || CFG.apiEndpoint || '').trim(); },
    token: function () { return String(CFG.API_TOKEN || '').trim(); },
    on: function () { return CFG.dataMode === 'api' && !!API.url(); }
  };
  // 관리자 화면 배지에 그대로 표시됩니다.
  var apiStatus = { mode: API.on() ? 'api-pending' : 'local', lastSync: null, error: null };

  function query(params) {
    return Object.keys(params).map(function (k) {
      return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]);
    }).join('&');
  }

  // Apps Script 는 CORS 헤더를 주지 않으므로 읽기는 JSONP 로 받습니다.
  var jsonpSeq = 0;
  function jsonp(params) {
    return new Promise(function (resolve, reject) {
      var cb = 'loaJsonp_' + (++jsonpSeq) + '_' + Date.now().toString(36);
      var script = document.createElement('script');
      var timer = setTimeout(function () { cleanup(); reject(new Error('응답 시간 초과')); }, 15000);
      function cleanup() {
        clearTimeout(timer);
        try { delete window[cb]; } catch (e) { window[cb] = undefined; }
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[cb] = function (data) { cleanup(); resolve(data); };
      script.onerror = function () { cleanup(); reject(new Error('API에 연결할 수 없습니다')); };
      script.src = API.url() + (API.url().indexOf('?') >= 0 ? '&' : '?') +
        query(Object.assign({}, params, { callback: cb, token: API.token() }));
      document.head.appendChild(script);
    });
  }

  // 쓰기는 전송만 보장하면 되므로 text/plain + no-cors 로 보냅니다(프리플라이트 없음).
  function apiPost(payload) {
    if (!API.on()) return Promise.resolve(false);
    var body = JSON.stringify(Object.assign({ token: API.token() }, payload));
    try {
      return fetch(API.url(), {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: body,
        keepalive: true
      }).then(function () { return true; }).catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  // 시트 전체(캠페인·파트너·클릭·신청)를 받아와 로컬 캐시에 반영합니다.
  function syncFromApi() {
    if (!API.on()) { apiStatus.mode = 'local'; return Promise.resolve(false); }
    return jsonp({ action: 'snapshot' }).then(function (res) {
      if (!res || res.ok === false) throw new Error((res && res.error) || 'API 응답 오류');
      var s = load();
      if (Array.isArray(res.campaigns)) s.campaigns = res.campaigns;
      if (Array.isArray(res.courses)) s.courses = res.courses;
      if (Array.isArray(res.refs)) s.refs = res.refs;
      if (Array.isArray(res.leads)) s.leads = res.leads;
      if (Array.isArray(res.clicks)) s.clicks = res.clicks;
      s.syncedAt = new Date().toISOString();
      save();
      apiStatus.mode = 'api';
      apiStatus.lastSync = s.syncedAt;
      apiStatus.error = null;
      return true;
    }).catch(function (err) {
      apiStatus.mode = 'api-error';
      apiStatus.error = String((err && err.message) || err);
      return false;
    });
  }

  /* ---------- 유틸 ---------- */
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function ymdhm(d) {
    return ymd(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  // 시드 고정 난수 (데모 지표가 새로고침마다 바뀌지 않도록)
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /* ---------- 기본 캠페인 ---------- */
  var DEFAULT_CAMPAIGNS = [
    {
      id: 'pickle-free',
      name: '피클로 수익화하기 무료 특강',
      short: 'AI 피클 하나로 수익 파이프라인 만들기',
      type: 'form',
      category: '무료 특강',
      payout: 15000,
      payoutNote: '신청 1건당',
      status: 'on',
      description: 'AI 비서 피클을 활용해 콘텐츠·제휴·판매 수익을 동시에 만드는 90분 라이브 특강. 신청만 하면 참여 완료로 집계됩니다.',
      hero: {
        badge: '1월 특강 · 무료 신청',
        title: '피클 하나로 시작하는<br><span class="accent">월 수익 파이프라인</span>',
        sub: '매일 쓰는 AI 비서를 \'돈이 되는 구조\'로 바꾸는 방법. 기획부터 제휴 링크, 자동화까지 90분에 정리합니다.',
        meta: [
          { k: '일시', v: '1월 12일 (화) 21:00' },
          { k: '진행', v: '온라인 라이브 90분' },
          { k: '참가비', v: '무료 (정원 100명)' }
        ],
        points: []
      },
      curriculum: [
        { t: '수익화의 지도', d: '콘텐츠 · 제휴 · 판매, 어디서 돈이 새는지 3분 만에 진단' },
        { t: '피클에게 일 맡기는 법', d: '기획·제작·발행을 대신 시키는 지시문 구조와 체크리스트' },
        { t: '제휴 링크 수익 구조', d: 'CPA · 쿠팡파트너스 · 디비센스, 단가와 승인율로 고르는 기준' },
        { t: '첫 30일 실행 로드맵', d: '오늘 밤 바로 시작하는 1주차~4주차 액션 플랜' }
      ],
      notice: '신청 시 입력하신 연락처로 특강 안내 문자가 발송됩니다. 참여 링크는 특강 1시간 전에 문자로 보내드립니다.'
    },
    {
      id: 'jeil',
      name: '제일법무사 개인회생 무료 상담',
      short: '채무 2,000만 원 이상 · 무료 상담',
      type: 'link',
      category: '법률',
      payout: 40000,
      payoutNote: '상담 승인 1건당',
      status: 'on',
      target: 'https://gadnlqwy.adpt.kr',
      description: '개인회생 전문 법무사 무료 상담. 상담 완료 기준 건당 40,000원 정산 (승인율 약 78%).',
      hero: {
        badge: '제휴 캠페인 · 무료 상담',
        title: '감당하기 힘든 채무,<br><span class="accent">개인회생</span>으로 정리',
        sub: '채무 2,000만 원 이상이라면 무료로 상담받고 회생 가능 여부를 확인해 보세요. 상담은 비용이 들지 않습니다.',
        meta: [
          { k: '상담 비용', v: '무료' },
          { k: '대상', v: '채무 2,000만 원 이상' },
          { k: '진행', v: '전화 상담 · 평일 24시간' }
        ],
        points: [
          '개인회생 · 파산 전문 법무사가 직접 상담',
          '상담만으로도 회생 가능성과 예상 탕감액 확인',
          '개인정보는 상담 목적으로만 사용'
        ]
      },
      notice: '본 페이지는 제휴 캠페인 안내 페이지입니다. 상담 신청 시 제휴 파트너를 통해 연결됩니다.'
    },
    {
      id: 'visang',
      name: '비상교육 온리원 초등 10일 체험',
      short: '초1~초6 스마트학습기 10일 체험 · 대여',
      type: 'link',
      category: '교육',
      payout: 45000,
      payoutNote: '상담 승인 1건당',
      status: 'on',
      target: 'https://kednnbbd.adpt.kr',
      description: '초등학생(초1~초6) 자녀 학부모 대상 온리원 스마트 학습기기 10일 체험 신청. 상담 승인 시 건당 45,000원 정산 (승인율 약 70%, 10일 후 자동승인).',
      hero: {
        badge: '제휴 캠페인 · 초등 교육',
        title: '까먹지 않는 진짜 공부,<br><span class="accent">온리원 초등</span> 10일 체험',
        sub: '초1~초6 자녀를 위한 스마트 학습기기 10일 체험·대여를 신청해 보세요. 신규 회원 가구당 1회 참여 가능합니다.',
        meta: [
          { k: '체험 기간', v: '10일 체험 · 대여' },
          { k: '대상', v: '초1 ~ 초6 학부모' },
          { k: '승인', v: '평균 70% · 10일 후 자동승인' }
        ],
        points: [
          '초등 전 과목 스마트 학습기기 10일 체험',
          '온리원 체험 경험이 없는 신규 회원 대상',
          '사전검수(adpot633) 완료 매체에서만 집행'
        ]
      },
      notice: '본 페이지는 제휴 캠페인 안내 페이지입니다. 상담 신청 시 제휴 파트너를 통해 연결됩니다.'
    },
    {
      id: 'coway',
      name: '코웨이 정수기 렌털',
      short: '설치 무료 · 관리까지 한 번에',
      type: 'link',
      category: '렌탈',
      payout: 20000,
      payoutNote: '계약 승인 1건당',
      status: 'on',
      target: 'https://y184mp4epb.sens.kr',
      description: '정수기 렌털 상담 신청 캠페인. 승인율 약 54%, 주중 모집.',
      hero: {
        badge: '제휴 캠페인 · 렌털',
        title: '설치비 0원,<br><span class="accent">코웨이</span> 정수기 렌털',
        sub: '우리 집 수질과 인원에 맞는 모델을 무료로 상담받아 보세요. 방문 상담 후 결정해도 비용은 들지 않습니다.',
        meta: [
          { k: '설치비', v: '무료' },
          { k: '관리', v: '정기 방문 관리 포함' },
          { k: '상담', v: '무료 방문 상담' }
        ],
        points: [
          '집 구조와 인원에 맞춘 모델 추천',
          '렌털료 · 약정 조건을 상담 자리에서 비교',
          '상담 신청만으로 계약이 되지 않습니다'
        ]
      },
      notice: '본 페이지는 제휴 캠페인 안내 페이지입니다. 상담 신청 시 제휴 파트너를 통해 연결됩니다.'
    },
    {
      id: 'isabang',
      name: '[당근] 서경석의 이사방',
      short: '포장이사 무료 방문견적',
      type: 'link',
      category: '이사',
      payout: 20000,
      payoutNote: '상담 완료 1건당',
      status: 'off',
      target: 'https://u3s6s91eyl.sens.kr',
      description: '당근 전용 이사 상담 캠페인. 현재 비수기로 OFF 상태.',
      hero: {
        badge: '제휴 캠페인 · 이사',
        title: '포장이사,<br><span class="accent">우수지점 2곳</span> 무료 견적',
        sub: '전국 주요 지역 포장이사 무료 방문견적. 상담 후 계약하지 않아도 비용은 들지 않습니다.',
        meta: [
          { k: '견적', v: '무료 방문견적' },
          { k: '지역', v: '전국 주요 지역' },
          { k: '진행', v: '평일 100건 · 주말 50건' }
        ],
        points: [
          '검증된 우수지점 2곳만 비교 견적',
          '방문견적 후 계약 여부는 자유',
          '상담 완료 시 파트너에게 수수료 정산'
        ]
      },
      notice: '본 페이지는 제휴 캠페인 안내 페이지입니다.'
    },
    {
      id: 'coupang',
      name: '쿠팡 추천템 큐레이션',
      short: '잘 팔리는 상품만 골라 담은 링크',
      type: 'link',
      category: '쇼핑',
      payout: 3000,
      payoutNote: '구매 1건당 (약 3%)',
      status: 'on',
      target: 'https://partners.coupang.com',
      description: '쿠팡파트너스 추천 상품 모음. 구매 금액의 약 3%가 수수료로 정산됩니다(예상 단가 3,000원 기준).',
      hero: {
        badge: '제휴 캠페인 · 쇼핑',
        title: '매일 쓰는 물건,<br><span class="accent">잘 팔리는 것만</span> 골랐습니다',
        sub: '리뷰 · 판매량 기준으로 직접 골라 담은 생활 추천템. 링크를 통해 구매하면 파트너 수수료가 정산됩니다.',
        meta: [
          { k: '구성', v: '생활 · 주방 · 디지털' },
          { k: '수수료', v: '구매액의 약 3%' },
          { k: '구매', v: '쿠팡 앱 · 웹' }
        ],
        points: [
          '리뷰 1,000개 이상 상품만 선별',
          '가격 변동은 쿠팡 기준 그대로',
          '구매하지 않아도 둘러보기 무료'
        ]
      },
      notice: '이 페이지는 쿠팡파트너스 제휴 활동의 일환으로 수수료를 받을 수 있습니다.'
    }
  ];

  var DEFAULT_REFS = [
    { code: 's01', name: '김종길', count: 38, amount: 5240000 },
    { code: 's02', name: '이수빈', count: 6, amount: 1720000 },
    { code: 's03', name: '정지연', count: 5, amount: 1500000 },
    { code: 's04', name: '이지은', count: 4, amount: 1200000 },
    { code: 's05', name: '장은아', count: 5, amount: 940000 },
    { code: 's06', name: '황익재', count: 5, amount: 940000 },
    { code: 's07', name: '강민기', count: 3, amount: 900000 },
    { code: 's08', name: '김소형', count: 3, amount: 900000 },
    { code: 's09', name: '박진영', count: 3, amount: 900000 },
    { code: 's10', name: '유정민', count: 3, amount: 900000 },
    { code: 's11', name: '황유경', count: 3, amount: 900000 },
    { code: 's12', name: '양윤호', count: 2, amount: 800000 },
    { code: 's13', name: '이재직', count: 2, amount: 600000 },
    { code: 's14', name: '황규택', count: 2, amount: 600000 },
    { code: 's15', name: '정지혜', count: 2, amount: 320000 },
    { code: 's16', name: '권준영', count: 1, amount: 300000 },
    { code: 's17', name: '전종민', count: 2, amount: 40000 },
    { code: 's18', name: '최헌아', count: 2, amount: 40000 },
    { code: 's19', name: '김보라', count: 1, amount: 20000 },
    { code: 's20', name: '이원희', count: 1, amount: 20000 },
    { code: 's21', name: '박민정', count: 2, amount: 40000 }
  ];

  var DEFAULT_COURSES = [
    { id: 'crs_1', name: '피클로 수익화하기 1기', authCode: '' },
    { id: 'crs_2', name: '피클로 수익화하기 2기', authCode: '' },
    { id: 'crs_3', name: '스레드 · 블로그 실전반 1기', authCode: '' }
  ];

  function maskMid(name) {
    var s = String(name || '').trim();
    if (s.length <= 1) return s;
    if (s.length === 2) return s[0] + '*';
    return s[0] + '*' + s.slice(2);
  }

  /* 11월(88건 · 69,314,000원 · 수수료 16,320,000원) · 12월(7건 · 16,970,000원 · 수수료 2,500,000원) — 전체 21명 · 95건 · 86,284,000원 · 18,820,000원 */
  var PERF_ITEMS = [
    // 11월: 오날 AI커머스 1기 (11건 · 매출 11,000,000원 · 수수료 3,300,000원)
    { code: 's09', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['권*영','정*연','이*은'] },
    { code: 's10', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['임*군','전*수','김*형'] },
    { code: 's11', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['강*기','장*아','김*명'] },
    { code: 's14', m: 11, count: 2, sale: 1000000, fee: 300000, buyers: ['이*직','이*희'] },
    // 11월: 동동쌤 5건 (김종길 차액 3,800,000 포함 → 매출 18,750,000원 · 수수료 1,500,000원)
    { code: 's01', m: 11, count: 5, sale: 2990000, firstExtraSale: 3800000, fee: 300000, buyers: ['장*아','박*영','김*화','허*수','이*직'] },
    // 12월: 동동쌤 3건 (매출 8,970,000원 · 수수료 900,000원) + 오토윙 3기 4건 (매출 8,000,000원 · 수수료 1,600,000원)
    { code: 's01', m: 12, count: 3, sale: 2990000, fee: 300000, buyers: ['구*은','김*','최*숙'] },
    { code: 's02', m: 12, count: 2, sale: 2000000, fee: 400000, buyers: ['고*일','문*헌'] },
    { code: 's12', m: 12, count: 2, sale: 2000000, fee: 400000, buyers: ['김*경','민*훈'] },
    // 11월 AI커머스 2기 (36건 · 매출 36,000,000원 · 수수료 10,800,000원)
    { code: 's01', m: 11, count: 8, sale: 1000000, fee: 300000, buyers: ['김*민','박*수','이*진','최*영','정*아','강*호','윤*희','조*훈'] },
    { code: 's02', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['오*배','손*호','안*선'] },
    { code: 's03', m: 11, count: 5, sale: 1000000, fee: 300000, buyers: ['이*연','용*진','배*진','정*리','김*우'] },
    { code: 's04', m: 11, count: 4, sale: 1000000, fee: 300000, buyers: ['김*범','전*준','윤*란','디**랩'] },
    { code: 's05', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['정*혜','황*재','이*빈'] },
    { code: 's06', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['윤*홍','신*은','유*윤'] },
    { code: 's07', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['큐**브','박*표','양*호'] },
    { code: 's08', m: 11, count: 3, sale: 1000000, fee: 300000, buyers: ['손*민','이*준','컬***브'] },
    { code: 's13', m: 11, count: 2, sale: 1000000, fee: 300000, buyers: ['이*영','전*현'] },
    { code: 's15', m: 11, count: 1, sale: 1000000, fee: 300000, buyers: ['박*윤'] },
    { code: 's16', m: 11, count: 1, sale: 1000000, fee: 300000, buyers: ['신*호'] },
    // 11월 쇼디 (36건 · 매출 3,564,000원 · 수수료 720,000원)
    { code: 's01', m: 11, count: 22, sale: 99000, fee: 20000, buyers: ['바******아','정*인','마*연','로*스','정***인','트***몰','이*광','전*현','세***롱','김*현','윤*******)','와*템','장*훈','용*진','조*호','하*민','조*일','서*나','어*원','유*윤','강*기','강*기'] },
    { code: 's02', m: 11, count: 1, sale: 99000, fee: 20000, buyers: ['이*빈'] },
    { code: 's05', m: 11, count: 2, sale: 99000, fee: 20000, buyers: ['장*아','김*은'] },
    { code: 's06', m: 11, count: 2, sale: 99000, fee: 20000, buyers: ['이*표','안*선'] },
    { code: 's15', m: 11, count: 1, sale: 99000, fee: 20000, buyers: ['정*혜'] },
    { code: 's17', m: 11, count: 2, sale: 99000, fee: 20000, buyers: ['손*린','김*환'] },
    { code: 's18', m: 11, count: 2, sale: 99000, fee: 20000, buyers: ['김*훈','큐**브'] },
    { code: 's19', m: 11, count: 1, sale: 99000, fee: 20000, buyers: ['김*라'] },
    { code: 's20', m: 11, count: 1, sale: 99000, fee: 20000, buyers: ['이*희'] },
    { code: 's21', m: 11, count: 2, sale: 99000, fee: 20000, buyers: ['최*영','김*형'] }
  ];

  /* ---------- 데모 데이터 생성 ---------- */
  function buildStudentPerf(campaigns) {
    var rnd = mulberry32(20261201);
    var clicks = [];
    var leads = [];
    var onCamps = campaigns.filter(function (x) { return x.status === 'on'; });
    if (!onCamps.length) onCamps = campaigns;

    var leadIdx = 0;
    PERF_ITEMS.forEach(function (it, idx) {
      var monthIdx = it.m - 1;
      var clickN = it.count * 6 + Math.floor(rnd() * 5);
      for (var c = 0; c < clickN; c++) {
        var day = it.m === 12 ? 1 : (5 + Math.floor(rnd() * 23));
        var ct = new Date(2026, monthIdx, day, 9 + Math.floor(rnd() * 13), Math.floor(rnd() * 60), 0);
        var cmp = onCamps[(c + idx) % onCamps.length];
        clicks.push({
          id: uid('clk'),
          campaign: cmp ? cmp.id : 'pickle-free',
          ref: it.code,
          ts: ct.toISOString(),
          device: rnd() > 0.3 ? 'mobile' : 'desktop'
        });
      }
      for (var i = 0; i < it.count; i++) {
        var lday = it.m === 12 ? 1 : (5 + Math.floor(rnd() * 23));
        var lt = new Date(2026, monthIdx, lday, 10 + Math.floor(rnd() * 12), Math.floor(rnd() * 60), 0);
        var lcmp = onCamps[(i + idx) % onCamps.length];
        var bname = (it.buyers && it.buyers[i]) || '수강*';
        leads.push({
          id: uid('lead'),
          no: 'LOA-26' + String(it.m) + String(100 + leadIdx),
          campaign: lcmp ? lcmp.id : 'pickle-free',
          ref: it.code,
          name: bname,
          phone: '010-****-****',
          consent: true,
          status: '결제완료',
          payout: it.fee,
          saleAmount: it.sale + (i === 0 && it.firstExtraSale ? it.firstExtraSale : 0),
          ts: lt.toISOString(),
          source: 'partner-link'
        });
        leadIdx++;
      }
    });
    clicks.sort(function (a, b) { return a.ts < b.ts ? -1 : 1; });
    leads.sort(function (a, b) { return a.ts < b.ts ? -1 : 1; });
    return { clicks: clicks, leads: leads };
  }

  function buildSeed() {
    var campaigns = JSON.parse(JSON.stringify(DEFAULT_CAMPAIGNS));
    var perf = buildStudentPerf(campaigns);
    return {
      version: 6,
      campaigns: campaigns,
      courses: JSON.parse(JSON.stringify(DEFAULT_COURSES)),
      refs: DEFAULT_REFS.slice(),
      clicks: perf.clicks,
      leads: perf.leads,
      createdAt: new Date().toISOString(),
      seeded: true
    };
  }

  /* ---------- 상태 ---------- */
  var state = null;

  function load() {
    if (state) return state;
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; }
    if (raw) {
      try { state = JSON.parse(raw); } catch (e) { state = null; }
    }
    if (!state || !state.campaigns) {
      state = CFG.seedDemoData ? buildSeed() : {
        version: 6, campaigns: JSON.parse(JSON.stringify(DEFAULT_CAMPAIGNS)),
        courses: JSON.parse(JSON.stringify(DEFAULT_COURSES)),
        refs: DEFAULT_REFS.slice(), clicks: [], leads: [], createdAt: new Date().toISOString()
      };
      save();
    } else if (!state.version || state.version < 6) {
      // 사용자가 만든 campaigns는 유지하고, 파트너 실적/판매금액/강의목록 최신화
      var perf = buildStudentPerf(state.campaigns);
      state.refs = (state.refs && state.refs.length > DEFAULT_REFS.length) ? state.refs : DEFAULT_REFS.slice();
      state.courses = state.courses || JSON.parse(JSON.stringify(DEFAULT_COURSES));
      state.clicks = perf.clicks;
      state.leads = perf.leads;
      state.version = 6;
      save();
    }
    return state;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 사파리 프라이빗 모드 등 */ }
    // 추후: CFG.dataMode === 'api' 이면 fetch(CFG.apiEndpoint, {method:'POST', ...})
  }
  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = null;
    return load();
  }

  /* ---------- 조회 ---------- */
  function getCampaigns(onlyOn) {
    var list = load().campaigns.slice();
    if (onlyOn === 'visible') list = list.filter(function (c) { return c.status === 'on' || !!c.showWhenOff; });
    else if (onlyOn) list = list.filter(function (c) { return c.status === 'on'; });
    // 판매 중(status 'on') 캠페인을 앞으로, 마감('off' 등)은 뒤로.
    // 같은 상태 안에서는 원래 순서를 그대로 두도록 인덱스를 함께 비교합니다(안정 정렬).
    return list.map(function (c, i) { return { c: c, i: i }; }).sort(function (a, b) {
      var ra = a.c.status === 'on' ? 1 : 0;
      var rb = b.c.status === 'on' ? 1 : 0;
      return (rb - ra) || (a.i - b.i);
    }).map(function (x) { return x.c; });
  }
  function getCampaign(id) {
    return load().campaigns.filter(function (c) { return c.id === id; })[0] || null;
  }
  function getRefs() { return load().refs.slice(); }
  function getClicks(f) {
    f = f || {};
    return load().clicks.filter(function (c) {
      if (f.campaign && f.campaign !== 'all' && c.campaign !== f.campaign) return false;
      if (f.ref && f.ref !== 'all' && c.ref !== f.ref) return false;
      if (f.month && String(c.ts || '').slice(0, 7) !== f.month) return false;
      if (f.since && new Date(c.ts) < f.since) return false;
      return true;
    });
  }
  function getLeads(f) {
    f = f || {};
    return load().leads.filter(function (l) {
      if (f.campaign && f.campaign !== 'all' && l.campaign !== f.campaign) return false;
      if (f.ref && f.ref !== 'all' && l.ref !== f.ref) return false;
      if (f.month && String(l.ts || '').slice(0, 7) !== f.month) return false;
      if (f.since && new Date(l.ts) < f.since) return false;
      return true;
    }).sort(function (a, b) { return a.ts < b.ts ? 1 : -1; });
  }

  /* ---------- 기록 ---------- */
  function trackClick(campaignId, ref) {
    var s = load();
    var entry = {
      id: uid('clk'),
      campaign: campaignId,
      ref: ref || 'direct',
      ts: new Date().toISOString(),
      device: /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'mobile' : 'desktop'
    };
    s.clicks.push(entry);
    save();
    apiPost({ type: 'click', click: entry });
    return s.clicks.length;
  }

  function addLead(data) {
    var s = load();
    var lead = {
      id: uid('lead'),
      no: CFG.leadPrefix + '-' + ymd(new Date()).replace(/-/g, '').slice(2) + '-' + String(1000 + s.leads.length + 1),
      campaign: data.campaign,
      ref: data.ref || 'direct',
      name: data.name,
      phone: data.phone,
      consent: !!data.consent,
      status: '신규',
      ts: new Date().toISOString(),
      source: 'form'
    };
    s.leads.push(lead);
    save();
    apiPost({ type: 'lead', lead: lead });
    return lead;
  }

  function updateLead(id, patch) {
    var s = load();
    s.leads.forEach(function (l) { if (l.id === id) { for (var k in patch) l[k] = patch[k]; } });
    save();
    apiPost({ type: 'leadStatus', id: id, patch: patch });
  }

  function upsertCampaign(data) {
    var s = load();
    if (data.id && getCampaign(data.id)) {
      s.campaigns.forEach(function (c) {
        if (c.id === data.id) { for (var k in data) c[k] = data[k]; }
      });
    } else {
      var id = data.id || ('c' + Date.now().toString(36));
      var base = DEFAULT_CAMPAIGNS[0];
      s.campaigns.push(Object.assign({}, {
        id: id, status: 'on', payoutNote: '전환 1건당',
        hero: { badge: '제휴 캠페인', title: data.name, sub: data.short || '', meta: [], points: [] },
        notice: '본 페이지는 제휴 캠페인 안내 페이지입니다.'
      }, data, { id: id }));
    }
    save();
    apiPost({ type: 'campaignSave', campaign: getCampaign(data.id || id) });
  }

  function toggleCampaign(id) {
    var s = load();
    var c = null;
    s.campaigns.forEach(function (x) { if (x.id === id) { x.status = x.status === 'on' ? 'off' : 'on'; c = x; } });
    save();
    if (c) apiPost({ type: 'campaignSave', campaign: c });
    return c;
  }

  function toggleOffVisibility(id) {
    var s = load();
    var c = null;
    s.campaigns.forEach(function (x) { if (x.id === id) { x.showWhenOff = !x.showWhenOff; c = x; } });
    save();
    if (c) apiPost({ type: 'campaignSave', campaign: c });
    return c;
  }

  function deleteCampaign(id) {
    var s = load();
    s.campaigns = s.campaigns.filter(function (x) { return x.id !== id; });
    save();
    apiPost({ type: 'campaignDelete', id: id });
  }

  /* ---------- 집계 ---------- */
  function stats(f) {
    var clicks = getClicks(f);
    var leads = getLeads(f);
    var revenue = 0;
    var salesAmount = 0;
    leads.forEach(function (l) {
      if (l.payout != null) {
        revenue += Number(l.payout) || 0;
      } else {
        var c = getCampaign(l.campaign);
        if (c) revenue += Number(c.payout) || 0;
      }
      salesAmount += Number(l.saleAmount || l.payout || 0);
    });
    return {
      clicks: clicks.length,
      leads: leads.length,
      cvr: clicks.length ? (leads.length / clicks.length) * 100 : 0,
      revenue: revenue,
      salesAmount: salesAmount,
      activeCampaigns: getCampaigns(true).length
    };
  }

  function statsByRef(f) {
    var refs = {};
    function ensure(code) {
      if (!refs[code]) refs[code] = { ref: code, clicks: 0, leads: 0, revenue: 0 };
      return refs[code];
    }
    getClicks(f).forEach(function (c) { ensure(c.ref).clicks++; });
    getLeads(f).forEach(function (l) {
      var row = ensure(l.ref);
      row.leads++;
      if (l.payout != null) {
        row.revenue += Number(l.payout) || 0;
      } else {
        var c = getCampaign(l.campaign);
        if (c) row.revenue += Number(c.payout) || 0;
      }
    });
    return Object.keys(refs).map(function (k) {
      var r = refs[k];
      r.cvr = r.clicks ? (r.leads / r.clicks) * 100 : 0;
      return r;
    }).sort(function (a, b) { return (b.revenue - a.revenue) || (b.leads - a.leads); });
  }

  function statsByCampaign(f) {
    return getCampaigns().map(function (c) {
      var ff = Object.assign({}, f, { campaign: c.id });
      var s = stats(ff);
      return Object.assign({ campaign: c }, s);
    }).sort(function (a, b) { return b.clicks - a.clicks; });
  }

  function getCourses() {
    var s = load();
    if (!s.courses) { s.courses = JSON.parse(JSON.stringify(DEFAULT_COURSES)); save(); }
    return s.courses.slice();
  }
  function upsertCourse(c) {
    var s = load();
    s.courses = s.courses || [];
    var idx = -1;
    s.courses.forEach(function (x, i) { if (x.id === c.id) idx = i; });
    if (idx >= 0) s.courses[idx] = c;
    else s.courses.push(c);
    save();
    apiPost({ type: 'courseSave', course: c });
    return c;
  }
  function deleteCourse(id) {
    var s = load();
    s.courses = (s.courses || []).filter(function (x) { return x.id !== id; });
    save();
    apiPost({ type: 'courseDelete', id: id });
  }
  function registerPartner(input) {
    var s = load();
    var courses = getCourses();
    var crs = courses.filter(function (x) { return x.id === input.courseId; })[0];
    if (!crs) return { ok: false, error: '수강하신 강의·기수를 선택해 주세요.' };
    if (crs.authCode && String(input.authCode || '').trim().toLowerCase() !== String(crs.authCode).trim().toLowerCase()) {
      return { ok: false, error: '수강생 인증코드가 일치하지 않습니다. 강의실 공지를 확인해 주세요.' };
    }
    var code = String(input.preferredCode || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (code) {
      var exists = s.refs.some(function (r) { return r.code === code; });
      if (exists) return { ok: false, error: '이미 사용 중인 코드입니다. 다른 코드를 입력하거나 비워 두세요.' };
    } else {
      code = 's' + String(s.refs.length + 1);
      while (s.refs.some(function (r) { return r.code === code; })) {
        code = 's' + String(Math.floor(100 + Math.random() * 900));
      }
    }
    var partner = {
      code: code,
      name: String(input.name || '').trim(),
      phone: String(input.phone || '').trim(),
      bank: String(input.bank || '').trim(),
      account: String(input.account || '').trim(),
      courseId: crs.id,
      courseName: crs.name,
      joinedAt: new Date().toISOString()
    };
    s.refs.push(partner);
    save();
    apiPost({ type: 'partnerRegister', partner: partner });
    return { ok: true, partner: partner };
  }

  function refName(code) {
    var r = getRefs().filter(function (x) { return x.code === code; })[0];
    return r ? r.name : code;
  }

  /* ---------- CSV ---------- */
  function leadsToCSV(list) {
    var head = ['접수번호', '접수일시', '캠페인', '유입경로(파트너)', '이름', '연락처', '동의', '상태'];
    var rows = list.map(function (l) {
      var c = getCampaign(l.campaign);
      return [
        l.no, ymdhm(new Date(l.ts)), c ? c.name : l.campaign, l.ref,
        l.name, l.phone, l.consent ? 'Y' : 'N', l.status
      ].map(function (v) {
        return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      }).join(',');
    });
    return '\uFEFF' + head.join(',') + '\n' + rows.join('\n');
  }

  function clicksToCSV(list) {
    var head = ['일시', '캠페인', '유입경로(파트너)', '기기'];
    var rows = list.map(function (c) {
      var cp = getCampaign(c.campaign);
      return [ymdhm(new Date(c.ts)), cp ? cp.name : c.campaign, c.ref, c.device === 'mobile' ? '모바일' : 'PC']
        .map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(',');
    });
    return '\uFEFF' + head.join(',') + '\n' + rows.join('\n');
  }

  window.LOAStore = {
    load: load, save: save, reset: reset,
    getCampaigns: getCampaigns, getCampaign: getCampaign, getRefs: getRefs,
    getCourses: getCourses, upsertCourse: upsertCourse, deleteCourse: deleteCourse, registerPartner: registerPartner,
    getClicks: getClicks, getLeads: getLeads,
    trackClick: trackClick, addLead: addLead, updateLead: updateLead,
    upsertCampaign: upsertCampaign, toggleCampaign: toggleCampaign, toggleOffVisibility: toggleOffVisibility, deleteCampaign: deleteCampaign,
    stats: stats, statsByRef: statsByRef, statsByCampaign: statsByCampaign, refName: refName,
    leadsToCSV: leadsToCSV, clicksToCSV: clicksToCSV,
    ymdhm: ymdhm, ymd: ymd, uid: uid,
    syncFromApi: syncFromApi, isApi: API.on, apiStatus: function () { return apiStatus; }
  };
})();
