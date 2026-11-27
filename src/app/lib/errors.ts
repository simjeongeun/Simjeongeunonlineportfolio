export function errorMessage(err: unknown): string {
  const code = (err as { code?: string } | null)?.code;
  if (code === 'permission-denied') {
    return '이 계정에는 저장 권한이 없습니다. 관리자 계정으로 다시 로그인해주세요.';
  }
  return err instanceof Error ? err.message : String(err);
}

export function reportSaveError(err: unknown): void {
  console.error('[save failed]', err);
  alert('저장 실패: ' + errorMessage(err));
}
