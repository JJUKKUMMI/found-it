# Found It — Frontend

React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router v7

## 실행

```bash
cd frontend
npm install
npm run dev     # http://localhost:5173
npm run build
npm run lint
```

## 카카오맵 API 키 (습득 위치 지도)

1. [카카오 개발자 콘솔](https://developers.kakao.com)에서 애플리케이션 생성
2. 앱 설정 > 플랫폼 > Web 에 `http://localhost:5173` 등록
3. `.env.example`을 `.env.local`로 복사하고 **JavaScript 키** 입력

```
VITE_KAKAO_MAP_KEY=발급받은_JavaScript_키
```

키가 없으면 지도 자리에 안내 문구가 나오고, 장소명을 직접 입력하는 임시 칸이 표시됩니다.
`.env.local`은 git에 올라가지 않습니다.

## 폴더 구조

기능(feature)별로 폴더를 나눠서, 각자 담당 폴더 안에서 작업합니다.

```
src/
  features/
    posts/          # feature/posts — 습득물/분실물 등록, 상세
      pages/        #   라우트 단위 화면 (FoundCreatePage ...)
      components/   #   posts 전용 컴포넌트 (ImageUploader ...)
      constants.ts
      types.ts
    home/           # feature/home
    auth/           # feature/auth
    chat/           # feature/chat
  components/
    common/         # 여러 기능에서 같이 쓰는 컴포넌트 (PageHeader, FormField ...)
  App.tsx           # 라우트 모음 — 각자 담당 화면 라우트를 추가
  index.css         # Tailwind + 디자인 토큰(@theme)
```

- 다른 기능 폴더의 파일은 되도록 수정하지 않기 (필요하면 components/common 으로 빼기)
- 색상/폰트는 `src/index.css`의 `@theme` 토큰 사용 (`bg-primary`, `border-line` 등)
