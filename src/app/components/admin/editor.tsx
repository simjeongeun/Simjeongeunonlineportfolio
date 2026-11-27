/**
 * Shared admin editing shell: one element is selected at a time and its controls
 * appear in a panel docked to the bottom of the screen, so editing never changes
 * the page layout and works the same on a phone.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useMemo,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Move,
  RotateCcw,
  X,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useContent } from '../../lib/content';
import { clamp, LIMITS, type Box } from '../../lib/box';

type EditorValue = {
  selected: string | null;
  select: (id: string | null) => void;
  /** Clears the selection if it is still this element. */
  release: (id: string) => void;
  dock: HTMLElement | null;
};

const EditorContext = createContext<EditorValue>({
  selected: null,
  select: () => {},
  release: () => {},
  dock: null,
});

export function EditorProvider({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth();
  const { loaded } = useContent();
  const [selected, setSelected] = useState<string | null>(null);
  const [dock, setDock] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!isAdmin) setSelected(null);
  }, [isAdmin]);

  // Clicking anywhere outside the selected element and the panel closes it.
  useEffect(() => {
    if (!selected) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest) return;
      if (target.closest('[data-editor-dock]')) return;
      if (target.closest(`[data-editor-id="${CSS.escape(selected)}"]`)) return;
      setSelected(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [selected]);

  // A file dropped next to an image slot must not navigate away from the page.
  useEffect(() => {
    if (!isAdmin) return;
    const block = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    window.addEventListener('dragover', block);
    window.addEventListener('drop', block);
    return () => {
      window.removeEventListener('dragover', block);
      window.removeEventListener('drop', block);
    };
  }, [isAdmin]);

  // Editing before the saved content arrives would start from default text.
  const select = useCallback(
    (id: string | null) => {
      if (id && !loaded) {
        alert('저장된 내용을 불러오는 중입니다. 잠시 후 다시 눌러주세요.');
        return;
      }
      setSelected(id);
    },
    [loaded]
  );
  const release = useCallback(
    (id: string) => setSelected((current) => (current === id ? null : current)),
    []
  );
  const value = useMemo(
    () => ({ selected, select, release, dock }),
    [selected, select, release, dock]
  );

  return (
    <EditorContext.Provider value={value}>
      {children}
      {isAdmin && selected && <div aria-hidden style={{ height: '45vh' }} />}
      {isAdmin && (
        <div
          ref={setDock}
          data-editor-dock
          className="ed-dock"
          style={{ display: selected ? undefined : 'none' }}
        />
      )}
    </EditorContext.Provider>
  );
}

export function useEditable() {
  const id = useId();
  const { selected, select, release, dock } = useContext(EditorContext);
  const isSelected = selected === id;
  const open = useCallback(() => select(id), [id, select]);
  const close = useCallback(() => select(null), [select]);

  // A removed element (route change, deleted block) must not stay selected.
  useEffect(() => () => release(id), [id, release]);

  // Bring the element above the docked panel so it can be seen while editing.
  const wasSelected = useRef(false);
  useEffect(() => {
    if (isSelected && !wasSelected.current) {
      const element = document.querySelector(`[data-editor-id="${CSS.escape(id)}"]`);
      const top = element?.getBoundingClientRect().top ?? 0;
      if (top > window.innerHeight * 0.4) {
        window.scrollBy({ top: top - window.innerHeight * 0.15, behavior: 'smooth' });
      }
    }
    wasSelected.current = isSelected;
  }, [isSelected, id]);
  const panel = (title: string, content: ReactNode, onEscape?: () => void) =>
    isSelected && dock
      ? createPortal(
          // React events bubble through portals, so stop them here to keep a
          // click in the panel from reaching the page element underneath.
          <div
            data-editor-id={id}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              // Escape closes (saving) unless the element wants to cancel.
              if (e.key !== 'Escape') e.stopPropagation();
              else if (onEscape) {
                e.stopPropagation();
                onEscape();
              }
            }}
          >
            <div className="ed-dock-head">
              <strong>{title}</strong>
              <button type="button" className="ed-btn ed-btn-primary" onClick={close}>
                완료
              </button>
              <button type="button" className="ed-btn" onClick={close} aria-label="닫기">
                <X size={14} />
              </button>
            </div>
            <div className="ed-dock-body">{content}</div>
          </div>,
          dock
        )
      : null;
  return { id, isSelected, open, close, panel };
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="ed-row">
      <span className="ed-label">{label}</span>
      <div className="ed-controls">{children}</div>
    </div>
  );
}

export function Choice({
  active,
  onClick,
  children,
  title,
  disabled,
}: {
  active?: boolean;
  onClick: () => void;
  children: ReactNode;
  title?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className={`ed-btn${active ? ' ed-btn-active' : ''}`}
      aria-pressed={active}
      onClick={onClick}
      title={title}
      aria-label={title}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

/** Slider that previews while dragging and saves once, on release. */
export function Slider({
  value,
  min,
  max,
  step = 1,
  label,
  format,
  onPreview,
  onCommit,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  label: string;
  format: (v: number) => string;
  onPreview: (v: number) => void;
  onCommit: (v: number) => void;
}) {
  const commit = (e: { currentTarget: HTMLInputElement }) =>
    onCommit(Number(e.currentTarget.value));
  return (
    <>
      <input
        type="range"
        className="ed-range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onPreview(Number(e.target.value))}
        onPointerUp={commit}
        onKeyUp={commit}
        onBlur={commit}
      />
      <output className="ed-value">{format(value)}</output>
    </>
  );
}

/** Align, width and position controls shared by text and image elements. */
export function LayoutControls({
  box,
  onPreview,
  onCommit,
  getParentWidth,
  hideWidth = false,
}: {
  box: Box;
  onPreview: (next: Box) => void;
  onCommit: (next: Box) => void;
  getParentWidth: () => number;
  hideWidth?: boolean;
}) {
  const nudge = (dx: number, dy: number) =>
    onCommit({
      ...box,
      x: clamp((box.x ?? 0) + dx, LIMITS.x),
      y: clamp((box.y ?? 0) + dy, LIMITS.y),
    });

  const startDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const origin = { x: e.clientX, y: e.clientY };
    const parentWidth = getParentWidth() || window.innerWidth;
    let latest = box;
    const move = (ev: PointerEvent) => {
      latest = {
        ...box,
        x: clamp(
          Math.round(((box.x ?? 0) + ((ev.clientX - origin.x) / parentWidth) * 100) * 10) / 10,
          LIMITS.x
        ),
        y: clamp(Math.round((box.y ?? 0) + (ev.clientY - origin.y)), LIMITS.y),
      };
      onPreview(latest);
    };
    const end = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', end);
      handle.removeEventListener('pointercancel', end);
      onCommit(latest);
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
  };

  const width = box.w ?? 100;

  return (
    <>
      <Row label="정렬">
        {(
          [
            ['left', AlignLeft, '왼쪽 정렬'],
            ['center', AlignCenter, '가운데 정렬'],
            ['right', AlignRight, '오른쪽 정렬'],
          ] as const
        ).map(([align, Icon, title]) => (
          <Choice
            key={align}
            title={title}
            active={box.align === align}
            onClick={() => onCommit({ ...box, align: box.align === align ? undefined : align })}
          >
            <Icon size={14} />
          </Choice>
        ))}
      </Row>
      {!hideWidth && (
        <Row label="너비">
          <Slider
            label="너비"
            min={LIMITS.w[0]}
            max={LIMITS.w[1]}
            value={width}
            format={(v) => (box.w === undefined ? '기본' : `${v}%`)}
            onPreview={(w) => onPreview({ ...box, w })}
            onCommit={(w) => {
              if (box.w !== undefined || w !== 100) onCommit({ ...box, w });
            }}
          />
          <Choice onClick={() => onCommit({ ...box, w: undefined })} disabled={box.w === undefined}>
            기본 너비
          </Choice>
        </Row>
      )}
      <Row label="위치">
        <button type="button" className="ed-btn ed-drag" onPointerDown={startDrag}>
          <Move size={14} /> 끌어서 이동
        </button>
        <Choice title="왼쪽으로" onClick={() => nudge(-1, 0)}>
          <ArrowLeft size={14} />
        </Choice>
        <Choice title="위로" onClick={() => nudge(0, -4)}>
          <ArrowUp size={14} />
        </Choice>
        <Choice title="아래로" onClick={() => nudge(0, 4)}>
          <ArrowDown size={14} />
        </Choice>
        <Choice title="오른쪽으로" onClick={() => nudge(1, 0)}>
          <ArrowRight size={14} />
        </Choice>
        <Choice
          disabled={!box.x && !box.y}
          onClick={() => onCommit({ ...box, x: undefined, y: undefined })}
        >
          <RotateCcw size={12} /> 제자리
        </Choice>
      </Row>
      <p className="ed-hint">너비·위치 조정은 PC 화면에 적용되고, 휴대폰에서는 자동으로 정렬됩니다.</p>
    </>
  );
}
