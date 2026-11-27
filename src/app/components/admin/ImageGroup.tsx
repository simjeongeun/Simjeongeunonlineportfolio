/**
 * Images placed side by side share one frame ratio and width, so diagrams come
 * out the same size no matter what the source files look like.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Ruler } from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { useContent } from '../../lib/content';
import { Choice, Row, Slider, useEditable } from './editor';

export type GroupSettings = {
  /** Shared CSS aspect-ratio; unset means every image keeps its own size. */
  ratio?: string;
  fit?: 'cover' | 'contain';
  /** Shared width, percent of each image's column. */
  w?: number;
};

type GroupValue = {
  settings: GroupSettings;
  preview: (next: GroupSettings) => void;
  commit: (next: GroupSettings) => void;
};

const GroupContext = createContext<GroupValue | null>(null);

export const useImageGroup = () => useContext(GroupContext);

export const RATIOS: [string, string][] = [
  ['1:1', '1 / 1'],
  ['4:3', '4 / 3'],
  ['3:2', '3 / 2'],
  ['16:9', '16 / 9'],
  ['3:4', '3 / 4'],
];

function parseGroup(raw: string): GroupSettings {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as GroupSettings;
    return {
      ratio: typeof data.ratio === 'string' ? data.ratio : undefined,
      fit: data.fit === 'cover' || data.fit === 'contain' ? data.fit : undefined,
      w: typeof data.w === 'number' ? Math.min(100, Math.max(30, data.w)) : undefined,
    };
  } catch {
    return {};
  }
}

export function GroupControls() {
  const group = useImageGroup();
  if (!group) return null;
  const { settings, preview, commit } = group;
  return (
    <div className="ed-section">
      <p className="ed-section-title">이 영역의 이미지 크기 통일</p>
      <Row label="공통 틀">
        <Choice active={!settings.ratio} onClick={() => commit({})}>
          각자 설정
        </Choice>
        {RATIOS.map(([label, ratio]) => (
          <Choice
            key={ratio}
            active={settings.ratio === ratio}
            onClick={() => commit({ ...settings, ratio })}
          >
            {label}
          </Choice>
        ))}
      </Row>
      {settings.ratio && (
        <>
          <Row label="채우기">
            <Choice
              active={(settings.fit ?? 'contain') === 'contain'}
              onClick={() => commit({ ...settings, fit: 'contain' })}
            >
              전체 보이기
            </Choice>
            <Choice
              active={settings.fit === 'cover'}
              onClick={() => commit({ ...settings, fit: 'cover' })}
            >
              꽉 채우기
            </Choice>
          </Row>
          <Row label="공통 크기">
            <Slider
              label="공통 크기"
              min={30}
              max={100}
              value={settings.w ?? 100}
              format={(v) => `${v}%`}
              onPreview={(w) => preview({ ...settings, w })}
              onCommit={(w) => {
                if (w !== (settings.w ?? 100) || settings.w !== undefined) {
                  commit({ ...settings, w });
                }
              }}
            />
          </Row>
          <p className="ed-hint">
            그림 안의 여백이 달라 크기가 달라 보이면, 이미지를 선택해 “확대”로 맞추세요.
          </p>
        </>
      )}
    </div>
  );
}

export function ImageGroup({ groupKey, children }: { groupKey: string; children: ReactNode }) {
  const { isAdmin } = useAuth();
  const { get, save } = useContent();
  const stored = get(`${groupKey}.group`, '');
  const [previewed, setPreviewed] = useState<GroupSettings | null>(null);
  const { id, open, panel } = useEditable();

  useEffect(() => setPreviewed(null), [stored]);

  const value: GroupValue = {
    settings: previewed ?? parseGroup(stored),
    preview: setPreviewed,
    commit: (next) => {
      setPreviewed(next);
      const empty = !next.ratio;
      save({ [`${groupKey}.group`]: empty ? '' : JSON.stringify(next) });
    },
  };

  return (
    <GroupContext.Provider value={value}>
      {isAdmin && (
        <div className="mb-4 flex justify-end">
          <button type="button" data-editor-id={id} className="ed-chip" onClick={open}>
            <Ruler size={13} /> 이미지 크기 맞추기
          </button>
        </div>
      )}
      {children}
      {panel('이미지 크기 맞추기', <GroupControls />)}
    </GroupContext.Provider>
  );
}
