<script lang="ts">
	// A paperclip with googly eyes. Yes, on purpose.
	export let size = 28;
	export let mood: 'idle' | 'concerned' | 'happy' = 'idle';

	$: dx = mood === 'concerned' ? -0.6 : 0;
	$: dy = mood === 'concerned' ? 1.2 : 0;
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 48 48"
	fill="none"
	class="shrink-0"
	aria-hidden="true"
>
	<path
		d="M32 16v15a8.5 8.5 0 0 1-17 0V13.5a5.5 5.5 0 0 1 11 0V30a2.5 2.5 0 0 1-5 0V16"
		stroke="currentColor"
		stroke-width="3"
		stroke-linecap="round"
		stroke-linejoin="round"
	/>
	<circle cx="20.5" cy="19" r="3.4" fill="white" stroke="currentColor" stroke-width="1.3" />
	<circle cx="29" cy="19" r="3.4" fill="white" stroke="currentColor" stroke-width="1.3" />
	<circle cx={20.5 + dx} cy={19 + dy} r="1.4" fill="currentColor" />
	<circle cx={29 + dx} cy={19 + dy} r="1.4" fill="currentColor" />
	{#if mood === 'concerned'}
		<path d="M20 28c2-1.6 6-1.6 8 0" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" />
	{/if}
</svg>
