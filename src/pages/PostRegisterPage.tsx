import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import DateInput from '../components/DateInput';
import FormField from '../components/FormField';
import ImageUploader from '../components/ImageUploader';
import LocationPicker from '../components/LocationPicker';
import { useAuth } from '../contexts/AuthContext';
import { createPost, getImageUrl, PostError, updatePost } from '../lib/posts';
import {
  CATEGORIES,
  ETC_CATEGORY,
  MAX_CATEGORY_ETC_LENGTH,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  STORAGE_TYPES,
} from '../constants/post';
import type { Category, PostType } from '../types/post';
import type { PostForm, PostFormErrors } from '../types/postForm';
import './RegisterPage.css';

/** Lost / Found 화면 문구 (Figma 03_Lost_Register, 03_Found_Register) */
const TEXT = {
  lost: {
    title: 'I Lost It.',
    desc: '잃어버린 물건의 정보와 마지막으로 확인한 위치를 입력해 주세요.',
    dateLabel: '분실 날짜',
    descriptionPlaceholder: '물품의 특징과 분실 당시 상황 등을 입력해 주세요.',
    locationHeading: '분실 위치',
    locationDesc: '지도에서 마지막으로 물건을 확인한 장소를 선택해 주세요.',
    submit: 'Lost 등록하기',
  },
  found: {
    title: 'I Found It.',
    desc: '발견한 물건의 정보와 습득 위치를 입력해 주세요.',
    dateLabel: '습득 날짜',
    descriptionPlaceholder: '물품의 특징과 습득 당시 상황 등을 입력해 주세요.',
    locationHeading: '습득 위치 *',
    locationDesc: '지도에서 물건을 발견한 장소를 선택해 주세요.',
    submit: 'Found 등록하기',
  },
} as const;

const initialForm: PostForm = {
  title: '',
  itemName: '',
  category: '',
  categoryEtc: '',
  date: '',
  description: '',
  images: [],
  savedImages: [],
  location: null,
  place: '',
  placeDetail: '',
  storageType: '',
};

/** 오늘 날짜 (YYYY-MM-DD, 로컬 기준) */
function today() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function validate(type: PostType, form: PostForm): PostFormErrors {
  const errors: PostFormErrors = {};
  if (!form.title.trim()) errors.title = '게시물 제목을 입력해 주세요.';
  if (!form.itemName.trim()) errors.itemName = '물품명을 입력해 주세요.';
  if (!form.category) errors.category = '카테고리를 선택해 주세요.';
  else if (form.category === ETC_CATEGORY && !form.categoryEtc.trim()) errors.categoryEtc = '카테고리를 직접 입력해 주세요.';
  if (form.date && form.date > today()) errors.date = '미래 날짜는 선택할 수 없어요.';
  if (!form.description.trim()) errors.description = '상세 설명을 입력해 주세요.';

  // Found만 위치·보관 방식 필수 (FR-POST-08). Lost는 위치 선택 항목 (FR-POST-01)
  if (type === 'found') {
    if (!form.location) errors.place = '지도에서 습득 위치를 선택해 주세요.';
    if (!form.placeDetail.trim()) errors.placeDetail = '상세 위치를 입력해 주세요.';
    if (!form.storageType) errors.storageType = '현재 보관 방식을 선택해 주세요.';
  }
  return errors;
}

interface PostRegisterPageProps {
  type: PostType;
  /** 있으면 수정 모드 (/posts/:id/edit) */
  edit?: { id: number; form: PostForm };
}

/** Lost·Found 게시물 등록·수정 화면 (/lost/new, /found/new, /posts/:id/edit) */
export default function PostRegisterPage({ type, edit }: PostRegisterPageProps) {
  const text = TEXT[type];
  const isFound = type === 'found';
  const typeLabel = isFound ? 'Found' : 'Lost';
  const navigate = useNavigate();
  const { user } = useAuth();
  const [form, setForm] = useState<PostForm>(edit?.form ?? initialForm);
  const [errors, setErrors] = useState<PostFormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const update = <K extends keyof PostForm>(key: K, value: PostForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nextErrors = validate(type, form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      document.querySelector('[aria-invalid="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!user) return; // RequireAuth가 막아 주지만 타입상 확인

    setSubmitting(true);
    setSubmitError('');
    try {
      if (edit) {
        await updatePost(user.uid, edit.id, type, form, edit.form.savedImages);
        alert(`${typeLabel} 게시물이 수정되었어요.`);
        navigate(`/posts/${edit.id}`, { replace: true });
      } else {
        const id = await createPost(user.uid, type, form);
        alert(`${typeLabel} 게시물이 등록되었어요.`);
        navigate(`/posts/${id}`, { replace: true });
      }
    } catch (err) {
      console.error(err);
      if (err instanceof PostError) {
        setSubmitError(err.message);
      } else {
        // 개발 중에는 원인 파악을 위해 실제 오류도 같이 보여줌 (배포 빌드에서는 숨김)
        const detail = import.meta.env.DEV && err && typeof err === 'object' && 'message' in err ? ` (${String(err.message)})` : '';
        setSubmitError(`게시물을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.${detail}`);
      }
      setSubmitting(false);
    }
  };

  return (
    <main className="register">
      <h1 className="register__title">{text.title}</h1>
      <p className="register__desc">{text.desc}</p>

      <form onSubmit={handleSubmit} noValidate className="register__form">
        {/* 게시물 제목 */}
        <section className="register-card register-card--title">
          <div className="register-card__title-row">
            <label htmlFor="title" className="register-card__heading">
              게시물 제목 *
            </label>
            <input
              id="title"
              className="form-input"
              placeholder="게시물의 제목을 입력해 주세요."
              maxLength={MAX_TITLE_LENGTH}
              value={form.title}
              aria-invalid={!!errors.title}
              onChange={(e) => update('title', e.target.value)}
            />
          </div>
          {errors.title && (
            <p role="alert" className="form-field__error register-card__title-error">
              {errors.title}
            </p>
          )}
        </section>

        <div className="register__columns">
          {/* 물품 정보 */}
          <section className="register-card register-card--item">
            <h2 className="register-card__heading">물품 정보</h2>

            <div className="register-card__fields">
              <FormField label="물품명" htmlFor="itemName" required error={errors.itemName}>
                <input
                  id="itemName"
                  className="form-input"
                  placeholder="예: 에어팟 프로 2세대"
                  value={form.itemName}
                  aria-invalid={!!errors.itemName}
                  onChange={(e) => update('itemName', e.target.value)}
                />
              </FormField>

              <FormField label="카테고리" htmlFor="category" required error={errors.category}>
                <div className="form-select">
                  <select
                    id="category"
                    className={`form-input ${form.category ? '' : 'is-placeholder'}`}
                    value={form.category}
                    aria-invalid={!!errors.category}
                    onChange={(e) => {
                      update('category', e.target.value as Category);
                      setErrors((prev) => ({ ...prev, categoryEtc: undefined }));
                    }}
                  >
                    <option value="" disabled>
                      카테고리를 선택해 주세요.
                    </option>
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c === ETC_CATEGORY ? '기타 (직접 입력)' : c}
                      </option>
                    ))}
                  </select>
                  <svg width="10" height="6" viewBox="0 0 10 6" aria-hidden="true">
                    <path d="M0 0h10L5 6z" fill="currentColor" />
                  </svg>
                </div>
                {form.category === ETC_CATEGORY && (
                  <>
                    <input
                      aria-label="기타 카테고리 직접 입력"
                      autoFocus
                      className="form-input"
                      placeholder="카테고리를 직접 입력해 주세요. 예: 우산"
                      maxLength={MAX_CATEGORY_ETC_LENGTH}
                      value={form.categoryEtc}
                      aria-invalid={!!errors.categoryEtc}
                      onChange={(e) => update('categoryEtc', e.target.value)}
                    />
                    {errors.categoryEtc && (
                      <p role="alert" className="form-field__error">
                        {errors.categoryEtc}
                      </p>
                    )}
                  </>
                )}
              </FormField>

              <FormField label={text.dateLabel} htmlFor="date" error={errors.date}>
                <DateInput id="date" value={form.date} max={today()} invalid={!!errors.date} onChange={(v) => update('date', v)} />
              </FormField>

              <FormField label="상세 설명" htmlFor="description" required error={errors.description}>
                <textarea
                  id="description"
                  className="form-input"
                  placeholder={text.descriptionPlaceholder}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  value={form.description}
                  aria-invalid={!!errors.description}
                  onChange={(e) => update('description', e.target.value)}
                />
              </FormField>

              <FormField label="물품 사진" error={errors.images}>
                <ImageUploader
                  images={form.images}
                  saved={form.savedImages.map((path) => ({ key: path, url: getImageUrl(path) }))}
                  onRemoveSaved={(path) =>
                    update(
                      'savedImages',
                      form.savedImages.filter((p) => p !== path),
                    )
                  }
                  onChange={(images) => update('images', images)}
                  onError={(msg) => setErrors((prev) => ({ ...prev, images: msg }))}
                />
              </FormField>
            </div>
          </section>

          {/* 분실·습득 위치 */}
          <section className="register-card register-card--location">
            <h2 className="register-card__heading">{text.locationHeading}</h2>
            <p className="register-card__desc">{text.locationDesc}</p>

            <div className="register-card__map">
              <LocationPicker
                value={{ location: form.location, place: form.place }}
                invalid={!!errors.place}
                clearable={!isFound}
                onChange={({ location, place }) => {
                  setForm((prev) => ({ ...prev, location, place }));
                  setErrors((prev) => ({ ...prev, place: undefined }));
                }}
              />
              {errors.place && (
                <p role="alert" className="form-field__error register-card__map-error">
                  {errors.place}
                </p>
              )}
            </div>

            <div className="register-card__detail">
              <FormField label="상세 위치" htmlFor="placeDetail" required={isFound} error={errors.placeDetail}>
                <input
                  id="placeDetail"
                  className="form-input"
                  placeholder="예: 청운관 3층 스터디룸 7"
                  value={form.placeDetail}
                  aria-invalid={!!errors.placeDetail}
                  onChange={(e) => update('placeDetail', e.target.value)}
                />
              </FormField>
            </div>

            {/* 보관 방식은 Found 전용 */}
            {isFound && (
              <fieldset className="register-radio" aria-invalid={!!errors.storageType}>
                <legend className="form-field__label">현재 보관 방식 *</legend>
                <div className="register-radio__list">
                  {STORAGE_TYPES.map(({ value, label }) => (
                    <label key={value} className="register-radio__item">
                      <input
                        type="radio"
                        name="storageType"
                        value={value}
                        checked={form.storageType === value}
                        onChange={() => update('storageType', value)}
                      />
                      {label}
                    </label>
                  ))}
                </div>
                {errors.storageType && (
                  <p role="alert" className="form-field__error register-radio__error">
                    {errors.storageType}
                  </p>
                )}
              </fieldset>
            )}
          </section>
        </div>

        {submitError && (
          <p role="alert" className="form-field__error register__submit-error">
            {submitError}
          </p>
        )}

        {/* 하단 버튼 */}
        <div className="register__actions">
          <button type="button" onClick={() => navigate(-1)} className="register__button register__button--cancel">
            취소
          </button>
          <button type="submit" disabled={submitting} className="register__button register__button--submit">
            {edit ? (submitting ? '수정 중...' : `${typeLabel} 수정하기`) : submitting ? '등록 중...' : text.submit}
          </button>
        </div>
      </form>
    </main>
  );
}
