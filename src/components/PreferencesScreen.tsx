import { useState, useEffect } from 'react';
import { Settings, Server, Globe, Cpu, Info, Activity, FolderOpen, Check, RotateCw, Brain, Timer, Minimize2, Plug, HardDrive, Cloud } from 'lucide-react';
import { open as openDialog } from '@tauri-apps/plugin-dialog';
import MachinesView from './MachinesView';
import MemoryAgentSettings from './MemoryAgentSettings';
import { McpGrantsTab } from './settings/McpGrantsTab';
import { HubTab } from './settings/HubTab';
import { WindowChromeCard } from './settings/WindowChromeCard';
import { StoragePanel } from './settings/StoragePanel';
import { BackButton } from './ui/BackButton';
import { TabBar } from './ui/TabBar';
import type { TabDef } from './ui/TabBar';
import { useNavigation } from '../context';
import { getAgentTimeouts, setAgentTimeouts } from '../lib/timeouts';
import { getRunInBackground, setRunInBackground } from '../lib/background';
import { getAppVersion } from '../lib/appVersion';
import { getWorkspaceDir, getWorkspaceDirSetting, setWorkspaceDirSetting } from '../lib/workspace';
import type { AgentTimeouts as AgentTimeoutsType, AppVersion } from '../types';
import { useErrorBus } from '../lib/errorBus';
import { TimeoutField } from './ui/TimeoutField';
import { Button } from './ui/Button';

const DEFAULT_AGENT_TIMEOUTS: AgentTimeoutsType = {
  fast_timeout_s: 300,
  normal_timeout_s: 600,
  wall_cap_s: 1800,
};

type PrefTab = 'machines' | 'providers' | 'defaults' | 'storage' | 'memory' | 'mcp' | 'hub' | 'about';

const PreferencesScreen = () => {
  const { navigate } = useNavigation();
  const onNavigate = (view: 'providers') => navigate({ kind: view });
  const [activeTab, setActiveTab] = useState<PrefTab>('machines');

  // Workspace directory state
  const [effectiveWorkspaceDir, setEffectiveWorkspaceDir] = useState('');
  const [workspaceDirInput, setWorkspaceDirInput] = useState('');
  const [workspaceDirSaving, setWorkspaceDirSaving] = useState(false);
  const [workspaceDirSaved, setWorkspaceDirSaved] = useState(false);

  // Agent timeouts state
  const [timeoutsInput, setTimeoutsInput] = useState<AgentTimeoutsType>(DEFAULT_AGENT_TIMEOUTS);
  const [timeoutsSaving, setTimeoutsSaving] = useState(false);
  const [timeoutsSaved, setTimeoutsSaved] = useState(false);

  // Run-in-background / minimize-to-tray preference state
  const [runInBackground, setRunInBackgroundState] = useState(false);
  const [runInBackgroundSaving, setRunInBackgroundSaving] = useState(false);
  const [runInBackgroundSaved, setRunInBackgroundSaved] = useState(false);
  const { reportError } = useErrorBus();

  // App identity (version + release channel) for the About tab.
  // Pre-populated with a safe "0.0.0 / stable" so the badge still renders
  // if the backend command errors out before reaching the UI.
  const [appVersion, setAppVersion] = useState<AppVersion>({ version: '0.0.0', channel: 'stable' });

  useEffect(() => {
    if (activeTab !== 'defaults') return;
    (async () => {
      const [effective, override, timeouts, background] = await Promise.all([
        getWorkspaceDir(),
        getWorkspaceDirSetting(),
        getAgentTimeouts().catch(() => DEFAULT_AGENT_TIMEOUTS),
        getRunInBackground().catch(() => false),
      ]);
      setEffectiveWorkspaceDir(effective);
      setWorkspaceDirInput(override ?? '');
      setTimeoutsInput(timeouts);
      setRunInBackgroundState(background);
    })();
  }, [activeTab]);

  // Fetch the binary's identity when the About tab is opened. Errors
  // are swallowed so a failing backend cannot blank the About screen —
  // the state defaults to `0.0.0 / stable` from `useState` above.
  useEffect(() => {
    if (activeTab !== 'about') return;
    getAppVersion()
      .then((info) => setAppVersion(info))
      .catch(() => {
        // intentional: leave the safe placeholder values in place.
      });
  }, [activeTab]);

  const handleBrowseWorkspaceDir = async () => {
    const selected = await openDialog({ directory: true, multiple: false, title: 'Choose workspace directory' });
    if (selected && typeof selected === 'string') {
      setWorkspaceDirInput(selected);
    }
  };

  const handleSaveWorkspaceDir = async () => {
    setWorkspaceDirSaving(true);
    try {
      await setWorkspaceDirSetting(workspaceDirInput || null);
      const effective = await getWorkspaceDir();
      setEffectiveWorkspaceDir(effective);
      setWorkspaceDirSaved(true);
      setTimeout(() => setWorkspaceDirSaved(false), 2500);
    } finally {
      setWorkspaceDirSaving(false);
    }
  };

  const handleSaveTimeouts = async () => {
    setTimeoutsSaving(true);
    try {
      await setAgentTimeouts(timeoutsInput);
      const refreshed = await getAgentTimeouts();
      setTimeoutsInput(refreshed);
      setTimeoutsSaved(true);
      setTimeout(() => setTimeoutsSaved(false), 2500);
    } catch (e) {
      reportError(e);
    } finally {
      setTimeoutsSaving(false);
    }
  };

  const handleResetTimeouts = () => {
    setTimeoutsInput(DEFAULT_AGENT_TIMEOUTS);
  };

  const handleToggleRunInBackground = async () => {
    const next = !runInBackground;
    setRunInBackgroundState(next);
    setRunInBackgroundSaving(true);
    try {
      await setRunInBackground(next);
      setRunInBackgroundSaved(true);
      setTimeout(() => setRunInBackgroundSaved(false), 2500);
    } catch (e) {
      // Roll back the optimistic toggle so the UI reflects the persisted value.
      setRunInBackgroundState(!next);
      reportError(e);
    } finally {
      setRunInBackgroundSaving(false);
    }
  };

  const tabs: TabDef<PrefTab>[] = [
    { value: 'machines', label: 'Machines', icon: <Server className="w-4 h-4" /> },
    { value: 'providers', label: 'Providers', icon: <Globe className="w-4 h-4" /> },
    { value: 'defaults', label: 'Defaults', icon: <Cpu className="w-4 h-4" /> },
    { value: 'storage', label: 'Storage', icon: <HardDrive className="w-4 h-4" /> },
    { value: 'memory', label: 'Memory', icon: <Brain className="w-4 h-4" /> },
    { value: 'mcp', label: 'MCP', icon: <Plug className="w-4 h-4" /> },
    { value: 'hub', label: 'Hub', icon: <Cloud className="w-4 h-4" /> },
    { value: 'about', label: 'About', icon: <Info className="w-4 h-4" /> },
  ];

  return (
    <div className="flex-1 overflow-y-auto relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-violet-600/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-5xl mx-auto relative z-10 p-8 pt-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 border-b border-white/5 pb-4">
          <div className="flex items-center gap-3">
            <BackButton />
            <Settings className="w-6 h-6 text-slate-400" />
            <div>
              <h1 className="text-2xl font-heading font-bold text-white">Preferences</h1>
              <p className="text-sm text-slate-400">Global settings for Demeteo orchestrator</p>
            </div>
          </div>
        </div>

        {/* Tab bar */}
        <TabBar
          tabs={tabs}
          activeTab={activeTab}
          onChange={setActiveTab}
          ariaLabel="Preferences sections"
          className="mb-6"
        />

        {/* Tab content */}
        {activeTab === 'machines' && (
          <MachinesView onChange={() => {}} />
        )}
        {activeTab === 'providers' && (
          <div className="panel p-6 text-center">
            <Globe className="w-8 h-8 text-slate-500 mx-auto mb-3" />
            <h3 className="text-sm font-heading font-semibold text-white mb-1">Provider Management</h3>
            <p className="text-xs text-slate-400 mb-4">Manage Git hosting provider connections.</p>
            <Button variant="primary" onClick={() => onNavigate('providers')}>
              Open Providers Page
            </Button>
          </div>
        )}
        {activeTab === 'defaults' && (
          <div className="space-y-4">
            {/* Workspace Storage */}
            <div className="panel p-6">
              <h3 className="text-sm font-heading font-semibold text-white mb-1 flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-slate-400" />
                Workspace Storage
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Where Demeteo clones project repositories. Defaults to the app data directory.
                Changes take effect after restarting the app; existing projects will need re-bootstrapping
                if you move the directory.
              </p>

              <div className="space-y-3">
                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-1.5">
                    Active directory
                  </label>
                  <p className="font-mono text-xs text-slate-300 bg-black/40 border border-white/5 rounded-lg px-3 py-2 break-all">
                    {effectiveWorkspaceDir || '…'}
                  </p>
                </div>

                <div>
                  <label className="block text-[10px] font-mono text-slate-500 mb-1.5">
                    Custom path override <span className="normal-case text-slate-600">(leave blank to use default)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={workspaceDirInput}
                      onChange={e => setWorkspaceDirInput(e.target.value)}
                      placeholder={effectiveWorkspaceDir}
                      className="flex-1 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-accent-ring placeholder-slate-600"
                    />
                    <Button onClick={handleBrowseWorkspaceDir} className="shrink-0">
                      <FolderOpen className="w-3.5 h-3.5" />
                      Browse
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleSaveWorkspaceDir}
                      disabled={workspaceDirSaving}
                      className="shrink-0"
                    >
                      {workspaceDirSaving ? (
                        <RotateCw className="w-3 h-3 animate-spin" />
                      ) : workspaceDirSaved ? (
                        <Check className="w-3 h-3" />
                      ) : null}
                      {workspaceDirSaved ? 'Saved' : 'Save'}
                    </Button>
                  </div>
                  {workspaceDirSaved && (
                    <p className="mt-1.5 text-[10px] text-amber-400 font-mono">
                      Restart the app to apply the new workspace directory.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Default Agent & Model */}
            <div className="panel p-6">
              <h3 className="text-sm font-heading font-semibold text-white mb-3 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-slate-400" />
                Default Agent & Model
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Default agent and model settings are configured per-project in the Workspace Settings screen.
                Global defaults will be available in a future release.
              </p>
              <div className="bg-black/40 border border-white/5 rounded-lg p-3 text-xs text-slate-400">
                <p>To configure defaults for a specific project:</p>
                <ol className="list-decimal ml-4 mt-2 space-y-1 text-slate-500">
                  <li>Open the project from the sidebar</li>
                  <li>Click the <strong className="text-slate-300">Settings</strong> icon</li>
                  <li>Go to <strong className="text-slate-300">Agent Strategy &amp; Policies</strong></li>
                  <li>Set the default agent kind and model</li>
                </ol>
              </div>
            </div>

            {/* Agent Timeouts */}
            <div className="panel p-6">
              <h3 className="text-sm font-heading font-semibold text-white mb-1 flex items-center gap-2">
                <Timer className="w-4 h-4 text-slate-400" />
                Agent Timeouts
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Global defaults applied to every agent turn (planner, worker, resolver,
                verifier, and agent step). All values are in seconds. The
                <span className="text-slate-300"> Fast</span> threshold is the
                "Agent blocked" timer that fires when stdout and stderr are both
                silent — raise it if long-running tasks are being killed too
                eagerly.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <TimeoutField
                  label="Fast (blocked)"
                  hint="Stdout AND stderr silent"
                  value={timeoutsInput.fast_timeout_s}
                  onChange={(v: number) => setTimeoutsInput({ ...timeoutsInput, fast_timeout_s: v })}
                />
                <TimeoutField
                  label="Normal (no event)"
                  hint="No event ever received"
                  value={timeoutsInput.normal_timeout_s}
                  onChange={(v: number) => setTimeoutsInput({ ...timeoutsInput, normal_timeout_s: v })}
                />
                <TimeoutField
                  label="Wall cap"
                  hint="Absolute upper bound"
                  value={timeoutsInput.wall_cap_s}
                  onChange={(v: number) => setTimeoutsInput({ ...timeoutsInput, wall_cap_s: v })}
                />
              </div>

              <div className="flex items-center justify-between mt-4">
                <Button onClick={handleResetTimeouts}>
                  Reset to defaults
                </Button>
                <Button variant="primary" onClick={handleSaveTimeouts} disabled={timeoutsSaving}>
                  {timeoutsSaving ? (
                    <RotateCw className="w-3 h-3 animate-spin" />
                  ) : timeoutsSaved ? (
                    <Check className="w-3 h-3" />
                  ) : null}
                  {timeoutsSaved ? 'Saved' : 'Save'}
                </Button>
              </div>
              {timeoutsSaved && (
                <p className="mt-2 text-[10px] text-amber-400 font-mono">
                  New timeouts apply to the next agent turn.
                </p>
              )}
            </div>

            {/* Run in background */}
            <div className="panel p-6">
              <h3 className="text-sm font-heading font-semibold text-white mb-1 flex items-center gap-2">
                <Minimize2 className="w-4 h-4 text-slate-400" />
                Run in background
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                Keep Demeteo running when you close its window, minimizing to the system tray
                instead of quitting. Active terminal sessions stay alive and domain events
                surface as native OS notifications while the window is hidden. Use the tray
                icon to restore or quit the app.
              </p>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-300">
                    Minimize to tray on window close
                  </span>
                  {runInBackgroundSaving ? (
                    <RotateCw className="w-3 h-3 animate-spin text-slate-400" />
                  ) : runInBackgroundSaved ? (
                    <Check className="w-3 h-3 text-emerald-400" />
                  ) : null}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={runInBackground}
                  aria-label="Run in background"
                  onClick={handleToggleRunInBackground}
                  disabled={runInBackgroundSaving}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50 ${
                    runInBackground ? 'bg-accent' : 'bg-white/10'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      runInBackground ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            <WindowChromeCard />
          </div>
        )}
        {activeTab === 'storage' && <StoragePanel />}
        {activeTab === 'memory' && <MemoryAgentSettings />}
        {activeTab === 'mcp' && <McpGrantsTab />}
        {activeTab === 'hub' && <HubTab />}
        {activeTab === 'about' && (
          <div className="panel p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500/20 to-cyan-500/20 border border-white/10 flex items-center justify-center">
                <Activity className="w-5 h-5 text-cyan-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-heading font-bold text-white">Demeteo</h3>
                  <span
                    data-testid="channel-badge"
                    className={`text-[10px] flex items-center gap-1 px-2.5 py-0.5 rounded-full border font-bold ${
                      appVersion.channel === 'nightly'
                        ? 'bg-white/5 text-slate-300 border-white/10'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}
                    title={
                      appVersion.channel === 'stable'
                        ? 'Stable release build'
                        : 'Nightly / development build'
                    }
                  >
                    {appVersion.channel}
                  </span>
                </div>
                <p className="text-xs text-slate-400">Multi-Agent Orchestrator v{appVersion.version}</p>
              </div>
            </div>
            <div className="border-t border-white/5 pt-4 text-xs text-slate-400 space-y-2">
              <p>A modern, premium desktop control center for orchestrating local and remote AI agents.</p>
              <p>Built with Tauri v2, React, Rust, and TypeScript.</p>
              <p className="text-slate-500 pt-2">
                Demeteo plays with the Spanish language (monitoreo) and classical Greek mythology
                — Demeter (goddess of agriculture) and Prometheus (Titan of foresight).
              </p>
            </div>
            <div className="border-t border-white/5 pt-4 text-[10px] text-slate-600 font-mono">
              <p>Data directory: ~/.demeteo/</p>
              <p>Logs: ~/.demeteo/logs/</p>
              <p>Artifacts: ~/.demeteo/artifacts/</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PreferencesScreen;
