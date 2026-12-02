import { invoke } from '@tauri-apps/api/core';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { resetWindowChromeStoreForTests } from '../../lib/windowChrome';
import { WindowChromeCard } from './WindowChromeCard';

const reportError = vi.fn();
vi.mock('../../lib/errorBus', () => ({
  useErrorBus: () => ({ reportError }),
}));

const SWITCH = 'Use native window title bar';

function chrome(overrides: Partial<{ supported: boolean; nativeTitleBar: boolean; decorated: boolean }> = {}) {
  return { supported: true, nativeTitleBar: true, decorated: true, ...overrides };
}

// Unlisted commands reject, so a stray call cannot pass on a default answer.
function mockBackend(probe: () => Promise<unknown>, set?: (enabled: boolean) => Promise<unknown>) {
  vi.mocked(invoke).mockImplementation(async (cmd: string, args?: unknown) => {
    if (cmd === 'get_window_chrome') return probe();
    if (cmd === 'set_native_title_bar' && set) return set((args as { enabled: boolean }).enabled);
    throw new Error(`unexpected command ${cmd}`);
  });
}

beforeEach(() => {
  vi.mocked(invoke).mockReset();
  reportError.mockReset();
  resetWindowChromeStoreForTests();
});

describe('WindowChromeCard visibility', () => {
  it('renders nothing before the probe resolves', () => {
    mockBackend(() => new Promise(() => {}));
    const { container } = render(<WindowChromeCard />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when the platform is unsupported', async () => {
    mockBackend(async () => chrome({ supported: false }));
    const { container } = render(<WindowChromeCard />);

    await waitFor(() => expect(invoke).toHaveBeenCalledWith('get_window_chrome'));
    await Promise.resolve();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when the probe rejects', async () => {
    mockBackend(async () => {
      throw new Error('probe failed');
    });
    const { container } = render(<WindowChromeCard />);

    await waitFor(() => expect(invoke).toHaveBeenCalledWith('get_window_chrome'));
    await Promise.resolve();
    expect(container).toBeEmptyDOMElement();
  });

  it.each([true, false])('shows the switch with aria-checked=%s when supported', async (stored) => {
    mockBackend(async () => chrome({ nativeTitleBar: stored, decorated: stored }));
    render(<WindowChromeCard />);

    const toggle = await screen.findByRole('switch', { name: SWITCH });
    expect(toggle).toHaveAttribute('aria-checked', String(stored));
  });

  it('hides the heading icon from assistive technology', async () => {
    mockBackend(async () => chrome());
    render(<WindowChromeCard />);

    const heading = (await screen.findByRole('heading', { name: 'Window title bar' })) as HTMLElement;
    const icons = heading.querySelectorAll('svg');
    expect(icons).toHaveLength(1);
    expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('WindowChromeCard toggling', () => {
  it('calls set_native_title_bar with { enabled } and flips the switch', async () => {
    mockBackend(async () => chrome(), async (enabled) => enabled);
    render(<WindowChromeCard />);

    const toggle = await screen.findByRole('switch', { name: SWITCH });
    await userEvent.click(toggle);

    expect(invoke).toHaveBeenCalledWith('set_native_title_bar', { enabled: false });
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'false'));
    expect(screen.queryByText('Applies after restart')).toBeNull();
    expect(reportError).not.toHaveBeenCalled();
  });

  it('rolls back and reports when the command rejects', async () => {
    const failure = new Error('cannot set decorations');
    mockBackend(
      async () => chrome(),
      async () => {
        throw failure;
      },
    );
    render(<WindowChromeCard />);

    const toggle = await screen.findByRole('switch', { name: SWITCH });
    await userEvent.click(toggle);

    await waitFor(() => expect(reportError).toHaveBeenCalledWith(failure));
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(screen.queryByText('Applies after restart')).toBeNull();
  });

  it('shows no restart note when the command returns a differing value', async () => {
    mockBackend(async () => chrome(), async () => true);
    render(<WindowChromeCard />);

    const toggle = await screen.findByRole('switch', { name: SWITCH });
    await userEvent.click(toggle);

    expect(invoke).toHaveBeenCalledWith('set_native_title_bar', { enabled: false });
    await waitFor(() => expect(toggle).toBeEnabled());
    expect(toggle).toHaveAttribute('aria-checked', 'false');
    expect(screen.queryByText('Applies after restart')).toBeNull();
  });
});
