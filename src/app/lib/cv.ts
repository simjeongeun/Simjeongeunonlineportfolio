/**
 * Turns the free text of a CV row into one entry per line with the date split
 * off, so the stored text can stay exactly as it was typed.
 */
export type CvEntry = { date: string; text: string };

// 2026 | 2026. 03 | 2026.03.19 — a trailing number must not run into a word ("3D").
const PART = String.raw`\s*\.\s*\d{1,2}(?![\dA-Za-z가-힣])`;
const DATE = String.raw`(?:19|20)\d{2}(?:${PART}){0,2}\.?`;
const END = String.raw`(?:${DATE}|\d{1,2}(?:${PART})?\.?(?=\s|$)|현재)`;
const ENTRY = new RegExp(String.raw`^(${DATE}(?:\s*[~–—-]\s*(?:${END})?)?)\s*[:|]?\s+(.+)$`);
const ENTRY_COLON = new RegExp(String.raw`^(${DATE}(?:\s*[~–—-]\s*(?:${END})?)?)\s*[:|]\s*(.+)$`);

export const isSkillCategory = (label: string) => /skill|tool|스킬|툴|프로그램/i.test(label);
const isShortListCategory = (label: string) => /cert|licen|자격|언어|language/i.test(label);

export function splitEntries(value: string, category = ''): string[] {
  const lines = value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length !== 1) return lines;
  const [line] = lines;
  const bySlash = line.split(/\s+\/\s*|\s*\/\s+/).filter(Boolean);
  if (bySlash.length > 1) return bySlash;
  if (isSkillCategory(category) || isShortListCategory(category)) {
    return line.split(/\s*,\s*/).filter(Boolean);
  }
  return lines;
}

function formatDate(raw: string): string {
  const tidy = (s: string) => s.replace(/\s*\.\s*/g, '.').replace(/\.$/, '').trim();
  const range = raw.match(/^(.*?)\s*[~–—-]\s*(.*)$/);
  if (!range) return tidy(raw);
  const end = tidy(range[2]);
  return end ? `${tidy(range[1])} – ${end}` : `${tidy(range[1])} –`;
}

export function parseEntry(entry: string): CvEntry {
  const match = entry.match(ENTRY_COLON) ?? entry.match(ENTRY);
  if (!match) return { date: '', text: entry };
  return { date: formatDate(match[1]), text: match[2].trim() };
}

/**
 * Hand-wrapped prose: joins a line with the next one unless it ends a sentence,
 * so paragraphs re-flow to whatever width the screen has.
 */
export function reflow(value: string): string {
  const lines = value.split('\n').map((line) => line.trim());
  return lines.reduce((out, line, i) => {
    if (i === 0) return line;
    const previous = lines[i - 1];
    const soft = previous && line && !/[.!?…:。)\]"”’']$/.test(previous) && !/^[-•·*\d]/.test(line);
    return out + (soft ? ' ' : '\n') + line;
  }, '');
}
