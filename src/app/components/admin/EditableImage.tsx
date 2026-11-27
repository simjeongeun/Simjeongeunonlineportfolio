import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Image as ImageIcon, RotateCcw, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useContent } from '../../lib/content';
import { uploadToCloudinary } from '../../lib/cloudinary-upload';
import { imageSrcSet, sizedImage } from '../../lib/cloudinary';
import { boxClass, boxStyle, clamp, LIMITS, parseBox, serializeBox, type Box } from '../../lib/box';
import { errorMessage, reportSaveError } from '../../lib/errors';
import { Choice, LayoutControls, Row, Slider, useEditable } from './editor';
import { GroupControls, RATIOS, useImageGroup } from './ImageGroup';

type EditableImageProps = {
  contentKey: string;
  defaultSrc: string;
  alt?: string;
  /** Layout classes for the frame. `object-contain` keeps diagrams uncropped. */
  className?: string;
  style?: CSSProperties;
  folder?: string;
  /** Content rendered on top of the image (e.g. a title overlay). */
  overlay?: ReactNode;
  /** Load immediately (images visible on arrival). */
  priority?: boolean;
  /** Called when the image URL cannot be loaded. */
  onBroken?: () => void;
  /** Rendered display width hint for the responsive source set. */
  sizes?: string;
};

const RATIO_CHOICES: [string, string][] = [...RATIOS.slice(0, 4), ['21:9', '21 / 9'], RATIOS[4]];
const CENTER = '50% 50%';

function parseRatio(input: string): string | null {
  const text = input.trim();
  const pair = text.match(/^(\d+(?:\.\d+)?)\s*[:/\s]\s*(\d+(?:\.\d+)?)$/);
  if (pair) {
    const a = Number(pair[1]);
    const b = Number(pair[2]);
    return a > 0 && b > 0 ? `${a} / ${b}` : null;
  }
  const single = Number(text);
  return text && single > 0 ? `${single} / 1` : null;
}

function parsePosition(value: string): { x: number; y: number } {
  const [x, y] = value.trim().split(/\s+/).map(parseFloat);
  return {
    x: Number.isFinite(x) ? x : 50,
    y: Number.isFinite(y) ? y : 50,
  };
}

function ratioNumber(value: string): number {
  const [a, b] = value.split('/').map(Number);
  return a / b;
}

export function EditableImage({
  contentKey,
  defaultSrc,
  alt = '',
  className = '',
  style,
  folder = 'portfolio/uploads',
  overlay,
  priority = false,
  onBroken,
  sizes = '(max-width: 768px) 100vw, 1100px',
}: EditableImageProps) {
  const { isAdmin } = useAuth();
  const { get, getRaw, set, setMany, save } = useContent();
  const group = useImageGroup();
  const { id, isSelected, open, panel } = useEditable();
  const selected = isAdmin && isSelected;

  const src = getRaw(contentKey, defaultSrc);
  const aspect = get(`${contentKey}.aspect`, '');
  // Pixel sizes saved by the previous editor; honored until the image is resized.
  const manualHeight = parseInt(get(`${contentKey}.height`, ''), 10) || 0;
  const manualWidth = parseInt(get(`${contentKey}.widthPx`, ''), 10) || 0;
  const storedPosition = get(`${contentKey}.position`, CENTER);
  const storedFit = get(`${contentKey}.fit`, '');
  const storedBox = get(`${contentKey}.box`, '');

  const frameRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [broken, setBroken] = useState(false);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [previewBox, setPreviewBox] = useState<Box | null>(null);
  const [livePosition, setLivePosition] = useState<string | null>(null);
  const [liveRatio, setLiveRatio] = useState<string | null>(null);
  const [fileOver, setFileOver] = useState(false);
  const [ratioInput, setRatioInput] = useState('');

  useEffect(() => {
    setBroken(false);
    setDims(null);
  }, [src]);
  useEffect(() => setPreviewBox(null), [storedBox]);
  useEffect(() => setLivePosition(null), [storedPosition]);
  useEffect(() => setLiveRatio(null), [aspect, manualHeight]);

  const box = previewBox ?? parseBox(storedBox);
  const groupRatio = group?.settings.ratio;
  const hasImage = src.length > 0 && !broken;
  const classFit = /\bobject-contain\b/.test(className) ? 'contain' : 'cover';
  const fit = groupRatio
    ? group.settings.fit ?? 'contain'
    : storedFit === 'cover' || storedFit === 'contain'
      ? storedFit
      : classFit;
  const hasClassRatio = /\baspect-/.test(className) || style?.aspectRatio != null;
  const manual = !groupRatio && aspect === 'manual';
  const natural =
    !groupRatio &&
    !liveRatio &&
    hasImage &&
    (aspect === 'natural' || (aspect === '' && classFit === 'contain' && !hasClassRatio));
  const position = livePosition ?? storedPosition;
  const zoom = box.zoom ?? 1;

  // ---- frame geometry -------------------------------------------------------

  const frameBox: Box = groupRatio ? { ...box, w: group.settings.w } : box;
  const frameStyle: Record<string, unknown> = { ...style, position: 'relative', overflow: 'hidden' };
  let frameClass = groupRatio ? 'w-full mx-auto' : className;

  if (groupRatio) {
    frameStyle.aspectRatio = groupRatio;
  } else if (manual) {
    // Never wider than the column, and the height follows the width.
    if (manualWidth && box.w === undefined) frameStyle.width = `${manualWidth}px`;
    frameStyle.maxWidth = '100%';
    if (!box.align) {
      frameStyle.marginLeft = 'auto';
      frameStyle.marginRight = 'auto';
    }
    if (manualWidth && manualHeight) frameStyle.aspectRatio = `${manualWidth} / ${manualHeight}`;
    else if (manualHeight) frameStyle.height = `${manualHeight}px`;
    else frameStyle.aspectRatio = style?.aspectRatio ?? '4 / 3';
    if (liveRatio) {
      frameStyle.aspectRatio = liveRatio;
      delete frameStyle.height;
    }
  } else if (liveRatio) {
    frameStyle.aspectRatio = liveRatio;
  } else if (aspect.includes('/')) {
    frameStyle.aspectRatio = aspect;
  } else if (natural) {
    delete frameStyle.aspectRatio;
  } else if (!hasClassRatio) {
    frameStyle.aspectRatio = aspect === 'natural' || classFit === 'contain' ? '4 / 3' : '16 / 9';
  }
  frameClass = `${frameClass} ${boxClass(frameBox)}`.trim();
  Object.assign(frameStyle, boxStyle(frameBox));

  const imageStyle: CSSProperties = natural
    ? { display: 'block', width: '100%', height: 'auto' }
    : { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: fit };
  imageStyle.objectPosition = position;
  if (zoom !== 1) {
    imageStyle.transform = `scale(${zoom})`;
    imageStyle.transformOrigin = position;
  }

  // ---- actions --------------------------------------------------------------

  const upload = async (file: File | undefined) => {
    if (!file || uploading) return;
    setUploading(true);
    try {
      const result = await uploadToCloudinary(file, { folder });
      await set(contentKey, result.secureUrl);
    } catch (err) {
      console.error('[EditableImage] upload failed', err);
      alert('이미지 업로드 실패: ' + errorMessage(err));
    } finally {
      setUploading(false);
    }
  };
  const uploadRef = useRef(upload);
  uploadRef.current = upload;

  // Paste an image from the clipboard into the selected slot.
  useEffect(() => {
    if (!selected) return;
    const onPaste = (e: ClipboardEvent) => {
      const file = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
      if (!file) return;
      e.preventDefault();
      void uploadRef.current(file);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [selected]);

  const parentWidth = () => frameRef.current?.parentElement?.clientWidth ?? 0;
  const currentPercent = () => {
    const total = parentWidth();
    const own = frameRef.current?.offsetWidth ?? 0;
    return total && own ? clamp(Math.round((own / total) * 100), LIMITS.w) : 100;
  };

  const legacyCleared = {
    [`${contentKey}.height`]: '',
    [`${contentKey}.widthPx`]: '',
    [`${contentKey}.widthPct`]: '',
  };

  const commitBox = (next: Box) => {
    setPreviewBox(next);
    const updates: Record<string, string> = { [`${contentKey}.box`]: serializeBox(next) };
    // Resizing a pixel-sized image converts it to a ratio so it stays responsive.
    if (aspect === 'manual' && next.w !== undefined) {
      Object.assign(updates, legacyCleared, {
        [`${contentKey}.aspect`]:
          manualWidth && manualHeight ? `${manualWidth} / ${manualHeight}` : '',
      });
    }
    save(updates);
  };

  const pickRatio = (value: string) => {
    // A pixel-sized picture keeps its saved width; only the height changes.
    const [a, b] =
      value === 'natural' && dims ? [dims.w, dims.h] : value.split('/').map(Number);
    if (aspect === 'manual' && manualWidth && a > 0 && b > 0) {
      save({ [`${contentKey}.height`]: String(Math.round((manualWidth * b) / a)) });
      return;
    }
    const updates: Record<string, string> = {
      ...legacyCleared,
      [`${contentKey}.aspect`]: value,
    };
    // Keep the current on-screen width when leaving pixel sizing.
    if (aspect === 'manual' && box.w === undefined) {
      updates[`${contentKey}.box`] = serializeBox({ ...box, w: currentPercent() });
    }
    save(updates);
  };

  const resetAll = () => {
    setPreviewBox({});
    save({
      ...legacyCleared,
      [`${contentKey}.aspect`]: '',
      [`${contentKey}.fit`]: '',
      [`${contentKey}.position`]: '',
      [`${contentKey}.box`]: '',
    });
  };

  const remove = () => {
    if (!confirm('이 자리의 이미지를 제거할까요?')) return;
    setMany({ [contentKey]: '', [`${contentKey}.position`]: '' }).catch(reportSaveError);
  };

  const matchesManual = (ratio: number) =>
    aspect === 'manual' &&
    manualWidth > 0 &&
    manualHeight > 0 &&
    Math.abs(manualWidth / manualHeight - ratio) < 0.01;

  // ---- pointer gestures -----------------------------------------------------

  const track = (
    e: ReactPointerEvent<HTMLElement>,
    onMove: (dx: number, dy: number) => void,
    onEnd: () => void
  ) => {
    e.preventDefault();
    e.stopPropagation();
    const target = e.currentTarget;
    target.setPointerCapture(e.pointerId);
    const origin = { x: e.clientX, y: e.clientY };
    const move = (ev: PointerEvent) => onMove(ev.clientX - origin.x, ev.clientY - origin.y);
    const end = () => {
      target.removeEventListener('pointermove', move);
      target.removeEventListener('pointerup', end);
      target.removeEventListener('pointercancel', end);
      onEnd();
    };
    target.addEventListener('pointermove', move);
    target.addEventListener('pointerup', end);
    target.addEventListener('pointercancel', end);
  };

  const startPan = (e: ReactPointerEvent<HTMLImageElement>) => {
    if (!selected) return;
    // A fully visible picture moves with the pointer; a cropped one pans, which
    // shifts the position the opposite way.
    const direction = fit === 'contain' && zoom <= 1 ? 1 : -1;
    const rect = frameRef.current!.getBoundingClientRect();
    const start = parsePosition(storedPosition);
    let next = '';
    track(
      e,
      (dx, dy) => {
        const x = clamp(start.x + (direction * dx * 100) / rect.width, [0, 100]);
        const y = clamp(start.y + (direction * dy * 100) / rect.height, [0, 100]);
        next = `${x.toFixed(1)}% ${y.toFixed(1)}%`;
        setLivePosition(next);
      },
      () => {
        if (next) save({ [`${contentKey}.position`]: next });
      }
    );
  };

  const startWidthResize = (e: ReactPointerEvent<HTMLElement>) => {
    const total = parentWidth();
    const startWidth = frameRef.current!.offsetWidth;
    // A centered frame grows on both sides, so the corner moves half as far.
    const factor = box.align === 'left' || box.align === 'right' ? 1 : 2;
    let next: number | null = null;
    track(
      e,
      (dx) => {
        next = clamp(Math.round(((startWidth + dx * factor) / total) * 100), LIMITS.w);
        setPreviewBox({ ...box, w: next });
      },
      () => {
        if (next !== null) commitBox({ ...box, w: next });
      }
    );
  };

  const startHeightResize = (e: ReactPointerEvent<HTMLElement>) => {
    const width = frameRef.current!.offsetWidth;
    const height = frameRef.current!.offsetHeight;
    let next = '';
    track(
      e,
      (_dx, dy) => {
        next = `${Math.round(width)} / ${Math.round(clamp(height + dy, [80, 2400]))}`;
        setLiveRatio(next);
      },
      () => {
        if (next) pickRatio(next);
      }
    );
  };

  // ---- render ---------------------------------------------------------------

  if (!isAdmin && !hasImage) return null;

  const image = hasImage && (
    <img
      src={sizedImage(src, 1800)}
      srcSet={imageSrcSet(src)}
      sizes={imageSrcSet(src) ? sizes : undefined}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      draggable={false}
      onLoad={(e) =>
        setDims({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })
      }
      onError={() => {
        setBroken(true);
        onBroken?.();
      }}
      onPointerDown={startPan}
      className={fit === 'contain' ? 'ed-contain' : undefined}
      style={{ ...imageStyle, ...(selected && { cursor: 'grab', touchAction: 'none' }) }}
    />
  );

  if (!isAdmin) {
    return (
      <div ref={frameRef} className={frameClass} style={frameStyle as CSSProperties}>
        {image}
        {overlay}
      </div>
    );
  }

  return (
    <>
      <div
        ref={frameRef}
        data-editor-id={id}
        className={`${frameClass} ed-image${selected ? ' ed-image-selected' : ''}${
          fileOver ? ' ed-image-over' : ''
        }`}
        style={{ ...(frameStyle as CSSProperties), ...(!hasImage && { minHeight: 140 }) }}
        onClick={(e) => {
          e.preventDefault();
          open();
        }}
        onDragOver={(e) => {
          if (!e.dataTransfer.types.includes('Files')) return;
          e.preventDefault();
          setFileOver(true);
        }}
        onDragLeave={() => setFileOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setFileOver(false);
          void upload(e.dataTransfer.files[0]);
        }}
      >
        {image}
        {!hasImage && (
          <div className="ed-empty">
            <ImageIcon size={22} />
            <span>{broken ? '이미지를 불러올 수 없습니다' : '이미지가 없습니다'}</span>
            <button
              type="button"
              className="ed-btn ed-btn-primary"
              onClick={(e) => {
                e.stopPropagation();
                open();
                fileRef.current?.click();
              }}
            >
              <Upload size={13} /> 사진 올리기
            </button>
            <small>파일을 끌어다 놓아도 됩니다</small>
          </div>
        )}
        {overlay}
        {hasImage && (
          <button
            type="button"
            className="ed-chip ed-image-chip"
            onClick={(e) => {
              e.stopPropagation();
              open();
            }}
          >
            <ImageIcon size={12} /> 사진 편집
          </button>
        )}
        {uploading && <div className="ed-uploading">업로드 중…</div>}
        {selected && hasImage && !groupRatio && (
          <>
            <span
              className="ed-handle ed-handle-height"
              title="아래로 끌어 높이 조절"
              onPointerDown={startHeightResize}
            />
            <span
              className="ed-handle ed-handle-corner"
              title="끌어서 크기 조절"
              onPointerDown={startWidthResize}
            />
          </>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          void upload(e.target.files?.[0]);
          e.target.value = '';
        }}
      />

      {panel(
        '사진 편집',
        <>
          <Row label="사진">
            <button
              type="button"
              className="ed-btn ed-btn-primary"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={13} />
              {uploading ? '업로드 중…' : src ? '사진 바꾸기' : '사진 올리기'}
            </button>
            {src && (
              <Choice onClick={remove}>
                <Trash2 size={12} /> 삭제
              </Choice>
            )}
            {defaultSrc && src !== defaultSrc && (
              <Choice onClick={() => save({ [contentKey]: defaultSrc })}>
                <RotateCcw size={12} /> 기본 사진
              </Choice>
            )}
            {dims && (
              <span className="ed-hint">
                {dims.w} × {dims.h}px
              </span>
            )}
          </Row>
          {!groupRatio && (
            <>
              <Row label="틀 비율">
                <Choice
                  active={natural || (!!dims && matchesManual(dims.w / dims.h))}
                  onClick={() => pickRatio('natural')}
                >
                  원본
                </Choice>
                {RATIO_CHOICES.map(([label, value]) => (
                  <Choice
                    key={value}
                    active={aspect === value || matchesManual(ratioNumber(value))}
                    onClick={() => pickRatio(value)}
                  >
                    {label}
                  </Choice>
                ))}
                <input
                  className="ed-text"
                  placeholder="직접: 5:4"
                  aria-label="비율 직접 입력"
                  value={ratioInput}
                  onChange={(e) => setRatioInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== 'Enter') return;
                    const value = parseRatio(ratioInput);
                    if (value) pickRatio(value);
                    else alert('비율은 16:9, 4/3, 1.5 처럼 입력해주세요.');
                  }}
                />
                <Choice
                  disabled={!parseRatio(ratioInput)}
                  onClick={() => {
                    const value = parseRatio(ratioInput);
                    if (value) pickRatio(value);
                  }}
                >
                  적용
                </Choice>
              </Row>
              <Row label="채우기">
                <Choice
                  active={fit === 'contain'}
                  onClick={() => save({ [`${contentKey}.fit`]: 'contain' })}
                >
                  전체 보이기
                </Choice>
                <Choice
                  active={fit === 'cover'}
                  onClick={() => save({ [`${contentKey}.fit`]: 'cover' })}
                >
                  꽉 채우기
                </Choice>
              </Row>
            </>
          )}
          <Row label="확대">
            <Slider
              label="확대"
              min={LIMITS.zoom[0] * 100}
              max={LIMITS.zoom[1] * 100}
              step={5}
              value={Math.round(zoom * 100)}
              format={(v) => `${v}%`}
              onPreview={(v) => setPreviewBox({ ...box, zoom: v / 100 })}
              onCommit={(v) => {
                if (v / 100 !== (parseBox(storedBox).zoom ?? 1)) {
                  commitBox({ ...box, zoom: v / 100 });
                }
              }}
            />
            <Choice
              disabled={storedPosition === CENTER}
              onClick={() => save({ [`${contentKey}.position`]: '' })}
            >
              중심 맞춤
            </Choice>
            <span className="ed-hint">사진을 직접 끌면 틀 안에서 위치가 바뀝니다</span>
          </Row>
          <LayoutControls
            box={box}
            hideWidth={!!groupRatio}
            onPreview={setPreviewBox}
            onCommit={commitBox}
            getParentWidth={parentWidth}
          />
          <Row label="초기화">
            <Choice onClick={resetAll}>
              <RotateCcw size={12} /> 크기·위치 처음으로
            </Choice>
          </Row>
          <GroupControls />
        </>
      )}
    </>
  );
}
