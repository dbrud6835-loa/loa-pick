/* =========================================================================
   로아픽 (LOA PICK) — 화면 (라우터 + 3개 뷰)
   #/partner  파트너 링크 발급기
   #/admin    관리자 대시보드
   그 외       방문자 캠페인 랜딩 (?c=캠페인ID&ref=마케터코드)
   ========================================================================= */
(function () {
  'use strict';

  var S = window.LOAStore;
  var CFG = window.LOA_CONFIG;
  var app = document.getElementById('app');
  var toastEl = document.getElementById('toast');
  var modalRoot = document.getElementById('modal-root');
  var toastTimer = null;

  /* ---------------- 공통 유틸 ---------------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { return (Number(n) || 0).toLocaleString('ko-KR') + '원'; }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function num(n) { return (Number(n) || 0).toLocaleString('ko-KR'); }
  function pct(n) { return (Number(n) || 0).toFixed(1) + '%'; }
  function params() {
    var p = {};
    var q = window.location.search.replace(/^\?/, '');
    if (!q) return p;
    q.split('&').forEach(function (kv) {
      var i = kv.indexOf('=');
      var k = decodeURIComponent(i < 0 ? kv : kv.slice(0, i));
      var v = decodeURIComponent((i < 0 ? '' : kv.slice(i + 1)).replace(/\+/g, ' '));
      if (k) p[k] = v;
    });
    return p;
  }
  function baseUrl() {
    // 배포 후에는 실제 접속 도메인이 그대로 링크가 됩니다.
    // 데모/스크린샷에서 도메인을 바꿔 보여줄 때만 window.LOA_PUBLIC_BASE 를 지정하세요.
    var base = window.LOA_PUBLIC_BASE
      ? String(window.LOA_PUBLIC_BASE)
      : window.location.href.split('#')[0].split('?')[0];
    base = base.replace(/index\.html?$/i, '');
    if (!/\/$/.test(base)) base += '/';
    return base;
  }
  function campaignLink(id, ref) {
    return baseUrl() + '?c=' + encodeURIComponent(id) + '&ref=' + encodeURIComponent(ref || 'kim');
  }
  function refParam(v) {
    return encodeURIComponent(v || '');
  }
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2400);
  }
  function copy(text) {
    function done() { toast('링크가 복사되었습니다'); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(function () { legacyCopy(text) && done(); });
    } else {
      legacyCopy(text) && done();
    }
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function download(filename, text) {
    var blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    toast(filename + ' 다운로드 완료');
  }
  function icon(name, cls) {
    var paths = {
      copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M6 15H5.5A1.5 1.5 0 0 1 4 13.5v-8A1.5 1.5 0 0 1 5.5 4h8A1.5 1.5 0 0 1 15 5.5V6"/>',
      external: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/>',
      check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
      arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
      eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
      plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
      close: '<path d="M6 6l12 12"/><path d="M18 6 6 18"/>',
      users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 19c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.5a3 3 0 0 1 0 5.8"/><path d="M18 19c0-2.4-1-4.2-2.6-5.1"/>',
      click: '<path d="M9 4.5 18 9.5l-3.7 1.3L17 17l-2.4 1.4-2.7-6.1L8.5 15Z"/>',
      chart: '<path d="M4 20V10"/><path d="M10 20V4"/><path d="M16 20v-7"/><path d="M22 20H2"/>',
      link: '<path d="M10 13.5a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1.2 1.2"/><path d="M14 10.5a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1.2-1.2"/>',
      form: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8.5h8"/><path d="M8 12.5h8"/><path d="M8 16.5h4"/>',
      shield: '<path d="M12 3.5 19 6v5.5c0 4.2-2.9 7.5-7 9-4.1-1.5-7-4.8-7-9V6Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
      lock: '<rect x="4.5" y="10" width="15" height="10.5" rx="2.6"/><path d="M8 10V7.6a4 4 0 0 1 8 0V10"/>',
      reset: '<path d="M4 5v5h5"/><path d="M4.6 10a8 8 0 1 1 .6 6"/>',
      down: '<path d="M12 4v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/>',
      logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
      spark: '<path d="M12 3.5 13.9 9l5.6 1.9-5.6 1.9L12 18.5l-1.9-5.7L4.5 11 10.1 9Z"/><path d="M18.5 4v3"/><path d="M17 5.5h3"/>'
    };
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (paths[name] || '') + '</svg>';
  }
  var brandMark = '<span class="mark mark-avatar" aria-hidden="true">' +
    '<img src="assets/img/loa-avatar.png" alt="" width="36" height="36">' +
    '<i class="mark-online"></i></span>';

  function navHtml(active, ref) {
    var q = ref ? '?ref=' + refParam(ref) : '';
    return '' +
      '<header class="topbar">' +
        '<div class="wrap topbar-inner">' +
          '<a class="brand" href="' + baseUrl() + '">' + brandMark +
            '<span class="brand-name">로아픽<span class="brand-light">LOA PICK</span></span>' +
          '</a>' +
          '<nav class="nav" aria-label="주요 메뉴">' +
            '<a class="nav-cta" href="' + baseUrl() + '">캠페인 보기</a>' +
            '<a class="nav-a' + (active === 'partner' ? ' is-active' : '') + '" href="#/partner"><span class="nav-full">파트너스 링크 발급</span><span class="nav-short">링크 발급</span></a>' +
          '</nav>' +
        '</div>' +
      '</header>';
  }
  function footerHtml() {
    return '' +
      '<footer class="site-foot">' +
        '<div class="wrap foot-inner">' +
          '<div class="foot-brand">' + brandMark + '<span class="brand-name">로아픽<span class="brand-light">LOA PICK</span></span>' +
            '<span class="proto-tag">PROTOTYPE v1</span>' +
          '</div>' +
          '<p class="foot-note">로아 님 전용 미니 CPA 제휴 플랫폼 · 1차 프론트엔드 프로토타입<br>' +
          (S.isApi && S.isApi()
            ? 'Google Sheets(Apps Script)와 연결되어 실데이터로 동작합니다.'
            : '지금은 브라우저 로컬 저장 모드입니다. config.js 의 API_URL 만 채우면 시트 실데이터로 바뀝니다.') + '</p>' +
          '<div class="foot-links">' +
            '<a href="' + baseUrl() + '">캠페인 보기</a><span>·</span><a href="#/partner">파트너스 링크 발급</a>' +
          '</div>' +
        '</div>' +
      '</footer>';
  }

  /* =====================================================================
     뷰 1 — 방문자 캠페인 랜딩
     ===================================================================== */
  function renderLanding() {
    var p = params();
    var campaigns = S.getCampaigns('visible');
    var found = p.c ? campaigns.filter(function (x) { return x.id === p.c; })[0] : null;
    var camp = found || campaigns[0] || S.getCampaigns()[0];
    var ref = p.ref || 'direct';
    var isNew = !S.getCampaign(p.c) && !p.c;
    var isRefLink = !!(p.c && p.ref && !p.preview);

    // 유입 클릭 기록 (파트너 코드가 있는 경우만 · 파트너 미리보기는 집계 제외)
    if (isRefLink) S.trackClick(camp.id, ref, 'view');

    // 파트너 추천 링크: 원본(외부 강의/캠페인) 페이지가 있으면 로아픽 랜딩 대신 바로 이동
    if (isRefLink && found && isHttpUrl(camp.target)) {
      renderRedirect(camp, ref, String(camp.target).trim());
      return;
    }

    var myClicks = S.getClicks({ campaign: camp.id, ref: ref }).length;

    var html = navHtml('', ref);
    html += '<main id="main">';
    html += camp.type === 'form' ? landingForm(camp, ref, myClicks) : landingLink(camp, ref, myClicks);
    html += '</main>';
    html += footerHtml();
    app.innerHTML = html;
    bindLanding(camp, ref, isNew);
  }

  function isHttpUrl(v) {
    return /^https?:\/\/[^\s]+$/i.test(String(v == null ? '' : v).trim());
  }

  /* ---------------- 파트너 링크 → 원본 페이지 자동 이동 ---------------- */
  function renderRedirect(camp, ref, target) {
    var host = '';
    try { host = new URL(target).hostname.replace(/^www\./i, ''); } catch (e) { host = target; }
    app.innerHTML =
      '<main id="main" class="redirect-page">' +
        '<div class="redirect-card">' +
          '<div class="rd-mark">' + brandMark + '</div>' +
          '<span class="sec-eyebrow">MOVING · ' + esc(host) + '</span>' +
          '<h1 class="rd-title">페이지로 이동 중입니다…</h1>' +
          '<p class="rd-sub"><b>' + esc(camp.name) + '</b><br>원본 페이지로 연결하고 있어요. 잠시만 기다려 주세요.</p>' +
          '<a class="btn btn-primary btn-lg" href="' + esc(target) + '" rel="noopener noreferrer sponsored">바로 이동 ' + icon('external') + '</a>' +
          '<p class="rd-host">자동으로 넘어가지 않으면 위 버튼을 눌러 주세요.<br><span>' + esc(host) + '</span></p>' +
          '<div class="rd-bar" aria-hidden="true"><i></i></div>' +
        '</div>' +
      '</main>';

    // 클릭 기록(localStorage + 시트 POST keepalive)이 전송될 시간을 아주 짧게 준 뒤 이동
    window.setTimeout(function () {
      try { window.location.replace(target); } catch (e) { /* 수동 링크로 대체 */ }
    }, 450);
  }

  function refChip(ref, camp) {
    if (ref === 'direct') return '';
    var name = S.refName(ref);
    var label = name && name !== ref ? name + ' (' + ref + ')' : ref;
    return '<div class="ref-chip" title="추천인 코드로 접속하셨습니다">' +
      '<span class="ref-ico">' + icon('users') + '</span>' +
      '<span>추천인 <b>' + esc(label) + '</b> 님의 링크로 접속했어요</span>' +
      '</div>';
  }

  /* ---------------- 로아 캐릭터 · 운영자 소개 ---------------- */
  function operatorLine() {
    return '<a class="op-line" href="#operator">' +
      '<img src="assets/img/loa-avatar.png" alt="로아 캐릭터" width="36" height="36">' +
      '<span><b>운영 · 로아 (LOA)</b><em>직접 확인한 캠페인만 올립니다</em></span>' +
      icon('arrow') +
    '</a>';
  }

  function operatorSection(camp) {
    var activeN = S.getCampaigns(true).length;
    var refN = S.getRefs().length;
    var leadN = S.getLeads().length;
    var cta = camp.type === 'form'
      ? '<a class="btn btn-dark" href="#apply">' + icon('form') + '이 특강 신청하기</a>'
      : '<button class="btn btn-dark" type="button" id="operatorCta">' + icon('external') + '이 캠페인 신청하기</button>';
    return '' +
    '<section class="section section-operator" id="operator">' +
      '<div class="wrap operator-grid">' +
        '<div class="operator-visual">' +
          '<span class="ov-word" aria-hidden="true">LOA</span>' +
          '<span class="ov-ring" aria-hidden="true"></span>' +
          '<div class="ov-plate">' +
            '<img src="assets/img/loa-avatar.png" alt="" width="40" height="40">' +
            '<div><b>운영 · 로아 (LOA)</b><span>로아픽 크리에이터</span></div>' +
          '</div>' +
          '<div class="ov-bubble">안녕하세요, 로아예요!<br><b>직접 써보고 고른 캠페인</b>만 올려요</div>' +
          '<img class="ov-char" src="assets/img/loa-unnie-cut.png" alt="로아 캐릭터 일러스트" width="881" height="1010" loading="lazy">' +
        '</div>' +
        '<div class="operator-copy">' +
          '<span class="sec-eyebrow">OPERATOR</span>' +
          '<h2 class="sec-title">캠페인은 <span class="accent">로아 님이 직접</span><br>확인하고 고릅니다</h2>' +
          '<p class="sec-sub">광고비만 보고 아무 캠페인이나 올리지 않습니다. 실제로 상담을 받아보고, 조건과 정산 기준이 분명한 것만 골라 소개합니다.</p>' +
          '<ul class="check-list">' +
            '<li>' + icon('check') + '상담 · 신청 조건을 먼저 확인한 캠페인만 공개</li>' +
            '<li>' + icon('check') + '파트너 수수료와 정산 기준을 투명하게 표시</li>' +
            '<li>' + icon('check') + '신청 정보는 캠페인 목적에만 사용하고 기간 후 파기</li>' +
          '</ul>' +
          '<div class="op-stats">' +
            '<div class="op-stat"><b>' + num(activeN) + '</b><span>진행 중 캠페인</span></div>' +
            '<div class="op-stat"><b>' + num(refN) + '</b><span>함께하는 파트너</span></div>' +
            '<div class="op-stat"><b>' + num(leadN) + '</b><span>누적 신청</span></div>' +
          '</div>' +
          '<div class="op-actions">' + cta +
            '<a class="btn btn-ghost" href="#/partner">파트너로 참여하기</a>' +
          '</div>' +
          '<p class="op-sign">로아픽은 로아 님이 직접 운영합니다 · <b>LOA PICK</b></p>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function landingForm(camp, ref, myClicks) {
    var hero = camp.hero || {};
    var metas = (hero.meta || []).map(function (m) {
      return '<div class="meta-row"><span class="meta-k">' + esc(m.k) + '</span><span class="meta-v">' + esc(m.v) + '</span></div>';
    }).join('');
    var curr = (camp.curriculum || []).map(function (c, i) {
      return '<li class="cur-item">' +
        '<span class="cur-num">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div class="cur-body"><h4>' + esc(c.t) + '</h4><p>' + esc(c.d) + '</p></div>' +
        '</li>';
    }).join('');

    return '' +
    '<section class="hero hero-form">' +
      '<div class="hero-glow" aria-hidden="true"></div>' +
      '<div class="wrap hero-inner">' +
        '<div class="hero-copy">' +
          '<div class="eyebrow"><span class="pulse"></span>' + esc(hero.badge || '무료 특강') + '</div>' +
          '<h1 class="display">' + (hero.title || esc(camp.name)) + '</h1>' +
          '<p class="hero-sub">' + esc(hero.sub || camp.description) + '</p>' +
          operatorLine() +
          '<div class="hero-actions">' +
            '<a class="btn btn-primary btn-lg" href="#apply">' + icon('form') + '무료로 신청하기</a>' +
            '<a class="btn btn-ghost btn-lg" href="#curriculum">커리큘럼 보기</a>' +
          '</div>' +
          refChip(ref, camp) +
        '</div>' +
        '<aside class="hero-card">' +
          '<div class="hero-card-top">' +
            '<span class="tag tag-live">신청 접수중</span>' +
            '<span class="hero-card-seat">잔여 <b>37</b> / 100석</span>' +
          '</div>' +
          '<h3 class="hero-card-title">' + esc(camp.name) + '</h3>' +
          '<div class="hero-card-meta">' + metas + '</div>' +
          '<div class="hero-card-foot">' +
            '<div class="price-line"><span>참가비</span><b>0원</b><s>49,000원</s></div>' +
            '<a class="btn btn-primary btn-block" href="#apply">자리 잡기 ' + icon('arrow') + '</a>' +
            '<p class="micro">신청 후 문자가 오지 않으면 스팸함을 확인해 주세요.</p>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</section>' +

    '<div class="wrap">' +
      '<div class="trustbar">' +
        '<div class="trust-item">' + icon('shield') + '<span>참가비 <b>0원</b> · 결제 정보 요구 없음</span></div>' +
        '<div class="trust-item">' + icon('form') + '<span>신청 <b>1분</b>이면 끝</span></div>' +
        '<div class="trust-item">' + icon('users') + '<span>소수 정예 <b>100명</b> 한정</span></div>' +
      '</div>' +
    '</div>' +

    operatorSection(camp) +

    ((camp.curriculum || []).length ?
      '<section class="section" id="curriculum">' +
        '<div class="wrap">' +
          '<div class="sec-head">' +
            '<span class="sec-eyebrow">CURRICULUM</span>' +
            '<h2 class="sec-title">90분 안에 <span class="accent">돈이 되는 구조</span>를 손에 쥡니다</h2>' +
            '<p class="sec-sub">이론만 듣고 끝나는 특강이 아닙니다. 강의가 끝나는 순간 바로 실행할 수 있는 순서를 드립니다.</p>' +
          '</div>' +
          '<ol class="cur-list">' + curr + '</ol>' +
        '</div>' +
      '</section>' : '') +

    '<section class="section section-apply" id="apply">' +
      '<div class="wrap apply-grid">' +
        '<div class="apply-copy">' +
          '<span class="sec-eyebrow">APPLY</span>' +
          '<h2 class="sec-title">지금 신청하면<br>다시보기 링크도 드립니다</h2>' +
          '<p class="sec-sub">신청 정보는 특강 안내 목적으로만 사용되며, 종료 후 3개월 뒤 파기합니다.</p>' +
          '<ul class="check-list">' +
            '<li>' + icon('check') + esc((function () { var m = (camp.hero && Array.isArray(camp.hero.meta)) ? camp.hero.meta : []; var dt = m.filter(function (x) { return x.k === '일시'; })[0]; return dt ? dt.v : '예약된 일시'; })()) + ' 라이브 참여 링크</li>' +
            '<li>' + icon('check') + '7일간 다시보기</li>' +
            '<li>' + icon('check') + '강의 자료 PDF · 실행 체크리스트</li>' +
          '</ul>' +
          '<div class="mini-stat">이 캠페인 누적 방문 <b>' + num(myClicks) + '</b>회</div>' +
        '</div>' +
        '<div class="form-card" id="applyCard">' +
          applyForm(camp, ref) +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function applyForm(camp, ref) {
    var refLabel = ref !== 'direct' ? S.refName(ref) + ' (' + ref + ')' : '직접 방문';
    return '' +
      '<div class="form-head">' +
        '<h3>무료 신청서</h3>' +
        '<p>아래 두 가지만 입력하면 접수됩니다.</p>' +
      '</div>' +
      '<form id="applyForm" novalidate>' +
        '<div class="field">' +
          '<label for="f-name">이름</label>' +
          '<input id="f-name" name="name" type="text" inputmode="text" autocomplete="name" placeholder="홍길동" maxlength="20" required>' +
          '<p class="err" data-err="name"></p>' +
        '</div>' +
        '<div class="field">' +
          '<label for="f-phone">연락처</label>' +
          '<input id="f-phone" name="phone" type="tel" inputmode="numeric" autocomplete="tel" placeholder="010-0000-0000" maxlength="13" required>' +
          '<p class="err" data-err="phone"></p>' +
        '</div>' +
        '<label class="consent">' +
          '<input type="checkbox" id="f-consent" name="consent" required>' +
          '<span class="cbox" aria-hidden="true">' + icon('check') + '</span>' +
          '<span class="consent-text"><b>[필수]</b> 개인정보 수집·이용에 동의합니다.<br>' +
          '<em>수집 항목: 이름, 연락처 · 목적: 특강 안내 · 보유 기간: 3개월</em></span>' +
        '</label>' +
        '<p class="err err-block" data-err="consent"></p>' +
        '<button class="btn btn-primary btn-block btn-lg" type="submit">무료로 신청하기</button>' +
        '<p class="form-foot">추천인 <b>' + esc(refLabel) + '</b> · 캠페인 <b>' + esc(camp.name) + '</b></p>' +
      '</form>';
  }

  function successHtml(camp, ref, lead) {
    return '' +
      '<div class="success">' +
        '<div class="success-check">' + icon('check') + '</div>' +
        '<h3>신청이 완료되었습니다</h3>' +
        '<p class="success-sub">특강 하루 전, 입력하신 연락처로 참여 링크를 보내드립니다.</p>' +
        '<div class="receipt">' +
          '<div class="receipt-row"><span>접수번호</span><b class="mono">' + esc(lead.no) + '</b></div>' +
          '<div class="receipt-row"><span>이름</span><b>' + esc(lead.name) + '</b></div>' +
          '<div class="receipt-row"><span>연락처</span><b>' + esc(lead.phone) + '</b></div>' +
          '<div class="receipt-row"><span>캠페인</span><b>' + esc(camp.name) + '</b></div>' +
          '<div class="receipt-row"><span>추천인</span><b>' + esc(ref === 'direct' ? '직접 방문' : S.refName(ref) + ' (' + ref + ')') + '</b></div>' +
        '</div>' +
        '<button class="btn btn-ghost btn-block" type="button" id="againBtn">신청 화면으로 돌아가기</button>' +
      '</div>';
  }

  function landingLink(camp, ref, myClicks) {
    var hero = camp.hero || {};
    var ptList = (hero.points && hero.points.length) ? hero.points : [
      '상담 · 신청 비용은 들지 않습니다',
      '신청 후 담당자가 직접 연락드립니다',
      '개인정보는 상담 목적에만 사용됩니다'
    ];
    var points = ptList.map(function (t) {
      return '<li class="point-item">' + icon('check') + '<span>' + esc(t) + '</span></li>';
    }).join('');
    var metas = (hero.meta || []).map(function (m) {
      return '<div class="meta-row"><span class="meta-k">' + esc(m.k) + '</span><span class="meta-v">' + esc(m.v) + '</span></div>';
    }).join('');

    return '' +
    '<section class="hero hero-link">' +
      '<div class="hero-glow" aria-hidden="true"></div>' +
      '<div class="wrap hero-inner">' +
        '<div class="hero-copy">' +
          '<div class="eyebrow"><span class="pulse"></span>' + esc(hero.badge || '제휴 캠페인') + '</div>' +
          '<h1 class="display">' + (hero.title || esc(camp.name)) + '</h1>' +
          '<p class="hero-sub">' + esc(hero.sub || camp.short || '') + '</p>' +
          operatorLine() +
          '<div class="hero-actions">' +
            '<button class="btn btn-primary btn-lg" type="button" id="outboundBtn">무료로 상담 신청하기 ' + icon('external') + '</button>' +
            '<span class="hero-note">' + icon('shield') + ' 신청·상담 비용 없음</span>' +
          '</div>' +
          refChip(ref, camp) +
        '</div>' +
        '<aside class="hero-card hero-card-points">' +
          '<h3 class="hero-card-title">이런 분께 맞아요</h3>' +
          '<ul class="point-list">' + points + '</ul>' +
          '<div class="hero-card-meta hero-card-meta-foot">' + metas + '</div>' +
        '</aside>' +
      '</div>' +
    '</section>' +

    '<div class="wrap"><div class="trustbar">' +
      '<div class="trust-item">' + icon('shield') + '<span>상담 · 신청 <b>무료</b></span></div>' +
      '<div class="trust-item">' + icon('check') + '<span>신청 후 <b>영업일 1~2일</b> 내 연락</span></div>' +
      '<div class="trust-item">' + icon('lock') + '<span>입력 정보는 <b>상담 목적</b>만 사용</span></div>' +
    '</div></div>' +

    operatorSection(camp) +

    '<section class="section">' +
      '<div class="wrap">' +
        '<div class="sec-head">' +
          '<span class="sec-eyebrow">WHY</span>' +
          '<h2 class="sec-title">신청 전에 <span class="accent">이 3가지</span>만 확인하세요</h2>' +
          '<p class="sec-sub">상담 · 신청은 무료입니다. 아래 내용을 확인하고 편하게 신청하세요.</p>' +
        '</div>' +
        '<div class="why-grid">' +
          ptList.slice(0, 3).map(function (t, i) {
            return '<article class="why-card"><span class="why-num">0' + (i + 1) + '</span><h4>' + esc(t) + '</h4>' +
              '<p>' + esc(['상담은 무료로 진행되고, 진행 여부는 본인이 결정합니다.', '전화 한 통으로 가능 여부를 먼저 확인할 수 있습니다.', '개인정보는 상담 목적 외에는 사용되지 않습니다.'][i] || '') + '</p></article>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</section>' +

    '<section class="cta-band">' +
      '<div class="wrap cta-inner">' +
        '<div><h3>지금 무료로 확인해 보세요</h3><p>신청까지 1분, 비용은 들지 않습니다.</p></div>' +
        '<button class="btn btn-light btn-lg" type="button" id="outboundBtn2">무료 상담 신청 ' + icon('arrow') + '</button>' +
      '</div>' +
    '</section>' +

    '<section class="section section-note">' +
      '<div class="wrap"><p class="legal">' + esc(camp.notice || '') + ' · 이 캠페인 누적 방문 ' + num(myClicks) + '회</p></div>' +
    '</section>';
  }

  function bindLanding(camp, ref) {
    var form = document.getElementById('applyForm');
    if (form) {
      var phone = document.getElementById('f-phone');
      phone.addEventListener('input', function () {
        var d = phone.value.replace(/\D/g, '').slice(0, 11);
        if (d.length < 4) phone.value = d;
        else if (d.length < 8) phone.value = d.slice(0, 3) + '-' + d.slice(3);
        else phone.value = d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(d.length - 4);
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var name = form.name.value.trim();
        var tel = form.phone.value.trim();
        var consent = form.consent.checked;
        var ok = true;
        clearErr(form);
        if (name.length < 2) { setErr(form, 'name', '이름을 2자 이상 입력해 주세요.'); ok = false; }
        if (!/^01[0-9]-?\d{3,4}-?\d{4}$/.test(tel.replace(/\s/g, ''))) { setErr(form, 'phone', '휴대폰 번호를 정확히 입력해 주세요.'); ok = false; }
        if (!consent) { setErr(form, 'consent', '개인정보 수집·이용에 동의해 주세요.'); ok = false; }
        if (!ok) return;

        var lead = S.addLead({ campaign: camp.id, ref: ref, name: name, phone: tel, consent: consent });
        var card = document.getElementById('applyCard');
        card.innerHTML = successHtml(camp, ref, lead);
        card.classList.add('is-success');
        toast('신청이 접수되었습니다 · ' + lead.no);
        document.getElementById('againBtn').addEventListener('click', function () {
          card.classList.remove('is-success');
          card.innerHTML = applyForm(camp, ref);
          bindLanding(camp, ref);
        });
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }
    [document.getElementById('outboundBtn'), document.getElementById('outboundBtn2'), document.getElementById('operatorCta')].forEach(function (b) {
      if (!b) return;
      b.addEventListener('click', function () {
        var count = S.trackClick(camp.id, ref, 'outbound');
        openOutboundModal(camp, count);
      });
    });
  }
  function setErr(form, key, msg) {
    var p = form.querySelector('[data-err="' + key + '"]');
    if (p) p.textContent = msg;
    if (key === 'consent') return;
    var input = form.querySelector('[name="' + key + '"]');
    if (input) input.classList.add('has-err');
  }
  function clearErr(form) {
    form.querySelectorAll('.err').forEach(function (p) { p.textContent = ''; });
    form.querySelectorAll('.has-err').forEach(function (p) { p.classList.remove('has-err'); });
  }

  /* ---------------- 외부 이동 안내 모달 ---------------- */
  function openOutboundModal(camp, count) {
    var host = '';
    try { host = new URL(camp.target || 'https://example.com').hostname; } catch (e) { host = camp.target || ''; }
    modalRoot.innerHTML = '' +
      '<div class="modal-backdrop" id="obBackdrop">' +
        '<div class="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="obTitle">' +
          '<button class="modal-x" type="button" id="obClose" aria-label="닫기">' + icon('close') + '</button>' +
          '<span class="modal-badge">클릭 기록 완료 · 누적 ' + num(count) + '회</span>' +
          '<h3 id="obTitle">외부 제휴 페이지로 이동합니다</h3>' +
          '<p class="modal-sub">아래 주소로 이동합니다. 이동 후 신청·상담이 완료되어야 파트너 정산 대상이 됩니다.</p>' +
          '<div class="url-box"><span class="url-host">' + esc(host) + '</span><span class="url-full">' + esc(camp.target) + '</span></div>' +
          '<div class="modal-actions">' +
            '<button class="btn btn-ghost" type="button" id="obCancel">여기서 멈추기</button>' +
            '<a class="btn btn-primary" href="' + esc(camp.target) + '" target="_blank" rel="noopener noreferrer nofollow sponsored">지금 이동 ' + icon('external') + '</a>' +
          '</div>' +
          '<p class="proto-note">프로토타입 모드: 실제 배포 시 자동 이동 + 전환 추적 픽셀이 붙습니다.</p>' +
        '</div>' +
      '</div>';
    function close() { modalRoot.innerHTML = ''; }
    document.getElementById('obClose').addEventListener('click', close);
    document.getElementById('obCancel').addEventListener('click', close);
    document.getElementById('obBackdrop').addEventListener('click', function (e) { if (e.target.id === 'obBackdrop') close(); });
  }

  /* =====================================================================
     뷰 2 — 파트너(마케터) 링크 발급기
     ===================================================================== */
  var partnerState = { ref: '' };

  function renderPartner() {
    var p = params();
    if (p.ref) partnerState.ref = p.ref;
    var saved = '';
    try { saved = localStorage.getItem('loa_partner_ref') || ''; } catch (e) {}
    if (!partnerState.ref) partnerState.ref = saved || '';
    var ref = partnerState.ref;

    var campaigns = S.getCampaigns('visible');
    var cards = campaigns.map(function (c) { return partnerCard(c, ref); }).join('');
    var mine = ref ? S.statsByRef({ ref: ref }) : [];

    app.innerHTML = navHtml('partner', ref) +
      '<main id="main" class="page">' +
        '<div class="wrap">' +
          '<div class="page-head">' +
            '<div>' +
              '<span class="sec-eyebrow">PARTNER TOOL</span>' +
              '<h1 class="page-title">내 링크 발급기</h1>' +
              '<p class="page-sub">내 코드를 넣으면 캠페인별 추적 링크가 바로 만들어집니다. 링크를 받은 사람이 신청하면 내 실적으로 잡힙니다.</p>' +
            '</div>' +
            '<div class="page-head-badge">' + icon('link') + 'ref = <b>' + esc(ref || '미입력') + '</b></div>' +
          '</div>' +

          '<section class="ref-panel">' +
            '<div class="ref-panel-main">' +
              '<label for="refInput">내 마케터 코드 (ref)</label>' +
              '<div class="ref-input-row">' +
                '<input id="refInput" type="text" value="' + esc(ref) + '" placeholder="내 코드 입력 (예: mycode)" maxlength="20" autocomplete="off" spellcheck="false">' +
                '<button class="btn btn-dark" type="button" id="refSave">코드 적용</button>' +
                '<button class="btn btn-primary" type="button" id="openPartnerJoin">' + icon('plus') + '수강생 파트너 가입</button>' +
              '</div>' +
            '</div>' +
            '<div class="ref-panel-stats">' +
              '<div class="rs"><span>내 클릭</span><b>' + num(mine.length ? mine[0].clicks : 0) + '</b></div>' +
              '<div class="rs"><span>내 신청</span><b>' + num(mine.length ? mine[0].leads : 0) + '</b></div>' +
              '<div class="rs"><span>예상 정산</span><b class="coral">' + won(mine.length ? mine[0].revenue : 0) + '</b></div>' +
            '</div>' +
          '</section>' +

          '<div class="list-head">' +
            '<h2>발급 가능한 캠페인 <span class="count">' + campaigns.length + '</span></h2>' +
            '<p class="list-sub">복사한 링크를 블로그·스레드·문자 어디에든 붙여 넣으세요.</p>' +
          '</div>' +
          '<div class="camp-grid" id="campGrid">' + cards + '</div>' +

          '<section class="howto">' +
            '<h2>이렇게 쓰면 됩니다</h2>' +
            '<ol class="howto-list">' +
              '<li><span>1</span><div><b>내 코드 입력</b><p>영문 소문자·숫자 3~10자. 한 번 정하면 계속 씁니다.</p></div></li>' +
              '<li><span>2</span><div><b>캠페인 링크 복사</b><p>캠페인마다 링크가 따로 만들어집니다.</p></div></li>' +
              '<li><span>3</span><div><b>콘텐츠에 붙이기</b><p>클릭·신청이 내 코드로 자동 집계됩니다.</p></div></li>' +
            '</ol>' +
          '</section>' +
        '</div>' +
      '</main>' + footerHtml();

    document.getElementById('refSave').addEventListener('click', applyRef);
    document.getElementById('refInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); applyRef(); }
    });
    document.querySelectorAll('[data-copy]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.disabled) return;
        copy(b.getAttribute('data-copy'));
      });
    });
    var joinBtn = document.getElementById('openPartnerJoin');
    if (joinBtn) joinBtn.addEventListener('click', openPartnerRegisterModal);
  }

  function openPartnerRegisterModal() {
    var courses = S.getCourses();
    if (!courses.length) { toast('현재 등록 가능한 강의가 없습니다. 관리자에게 문의해 주세요.'); return; }
    var courseOpts = courses.map(function (c) {
      return '<option value="' + esc(c.id) + '">' + esc(c.name) + (c.authCode ? ' (인증코드 필요)' : '') + '</option>';
    }).join('');

    modalRoot.innerHTML =
      '<div class="modal-backdrop" id="prBackdrop">' +
        '<div class="modal modal-lg" role="dialog" aria-modal="true" aria-labelledby="prTitle">' +
          '<div class="modal-head">' +
            '<div><span class="modal-eyebrow">STUDENT PARTNER</span><h3 id="prTitle">수강생 파트너 가입 · 코드 발급</h3></div>' +
            '<button class="modal-x" type="button" id="prClose" aria-label="닫기">' + icon('close') + '</button>' +
          '</div>' +
          '<p class="modal-sub" style="margin-bottom:14px;">수강하신 강의·기수를 인증하고 정산받을 계좌를 등록하면 전용 파트너 코드가 바로 발급됩니다.</p>' +
          '<form id="prForm" class="modal-form">' +
            '<div class="field field-full"><label for="pr-course">수강 강의 · 기수 선택</label>' +
              '<select id="pr-course" name="courseId" required>' + courseOpts + '</select></div>' +
            '<div class="field field-full" id="prAuthWrap" style="display:none;"><label for="pr-auth">수강생 인증코드</label>' +
              '<input id="pr-auth" name="authCode" type="text" placeholder="강의실 공지에 안내된 인증코드 입력"></div>' +
            '<div class="field"><label for="pr-name">이름 (예금주)</label>' +
              '<input id="pr-name" name="name" type="text" placeholder="홍길동" required></div>' +
            '<div class="field"><label for="pr-phone">연락처</label>' +
              '<input id="pr-phone" name="phone" type="tel" placeholder="010-1234-5678" required></div>' +
            '<div class="field"><label for="pr-bank">정산 은행</label>' +
              '<input id="pr-bank" name="bank" type="text" placeholder="예: 국민 / 카카오뱅크" required></div>' +
            '<div class="field"><label for="pr-acc">계좌번호</label>' +
              '<input id="pr-acc" name="account" type="text" placeholder="- 없이 숫자 입력" required></div>' +
            '<div class="field field-full"><label for="pr-code">희망 코드 (내 링크 주소 끝에 붙는 고유 ID · 비워두면 자동 발급)</label>' +
              '<input id="pr-code" name="preferredCode" type="text" placeholder="영문 소문자·숫자 (예: kim → ?ref=kim, 비우면 s21 자동 생성)" maxlength="20"></div>' +
            '<p class="err field-full" id="prErr"></p>' +
            '<div class="modal-actions field-full">' +
              '<button class="btn btn-ghost" type="button" id="prCancel">취소</button>' +
              '<button class="btn btn-primary" type="submit">인증하고 코드 발급받기</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    function close() { modalRoot.innerHTML = ''; }
    document.getElementById('prClose').addEventListener('click', close);
    document.getElementById('prCancel').addEventListener('click', close);
    document.getElementById('prBackdrop').addEventListener('click', function (e) { if (e.target.id === 'prBackdrop') close(); });

    var sel = document.getElementById('pr-course');
    var authWrap = document.getElementById('prAuthWrap');
    function syncAuth() {
      var cur = courses.filter(function (x) { return x.id === sel.value; })[0];
      authWrap.style.display = (cur && cur.authCode) ? '' : 'none';
    }
    sel.addEventListener('change', syncAuth);
    syncAuth();

    document.getElementById('prForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var errEl = document.getElementById('prErr');
      errEl.textContent = '';
      var res = S.registerPartner({
        courseId: f.courseId.value,
        authCode: f.authCode.value,
        name: f.name.value,
        phone: f.phone.value,
        bank: f.bank.value,
        account: f.account.value,
        preferredCode: f.preferredCode.value
      });
      if (!res.ok) {
        errEl.textContent = res.error;
        return;
      }
      close();
      setRef(res.partner.code);
      toast('수강생 인증 완료! 내 코드: ' + res.partner.code);
    });
  }

  function applyRef() {
    var v = document.getElementById('refInput').value.trim().toLowerCase();
    if (!/^[a-z0-9_-]{2,20}$/.test(v)) { toast('영문 소문자·숫자 2~20자로 입력해 주세요'); return; }
    setRef(v);
  }
  function setRef(v) {
    partnerState.ref = v;
    try { localStorage.setItem('loa_partner_ref', v); } catch (e) {}
    history.replaceState(null, '', '#/partner');
    renderPartner();
    toast('코드 ' + v + ' 적용됨 · 링크가 갱신되었습니다');
  }

  function partnerCard(c, ref) {
    var off = c.status !== 'on';
    var noRef = !ref;
    var link = ref ? campaignLink(c.id, ref) : '';
    var typeLabel = c.type === 'form' ? '신청폼' : '제휴링크';
    var typeIco = c.type === 'form' ? 'form' : 'external';
    var previewUrl = link ? (link + '&preview=1') : baseUrl();
    var targetUrl = isHttpUrl(c.target) ? String(c.target).trim() : '';
    // 바로가기(↗)는 외부 원본 페이지(camp.target)로 · 원본 URL이 없을 때만 내부 미리보기
    var jumpHref = targetUrl || previewUrl;
    var jumpLabel = targetUrl ? '원본 페이지 열기' : '미리보기';
    return '' +
      '<article class="camp-card' + (off ? ' is-off' : '') + '">' +
        '<div class="cc-top">' +
          '<span class="badge badge-' + c.type + '">' + icon(typeIco) + typeLabel + '</span>' +
          '<span class="badge badge-cat">' + esc(c.category || '기타') + '</span>' +
          '<span class="status ' + (off ? 'status-off' : 'status-on') + '"><i></i>' + (off ? '모집 마감' : 'ON') + '</span>' +
        '</div>' +
        '<h3 class="cc-name">' + esc(c.name) + '</h3>' +
        '<p class="cc-short">' + esc(c.short || c.description || '') + '</p>' +
        '<div class="cc-payout">' +
          '<span class="cc-won">' + won(c.payout) + '</span>' +
          '<span class="cc-per">' + esc(c.payoutNote || '전환 1건당') + '</span>' +
        '</div>' +
        '<div class="cc-link" title="' + esc(link || '내 코드를 먼저 입력해 주세요') + '">' +
          '<span class="cc-link-ico">' + icon('link') + '</span>' +
          '<code>' + (link ? esc(link.replace(/^https?:\/\//, '')) : '위에서 내 코드를 먼저 입력해 주세요') + '</code>' +
        '</div>' +
        '<div class="cc-actions">' +
          '<button class="btn btn-primary btn-sm btn-block" type="button" data-copy="' + esc(link) + '"' + ((off || noRef) ? ' disabled' : '') + '>' +
            icon('copy') + (off ? '모집 마감 (OFF)' : (noRef ? '코드 입력 후 복사' : '원클릭 링크 복사')) + '</button>' +
          (link ? '<a class="btn btn-ghost btn-sm btn-icon" href="' + esc(jumpHref) + '" target="_blank" rel="noopener noreferrer' + (targetUrl ? ' sponsored' : '') + '" title="' + jumpLabel + '" aria-label="' + jumpLabel + '">' + icon('external') + '</a>' : '') +
        '</div>' +
      '</article>';
  }

  /* =====================================================================
     뷰 3 — 관리자 대시보드
     ===================================================================== */
  var adminState = { campaign: 'all', ref: 'all', period: 'all', showPhone: false };

  function sinceFrom(period) {
    if (period === 'all' || /^\d{4}-\d{2}$/.test(period)) return null;
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (period === '7' ? 6 : 29));
    return d;
  }
  function monthFrom(period) {
    return /^\d{4}-\d{2}$/.test(period) ? period : null;
  }
  function periodFilter() {
    return {
      campaign: adminState.campaign,
      ref: adminState.ref,
      since: sinceFrom(adminState.period),
      month: monthFrom(adminState.period)
    };
  }

  /* ---------------- 관리자 잠금 (비밀번호 게이트) ---------------- */
  function adminKey() { return (CFG.admin && CFG.admin.sessionKey) || 'loa_admin_ok'; }
  function isAdmin() {
    try { return sessionStorage.getItem(adminKey()) === '1'; } catch (e) { return false; }
  }
  function setAdmin(on) {
    try {
      if (on) sessionStorage.setItem(adminKey(), '1');
      else sessionStorage.removeItem(adminKey());
    } catch (e) { /* 시크릿 모드 등 */ }
  }

  function renderAdminLock(message) {
    var hint = (CFG.admin && CFG.admin.showTestHint)
      ? '<p class="lock-hint">' + icon('spark') + ' 테스트 비밀번호 <code>' +
        esc((CFG.admin && CFG.admin.hint) || '') + '</code> · <code>assets/js/config.js</code>에서 변경</p>'
      : '';
    app.innerHTML = navHtml('admin', '') +
      '<main id="main" class="page admin-lock">' +
        '<div class="wrap lock-grid">' +
          '<section class="lock-card" id="lockCard">' +
            '<div class="lock-face">' +
              '<img src="assets/img/loa-avatar.png" alt="로아 캐릭터" width="72" height="72">' +
              '<span class="lock-pin">' + icon('lock') + '</span>' +
            '</div>' +
            '<span class="sec-eyebrow">ADMIN ONLY</span>' +
            '<h1 class="lock-title">관리자 잠금</h1>' +
            '<p class="lock-sub">로아픽 관리자 대시보드는 비밀번호로 보호되어 있습니다.<br>비밀번호를 넣으면 클릭 · 신청 · 정산 현황이 열립니다.</p>' +
            '<form id="lockForm" class="lock-form" novalidate>' +
              '<label for="lockPw">비밀번호</label>' +
              '<div class="pw-field">' +
                '<span class="pw-ico" aria-hidden="true">' + icon('lock') + '</span>' +
                '<input id="lockPw" name="pw" type="password" autocomplete="current-password" placeholder="비밀번호 입력" maxlength="40">' +
                '<button class="pw-eye" id="pwEye" type="button" aria-label="비밀번호 보기" aria-pressed="false">' + icon('eye') + '</button>' +
              '</div>' +
              '<p class="err" data-err="pw">' + esc(message || '') + '</p>' +
              '<button class="btn btn-primary btn-lg btn-block" type="submit">잠금 해제 ' + icon('arrow') + '</button>' +
            '</form>' +
            hint +
            '<p class="lock-note">' + icon('shield') + ' 프로토타입용 화면 잠금입니다. 실제 배포 전에는 서버 인증(구글 로그인 등)을 함께 두는 것을 권장합니다.</p>' +
          '</section>' +
          '<aside class="lock-visual">' +
            '<img src="assets/img/loa-studio.jpg" alt="로아픽 운영 스튜디오 데스크">' +
            '<div class="lv-caption">' +
              '<span class="lv-tag">LOA PICK 운영실</span>' +
              '<h2>구글 시트 하나로<br>실데이터 대시보드</h2>' +
              '<ul class="lv-list">' +
                '<li>' + icon('check') + '클릭 · 신청이 시트에 자동 기록</li>' +
                '<li>' + icon('check') + '캠페인 ON/OFF · 단가도 화면에서 수정</li>' +
                '<li>' + icon('check') + '개인정보는 로아 님 계정으로만 접근</li>' +
              '</ul>' +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</main>' + footerHtml();
    bindAdminLock();
  }

  function bindAdminLock() {
    var form = document.getElementById('lockForm');
    if (!form) return;
    var input = document.getElementById('lockPw');
    var errEl = form.querySelector('[data-err="pw"]');
    var card = document.getElementById('lockCard');
    var eye = document.getElementById('pwEye');

    if (eye) {
      eye.addEventListener('click', function () {
        var show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        eye.setAttribute('aria-pressed', String(show));
        eye.setAttribute('aria-label', show ? '비밀번호 가리기' : '비밀번호 보기');
        input.focus();
      });
    }

    function fail(msg) {
      errEl.textContent = msg;
      card.classList.remove('is-shake');
      void card.offsetWidth;
      card.classList.add('is-shake');
      input.select();
    }

    function expectedAdminPw() {
      try {
        var custom = localStorage.getItem('loa_admin_pw_custom');
        if (custom) return custom;
      } catch (e) {}
      return String((CFG.admin && CFG.admin.password) || '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var expected = expectedAdminPw();
      var value = input.value;
      if (!value) { fail('비밀번호를 입력해 주세요.'); return; }
      if (!expected) { fail('config.js 에 관리자 비밀번호가 설정되지 않았습니다.'); return; }
      if (value === expected) {
        setAdmin(true);
        renderAdmin();
        toast('관리자 화면이 열렸습니다');
      } else {
        fail('비밀번호가 맞지 않습니다. 다시 확인해 주세요.');
      }
    });

    input.focus();
  }

  function apiBadge() {
    var st = (S.apiStatus && S.apiStatus()) || { mode: 'local' };
    if (st.mode === 'api') {
      var t = '';
      if (st.lastSync) {
        var d = new Date(st.lastSync);
        t = ' · ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ' 동기화';
      }
      return '<span class="sync sync-api"><i></i>Google Sheets 실데이터 연결됨' + t + '</span>' +
        '<span class="sync-next">config.js · API_URL</span>';
    }
    if (st.mode === 'api-pending') {
      return '<span class="sync sync-local"><i></i>Google Sheets 연결 중…</span>' +
        '<span class="sync-next">config.js · API_URL</span>';
    }
    if (st.mode === 'api-error') {
      return '<span class="sync sync-warn"><i></i>API 연결 확인 필요 · 로컬 캐시로 표시 중</span>' +
        '<span class="sync-next">' + esc(st.error || 'API_URL · 배포 권한을 확인하세요') + '</span>';
    }
    return '<span class="sync sync-local"><i></i>프로토타입 · 로컬 저장 모드</span>' +
      '<span class="sync-next">Google Sheets API 연결 예정</span>';
  }

  function renderAdmin() {
    if (!isAdmin()) { renderAdminLock(); return; }
    var filter = periodFilter();
    var st = S.stats(filter);
    var byRef = S.statsByRef(filter);
    var byCamp = S.statsByCampaign(filter);
    var leads = S.getLeads(filter);
    var campaigns = S.getCampaigns();
    var maxClicks = Math.max.apply(null, byRef.map(function (r) { return r.clicks; }).concat([1]));

    var campOptions = '<option value="all">전체 캠페인</option>' + campaigns.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (adminState.campaign === c.id ? ' selected' : '') + '>' + esc(c.name) + '</option>';
    }).join('');
    var refOptions = '<option value="all">전체 파트너</option>' + S.getRefs().map(function (r) {
      var sn = r.name ? r.name.slice(0, 1) + '**' : r.code;
      return '<option value="' + esc(r.code) + '"' + (adminState.ref === r.code ? ' selected' : '') + '>' + esc(sn) + ' (' + esc(r.code) + ')</option>';
    }).join('');

    var refRows = byRef.map(function (r, i) {
      var fullRef = S.refName(r.ref) || r.ref;
      var shortRef = fullRef === r.ref ? fullRef : (fullRef.slice(0, 1) + '**');
      return '<tr>' +
        '<td class="td-rank">' + (i + 1) + '</td>' +
        '<td><div class="who"><span class="avatar">' + esc(fullRef.slice(0, 1)) + '</span>' +
          '<span class="who-txt"><b>' + esc(shortRef) + '</b><em>' + esc(r.ref) + '</em></span></div></td>' +
        '<td class="num">' + num(r.clicks) + '</td>' +
        '<td class="num">' + num(r.leads) + '</td>' +
        '<td class="num">' + pct(r.cvr) + '</td>' +
        '<td class="num strong">' + won(r.revenue) + '</td>' +
        '<td class="bar-cell"><span class="bar"><i style="width:' + Math.round(r.clicks / maxClicks * 100) + '%"></i></span></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="7" class="empty">조건에 맞는 데이터가 없습니다.</td></tr>';

    var courses = S.getCourses();
    var courseRows = courses.map(function (c) {
      return '<tr>' +
        '<td><b>' + esc(c.name) + '</b></td>' +
        '<td>' + (c.authCode ? '<span class="badge badge-form">인증코드: ' + esc(c.authCode) + '</span>' : '<span class="badge badge-cat">선택만으로 가입</span>') + '</td>' +
        '<td class="td-act">' +
          '<button class="btn btn-tiny" type="button" data-crs-edit="' + esc(c.id) + '">수정</button>' +
          '<button class="btn btn-tiny" type="button" data-crs-del="' + esc(c.id) + '" style="color:#d9383a;border-color:rgba(217,56,58,0.28);">삭제</button>' +
        '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="3" class="empty">등록된 인증 강의가 없습니다.</td></tr>';

    var joinedPartners = S.getRefs().filter(function (r) { return !!(r.courseName || r.account); });
    var partnerInfoRows = joinedPartners.map(function (r) {
      var nm = adminState.showPhone ? r.name : (r.name ? r.name.slice(0, 1) + '**' : '-');
      var ph = adminState.showPhone ? (r.phone || '-') : maskPhone(r.phone || '');
      var acc = adminState.showPhone ? ((r.bank || '') + ' ' + (r.account || '')) : ((r.bank || '') + ' ****');
      return '<tr>' +
        '<td><span class="ref-mini">' + esc(r.code) + '</span></td>' +
        '<td><b>' + esc(nm) + '</b></td>' +
        '<td>' + esc(r.courseName || '-') + '</td>' +
        '<td class="mono">' + esc(ph) + '</td>' +
        '<td class="mono">' + esc(acc) + '</td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="5" class="empty">아직 새로 가입한 파트너가 없습니다. (파트너 페이지에서 가입 시 표시)</td></tr>';

    var campRows = byCamp.map(function (x) {
      var c = x.campaign;
      var off = c.status !== 'on';
      return '<tr class="' + (off ? 'row-off' : '') + '">' +
        '<td><div class="camp-cell"><span class="badge badge-' + c.type + '">' + (c.type === 'form' ? '신청폼' : '제휴링크') + '</span>' +
          '<div><b>' + esc(c.name) + '</b><em>' + esc(c.category || '') + ' · ' + won(c.payout) + '</em></div></div></td>' +
        '<td class="num">' + num(x.clicks) + '</td>' +
        '<td class="num">' + num(x.leads) + '</td>' +
        '<td class="num">' + pct(x.cvr) + '</td>' +
        '<td class="num strong">' + won(x.revenue) + '</td>' +
        '<td class="td-act">' +
          '<button class="switch ' + (off ? '' : 'is-on') + '" type="button" data-toggle="' + esc(c.id) + '" role="switch" aria-checked="' + (!off) + '" aria-label="' + esc(c.name) + ' 켜기/끄기"><i></i></button>' +
          (off ? '<button class="btn btn-tiny" type="button" data-vis="' + esc(c.id) + '" style="' + (c.showWhenOff ? 'background:#eef2ff;color:#4f46e5;border-color:#c7d2fe;' : '') + '">' + (c.showWhenOff ? '마감노출' : '숨김') + '</button>' : '') +
          '<button class="btn btn-tiny" type="button" data-edit="' + esc(c.id) + '">수정</button>' +
          '<button class="btn btn-tiny" type="button" data-del="' + esc(c.id) + '" style="color:#d9383a;border-color:rgba(217,56,58,0.28);">삭제</button>' +
        '</td>' +
      '</tr>';
    }).join('');

    var leadRows = leads.slice(0, 60).map(function (l) {
      var c = S.getCampaign(l.campaign);
      var rn = S.refName(l.ref) || l.ref;
      var shortRn = rn === l.ref ? rn : (rn.slice(0, 1) + '**');
      return '<tr>' +
        '<td class="mono small">' + esc(S.ymdhm(new Date(l.ts))) + '</td>' +
        '<td><b>' + esc(l.name) + '</b></td>' +
        '<td class="mono">' + esc(adminState.showPhone ? l.phone : maskPhone(l.phone)) + '</td>' +
        '<td>' + esc(c ? c.name : l.campaign) + '</td>' +
        '<td><span class="ref-mini">' + esc(shortRn) + '</span></td>' +
        '<td><select class="status-select" data-lead="' + esc(l.id) + '">' +
          ['신규', '연락완료', '결제완료', '정산완료', '취소'].map(function (s) {
            return '<option' + (l.status === s ? ' selected' : '') + '>' + s + '</option>';
          }).join('') +
        '</select></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="6" class="empty">아직 접수된 신청이 없습니다.</td></tr>';

    var topRef = byRef[0];
    var topFull = topRef ? (S.refName(topRef.ref) || topRef.ref) : '-';
    var topShort = (topRef && topFull !== topRef.ref) ? (topFull.slice(0, 1) + '**') : topFull;
    var feeRatio = st.salesAmount ? ((st.revenue / st.salesAmount) * 100).toFixed(1) : '0.0';

    app.innerHTML = navHtml('admin', '') +
      '<main id="main" class="page admin">' +
        '<div class="wrap">' +
          '<div class="page-head admin-head">' +
            '<div>' +
              '<span class="sec-eyebrow">ADMIN</span>' +
              '<h1 class="page-title">대시보드</h1>' +
              '<p class="page-sub">링크 클릭부터 신청·정산 예상액까지 한 화면에서 확인합니다.</p>' +
            '</div>' +
            '<div class="admin-head-right">' +
              '<div class="sync-badges">' + apiBadge() + '</div>' +
              '<button class="btn btn-ghost btn-sm" type="button" id="adminPwBtn">비밀번호 변경</button>' +
              '<button class="btn btn-ghost btn-sm" type="button" id="adminLogout">' + icon('logout') + '잠금</button>' +
            '</div>' +
          '</div>' +

          '<section class="kpi-grid">' +
            kpi('전체 판매금액', won(st.salesAmount), 'chart', '결제 완료 기준 · 클릭 ' + num(st.clicks) + '회 (전환 ' + pct(st.cvr) + ')', 'hero') +
            kpi('학생 제휴 수수료 합계', won(st.revenue), 'sparkle', '지급 예정액 · 매출 대비 ' + feeRatio + '%', 'coral') +
            kpi('총 판매량', num(st.leads) + '건', 'form', '결제 완료 기준 · 활성 캠페인 ' + num(st.activeCampaigns) + ' / ' + campaigns.length + '개') +
            kpi('1위 파트너 실적', topShort, 'link', topRef ? (won(topRef.revenue) + ' · 결제 완료 ' + num(topRef.leads) + '건') : '데이터 없음') +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head">' +
              '<div><h2>마케터별 실적</h2><p>누구 링크로 들어와 몇 명이 신청했는지</p></div>' +
              '<div class="filters">' +
                '<select id="fCampaign" aria-label="캠페인 필터">' + campOptions + '</select>' +
                '<select id="fRef" aria-label="파트너 필터">' + refOptions + '</select>' +
                '<select id="fPeriod" aria-label="기간 필터">' +
                  '<option value="all"' + (adminState.period === 'all' ? ' selected' : '') + '>전체 기간</option>' +
                  '<option value="2026-12"' + (adminState.period === '2026-12' ? ' selected' : '') + '>2026년 12월</option>' +
                  '<option value="2026-11"' + (adminState.period === '2026-11' ? ' selected' : '') + '>2026년 11월</option>' +
                  '<option value="2026-10"' + (adminState.period === '2026-10' ? ' selected' : '') + '>2026년 10월</option>' +
                  '<option value="7"' + (adminState.period === '7' ? ' selected' : '') + '>최근 7일</option>' +
                  '<option value="30"' + (adminState.period === '30' ? ' selected' : '') + '>최근 30일</option>' +
                '</select>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th class="th-rank">#</th><th>파트너</th><th class="ta-r">클릭</th><th class="ta-r">신청</th><th class="ta-r">전환율</th><th class="ta-r">예상 정산액</th><th class="th-bar">비중</th></tr></thead>' +
                '<tbody>' + refRows + '</tbody>' +
                '<tfoot><tr><td></td><td>합계</td><td class="num">' + num(st.clicks) + '</td><td class="num">' + num(st.leads) + '</td><td class="num">' + pct(st.cvr) + '</td><td class="num strong">' + won(st.revenue) + '</td><td></td></tr></tfoot>' +
              '</table>' +
            '</div>' +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head">' +
              '<div><h2>신청 DB</h2><p>접수된 신청 목록 · 최대 60건 표시</p></div>' +
              '<div class="panel-actions">' +
                '<button class="btn btn-ghost btn-sm" type="button" id="togglePhone">' + icon('eye') + (adminState.showPhone ? '번호 가리기' : '번호 보기') + '</button>' +
                '<button class="btn btn-dark btn-sm" type="button" id="csvLeads">' + icon('down') + 'CSV 내보내기</button>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table table-leads">' +
                '<thead><tr><th>접수일시</th><th>이름</th><th>연락처</th><th>캠페인</th><th>추천인</th><th>상태</th></tr></thead>' +
                '<tbody>' + leadRows + '</tbody>' +
              '</table>' +
            '</div>' +
            '<div class="panel-foot"><span>총 ' + num(leads.length) + '건</span><button class="link-btn" type="button" id="csvClicks">클릭 로그 CSV</button></div>' +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head">' +
              '<div><h2>캠페인 관리</h2><p>강의 · 제휴링크를 직접 추가하고 ON/OFF 합니다</p></div>' +
              '<div class="panel-actions">' +
                '<button class="btn btn-tiny-ghost" type="button" id="resetData">' + icon('reset') + '데모 데이터 초기화</button>' +
                '<button class="btn btn-primary btn-sm" type="button" id="addCampaign">' + icon('plus') + '캠페인 추가</button>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table table-camp">' +
                '<thead><tr><th>캠페인</th><th class="ta-r">클릭</th><th class="ta-r">신청</th><th class="ta-r">전환율</th><th class="ta-r">예상 정산</th><th class="td-act">상태 / 관리</th></tr></thead>' +
                '<tbody>' + campRows + '</tbody>' +
              '</table>' +
            '</div>' +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head">' +
              '<div><h2>수강생 인증 강의 · 기수 관리</h2><p>수강생이 파트너 가입 시 선택할 수 있는 강의 목록과 인증코드를 관리합니다</p></div>' +
              '<div class="panel-actions">' +
                '<button class="btn btn-primary btn-sm" type="button" id="addCourse">' + icon('plus') + '강의 · 기수 추가</button>' +
              '</div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th>강의 · 기수명</th><th>인증 방식</th><th class="td-act">관리</th></tr></thead>' +
                '<tbody>' + courseRows + '</tbody>' +
              '</table>' +
            '</div>' +
          '</section>' +

          '<section class="panel">' +
            '<div class="panel-head">' +
              '<div><h2>가입 파트너 정산 정보</h2><p>수강생 인증을 거쳐 가입한 파트너의 강의·연락처·정산 계좌 (관리자 전용)</p></div>' +
            '</div>' +
            '<div class="table-wrap">' +
              '<table class="table">' +
                '<thead><tr><th>코드</th><th>이름</th><th>수강 강의·기수</th><th>연락처</th><th>정산 계좌</th></tr></thead>' +
                '<tbody>' + partnerInfoRows + '</tbody>' +
              '</table>' +
            '</div>' +
          '</section>' +

          '<p class="admin-note">' + icon('shield') + ' ' +
            (((S.apiStatus && S.apiStatus().mode === 'api')
              ? '구글 시트에서 불러온 실데이터입니다. 캠페인 수정 · 신청 상태 변경도 시트에 바로 반영됩니다.'
              : '지금은 브라우저(localStorage)에 저장된 데모 데이터입니다. config.js 의 API_URL 을 채우면 시트 실데이터로 전환됩니다.')) +
          '</p>' +
        '</div>' +
      '</main>' + footerHtml();

    bindAdmin();
  }

  function kpi(label, value, ico, sub, tone) {
    var cls = tone === 'hero' ? ' kpi-hero' : (tone ? ' kpi-coral' : '');
    return '<article class="kpi' + cls + '">' +
      '<div class="kpi-top"><span class="kpi-ico">' + icon(ico) + '</span><span class="kpi-label">' + esc(label) + '</span></div>' +
      '<div class="kpi-value">' + value + '</div>' +
      '<div class="kpi-sub">' + esc(sub) + '</div>' +
    '</article>';
  }
  function recentClicks(days) {
    var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (days - 1));
    return S.getClicks({ since: d }).length;
  }
  function recentLeads(days) {
    var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (days - 1));
    return S.getLeads({ since: d }).length;
  }
  function maskPhone(p) {
    return String(p || '').replace(/(\d{3})-(\d{2})\d{2}-(\d{2})\d{2}/, '$1-$2**-$3**');
  }

  function bindAdmin() {
    var lo = document.getElementById('adminLogout');
    if (lo) lo.addEventListener('click', function () {
      setAdmin(false);
      adminState = { campaign: 'all', ref: 'all', period: 'all', showPhone: false };
      renderAdmin();
      toast('관리자 화면을 잠갔습니다');
    });

    var pwBtn = document.getElementById('adminPwBtn');
    if (pwBtn) pwBtn.addEventListener('click', openPwModal);

    var f1 = document.getElementById('fCampaign');
    var f2 = document.getElementById('fRef');
    var f3 = document.getElementById('fPeriod');
    if (f1) f1.addEventListener('change', function () { adminState.campaign = f1.value; renderAdmin(); });
    if (f2) f2.addEventListener('change', function () { adminState.ref = f2.value; renderAdmin(); });
    if (f3) f3.addEventListener('change', function () { adminState.period = f3.value; renderAdmin(); });

    var tp = document.getElementById('togglePhone');
    if (tp) tp.addEventListener('click', function () { adminState.showPhone = !adminState.showPhone; renderAdmin(); });

    var cl = document.getElementById('csvLeads');
    if (cl) cl.addEventListener('click', function () {
      var list = S.getLeads(periodFilter());
      download('loa-leads-' + S.ymd(new Date()) + '.csv', S.leadsToCSV(list));
    });
    var cc = document.getElementById('csvClicks');
    if (cc) cc.addEventListener('click', function () {
      var list = S.getClicks(periodFilter());
      download('loa-clicks-' + S.ymd(new Date()) + '.csv', S.clicksToCSV(list));
    });

    document.querySelectorAll('[data-lead]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        S.updateLead(sel.getAttribute('data-lead'), { status: sel.value });
        toast('상태가 ' + sel.value + '(으)로 변경되었습니다');
      });
    });
    document.querySelectorAll('[data-toggle]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = S.toggleCampaign(b.getAttribute('data-toggle'));
        toast(c.name + ' · ' + (c.status === 'on' ? 'ON' : 'OFF') + '로 변경');
        renderAdmin();
      });
    });
    document.querySelectorAll('[data-vis]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = S.toggleOffVisibility(b.getAttribute('data-vis'));
        toast(c.name + ' · OFF 시 ' + (c.showWhenOff ? '마감 상태로 노출' : '목록에서 숨김'));
        renderAdmin();
      });
    });
    document.querySelectorAll('[data-edit]').forEach(function (b) {
      b.addEventListener('click', function () { openCampaignModal(S.getCampaign(b.getAttribute('data-edit'))); });
    });
    document.querySelectorAll('[data-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-del');
        var c = S.getCampaign(id);
        openConfirm('캠페인을 삭제할까요?', (c ? '"' + c.name + '" ' : '') + '캠페인이 목록에서 삭제됩니다.', function () {
          S.deleteCampaign(id);
          renderAdmin();
          toast('캠페인이 삭제되었습니다');
        }, '삭제');
      });
    });
    var add = document.getElementById('addCampaign');
    if (add) add.addEventListener('click', function () { openCampaignModal(null); });
    var addCrs = document.getElementById('addCourse');
    if (addCrs) addCrs.addEventListener('click', function () { openCourseModal(null); });
    document.querySelectorAll('[data-crs-edit]').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = S.getCourses().filter(function (x) { return x.id === b.getAttribute('data-crs-edit'); })[0];
        if (c) openCourseModal(c);
      });
    });
    document.querySelectorAll('[data-crs-del]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = b.getAttribute('data-crs-del');
        openConfirm('강의를 삭제할까요?', '가입 목록에서 해당 강의·기수가 제외됩니다.', function () {
          S.deleteCourse(id);
          renderAdmin();
          toast('강의가 삭제되었습니다');
        }, '삭제');
      });
    });

    var reset = document.getElementById('resetData');
    if (reset) reset.addEventListener('click', function () {
      openConfirm('데모 데이터를 초기화할까요?', '지금까지 만든 캠페인·신청 기록이 모두 지워지고 처음 상태로 돌아갑니다.', function () {
        S.reset();
        adminState = { campaign: 'all', ref: 'all', period: 'all', showPhone: false };
        renderAdmin();
        toast('데모 데이터를 초기화했습니다');
      });
    });
  }

  function openCourseModal(c) {
    var isEdit = !!c;
    c = c || { id: 'crs_' + Date.now().toString(36), name: '', authCode: '' };
    modalRoot.innerHTML =
      '<div class="modal-backdrop" id="crBackdrop">' +
        '<div class="modal modal-sm" role="dialog" aria-modal="true">' +
          '<div class="modal-head">' +
            '<div><span class="modal-eyebrow">COURSE AUTH</span><h3>' + (isEdit ? '강의 · 기수 수정' : '인증 강의 · 기수 추가') + '</h3></div>' +
            '<button class="modal-x" type="button" id="crClose" aria-label="닫기">' + icon('close') + '</button>' +
          '</div>' +
          '<form id="crsForm" class="modal-form">' +
            '<div class="field field-full"><label for="cr-name">강의 · 기수명</label>' +
              '<input id="cr-name" name="name" type="text" value="' + esc(c.name) + '" placeholder="예: 피클로 수익화하기 3기" required></div>' +
            '<div class="field field-full"><label for="cr-code">수강생 인증코드 (선택)</label>' +
              '<input id="cr-code" name="authCode" type="text" value="' + esc(c.authCode || '') + '" placeholder="비워두면 강의 선택만으로 가입 가능"></div>' +
            '<div class="modal-actions field-full">' +
              '<button class="btn btn-ghost" type="button" id="crCancel">취소</button>' +
              '<button class="btn btn-primary" type="submit">' + (isEdit ? '저장' : '추가') + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';
    function close() { modalRoot.innerHTML = ''; }
    document.getElementById('crClose').addEventListener('click', close);
    document.getElementById('crCancel').addEventListener('click', close);
    document.getElementById('crBackdrop').addEventListener('click', function (e) { if (e.target.id === 'crBackdrop') close(); });
    document.getElementById('crsForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = e.target.name.value.trim();
      if (!name) return;
      S.upsertCourse({ id: c.id, name: name, authCode: e.target.authCode.value.trim() });
      close();
      renderAdmin();
      toast(isEdit ? '강의가 수정되었습니다' : '강의가 추가되었습니다');
    });
  }

  function openConfirm(title, body, onOk, okLabel) {
    modalRoot.innerHTML =
      '<div class="modal-backdrop" id="cfBackdrop">' +
        '<div class="modal modal-sm" role="dialog" aria-modal="true">' +
          '<h3>' + esc(title) + '</h3>' +
          '<p class="modal-sub">' + esc(body) + '</p>' +
          '<div class="modal-actions">' +
            '<button class="btn btn-ghost" type="button" id="cfNo">취소</button>' +
            '<button class="btn btn-primary" type="button" id="cfYes">' + esc(okLabel || '초기화') + '</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    function close() { modalRoot.innerHTML = ''; }
    document.getElementById('cfNo').addEventListener('click', close);
    document.getElementById('cfYes').addEventListener('click', function () { close(); onOk(); });
    document.getElementById('cfBackdrop').addEventListener('click', function (e) { if (e.target.id === 'cfBackdrop') close(); });
  }

  function openPwModal() {
    if (!modalRoot) return;
    modalRoot.innerHTML =
      '<div class="modal-backdrop" id="pwBackdrop">' +
        '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="pwTitle">' +
          '<div class="modal-head">' +
            '<div><span class="modal-eyebrow">SECURITY</span><h3 id="pwTitle">관리자 비밀번호 변경</h3></div>' +
            '<button class="modal-x" type="button" id="pwClose" aria-label="닫기">' + icon('close') + '</button>' +
          '</div>' +
          '<form id="pwForm" class="modal-form">' +
            '<div class="field field-full"><label for="pw-cur">현재 비밀번호</label>' +
              '<input id="pw-cur" name="cur" type="password" placeholder="현재 비밀번호" required></div>' +
            '<div class="field field-full"><label for="pw-new">새 비밀번호</label>' +
              '<input id="pw-new" name="next" type="password" minlength="4" placeholder="4자 이상 새 비밀번호" required></div>' +
            '<div class="field field-full"><label for="pw-chk">새 비밀번호 확인</label>' +
              '<input id="pw-chk" name="chk" type="password" minlength="4" placeholder="새 비밀번호 다시 입력" required></div>' +
            '<p class="hint field-full">변경한 비밀번호는 현재 브라우저에 저장됩니다. 다른 기기에서는 기존 비밀번호로 열립니다.</p>' +
            '<div class="modal-actions field-full">' +
              '<button class="btn btn-ghost" type="button" id="pwCancel">취소</button>' +
              '<button class="btn btn-primary" type="submit">비밀번호 저장</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';
    function close() { modalRoot.innerHTML = ''; }
    document.getElementById('pwClose').addEventListener('click', close);
    document.getElementById('pwCancel').addEventListener('click', close);
    document.getElementById('pwBackdrop').addEventListener('click', function (e) { if (e.target.id === 'pwBackdrop') close(); });
    document.getElementById('pwForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var cur = f.cur.value;
      var expected = '';
      try { expected = localStorage.getItem('loa_admin_pw_custom') || ''; } catch (err) {}
      if (!expected) expected = String((CFG.admin && CFG.admin.password) || '');
      if (cur !== expected) { toast('현재 비밀번호가 맞지 않습니다'); return; }
      var next = f.next.value;
      if (next.length < 4) { toast('새 비밀번호는 4자 이상 입력해 주세요'); return; }
      if (next !== f.chk.value) { toast('새 비밀번호 확인이 일치하지 않습니다'); return; }
      try { localStorage.setItem('loa_admin_pw_custom', next); } catch (err) {}
      close();
      toast('관리자 비밀번호가 변경되었습니다');
    });
  }

  /* ---------------- 캠페인 추가/수정 모달 ---------------- */
  function openCampaignModal(c) {
    var isEdit = !!c;
    c = c || { name: '', type: 'form', category: '무료 특강', payout: 15000, payoutNote: '전환 1건당', status: 'on', target: '', short: '', description: '', notice: '' };
    var id = c.id || ('c' + Date.now().toString(36));
    var hero = c.hero || {};
    var meta = Array.isArray(hero.meta) ? hero.meta : [];
    function metaVal(k, fallback) {
      var found = meta.filter(function (m) { return m.k === k; })[0];
      return found ? found.v : (fallback || '');
    }
    modalRoot.innerHTML =
      '<div class="modal-backdrop" id="cmBackdrop">' +
        '<div class="modal modal-lg" role="dialog" aria-modal="true" aria-labelledby="cmTitle">' +
          '<div class="modal-head">' +
            '<div><span class="modal-eyebrow">CAMPAIGN</span><h3 id="cmTitle">' + (isEdit ? '캠페인 수정' : '새 캠페인 추가') + '</h3></div>' +
            '<button class="modal-x" type="button" id="cmClose" aria-label="닫기">' + icon('close') + '</button>' +
          '</div>' +
          '<form id="campForm" class="modal-form">' +
            '<div class="field field-full"><label for="cm-name">캠페인 이름</label>' +
              '<input id="cm-name" name="name" type="text" value="' + esc(c.name) + '" placeholder="예: 피클로 수익화하기 무료 특강" required></div>' +
            '<div class="field"><label for="cm-type">유형</label>' +
              '<select id="cm-type" name="type">' +
                '<option value="form"' + (c.type === 'form' ? ' selected' : '') + '>A · 자체 신청 폼</option>' +
                '<option value="link"' + (c.type === 'link' ? ' selected' : '') + '>B · 외부 제휴링크</option>' +
              '</select></div>' +
            '<div class="field"><label for="cm-cat">카테고리</label>' +
              '<input id="cm-cat" name="category" type="text" value="' + esc(c.category || '') + '" placeholder="무료 특강 / 법률 / 렌탈"></div>' +
            '<div class="field"><label for="cm-payout">건당 단가 (원)</label>' +
              '<input id="cm-payout" name="payout" type="number" min="0" step="1000" value="' + esc(c.payout || 0) + '"></div>' +
            '<div class="field"><label for="cm-note">단가 표기</label>' +
              '<input id="cm-note" name="payoutNote" type="text" value="' + esc(c.payoutNote || '') + '" placeholder="전환 1건당"></div>' +
            '<div class="field"><label for="cm-badge">상단 배지 문구</label>' +
              '<input id="cm-badge" name="heroBadge" type="text" value="' + esc(hero.badge || '') + '" placeholder="예: 1월 특강 · 무료 신청"></div>' +
            '<div class="field"><label for="cm-date">일시 <span class="opt">(메인 배너 표시)</span></label>' +
              '<input id="cm-date" name="metaDate" type="text" value="' + esc(metaVal('일시')) + '" placeholder="예: 1월 12일 (화) 21:00"></div>' +
            '<div class="field"><label for="cm-format">진행 방식</label>' +
              '<input id="cm-format" name="metaFormat" type="text" value="' + esc(metaVal('진행')) + '" placeholder="예: 온라인 라이브 90분"></div>' +
            '<div class="field"><label for="cm-fee">참가비 · 정원</label>' +
              '<input id="cm-fee" name="metaFee" type="text" value="' + esc(metaVal('참가비')) + '" placeholder="예: 무료 (정원 100명)"></div>' +
            '<div class="field field-full"><label for="cm-target">외부 제휴 URL <span class="opt">(유형 B 필수)</span></label>' +
              '<input id="cm-target" name="target" type="url" value="' + esc(c.target || '') + '" placeholder="https://..."></div>' +
            '<div class="field field-full"><label for="cm-short">한 줄 소개</label>' +
              '<input id="cm-short" name="short" type="text" value="' + esc(c.short || '') + '" placeholder="파트너 목록에 보이는 한 줄"></div>' +
            '<div class="field field-full"><label for="cm-desc">상세 설명</label>' +
              '<textarea id="cm-desc" name="description" rows="3" placeholder="캠페인 설명">' + esc(c.description || '') + '</textarea></div>' +
            '<div class="field field-full"><label>상태</label>' +
              '<div class="seg" role="radiogroup">' +
                '<label class="seg-item"><input type="radio" name="status" value="on"' + (c.status === 'on' ? ' checked' : '') + '><span>ON · 공개</span></label>' +
                '<label class="seg-item"><input type="radio" name="status" value="off"' + (c.status !== 'on' ? ' checked' : '') + '><span>OFF (마감)</span></label>' +
              '</div></div>' +
            '<div class="field field-full"><label><input type="checkbox" id="cm-show-off" name="showWhenOff"' + (c.showWhenOff ? ' checked' : '') + '> OFF(마감) 상태일 때도 메인·파트너 목록에 "모집 마감"으로 보여주기</label></div>' +
            '<div class="modal-actions field-full">' +
              '<button class="btn btn-ghost" type="button" id="cmCancel">취소</button>' +
              '<button class="btn btn-primary" type="submit">' + (isEdit ? '변경 저장' : '캠페인 추가') + '</button>' +
            '</div>' +
          '</form>' +
        '</div>' +
      '</div>';

    function close() { modalRoot.innerHTML = ''; }
    document.getElementById('cmClose').addEventListener('click', close);
    document.getElementById('cmCancel').addEventListener('click', close);
    document.getElementById('cmBackdrop').addEventListener('click', function (e) { if (e.target.id === 'cmBackdrop') close(); });

    document.getElementById('campForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var f = e.target;
      var name = f.name.value.trim();
      if (!name) { toast('캠페인 이름을 입력해 주세요'); return; }
      var type = f.type.value;
      var target = f.target.value.trim();
      if (type === 'link' && !/^https?:\/\//.test(target)) { toast('외부 제휴 URL을 https:// 로 입력해 주세요'); return; }
      var nextMeta = [];
      if (f.metaDate.value.trim()) nextMeta.push({ k: '일시', v: f.metaDate.value.trim() });
      if (f.metaFormat.value.trim()) nextMeta.push({ k: '진행', v: f.metaFormat.value.trim() });
      if (f.metaFee.value.trim()) nextMeta.push({ k: '참가비', v: f.metaFee.value.trim() });
      var data = {
        id: id, name: name, type: type,
        category: f.category.value.trim() || '기타',
        payout: Number(f.payout.value) || 0,
        payoutNote: f.payoutNote.value.trim() || '전환 1건당',
        target: target,
        short: f.short.value.trim(),
        description: f.description.value.trim(),
        status: f.querySelector('input[name="status"]:checked').value,
        showWhenOff: !!(f.querySelector('#cm-show-off') && f.querySelector('#cm-show-off').checked),
        hero: {
          badge: f.heroBadge.value.trim() || hero.badge || (type === 'form' ? '무료 특강' : '제휴 캠페인'),
          title: hero.title || name,
          sub: hero.sub || f.description.value.trim() || '',
          meta: nextMeta.length ? nextMeta : (hero.meta || []),
          points: hero.points || []
        }
      };
      if (!isEdit) {
        data.notice = '본 페이지는 제휴 캠페인 안내 페이지입니다.';
        data.curriculum = [];
      }
      S.upsertCampaign(data);
      close();
      renderAdmin();
      toast(isEdit ? '캠페인이 수정되었습니다' : '캠페인이 추가되었습니다');
    });
  }

  /* =====================================================================
     라우터
     ===================================================================== */
  // 페이지 안에서 이동하는 앵커(#apply 등)는 화면을 다시 그리지 않고 브라우저 스크롤에 맡깁니다.
  var IN_PAGE_ANCHORS = { apply: 1, curriculum: 1, operator: 1, main: 1 };

  function route() {
    var hash = window.location.hash.replace(/^#\/?/, '');
    if (hash === 'partner') { renderPartner(); }
    else if (hash === 'admin') { renderAdmin(); }
    else if (IN_PAGE_ANCHORS[hash] && app.querySelector('main')) { return; }
    else { renderLanding(); }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', route);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') modalRoot.innerHTML = '';
  });

  // 시작
  S.load();
  route();

  // 구글 시트 연결 모드: 캐시로 먼저 그리고, 뒤에서 최신 데이터로 한 번 더 그립니다.
  if (S.isApi && S.isApi()) {
    S.syncFromApi().then(function (ok) {
      var el = document.activeElement;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (document.querySelector('.modal-backdrop')) return;
      route();
    });
  }
})();
