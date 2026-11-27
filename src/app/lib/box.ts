import type { CSSProperties } from 'react';

/**
 * Per-element layout tweaks made in admin mode. Everything is relative (percent
 * of the column) so it scales with the screen, and width / position tweaks only
 * apply from tablet width up — phones always use the automatic layout.
 */
export type Box = {
  /** Width, percent of the parent column (20-100). */
  w?: number;
  align?: 'left' | 'center' | 'right';
  /** Horizontal offset, percent of the parent column. */
  x?: number;
  /** Vertical offset in pixels. */
  y?: number;
  /** Text size multiplier. */
  scale?: number;
  /** Image magnification inside its frame. */
  zoom?: number;
};

export const LIMITS = {
  w: [20, 100],
  x: [-50, 50],
  y: [-200, 200],
  scale: [0.7, 2],
  zoom: [0.5, 2],
} as const;

export function clamp(value: number, [lo, hi]: readonly [number, number]): number {
  return Math.min(hi, Math.max(lo, value));
}

export function parseBox(raw: string): Box {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    const box: Box = {};
    for (const key of ['w', 'x', 'y', 'scale', 'zoom'] as const) {
      const v = data[key];
      if (typeof v === 'number' && Number.isFinite(v)) box[key] = clamp(v, LIMITS[key]);
    }
    if (data.align === 'left' || data.align === 'center' || data.align === 'right') {
      box.align = data.align;
    }
    return box;
  } catch {
    return {};
  }
}

/** Drops neutral values so an untouched element stores an empty string. */
export function serializeBox(box: Box): string {
  const out: Box = { ...box };
  if (out.x === 0) delete out.x;
  if (out.y === 0) delete out.y;
  if (out.scale === 1) delete out.scale;
  if (out.zoom === 1) delete out.zoom;
  for (const key of Object.keys(out) as (keyof Box)[]) {
    if (out[key] === undefined) delete out[key];
  }
  return Object.keys(out).length ? JSON.stringify(out) : '';
}

export function boxClass(box: Box): string {
  return [
    box.align && `ed-align-${box.align}`,
    box.w !== undefined && 'ed-w',
    (box.x || box.y) && 'ed-move',
  ]
    .filter(Boolean)
    .join(' ');
}

export function boxStyle(box: Box): CSSProperties {
  const style: Record<string, string> = {};
  if (box.w !== undefined) style['--ed-w'] = `${box.w}%`;
  if (box.x || box.y) {
    style['--ed-x'] = `${box.x ?? 0}%`;
    style['--ed-y'] = `${box.y ?? 0}px`;
  }
  return style as CSSProperties;
}
