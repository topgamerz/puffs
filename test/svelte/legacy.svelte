<script lang="ts">
  import { Botijo } from '../../src/svelte/index.ts'

  // svelte-ignore legacy_mode_deprecated
  export let state: 'idle' | 'thinking' = 'thinking'

  let color: ['sky', 'mint' | 'cherry'] = ['sky', 'mint']
  let bot: Botijo

  $: size = state === 'idle' ? 48 : 96

  export const nod = () => bot.play('nod')
  export const rest = () => (state = 'idle')
  export const blush = () => (color[1] = 'cherry')
</script>

<Botijo bind:this={bot} name="ada" animate="hover" {state} {color} {size} />
