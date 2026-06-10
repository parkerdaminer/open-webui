// Embedded "Clippy" support Copilot — shared types.
//
// Prototype scope: support-first (frustration -> fix -> ticket). No backend.
// In production these signals are produced by the Observer service and pushed
// to the frontend over the existing Socket.IO channel (see plan P1).

export type CopilotView = 'hidden' | 'ambient' | 'soft' | 'panel' | 'escalate';

export type DiagnosisKind = 'prompt' | 'knowledge_base' | 'model_mismatch' | 'system_error';

export interface SessionSignals {
	turns: number; // user/assistant exchanges in this session
	frustrationHits: number; // frustration-keyword matches
	repetition: number; // near-duplicate retries detected
	systemErrors: number; // API / tool / timeout errors
	kbConnected: boolean; // is a knowledge base attached to this chat?
	kbHits: number; // retrieval successes this session
	model: string;
}

export interface Diagnosis {
	kind: DiagnosisKind;
	title: string;
	detail: string;
	suggestedPrompt: string; // empty when no prompt rewrite applies
	cta: string; // primary action label
}

// Mirrors the ticket payload in the design doc (section 8).
export interface TicketPayload {
	user_id: string;
	org_id: string;
	session_id: string;
	summary: string;
	detected_issue: string;
	sentiment_score: number;
	turn_count: number;
	suggested_fix: string;
	chat_excerpt: string[];
	system_logs: {
		model: string;
		errors: string[];
	};
}
