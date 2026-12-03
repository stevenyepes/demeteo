import { invoke } from '@tauri-apps/api/core';
import { render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const win = vi.hoisted(() => ({
  minimize: vi.fn(async () => {}),
  toggleMaximize: vi.fn(async () => {}),
  close: vi.fn(async () => {}),
}));
vi.mock('@tauri-apps/api/window', () => ({ getCurrentWindow: () => win }));

import { resetWindowChromeStoreForTests, useWindowChrome, type WindowChrome } from '../../lib/windowChrome';
import { Modal } from './Modal';

const ATTR = 'data-tauri-drag-region';
const CONTROLS = ['Minimize window', 'Maximize or restore window', 'Close window'];
const BACKDROP = 'fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4';
const UNDECORATED: WindowChrome = { supported: true, nativeTitleBar: false, decorated: false };

async function mount(chrome: WindowChrome) {
  vi.mocked(invoke).mockImplementation(async (cmd: string) => {
    if (cmd === 'get_window_chrome') return chrome;
    throw new Error(`unexpected command ${cmd}`);
  });
  const onClose = vi.fn();
  const outside = vi.fn();
  render(
    <div onClick={outside}>
      <Modal onClose={onClose} backdropClassName="p-4">
        <p>dialog body</p>
      </Modal>
    </div>,
  );
  // An absent strip means nothing until the probe has settled.
  const probe = renderHook(() => useWindowChrome());
  await waitFor(() => expect(probe.result.current).toEqual(chrome));
  const backdrop = screen.getByText('dialog body').parentElement?.parentElement;
  if (!backdrop) throw new Error('no backdrop');
  return { onClose, outside, backdrop };
}

beforeEach(() => {
  resetWindowChromeStoreForTests();
});

describe('Modal — undecorated window', () => {
  it('shows a title strip holding the three window controls and nothing else', async () => {
    const { backdrop } = await mount(UNDECORATED);
    const strip = screen.getByTestId('modal-title-strip');

    expect(backdrop).toContainElement(strip);
    expect(strip).toHaveClass('absolute', 'top-0', 'inset-x-0', 'h-14', 'justify-end');
    const buttons = within(strip).getAllByRole('button');
    expect(buttons).toHaveLength(CONTROLS.length);
    CONTROLS.forEach((name, i) => expect(buttons[i]).toHaveAccessibleName(name));
    expect(backdrop.className).toBe(`${BACKDROP} pt-14`);
  });

  it('marks the strip alone as a self-only drag region', async () => {
    await mount(UNDECORATED);
    const strip = screen.getByTestId('modal-title-strip');

    expect([...document.querySelectorAll(`[${ATTR}]`)]).toEqual([strip]);
    expect(strip.getAttribute(ATTR)).toMatch(/^(true)?$/);
  });

  it.each([
    ['Minimize window', 'minimize'],
    ['Maximize or restore window', 'toggleMaximize'],
    ['Close window', 'close'],
  ] as const)('%s acts on the window without dismissing the modal', async (name, method) => {
    const { onClose, outside } = await mount(UNDECORATED);
    await userEvent.click(screen.getByRole('button', { name }));

    expect(win[method]).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(outside).not.toHaveBeenCalled();
  });

  it('keeps a press on the strip to itself while a backdrop press still dismisses', async () => {
    const { onClose, outside, backdrop } = await mount(UNDECORATED);

    await userEvent.click(screen.getByTestId('modal-title-strip'));
    expect(onClose).not.toHaveBeenCalled();
    expect(outside).not.toHaveBeenCalled();

    await userEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Modal — native title bar or unsupported OS', () => {
  it.each([
    ['the window is decorated', { supported: true, nativeTitleBar: true, decorated: true }],
    ['the OS is unsupported', { supported: false, nativeTitleBar: true, decorated: true }],
    ['an unsupported OS reports no decorations', { supported: false, nativeTitleBar: false, decorated: false }],
  ])('adds nothing when %s', async (_name, chrome) => {
    const { backdrop } = await mount(chrome);

    expect(screen.queryByTestId('modal-title-strip')).toBeNull();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(document.querySelectorAll(`[${ATTR}]`)).toHaveLength(0);
    expect(backdrop.children).toHaveLength(1);
    expect(backdrop.className).toBe(BACKDROP);
  });
});
