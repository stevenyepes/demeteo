import { getCurrentWindow } from '@tauri-apps/api/window';
import { Minus, Square, X } from 'lucide-react';
import { useErrorBus } from '../lib/errorBus';
import Button from './ui/Button';

type WindowAction = 'minimize' | 'toggleMaximize' | 'close';

/**
 * Minimize / maximize / close for the undecorated window.
 *
 * `getCurrentWindow()` throws wherever there is no Tauri window (jsdom), so it
 * is called inside the click handler and never at module scope or in render.
 * Close is `close()`, not `destroy()`: only `close()` fires `CloseRequested`,
 * which hide-to-tray and session cleanup hang off.
 *
 * Deliberately no `data-tauri-drag-region` here — `drag.js` would let a marked
 * button start a window drag instead of firing its click. Close uses the
 * `ghost` variant: a destructive hue would claim the action has failed.
 */
export function WindowControls() {
  const { reportError } = useErrorBus();

  const run = async (action: WindowAction) => {
    try {
      await getCurrentWindow()[action]();
    } catch (e) {
      reportError(e);
    }
  };

  return (
    <div data-testid="window-controls" className="flex items-center gap-1 ml-2">
      <Button variant="ghost" size="sm" aria-label="Minimize window" onClick={() => run('minimize')}>
        <Minus className="w-4 h-4" aria-hidden="true" />
      </Button>
      <Button variant="ghost" size="sm" aria-label="Maximize or restore window" onClick={() => run('toggleMaximize')}>
        <Square className="w-3.5 h-3.5" aria-hidden="true" />
      </Button>
      <Button variant="ghost" size="sm" aria-label="Close window" onClick={() => run('close')}>
        <X className="w-4 h-4" aria-hidden="true" />
      </Button>
    </div>
  );
}

export default WindowControls;
