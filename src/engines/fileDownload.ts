// Robust file download (25 Dec 2026): Android in-app WebViews ignore
// clicks on anchors that are not attached to the document, and an
// async build (PDF/ZIP) loses the tap gesture — so a programmatic
// a.click() after `await` silently does nothing there. Fix: keep the
// built blob as a persistent, visible "tap to download" link the user
// taps themselves (fresh gesture, real anchor in the DOM), plus a
// Share/Save sheet (navigator.share with a File) and an Open fallback.
// The object URL is NOT revoked after a few seconds — a large PDF in
// a WebView can take longer than that to start saving.

export interface PreparedDownload {
  url: string;
  name: string;
  blob: Blob;
  sizeMb: string;
}

export function prepareDownload(blob: Blob, name: string): PreparedDownload {
  return {
    url: URL.createObjectURL(blob),
    name,
    blob,
    sizeMb: (blob.size / (1024 * 1024)).toFixed(1),
  };
}

/** Best-effort immediate download: anchor attached to the DOM first. */
export function triggerDownload(prepared: PreparedDownload): void {
  const a = document.createElement('a');
  a.href = prepared.url;
  a.download = prepared.name;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // No quick revoke: the persistent link must stay tappable.
}

export function canShareFile(prepared: PreparedDownload): boolean {
  try {
    const file = new File([prepared.blob], prepared.name, { type: prepared.blob.type });
    return typeof navigator !== 'undefined'
      && typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** Native share/save sheet — the reliable save path in many WebViews. */
export async function shareDownload(prepared: PreparedDownload): Promise<boolean> {
  try {
    const file = new File([prepared.blob], prepared.name, { type: prepared.blob.type });
    if (!navigator.canShare?.({ files: [file] })) return false;
    await navigator.share({ files: [file], title: prepared.name });
    return true;
  } catch {
    return false; // user cancelled or share unavailable — link stays visible
  }
}

export function openDownload(prepared: PreparedDownload): void {
  window.open(prepared.url, '_blank', 'noopener');
}
