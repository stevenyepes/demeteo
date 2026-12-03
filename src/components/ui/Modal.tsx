import React, { useEffect } from 'react';
import { useOverlay } from '../../hooks/useOverlay';
import { useWindowChrome } from '../../lib/windowChrome';
import { ModalTitleStrip } from './ModalTitleStrip';
import { OverlayPortal } from './OverlayPortal';

interface ModalProps {
  onClose?: () => void;
  children: React.ReactNode;
  className?: string;
  backdropClassName?: string;
}

export function Modal({ onClose, children, className = '', backdropClassName = '' }: ModalProps) {
  // Every `Modal` is an overlay, so registering here covers all of them at
  // once — and a dialog added later is covered the day it is written, which a
  // per-modal flag never was (audit F35).
  useOverlay();
  const chrome = useWindowChrome();
  const showTitleStrip = chrome !== null && chrome.supported && !chrome.decorated;

  useEffect(() => {
    if (!onClose) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Portalled so the backdrop covers the whole window rather than only the
  // content area — see `OverlayPortal` for why being inside <main> isn't enough.
  // No `backdrop-blur` on a full-window scrim, here or on any other: it re-blurs
  // the whole window on every frame something animates beneath it (the
  // `pulse-glow` note in `src/App.css`), and through the dim it barely shows.
  return (
    <OverlayPortal>
      <div
        className={`fixed inset-0 z-50 flex items-center justify-center bg-black/60 ${backdropClassName}${showTitleStrip ? ' pt-14' : ''}`}
        onClick={(e) => { if (e.target === e.currentTarget) onClose?.(); }}
      >
        <div className={className}>
          {children}
        </div>
        {/* After the dialog, so one too tall to fit under it cannot paint
            over the window controls. */}
        {showTitleStrip && <ModalTitleStrip />}
      </div>
    </OverlayPortal>
  );
}
