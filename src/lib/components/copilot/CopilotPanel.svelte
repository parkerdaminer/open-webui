<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { fly } from 'svelte/transition';
	import { toast } from 'svelte-sonner';

	import ClippyAvatar from './ClippyAvatar.svelte';
	import { scoreBreakdown } from './scoring';
	import type { Diagnosis, SessionSignals } from './types';

	export let diagnosis: Diagnosis;
	export let signals: SessionSignals;
	export let score = 0;

	const dispatch = createEventDispatcher();

	$: breakdown = scoreBreakdown(signals);

	function usePrompt() {
		toast.success('Prompt applied to your message box');
		dispatch('useprompt');
	}
</script>

<div
	transition:fly={{ x: 24, duration: 200 }}
	class="fixed top-0 right-0 z-[60] h-full w-[22rem] max-w-[90vw] bg-white dark:bg-gray-900 border-l border-gray-100 dark:border-gray-850 shadow-2xl flex flex-col"
>
	<div
		class="flex items-center justify-between px-4 py-3 border-b border-gray-50 dark:border-gray-850"
	>
		<div class="flex items-center gap-2">
			<span class="text-sky-500"><ClippyAvatar size={26} mood="concerned" /></span>
			<span class="font-medium text-gray-800 dark:text-gray-100">Copilot</span>
		</div>
		<button
			on:click={() => dispatch('close')}
			class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none"
			aria-label="Close">&times;</button
		>
	</div>

	<div class="flex-1 overflow-y-auto px-4 py-4 space-y-5 text-sm">
		<div>
			<div class="text-xs uppercase tracking-wide text-gray-400 mb-2">Diagnosis</div>
			<div class="font-medium text-gray-800 dark:text-gray-100">{diagnosis.title}</div>
			<p class="text-gray-600 dark:text-gray-400 mt-1">{diagnosis.detail}</p>
		</div>

		<div>
			<div class="text-xs uppercase tracking-wide text-gray-400 mb-2">Why I stepped in</div>
			<ul class="space-y-1">
				{#each breakdown as b}
					<li
						class="flex items-center justify-between {b.active
							? 'text-gray-800 dark:text-gray-200'
							: 'text-gray-300 dark:text-gray-600'}"
					>
						<span class="flex items-center gap-2"><span>{b.active ? '●' : '○'}</span>{b.label}</span>
						<span class="tabular-nums">{b.points ? '+' + b.points : '—'}</span>
					</li>
				{/each}
			</ul>
			<div
				class="flex items-center justify-between mt-2 pt-2 border-t border-gray-50 dark:border-gray-850 font-medium"
			>
				<span>session risk</span><span class="tabular-nums">{score}</span>
			</div>
		</div>

		{#if diagnosis.suggestedPrompt}
			<div>
				<div class="text-xs uppercase tracking-wide text-gray-400 mb-2">Try this prompt</div>
				<div class="rounded-xl bg-gray-50 dark:bg-gray-850 p-3 text-gray-700 dark:text-gray-200">
					{diagnosis.suggestedPrompt}
				</div>
				<button
					on:click={usePrompt}
					class="mt-2 w-full rounded-full px-3 py-2 text-sm font-medium bg-black text-white dark:bg-white dark:text-black hover:opacity-90 transition"
					>Use this prompt</button
				>
			</div>
		{/if}
	</div>

	<div class="px-4 py-3 border-t border-gray-50 dark:border-gray-850">
		<button
			on:click={() => dispatch('escalate')}
			class="w-full rounded-full px-3 py-2 text-sm font-medium border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-850 transition"
			>Still stuck? Get human help</button
		>
	</div>
</div>
