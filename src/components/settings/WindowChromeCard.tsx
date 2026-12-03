import { useState } from 'react';
import { AppWindow } from 'lucide-react';
import { useErrorBus } from '../../lib/errorBus';
import { publishWindowChrome, setNativeTitleBar, useWindowChrome } from '../../lib/windowChrome';

export function WindowChromeCard() {
  const chrome = useWindowChrome();
  const { reportError } = useErrorBus();
  const [pending, setPending] = useState<boolean | null>(null);

  if (!chrome?.supported) return null;

  const checked = pending ?? chrome.nativeTitleBar;

  const handleToggle = async () => {
    const next = !checked;
    setPending(next);
    try {
      const decorated = await setNativeTitleBar(next);
      publishWindowChrome({ nativeTitleBar: next, decorated });
    } catch (e) {
      reportError(e);
    } finally {
      setPending(null);
    }
  };

  return (
    <div className="panel p-6">
      <h3 className="text-sm font-heading font-semibold text-white mb-1 flex items-center gap-2">
        <AppWindow className="w-4 h-4 text-slate-400" aria-hidden="true" />
        Window title bar
      </h3>
      <p className="text-xs text-slate-400 mb-4">
        Draw the window title bar with your desktop environment instead of Demeteo's own.
      </p>

      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-300">Use native window title bar</span>
        <button
          type="button"
          role="switch"
          aria-checked={checked}
          aria-label="Use native window title bar"
          onClick={handleToggle}
          disabled={pending !== null}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
            checked ? 'bg-accent' : 'bg-white/10'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
              checked ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
