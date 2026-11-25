import './NoImage.css';

/** 사진이 없는 게시물에 보여주는 기본 이미지 (파란 배경 + Found It. 로고) */
export default function NoImage() {
  return (
    <div className="no-image" aria-label="사진 없음">
      <span className="no-image__logo">Found It.</span>
    </div>
  );
}
