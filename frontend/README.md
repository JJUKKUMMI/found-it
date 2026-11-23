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

```
src/
  pages/        # 라우트 단위 화면 (pages/posts, pages/home, pages/auth, pages/chat)
  components/
    common/     # 여러 화면에서 쓰는 공통 컴포넌트 (PageHeader, FormField ...)
    posts/      # 게시글 관련 컴포넌트
  constants/    # 카테고리, 장소 등 상수
  types/        # 공통 타입
  index.css     # Tailwind + 디자인 토큰(@theme)
```

- 색상/폰트는 `src/index.css`의 `@theme` 토큰을 사용 (`bg-primary`, `border-line` 등)
- 라우트는 `src/App.tsx`에 각자 담당 화면을 추가
