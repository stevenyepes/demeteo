import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TerminalSquare, ChevronDown, Sparkles } from 'lucide-react';

import { useTerminalPanel } from '../hooks/useTerminalPanel';
import { useNavigation } from '../context';
import { AGENTS, type AgentMeta } from '../lib/agents';
import { recordRecent } from '../lib/terminalRecents';
import { formatError } from '../lib/errors';
import {
  TerminalWorktreeLocationPicker,
  type TerminalWorktreeLocation,
} from './TerminalWorktreeLocationPicker';

export interface StartSessionButtonProps {
  projectId: string;
  /** Persistent repository identity used by the terminal location chooser. */
  repositoryId: string;
  repoPath: string;
  machineId: string;
  machineLabel: string;
  className?: string;
}

/**
 * Primary "start a session" split button for Project Home.
 *
 * The primary button opens a plain shell scoped to `repoPath` on
 * `machineId`; the caret lists the coding agents from `../lib/agents` so
 * one can be launched straight into a fresh session instead. Mirrors the
 * split-button pattern in `NewTerminalMenu`, but the caller (not this
 * component) resolves which machine/repo to target — this is just the
 * launcher for an already-known target.
 *
 * Every open uses `forceNew: true`: this is an explicit, repeatable user
 * action, so repeated clicks stack new sessions rather than refocusing an
 * existing tab (unlike the passive `TerminalTabOpener` route effect in
 * `ProjectHome.tsx`).
 */
export function StartSessionButton({
  projectId,
  repositoryId,
  repoPath,
  machineId,
  machineLabel,
  className = '',
}: StartSessionButtonProps): React.ReactElement {
  const { open } = useTerminalPanel();
  const { navigate } = useNavigation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [launching, setLaunching] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const [location, setLocation] = useState<TerminalWorktreeLocation | null>(null);
  const [error, setError] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  // Latch for the in-flight guard. `launching` drives the disabled styling,
  // but reading it in `launch()` only reflects the last committed render, so
  // two clicks dispatched before React commits would both get through and —
  // with `forceNew: true` bypassing the panel's pending-open coalescing —
  // spawn two PTYs for one perceived click. The ref is set synchronously.
  const launchingRef = useRef(false);

  // Close the agent dropdown on an outside click or Escape, mirroring
  // NewTerminalMenu's popover behavior. The outside press is `pointerdown` for
  // the reason given in `src/components/AccountMenu.tsx`.
  useEffect(() => {
    if (!menuOpen) return;
    const onDocClick = (e: globalThis.PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  const launch = useCallback(
    async (agent?: AgentMeta) => {
      // Single in-flight guard so a double-click (or a click while an
      // earlier launch is still resolving) can't stack duplicate sessions
      // from what the user experiences as one click.
      if (launchingRef.current) return;
      // No repo path resolved yet (workspace still loading, or the project has
      // no repositories) — same guard `TerminalTabOpener` uses, so a click in
      // that window can't open a session at the process's default directory
      // instead of the repo.
      if (!repoPath || !location || locationBusy) return;
      launchingRef.current = true;
      setLaunching(true);
      setMenuOpen(false);
      setError(null);
      try {
        await open({
          machineId,
          machineLabel,
          projectId,
          repoPath,
          workDir: location.workDir ?? undefined,
          workBranch: location.workBranch,
          forceNew: true,
          agentKind: agent?.kind ?? null,
          launchCommand: agent?.binary,
        });
        recordRecent({ machineId, machineLabel, agentKind: agent?.kind ?? null });
        navigate({ kind: 'terminals' });
      } catch (err) {
        setError(formatError(err));
      } finally {
        launchingRef.current = false;
        setLaunching(false);
      }
    },
    [open, machineId, machineLabel, projectId, repoPath, location, locationBusy, navigate],
  );

  // A stale failure must not follow the user to another project or repo: the
  // message names a target that is no longer the one this button would open.
  // The selection is deliberately left alone — the picker re-emits its
  // main-branch default when retargeted, and a child effect commits before
  // this one, so clearing it here would strand the button disabled.
  useEffect(() => {
    setError(null);
  }, [projectId, repositoryId, repoPath, machineId]);

  // Disabled while a launch is in flight, and until the workspace has
  // resolved a repo path to scope the session to.
  const disabled = launching || locationBusy || !repoPath || !location;

  return (
    <div
      ref={containerRef}
      className={`relative flex items-end gap-3 ${className}`}
      data-testid="start-session-button"
    >
      {/* Where, then what. The location is a labelled field and the launch is
          the only filled control, so the pair reads as one decision followed by
          one action rather than as two competing buttons. */}
      <div className="min-w-0">
        <span className="block pb-1 pl-0.5 text-[9px] font-mono text-slate-500">
          Session location
        </span>
        <TerminalWorktreeLocationPicker
          projectId={projectId}
          repositoryId={repositoryId}
          disabled={launching}
          onBusyChange={setLocationBusy}
          onChange={setLocation}
          className="w-60"
        />
      </div>
      <div className="inline-flex shrink-0 rounded-lg shadow-sm">
        <button
          type="button"
          onClick={() => void launch()}
          disabled={disabled}
          className="flex items-center gap-1.5 pl-3.5 pr-3.5 py-2 rounded-l-lg text-xs font-mono whitespace-nowrap border border-white/10 border-r-0 bg-accent enabled:hover:bg-accent-hover text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          title={repoPath ? 'Start a shell session at the selected location' : 'No repository resolved for this workspace yet'}
          data-testid="start-session-primary"
        >
          <TerminalSquare className="w-3.5 h-3.5 shrink-0" />
          <span>Start session</span>
        </button>
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          disabled={disabled}
          className="flex items-center px-2 py-2 rounded-r-lg text-xs font-mono border border-white/10 border-l-white/25 bg-accent enabled:hover:bg-accent-hover text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          title="Choose an agent to launch"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          data-testid="start-session-caret"
        >
          <ChevronDown className="w-3 h-3 opacity-80" />
        </button>
      </div>

      {menuOpen && (
        <div
          role="menu"
          className="raised absolute right-0 top-full mt-1.5 z-30 w-52 overflow-hidden p-1"
          data-testid="start-session-dropdown"
        >
          {Object.values(AGENTS).map((agent) => (
            <button
              key={agent.kind}
              type="button"
              role="menuitem"
              onClick={() => void launch(agent)}
              disabled={disabled}
              className="w-full flex items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[12px] font-mono text-slate-300 hover:bg-white/5 hover:text-white transition disabled:opacity-40"
              title={`Run ${agent.binary} in a new session`}
              data-testid={`start-session-agent-${agent.kind}`}
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{agent.label}</span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <div
          className="absolute left-0 top-full mt-1.5 z-20 max-w-xs rounded-md border border-ruby-500/30 bg-ruby-500/10 px-2 py-1 text-[11px] font-mono text-ruby-300"
          data-testid="start-session-error"
        >
          {error}
        </div>
      )}
    </div>
  );
}
