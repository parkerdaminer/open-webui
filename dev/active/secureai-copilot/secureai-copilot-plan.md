# SecureAI Copilot — Plan

**Created By:** Harry Park (harry@tromml.com)
**Created Date:** 2026-06-10
**Last Updated By:** Harry Park (harry@tromml.com)
**Last Updated:** 2026-06-10 12:29

---

> The embedded "Clippy" onboarding + support agent for OpenWebUI.
> Status: **draft for review** · Owner: Harry · Last updated: 2026-06-10
> Supersedes the absorbed Notion page *"TEMOT OpenWebUI Onboarding & Support Build"* (now SecureAI Adoption Measurement & Improvement v1 · Work stream 2). Resolves spikes **ENG-2614** (onboarding triggers) and **ENG-2615** (support frustration thresholds).

---

## 0. North star

An in-product agent that **watches what a user is doing in OpenWebUI and helps in the moment** — surfacing features when they're new or stuck, rewriting weak prompts, diagnosing why the AI is failing, and (with consent) escalating recurring problems back to us as support tickets.

It turns a SecureAI deployment from a **one-time install** into a **recurring managed service** that rolls out across tenants: **TEMOT → OK4WD → industry.**

### The one design tenet everything hangs off

> **Their model, their data, their endpoint. Our prompts, our knowledge, our logic. One consent-gated egress.**

The Copilot never widens the customer's trust boundary. Its LLM calls ride the tenant's own configured models (e.g. their Azure OpenAI deployment); the only thing that ever leaves the tenant is a support ticket the user explicitly approves. That sentence is the whole security pitch — the architecture exists to keep it literally true.

### Why a fork, not a Filter (settled)

OpenWebUI Filters run only inside the chat-completion request cycle — invisible until the user hits send, unable to render UI, and (Sudip's blocker) attached per-model. The Clippy vision needs to watch behaviour *between* messages and render a persistent overlay on every page. That is a **frontend feature of the fork**, mounted once in `src/routes/(app)/+layout.svelte`, live for every user and every model with zero per-model opt-in.

---

## 1. Architecture

```
                        ┌─────────────────────────────────────────────┐
   user activity ──────▶│  ACTIVITY SPINE (frontend)                   │
   (chat, nav, idle)    │  taps active chat + route + feature usage    │
                        └───────────────┬─────────────────────────────┘
                                        │ signals (turns, frustration,
                                        │ repetition, errors, kb-hits)
                                        ▼
                        ┌─────────────────────────────────────────────┐
                        │  SCORING ENGINE  (deterministic, in code)    │
                        │  per-tenant thresholds → decision: which     │
                        │  intervention, what category, what knowledge │
                        └───────────────┬─────────────────────────────┘
                  score < threshold ◀───┤  (most of the time: nothing.
                  → stay silent          │   no model, no egress.)
                                        ▼  score ≥ threshold
                        ┌─────────────────────────────────────────────┐
                        │  AGENT ENGINE  (in-tenant LLM)               │
                        │  Tromml system prompt + few-shot + RAG       │
                        │  → tenant's chosen deployment (we pick)      │
                        │  temp 0 · structured output · deterministic  │
                        └───────────────┬─────────────────────────────┘
                                        ▼
                        ┌─────────────────────────────────────────────┐
                        │  INTERVENTION UI  (Copilot overlay)          │
                        │  ambient · soft nudge · panel · escalation   │
                        └───────────────┬─────────────────────────────┘
                                        ▼  user approves
                        ┌─────────────────────────────────────────────┐
                        │  ESCALATION  ──► HubSpot ticket  ◀ ONLY      │
                        │  (consent-gated; the single external egress) │
                        └─────────────────────────────────────────────┘

   OBSERVER / TELEMETRY (backend, cross-session)  ── aggregates failure
   patterns into the compounding managed-service intelligence loop.
```

**Where it lives in the fork (minimal core surface):**

| Concern | Location | Touches core? |
|---|---|---|
| All Copilot UI + logic | `src/lib/components/copilot/` (self-contained) | no |
| Global mount | `src/routes/(app)/+layout.svelte` (1 line) | 2 lines |
| **Active-chat signal tap** | `src/lib/components/chat/Chat.svelte` (the one unavoidable seam) | ~15 lines |
| In-tenant LLM call | reuse `backend/.../utils/chat.py:generate_chat_completion` | additive |
| Observer / config / ticketing | new `backend/.../routers/copilot.py` | additive router |

The Chat.svelte tap is the **only** intrusion into a hot upstream file — see §6 for how we keep that conflict-free.

---

## 2. The two agents (one overlay, two scoring paths)

| | **Onboarding agent** | **Support agent** |
|---|---|---|
| Posture | Proactive | Reactive |
| Fires on | new user · feature never used · empty-state moments | high turns · frustration words · repetition · system errors |
| Action | surface a feature, offer a tour, recommend a saved prompt | diagnose → rewrite prompt → (consent) open ticket |
| Stakes | low (a missed nudge costs nothing) | high (bad timing = the Clippy trap) |
| Business role | adoption / time-to-value | the recurring managed-service margin |

They share the activity spine and the overlay; they differ only in trigger logic and tone. Build the **support agent first** (higher value, matches the design doc), onboarding second.

---

## 3. Phased delivery

Each phase: **goal · scope · key changes · acceptance · size.** Sizes are T-shirt (S ≈ days, M ≈ 1–2 wks, L ≈ 2–3 wks) and assume one engineer + Claude.

### Phase 0 — Foundations & prototype ✅ *(done this session)*
- Fork stood up (`parkerdaminer/open-webui`, branch `feature/copilot-prototype`), Python 3.12 env, running locally against the tenant's **Azure OpenAI** (`securechat-openai-dev`: gpt-4.1 family, gpt-5-mini/nano, o3/o4-mini).
- Self-contained `copilot/` prototype: states (ambient bubble, soft nudge, side-panel diagnosis, escalation modal), deterministic scoring engine (the design-doc weights), draggable/persisted overlay + dev harness.
- **Acceptance:** all four states demo-able via the harness; compiles clean; mounted globally. ✅

### Phase 1 — Activity Spine (real signals, not the harness) · **M**
- **P1-lite (frontend):** reactive block in `Chat.svelte` computing `{turns, frustrationHits, systemErrors}` from `history.messages` into a new `copilotSignals` store; Copilot reads the store; harness demoted to a manual override/debug toggle.
- **P1-full (backend):** `routers/copilot.py` + Socket.IO `copilot:activity` events for cross-session, cross-page signals (navigation, idle, feature-first-seen) and persistence.
- **Acceptance:** open a real chat, type something exasperated → score climbs and nudge fires **with no buttons**. Harness still works as override.
- **Risk:** `Chat.svelte` is the hot seam — keep the tap to a single reactive export (§6).

### Phase 2 — Deterministic Scoring Engine (productionised) · **M + ongoing**
- Lift the prototype `scoring.ts` weights into **per-tenant config**; add repetition (string/embedding similarity) and KB-retrieval signals; resolve **ENG-2614/2615** by tuning against real TEMOT sessions.
- Keep this 100% code — no LLM. This is the deterministic, auditable core.
- **Acceptance:** thresholds configurable per tenant; documented precision/recall on a labelled session set; no LLM in the scoring path.
- **Risk:** false positives are the product's life-or-death — see §8.

### Phase 3 — Agent Engine (in-tenant LLM, deterministic) · **M**
- `generate_chat_completion` call to the **tenant's chosen deployment** (configurable; recommend a dedicated `gpt-4.1-nano` copilot deployment). `temperature=0`, **structured JSON output** `{kind, improved_prompt, reason}`, optional `seed`.
- Wire the existing **"Use this prompt"** button to a real model-generated rewrite of the user's on-screen draft.
- **Decisions stay in code (Phase 2); the LLM only writes prose.** That split is what makes it "deterministic enough" for governance.
- **Acceptance:** trigger nudge on a real chat → model-generated rewrite drops into the message box; verified `response_format`/`seed` pass through OpenWebUI's Azure payload filter at the chosen api-version.
- **Size note:** S–M; the call itself is already proven working this session.

### Phase 4 — Knowledge layer (the moat) · **L**
- Three escalating levels: (1) curated **Tromml system prompt** (prompt-engineering playbook); (2) **few-shot exemplars** (bad prompt → great rewrite); (3) **RAG** over a Tromml knowledge base (feature docs, fix recipes, customer workflows) embedded with the tenant's own `text-embedding-3-large` — same in-tenant story.
- **Acceptance:** rewrites cite real product capability, measurably beat a generic-LLM baseline in blind eval; knowledge pack is versioned and per-tenant overridable.
- **Why it matters:** this is what makes it *yours* and not "ChatGPT with googly eyes."

### Phase 5 — Support escalation + ticketing (the one egress) · **M**
- Escalation modal → consent → ticket payload (design-doc §8 schema) → HubSpot webhook from `routers/copilot.py`.
- **Hard rule:** nothing leaves the tenant without explicit user approval; redaction pass on transcript; full audit entry.
- **Acceptance:** approved escalation creates a real HubSpot ticket with transcript + diagnosis; declined escalation sends nothing; every egress is logged.

### Phase 6 — Onboarding / feature-discovery agent · **L**
- Track feature-first-seen; proactive tips ("you've never attached a doc"), tours, saved-prompt recommendations. Onboarding scoring path on the shared spine.
- **Acceptance:** new user sees contextual onboarding without nagging; dismiss/"don't show again" honoured forever.

### Phase 7 — Admin & governance · **L**
- Per-tenant admin surface: which endpoint/model the Copilot uses, thresholds, knowledge pack, **global kill switch**, escalation on/off, data-retention controls, audit log viewer.
- **Acceptance:** a tenant admin can fully configure and disable the Copilot; passes a security review (trust-boundary doc + audit trail).

### Phase 8 — Telemetry & the compounding loop · **L**
- Observer aggregates **failure patterns across sessions** (not individual transcripts) into product-level intelligence: what features confuse users, which prompts fail, where the model underperforms. This is the managed-service value — proactive fixes, not just reactive tickets.
- **Acceptance:** a weekly per-tenant "what's going wrong" report generated from aggregated, privacy-safe signals.

### Phase 9 — Multi-tenant packaging & rollout · **ongoing**
- Tenant config bootstrap, versioned releases of the fork, upstream-merge cadence, install/upgrade runbook. Pilot TEMOT → template OK4WD → productise for industry.
- **Acceptance:** a second tenant (OK4WD) onboarded from a documented runbook in < 1 day.

---

## 4. Recommended critical path → **TEMOT Pilot v1**

Be ambitious in vision, ruthless in sequencing. The minimum slice that delivers real value to TEMOT and proves the model:

**P1-lite → P3 (prompt rewrite) → P4 level 1–2 (system prompt + few-shot) → P5 (escalation).**

That gives a Copilot that, on a real chat, detects frustration, rewrites the user's prompt using *your* expertise via *their* Azure model, and escalates with consent — the full loop, in-tenant, defensible. Onboarding (P6), RAG (P4.3), backend observer (P1-full), and admin (P7) follow once the pilot proves timing/thresholds.

---

## 5. Determinism & safety model

- **Decisions in code, prose in the LLM.** Which intervention fires, the failure category, which knowledge to inject → deterministic heuristics. Only the *wording* of a suggestion comes from the model.
- LLM calls: `temperature=0`, fixed system prompt, structured output, optional `seed`. Verify Azure honours these through OpenWebUI's `get_azure_allowed_params` filter at the chosen api-version (a build-time check, not an assumption).
- Guardrails: dismiss / snooze / "don't show again" on every state; per-session intervention cap (no nagging); rate limits on the agent engine; redaction before any escalation.

## 6. Fork-maintenance strategy

OpenWebUI ships ~weekly; every line we bury in core files is a future merge conflict.
- Everything in `src/lib/components/copilot/` + `routers/copilot.py` is **additive** — upstream never touches it.
- The **only** core intrusions: 2 lines in `(app)/+layout.svelte` and ~15 in `Chat.svelte`. Keep the Chat.svelte tap to a single reactive statement exporting a signals object — small, stable, trivially re-applied.
- Track `upstream/dev`; rebase the feature branch on each upstream minor; CI smoke-test the four Copilot states after every rebase.

## 7. Metrics & success criteria

- **Onboarding:** feature-adoption lift, time-to-first-value, tour completion.
- **Support:** frustration→resolution rate, tickets deflected, **escalation precision** (the don't-cry-wolf metric — false interventions per session is the number that kills or saves this).
- **Business:** recurring managed-service margin per tenant, # tenants live, OK4WD onboarding time.

## 8. Risks & open questions

1. **Clippy timing / false positives — existential.** The entire product is the threshold logic. Ship bad thresholds and it's a churn accelerator with googly eyes. *Mitigation:* P2 tuning against labelled sessions (ENG-2614/2615); hard per-session caps; aggressive dismiss/snooze.
2. **Fork-maintenance tax.** *Mitigation:* §6.
3. **Determinism vs LLM tension.** *Mitigation:* the code/prose split in §5; honest framing in the security review ("logic is deterministic; model is narrow, temp 0, in-tenant").
4. **TEMOT security review.** A thing that reads chats and phones home is scrutinised hard. *Mitigation:* the one-egress architecture, consent gating, audit log, trust-boundary doc (P7).
5. **Open:** thresholds (spikes); knowledge-base sourcing & curation for P4; whether TEMOT provisions a dedicated copilot deployment; RAG vs few-shot sufficiency for v1.

## 9. Appendix — current prototype status (what's real vs faked)

| Piece | State |
|---|---|
| Overlay + 4 states + draggable/persisted | **real** (frontend) |
| Scoring engine (design-doc weights) | **real**, but harness-fed |
| Signals from active chat | **faked** → Phase 1 |
| Diagnosis / prompt rewrite | **canned heuristic** → Phase 3–4 |
| In-tenant LLM call | **proven working** (gpt-4.1-mini/o4-mini/gpt-5-mini via tenant Azure) |
| Ticket creation | **toast only** → Phase 5 |
| Network egress from Copilot | **none** today |

---

*Review notes welcome inline. Once approved, Phase 1 (P1-lite) is the first commit.*
