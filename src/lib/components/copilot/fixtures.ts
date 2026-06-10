// Demo fixtures for the prototype. These stand in for what the Observer service
// would compute from a real session. Drive them from the dev harness.

import type { SessionSignals, TicketPayload, Diagnosis } from './types';

export type ScenarioKey = 'kb_failure' | 'system_error' | 'prompt_drift';

export const SCENARIOS: Record<
	ScenarioKey,
	{ label: string; signals: SessionSignals; excerpt: string[] }
> = {
	kb_failure: {
		label: 'KB retrieval failure',
		signals: {
			turns: 9,
			frustrationHits: 2,
			repetition: 1,
			systemErrors: 0,
			kbConnected: true,
			kbHits: 0,
			model: 'gpt-4o'
		},
		excerpt: [
			'User: summarize the q3 sales deck',
			'AI: I do not have access to that file...',
			'User: i uploaded it. use my docs',
			'AI: Here is a general overview of Q3 sales...',
			'User: no that is still wrong. fix this'
		]
	},
	system_error: {
		label: 'System error',
		signals: {
			turns: 5,
			frustrationHits: 1,
			repetition: 0,
			systemErrors: 2,
			kbConnected: false,
			kbHits: 0,
			model: 'gpt-4o'
		},
		excerpt: [
			'User: analyze this spreadsheet',
			'AI: [error: tool call failed - timeout]',
			'User: try again',
			'AI: [error: upstream 502]'
		]
	},
	prompt_drift: {
		label: 'Prompt drift (vague)',
		signals: {
			turns: 8,
			frustrationHits: 1,
			repetition: 2,
			systemErrors: 0,
			kbConnected: false,
			kbHits: 0,
			model: 'llama3.1'
		},
		excerpt: [
			'User: make it better',
			'AI: Could you clarify what you would like improved?',
			'User: the thing. just make it good',
			'AI: Here is a revised version...',
			'User: useless'
		]
	}
};

export function buildTicket(s: SessionSignals, d: Diagnosis, excerpt: string[]): TicketPayload {
	return {
		user_id: 'u_8842',
		org_id: 'TEMOT',
		session_id: 'sess_3f9a21',
		summary: `User struggled across ${s.turns} turns; ${d.title.toLowerCase()}.`,
		detected_issue: d.kind,
		sentiment_score: Number((-0.3 * s.frustrationHits).toFixed(2)),
		turn_count: s.turns,
		suggested_fix: d.suggestedPrompt || d.detail,
		chat_excerpt: excerpt,
		system_logs: {
			model: s.model,
			errors: s.systemErrors > 0 ? ['tool_call_failed: timeout', 'upstream_502'] : []
		}
	};
}
