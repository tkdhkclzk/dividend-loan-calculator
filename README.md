# 배당 ETF · 대출이자 현금흐름 계산기

배당 ETF 포트폴리오의 **세후 월 실수령 배당금**, **월 대출이자 차감 후 순현금흐름**, **금융소득종합과세(연 2,000만 원) 기준**을 한눈에 확인하는 무료 정적 웹 계산기입니다.

## 🌐 언어별 바로가기

| 언어 | 페이지 | 주소 |
| --- | --- | --- |
| 🇰🇷 한국어 (기본) | `index.html` | <https://tkdhkclzk.github.io/dividend-loan-calculator/> |
| 🇺🇸 English | `en/index.html` | <https://tkdhkclzk.github.io/dividend-loan-calculator/en/> |
| 🇯🇵 日本語 | `ja/index.html` | <https://tkdhkclzk.github.io/dividend-loan-calculator/ja/> |

세 페이지 모두 헤더의 **KO \| EN \| JA** 전환 버튼으로 서로 바로 이동할 수 있으며, 같은 `styles.css`·`app.js`를 공유합니다. 모든 버전의 금액 단위는 한국 원(KRW) 기준입니다(한국어: 만 원 · English: ₩10,000 · 日本語: 万ウォン).

## ✨ 주요 기능

- **월 대출이자 설정** — 원 단위 입력, 슬라이더(0~300만 원), 빠른 버튼(50만·100만·150만·200만 원)
- **포트폴리오 슬롯 (최대 5개)** — 종목명, 투자금(만 원 단위), 연 분배율(%), 과세 방식
  - `해외/일반 배당 15.4%` · `국내 타겟커버드콜(과세 비중 직접 입력, 예: 10~20%)` · `비과세`
  - 원클릭 프리셋: JEPQ, KODEX 200타겟위클리, JEPI, SCHD, TIGER 미국배당다우존스, QLD(성장/무배당)
  - 종목별 **환율 상승(+10%) 영향** 체크
- **실시간 대시보드**
  - 총 투자금, 가중평균 연 분배율(세전/세후)
  - 세전·세후 월/연 배당금
  - 월 대출이자 차감 후 **순현금흐름**(여유 초록 / 부족 빨강)
  - **금융소득종합과세 체크 게이지** — 과세 대상 연 금융소득 합계, 남은 여유분, 초과 경고, **환율 +10% 스트레스 테스트 토글**
  - 포트폴리오 비중 가로 막대 시각화(순수 CSS)와 배당 기여도
  - **배당 재투자 시뮬레이션** — 월 세후 배당의 X% 재투자 시 남는 현금, 1·3·5년 후 예상
- **편의 기능** — `localStorage` 자동 저장, `예시 불러오기 / 초기화`, `요약 텍스트 복사`(언어별), 라이트/다크 테마
- **모바일 우선 반응형** — 하단 고정 요약 바, 외부 프레임워크·CDN 없음(오프라인에서도 동작)

## 📌 프리셋 참고 수치

프리셋 버튼을 누르면 종목명·분배율·과세 방식이 채워집니다(투자금은 유지). 아래 분배율은 공개 자료를 참고한 **대략적인 참고 수치**로, 실제 분배율과 다릅니다. 언제든 직접 수정할 수 있습니다.

| 프리셋 | 참고 연 분배율 | 과세 방식 | 환율 +10% 영향 |
| --- | ---: | --- | --- |
| JEPQ | 약 11% | 해외/일반 배당 15.4% | 예 |
| KODEX 200타겟위클리커버드콜 | 약 23%(변동 큼) | 국내 타겟커버드콜 · 과세 비중 15% | 아니오 |
| JEPI | 약 7.5% | 해외/일반 배당 15.4% | 예 |
| SCHD | 약 3.8% | 해외/일반 배당 15.4% | 예 |
| TIGER 미국배당다우존스 | 약 1.8% | 해외/일반 배당 15.4% | 예 |
| QLD (성장/무배당) | 0% | 해외/일반 배당 15.4% | 아니오 |

## 🧮 계산 방식 (단순화 모델)

- **세금**: `과세 대상 금융소득 × 15.4%`
  - 해외/일반 배당 → 세전 분배금 전체가 과세 대상
  - 국내 타겟커버드콜 → 세전 분배금 × 과세 비중(%)
  - 비과세 → 세금 0, 금융소득 합계에서도 제외
- **세후 배당금** = 세전 분배금 − 세금
- **월 순현금흐름** = 세후 월 배당금 − 월 대출이자
- **금융소득종합과세 게이지**: 포트폴리오의 과세 대상 연 금융소득 + 다른 금융소득을 합쳐 연 2,000만 원 기준과 비교합니다. 초과 시 경고를 표시합니다.
- **환율 +10% 스트레스**: `환율 영향`을 체크한 종목의 세전 배당금을 10% 올려 모든 수치를 다시 계산합니다.
- **재투자 시뮬레이션**: 매월 세후 배당금의 지정 비율을 재투자해 투자금이 같은 세후 수익률로 복리 증가한다고 단순 가정합니다.

> 실제 세법(외국납부세액공제, 금융소득종합과세 세율, 건강보험료 등)과 차이가 있습니다. 이 도구는 참고용입니다.

## 🗂 파일 구조

```
dividend-loan-calculator/
├── index.html      # 한국어 (기본)
├── en/index.html   # English
├── ja/index.html   # 日本語
├── styles.css      # 공통 스타일 (라이트/다크)
├── app.js          # 공통 계산·렌더링·i18n (lang 속성으로 언어 결정)
├── sitemap.xml     # 3개 언어 URL + hreflang alternates
├── robots.txt      # 크롤링 허용 + sitemap 위치
├── apple-touch-icon.png
├── charts/         # OG·본문 차트 이미지 (2026-12-26)
└── README.md
```

## 🔎 검색엔진(Google Search Console)

- 각 페이지에 `canonical`, `hreflang`(ko/en/ja/x-default), `meta description`, Open Graph(`og:title`, `og:description`, `og:url`, `og:locale`) 태그가 들어 있습니다.
- `sitemap.xml`에 3개 URL이 `xhtml:link` hreflang과 함께 등록되어 있고, `robots.txt`가 이를 가리킵니다.
- Search Console에는 속성 `https://tkdhkclzk.github.io/dividend-loan-calculator/`(URL 접두어 방식)을 추가하고, `sitemap.xml`을 제출하면 됩니다. 소유권 확인은 HTML 태그·GitHub 저장소 연동 등 원하는 방법으로 하면 됩니다.
- 사이트맵 주소: <https://tkdhkclzk.github.io/dividend-loan-calculator/sitemap.xml>

## 🚀 로컬에서 실행

빌드 과정이 없습니다. `index.html`을 브라우저로 열거나,

```bash
python3 -m http.server 8000
# http://localhost:8000/ , /en/ , /ja/
```

## 🌐 GitHub Pages 배포

이 저장소는 `main` 브랜치 루트의 정적 파일을 그대로 배포합니다.

- 저장소 → **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/ (root)`**
- 첫 배포 후 1~3분 안에 아래 주소가 열립니다.
  - <https://tkdhkclzk.github.io/dividend-loan-calculator/>
  - <https://tkdhkclzk.github.io/dividend-loan-calculator/en/>
  - <https://tkdhkclzk.github.io/dividend-loan-calculator/ja/>

## 🔒 개인정보

- 모든 계산은 브라우저에서만 실행됩니다. 입력값은 서버로 전송되지 않으며, 이 브라우저의 `localStorage`에만 저장됩니다.
- 저장소에는 개인 정보나 개인의 보유·대출 내역이 포함되어 있지 않습니다. 모든 예시는 일반적인 예시 값입니다.

## ⚖️ 면책 문구

> 이 계산기는 **참고용 시뮬레이션**이며 실제 분배율·환율·세액은 변동될 수 있고, **투자 권유가 아닙니다**.

## 📅 업데이트 이력

- **2026-12-26 — 고도화 & SEO 개선 (KO · EN · JA)**
  - 상단 히어로(안내 문구) 추가, 헤더에 **허브(Web Tools) 링크**와 `KO | EN | JA` 언어 스위처 유지
  - **가이드·비교표 3종·차트·계산 예시 3가지·자주 하는 실수·FAQ 9문항·계산 가정** 섹션 추가
    - 표 1: 같은 세전 연 배당 600만 원, 과세 방식별 세금·세후 배당
    - 표 2: 연 분배율별 금융소득 2,000만 원 도달 투자금
    - 표 3: 월 대출이자 50·100·150만 원을 배당으로 덮는 데 필요한 투자금
    - 차트: `charts/dividend-loan-2026-12-26-{ko,en,ja}.png` (OG 이미지 겸용)
  - **JSON-LD** `WebApplication` + `FAQPage` + `BreadcrumbList`, `og:image`/`twitter:card`, `apple-touch-icon`, `preconnect`, AdSense·GA4 스크립트 추가
  - 푸터에 **소개·개인정보처리방침·문의·면책조항(web-tools 4페이지)** 링크와 SNS 팔로우 블록 추가
  - **함께 쓰면 좋은 무료 도구 5종**(Web Tools 허브·종목별 배당금·대출이자·ISA·연금저축·복리) 및 **자체 블로그·구글 블로그 글** 양방향 링크
  - 모바일(390px) 비교표는 가로 스와이프(`.table-wrap` + 셀 `min-width: 96px` + `word-break: break-word`)로 읽기 가능

---

## English (summary)

**Dividend ETF · Loan Interest Cash Flow Calculator** — a free static web tool (no build step) that estimates after-tax monthly dividends, net monthly cash flow after loan interest, and how close your financial income is to Korea's ₩20 million comprehensive taxation threshold.

- Live: <https://tkdhkclzk.github.io/dividend-loan-calculator/en/>
- Amounts are in Korean won (KRW). Preset yields are approximate reference figures only.
- Everything runs in your browser; inputs stay in `localStorage`. Not investment advice.
- Switch languages with the **KO | EN | JA** control in the header.

## 日本語（概要）

**配当ETF・ローン利息 キャッシュフロー計算機** — 税引後の月間分配金、ローン利息差引後の純キャッシュフロー、金融所得総合課税（年2,000万ウォン）の基準までの余裕を確認できる無料の静的Webツールです（ビルド不要）。

- 公開ページ：<https://tkdhkclzk.github.io/dividend-loan-calculator/ja/>
- 金額はすべて韓国ウォン（KRW）建て。プリセットの分配率はおおよその参考値です。
- 計算はすべてブラウザ内で完結し、入力値は `localStorage` にのみ保存されます。投資助言ではありません。
- ヘッダーの **KO | EN | JA** で言語を切り替えられます。
