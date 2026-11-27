import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { doc, onSnapshot, setDoc, serverTimestamp } from 'firebase/firestore';
import { getDb } from './firebase';
import { reportSaveError } from './errors';
import { assertLoaded, isRealSnapshot } from './loaded';

type ContentMap = Record<string, string>;

type ContentContextValue = {
  content: ContentMap;
  ready: boolean;
  /** True once the saved content was really read; saving is refused before. */
  loaded: boolean;
  /** Stored value, or `fallback` when nothing (or an empty string) is stored. */
  get: (key: string, fallback: string) => string;
  /**
   * Stored value, or `fallback` only when the key was never saved. Use it where
   * an empty string is a real choice (a removed photo, a cleared caption).
   */
  getRaw: (key: string, fallback: string) => string;
  set: (key: string, value: string) => Promise<void>;
  setMany: (updates: ContentMap) => Promise<void>;
  /** Fire-and-forget save that shows an alert if the write is rejected. */
  save: (updates: ContentMap) => void;
};

const ContentContext = createContext<ContentContextValue | undefined>(undefined);

const COLLECTION = 'content';
const DOC_ID = 'site';

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ContentMap>({});
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const db = getDb();
    if (!db) {
      setReady(true);
      return;
    }
    const ref = doc(db, COLLECTION, DOC_ID);
    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        const data = snap.exists() ? (snap.data() as ContentMap) : {};
        setContent(data);
        if (isRealSnapshot(snap)) setLoaded(true);
        setReady(true);
      },
      (err) => {
        if (import.meta.env.DEV) console.warn('[content] snapshot error', err);
        setReady(true);
      }
    );
    return unsubscribe;
  }, []);

  const value = useMemo<ContentContextValue>(() => {
    const setMany = async (updates: ContentMap) => {
      const db = getDb();
      if (!db) throw new Error('Firestore is not configured.');
      assertLoaded(loaded);
      setContent((prev) => ({ ...prev, ...updates }));
      await setDoc(
        doc(db, COLLECTION, DOC_ID),
        { ...updates, __updatedAt: serverTimestamp() },
        { merge: true }
      );
    };

    return {
      content,
      ready,
      loaded,
      get: (key, fallback) => {
        const v = content[key];
        return typeof v === 'string' && v.length > 0 ? v : fallback;
      },
      getRaw: (key, fallback) => {
        const v = content[key];
        return typeof v === 'string' ? v : fallback;
      },
      set: (key, v) => setMany({ [key]: v }),
      setMany,
      save: (updates) => {
        setMany(updates).catch(reportSaveError);
      },
    };
  }, [content, ready, loaded]);

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('ContentProvider is not mounted.');
  return ctx;
}

export function useContentValue(key: string, fallback: string): string {
  const { get } = useContent();
  return get(key, fallback);
}
