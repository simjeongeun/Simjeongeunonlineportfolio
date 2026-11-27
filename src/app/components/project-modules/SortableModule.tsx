import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ChevronUp, ChevronDown, X, Check } from 'lucide-react';
import { DragHandleDots } from '../admin/DragHandleDots';
import { MODULE_LABELS, type ModuleType } from '../../lib/project-modules';

type SortableModuleProps = {
  id: string;
  label: string;
  index: number;
  total: number;
  className?: string;
  /** Set for added modules; built-in sections can only be moved. */
  type?: ModuleType;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove?: () => void;
  onChangeType?: (newType: ModuleType) => void;
  children: ReactNode;
};

const ALL_TYPES = Object.keys(MODULE_LABELS) as ModuleType[];

export function SortableModule({
  id,
  label,
  index,
  total,
  className = '',
  type,
  onMoveUp,
  onMoveDown,
  onRemove,
  onChangeType,
  children,
}: SortableModuleProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
    isOver,
  } = useSortable({ id });

  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  return (
    <div
      ref={setNodeRef}
      // Translate only: scaling would squash blocks of different heights.
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        zIndex: isDragging || menuOpen ? 30 : undefined,
      }}
      className={`ed-block relative ${className}`}
    >
      {isOver && !isDragging && (
        <div className="pointer-events-none absolute -top-3 left-0 right-0 h-px bg-[#0057FF]" />
      )}

      <div className="ed-block-bar">
        <button
          type="button"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          className="ed-icon cursor-grab touch-none active:cursor-grabbing"
          aria-label={`${label} 끌어서 이동`}
          title="끌어서 이동"
        >
          <DragHandleDots size={16} />
        </button>
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          className="ed-icon"
          aria-label={`${label} 위로`}
          title="위로"
        >
          <ChevronUp size={14} />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          className="ed-icon"
          aria-label={`${label} 아래로`}
          title="아래로"
        >
          <ChevronDown size={14} />
        </button>

        {type && onChangeType ? (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="ed-block-label"
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              title="모듈 타입 변경"
            >
              {label}
              <ChevronDown size={11} />
            </button>
            {menuOpen && (
              <div role="listbox" className="ed-menu">
                {ALL_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    role="option"
                    aria-selected={t === type}
                    onClick={() => {
                      setMenuOpen(false);
                      if (t !== type) onChangeType(t);
                    }}
                  >
                    <span>{MODULE_LABELS[t]}</span>
                    {t === type && <Check size={14} />}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <span className="ed-block-label">{label}</span>
        )}

        {onRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="ed-icon ed-danger"
            aria-label={`${label} 삭제`}
            title="삭제"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {children}
    </div>
  );
}
