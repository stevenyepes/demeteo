// Wire contract for the window-chrome wrappers and the store behind
// `useWindowChrome`. The command names and the `{ enabled }` key must match the
// Rust `get_window_chrome` / `set_native_title_bar` commands. The global invoke
// mock resolves unknown commands to `undefined`, so the decoder has to turn that
// into the unsupported default rather than a half-truthy object.

import { invoke } from "@tauri-apps/api/core";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getWindowChrome,
  publishWindowChrome,
  resetWindowChromeStoreForTests,
  setNativeTitleBar,
  useWindowChrome,
} from "./windowChrome";

const UNSUPPORTED = { supported: false, nativeTitleBar: true, decorated: true };

beforeEach(() => {
  vi.mocked(invoke).mockReset();
  resetWindowChromeStoreForTests();
});

describe("getWindowChrome", () => {
  it("reads get_window_chrome and returns the decoded state", async () => {
    vi.mocked(invoke).mockResolvedValue({
      supported: true,
      nativeTitleBar: false,
      decorated: false,
    });

    expect(await getWindowChrome()).toEqual({
      supported: true,
      nativeTitleBar: false,
      decorated: false,
    });
    expect(invoke).toHaveBeenCalledWith("get_window_chrome");
  });

  it.each([
    ["undefined", undefined],
    ["null", null],
    ["a string", "linux"],
    ["an empty object", {}],
    ["a wrongly typed field", { supported: "yes", nativeTitleBar: true, decorated: true }],
    ["a missing field", { supported: true, nativeTitleBar: true }],
  ])("decodes %s to the unsupported default", async (_label, response) => {
    vi.mocked(invoke).mockResolvedValue(response);

    expect(await getWindowChrome()).toEqual(UNSUPPORTED);
  });
});

describe("setNativeTitleBar", () => {
  it("forwards the flag under { enabled } and returns the read-back", async () => {
    vi.mocked(invoke).mockResolvedValue(false);

    expect(await setNativeTitleBar(false)).toBe(false);
    expect(invoke).toHaveBeenCalledWith("set_native_title_bar", { enabled: false });

    vi.mocked(invoke).mockResolvedValue(true);
    expect(await setNativeTitleBar(true)).toBe(true);
    expect(invoke).toHaveBeenCalledWith("set_native_title_bar", { enabled: true });
  });

  it("treats a malformed read-back as decorated", async () => {
    vi.mocked(invoke).mockResolvedValue(undefined);

    expect(await setNativeTitleBar(false)).toBe(true);
  });
});

describe("useWindowChrome", () => {
  it("is null until the probe resolves, then holds the probed state", async () => {
    vi.mocked(invoke).mockResolvedValue({
      supported: true,
      nativeTitleBar: true,
      decorated: true,
    });

    const { result } = renderHook(() => useWindowChrome());
    expect(result.current).toBeNull();

    await waitFor(() =>
      expect(result.current).toEqual({ supported: true, nativeTitleBar: true, decorated: true }),
    );
  });

  it("probes once however many subscribers mount", async () => {
    vi.mocked(invoke).mockResolvedValue({
      supported: true,
      nativeTitleBar: true,
      decorated: true,
    });

    const a = renderHook(() => useWindowChrome());
    const b = renderHook(() => useWindowChrome());
    await waitFor(() => expect(a.result.current).not.toBeNull());

    expect(b.result.current).toEqual(a.result.current);
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("shows every subscriber the same decorated value after one publishes", async () => {
    vi.mocked(invoke).mockResolvedValue({
      supported: true,
      nativeTitleBar: true,
      decorated: true,
    });

    const card = renderHook(() => useWindowChrome());
    const topBar = renderHook(() => useWindowChrome());
    await waitFor(() => expect(topBar.result.current?.decorated).toBe(true));

    act(() => publishWindowChrome({ nativeTitleBar: false, decorated: false }));

    const expected = { supported: true, nativeTitleBar: false, decorated: false };
    expect(card.result.current).toEqual(expected);
    expect(topBar.result.current).toEqual(expected);
  });

  it("settles on unsupported when the probe rejects", async () => {
    vi.mocked(invoke).mockRejectedValue(new Error("no such command"));

    const { result } = renderHook(() => useWindowChrome());
    expect(result.current).toBeNull();

    await waitFor(() => expect(result.current).toEqual(UNSUPPORTED));
  });

  it("probes again for a later subscriber and gives every subscriber the answer", async () => {
    const answered = { supported: true, nativeTitleBar: false, decorated: false };
    vi.mocked(invoke).mockRejectedValueOnce(new Error("store busy")).mockResolvedValue(answered);

    const topBar = renderHook(() => useWindowChrome());
    await waitFor(() => expect(topBar.result.current).toEqual(UNSUPPORTED));
    expect(invoke).toHaveBeenCalledTimes(1);

    const card = renderHook(() => useWindowChrome());
    await waitFor(() => expect(card.result.current).toEqual(answered));

    expect(topBar.result.current).toEqual(answered);
    expect(invoke).toHaveBeenCalledTimes(2);
  });

  it("keeps a published value over a probe that answers late", async () => {
    let answer: (value: unknown) => void = () => {};
    vi.mocked(invoke).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );

    const { result } = renderHook(() => useWindowChrome());
    act(() => publishWindowChrome({ nativeTitleBar: false, decorated: false }));
    await act(async () => answer({ supported: true, nativeTitleBar: true, decorated: true }));

    expect(result.current).toEqual({ supported: true, nativeTitleBar: false, decorated: false });
  });
});
