/**
 * Guards against saving over content that was never read (slow or broken
 * connection): the page may be showing built-in defaults at that moment.
 */
type SnapshotLike = { exists: () => boolean; metadata?: { fromCache: boolean } };

/** An empty answer from the offline cache says nothing about the server. */
export const isRealSnapshot = (snap: SnapshotLike) => !snap.metadata?.fromCache || snap.exists();

export function assertLoaded(loaded: boolean): void {
  if (!loaded) {
    throw new Error('저장된 내용을 아직 불러오지 못했습니다. 연결을 확인하고 새로고침해주세요.');
  }
}
