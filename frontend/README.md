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
