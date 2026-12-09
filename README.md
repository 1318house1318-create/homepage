# 1318상상발전소 홈페이지

새 홈페이지(1318house.org) 코드입니다. 디자인과 고정 내용은 이 저장소에 있고, 소식은 노션 '소식' 데이터베이스에서, 영상은 유튜브 채널에서 자동으로 불러옵니다.

## 폴더

- `public/` — 화면(페이지, 스타일, 스크립트)
  - `index.html` 메인 · `naeil.html` 내일더하기 · `space.html` 공간(청카·딩가동2·4번지)
  - `news.html` 소식 목록 · `post.html` 글 상세 · `about.html` 법인소개 · `support.html` 후원
  - `assets/app.js` 맨 위 `SITE` 값에서 카카오톡·신청서·후원 링크를 고칩니다
  - `data/` 노션 연결 전 미리보기용 예시 데이터
- `functions/api/` — 노션·유튜브에서 자료를 가져오는 서버 함수
  - `news` 소식 목록 · `post/:id` 글 본문 · `videos` 유튜브 최신 영상
- `lib/notion.js` — 노션 연결 공통 코드

## Cloudflare Pages 설정

| 항목 | 값 |
|---|---|
| Framework preset | None |
| Build command | (비워 둠) |
| Build output directory | `public` |

환경 변수(Settings → Variables and Secrets):

| 이름 | 값 |
|---|---|
| `NOTION_TOKEN` | 노션 연결(Integration)의 비밀 토큰 — **Secret으로 저장** |
| `NOTION_DB` | `43142c37dfe5810a9633c15d06f272cf` (노션 '소식' 데이터베이스) |
| `YT_CHANNEL_ID` | (선택) 유튜브 채널 ID. 비워 두면 @1318house에서 자동으로 찾습니다 |

## 노션 연결

1. notion.so/profile/integrations → 새 연결(Internal) 만들기, 이름 `1318 홈페이지`, 권한은 '콘텐츠 읽기'만
2. 만든 연결의 토큰을 Cloudflare `NOTION_TOKEN`에 넣기
3. 노션 '홈페이지 관리' 페이지 → 오른쪽 위 ··· → 연결 → `1318 홈페이지` 추가

## 반영 시간

새 글은 최대 5분, 새 영상은 최대 15분 안에 홈페이지에 반영됩니다.
