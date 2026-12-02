# Demeteo: Locked Decisions Reference

> **Standalone reference for the locked design decisions** that emerged
> from the multi-agent orchestrator design. This is the same
> table that guides the project. If any conflicts ever arise, this
> doc should be considered a source of truth; flag the conflict and re-align.

## 1. The Locked Decisions

| #  | Decision                           | Locked answer                                                                  | Source           |
|----|------------------------------------|--------------------------------------------------------------------------------|------------------|
| 1  | Top-level entity shape             | Project → Feature (Mission → Subtask DAG)                                      | Interview Q1     |
| 2  | Demeteo's role                     | Orchestrator, not chat client — drop the supervisor plane                      | Interview        |
| 3  | Brain role                         | Advisor; declarative, embedded in workflow steps                               | Interview Q3     |
| 4  | LLM provider scope                 | Delegate to a coding agent acting as planner for *runs*. **Exception:** the opt-in **Memory Agent** (`adapters/memory_llm.rs`, `adapters/memory_worker.rs`) calls a user-configured OpenAI-compatible endpoint directly, in the background, only to distill run signals into project memories. It never drives a feature run; it is disabled by default and its API key lives in the OS keyring. | Interview Q4/Q5  |
| 5  | Planner selection                  | Per-project planner via `ProjectSettings::default_agent_kind` + `default_model`; overrideable per-workflow (`ProjectWorkflowOverride` with `step_id = None`) and per-step (`step_id = Some(...)`); loses to a run-time override on the feature row — set in `StartFeatureModal` at launch, and per-step still changeable mid-run ([decision 54](#54--mid-run-assignment-detail)). | Interview Q6     |
| 6  | Project structure                  | One host per project (local or remote SSH); repos cloned via PAT               | Interview Q7/C   |
| 7  | Workflows as templates             | First-class, versioned, importable; starter pack shipped in binary              | Interview Q8     |
| 8  | Step execution model               | Typed node types behind the `NodeTypeRegistry`: `agent` / `gate` / `sequence` (superseding `parallel`) / `sync` / `finalize` / `command`. **`command` un-deferred 2026-07-26** (task P3.5): a deterministic shell command through the `ExecutionPort`, run in a disposable worktree at zero token cost, non-zero exit classified `verdict`. It does **not** merge back — a step that changes tracked files is an agent step. | Interview Q8; PRD_DAG_WORKFLOWS §5.2 |
| 9  | Context propagation                | Artifact pointer (C) + planner-summary fallback for chat-shaped (B)             | Interview Q10    |
| 10 | Workflow versioning                | Local + versioned + importable, JSON format, starter pack in binary             | Interview Q11    |
| 11 | Project bootstrap depth            | Clone + detect (B) + propose worktree strategy (C); no repo writes (D deferred)| Interview Q12    |
| 12 | Gate UX                            | Planner summary card + artifact/diff list + Approve/Redirect/Cancel            | Interview Q13    |
| 13 | Implement-step failure semantics   | **Keep the prefix.** A failing task stops the `sequence` list (later tasks may depend on it, so they do not run), but the tasks that already completed are merged to the feature branch before the step reports failure, and the retry resumes from the failed task instead of re-running the whole list. ⚠️ **Supersedes the `parallel`-era "continue-and-report (D)" answer** — see [§2](#2-superseded-decisions). | 2026-07-12 (was Interview Q14) |
| 14 | Workflow re-entry / resume         | Per-step checkpoints; synthetic gate on mid-step interrupt                     | Interview Q15    |
| 15 | Workflow telemetry                 | Per-step cost + duration; **no pre-launch cost estimate**                      | Interview Q16    |
| 16 | Repo merge model                   | `feature/<slug>` branch from canonical; subtasks merge into it; optional MR    | Interview Q17    |
| 17 | PAT scope                          | Per-provider global, keyed by `(kind, host)` for multi-instance support        | Interview Q17a   |
| 18 | Multi-feature concurrency          | **Concurrent — N features per project.** Features on one project run at the same time, each on its own `feature/<slug>` branch and its own feature-scoped worktree. ⚠️ **Supersedes the original "strict serial (A)" answer** — see [§2](#2-superseded-decisions). | 2026-07-12 (was Interview Q18) |
| 19 | Workflow authoring UX              | **Visual DAG builder** (`WorkflowCanvas` design mode) replaces the form-first editor; read-only Monaco source tab per [decision 42](#1-the-locked-decisions); "save run as template" still v1.2. ⚠️ **Supersedes the form-first (v1.0) / YAML-view (v1.1) answer** — see [§2](#2-superseded-decisions). | 2026-07-23 (was Interview Q19) |
| 20 | Conflict resolution UX             | **Inline, at the point of conflict — no cascade layer.** A step's task-branch merge that conflicts costs one agent turn in the step's own worktree and session (`steps/conflict_pass`); an upstream-sync conflict is surfaced to the user, who triggers `feature_resolve_sync_conflicts` ("Resolve with agent") from the UI. No dedicated Monaco 3-way component. ⚠️ **Supersedes the original "smart cascade" answer** — the `ConflictResolver` port, its stub adapter, and the `subtask_merges` audit table were deleted as never-called; see [§2](#2-superseded-decisions). | 2026-07-12 (was Interview Q20) |
| 21 | Project overview                   | Running features (plural) + queue + lazy-loaded repo map. Revised with [decision 18](#2-superseded-decisions): there is no single "current feature" slot, because a project may have several features in flight. | 2026-07-12 (was Interview Q21) |
| 22 | "Start a feature" entry point      | Slim modal with description + inferred chips; "Customize…" expands              | Interview Q22    |
| 23 | Workflow pre-flight                | Static: step list + risks + repo fit (no cost)                                 | Interview Q23    |
| 24 | Cross-project navigation           | Left rail, main pane = current project; command palette for power users        | Interview Q24    |
| 25 | "Describe a feature" inference     | Repo chips + conflict detection, local keyword matching (no LLM in modal)      | Interview Q25    |
| 26 | Completed feature lifecycle        | Archive by default; per-project `keep`/`archive`/`auto_delete` setting         | Interview Q26    |
| 27 | First-run UX                       | State-driven empty card; "Try a sample project" with real LLM-backed run       | Interview Q27    |
| 28 | Step output conventions            | Type-driven artifacts; `full`/`summary_only`/`none` per workflow               | Interview Q28    |
| 29 | Settings surface                   | Global Preferences + per-project settings + command palette                     | Interview Q29    |
| 30 | Update / migration                 | `refinery`-based; additive migrations apply silently; breaking changes prompt wipe-and-reinit; pre-migration backup with 7-day retention; migration log next to `demeteo.db`. The schema is at V19+; v1 is no longer greenfield. | User pivot       |
| 31 | Telemetry                          | None in v1                                                                     | User pivot       |
| 32 | Keyboard shortcuts                 | Standard desktop set; command palette for discoverability                      | Interview Q32    |
| 33 | Docs                               | Bundled markdown in binary; no separate strategy                                | Interview Q33   |
| 34 | Agent protocol                     | `UnifiedCliRuntime` (one-shot CLI + JSON-lines); ACP removed — no JSON-RPC, no tool-call bridge, no capability negotiation. `opencode run --format json` for opencode; `hermes run --format json` for hermes; `claude --print --verbose --output-format stream-json` for claude-code; `codex exec --json` for codex. Install commands: opencode = `curl -fsSL https://opencode.ai/install \| bash`; hermes = `curl -fsSL https://hermes-agent.nousresearch.com/install.sh \| bash`; claude-code = `npm install -g @anthropic-ai/claude-code`; codex = `npm install -g @openai/codex`. | 2026-06-19   |
| 35 | Agent permission enforcement       | Each `StepCapability` compiles to a four-axis `PermissionProfile` (`read_fs`, `write_fs`, `execute`, `network`, each `Allow` or `Deny`) plus a path-shaped `WriteScope` (`None` \| `ArtifactsOnly` \| `All`). The compiled policy only ever uses `allow` / `deny`, never `ask`. The abstract profile is translated to the agent's native dialect at spawn: opencode / hermes → `OPENCODE_PERMISSION` env (`{"edit":…,"read":…,"bash":…,"webfetch":…,"websearch":…,"external_directory":"deny","doom_loop":"allow"}`); claude-code → `--disallowedTools` (`Bash` / `Edit` / `Write` / `MultiEdit` / `NotebookEdit` / `WebSearch` / `WebFetch` as applicable) + `--exclude-dynamic-system-prompt-sections` + `--setting-sources user,project` + `--strict-mcp-config` for prompt-cache determinism. The `artifacts/` vs source path-shape is enforced uniformly by the OS-level chmod fence in `adapters/worktree/git_ops/scope.rs`. Gate-step approval is the only real-time human-in-the-loop surface. | 2026-06-19   |
| 36 | Cross-step session continuity      | One captured `session_id` per feature; threaded through every subsequent agent invocation. opencode: `--session <uuid> --continue` (`adapters/agent/opencode/mod.rs:404-408`). hermes: `--resume <sid>` (`adapters/agent/hermes/mod.rs:155-156`). claude-code: `--resume <sid>` (`adapters/agent/claude_code/mod.rs:388-394`), plus `--exclude-dynamic-system-prompt-sections` / `--setting-sources user,project` / `--strict-mcp-config` for byte-identical prompt-cache prefix. Parallel subtasks each get their own session id so they don't pollute each other's context. On context-window saturation (>80% of budget from `PricingTable::context_window`) the driver's watchdog kills the session and the next step's spawn injects a one-shot recap. | 2026-06-19   |
| 37 | Reasoning effort                   | A **peer of the model**, not a property of it. One canonical ladder — `low` < `medium` < `high` < `xhigh` < `max` (`EffortLevel`, lowercase on every wire) — resolved by the same 5-tier chain as `model` (per-step run override → feature-wide run override → workflow `StepConfig.effort` → project `default_effort` → **`high`**; tier 1 is writable mid-run per [decision 54](#54--mid-run-assignment-detail)). Each adapter **clamps down** to what its agent declares (`AgentCapabilities.effort_levels`) before emitting: claude-code `--effort` + `CLAUDE_CODE_EFFORT_LEVEL`, codex `-c model_reasoning_effort=`, opencode `--variant`, hermes nothing. See the detail block below. | 2026-07-14 |
| 38 | Feature pins its workflow version  | **Yes — `features.workflow_version_id` column** (migration V33). `start_feature` resolves the latest version exactly once and stores the row id; the run path and `RunSpec` read the pinned row (remote already snapshots `workflow_json`). Editing a workflow mid-run can never change a running graph; historical runs render the graph they actually executed. Resolves PRD DAG §11 Q1. | PRD DAG §11 (2026-07-23) |
| 39 | DAG join-semantics default         | **`all_success`** is the default join for every node, including gates fed by multiple verify branches. The critic's `PASS_WITH_NOTES` verdict maps to *success* for join purposes, so a strict join doesn't block on a passing-with-notes critic. `any_success` / `all_done` remain per-node opt-ins in schema v2. Resolves PRD DAG §11 Q2. | PRD DAG §11 (2026-07-23) |
| 40 | `conflict_policy` becomes sync-node config | The decorative `ProjectSettings.conflict_policy` (decision 20's known loose end) becomes a **config field on the `sync` node type** in schema v2, where the upstream-sync merge it governs actually happens. The project-settings dropdown is removed; v1→v2 migration seeds the node field from the project value. Resolves PRD DAG §11 Q3. **Superseded by decision 57 (2026-10-08):** the dropdown was removed with no sync-node field, and V63 drops the column. | PRD DAG §11 (2026-07-23) |
| 41 | Scheduling stays outside the graph | `WorkflowSchedule` (cron) remains a **workflow-level sibling of `nodes`/`edges`**, not a node type — schema v2 does not entrench scheduling in the graph, so it can move to the Kanban card/board layer (Epic C1) later without a schema break. Resolves PRD DAG §11 Q4. | PRD DAG §11 (2026-07-23) |
| 42 | Workflow source view               | The DAG builder ships a **read-only Monaco JSON source tab in Phase 3** (fulfilling decision 19's deferred source-view promise in v2 form). Editable source with two-way canvas binding stays deferred — a later decision record is required to add it. Resolves PRD DAG §11 Q5. | PRD DAG §11 (2026-07-23) |
| 43 | Rework is a decomposition, not a re-run | A verdict failure downstream of a `sequence` step redirects to the step that **produces** its task list, not the step that executes it. That producer, seeing it is in a rework cycle (`domain/rework.rs` — the failing step is a descendant of the consumer), renders its `rework_prompt_template` and emits a **delta**: one ticket per defect the verdict named. The sequence step runs that list whole against the branch the previous cycle already landed, and reports the earlier cycles as `already_landed`. The file-overlap `select_targeted_tasks` heuristic survives only where there is no producer to ask (legacy `parallel` workflows). Corollary: the decomposition step must come **after** the spec step, so a rework redirect cannot rewind the spec and move the acceptance criteria the validator judges against. | 2026-07-28 |
| 44 | Validate judges a delta, not an absolute | A harness failure is retryable **iff** the harness was proven runnable **and** the failure is *new relative to a measured baseline*; everything else is terminal with remediation. The baseline is an engine **measurement** — exit status plus a normalized failure fingerprint per named harness, taken against the run's base commit — never an agent's reading of its own test run. Persisted as one JSON column, `features.harness_baseline_json` (migration V37). See the detail block below and [docs/HARNESS_BASELINE.md](HARNESS_BASELINE.md). | 2026-07-28 |
| 45 | MCP transport and seam | Demeteo **serves MCP itself over Streamable HTTP**, in-process; the operation surface lives in `demeteo-core` (`application/agent_surface`) as a **transport-free seam**, so the deferred CLI epic is a second adapter, not a rewrite. **Rejected:** a stdio shim proxying to a local socket — it needs a Windows named-pipe branch no Linux gate compiles; and a standalone headless binary opening the SQLite database directly — two writers, and the DAG driver is not in that process, so it could only enqueue. Detail: [MCP_INTEGRATION.md §3](MCP_INTEGRATION.md#3-transport-and-the-seam). | 2026-09-18 |
| 46 | MCP protocol revision | `server/discover` still names exactly one revision, `2026-07-28`, but `initialize` **negotiates**: it echoes back whatever `protocolVersion` the client itself declares (falling back to `2026-07-28` when absent/malformed), and a declared `MCP-Protocol-Version` header is no longer checked for exact equality on later requests. Superseded 2026-09-22 — see [§2](#2-superseded-decisions). Detail: [MCP_INTEGRATION.md §4](MCP_INTEGRATION.md#4-protocol-revision). | 2026-09-22 |
| 47 | MCP authorization | **Demeteo is its own OAuth 2.1 authorization server** (PKCE `S256`, RFC 8707 `resource`, public clients, human consent). **Rejected:** static bearer tokens — sessions were removed from the protocol, which leaves the credential as the only place per-client state can live, and a static token carries none. Detail: [MCP_INTEGRATION.md §5](MCP_INTEGRATION.md#5-authorization). | 2026-09-18 |
| 48 | MCP scope vocabulary | Three scopes split **by consequence**: `read` (observe) / `spend` (start a run) / `configure` (change how runs are shaped). Flat set — `spend` does not imply `read`. **Rejected:** splitting by resource — a consent dialog has to tell a user what an action *costs*, not what it *touches*. Detail: [MCP_INTEGRATION.md §6](MCP_INTEGRATION.md#6-scopes). | 2026-09-18 |
| 49 | MCP settings write | The external write is a **typed `RunShapePatch`** — nine run-shape fields, none of them a spend or safety boundary. **Rejected:** whole-`ProjectSettings` writes — `configure` would then transitively grant unbounded `spend` through `default_max_budget_usd` and could disable `sync_review_before_push`. A field added to `ProjectSettings` later is unreachable from MCP until deliberately added to the type. Detail: [MCP_INTEGRATION.md §7.1](MCP_INTEGRATION.md#71-the-settings-write). | 2026-09-18 |
| 50 | MCP surface exclusions | **Gate approval and worktree merges are excluded permanently — not deferred**; a Gate is the one real-time human-in-the-loop surface ([decision 35](#1-the-locked-decisions)). Ticket creation stays with decomposition. Discovery interviews are out of scope **for this phase only**. `list_pending_gates` and `get_discovery_board` are reads and stay. **Rejected:** exposing any of these. Detail: [MCP_INTEGRATION.md §8](MCP_INTEGRATION.md#8-what-is-excluded-and-whether-permanently). | 2026-09-18 |
| 51 | `ticket_force_start` is not exposed over MCP | **Rejected:** exposing it — its required `reason` is fed to the started agent as its prerequisite context, so an agent-authored reason would corrupt the run, not merely the audit record. Detail: [MCP_INTEGRATION.md §8](MCP_INTEGRATION.md#ticket_force_start). | 2026-09-18 |
| 52 | MCP listener default | **Off until enabled in Settings** (`mcp_server_enabled`, default `false`). **Rejected:** always listening — OAuth discovery documents are unauthenticated by necessity, and most installs will never use this. Detail: [MCP_INTEGRATION.md §9](MCP_INTEGRATION.md#9-the-listener-and-what-is-open). | 2026-09-18 |
| 54 | Per-step assignment is editable mid-run | A step's agent / model / effort may be re-pointed while the run is alive, not only at launch or through Retry. The write is **tier 1 and only tier 1** — one `StepOverride` on `features.step_overrides_json` — never the feature-wide tier-2 columns ([decision 37](#37--effort-level-detail)'s chain); Retry and Replay stopped writing tier 2 from their per-node controls in the same change. It performs no rewind, and it **survives** one: see the detail block below. Local surface `step_set_assignment`, detached-run surface the `set_step_assignment` RPC ([EXECUTION_PARITY.md](EXECUTION_PARITY.md#the-control-rpcs-are-part-of-the-contract)). | 2026-09-22 |
| 53 | MCP handshake authentication | **`initialize` and `tools/list` need a live grant of any scope**; only `server/discover` and the `.well-known` metadata stay open, and the handshake `401` names no scope. **Rejected:** an open handshake — clients whose SDK starts OAuth only on a connect-time `401` (OpenCode, Hermes) never signed in. Detail: [MCP_INTEGRATION.md §5](MCP_INTEGRATION.md#5-authorization). | 2026-09-24 |
| 55 | Runner ↔ app version gate | **Exact equality is required.** A detached submit is refused unless the machine's `demeteo-runner` build version equals the app's; any other pair is a mismatch with a direction (runner behind → upgrade the runner, runner ahead → upgrade Demeteo), and an unreadable or absent runner refuses too, without claiming a direction. **Ordering** is `(major, minor, patch, build)`: stable `X.Y.Z` is build 0, nightly `X.Y.Z-N` is build N, so a nightly sorts *after* its stable base; the channel comes from the `-N` suffix alone. **Rejected:** SemVer precedence (it ranks `X.Y.Z-N` before `X.Y.Z`, inverting every nightly-vs-stable verdict) and N-1 tolerance (the RPC surface has no negotiation to tolerate with). **Runner version source:** the live process's `health.build_version` first, `demeteo-runner --version` on the installed binary as the fallback for runners that predate the field; the legacy `health.version` is never read, because on a nightly it is the base crate version. Only the detached submit is gated — Ask and Discovery inform, and in-flight RPCs (status, gates, retry) are not gated. Policy: `crates/demeteo-core/src/domain/runner_version.rs`; reading: `crates/demeteo-core/src/application/remote_runs/compatibility.rs`. | 2026-09-30 |
| 56 | MCP `start_feature` attachments | **Both forms ship**: an item names its bytes by `path` (resolved on the Demeteo host) or inline `content_base64`, exactly one of the two. **The inline ceiling is the request ceiling** — `MAX_BODY_BYTES` (2 MiB) is read before authentication and is not raised, so about 1.5 MiB of file bytes fits inline and larger files go by `path`. **Host-path guard:** `path` is a host-file read reachable from a `spend` grant, narrowed by an absolute-path, regular-file, strict nine-type (no extension fallback, a symlink must resolve to the same type) and content-signature check, not closed. **Aggregate cap:** a launch's distinct validated bytes are capped at `MAX_AGENT_ATTACHMENT_BATCH_BYTES` (charged for the bytes actually read, not the length the file system reports), because the batch is held in memory until launch. **Rejected:** an allow-listed-roots setting for now ([OPEN_QUESTIONS.md §24](OPEN_QUESTIONS.md#24-what-is-left-open-by-attachments-on-the-mcp-start_feature)); raising the request ceiling. Detail: [MCP_INTEGRATION.md §7.2](MCP_INTEGRATION.md#72-attachments-on-start_feature). | 2026-10-06 |
| 57 | Gate autonomy | **One project setting, three levels** (a fourth, `clean`, was added by [decision 60](#1-the-locked-decisions)) (`ProjectSettings.gate_autonomy`): `attended` (every gate asks), `review` (gates not marked `dangerous` approve themselves; the ship gate, which publishes the PR, asks), `full` (every gate approves itself). **Decided in the engine** — the gate step checks it before it parks, after reconciling any recorded human answer — so local, SSH and the runner behave identically; the runner only raises its copy to `review`, because a detached run has nobody attached. The runner's own poll-loop auto-approval is removed. **A policy approval is recorded as such** (`gate_decisions.auto_approved`) and the gate decision log lists it apart from human decisions and never as evidence. **Read live** at each gate, like every other project default. **Rejected:** two independent toggles (offers "auto-ship, review by hand"); a policy that redirects or rejects; a per-run override for now. Supersedes decision 40's sync-node plan for `conflict_policy`: the setting is removed outright. | 2026-10-08 |
| 58 | Nothing-ran verdict is a verifier field | **`VerifierConfig.when_nothing_ran`**: `environment` (default, terminal with remediation per decision 43) or `pass`. **Read where the verdict is read**, in both verdict paths, and only when the harness outcome is `NotConfigured` — an `environment` after gates ran still names a command the project lacks. A step that judges nothing the project must configure (the review starter's gate step) sets `pass` and the three engine texts that advise `environment` for the nothing-ran case stay as they are. **Rejected:** overriding those texts in the step's prose (what shipped before; the correction re-ask arrives a turn after the prose and reopened the question every time) and withdrawing the advice from the `NotConfigured` block (fixes two sources of three). Closes [OPEN_QUESTIONS.md §21a](OPEN_QUESTIONS.md#21a-should-the-engine-offer-environment-to-a-step-that-has-nothing-to-configure). | 2026-10-09 |
| 59 | MCP acts on a started run | **Three `spend` tools:** `retry_step` (failed, interrupted or never-started steps only), `set_step_assignment` (the per-step pin of [decision 54](#54--mid-run-assignment-detail), identifiers fenced as `RunShapePatch`'s are), and `rework_from_critic`, which redirects the Standard pipeline's final gate. **The client supplies no feedback text**: Demeteo composes it from a fixed preamble and the stored critic review, so [decision 51](#1-the-locked-decisions)'s objection does not arise. **Refused** for any other workflow or gate, for a Standard pipeline edited out of shape, on a `PASS` verdict, and after two reworks of one run — a gate redirect has no loop budget of its own. **Approval stays excluded** ([decision 50](#1-the-locked-decisions)); a redirect sends work back and grants nothing. Local or detached is resolved in `application/step_control.rs`, not by the caller. **Rejected:** client-authored redirect feedback; a caller-set rework limit (a client would raise its own); replay (takes a completed step and kills a live run); `configure` for the pin (it changes one run's cost, not later runs' shape). Detail: [MCP_INTEGRATION.md §7.3](MCP_INTEGRATION.md#73-acting-on-a-started-run). | 2026-10-11 |
| 60 | Shipping on a clean review | **A fourth gate-autonomy level, `clean`**, between `review` and `full` ([decision 57](#1-the-locked-decisions)): as `review`, and a `dangerous` gate approves itself too when the review step before it reports no critical and no major issue. **A review is a step field** — `StepConfig.review_artifact` names the declared artifact — and the engine appends the format to that step's prompt, so a workflow built on the canvas is covered without its author writing the format. **The counts decide**: the review ends with `{"review": {"critical", "major", "minor"}}`; minor issues never hold the gate; a written `## Verdict` that disagrees on whether the review blocks makes it unreadable. **Every unreadable case asks a person** — no counts, no verdict, a review step that has not completed, an artifact missing from the store, a review file the step's turn found at its path and did not write, or any step other than a gate that could run after the review and before the gate. That last is decided on the graph, not on list order: the review must be upstream of the gate, and every other non-gate step that is not downstream of the gate must be upstream of the review. Still approval only: a blocking review parks the gate, it is never turned into a redirect. Unrelated to [decision 50](#1-the-locked-decisions): the approval is the project's own policy, and no MCP client can grant or trigger it. **Rejected:** trusting the verdict alone (the Standard critic prompt never defined `PASS_WITH_NOTES`, so it could sit over major issues); counting bullets under the headings; a separate toggle beside the level; a per-finding list for now. Policy: `crates/demeteo-core/src/domain/gate/review_contract.rs`. | 2026-10-11 |
| 61 | Visual direction | **A quiet instrument** ([AGENTS.md §4](../AGENTS.md#4-visual-design)): solid surfaces at three depths with hairline borders, blur only on overlays, colour spent only on meaning, no glow, gradients or decorative effects, WCAG 2.2 AA. The accent is indigo **"Signal"**, not stock violet-500: fill `#5a60c2` (white label 5.40:1), hover `#6269cc`, text `#838ef4`, focus ring `#6e78db`, selected border `#6972c0`, selected tint `rgba(90,96,194,.16)`. Stock violet failed AA for white text (4.23:1) and its focus and selection borders measured under 2:1. Status hues stay separate and resolve through `runStatus.ts`; no status uses the accent hue. ⚠️ **Supersedes the "dark neon glassmorphism" language** formerly in AGENTS.md §4 and `UX_JOURNEYS.md` §2, retired because it is the look AI generators default to and its mandate made every agent rebuild it. | 2026-10-20 design audit |
| 62 | Web companion is in scope | **A browser control plane, the Demeteo Hub, is in scope** over many Demeteo instances. This **reverses** the position in [OPEN_QUESTIONS.md §17](OPEN_QUESTIONS.md#17-other-captured-items) ("Mobile / web companion — explicitly out of scope"). **Rejected:** keeping it out of scope — the design in [hub-design/](hub-design/README.md) answers a need the desktop cannot (one view over a fleet, a gate decided away from the machine), and the invariants it must not break are recorded below instead. Detail: [HUB.md §1](HUB.md#1-summary). | 2026-10-02 |
| 63 | Hub tenancy | **Single tenant: one Hub serves one person, who also operates it.** A Hub that mints git tokens ([decision 71](#1-the-locked-decisions)) would, deployed for many tenants, be one breach away from write access to every tenant's repositories. **Rejected:** a hosted multi-tenant service (the 2026-10-02 answer, kept in [§2](#63--hub-tenancy)); teams, for the unchanged reason that the passkey endorsement chain of [decision 66](#66--hub-gate-decisions-detail) has no notion of membership. Detail: [71](#71--runner-git-credentials-detail). | 2026-10-29 |
| 64 | Hub instances | **Desktops and `demeteo-runner` hosts both pair with the Hub, and each holds one outbound `wss`; the Hub never dials either.** A paired runner is an instance in its own right: it verifies requests and gate assertions against keys it pinned, enforces its own scopes and ceilings, and reports its own runs, so a run the Hub starts on it needs no desktop online. Its Hub device key and refresh token are stored in its SQLite, encrypted under a key sealed by `systemd-creds`; a host that cannot seal one is refused pairing. It pairs by **device code**, approved on the Hub with a passkey, and its scopes and ceilings are set **on the runner**, by its CLI or by a desktop over SSH. **Rejected:** unpaired runners with a desktop relaying for them (no run could start while the desktop is off, which is what remote runs are for); the Hub dialing runners over SSH (it cannot reach a runner behind NAT, and it would put an SSH client and the power to run code on every runner into the Hub); the Hub storing PATs or long-lived SSH keys. The 2026-10-02 answer is kept in [§2](#64--hub-instances). Detail: [64](#64--hub-instances-detail). | 2026-10-29 |
| 65 | Run source for Hub-started runner runs | **The Hub is another client of runners: it owns its own Projects and Workflows, never synced with a desktop's, and builds a dispatch to a runner from those alone.** A Hub Project holds a repository's identity (`provider_kind`, `host`, `full_name`), run-shape defaults, per-step harness defaults and the settings a runner lays over what it detects (never gate autonomy), and no path outside the repository, URL userinfo or secret; the Hub fills each run-shape field a dispatch omits from them before it signs, since a runner keeps no run-shape defaults, and signs the settings beside them (amended 2026-11-11). The Hub's Workflows are the desktop's bundled starters, embedded in its build, chosen and never edited, each versioned by its content. A dispatch to a desktop still names that desktop's own reported Projects and Workflows. **Rejected:** syncing Hub Projects with a desktop's copy — two writers of one record, and a sync that needs the desktop online; dispatch through a source desktop's snapshot (the 2026-10-02 answer, kept in [§2](#65--run-source-for-runner-runs)) — a runner run would need a desktop paired with `read` that holds the Project; Hub-authored Workflows in v1 — a second editor, and the starters cover what a runner is sent today. Detail: [HUB.md §6.4](HUB.md#64-the-session-api). | 2026-11-09 |
| 66 | Gate decisions from the Hub are allowed | **A Gate may be decided from the Hub, but only by a WebAuthn assertion the desktop verifies itself** against passkey public keys it has pinned; the Hub relays and cannot forge an approval, and **no token can approve**. [Decision 50](#1-the-locked-decisions) is unchanged for MCP. **Rejected:** a Hub session plus a passkey step-up only for merge-to-default and over-budget gates (a compromised Hub or hijacked session could approve ordinary gates); read-only gates on the Hub; accepting each new passkey by hand on every desktop. Detail: [66](#66--hub-gate-decisions-detail). | 2026-10-02 |
| 67 | Hub scopes | **Three scopes — `read`, `spend`, `gates` — toggled and enforced on the instance; no Hub action can turn one on.** Hub-started runs are bounded by **local ceilings** set on the desktop. **Rejected:** a `logs` scope — transcripts and diffs never leave an instance; MCP's `configure` — not offered; toggle-only scopes — they trust Hub-supplied caps. Detail: [67](#67--hub-scopes-and-ceilings-detail). | 2026-10-02 |
| 68 | Hub storage and custody | **Postgres, plus OpenBao (MPL-2.0, the Linux Foundation fork of Vault) with its Transit engine for envelope encryption, shipped as Docker Compose: `hub`, `postgres`, `openbao`, `caddy`.** Hub server secrets live in OpenBao or are encrypted under Transit, never plaintext in Postgres. **Rejected:** HashiCorp Vault — BSL, not open source; Cosmian/Eviden KMS — source-available licensing. Detail: [HUB.md §9](HUB.md#9-storage-custody-and-layout). | 2026-10-02 |
| 69 | Hub code layout | **`crates/demeteo-hub` (axum server), `crates/demeteo-hub-protocol` (serde-only wire types shared by the desktop client and the Hub), and `hub-web/` (a second Vite entry in this repo reusing `src/components/canvas` and the `src/App.css` tokens).** **Rejected:** the Hub linking `demeteo-core` in v1 — it would ship `libssh2`, git plumbing and `rusqlite` in a hosted container for code v1 never calls. Detail: [HUB.md §9](HUB.md#9-storage-custody-and-layout). | 2026-10-02 |
| 70 | Feature labels on the Hub | **A paired desktop's snapshot names its newest Features — id, Project, the Workflow version pinned, and the title the user gave it, scrubbed and cut to 200 characters — and its registered harness kinds, behind `read` like the rest of the snapshot.** The title is the second piece of user-authored content on the Hub after attachments, and unlike them it is kept until the next snapshot replaces it. The launch description, the PR title and body, prompts, transcripts and diffs still never leave an instance. **Rejected:** a per-Feature frame on the event stream — a second cursor-less channel the Hub would have to merge, where the snapshot is already replaced wholesale and already gated on `read`; ids alone — the fleet and runs views were unreadable as `f-1793…` and `s-gate-review`; carrying the description — it is the run's prompt body, not a label. Amended 2026-11-09 by [decision 72](#1-the-locked-decisions): beside the kinds, every instance now reports the models each installed harness lists. Detail: [HUB.md §5](HUB.md#snapshots). | 2026-10-29 |
| 71 | Git credentials for Hub-started runner runs | **The Hub mints one per run, short-lived, and stores none.** GitHub first: a Demeteo GitHub App whose private key is held and used inside OpenBao Transit. For each run the Hub requests an installation token limited to the run's one repository and to `contents: write` and `pull_requests: write`, which GitHub expires after an hour. The runner fetches it from the Hub's `POST /git-token` once it has accepted the start, never inside the signed request, whose stored envelope would keep it (amended 2026-11-03; [decision 64](#1-the-locked-decisions)), and not over the socket, which the Hub closes every 15 minutes (amended 2026-11-04); the runner fetches a fresh one before the one it holds expires, and holds it only in its per-run memory store. The App's bot account pushes and opens the pull request. **GitLab:** a dedicated bot user, a member of only the chosen projects, authorizes an OAuth application with `write_repository` alone; the Hub keeps its rotating refresh token under Transit and mints a two-hour access token per run, and the merge request is opened by git push options. **Rejected:** a runner storing its own git credential (a standing secret on an idle runner, rotated host by host); the Hub storing PATs; per-tenant SSH certificate authorities. **Accepted:** a compromised Hub can mint write tokens for every repository the App is installed on and every project the GitLab bot belongs to, bounded by single tenancy ([decision 63](#1-the-locked-decisions)) and by installing the App on selected repositories only. Detail: [71](#71--runner-git-credentials-detail). | 2026-10-29 |
| 72 | Instance-probed harness catalog | **Every instance, desktop or runner, probes its registered harnesses for their models on its own machine, caches the answer, and reports it as the snapshot's `harness_catalog`, behind `read`.** It probes when its socket is acked, at most once per 15 minutes, and every 6 hours after; a snapshot build reads the cache and never waits on a probe, and a finished probe wakes a rebuild. An entry is a harness kind, each model's value and name (scrubbed, cut to 200 characters, at most 500 per harness), its effort levels, where the list came from and when. A model's description never crosses. The Hub offers the target instance's models in a select, and free text only where that instance reports no list for the harness. Amends [decision 70](#1-the-locked-decisions). **Rejected:** probing a runner from the Hub or from a desktop — either reads the wrong machine and needs that machine's credentials; free text only — the user guesses a slug, and the run fails on it after it has started. **Accepted:** the model slug configured in codex's `config.toml` crosses, and a custom provider's slug usually names that provider; the file and the description that names it do not. Detail: [HUB.md §5](HUB.md#snapshots). | 2026-11-09 |
| 74 | Retrying a step from the Hub | **A signed `retry_step` (payload tag 7) names a Feature and a workflow node, and the instance that owns the run retries the node's latest execution exactly as its own retry would: a desktop's retry button, a runner's control-socket retry, which re-opens the run.** It needs `spend`, as run control that spends money, and no passkey: it approves nothing. It counts against neither ceiling: the ceilings bound the caps Hub starts commit, and a retry commits no new cap, re-running under the Feature's own `max_budget_usd`, which its start was judged on. It carries no assignment; hub-web sends a `set_step_assignment` first and queues the retry only once that is accepted, since requests are answered in no promised order. A desktop refuses a run a runner owns `runner_owned`, as a gate decision; a step the local retry would refuse is `step_not_retryable`, a new reason that only a Hub able to queue `retry_step` can receive. **Rejected:** an assignment inside the retry — a second path to decision 54's refusals, and a retry refused for an assignment reason reads as the step's; counting a retry at the run's cap again — a retry spends under the cap already counted, and charging it again would refuse retries the day's total had room for in fact. **Accepted:** repeated Hub retries of one run are bounded by nothing but the human who sends them ([HUB.md §11 item 4](HUB.md#11-what-is-not-decided)); a retried Hub-started run's tokens still end at the Hub's window from its first acceptance (§6.5). Detail: [HUB.md §6.1](HUB.md#61-the-envelope). | 2026-11-11 |
| 75 | Feedback on a Hub gate decision is signed | **The gate challenge binds the feedback byte for byte, so the Hub offers `redirect` and approval notes.** The feedback is a seventh field, last in the pre-image: absent, it adds no bytes, so approve and cancel without it sign what they signed before and still verify on an older instance; present, it is `u8 1` and the text exactly as typed, and an older instance refuses it. Both ends cap it at 8 KiB of UTF-8. The instance hands the verified text to the same `gate_decide` a local decision reaches, and logs the decision as signed by the credential id, never with the text. Closes [HUB.md §11 item 1](HUB.md#11-what-is-not-decided); amends [decision 66](#66--hub-gate-decisions-detail). **Rejected:** approve and cancel only — a fleet you cannot send back with instructions is supervised from one desktop anyway; a separate hash of the feedback in the challenge — the pre-image is already hashed, so the text itself is bound with nothing to keep in step; a protocol version bump — appending only when present keeps every decision that does not use it compatible. **Accepted:** the Hub serves the page that runs the ceremony, so a hostile Hub can have the passkey sign feedback the user did not type, as it already can a decision ([HUB.md §3](HUB.md#what-a-compromised-hub-can-and-cannot-do)); feedback is held to the decision's bar, not above it. | 2026-11-11 |
| 76 | Lost-answer grace on Hub refresh | **A retired refresh token presented again is a lost-answer replay, not reuse, when all hold: the proof is by the key it is bound to, it was retired at most 120 seconds ago, and the pair issued for it is still the family's live pair and has never been used — its access token admitted on no route, its refresh token never presented.** The Hub then retires that unused pair and answers a new one in the same family. Anything else that presents a retired token is reuse, and ends the family as before. A client whose refresh went unanswered sends it once more with the same token, after its backoff and only inside that grace; a second loss stops it, as every loss did before. Replaces the "no grace window" stance of [HUB.md §4](HUB.md#4-pairing). **Rejected:** no grace — any lost answer, a proxy's `502` on a reboot included, cost an honest instance its pairing; a grace measured only in time — a copy presented inside it would replace a pair the instance was already using. **Accepted:** a thief holding the refresh token *and* the device private key who replays it before the instance first uses its new pair takes the family until the instance's next refresh, which is then reuse and ends it. The instance makes that refresh at once: its replaced token is refused `401`, and a `401` to a token refreshed for that very attempt earns one more refresh before the socket stops `Unauthorized`. Detail: [76](#76--lost-answer-grace-on-hub-refresh-detail). | 2026-11-13 |
| 77 | Removing an instance from the Hub | **The Hub can remove an instance, and an instance can ask to be removed; either revokes its device key, retires its tokens, expires its queued requests and closes its socket `4003`, in one transaction, while its runs stay readable.** From the Hub, `DELETE /v1/instances/{instance_id}` needs the session and a fresh passkey assertion, which the Hub verifies itself over a challenge binding the instance id: the removal is the Hub's own state, so there is no instance to verify it. From the instance, `POST /unpair` is admitted by its DPoP-bound access token and needs no passkey; a desktop's `hub_disconnect` and a runner's `hub disconnect` call it first, best effort within 10 seconds, and delete locally whatever the Hub answers, saying whether it was told. A `4003` stops the client for good, as `4002` does. A revoked key paired again makes a fresh instance. **Rejected:** deleting the instance row — its cascades take the run mirror, and a removed machine's history would turn into dead links; refusing a revoked key at pairing — an instance removed while offline would hold a key it could never use again, with nothing to tell its user why; failing the local disconnect when the Hub is unreachable — the user would be left unable to unpair at all. **Accepted:** a socket held by another Hub replica is not told and ends at its access token's expiry, within 15 minutes. Detail: [HUB.md §4](HUB.md#revocation). | 2026-11-13 |
| 78 | Raising a run's cap from the Hub | **A signed `set_run_budget` (payload tag 8) names a Feature and a new cost cap in integer cents, and an instance whose runs hold a hard cap replaces it, judged by its own ceilings as a start's cap is: the new cap against the per-run ceiling, and the raise alone, counted from the moment it is made, against the rolling one.** It needs `spend` and no passkey, as `retry_step` does, and takes the turn a start takes, since both read the committed total. A runner holds the cap in its run's spec and records each raise in `runner_run_hub_cap_raises` (V71) with its own timestamp, in the transaction that rewrites the spec; its poll loop reads the cap from the row on every pass, so a raise reaches a live run and a cap-cancelled run picks it up when a retry re-opens it. A desktop's run has only a per-turn budget, which nothing cancels a run on, so a desktop answers `unknown_kind`. The per-turn budget a start copied onto the Feature is left alone. hub-web offers the field only on a run its cost cap ended, and queues the retry only once the cap is accepted. **Rejected:** a cap inside `retry_step` — decision 74 rejected an assignment there for the same reason, and a cap is useful on a live run too; counting the raise at the run's `created_at` — a run older than the window could then be lifted past the rolling ceiling unseen; a lowered cap waved through with the ceilings unset — a Hub held to no ceiling sets no cap at all. Detail: [HUB.md §7](HUB.md#local-ceilings). | 2026-11-17 |
| 79 | Native title bar preference (Linux) | **The window's native title bar is a per-machine preference stored under the `native_title_bar` `app_session` key, on by default, and only Linux can turn it off.** Absent, unreadable or any value other than the exact string `"false"` means the native bar is on, so a corrupt row can never strip a window of its only controls (`parse_native_title_bar` in `src-tauri/src/commands/app_session.rs`). Whether the platform supports the choice is a Rust answer, `cfg!(target_os = "linux")`, reported by the `get_window_chrome` probe; the frontend never sniffs the user agent, and a probe that fails reads as unsupported until a later subscriber's retry succeeds. An unreadable preference does not fail the probe (`read_window_chrome`). `apply_decorations` in `src-tauri/src/window.rs` is the one place that calls `set_decorations`, at startup in `setup` and live from the `set_native_title_bar` command. Once `set_decorations` succeeds it returns the requested value, not an `is_decorated()` read-back: on Linux tao only queues the request for the next turn of the main loop while `is_decorated()` reads GTK directly, so a read-back taken in the same synchronous command is the previous state. The cost is that a compositor which ignores the request goes undetected. The settings card therefore has no restart note, because the backend cannot detect a request the compositor ignores (the [KNOWN_ISSUES](KNOWN_ISSUES.md#the-undecorated-linux-window-and-a-flash-free-startup-are-unverified) workaround already says so). On macOS and Windows the value is stored and the window is never touched. The custom title bar's four calls are granted by `src-tauri/capabilities/linux-window.json`, scoped to `platforms: ["linux"]` and the `main` window: `start-dragging`, `minimize`, `toggle-maximize` and `close`. There is no `set-decorations` permission, because the toggle goes through the Rust command, and no `destroy`, because `close` is what runs the `CloseRequested` handler. **`"decorations": false` is never set globally in `src-tauri/tauri.conf.json`.** It would strip the native bar on macOS and Windows, where nothing replaces it, and on Linux before the stored preference is read. A Linux window is configured decorated and is made bare only by that read. **On Linux alone, `main` is created hidden** by `src-tauri/tauri.linux.conf.json` (`visible: false`), so the preference is applied before the window is shown; `apply_persisted_then_show` shows it even when the read or the apply fails, and a failed read leaves it decorated. Tauri merges the platform file with JSON Merge Patch, which replaces arrays, so that file repeats the whole `app.windows` entry: **a window setting changed in `tauri.conf.json` must be changed there too**, and a test in `src-tauri/tests/native_title_bar.rs` fails when the two drift. macOS and Windows get no platform file and create the window visible. **Rejected:** `allow-set-decorations` or `core:window:default` for the webview — it widens a [§6 Gate](../AGENTS.md#6-gate-policy-human-approval) surface for a call the Rust command already makes. Detail: [`src/lib/windowChrome.ts`](../src/lib/windowChrome.ts), [`src/components/WindowControls.tsx`](../src/components/WindowControls.tsx). | 2026-12-02 |

### 44 — Harness baseline (detail)

Three things here were decided against a plausible-sounding alternative, so the
reasoning is recorded rather than left to be re-derived.

**Why a delta and not an absolute.** `run_harness_first` treats any non-zero exit
as this step's verdict. Nothing establishes what the suite did on the base branch,
so a repository whose tests were already red sends the run into a rework loop for
a defect it did not introduce — and a missing system library arrives wearing the
same costume. Both are then fed to `s-implement`, which cannot fix either. The
delta is what makes "is this the feature's fault?" answerable at all, and the
retry rule above is just that question restated.

**Why a measurement and not an agent.** The obvious alternative is to prompt the
validate agent to run the tests and report the verdict. It is rejected because the
thing being judged would then control the evidence: an agent can report a pass
through a subset, a `--no-fail-fast`, a misread, or plain optimism. Three
supporting reasons — the `Verify` capability's write fence is `ArtifactsOnly`, so
`cargo test`/`npm test` would need the fence widened, which [decision
35](#1-the-locked-decisions) and AGENTS.md §2 forbid; build output streamed into
context is the cost `run_harness_first` exists to avoid; and an agent-chosen
command breaks the attempt-to-attempt comparability that
`normalize_failure_fingerprint` and `should_triage` depend on. The agent keeps a
real role — *interpreting* a failure into an actionable rework reason — but never
produces the pass/fail evidence.

**Why a `features` column and not a `run_events` record.** The original framing
assumed the runner→desktop sync carried only events, which would have decided it
by construction. That was false twice. `hydrate_shadow_feature`
(`application/remote_runs/reconcile.rs`) already pulls the runner's whole `Feature`
and `StepExecution` rows over the `get_feature`/`list_steps` RPCs, so a column
replicates along the path `pr_title` and `effort` already travel. More
fundamentally, in a detached run the writer and the reader are **the same process
on the runner against one SQLite file**, so the sync path is a display concern,
not a correctness one. With that constraint gone, `run_events` is strictly worse:
`RunEventsPort` is `append` + `list_since` only — no by-kind lookup, so every read
scans the feature's whole log — it is append-only, so a re-measured baseline could
only shadow the old one, and the two transports key it differently (`feature_id`
locally, `run_id` on the runner, and the runner never wires `RunEventRecorder`), so
an engine-written row would land in a key space `stream_events` never queries. One
JSON column follows `features.attachments_json` (V19) and V36's own note blessing a
single JSON column for state that is always read and written together and never
queried on — which is exactly this record's shape.

**Why the baseline records a red gate instead of failing on it.** The obvious
reading of "run the harness first" is that a red one should stop the run, and
that is what an early draft of the plan assumed. It is wrong for the *baseline*
producer specifically: failing at the head of the graph, before a line has been
written, restates the exact misattribution the baseline exists to remove — a
repository that was already red is not this feature's defect — and it makes the
"red before, identically red now ⇒ pre-existing" row unreachable, since no run
against such a repo would ever reach validate. So a **genuinely red** gate at the
base completes the node with `exit_ok: false` on the record. The asymmetry
generalizes to the whole mechanism — an absent baseline degrades to today's
behaviour, while a fabricated one excuses a real regression, so every ambiguity
(transport failure, timeout, failed prepare) records **nothing** rather than a
plausible red.

**What the baseline node does fail on, and why that is not the same rule.** Two
outcomes end the run at the node, and both are one statement: *this machine
cannot produce evidence about this project.* The first is a measurement that
does not exist — a failing `prepare_command`, or gates that never reach an exit
status. The second is a measurement whose classification says the gate was red
**because it could not run here**: it reached an exit status but proved nothing,
and it will prove nothing at validate either. The paragraph above and this one
are not in tension because they answer different questions — *whose defect is
this red gate?* versus *is this gate capable of producing evidence at all?* —
and only the first is the misattribution the baseline exists to remove. Halting
on the second costs a repository with a known-failing test nothing, because such
a repository is classified `regression` and takes the row above.

The value is entirely in the timing: the validate-time escalation already
terminates the run for this exact gate, off this exact field, but only after the
whole implement budget. The node knows it before a single agent turn. Note that
no earlier phase can: HB1/HB4 probe with `command -v`, which catches a missing
*binary*, and the motivating incident is a missing *library* — `cargo` resolves
fine and the build is what fails, exiting 1. The measurement is the first point
at which it is detectable at all. One unrunnable gate among green ones still
halts, for the reason HB1 blocks a launch when one probed binary of several
fails to resolve: a gate the user selected as gating cannot produce evidence, so
continuing ships the feature unverified on that dimension while looking
verified. And the fail-safe direction is unchanged — only a *positive*
`environment` classification halts, so a classifier that malfunctions withholds
the halt and can never manufacture one.

**What the subtraction is a subtraction *of*.** It applies to a **verdict the
gate reached**, never to a failure that means the gate never ran. Both look
identical to the comparison — same command, same output, same fingerprint, red
both sides — and they have opposite consequences. A pre-existing *code* defect
predates the feature, so removing it leaves the gate's remaining evidence
standing and the step may pass on that evidence. A gate that could not run on
this machine (a missing system library, an absent toolchain, an unprovisioned
service) produced no evidence at all, so passing on it certifies nothing; it is
terminal `Environment` with remediation. The motivating incident, a missing
`gdk-3.0`, exits **1**, not 127 — the exit-127 fast path cannot see it, which is
exactly why C6's classifier exists.

**Why that classification is made at baseline-measurement time.** C6 reaches the
same question through `should_triage`, which requires the failure to have
reproduced unchanged across two attempts, so its cheapest possible detection is
one full rework cycle — and if the implementer perturbs the output in between,
the fingerprint comparison resets and it is two. At baseline-measurement time the
run is at the head of the graph and **no implement budget has been spent at
all**. So the baseline producer hands every *red* gate to the same
`triage_harness_failure` C6 uses — one call per red gate per measurement, none at
all for a green baseline — and stores the answer on the record. The comparison
then reads it instead of re-asking, which is why the subtraction path costs no
tokens. This moved the classification, not the classifier: one prompt, one
implementation, one fail-safe. The direction is preserved exactly — every
spawn/timeout/cancel/parse failure yields `regression`, so an *absent*
classification (never asked, answered regression, or a record written before the
field existed) reads as a pre-existing defect and stays excluded. Only a positive
`environment` answer can terminate a run, so a malfunctioning classifier can
withhold an escalation and never manufacture one.

**Why the granularity ladder has a third rung, and why its agent does not break
the rule above.** The comparison escalates cheapest-first: exit status, then
`normalize_failure_fingerprint`, then **per-test names**. Rung 3 is an agent
reading a gate's output and enumerating the identifiers it named as failing; the
delta against the same reading taken at the base is what a differently-red gate
adds. Without it, red-before-and-differently-red-now scopes the verdict to the
whole gate, and the rework cycle re-derives all of it — the difference between
"these 3 of 500 tests regressed" and "the suite is red", which is the capability
a refactor workflow exists for.

The rule this appears to violate is "why a measurement and not an agent", and it
does not, because the two draw a line in different places. **Decision 44 rejects
agent-produced *evidence*: the thing being judged must not control whether it
passed.** Rung 3 is agent-produced *reading of* evidence the engine already owns.
The boundary is structural, not a promise:

- the engine decides pass/fail from the exit status, always — the extraction is
  handed output that has already been classified red;
- it spawns with an **empty tool allowlist**, so it cannot run a command, and its
  prompt is never offered a verdict vocabulary — there is no answer it can give
  that means "passed";
- every failure mode (no spawn, timeout, cancellation, unparseable reply, or a
  delta that comes out empty) yields an empty list, which the comparison reads as
  *unscoped* — byte-for-byte the pre-rung-3 behaviour;
- the scope is **additive**: the verdict reason still carries every failing
  gate's output tail whatever the reading said, so a wrong reading narrows advice
  and can never remove evidence.

That is comprehension, not judgment, and it is the one place in this design where
an agent legitimately belongs.

The cost objection that deferred it is answered by *where* it is paid. It is not
an agent call on every red validate: at measurement time it is one call per
**red** gate, cached on the record and never re-paid; at validate it fires only
for a gate rungs 1–2 could not settle *and* whose record already holds names to
diff against (`GateComparison::extraction_would_scope`). A green suite, a
first-sight regression, a subtracted pre-existing failure, and a run with no
baseline each cost nothing. The scope then travels on
`VerdictFailure::failing_tests`, the carrier `RetryContext` already threads into
a rework template's `{{failing_tests}}`, rather than a channel of its own.

**What survives of the triage agent.** The classifier (C6) is narrowed rather
than deleted, because a baseline turns most of the environment-vs-regression
question into a measurement: red-before-and-identically-red-now is not this
feature's *provided the gate actually ran*, and red-before-differently-red-now is
answered too — the gate reached an exit status at the base, so the machine can
run it, and the output changed under this feature's changes. What is left for the
*validate-time* call is green at the base and red now, which may be a fault that
appeared *during* the run (a disk filled, a service died), and that genuinely
needs judgement. The narrowing can only ever withhold a call, never cause one,
and every malfunction still falls back to `Verdict` — the property that made the
agent safe to keep at all. The agent also gained a second, earlier call site (see
above): the baseline producer classifies each red gate once at measurement time,
which is where "the gate cannot run here" is now caught, a full rework cycle
sooner than `should_triage` could reach it.

### 37 — Effort level (detail)

Four things about this one are load-bearing and were easy to get wrong, so they
are recorded rather than left to be re-derived from the code:

**The ladder is canonical and the clamp only goes down.** `EffortLevel` is one
five-rung ladder shared by every agent, and `clamp_for(kind, level)` projects a
requested level onto what that agent actually declares: the level itself if
supported, else the **highest supported level strictly below it**, else the
lowest supported level. So `max` on codex runs as `xhigh` (codex only exposes
`max` on some `gpt-5.6-*` models) — it never rounds *up* into a costlier tier
the user didn't ask for, and it can never emit a level outside the declared set.
The clamp lives in the adapter, not the caller, so no calling site needs
per-agent knowledge. That is deliberate defence-in-depth alongside the
capability-driven picker: the UI shouldn't offer an unsupported level, and if it
somehow does, the adapter still can't emit one. Neither codex nor opencode would
catch it for us — codex wraps an unknown effort as `Custom(String)` and sends it,
opencode silently no-ops an unsupported `--variant`.

**The default is `high`.** The terminal fallback of the resolution chain is
`EffortLevel::DEFAULT = High`, not "whatever the agent does on its own". This is
the literal product requirement, and it is worth being explicit about the cost
consequence: features that ran at each agent's own default (typically medium)
now run at high effort with no user action.

**Hermes shipped effort-unsupported, on purpose.** Hermes exposes effort only
through `agent.reasoning_effort` in `$HERMES_HOME/config.yaml`; there is no
per-invocation flag. The tempting workaround — generate a per-run config under an
isolated `HERMES_HOME` — was rejected: `HERMES_HOME` also relocates hermes's
credentials and its session `state.db`, so doing it blind risks breaking both
authentication and the cross-step `--resume` continuity the adapter depends on,
trading a missing feature for a broken agent. Hermes therefore declares
`effort_levels: &[]`, emits nothing, and the frontend greys its effort control
out with a tooltip. Honest degradation; revisit only against a real hermes
install.

**Internal turns are pinned, not inherited.** The verifier, env-triage,
finalize, sequence and conflict-resolution turns each build their own
`AgentContext`. Letting them inherit a blanket `high` would apply high effort to
*every verifier retry* — a job `VerifierConfig`'s own doc comment calls a
small-model task — and would interact badly with the `max_cost_usd` cap. So:
triage → `Low`; verifier → `VerifierConfig.effort ?? Low`; finalize → `Medium`;
sequence + sync → the resolved step/feature effort (real agent work, inherits).
The constants live in one place (`domain/models/effort.rs`) and are trivially
tunable.

**Known, unfixed:** `steps/finalize/turn.rs:42` resolves the model as
`step_conf.model.or(feature.model)`, which **inverts tiers 2 and 3** and ignores
`step_overrides` + `default_model` entirely. That is a pre-existing model bug,
not an effort one. Effort deliberately does **not** copy that shape, and the bug
was left unfixed here as out of scope — recorded so the next reader doesn't
mistake the inconsistency for intent.

### 54 — Mid-run assignment (detail)

Two things here are choices, not consequences, and neither is recoverable by
reading the code that implements them.

**Tier 1, never tier 2.** A per-node control has exactly one honest place to
write: the per-node tier. `Feature::step_overrides` already *was* the top of
decision 37's resolution chain and already carried `{ step_id, agent_kind,
model, effort }` — the feature only made it writable after launch. The
alternative was in the tree and was the bug: Retry and Replay took the harness /
model / effort a user picked for **one** failed node and wrote it to
`Feature::agent_kind` / `model` / `effort`, silently re-pointing every node that
had not yet run. One node's blast radius must be one node, so those call sites
now send `null` and the feature-wide columns keep whatever launch put there.
The backend API that writes them is unchanged and still reachable; what was
removed is the UI path that reached it by accident.

**It outlives a rewind on purpose.** "Change the agent for the step that keeps
failing" is worth nothing if the next failure discards the change, and the
engine's re-entry paths (`on_failure` retry, redirect, rewind, replay) all work
by patching `step_executions`. Tier 1 is not there — it is a column on the
`features` row — so `rewind_patch` has no reach into it and the pin holds across
every re-entry with no machinery of its own. That is the reason the pin lives
where it does, and it is why a test asserts what `rewind_patch` *cannot* touch
(`crates/demeteo-core/tests/infrastructure/step_executor/replay_patch.rs`)
rather than asserting what the pin does. The standing cost: a re-pointed step
stays re-pointed until someone resets it to inherited, including on a rerun
weeks later — deliberate, and the reason the inspector renders the pin on a node
that has not run yet.

Refused in exactly two states, `running` and `verifying`: that attempt's agent
was already spawned against the old assignment, so accepting the write would
report a change the attempt in flight cannot honour. Every other status is
assignable, which is what makes the rule statable in one line — the pin applies
whenever that node next runs. That includes a node of a completed or cancelled
run: a replay restarts it on the stored pins, so the feature's own status is
not consulted.

Two refusals are not about timing. A node whose kind spawns no agent (`gate`,
`command` — an allowlist, `ASSIGNABLE_KINDS`, so a new kind starts refused)
would store a pin nothing reads and report it as applied. And a harness the
build has not registered is refused at the write, because a pin defers its
failure to dispatch, which may be hours after the click. Models are not
checked: they are whatever the harness answers on the machine at the time.

### 43 — Rework cycles (detail)

The shape this replaced cost a real feature **26.9M tokens**: a 25-ticket run
whose validator flagged four defects re-ran the entire ticket list twice, and
was on its third pass when it was stopped. Four things about the replacement
are load-bearing.

**The classification is a graph question, not a step-kind question.** "Has my
output been implemented?" is answered by asking whether the failing step is a
strict descendant of the *consumer* — the `sequence` node whose
`task_list_from` names this producer. Not of the producer itself: the shipped
pipeline puts `s-gate-review` between the two, so a reviewer rejecting the
decomposition there is downstream of the producer while nothing has been built.
Classifying that as rework would emit a delta against code that does not exist.

**Uncertainty resolves to `Revision`, always.** Revision re-emits the whole
list: correct, merely expensive. Rework skips work on the claim that it is
already committed. A producer with no consumer, a failing step the graph does
not contain, a synthesized retry context naming no step — all resolve to
Revision.

**`kind: "rework"` on the task-list artifact is the contract, with an evidence
fallback.** The producer declares it; a producer that forgets is caught by id
overlap (a delta names work that did not exist before; a revision reissues the
same ticket ids). The fallback only runs when the graph already says this is a
rework cycle, so the worst a wrong answer does is re-run a list — never the
reverse. **Except for a replay:** the artifact outlives its cycle still saying
`rework`, so a list that reproduces one this step already ran and had judged
(the attempt that cached it completed, and nothing has closed since) is sent
back to the producer instead — once; the same list again is its answer. A producer fault raised inside a
rework cycle keeps the verdict that opened it, or the producer would read the
consumer as the failing step and re-decompose everything.

**Cycles accumulate in `plan_json`, not in a new column.** `sequence_plan_cache`
keeps `(feature_id, step_id)`; the row's JSON grows `kind`, `cycle` and a
`history` array. Serde ignores unknown fields, so pre-existing rows parse
unchanged and new rows parse in older builds — no migration, and the drill-down
can show "Original decomposition · 25 tickets / Rework 1 · 4 tickets" instead of
silently replacing one with the other.

**The retry context survives a restart (V57 `retry_contexts`), as a mirror.**
It was in-memory only, so every restart resumed a step inside a loop as a
first pass — Greenfield, no verdict, stale-plan guards off. One row per
feature, written wherever the driver assigns or clears its context, dropped by
a replay. It is not the budget: `step_executions.iteration_count` still is, so
a resumed attempt is never counted twice. A write that fails is logged and the
redirect proceeds; the read side (`restore_retry_context`) drops a row whose
origin has completed, left the graph, or is blank, so a lost clear cannot
reopen a closed loop.

**The loop still has to be able to converge.** A spec whose acceptance criteria
demand a command the project harness does not run can never be satisfied, and
before this change that burned the whole retry budget discovering it. The spec
step is now told to phrase criteria against `{{test_command}}` / `{{build_command}}`,
and the validator returns a third verdict — `environment` — which routes to
`VerifierError::Environment` and terminates once with remediation instead of
opening a rework loop no agent can close.

### 64 — Hub instances (detail)

**Every instance dials out; the Hub dials nothing.** Desktops and runners sit
behind NAT and firewalls, so the one connection that can exist is the one they
open. One outbound `wss` carries everything — events up, requests down — which
is why [HUB.md §5](HUB.md#5-the-socket) has no second channel.

**Why a runner pairs now.** Remote runs exist so that work goes on while the
desktop is off, and a runner that only a desktop can reach cannot start a run
then. The 2026-10-02 answer refused runner pairing for two reasons ([§2](#64--hub-instances)).
Each has an answer:

- **"A Hub token at rest on a host with no keyring."** The runner stores its
  device key and refresh token in its own SQLite, encrypted under a key that
  `systemd-creds encrypt` sealed, bound to the host's TPM2 when it has one. The
  runner's systemd unit loads that key with `LoadCredentialEncrypted=`, so its
  plaintext exists only in the unit's in-memory credentials directory. A host
  that cannot seal is **refused pairing**, not paired with weaker protection it
  does not show. This is the one exception to the keyring-only rule of
  [AGENTS.md §2](../AGENTS.md), and it covers runner hosts only.
- **"A second transport to the runner."** The socket is a control channel, not
  an `ExecutionPort` transport: a run the Hub starts executes through the
  runner's own local port, exactly as a desktop-submitted one does, so
  [EXECUTION_PARITY.md](EXECUTION_PARITY.md) is unchanged. What it does demand
  is that a Hub request and a desktop control RPC land in the **same**
  application functions — start, cancel, assignment, gate decision. A Hub-only
  path is the drift this paragraph exists to prevent.

  **Read per instance (decided 2026-11-03).** "The same functions" means the
  ones that instance's own control surface uses: on a desktop its launch and
  stop buttons' calls, on a runner the bodies of its control socket's methods.
  A runner's Hub cancel therefore ends the run row, logs the `cancelled` event
  and wipes the run's credential exactly as the control socket's `cancel_run`
  does, rather than stopping only the Feature as a desktop's call would
  ([HUB.md §6.1](HUB.md#61-the-envelope)).

**What a paired runner holds at rest:** its device key and refresh token
(encrypted as above), the request-signing key and passkey public keys it pinned,
and its own scope toggles and ceilings. Not a git credential —
[decision 71](#71--runner-git-credentials-detail). Provider API keys and harness
sign-ins were on the runner host already, and stay where they are.

**The agents run as the runner's own user (accepted for now).** A coding agent
on a runner has a shell as the user whose files and in-memory credentials
directory hold those secrets. Every agent spawn must strip `CREDENTIALS_DIRECTORY`
and the like from the child's environment; a compromised agent can still read
what that user can. Running agents as a separate user is the fix, and is
deferred.

**A desktop-submitted detached run is reported by its runner** once the runner
is paired. The desktop must not also report a run a runner owns, or the Hub
counts it twice.

**Which runner counts as paired (decided 2026-11-03).** The desktop leaves a
runner's runs out of what it reports only when that runner last said it is
paired to the **same Hub origin** as the desktop, whether or not its `read`
toggle is on. Paired to another Hub, unpaired, or never asked, and the desktop
keeps reporting; a runner it cannot reach keeps its last known state. No run
goes unreported, and the cost accepted is a short window after a runner pairs
in which both report it, until the desktop next asks
([HUB.md §5](HUB.md#5-the-socket)).

**The Hub acts on any run a runner holds (decided 2026-11-03).** A Hub
cancel, assignment or gate decision reaches a run whichever desktop
`client_id` submitted it. The Hub is the control plane of the single tenant
([decision 63](#1-the-locked-decisions)), not another client of the runner, so
the per-client ownership a runner enforces on its control socket
([MULTI_CLIENT_RUNNER.md](MULTI_CLIENT_RUNNER.md)) does not apply to it.

**Hub-started runner runs (decided 2026-11-03).** How a `start_feature`
becomes a run on a runner that has no Project or Workflow of its own:

- **The Hub builds what the run needs, and signs it.** The Hub reads the
  repository from the Hub Project the dispatch names and the Workflow from
  the embedded starter it names, and signs them into the request as its
  optional `runner` part; the runner maps that onto a `RunSpec` in core
  `domain/`. **Rejected:** the runner fetching either itself, which would be
  unsigned and need a new route. *Amended 2026-11-09:* until then both were
  read from the snapshot of a source desktop the dispatch named
  ([decision 65](#65--run-source-for-runner-runs) as it was).
- **The run shape is signed whole.** A runner keeps no run-shape defaults,
  so the Hub fills each of `agent_kind`, `model`, `effort` and
  `max_budget_cents` the dispatch leaves out from the Hub Project's defaults
  before it signs (added 2026-11-09), the default model and effort only
  under the default agent. What the runner is sent is the effective value,
  and no default is applied after the signature. *Amended 2026-11-11:* a Hub
  Project also holds per-step harness defaults, folded into `step_overrides`
  the same way, and settings the runner lays over what it detects in the
  clone (`RunnerSettings`, signed beside the repository; HUB.md §6.4). Gate
  autonomy is not among them, so every gate of a Hub run is still decided
  with a passkey.
- **No start until the run can reach its repository.** A runner's `starts`
  answers that it launches only when a seam for the run's git credential is
  composed. Without one every start is refused `unknown_kind` with nothing
  fetched, so no attachment is spent on a run that could not clone. A paired
  runner composes it: the seam fetches the first token from the Hub after the
  start is accepted, which amends
  [decision 71](#71--runner-git-credentials-detail)'s delivery.
- **The ceiling counts from acceptance, on the run row.** A runner records a
  start's cap on its `runner_runs` row (`hub_committed_cents`) before the run
  starts, and sums those rows for its rolling total. **Rejected:** counting
  Feature rows, as a desktop does, because a run that fails before its Feature
  exists would then have committed nothing.
- **A Project a runner cannot clone is not dispatched.** A GitLab Hub Project
  can be kept, and a dispatch to a runner naming it is refused `409
  project_not_dispatchable` before anything is signed, until decision 71's
  GitLab leg exists. *Amended 2026-11-09:* the same refusal used to answer a
  desktop Workflow holding the scrub mask `***`, which a snapshot writes in
  place of a secret; a starter holds none, so that case is gone.

[HUB.md §6.1 *On a runner*](HUB.md#61-the-envelope) has the mechanism, and §10
and §11 what is not built and not decided about it.

**A runner pairs by device code.** `demeteo-runner hub pair <hub url>` creates
the runner's device key, asks the Hub for a short code and a verification URL that
expire in ten minutes, and prints both. The human approves on the Hub with a
passkey, after checking that the runner's name and device-key fingerprint shown
there match what the runner printed; the runner polls and receives tokens bound
to its device key, as a desktop's are ([HUB.md §4](HUB.md#4-pairing)). The
desktop's machine settings can run the same command over SSH and show the code,
so pairing needs no desktop but can use one. The risk this shape carries is a
human approving a code someone else started; the passkey and the fingerprint
comparison are what stand against it. **Rejected:** a desktop brokering the
pairing (a desktop's Hub pairing would become able to admit new instances, and
pairing would always need a desktop); forwarding the loopback callback over SSH
(fails whenever the browser is not on the machine holding the SSH session).

**A runner's scopes and ceilings live on the runner.** One application function
sets them, reached two ways: `demeteo-runner hub policy …` on the host, and a
control RPC the desktop's machine settings call over SSH. Everything is off until
set, as on a desktop ([decision 67](#67--hub-scopes-and-ceilings-detail)), and
the Hub still cannot turn a scope on or raise a ceiling. A desktop that can reach
the runner over SSH already controls it entirely, so setting its policy adds no
trust. **Rejected:** host-only configuration (every change an SSH session); a
runner adopting the desktop's ceilings (one policy silently governing two
machines).

### 71 — Runner git credentials (detail)

**Why the Hub mints them rather than the runner keeping one.** A runner that
stores its own credential holds a standing write secret while idle, rotated host
by host, and readable by any agent running as its user. A token the Hub mints per
run reaches one repository, expires within the hour, and is revoked for every
runner at once by uninstalling the App. The cost is concentration: the Hub
becomes the one place able to mint them. That is acceptable only because the Hub
is single-tenant ([decision 63](#1-the-locked-decisions)); it would not be on a
service hosting other people's repositories.

**The App key never enters the Hub process.** GitHub generates an App's private
key and offers it only as a download, so it is imported into OpenBao Transit and
the download is destroyed. The Hub signs the App's JWT through Transit. This
stops the key from being copied, not from being used: a compromised Hub process
can still ask Transit to sign, which is the accepted risk in the row above.

*Amended 2026-11-06: the key passes through the Hub's memory once, when the App
is created.* An operator importing a downloaded key by hand needed OpenBao's
root token, and that is where a real deployment stalled. So the Hub creates the
App itself, through GitHub's App manifest flow
([HUB.md §6.5](HUB.md#65-git-tokens-for-hub-started-runs)): GitHub answers the
conversion with the private key, and the Hub wraps it for Transit's import at
once and drops it. The key is in Hub memory for that one request, never on
disk, in Postgres or in a log, and never again: Transit imports it as
non-exportable, refuses a second import under the same name, and the Hub's
policy grants import and signing but no export. The conversion's client and
webhook secrets are never read. A compromised Hub could therefore capture the
key of an App created while it is compromised, which it could already use
through Transit; it cannot read one created earlier. Several Apps may be
connected, each under its own Transit key, and the App set by environment keeps
working beside them.

**Minting is narrow.** Only for a run the Hub dispatched to a paired runner,
only while that run is live, only for that run's repository, and only with
`contents: write` and `pull_requests: write`. A minted token is never written to
Postgres, never logged, and never reused across runs. The App is installed on
selected repositories, never on all of an account's.

**Delivery and refresh.** The runner fetches the first token once it has
accepted the `start_feature`, never inside the signed request: a request's
envelope is stored for as long as its row lives
([HUB.md §9](HUB.md#9-storage-custody-and-layout)), so a token signed into it
would sit in `instance_requests.envelope` past its use, against the rule that a
minted token is never stored (amended 2026-11-03,
[*Hub-started runner runs*](#64--hub-instances-detail)). It fetches over an
HTTPS route, `POST /git-token`, admitted like the socket, and not over the
socket itself (amended 2026-11-04): the Hub closes the socket every 15 minutes
by design ([HUB.md §11 item 6](HUB.md#11-what-is-not-decided)), so a fetch at
push time could fall in a reconnect gap, and the protocol crate is built to
carry no field shaped to hold a secret. The first fetch binds the start to the
Feature it names, and the Hub mints only while that Feature's newest event is
not terminal and the start is inside its window: from acceptance, for the
start's own wall-clock budget or a day without one, plus an hour's grace. The
window is the bound the binding cannot give, since the Hub cannot tell that
the bound Feature is the one the start created (2026-11-04). GitHub expires a token after an hour and a pipeline can run for
longer, so the runner fetches a fresh one 10 minutes before the one it holds
expires ([HUB.md §6.5](HUB.md#65-git-tokens-for-hub-started-runs)). The Hub must
therefore be up when a run pushes; the desktop need not be. On the runner, the
token lives in the per-run memory store of `crates/demeteo-runner/src/credentials.rs`
and is wiped when the run ends, as an injected PAT is today.

**Desktop-submitted runs are unchanged:** the desktop still injects its own PAT.

**The App's bot opens the pull request, and that is accepted.** The bot account
(`<app>[bot]`) is the actor that pushes and opens a Hub-started run's pull
request; commits still carry the user as author. Because the user is not the
pull request's author, they can approve it themselves under branch protection
that requires one review. **Rejected:** opening it as the user through the App's
user-to-server tokens — the Hub would hold the user's six-month refresh token, a
standing credential acting as them across every repository they can reach; and a
per-project choice, which needs that same token for every project that picks the
user.

**GitLab uses a dedicated bot user and OAuth.** GitLab has no installation token,
so the equivalent of installing an App on selected repositories is a GitLab user
that exists only for Demeteo and is a member, at Developer, of only the chosen
projects. It authorizes an OAuth application with `write_repository` alone. The
Hub keeps that authorization's refresh token encrypted under Transit, and mints
a fresh access token per run, which GitLab expires after two hours. The merge
request is opened by git push options (`merge_request.create` and its
companions) rather than the API, because the API would need the `api` scope —
everything the bot can do — where `write_repository` reaches only repositories.
The refresh token rotates on every use and is the one standing GitLab credential;
it is the minting credential this decision accepts, as the App key is for GitHub.
**To verify before building:** that push options cover what the runner's merge
request publisher sets, and the refresh token's behaviour on a self-managed
instance. **Rejected:** authorizing as the user's own GitLab account (a token
reaching every project they can, and the `api` scope to open merge requests); a
runner-held credential for GitLab (the standing secret on an idle runner this
decision rejects for GitHub).

### 66 — Hub gate decisions (detail)

**How this differs from decision 50.** [Decision 50](#1-the-locked-decisions)
excludes gate approval over MCP *permanently*, on the reasoning that an approval
the gated party can grant is not one: an MCP bearer token is held by an
agent-reachable client, so a token that could approve would let the agent approve
its own work. That reasoning stands and decision 50 is unchanged. The Hub does
not carry a token that approves. It relays a **WebAuthn assertion** — a signature
made on the user's authenticator, per decision — and the **desktop verifies it
itself** against passkey public keys it pinned. The Hub cannot mint an assertion
and cannot widen what one covers, so a compromised Hub can withhold or replay a
decision but cannot make one. That holds per ceremony: the Hub serves the page
that runs the ceremony, and can spend one on a decision the user did not mean
([HUB.md §3](HUB.md#what-a-compromised-hub-can-and-cannot-do)). The desktop
refuses every endorsement, so a substituted ceremony cannot get a key the Hub
holds trusted ([HUB.md §11 item 20](HUB.md#11-what-is-not-decided)). What decision 50 protects, a human at the
checkpoint, is what the assertion proves. It is a separate surface, not a
reopening: [MCP_INTEGRATION.md §8](MCP_INTEGRATION.md#8-what-is-excluded-and-whether-permanently).

**What an assertion binds.** The WebAuthn challenge commits to (instance id,
feature id, step execution id, decision, request id, expiry, feedback); the
feedback joined on 2026-11-11 ([decision 75](#1-the-locked-decisions)). An
assertion for one Gate cannot be replayed on another, on another instance, with
another decision or other feedback, or after it expires, and the request id is
single-use on the desktop. The byte-level
canonicalisation is in [HUB.md §8](HUB.md#8-gate-decisions).

**The pinned set and how it changes.** It starts from the passkeys the Hub returns
at pairing — **trust on first pair**. A new passkey is trusted only once an
already-trusted passkey has endorsed it, by an assertion over the new credential's
id and public key. A revocation must likewise be signed by another trusted
passkey, and **the last trusted key cannot be revoked**, so the set can never be
emptied by a request the Hub relays.

**Rejected, and why.**

- **A Hub session plus a passkey step-up only for merge-to-default and over-budget
  gates.** It looks proportionate, and it is the design's original shape. It fails
  because the desktop would be trusting the Hub's word that a session is the user:
  a compromised Hub or a hijacked session could approve every gate the step-up did
  not cover. Every Hub gate decision carries an assertion, or none can be trusted.
- **Read-only gates on the Hub.** Safe, and refused: the point of the surface is
  deciding a Gate away from the machine.
- **Accepting each new passkey manually on every desktop.** It would restore the
  property by hand and put a trip to every machine behind adding a phone. The
  endorsement chain extends trust from a key the desktop already trusts, with no
  visit.

### 67 — Hub scopes and ceilings (detail)

**The instance owns the toggle.** `read`, `spend` and `gates` are switched on in
the desktop's Settings and checked on the desktop for every request. A request
for a scope that is off is refused locally, and **no Hub action can turn one
on** — pairing records what the user approved, and the instance's own toggle is
the later word.

**`logs` is dropped; `configure` is not offered.** The design's `logs` scope would
send transcripts and diffs to the Hub. They never leave an instance, so there is
nothing for it to grant. MCP's `configure` ([decision 48](#1-the-locked-decisions))
changes how runs are shaped; the Hub starts and steers runs but does not edit a
Project's settings.

**Assignment needs `spend`.** Re-pointing a step mid-run
([decision 54](#54--mid-run-assignment-detail)) changes which model a run bills
against, so `set_step_assignment` requires `spend`, not `gates`.

**Local ceilings.** A Hub-started run is bounded by two numbers set on the desktop:
a **per-run maximum cost** and a **rolling 24-hour total**. A request over either
is refused locally. **Rejected: toggle-only scopes**, because a `spend` toggle
alone leaves the cap to the request, and a cap supplied by the Hub is a cap the Hub
can raise.

**The ceilings fail closed and count commitments.** Both are integer cents. The
24-hour total sums the caps of the Hub-started Features created in that window,
whatever they went on to cost. A start with no cap is refused, and so is any start
while either ceiling is unset. The per-run ceiling bounds
the cap a start declares, which is a per-turn budget, so a run's actual spend stays
unbounded; that remainder is open. Detail: [HUB.md §7](HUB.md#local-ceilings).

### 76 — Lost-answer grace on Hub refresh (detail)

**Why a grace at all.** The Hub rotates the refresh token on every use, so a
refresh whose answer is lost on the way — a gateway `502` while the cluster
comes back, a reset, a timeout — leaves the Hub holding a new pair and the
instance holding the token it sent, now retired. Before this decision the
only honest move left was to stop, and the user paired again; a runner that
rebooted behind a still-starting ingress did exactly that.

**Why it is safe.** Tokens are DPoP-bound, so a copied refresh token is
worth nothing without the device private key, which never leaves the
instance's keyring or sealed store. A holder of both who presents the retired
token *after* the instance used the pair it was sent meets a used pair, and
that is reuse: the family ends, as it always did. One who presents it
*before* replaces that pair instead; the instance's next refresh then presents
a retired token with no live successor, which is reuse. Either way two holders
of one line of descent do not both outlive the instance's next refresh, which
is what rotating the token was there to keep.

**How "never used" is known.** Migration `0014_token_first_use.sql` adds two
columns to `tokens`: `used_at`, set by a conditional `UPDATE` the first time
an access token is admitted on `/socket`, `/attachments` or `/git-token`, and
`issued_for`, the refresh token whose presentation issued a row. A refresh
token's use is its retirement, so it needs no mark. The replay decides on the
rows it holds `FOR UPDATE` under the device key's lock, and the first-use
`UPDATE` refuses a row that is retired by then, so a token is never both
admitted and replaced. A replay's new pair names the replayed token, so its
120 seconds run from that token's own retirement however often it is
replayed.

**The client's half.** The supervisor replays once, after the backoff cut to
what is left of the 120 seconds counted from before its first request left,
which starts earlier than the Hub's count from the rotation. A replay that
arrives late anyway is answered `invalid_grant`, which costs what stopping
would have.

**Accepted, and how it ends.** A thief holding the device key who wins that
race leaves the instance a `401` on its fresh access token. The supervisor
answers that `401` with one more refresh, after the backoff, rather than
stopping: that refresh presents the token whose pair the thief took, which is
reuse, so the family ends there and the instance stops `NeedsRepair`. A Hub
that refuses every fresh token for another reason meets the second refresh's
token with a second `401`, which stops `Unauthorized`; the one refresh is
restored each time the Hub admits a token (`refusal_refresh` in
`verdict.rs`).

## 2. Superseded decisions

A decision you silently overwrite stops being a decision *record*. When a
locked answer changes, the row above is updated **and** the original is kept
here with the reason it moved, so the next reader can tell "we thought hard and
changed our minds" from "nobody ever considered this".

### 65 — Run source for runner runs

| | |
|---|---|
| **Was** | **Paired desktops report Project and Workflow snapshots with local paths stripped, and the Hub builds a `RunSpec` from the last reported snapshot.** **Rejected:** Hub-side authoring of Projects and Workflows — a second editor, plus drift from the desktop's copy; and Workflows read from repo files — a new concept. Detail: [HUB.md §5](HUB.md#5-the-socket). |
| **Now** | The Hub owns its own Projects and Workflows (embedded starters), and a dispatch to a runner is built from those alone; a dispatch to a desktop still names that desktop's own. |
| **Changed** | 2026-11-09 |

**Why it changed.** The source-desktop path had two costs:

- **A runner run depended on a desktop.** Every dispatch to a runner had to
  name a desktop, paired with `read` on, whose last snapshot held the
  Project and the Workflow. A runner pairs so that runs start while the desktop is
  off ([decision 64](#64--hub-instances-detail)); reading the run from a
  desktop's snapshot brought that dependency back one step removed.
- **The Hub signed whatever a desktop's scrubber left.** A snapshot's
  Workflow carries every step's commands and prompts, scrubbed of the secret
  shapes the desktop knows. The Hub refused one holding the scrub mask, and
  signed and stored the rest in the request envelope for good ([HUB.md §11
  item 21](HUB.md#11-what-is-not-decided)), including a secret of a shape the
  scrubber did not know.

The original objection to Hub-side Projects was drift from the desktop's
copy. A Hub Project holds a repository's identity and run-shape defaults and
nothing a desktop edits, so there is no copy to drift from; Workflows are
still not authored on the Hub, since its starters ship in its build.

### 63 — Hub tenancy

| | |
|---|---|
| **Was** | **A hosted, multi-tenant service where a tenant is one person with one fleet.** **Rejected:** self-hosted single-tenant — the user wants a hosted service; and teams in v1 — the passkey endorsement chain of [decision 66](#66--hub-gate-decisions-detail) has no notion of membership, so a second person in a tenant would have no defined way to be trusted or revoked. Detail: [HUB.md §1](HUB.md#1-summary). |
| **Now** | Single tenant: one Hub serves one person, who also operates it. |
| **Changed** | 2026-10-29 |

**Why it changed.** [Decision 71](#71--runner-git-credentials-detail) makes the
Hub mint git tokens for runner runs. On a service hosting many tenants that turns
one Hub breach into write access to every tenant's repositories; for one person
operating their own Hub it is a breach of their own fleet, which a stolen desktop
already is.

### 64 — Hub instances

| | |
|---|---|
| **Was** | **Desktops (macOS, Linux, Windows) pair with the Hub and hold one outbound `wss`; the Hub never dials a desktop.** Desktops keep their own provider keys and git tokens. **`demeteo-runner` hosts are not paired.** **Rejected:** the runner dialing out to the Hub — it would need a Hub token at rest on a host with no keyring, and a second transport to the runner; and the Hub storing PATs or long-lived SSH keys. Detail: [64](#64--hub-instances-detail). |
| **Now** | Desktops and runners both pair and dial out; a paired runner verifies, enforces and reports for itself. |
| **Changed** | 2026-10-29 |

**Why it changed.** With runners unpaired, nothing can start a remote run while
the desktop is off, and that is what remote runs are for. How each original
objection is answered is in [the detail](#64--hub-instances-detail). The original
reasoning, kept as it was written:

What is rejected here is what a later reader would reach for first.

**Desktops dial out; the Hub never dials in.** A desktop sits behind NAT and a
firewall and owns the keyring, so the one connection that can exist is the one it
opens. One outbound `wss` carries everything — events up, requests down — which
is why [HUB.md §5](HUB.md#5-the-socket) has no second channel. Desktops keep using
their own provider keys and git tokens; the Hub is never a place those live.

**A runner is not a paired instance.** `demeteo-runner` runs on a host with no
keyring: the `keyring` feature of `crates/demeteo-core/Cargo.toml` is off for it,
and `crates/demeteo-runner/src/credentials.rs` is the file-backed substitute.
**Rejected: the runner dialing out to the Hub**, because the Hub refresh token
would sit at rest on exactly the machine that cannot protect it, and the runner
would need a second transport beside the SSH one it already has, so
[EXECUTION_PARITY.md](EXECUTION_PARITY.md)'s "one behavioural contract" would
have two doors to keep identical.

**What comes later, and is not decided here.** A separate discovery will have the
Hub drive runners over SSH the way a desktop does, using per-run GitHub App
installation tokens and GitLab OAuth short-lived access tokens, and per-tenant SSH
CAs held in the KMS that mint short-lived user certificates. It is gated on the
SSH-certificate spike (ticket `hub-ssh-cert-spike`) and is not part of the ticket
set this decision belongs to. **Rejected: the Hub storing PATs or long-lived SSH
keys** — a hosted multi-tenant service holding standing credentials for every
tenant's repositories and hosts is the breach that matters most, and a short-lived
credential minted per run has nothing to steal afterwards.

### 46 — MCP protocol revision

| | |
|---|---|
| **Was** | `2026-07-28` only, enforced everywhere: every `initialize` call answered `-32022` unconditionally, and any request declaring a different `MCP-Protocol-Version` header was rejected the same way — rejected on the premise that the target revision is handshake-free, so no real client would ever send `initialize`. |
| **Now** | `initialize` is answered for real: it echoes back the `protocolVersion` the client declared (falling back to `2026-07-28` when the field is absent or not shaped like a revision), with minimal `capabilities: {"tools": {}}`. The `MCP-Protocol-Version` header is no longer checked for exact equality on any request — Demeteo has nowhere to remember what a prior request negotiated (the transport is genuinely stateless; HTTP requests here aren't guaranteed to share a connection), so pinning every request to one literal string was never enforceable correctly once a client is allowed to negotiate at all. `server/discover` is unchanged — it still names exactly one revision for a client that wants to know before committing. |
| **Changed** | 2026-09-22 |

**Why it changed.** Live-tested against the installed Claude Code CLI
(2.1.280) via an isolated `$HOME` and a local proxy inspecting the exchange:
the client always opens with a standard `initialize` call, regardless of
revision — the "stateless, handshake-free" premise the original decision
rested on does not hold for any real, currently-shipping MCP client. With
`initialize` unconditionally rejected, **no standard MCP client could
complete a handshake with Demeteo's server at all.** Naming Demeteo's own
`2026-07-28` back in `initialize` doesn't work either — the client explicitly
rejects it as a revision it doesn't recognize ("Server's protocol version is
not supported: 2026-07-28"), confirming `2026-07-28` has no real-world
adoption (consistent with `MCP_INTEGRATION.md` §4's own disclaimer that no
`2026-07-28` spec text is vendored here). Echoing the client's own requested
version back, and dropping the per-request header equality check, produced a
clean `✔ Connected` against the real CLI with a full `tools/list` round
trip. This is the standard MCP negotiation contract working as intended: a
server states a version, and the client's own logic decides whether to
proceed — which is exactly the diagnostic value the original decision wanted
"in case of a legacy client," just implemented at the layer the protocol
already provides for it instead of a preemptive server-side guess. Demeteo's
tool surface doesn't vary across recent revisions, so there is nothing
for the server to gate on in the first place.

### 19 — Workflow authoring UX

| | |
|---|---|
| **Was** | Form-first (v1.0): stacked step-list editor with chevron reorder; Monaco YAML view with two-way form binding promised for v1.1; "save run as template" v1.2. |
| **Now** | Visual DAG builder — `WorkflowCanvas` design mode with palette, schema-driven config panels, live lint, versioning UI; read-only Monaco source tab (decision 42). "Save run as template" remains v1.2. |
| **Changed** | 2026-07-23 |

**Why it changed.** The form editor could only express what the engine could
run — a linear list. `PRD_DAG_WORKFLOWS.md` makes the workflow model a real
DAG (nodes + edges, joins, conditional edges), which a stacked form cannot
represent at all, and the audit found the form's structural defects (no dirty
guard F38, dangling `on_failure` refs F39) are exactly the class of bug a
canvas with connect-time validation eliminates by construction. The YAML-view
promise survives in reduced form: a **read-only** source tab in builder
Phase 3 (decision 42); the two-way editable binding that made v1.1's version
expensive is still deferred.

### 13 — Implement-step failure semantics

| | |
|---|---|
| **Was** | Continue-and-report (D) + opt-in retry with cost cap (C layered) — when one `parallel` subtask failed, the others kept running, every result was reported at the end, and a capped retry could re-run the failures. |
| **Now** | Keep the prefix — a failing task stops the `sequence` list, the completed tasks' commits are merged to the feature branch, and the retry resumes from the failed task. |
| **Changed** | 2026-07-12 |

**Why it changed.** The original answer was written for the `parallel` step,
whose subtasks were independent by construction (disjoint file ownership,
separate worktrees), so "keep going past a failure" was safe: the surviving
subtasks could not have depended on the failed one. The `sequence` step that
replaced it (see decision 8's history) inverts that premise — tasks run in
order precisely *because* later tasks may build on earlier ones. Running the
tail past a failed task would hand each agent a worktree missing work its
task assumes, which produces confused agents and spend with no expected value.

**What survives, and how.** The part of the original decision worth keeping
was never the literal "continue" — it was *don't discard paid-for work, and
make the retry pay only for what actually failed*. That is exactly what the
checkpoint preserves: when task k of n fails, tasks 1..k-1 are already
committed in the step's worktree, so the worktree is reset to the last
completed task's commit (discarding the failed task's debris) and merged to
the feature branch before the step fails. The step records the landed task
ids (`ExecutionDriver::sequence_checkpoints`), and every subsequent attempt's
plan resolution filters them out, so the retry resumes from the failed task
with its prompt naming the work already on the branch. The rewrite that
introduced the sequence step initially shipped the opposite (roll back
everything, re-run everything) — that was fallout, not a decision, which is
why this row exists.

**Boundaries.** Cancellation still rolls back — the user asked to stop, not
to bank partial work. A verifier verdict against the *complete* list still
rolls back too: every task "completed", so there is no failed-task boundary
to checkpoint at, and the verdict impugns the content rather than the
execution. And if the prefix merge itself fails (the feature branch moved and
conflicts), the step falls back to the old full rollback rather than spending
agent budget salvaging a partial prefix.

### 18 — Multi-feature concurrency

| | |
|---|---|
| **Was** | Strict serial (A) — one feature per project at a time. The project view shows a single "Current feature" slot plus a queued list. |
| **Now** | Concurrent — N features per project run at the same time. |
| **Changed** | 2026-07-12 |

**Why it changed.** Serial-per-project was the conservative default, chosen to
sidestep shared-state hazards rather than because a user wanted to wait. In
practice a project is a repo, and there is no reason two independent features
on one repo cannot be in flight at once — they touch different branches and
different worktrees. Waiting is a cost with no corresponding benefit.

**What made it safe to change.** The invariant was never actually enforced in
code (`feature_start` validated only the title and description), so features
*were* already running concurrently — just without anything guaranteeing they
would not collide. Two facts closed the gap:

* **Git is concurrency-safe here.** Git locks per-ref, and features touch
  disjoint refs (`feature/<slug>` and `feature/<slug>_subtask_*`). Eight
  concurrent features provisioning worktrees, committing, force-moving their
  own branch refs, and running `worktree prune` against one shared `.git`
  complete without a single failure.
* **Worktree paths are feature-scoped.** Worktree directories derive from
  `{repo_dir}_wt_{subtask_id}`, and `subtask_id` now carries the feature id.
  Before that, two features on one project derived the *same* directory, and
  provisioning force-removes its target — so starting feature B deleted feature
  A's live worktree and its uncommitted work. That was the concrete bug behind
  the old `parallel` step's removal.

**What this decision *requires* to hold.** Concurrency is only correct if
features share nothing mutable. The one place they still did was the
**dependency cache**: every worktree symlinked to the *same physical*
`{repo}/node_modules`, `{repo}/target`, `{repo}/.venv`. Feature B's install
overwrote feature A's, and — worse — a `verify` step's harness verdict could be
decided by another feature's build output, which then drove Demeteo's retry and
critic loops. The rule that replaces it:

> **Share content-addressed *download* caches; never share *build* output.**
> Download caches (the Cargo registry, npm's `_cacache`, the pip wheel cache)
> are immutable-by-content and safe to share across features. Build and install
> outputs (`node_modules`, `target`, `.venv`, `.next`) are per-branch state and
> must be per-feature.

Anything else added to a "cache" list must be classified against that rule
before it is shared.

**Still open:** a concurrency ceiling. N features × M tasks × one agent process
each is unbounded resource use. The per-project axis (how many features on one
repo) and the cross-project axis (how many anywhere — bounded by CPU/RAM, not
correctness) both want a limit.

### 20 — Conflict resolution UX

| | |
|---|---|
| **Was** | Smart cascade: auto-agent → manual → skip/abort, driven by a per-project `ConflictPolicy` (`always_gate` / `auto_agent` / `auto_human`), with a `ConflictResolver` port orchestrating it and a `subtask_merges` audit table recording every merge and conflict report. |
| **Now** | Inline resolution at the point of conflict: `steps/conflict_pass` for task-branch merges, the user-triggered "Resolve with agent" flow for upstream-sync conflicts. |
| **Changed** | 2026-07-12 |

**Why it changed.** The cascade was designed for the `parallel` step's world:
N independent subtask branches merging back separately, each merge a fresh
chance to conflict, needing an orchestrated policy for who resolves what. Two
things made it fiction rather than architecture. First, the `sequence` step
(decision 8's history) collapsed N merges into one, so the volume of
conflicts the cascade was sized for never materialized. Second, the steps
that do merge already hold everything a resolver needs — the worktree, the
conflict markers, and a way to spawn a session — so resolution grew up
*inside* the steps (`steps/conflict_pass`) instead of behind a port.

**What was deleted.** The `ConflictResolver` port and its
`CascadeConflictResolver` adapter (whose `resolve_via_agent` was a stub
returning "not implemented" and which was never even constructed in
composition); `MergeExecutor::merge_subtask_into_feature` / `skip_merge` /
`abort_in_progress` and the `subtask_merges` table they wrote (dropped in
migration V28 — it never held a row); the `precheck_merge` /
`MergePreCheck` preflight only that path called; and the `MergeOutcome` /
`SubtaskMerge` / `ConflictPolicy` domain types. The sync half of
`MergeExecutor` (`sync_feature_with_upstream`, `feature_syncs` audit) is
live and stays.

**Known loose end — closed by decision 57 (2026-10-08).**
`ProjectSettings.conflict_policy` was a stored string behind a "Conflict
Resolution Policy" dropdown, and nothing ever read it to make a decision.
Decision 40 planned to move it onto the `sync` node; that never happened, and
decision 57 removed the field and the dropdown instead, and migration V63
drops the column.

## 3. Cross-References

- **Domain model** (entities, value objects, aggregates, ports): [`DDD_MODEL.md`](DDD_MODEL.md)
- **Architecture** (hexagon, port surface, file layout, Tauri commands, frontend state): [`ARCHITECTURE.md`](ARCHITECTURE.md)
- **Open / deferred questions**: [`OPEN_QUESTIONS.md`](OPEN_QUESTIONS.md)
- **Reliability plan**: [`RELIABILITY_PLAN.md`](RELIABILITY_PLAN.md)
- **MCP integration** (decisions 45–53 in full): [`MCP_INTEGRATION.md`](MCP_INTEGRATION.md)
- **Agent runtime spec**: [`AGENT_INTEGRATION.md`](../AGENT_INTEGRATION.md)
- **Known platform issues**: [`KNOWN_ISSUES.md`](KNOWN_ISSUES.md)