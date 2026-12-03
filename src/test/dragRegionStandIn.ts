// jsdom does not load Tauri's injected drag.js, so a test sees none of what it
// does to a press on a drag region. This reproduces the part the app has to
// survive: a document `mousedown` listener that swallows a left press on a
// marked element.
//
// Install before rendering — `stopImmediatePropagation` only silences listeners
// registered on `document` after this one, as the app's are after the real one.

/** Returns the remover. */
export function installDragRegionStandIn(): () => void {
  const swallow = (event: MouseEvent) => {
    if (event.button !== 0) return;
    if (!(event.target instanceof Element)) return;
    if (!event.target.hasAttribute('data-tauri-drag-region')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  document.addEventListener('mousedown', swallow);
  return () => document.removeEventListener('mousedown', swallow);
}
