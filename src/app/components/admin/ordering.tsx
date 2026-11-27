/** Reordering and swapping controls for fixed layouts (cards, columns). */
import { ArrowLeft, ArrowLeftRight, ArrowRight, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useContent } from '../../lib/content';

export function parseIds(raw: string): string[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? data.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** Saved ids first (ignoring removed ones), then anything new in its own order. */
export function applyOrder(saved: string[], ids: string[]): string[] {
  const kept = saved.filter((id, i) => ids.includes(id) && saved.indexOf(id) === i);
  return [...kept, ...ids.filter((id) => !kept.includes(id))];
}

export function useItemOrder(orderKey: string, ids: string[]) {
  const { get, save } = useContent();
  const order = applyOrder(parseIds(get(orderKey, '')), ids);
  const move = (id: string, direction: -1 | 1) => {
    const from = order.indexOf(id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= order.length) return;
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    save({ [orderKey]: JSON.stringify(next) });
  };
  return { order, move };
}

export function MoveButtons({
  index,
  total,
  onMove,
}: {
  index: number;
  total: number;
  onMove: (direction: -1 | 1) => void;
}) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return null;
  return (
    <div className="mb-2 flex gap-1">
      <button
        type="button"
        className="ed-chip"
        disabled={index === 0}
        onClick={() => onMove(-1)}
        aria-label="앞으로 옮기기"
        title="앞으로 옮기기"
      >
        <ArrowLeft size={13} />
      </button>
      <button
        type="button"
        className="ed-chip"
        disabled={index === total - 1}
        onClick={() => onMove(1)}
        aria-label="뒤로 옮기기"
        title="뒤로 옮기기"
      >
        <ArrowRight size={13} />
      </button>
    </div>
  );
}

/** An on/off layout choice stored with the content. */
export function useLayoutFlag(key: string, fallback: string) {
  const { get, save } = useContent();
  const value = get(key, fallback);
  return { value, set: (next: string) => save({ [key]: next }) };
}

export function LayoutButton({
  onClick,
  icon: Icon = ArrowLeftRight,
  children,
}: {
  onClick: () => void;
  icon?: LucideIcon;
  children: string;
}) {
  const { isAdmin } = useAuth();
  if (!isAdmin) return null;
  return (
    <button type="button" className="ed-chip" onClick={onClick}>
      <Icon size={13} /> {children}
    </button>
  );
}
