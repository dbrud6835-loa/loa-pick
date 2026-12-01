# 로아픽 (LOA PICK) — 미니 CPA 제휴 플랫폼 1차 프로토타입

> 🌐 **공개 주소: https://dbrud6835-loa.github.io/loa-pick/**
>
> 이 저장소는 GitHub Pages 배포본이라 웹사이트 실행 파일(`index.html`, `assets/`)만 담고 있습니다.
> 구글 시트 연동 템플릿(`google-apps-script.js`)과 캡처·점검 스크립트(`scripts/`)는 개발용이라 저장소에 올리지 않았습니다.

로아 님 전용 제휴(CPA) 플랫폼의 **프론트엔드 프로토타입**입니다.
빌드 도구 없이 순수 HTML / CSS / JavaScript 로 동작하며, 지금은 브라우저 `localStorage`에 저장합니다.
`config.js` 의 `API_URL` 만 채우면 **구글 시트(Apps Script) 실데이터 모드**로 바로 전환됩니다.

---

## 1. 화면 3종 + 관리자 잠금

| 화면 | 주소 | 설명 |
|---|---|---|
| ① 방문자 캠페인 랜딩 | `index.html?c=pickle-free&ref=kim` | `c`(캠페인 ID)와 `ref`(파트너 코드)를 자동 인식 · 로아 캐릭터/운영자 소개 포함 |
| ② 파트너 링크 발급기 | `index.html#/partner` | 내 코드 입력 → 캠페인별 추적 링크 원클릭 복사 |
| ③ 관리자 잠금 | `index.html#/admin` | **비밀번호 입력 화면**이 먼저 뜸 (기본 `loa1234`) |
| ③-1 관리자 대시보드 | 잠금 해제 후 | 클릭·신청·전환율·예상 정산 · 신청 DB · 캠페인 관리 |

### 관리자 잠금
- 비밀번호는 `assets/js/config.js` 의 `admin.password` 에 있습니다. (기본 테스트 비번 `loa1234`)
- 한 번 넣으면 `sessionStorage` 에 유지되어 새로고침해도 열려 있고, 대시보드 오른쪽 위 **`잠금`** 버튼으로 다시 잠급니다. (탭/브라우저를 닫으면 자동 해제)
- 테스트 비밀번호 안내 문구는 `admin.showTestHint` 로 켜고 끕니다. **실제 배포 전에는 `false` + 새 비밀번호**로 바꾸세요.
- 화면 잠금은 소스를 보면 열리는 '가벼운 잠금'입니다. 실제 배포 시에는 Apps Script `TOKEN` 과 함께 **서버 인증(구글 로그인 등)** 을 두는 것을 권장합니다.

### 캠페인 유형
- **타입 A · 자체 신청 폼** — 히어로 + 커리큘럼 + 신청 폼(이름/연락처/동의). 제출하면 `ref`·`campaign`·`timestamp`·`name`·`phone`이 저장되고 접수번호가 있는 완료 화면이 뜹니다.
- **타입 B · 외부 제휴링크** — CTA 클릭 시 `ref`·`campaign` 클릭 로그를 남기고, 이동 안내 모달(목적지 주소 + 누적 클릭 수)을 띄운 뒤 실제 제휴 URL로 이동합니다.

### 기본 캠페인 5종
| ID | 이름 | 유형 | 건당 단가 | 상태 |
|---|---|---|---|---|
| `pickle-free` | 피클로 수익화하기 무료 특강 | A 신청폼 | 15,000원 | ON |
| `jeil` | 제일법무사 개인회생 무료 상담 | B 제휴링크 | 40,000원 | ON |
| `coway` | 코웨이 정수기 렌털 | B 제휴링크 | 20,000원 | ON |
| `isabang` | [당근] 서경석의 이사방 | B 제휴링크 | 20,000원 | OFF |
| `coupang` | 쿠팡 추천템 큐레이션 | B 제휴링크 | 3,000원 | ON |

> 관리자 화면의 **캠페인 추가/수정**에서 언제든 바꿀 수 있습니다. (`api` 모드에서는 시트에 바로 저장)

---

## 2. 로아 캐릭터 · 브랜드 이미지

| 파일 | 쓰는 곳 |
|---|---|
| `assets/img/loa-avatar.png` | 상단 헤더 로고 아바타 · 히어로 운영자 칩 · 운영자 카드 명판 · 관리자 잠금 화면 |
| `assets/img/loa-unnie-cut.png` | 방문자 랜딩 **운영자 소개(OPERATOR)** 섹션의 큰 캐릭터 (배경 제거본) |
| `assets/img/loa-unnie-waving.png` | 원본(배경 포함) — `downloads/loa-unnie-waving.png` 복사본 |
| `assets/img/loa-studio.jpg` | 관리자 잠금 화면 오른쪽 '로아픽 운영실' 사진 (원본 `lobiseo-office-banner-mac.png` 를 웹용으로 축소) |
| `assets/img/lobiseo-office-banner-mac.png` | 위 사진의 원본 복사본 |

> 캐릭터는 `#operator` 섹션과 헤더에 반영되어 있고, 랜딩 히어로에는 아바타 + "운영 · 로아 (LOA)" 칩으로 들어갑니다.
> 이미지를 바꾸려면 같은 파일명으로 덮어쓰면 됩니다. (투명 배경 캐릭터는 PNG 로)
> 현재 캐릭터 원본은 `downloads/loa-3d-character-final.png` (라벤더-크림 골지 니트 · 골드 목걸이 3D 버전)이고,
> 배경 제거·아바타 크롭은 `scripts/make-char.py` 로 재생성합니다. (`python3 scripts/make-char.py <원본.png> [얼굴cx 얼굴cy half]`)

---

## 3. 실행 방법

```bash
# 방법 1 — 파일을 그대로 열기
open index.html

# 방법 2 — 로컬 서버 (권장: 클립보드·localStorage 동작이 가장 안정적)
python3 -m http.server 8000
# → http://localhost:8000/?c=pickle-free&ref=kim
```

---

## 4. 파일 구조

```
loa-cpa-hub/
├─ index.html                     # 껍데기 (앱이 #app 안에 렌더링)
├─ google-apps-script.js          # ★ 구글 시트 연동용 Apps Script (복사-붙여넣기 템플릿)
├─ assets/
│  ├─ css/styles.css              # 디자인 시스템 · 전체 레이아웃 · 반응형
│  ├─ img/                        # 로아 캐릭터 · 아바타 · 운영실 이미지
│  └─ js/
│     ├─ config.js                # 브랜드 · 저장 모드 · API_URL · 관리자 비밀번호 (여기만 고치면 됨)
│     ├─ store.js                 # 데이터 계층 (localStorage ↔ Google Sheets API)
│     └─ app.js                   # 해시 라우터 + 랜딩 / 파트너 / 관리자(잠금) 뷰
└─ scripts/                       # headless Chromium 캡처 · 점검 스크립트 (선택)
```

---

## 5. 구글 시트 연결 (3분)

1. 새 구글 시트 → **확장 프로그램 → Apps Script**
2. 기본 코드를 지우고 `google-apps-script.js` **전체를 붙여넣기** → 저장
3. 함수 선택에서 **`setup` 실행** → 권한 승인
   → `campaigns` / `clicks` / `leads` / `refs` 시트 4개와 기본 캠페인 5종이 자동 생성됩니다.
4. **배포 → 새 배포 → 웹 앱**
   - 다음 사용자로 실행: **나**
   - 액세스 권한: **모든 사용자**
   → 나온 `https://script.google.com/macros/s/.../exec` 주소 복사
5. `assets/js/config.js` 수정

```js
dataMode: 'api',
API_URL: 'https://script.google.com/macros/s/AKfy.../exec',
API_TOKEN: '',        // Apps Script 의 TOKEN 과 같은 값 (권장)
```

새로고침하면 관리자 화면 배지가 **`Google Sheets 실데이터 연결됨`** 으로 바뀌고,
랜딩 클릭 · 신청 · 캠페인 수정이 시트에 기록됩니다.
주소가 틀리거나 배포 권한이 없으면 **`API 연결 확인 필요 · 로컬 캐시로 표시 중`** 으로 표시되고 화면은 데모 데이터로 계속 동작합니다.

### Apps Script 가 하는 일
| 요청 | 동작 |
|---|---|
| `GET ?action=ping` | 연결 확인 |
| `GET ?action=snapshot` | 캠페인·파트너·신청·클릭 전체 (JSONP 지원) |
| `GET ?action=campaigns` | 캠페인만 |
| `GET ?action=stats` | 캠페인별/파트너별 클릭·신청·전환율·예상 정산 |
| `POST {type:'click'}` | 클릭 로그 1행 추가 |
| `POST {type:'lead'}` | 신청 DB 저장 (id 기준 upsert) |
| `POST {type:'leadStatus'}` | 신청 상태 변경 |
| `POST {type:'campaignSave'}` | 캠페인 추가/수정 |

> - `TOKEN` 을 설정하면 모든 요청에 같은 토큰이 필요합니다. (config.js `API_TOKEN`)
> - 시트는 반드시 **로아 님 계정으로만 공유**하세요. 신청자 이름·연락처가 들어갑니다.
> - Apps Script 코드를 고치면 **배포 관리 → 편집 → 새 버전 배포** 를 해야 반영됩니다.

---

## 6. 데이터 구조 (`localStorage`, `api` 모드에서는 시트와 동일)

```json
{
  "campaigns": [
    { "id": "pickle-free", "name": "...", "type": "form|link", "category": "무료 특강",
      "payout": 15000, "payoutNote": "신청 1건당", "status": "on|off",
      "target": "https://...", "hero": { "badge": "", "title": "", "sub": "", "meta": [], "points": [] },
      "curriculum": [{ "t": "제목", "d": "설명" }], "notice": "" }
  ],
  "refs":   [{ "code": "kim", "name": "김파트너", "joined": "2026-11-18" }],
  "clicks": [{ "id": "clk_...", "campaign": "pickle-free", "ref": "kim",
               "ts": "2026-11-28T12:00:00.000Z", "device": "mobile", "kind": "view|outbound" }],
  "leads":  [{ "id": "lead_...", "no": "LOA-261201-1001", "campaign": "pickle-free", "ref": "kim",
               "name": "홍길동", "phone": "010-0000-0000", "consent": true,
               "status": "신규|연락완료|정산완료|취소", "ts": "..." }]
}
```

시트 컬럼은 `google-apps-script.js` 상단 `HEADERS` 와 같습니다.
(`hero`·`curriculum` 은 JSON 문자열로 한 셀에 저장)

---

## 7. GitHub Pages 배포

```bash
cd loa-cpa-hub
git init && git add . && git commit -m "feat: 로아픽 프로토타입 (캐릭터 · 관리자 잠금 · 시트 연동)"
git remote add origin https://github.com/<계정>/<저장소>.git
git push -u origin main
# GitHub → Settings → Pages → Branch: main / root
```

배포 후 링크는 실제 도메인 기준으로 자동 생성됩니다.
(데모에서 도메인만 바꿔 보려면 콘솔에서 `window.LOA_PUBLIC_BASE = 'https://...'` 지정)

---

## 8. 아직 없는 것 (2차 범위)

- **서버 인증** — 지금 잠금은 화면 잠금입니다. 실제 배포용 로그인(구글 OAuth 등)은 2차.
- 실제 전환 추적(포스트백) · 정산 확정 · 파트너별 정산서 발행
- 개인정보 파기 자동화
- 캠페인별 상세 랜딩 문구 에디터 (현재는 기본 5종의 히어로를 사용)
