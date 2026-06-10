# SecureAI Copilot — Context

**Created By:** Harry Park (harry@tromml.com)
**Created Date:** 2026-06-10
**Last Updated By:** Harry Park (harry@tromml.com)
**Last Updated:** 2026-06-10 12:29

---

Key files, decisions, and dependencies for the embedded "Clippy" onboarding + support agent. See `secureai-copilot-plan.md` for the full plan and `secureai-copilot-tasks.md` for the checklist.

## Key files

| Path | Role |
|---|---|
| `src/lib/components/copilot/` | All Copilot UI + logic (self-contained, additive) |
| `src/lib/components/copilot/Copilot.svelte` | Orchestrator: state machine, ambient bubble, soft nudge, draggable harness |
| `src/lib/components/copilot/scoring.ts` | Deterministic scoring engine (design-doc weights/thresholds) |
| `src/lib/components/copilot/CopilotPanel.svelte` | Side-panel diagnosis + "Use this prompt" |
| `src/lib/components/copilot/CopilotModal.svelte` | Escalation modal + ticket preview |
| `src/lib/components/copilot/{types,fixtures}.ts` | Types; demo scenarios + ticket builder |
| `src/routes/(app)/+layout.svelte` | Global mount point (2 lines) |
| `src/lib/components/chat/Chat.svelte` | **The one hot seam** — Phase 1 active-chat signal tap (~15 lines, not yet done) |
| `backend/open_webui/utils/chat.py:152` | `generate_chat_completion` — reuse to call the tenant's own models in-tenant |
| `backend/open_webui/routers/openai.py` | Native Azure support (`azure: true`, `api_version`, `model_ids`, `convert_to_azure_payload`) |

## Key decisions

- **Fork, not Filter.** Filters are request-scoped, can't render UI, and attach per-model (Sudip's blocker). The Clippy overlay is a frontend feature mounted once in `(app)/+layout.svelte` — global, no per-model opt-in.
- **Minimal core surface.** Everything additive in `copilot/` + a future `routers/copilot.py`. Only core intrusions: 2 lines in `(app)/+layout.svelte` and a planned ~15-line tap in `Chat.svelte`. Track `upstream/dev`; smoke-test the four states after each rebase.
- **Their model/data/endpoint; our prompts/knowledge/logic; one consent-gated egress.** The Copilot's LLM calls ride the tenant's own configured deployment via `generate_chat_completion`; the only thing that leaves the tenant is a user-approved support ticket.
- **Determinism = decisions-in-code + prose-in-LLM.** Scoring/classification are deterministic heuristics; the LLM only writes the improved-prompt text, at `temperature=0`, structured output, optional `seed`.
- **Recommend a dedicated copilot deployment** per tenant (e.g. `gpt-4.1-nano`) for isolation/governance/cost.

## Environment / dependencies

- Fork: `parkerdaminer/open-webui`, branch `feature/copilot-prototype`, upstream `open-webui/open-webui` (v0.9.6).
- **Python 3.12** (pinned via `.python-version`) — **not 3.14** (`requires-python >=3.11,<3.13`; 3.14 caused `ModuleNotFoundError: typer`).
- Run: backend `cd backend && export WEBUI_SECRET_KEY=... && uv run uvicorn open_webui.main:app --host 0.0.0.0 --port 8080 --reload`; frontend `npx vite dev --host --port 5173`. Frontend calls `localhost:8080/api/v1` directly.
- **Models:** tenant Azure OpenAI `securechat-openai-dev` wired as an Azure-v1 connection (`/openai/v1`, `azure:true`, `model_ids` whitelist of the 7 chat deployments). Verified end-to-end (gpt-4.1-mini, o4-mini, gpt-5-mini all respond). Azure `/models` returns the whole catalog (167) — hence the `model_ids` whitelist.

## SESSION PROGRESS (2026-06-10 - hkpark)

### ✅ COMPLETED (Updated by: hkpark @ 12:29)
- Fork cloned; Python 3.12 env fixed; running locally against tenant Azure.
- Prototype built: 4 states + deterministic scoring + draggable/persisted overlay + dev harness.
- Azure connection added via admin API (`model_ids` whitelist); verified live completions.
- Plan authored (`secureai-copilot-plan.md`).

### NEXT IMMEDIATE STEPS
1. Open draft PR (this commit).
2. Phase 1 (P1-lite): `Chat.svelte` reactive tap → `copilotSignals` store → Copilot reads real signals.
3. Phase 3: wire "Use this prompt" to a real `generate_chat_completion` call (temp 0, structured output).

### GOTCHAS
- `dev.sh` runs raw uvicorn → **must** set `WEBUI_SECRET_KEY` or auth won't start.
- `uv sync` from a newer local uv rewrites `uv.lock` (revision 2→3, ~3k lines) — keep that churn out of feature PRs.
- The `(app)` layout only renders after backend config loads, so a no-backend preview route renders blank.
