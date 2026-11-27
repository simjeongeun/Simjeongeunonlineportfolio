import { useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { getDb } from './firebase';
import { isRealSnapshot } from './loaded';

export type ModuleType =
  | 'heading'
  | 'text'
  | 'image'
  | 'image-grid-2'
  | 'image-grid-3'
  | 'full-image'
  | 'image-text-2'
  | 'image-text-3'
  | 'text-image-split'
  | 'eyebrow-title'
  | 'numbered-list-3'
  | 'image-mosaic-3'
  | 'image-details-3'
  | 'target-diagram'
  | 'dual-image';

export type ProjectModule = {
  id: string;
  type: ModuleType;
};

export const MODULE_LABELS: Record<ModuleType, string> = {
  heading: '제목',
  text: '텍스트',
  image: '이미지',
  'image-grid-2': '이미지 2열',
  'image-grid-3': '이미지 3열',
  'full-image': '전체 폭 이미지',
  'image-text-2': '이미지+설명 2열',
  'image-text-3': '이미지+설명 3열',
  'text-image-split': '텍스트 + 이미지 (좌우 분할)',
  'eyebrow-title': '라벨 + 큰 제목',
  'numbered-list-3': '숫자 리스트 3개 (01/02/03)',
  'image-mosaic-3': '이미지 모자이크 (7+5 / 전체)',
  'image-details-3': '이미지 카드 3열 (라벨 + 큰 제목 + 항목 리스트)',
  'target-diagram': '타겟 다이어그램 (이미지 + 01/02/03 리스트)',
  'dual-image': '캡션 이미지 2개 (좌우 배치)',
};

export type UseProjectModulesResult = {
  modules: ProjectModule[];
  ready: boolean;
  addModule: (type: ModuleType) => Promise<ProjectModule>;
  removeModule: (id: string) => Promise<void>;
  reorderModules: (fromIdx: number, toIdx: number) => Promise<void>;
  changeModuleType: (id: string, newType: ModuleType) => Promise<void>;
};

const COLLECTION = 'content';

function makeId(): string {
  return `m-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// Last seen modules per page, so returning to a page renders at full height at
// once and the scroll position can be restored.
const seen = new Map<string, ProjectModule[]>();

export function useProjectModules(projectId: string): UseProjectModulesResult {
  // Tagged with its page so a route change never shows (or saves) the previous
  // page's modules.
  const [loaded, setLoaded] = useState<{ id: string; modules: ProjectModule[] } | null>(null);
  const ready = loaded?.id === projectId;
  const modules = useMemo(
    () => (loaded?.id === projectId ? loaded.modules : seen.get(projectId) ?? []),
    [loaded, projectId]
  );

  useEffect(() => {
    const setModules = (next: ProjectModule[]) => {
      seen.set(projectId, next);
      setLoaded({ id: projectId, modules: next });
    };
    const db = getDb();
    if (!db) {
      setModules([]);
      return;
    }
    const ref = doc(db, COLLECTION, `project-modules-${projectId}`);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (!isRealSnapshot(snap)) return;
        const data = snap.exists() ? (snap.data() as { modules?: ProjectModule[] }) : {};
        setModules(Array.isArray(data.modules) ? data.modules : []);
      },
      (err) => {
        // Not marked ready: writing now could overwrite modules we never read.
        if (import.meta.env.DEV) console.warn('[project-modules] snapshot error', err);
      }
    );
    return unsubscribe;
  }, [projectId]);

  return useMemo<UseProjectModulesResult>(() => {
    const writeRemote = async (next: ProjectModule[]) => {
      const db = getDb();
      if (!db) throw new Error('Firestore is not configured.');
      if (!ready) throw new Error('아직 불러오는 중입니다. 잠시 후 다시 시도해주세요.');
      setLoaded({ id: projectId, modules: next });
      const ref = doc(db, COLLECTION, `project-modules-${projectId}`);
      await setDoc(ref, { modules: next, __updatedAt: serverTimestamp() }, { merge: true });
    };

    return {
      modules,
      ready,
      addModule: async (type) => {
        const created: ProjectModule = { id: makeId(), type };
        const next = [...modules, created];
        await writeRemote(next);
        return created;
      },
      removeModule: async (id) => {
        const next = modules.filter((m) => m.id !== id);
        await writeRemote(next);
      },
      reorderModules: async (fromIdx, toIdx) => {
        if (toIdx < 0 || toIdx >= modules.length) return;
        const next = [...modules];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        await writeRemote(next);
      },
      changeModuleType: async (id, newType) => {
        const next = modules.map((m) => (m.id === id ? { ...m, type: newType } : m));
        await writeRemote(next);
      },
    };
  }, [modules, ready, projectId]);
}
