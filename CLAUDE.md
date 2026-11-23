# Found It. — 팀 개발 가이드

학교 분실물·습득물 공유 웹 서비스 (소프트웨어공학 팀 프로젝트, 4인).

## 반드시 참고할 문서
- **요구사항 명세서: [`docs/requirements.md`](docs/requirements.md)** — 기능·필수값·상태 정책의 기준. 구현이 명세와 다르면 명세를 따르고, 명세가 애매하거나 Figma와 충돌하면 임의로 정하지 말고 팀에 확인한다.
- Figma 화면 정리: [`docs/figma-screens.md`](docs/figma-screens.md)

## 기술 스택
- React 18 + Vite + TypeScript, React Router v6
- 스타일: **일반 CSS** (컴포넌트마다 `.css` 파일), 색상 등은 `src/styles/global.css`의 CSS 변수 사용 (`var(--color-primary)` 등). Tailwind 사용 안 함.
- 지도: 카카오맵 (`src/lib/kakaoMap.ts` 공용 로더 사용, 키는 `.env`의 `VITE_KAKAO_MAP_KEY` → `.env.example` 참고)
- 백엔드: Supabase (예정)

## 폴더 구조
```
src/
  pages/        # 라우트 단위 화면 (HomePage ...)
  components/   # 재사용 컴포넌트 (Header, PostCard, CampusMap ...)
  constants/    # 카테고리, 보관 방식 등 상수
  types/        # 공통 타입 (post.ts ...)
  lib/          # 외부 SDK 로더 등
  data/         # 백엔드 연결 전 임시 데이터
  styles/       # global.css
```
- 라우트는 `src/App.tsx`에 추가한다.
- CSS 클래스는 전역이므로 화면/컴포넌트 이름 접두사를 붙인다 (예: `.register-card`, `.post-card__title`).
- 폼 공용 컴포넌트 (feature/posts PR에서 추가 예정): `FormField`(+ 입력칸 `.form-input`), `DateInput`, `ImageUploader`, `LocationPicker`, 등록·수정 화면 레이아웃 `src/pages/RegisterPage.css`. 새로 만들기 전에 이것들을 먼저 재사용한다.

## 코드 스타일
- 세미콜론 사용, 작은따옴표
- 화면 문구는 한국어, 표시 명칭은 명세 FR-UI-02를 따른다 (I Lost It. / I Found It., Lost / Found)

## 브랜치·PR 규칙
- `main` ← `develop` ← `feature/*`
- 담당: `feature/home`(홈·검색·지도), `feature/posts`(Lost/Found 등록·상세·수정), `feature/auth`(회원가입·로그인·마이페이지), `feature/chat`(채팅)
- PR은 **`develop`** 으로 올린다.
- 머지는 **"Create a merge commit"** 방식만 사용한다 (Squash/Rebase 금지 — 다른 브랜치와 충돌 발생).
- 작업 시작 전 `git pull origin develop` 으로 최신 develop을 받는다.

## 실행
```bash
npm install
npm run dev     # http://localhost:5173
npm run build   # 타입 검사 + 빌드
```
