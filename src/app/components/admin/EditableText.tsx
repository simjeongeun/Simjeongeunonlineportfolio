import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
} from 'react';
import { Minus, Plus } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useContent } from '../../lib/content';
import { boxClass, boxStyle, clamp, LIMITS, parseBox, serializeBox, type Box } from '../../lib/box';
import { reportSaveError } from '../../lib/errors';
import { Choice, LayoutControls, Row, useEditable } from './editor';

type EditableTextProps = {
  contentKey: string;
  defaultValue: string;
  as?: ElementType;
  multiline?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Shown in admin mode while the text is empty. */
  placeholder?: string;
  /** Custom presentation of the stored value (lists, tags, ...). */
  render?: (value: string) => ReactNode;
  /** Converts the stored value to what the admin edits. */
  toDraft?: (value: string) => string;
  /** Set false to hide size / position controls (e.g. menu labels). */
  layout?: boolean;
  hint?: string;
};

export function EditableText({
  contentKey,
  defaultValue,
  as: Tag = 'span',
  multiline = false,
  className = '',
  style,
  placeholder = '클릭해서 입력',
  render,
  toDraft,
  layout = true,
  hint,
}: EditableTextProps) {
  const { isAdmin } = useAuth();
  const { get, getRaw, set, save } = useContent();
  const current = getRaw(contentKey, defaultValue);
  const storedBox = get(`${contentKey}.box`, '');

  const { id, isSelected, open, close, panel } = useEditable();
  const editing = isAdmin && isSelected;

  const [draft, setDraft] = useState(current);
  const [previewBox, setPreviewBox] = useState<Box | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | null>(null);
  // What the draft started as; null while not editing.
  const sessionRef = useRef<string | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  const box = previewBox ?? parseBox(storedBox);

  useEffect(() => setPreviewBox(null), [storedBox]);

  // Start a session when selected; save it when the selection moves away.
  // (Layout effect: the editor must never paint, or accept typing, with a stale draft.)
  useLayoutEffect(() => {
    if (editing) {
      const initial = toDraft ? toDraft(current) : current;
      sessionRef.current = initial;
      setDraft(initial);
    } else if (sessionRef.current !== null) {
      const initial = sessionRef.current;
      sessionRef.current = null;
      if (draftRef.current !== initial) {
        set(contentKey, draftRef.current).catch(reportSaveError);
      }
    }
    // Only the selection starts or ends a session.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  // Leaving the page mid-edit still saves.
  const saveRef = useRef(() => {});
  saveRef.current = () => {
    if (sessionRef.current !== null && draftRef.current !== sessionRef.current) {
      sessionRef.current = null;
      set(contentKey, draftRef.current).catch(reportSaveError);
    }
  };
  useEffect(() => () => saveRef.current(), []);

  // Reloading or closing the tab mid-edit: save what we can and ask first.
  const dirty = editing && sessionRef.current !== null && draft !== sessionRef.current;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    // Phones skip the prompt, so also save when the page is being put away.
    const flush = () => {
      if (document.visibilityState === 'hidden') {
        set(contentKey, draftRef.current).catch(reportSaveError);
      }
    };
    window.addEventListener('beforeunload', warn);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('beforeunload', warn);
      document.removeEventListener('visibilitychange', flush);
    };
  }, [dirty, contentKey, set]);

  useEffect(() => {
    if (!editing) return;
    const input = inputRef.current;
    input?.focus({ preventScroll: true });
    input?.setSelectionRange(input.value.length, input.value.length);
  }, [editing]);

  // Grow the textarea with its content.
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!editing || !multiline || !el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 4}px`;
  }, [editing, multiline, draft, box.w, box.scale]);

  const cancel = () => {
    sessionRef.current = null;
    close();
  };

  const commitBox = (next: Box) => {
    setPreviewBox(next);
    save({ [`${contentKey}.box`]: serializeBox(next) });
  };

  const scale = box.scale ?? 1;
  const mergedStyle: CSSProperties = { ...style, ...boxStyle(box) };
  const mergedClass = `${className} ${boxClass(box)}`.trim();

  const scaled = (node: ReactNode) =>
    scale === 1 ? node : <span style={{ display: 'block', fontSize: `${scale}em` }}>{node}</span>;

  if (!isAdmin) {
    if (!current.trim()) return null;
    return (
      <Tag className={mergedClass} style={mergedStyle}>
        {scaled(render ? render(current) : current)}
      </Tag>
    );
  }

  if (!editing) {
    return (
      <Tag
        className={`${mergedClass} ed-editable`}
        style={mergedStyle}
        data-editor-id={id}
        role="button"
        tabIndex={0}
        onClick={(e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          open();
        }}
        onKeyDown={(e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            open();
          }
        }}
        title="클릭해서 편집"
      >
        {current.trim() ? (
          scaled(render ? render(current) : current)
        ) : (
          <span className="ed-placeholder">{placeholder}</span>
        )}
      </Tag>
    );
  }

  const inputProps = {
    value: draft,
    'aria-label': placeholder,
    'data-editor-id': id,
    className: `${mergedClass} ed-input`,
    style: {
      ...mergedStyle,
      ...(scale !== 1 && {
        fontSize: style?.fontSize ? `calc(${toCss(style.fontSize)} * ${scale})` : undefined,
      }),
    },
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft(e.target.value),
    onClick: (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    },
    onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
    onKeyDown: (e: React.KeyboardEvent) => {
      // Keep space / enter away from drag sensors and surrounding buttons.
      e.stopPropagation();
      // Enter that only confirms a Korean IME composition is not a submit.
      if (e.nativeEvent.isComposing) return;
      if (e.key === 'Escape') cancel();
      if (e.key === 'Enter' && (!multiline || e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        close();
      }
    },
  };

  return (
    <>
      {multiline ? (
        <textarea ref={inputRef as React.RefObject<HTMLTextAreaElement>} rows={2} {...inputProps} />
      ) : (
        <input ref={inputRef as React.RefObject<HTMLInputElement>} type="text" {...inputProps} />
      )}
      {panel(
        '글 편집',
        <>
          {hint && <p className="ed-hint">{hint}</p>}
          {layout && (
            <>
              <Row label="글자 크기">
                <Choice
                  title="글자 작게"
                  onClick={() =>
                    commitBox({ ...box, scale: round(clamp(scale - 0.1, LIMITS.scale)) })
                  }
                >
                  <Minus size={14} />
                </Choice>
                <output className="ed-value">{Math.round(scale * 100)}%</output>
                <Choice
                  title="글자 크게"
                  onClick={() =>
                    commitBox({ ...box, scale: round(clamp(scale + 0.1, LIMITS.scale)) })
                  }
                >
                  <Plus size={14} />
                </Choice>
                <Choice disabled={scale === 1} onClick={() => commitBox({ ...box, scale: 1 })}>
                  기본 크기
                </Choice>
              </Row>
              <LayoutControls
                box={box}
                onPreview={setPreviewBox}
                onCommit={commitBox}
                getParentWidth={() => inputRef.current?.parentElement?.clientWidth ?? 0}
              />
            </>
          )}
          <Row label="내용">
            <Choice onClick={cancel}>입력 취소</Choice>
            <span className="ed-hint">
              {multiline
                ? 'Enter 줄바꿈 · 바깥을 누르거나 완료를 누르면 저장'
                : 'Enter 또는 완료를 누르면 저장'}
            </span>
          </Row>
        </>,
        cancel
      )}
    </>
  );
}

function round(v: number): number {
  return Math.round(v * 10) / 10;
}

function toCss(size: NonNullable<CSSProperties['fontSize']>): string {
  return typeof size === 'number' ? `${size}px` : String(size);
}
