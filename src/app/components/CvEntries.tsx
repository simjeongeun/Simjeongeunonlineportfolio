import { isSkillCategory, parseEntry, splitEntries } from '../lib/cv';
import { FONT } from '../lib/type';

/** One CV row: dated entries line up in two columns, skills become tags. */
export function CvEntries({ value, category }: { value: string; category: string }) {
  const lines = splitEntries(value, category);

  if (isSkillCategory(category)) {
    return (
      <span className="flex flex-wrap gap-2">
        {lines.map((skill, i) => (
          <span
            key={`${skill}-${i}`}
            className="rounded-full border border-[#E2E2E2] bg-white px-3 py-1 text-[13px] font-medium leading-5 text-[#333]"
          >
            {skill}
          </span>
        ))}
      </span>
    );
  }

  const entries = lines.map(parseEntry);
  const dated = entries.some((e) => e.date);

  return (
    <span className="flex flex-col gap-3 sm:gap-2.5" style={{ fontFamily: FONT }}>
      {entries.map((entry, i) => (
        <span
          key={`${entry.text}-${i}`}
          className={
            dated ? 'grid grid-cols-1 gap-x-5 sm:grid-cols-[11.5rem_minmax(0,1fr)]' : 'block'
          }
        >
          {dated && (
            <span className="text-[13px] font-normal leading-6 text-[#6B6B6B] tabular-nums empty:hidden sm:empty:block">
              {entry.date}
            </span>
          )}
          <span className="text-[15px] font-medium leading-6 text-[#1A1A1A]">{entry.text}</span>
        </span>
      ))}
    </span>
  );
}
