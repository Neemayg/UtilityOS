// In-memory hand-off of files between tool pages during client-side navigation.
// Files never leave memory and are cleared once taken.
let pending: File[] | null = null;

export function setHandoff(files: File[]): void {
  pending = files;
}

export function takeHandoff(): File[] | null {
  const f = pending;
  pending = null;
  return f;
}
