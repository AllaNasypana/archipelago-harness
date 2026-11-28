export function subscribeDocumentHidden(onChange: () => void): () => void {
  document.addEventListener('visibilitychange', onChange);
  return () => document.removeEventListener('visibilitychange', onChange);
}

export function getDocumentHidden(): boolean {
  return document.hidden;
}

export function getServerDocumentHidden(): false {
  return false;
}
