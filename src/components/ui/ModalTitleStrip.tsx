import { WindowControls } from '../WindowControls';

/**
 * Stands in for the app header as the title bar while a `Modal` backdrop covers
 * it on an undecorated window. It holds the window controls and nothing else:
 * any header navigation here would make the modal non-modal.
 *
 * The drag region is bare, never `"deep"`, and the controls stay unmarked, for
 * the reasons given in `TopBar` and `WindowControls`.
 */
export function ModalTitleStrip() {
  return (
    <div
      data-testid="modal-title-strip"
      data-tauri-drag-region
      // Clicks bubble through the React tree even out of a portal, so without
      // this they reach the backdrop and whatever rendered the `Modal`.
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-x-0 top-0 h-14 flex items-center justify-end px-6"
    >
      <WindowControls />
    </div>
  );
}
