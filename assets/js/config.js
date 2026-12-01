/* =========================================================================
   로아픽 (LOA PICK) — 환경 설정
   ★ 실제 운영 전에 이 파일 하나만 고치면 됩니다.
   ========================================================================= */
window.LOA_CONFIG = {
  brand: 'LOA PICK',
  brandKo: '로아픽',
  ownerName: '로아',

  /* ---------------- 1. 저장 모드 ----------------
     'local' : 브라우저 localStorage (지금 체험용 · 데모 데이터)
     'api'   : 아래 API_URL(구글 Apps Script 웹앱)에서 읽고 씁니다.
               → API_URL만 채우고 'api'로 바꾸면 바로 실데이터 모드.
     ------------------------------------------------------------------ */
  dataMode: 'api',
  storageKey: 'loa_partners_v2',

  /* ---------------- 2. 구글 시트 연동 ----------------
     ① google-apps-script.js 를 내 구글 시트에 붙여넣고 [setup] 실행
     ② 웹앱으로 배포 → 나온 주소를 그대로 아래에 붙여넣기
     ③ dataMode 를 'api' 로 변경 → 끝.
     ------------------------------------------------------------------ */
  API_URL: 'https://script.google.com/macros/s/AKfycbwapUTHJvyxK8ycoCsC3t8TaFDfCSdsQGWfURFxlrRypfMvEzHXcLMzWB5pkqjTzyLK/exec',
  API_TOKEN: 'loapick_2026_secret',   // Apps Script 의 TOKEN 과 같은 값 (권장 · 비워두면 검사 안 함)
  apiEndpoint: '',      // (이전 이름) API_URL 이 비어 있을 때만 사용됩니다.

  // 구글 시트 (관리자 화면의 "시트 열기" 링크용 · 선택)
  sheetUrl: 'https://docs.google.com/spreadsheets/d/1-a-FddHqHbObxxYLin31gevRSuKY-XkW-pU2O0uRlM4/edit',

  /* ---------------- 3. 관리자 잠금 ----------------
     관리자 탭은 이 비밀번호를 넣어야 열립니다.
     · 지금은 테스트 비밀번호 loa1234
     · 실제 배포 전 반드시 바꾸고 showTestHint 를 false 로!
     · 화면 잠금은 '가벼운 잠금'입니다. 배포 시에는 서버 인증(구글 로그인 등)을
       함께 두는 것을 권장합니다. (google-apps-script.js 의 TOKEN 과 함께 사용)
     ------------------------------------------------------------------ */
  admin: {
    password: 'loa1234',
    sessionKey: 'loa_admin_ok',
    showTestHint: false      // 화면에 테스트 비밀번호 안내 표시
    hint: 'loa1234'
  },

  /* ---------------- 4. 기타 ---------------- */
  leadPrefix: 'LOA',
  seedDemoData: true         // local 모드에서 처음 열 때 데모 데이터 생성
};
