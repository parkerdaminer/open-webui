// Scoring engine — pure functions, no LLM calls.
//
// Weights/thresholds are lifted straight from the design doc (section 6).
// ENG-2614 / ENG-2615 are the spikes that will tune these against real sessions,
// so they live in one place on purpose.

import type { SessionSignals, CopilotView, Diagnosis } from './types';

export const WEIGHTS = {
	highTurns: 2, // turns > TURN_THRESHOLD
	frustration: 3, // any frustration keyword
	repetition: 2, // repeated / near-duplicate prompt
	systemError: 4 // any API / tool / timeout error
};

export const TURN_THRESHOLD = 6;
export const SOFT_THRESHOLD = 5; // soft in-chat intervention
export const ESCALATE_THRESHOLD = 8; // hard intervention -> support ticket

export const FRUSTRATION_LEXICON = [
	"this isn't working",
	'why is it doing this',
	'wrong',
	'useless',
	'fix this',
	'not what i asked',
	"doesn't work",
	'still broken'
];

export function scoreSession(s: SessionSignals): number {
	let score = 0;
	if (s.turns > TURN_THRESHOLD) score += WEIGHTS.highTurns;
	if (s.frustrationHits > 0) score += WEIGHTS.frustration;
	if (s.repetition > 0) score += WEIGHTS.repetition;
	if (s.systemErrors > 0) score += WEIGHTS.systemError;
	return score;
}

export function scoreBreakdown(s: SessionSignals) {
	return [
		{
			label: `turns > ${TURN_THRESHOLD}`,
			points: s.turns > TURN_THRESHOLD ? WEIGHTS.highTurns : 0,
			active: s.turns > TURN_THRESHOLD
		},
		{
			label: 'frustration',
			points: s.frustrationHits > 0 ? WEIGHTS.frustration : 0,
			active: s.frustrationHits > 0
		},
		{
			label: 'repetition',
			points: s.repetition > 0 ? WEIGHTS.repetition : 0,
			active: s.repetition > 0
		},
		{
			label: 'system error',
			points: s.systemErrors > 0 ? WEIGHTS.systemError : 0,
			active: s.systemErrors > 0
		}
	];
}

export function stateForScore(score: number): CopilotView {
	if (score >= ESCALATE_THRESHOLD) return 'escalate';
	if (score >= SOFT_THRESHOLD) return 'soft';
	return 'ambient';
}

export function countFrustration(text: string): number {
	const t = text.toLowerCase();
	return FRUSTRATION_LEXICON.reduce((n, kw) => (t.includes(kw) ? n + 1 : n), 0);
}

// Cheap heuristic diagnosis. In production the Agent Engine (LLM) produces the
// title/detail/suggestedPrompt; the kind classification stays a fast heuristic.
export function diagnose(s: SessionSignals): Diagnosis {
	if (s.systemErrors > 0) {
		return {
			kind: 'system_error',
			title: 'The model hit a system error',
			detail:
				'One or more requests failed (API error, timeout, or tool failure). This usually is not your prompt.',
			suggestedPrompt: '',
			cta: 'Retry / get help'
		};
	}
	if (s.kbConnected && s.kbHits === 0) {
		return {
			kind: 'knowledge_base',
			title: 'Your documents are not being used',
			detail:
				'A knowledge base is connected but no documents were retrieved for these answers, so the model is guessing.',
			suggestedPrompt:
				'Using the Q3 sales deck I uploaded, summarize the three biggest revenue drivers and cite the slide numbers.',
			cta: 'Use this prompt'
		};
	}
	return {
		kind: 'prompt',
		title: 'The prompt may be too vague',
		detail:
			'The model does not have enough to go on. Adding your goal and the data to use usually fixes it.',
		suggestedPrompt:
			'Act as a sales analyst. Using my uploaded data, list the top 3 accounts by Q3 growth and explain each in one sentence.',
		cta: 'Use this prompt'
	};
}
