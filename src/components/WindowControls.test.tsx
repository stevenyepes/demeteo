import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import capability from '../../src-tauri/capabilities/linux-window.json';

const win = vi.hoisted(() => ({
  minimize: vi.fn(async () => {}),
  toggleMaximize: vi.fn(async () => {}),
  close: vi.fn(async () => {}),
  destroy: vi.fn(async () => {}),
}));
const getCurrentWindow = vi.hoisted(() => vi.fn());
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow }));

const reportError = vi.hoisted(() => vi.fn());
vi.mock('../lib/errorBus', () => ({ useErrorBus: () => ({ reportError }) }));

import { WindowControls } from './WindowControls';

beforeEach(() => {
  for (const fn of Object.values(win)) fn.mockClear();
  getCurrentWindow.mockReset();
  getCurrentWindow.mockReturnValue(win);
  reportError.mockReset();
});

describe('WindowControls', () => {
  it('does not touch the window on import or render', () => {
    expect(getCurrentWindow).not.toHaveBeenCalled();
    render(<WindowControls />);
    expect(getCurrentWindow).not.toHaveBeenCalled();
  });

  it.each([
    ['Minimize window', 'minimize'],
    ['Maximize or restore window', 'toggleMaximize'],
    ['Close window', 'close'],
  ] as const)('%s calls only %s()', async (name, method) => {
    render(<WindowControls />);
    await userEvent.click(screen.getByRole('button', { name }));

    expect(getCurrentWindow).toHaveBeenCalledTimes(1);
    for (const [key, fn] of Object.entries(win)) {
      expect(fn).toHaveBeenCalledTimes(key === method ? 1 : 0);
    }
  });

  it('never carries the drag attribute', () => {
    const { container } = render(<WindowControls />);
    expect(container.querySelectorAll('[data-tauri-drag-region]')).toHaveLength(0);
  });

  it('reports a failing window call instead of throwing', async () => {
    const err = new Error('denied');
    win.close.mockRejectedValueOnce(err);
    render(<WindowControls />);
    await userEvent.click(screen.getByRole('button', { name: 'Close window' }));

    expect(reportError).toHaveBeenCalledWith(err);
  });

  it('reports when there is no window to ask', async () => {
    getCurrentWindow.mockImplementation(() => {
      throw new Error('no window');
    });
    render(<WindowControls />);
    await userEvent.click(screen.getByRole('button', { name: 'Minimize window' }));

    expect(reportError).toHaveBeenCalledTimes(1);
  });

  // Every window method WindowControls may call, and the permission it needs.
  // A method missing here fails the test below instead of being ignored.
  const PERMISSION_FOR_METHOD: Record<string, string> = {
    minimize: 'core:window:allow-minimize',
    toggleMaximize: 'core:window:allow-toggle-maximize',
    close: 'core:window:allow-close',
  };
  // Not a WindowControls call: the TopBar's data-tauri-drag-region needs it.
  const HEADER_DRAG_PERMISSION = 'core:window:allow-start-dragging';

  it('uses exactly the permissions linux-window.json grants', async () => {
    const called = new Set<string>();
    const recorder = new Proxy(
      {},
      {
        get: (_target, method) => async () => {
          called.add(String(method));
        },
      },
    );
    getCurrentWindow.mockReturnValue(recorder);

    render(<WindowControls />);
    for (const name of ['Minimize window', 'Maximize or restore window', 'Close window']) {
      await userEvent.click(screen.getByRole('button', { name }));
    }

    const unmapped = [...called].filter((m) => !(m in PERMISSION_FOR_METHOD));
    expect(unmapped).toEqual([]);
    const used = [...called].map((m) => PERMISSION_FOR_METHOD[m]);
    expect([...used, HEADER_DRAG_PERMISSION].sort()).toEqual([...capability.permissions].sort());
    expect(capability.platforms).toEqual(['linux']);
    expect(capability.windows).toEqual(['main']);
  });
});
