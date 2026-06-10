<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { fade } from 'svelte/transition';
	import { flyAndScale } from '$lib/utils/transitions';
	import { toast } from 'svelte-sonner';

	import ClippyAvatar from './ClippyAvatar.svelte';
	import type { Diagnosis, TicketPayload } from './types';

	export let ticket: TicketPayload;
	export let diagnosis: Diagnosis;

	const dispatch = createEventDispatcher();

	function submit() {
		toast.success('Support ticket opened — we will follow up.');
		dispatch('submit');
	}
</script>

<div class="fixed inset-0 z-[70] flex items-center justify-center p-4">
	<div
		class="absolute inset-0 bg-black/40 backdrop-blur-sm"
		on:click={() => dispatch('dismiss')}
		transition:fade={{ duration: 120 }}
		role="presentation"
	></div>

	<div
		transition:flyAndScale
		class="relative w-[30rem] max-w-full rounded-3xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-850 shadow-2xl p-5"
	>
		<div class="flex items-start gap-3">
			<span class="text-sky-500 mt-0.5"><ClippyAvatar size={30} mood="concerned" /></span>
			<div>
				<div class="font-semibold text-gray-900 dark:text-gray-50">We can fix this quickly</div>
				<p class="text-sm text-gray-600 dark:text-gray-400 mt-0.5">
					You have hit repeated trouble this session. Want us to take a look? Here is what we would
					send our team:
				</p>
			</div>
		</div>

		<div
			class="mt-4 rounded-2xl bg-gray-50 dark:bg-gray-850 p-3 text-xs font-mono text-gray-700 dark:text-gray-300 space-y-1"
		>
			<div><span class="text-gray-400">issue:</span> {diagnosis.title} ({ticket.detected_issue})</div>
			<div>
				<span class="text-gray-400">turns:</span> {ticket.turn_count} ·
				<span class="text-gray-400">sentiment:</span> {ticket.sentiment_score}
			</div>
			<div><span class="text-gray-400">model:</span> {ticket.system_logs.model}</div>
			<div><span class="text-gray-400">summary:</span> {ticket.summary}</div>
			<div class="text-gray-400">transcript: {ticket.chat_excerpt.length} messages attached</div>
		</div>

		<label class="flex items-center gap-2 mt-3 text-xs text-gray-500 dark:text-gray-400">
			<input type="checkbox" checked class="rounded" /> Include chat transcript & system logs
		</label>

		<div class="flex items-center justify-end gap-2 mt-4">
			<button
				on:click={() => dispatch('dismiss')}
				class="rounded-full px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-850 transition"
				>Dismiss</button
			>
			<button
				on:click={submit}
				class="rounded-full px-4 py-2 text-sm font-medium bg-black text-white dark:bg-white dark:text-black hover:opacity-90 transition"
				>Open support ticket</button
			>
		</div>
	</div>
</div>
