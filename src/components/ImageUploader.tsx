import { useEffect, useRef, useState, type DragEvent } from 'react';
import { MAX_IMAGE_SIZE_MB, MAX_IMAGES } from '../constants/post';
import './ImageUploader.css';

/** 이미 저장된 사진 (게시물 수정 시) */
export interface SavedImage {
  key: string; // 저장소 경로
  url: string;
}

interface ImageUploaderProps {
  images: File[]; // 새로 올릴 사진
  onChange: (images: File[]) => void;
  onError?: (message: string) => void;
  saved?: SavedImage[];
  onRemoveSaved?: (key: string) => void;
}

function ImageIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2v-6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M4 16l4.5-4.5a1.5 1.5 0 012.1 0L16 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="9" cy="8.5" r="1.3" fill="currentColor" />
      <path d="M18 3v6M15 6h6" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/** 물품 사진 업로드 (클릭 / 드래그앤드롭, 최대 MAX_IMAGES장) */
export default function ImageUploader({ images, onChange, onError, saved = [], onRemoveSaved }: ImageUploaderProps) {
  const total = saved.length + images.length;
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [images]);

  const addFiles = (files: File[]) => {
    const limit = MAX_IMAGE_SIZE_MB * 1024 * 1024;
    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (imageFiles.some((f) => f.size > limit)) onError?.(`사진은 한 장당 ${MAX_IMAGE_SIZE_MB}MB 이하만 올릴 수 있어요.`);

    const next = [...images, ...imageFiles.filter((f) => f.size <= limit)];
    const room = MAX_IMAGES - saved.length; // 저장된 사진을 뺀 남은 자리
    if (next.length > room) onError?.(`사진은 최대 ${MAX_IMAGES}장까지 올릴 수 있어요.`);
    onChange(next.slice(0, Math.max(room, 0)));
  };

  const handleDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(Array.from(e.dataTransfer.files));
  };

  const openPicker = () => inputRef.current?.click();

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={`image-uploader ${dragging ? 'is-dragging' : ''}`}
    >
      {total === 0 ? (
        <button type="button" onClick={openPicker} className="image-uploader__empty">
          <ImageIcon />
          사진을 업로드해 주세요.
        </button>
      ) : (
        <div className="image-uploader__list">
          {saved.map(({ key, url }, i) => (
            <div key={key} className="image-uploader__item">
              <img src={url} alt={`물품 사진 ${i + 1}`} />
              <button
                type="button"
                aria-label={`사진 ${i + 1} 삭제`}
                onClick={() => onRemoveSaved?.(key)}
                className="image-uploader__remove"
              >
                ×
              </button>
            </div>
          ))}
          {previews.map((url, i) => (
            <div key={url} className="image-uploader__item">
              <img src={url} alt={`물품 사진 ${saved.length + i + 1}`} />
              <button
                type="button"
                aria-label={`사진 ${saved.length + i + 1} 삭제`}
                onClick={() => onChange(images.filter((_, idx) => idx !== i))}
                className="image-uploader__remove"
              >
                ×
              </button>
            </div>
          ))}
          {total < MAX_IMAGES && (
            <button type="button" onClick={openPicker} className="image-uploader__add">
              <ImageIcon />
              {total}/{MAX_IMAGES}
            </button>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          addFiles(Array.from(e.target.files ?? []));
          e.target.value = '';
        }}
      />
    </div>
  );
}
