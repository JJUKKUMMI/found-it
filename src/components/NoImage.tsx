import FoundItLogo from './FoundItLogo';
import './NoImage.css';

/** 사진이 없는 게시물에 보여주는 기본 이미지 (연한 배경 + 회색 Found It. 로고) */
export default function NoImage() {
  return (
    <div className="no-image" role="img" aria-label="사진 없음">
      <FoundItLogo className="no-image__logo" title="" />
    </div>
  );
}
