<script lang="ts">
	// Embedded "Clippy" support Copilot — prototype orchestrator (support-first).
	//
	// Self-contained: no backend. The dev harness (bottom-left) drives the session
	// signals so you can watch the score cross the SOFT (5) and ESCALATE (8)
	// thresholds and the UI react. In production the signals arrive from the
	// Observer service over Socket.IO and this file mounts unchanged.
	//
	// Mounted once in src/routes/(app)/+layout.svelte so it is global across every
	// page and every model — no per-model filter opt-in required.

	import { onMount } from 'svelte';
	import { fade, fly } from 'svelte/transition';

	import ClippyAvatar from './ClippyAvatar.svelte';
	import CopilotPanel from './CopilotPanel.svelte';
	import CopilotModal from './CopilotModal.svelte';

	import type { SessionSignals, CopilotView } from './types';
	import { scoreSession, diagnose, SOFT_THRESHOLD, ESCALATE_THRESHOLD } from './scoring';
	import { SCENARIOS, buildTicket, type ScenarioKey } from './fixtures';

	export let dev = false;

	const clean: SessionSignals = {
		turns: 2,
		frustrationHits: 0,
		repetition: 0,
		systemErrors: 0,
		kbConnected: true,
		kbHits: 1,
		model: 'gpt-4o'
	};

	let signals: SessionSignals = { ...clean };
	let excerpt: string[] = SCENARIOS.kb_failure.excerpt;

	let manualView: CopilotView | null = null;
	let snoozed = false;
	let escalationDismissed = false;

	$: score = scoreSession(signals);
	$: diagnosis = diagnose(signals);
	$: ticket = buildTicket(signals, diagnosis, excerpt);

	let view: CopilotView = 'ambient';
	$: view = resolveView(score, manualView, snoozed, escalationDismissed);

	function resolveView(
		sc: number,
		manual: CopilotView | null,
		snz: boolean,
		escDismissed: boolean
	): CopilotView {
		if (sc >= ESCALATE_THRESHOLD && !escDismissed) return 'escalate';
		if (manual) return manual;
		if (snz) return 'ambient';
		if (sc >= SOFT_THRESHOLD) return 'soft';
		return 'ambient';
	}

	function openPanel() {
		manualView = 'panel';
		snoozed = false;
	}
	function closePanel() {
		manualView = null;
		snoozed = true;
	}
	function dismissNudge() {
		snoozed = true;
		manualView = null;
	}
	function escalate() {
		escalationDismissed = false;
		manualView = 'escalate';
	}
	function dismissModal() {
		escalationDismissed = true;
		snoozed = true;
		manualView = null;
	}

	// --- dev harness helpers ---
	function loadScenario(key: ScenarioKey) {
		signals = { ...SCENARIOS[key].signals };
		excerpt = SCENARIOS[key].excerpt;
		snoozed = false;
		escalationDismissed = false;
		manualView = null;
	}
	function bump(patch: Partial<SessionSignals>) {
		signals = { ...signals, ...patch };
		snoozed = false;
		escalationDismissed = false;
	}
	function reset() {
		signals = { ...clean };
		excerpt = SCENARIOS.kb_failure.excerpt;
		snoozed = false;
		escalationDismissed = false;
		manualView = null;
	}

	const btn =
		'rounded-md bg-gray-800 hover:bg-gray-700 px-2 py-1 text-[11px] text-left transition truncate';

	// --- dev harness: draggable + collapsible so it never blocks app UI ---
	let hx = 16;
	let hy = 88; // start near the top-left, clear of the bottom profile button
	let collapsed = false;
	let dragging = false;
	let dragOffX = 0;
	let dragOffY = 0;

	function harnessDown(e: PointerEvent) {
		dragging = true;
		dragOffX = e.clientX - hx;
		dragOffY = e.clientY - hy;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}
	function harnessMove(e: PointerEvent) {
		if (!dragging) return;
		hx = Math.max(0, e.clientX - dragOffX);
		hy = Math.max(0, e.clientY - dragOffY);
	}
	function harnessUp() {
		dragging = false;
	}

	// --- movable Clippy bubble/nudge: anchored bottom-right, default raised above the prompt ---
	let cRight = 16;
	let cBottom = 150; // px above the bottom so it clears the message input + its buttons
	let cDragging = false;
	let cMoved = false;
	let cPressX = 0;
	let cPressY = 0;
	let cGrabX = 0;
	let cGrabY = 0;

	onMount(() => {
		try {
			const saved = JSON.parse(localStorage.getItem('copilot:pos') || 'null');
			if (saved && typeof saved.right === 'number' && typeof saved.bottom === 'number') {
				cRight = saved.right;
				cBottom = saved.bottom;
			}
		} catch (e) {
			// ignore malformed storage
		}
	});

	function clippyDown(e: PointerEvent) {
		cDragging = true;
		cMoved = false;
		cPressX = e.clientX;
		cPressY = e.clientY;
		cGrabX = window.innerWidth - e.clientX - cRight;
		cGrabY = window.innerHeight - e.clientY - cBottom;
		(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
	}
	function clippyMove(e: PointerEvent) {
		if (!cDragging) return;
		if (Math.abs(e.clientX - cPressX) + Math.abs(e.clientY - cPressY) > 4) cMoved = true;
		if (!cMoved) return;
		cRight = Math.max(8, window.innerWidth - e.clientX - cGrabX);
		cBottom = Math.max(8, window.innerHeight - e.clientY - cGrabY);
	}
	function clippyUp() {
		cDragging = false;
		try {
			localStorage.setItem('copilot:pos', JSON.stringify({ right: cRight, bottom: cBottom }));
		} catch (e) {
			// ignore
		}
	}
</script>

<!-- Ambient resting bubble -->
{#if view === 'ambient'}
	<button
		on:pointerdown={clippyDown}
		on:pointermove={clippyMove}
		on:pointerup={() => {
			clippyUp();
			if (!cMoved) openPanel();
		}}
		transition:fade={{ duration: 150 }}
		style="right: {cRight}px; bottom: {cBottom}px;"
		class="fixed z-[60] flex items-center gap-2 rounded-full pl-2 pr-3.5 py-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-850 shadow-lg hover:shadow-xl text-gray-700 dark:text-gray-200 transition cursor-grab active:cursor-grabbing touch-none select-none"
		title="SecureAI Copilot — drag to move"
	>
		<span class="text-sky-500"><ClippyAvatar size={24} /></span>
		<span class="text-sm font-medium">Need a hand?</span>
	</button>
{/if}

<!-- Soft inline nudge -->
{#if view === 'soft'}
	<div
		transition:fly={{ y: 16, duration: 180 }}
		style="right: {cRight}px; bottom: {cBottom}px;"
		class="fixed z-[60] w-[26rem] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-850 shadow-xl p-3.5"
	>
		<div class="flex items-start gap-3">
			<span
				class="text-sky-500 mt-0.5 cursor-grab active:cursor-grabbing touch-none"
				title="Drag to move"
				on:pointerdown={clippyDown}
				on:pointermove={clippyMove}
				on:pointerup={clippyUp}
				role="button"
				tabindex="-1"
			>
				<ClippyAvatar size={28} mood="concerned" />
			</span>
			<div class="flex-1 min-w-0">
				<div class="text-sm text-gray-800 dark:text-gray-100">
					This isn't landing. {diagnosis.detail}
				</div>
				<div class="flex items-center gap-2 mt-3">
					<button
						on:click={openPanel}
						class="rounded-full px-3 py-1.5 text-sm font-medium bg-black text-white dark:bg-white dark:text-black hover:opacity-90 transition"
						>{diagnosis.cta}</button
					>
					<button
						on:click={dismissNudge}
						class="rounded-full px-3 py-1.5 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-850 transition"
						>No thanks</button
					>
				</div>
			</div>
			<button
				on:click={dismissNudge}
				class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg leading-none"
				aria-label="Dismiss">&times;</button
			>
		</div>
	</div>
{/if}

<!-- Side panel: diagnosis + suggested prompt -->
{#if view === 'panel'}
	<CopilotPanel
		{diagnosis}
		{signals}
		{score}
		on:close={closePanel}
		on:escalate={escalate}
	/>
{/if}

<!-- Hard intervention: escalation modal with ticket preview -->
{#if view === 'escalate'}
	<CopilotModal {ticket} {diagnosis} on:dismiss={dismissModal} on:submit={dismissModal} />
{/if}

<!-- Dev harness (prototype only) — draggable via header, collapsible -->
{#if dev}
	<div
		class="fixed z-[70] w-72 rounded-2xl bg-gray-900 text-gray-100 border border-gray-700 shadow-2xl text-xs select-none"
		style="left: {hx}px; top: {hy}px;"
	>
		<!-- drag handle / header -->
		<div
			class="flex items-center justify-between gap-2 px-3 py-2 cursor-move touch-none {collapsed
				? ''
				: 'border-b border-gray-700'}"
			on:pointerdown={harnessDown}
			on:pointermove={harnessMove}
			on:pointerup={harnessUp}
			role="toolbar"
			tabindex="-1"
		>
			<span class="font-semibold flex items-center gap-1.5 whitespace-nowrap">
				<span class="text-gray-500">⠿</span> Copilot harness
			</span>
			<div class="flex items-center gap-1.5">
				<span
					class="px-2 py-0.5 rounded-full text-[11px] {score >= ESCALATE_THRESHOLD
						? 'bg-red-500/20 text-red-300'
						: score >= SOFT_THRESHOLD
							? 'bg-amber-500/20 text-amber-300'
							: 'bg-emerald-500/20 text-emerald-300'}"
				>
					{score} · {view}
				</span>
				<button
					class="text-gray-400 hover:text-gray-100 px-1 leading-none"
					on:click={() => (collapsed = !collapsed)}
					title={collapsed ? 'Expand' : 'Collapse'}>{collapsed ? '▸' : '▾'}</button
				>
			</div>
		</div>

		{#if !collapsed}
			<div class="p-3 pt-2">
				<div class="text-[11px] text-gray-400 mb-1">Load scenario</div>
		<div class="grid grid-cols-3 gap-1 mb-2">
			<button class={btn} on:click={() => loadScenario('kb_failure')}>KB fail</button>
			<button class={btn} on:click={() => loadScenario('system_error')}>Sys err</button>
			<button class={btn} on:click={() => loadScenario('prompt_drift')}>Drift</button>
		</div>

		<div class="text-[11px] text-gray-400 mb-1">Nudge signals</div>
		<div class="grid grid-cols-2 gap-1 mb-2">
			<button class={btn} on:click={() => bump({ turns: signals.turns + 1 })}
				>+ turn ({signals.turns})</button
			>
			<button class={btn} on:click={() => bump({ frustrationHits: signals.frustrationHits + 1 })}
				>+ frustration</button
			>
			<button class={btn} on:click={() => bump({ repetition: signals.repetition + 1 })}
				>+ repeat</button
			>
			<button class={btn} on:click={() => bump({ systemErrors: signals.systemErrors + 1 })}
				>+ error</button
			>
		</div>

				<button
					class="w-full rounded-md bg-gray-700 hover:bg-gray-600 px-2 py-1 text-[11px] transition"
					on:click={reset}>reset session</button
				>
			</div>
		{/if}
	</div>
{/if}
