import { invoke } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";

export interface WindowChrome {
  /** The Rust probe decided this OS draws its own title bar. Never decided from the webview. */
  supported: boolean;
  nativeTitleBar: boolean;
  decorated: boolean;
}

export const UNSUPPORTED_WINDOW_CHROME: WindowChrome = {
  supported: false,
  nativeTitleBar: true,
  decorated: true,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function decodeWindowChrome(value: unknown): WindowChrome {
  if (!isRecord(value)) return UNSUPPORTED_WINDOW_CHROME;
  const { supported, nativeTitleBar, decorated } = value;
  if (
    typeof supported !== "boolean" ||
    typeof nativeTitleBar !== "boolean" ||
    typeof decorated !== "boolean"
  ) {
    return UNSUPPORTED_WINDOW_CHROME;
  }
  return { supported, nativeTitleBar, decorated };
}

export async function getWindowChrome(): Promise<WindowChrome> {
  return decodeWindowChrome(await invoke<unknown>("get_window_chrome"));
}

/** Resolves to the `decorated` state the backend reports for this request: `true` off Linux. */
export async function setNativeTitleBar(enabled: boolean): Promise<boolean> {
  const decorated = await invoke<unknown>("set_native_title_bar", { enabled });
  return typeof decorated === "boolean" ? decorated : true;
}

// Module-level store so the settings card and TopBar read one live value.
// `null` means no probe has settled; a rejected probe settles on the unsupported
// default so nothing renders chrome the OS cannot honour. That default is a
// stand-in, not an answer: the window may already be undecorated, so the next
// subscriber probes again.
let current: WindowChrome | null = null;
let probe: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: WindowChrome): void {
  current = next;
  for (const listener of listeners) listener();
}

function ensureProbed(): void {
  if (probe) return;
  probe = getWindowChrome().then(
    (chrome) => {
      // A push from the card may have landed first; it is newer than the probe.
      if (current === null || current === UNSUPPORTED_WINDOW_CHROME) emit(chrome);
    },
    () => {
      probe = null;
      if (current === null) emit(UNSUPPORTED_WINDOW_CHROME);
    },
  );
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  ensureProbed();
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): WindowChrome | null {
  return current;
}

/** Push the state a toggle resolved to so every subscriber re-renders. */
export function publishWindowChrome(update: Pick<WindowChrome, "nativeTitleBar" | "decorated">): void {
  emit({ supported: current?.supported ?? true, ...update });
}

export function useWindowChrome(): WindowChrome | null {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function resetWindowChromeStoreForTests(): void {
  current = null;
  probe = null;
  listeners.clear();
}
