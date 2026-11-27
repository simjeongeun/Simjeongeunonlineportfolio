/** Shared text styles. */
import type { CSSProperties } from 'react';

export const FONT = "Inter, 'Pretendard Variable', Pretendard, sans-serif";

export const sectionTitle: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 300,
  fontSize: 'clamp(32px, 5vw, 48px)',
  letterSpacing: '0.06em',
  lineHeight: 1.25,
};

export const sectionLabel: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 600,
  fontSize: '14px',
  letterSpacing: '0.15em',
  textTransform: 'uppercase',
};

export const eyebrow: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 600,
  fontSize: '12px',
  letterSpacing: '0.15em',
  textTransform: 'uppercase',
};

export const display: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 600,
  fontSize: 'clamp(24px, 4vw, 32px)',
  lineHeight: 1.35,
  letterSpacing: '-0.01em',
};

export const subTitle: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 600,
  fontSize: '22px',
  letterSpacing: '-0.01em',
  lineHeight: 1.35,
};

export const itemTitle: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 600,
  fontSize: '16px',
  lineHeight: 1.5,
};

export const body: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 400,
  fontSize: '16px',
  lineHeight: 1.85,
  whiteSpace: 'pre-line',
};

export const bodySmall: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 400,
  fontSize: '14px',
  lineHeight: 1.75,
  whiteSpace: 'pre-line',
};

export const caption: CSSProperties = {
  fontFamily: FONT,
  fontWeight: 500,
  fontSize: '12px',
  letterSpacing: '0.05em',
  textTransform: 'uppercase',
};
