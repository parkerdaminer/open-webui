# SecureAI Copilot — Tasks

**Created By:** Harry Park (harry@tromml.com)
**Created Date:** 2026-06-10
**Last Updated By:** Harry Park (harry@tromml.com)
**Last Updated:** 2026-06-10 12:29

---

Checklist tracking `secureai-copilot-plan.md`. Sizes: S ≈ days, M ≈ 1–2 wks, L ≈ 2–3 wks.

## Phase 0 — Foundations & prototype ✅
- [x] Fork stood up; Python 3.12 env; running against tenant Azure
- [x] Self-contained `copilot/` prototype: 4 states + scoring + draggable/persisted overlay + dev harness
- [x] Azure connection wired (`model_ids` whitelist); live completions verified
- [x] Plan authored
- [x] Draft PR opened

## Phase 1 — Activity Spine (real signals) · M
- [ ] P1-lite: reactive tap in `Chat.svelte` → `copilotSignals` store (turns, frustrationHits, systemErrors)
- [ ] Copilot reads the store; harness demoted to override/debug
- [ ] P1-full: `routers/copilot.py` + Socket.IO `copilot:activity` (nav, idle, feature-first-seen) + persistence
- [ ] Acceptance: real chat → score climbs → nudge fires with no buttons

## Phase 2 — Deterministic Scoring Engine · M + ongoing
- [ ] Lift weights into per-tenant config
- [ ] Add repetition (similarity) + KB-retrieval signals
- [ ] **ENG-2614 / ENG-2615**: tune thresholds against labelled TEMOT sessions
- [ ] Acceptance: documented precision/recall; no LLM in scoring path

## Phase 3 — Agent Engine (in-tenant LLM) · S–M
- [ ] `generate_chat_completion` to tenant's chosen deployment; temp 0; structured output `{kind, improved_prompt, reason}`
- [ ] Verify `response_format`/`seed` pass OpenWebUI's Azure payload filter at the api-version
- [ ] Wire "Use this prompt" to the real model-generated rewrite
- [ ] Acceptance: trigger nudge → model rewrite drops into the message box

## Phase 4 — Knowledge layer (the moat) · L
- [ ] L1: curated Tromml system prompt (prompt-engineering playbook)
- [ ] L2: few-shot exemplars (bad prompt → great rewrite)
- [ ] L3: RAG over Tromml KB embedded with tenant's `text-embedding-3-large`
- [ ] Acceptance: beats generic-LLM baseline in blind eval; versioned, per-tenant overridable

## Phase 5 — Support escalation + ticketing · M
- [ ] Escalation modal → consent → ticket payload → HubSpot webhook
- [ ] Redaction pass + audit entry; nothing leaves without approval
- [ ] Acceptance: approved → real ticket; declined → nothing sent; every egress logged

## Phase 6 — Onboarding / feature-discovery agent · L
- [ ] Track feature-first-seen; proactive tips/tours/saved-prompt recs
- [ ] Acceptance: contextual onboarding without nagging; "don't show again" honoured

## Phase 7 — Admin & governance · L
- [ ] Per-tenant config UI: endpoint/model, thresholds, knowledge pack, kill switch, escalation toggle, retention
- [ ] Acceptance: admin can configure + fully disable; passes security review

## Phase 8 — Telemetry & compounding loop · L
- [ ] Observer aggregates cross-session failure patterns (privacy-safe)
- [ ] Acceptance: weekly per-tenant "what's going wrong" report

## Phase 9 — Multi-tenant packaging & rollout · ongoing
- [ ] Tenant config bootstrap; versioned releases; upstream-merge cadence; install/upgrade runbook
- [ ] Acceptance: onboard OK4WD from the runbook in < 1 day

## Critical path → TEMOT Pilot v1
P1-lite → P3 (prompt rewrite) → P4 L1–2 → P5 (escalation).
