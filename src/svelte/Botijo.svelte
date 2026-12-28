<svelte:options runes />

<script lang="ts">
  import { onMount, untrack } from 'svelte'
  import type { BotijoElement } from '../engine/animate.ts'
  import { animateBotijo, attrsOf, optionsOf, stillMarkup } from './engine.ts'
  import type { BotijoExports, BotijoProps } from './props.ts'

  const props: BotijoProps = $props()
  const options = $derived(optionsOf(props))
  let element: (SVGSVGElement & Partial<BotijoElement>) | undefined

  onMount(() => {
    const { update, stop } = animateBotijo(element!, options)

    $effect(() => update(options))

    return stop
  })

  export const play: BotijoExports['play'] = (gesture) => {
    element?.play?.(gesture)
  }
  export const lookAt: BotijoExports['lookAt'] = (target) => {
    element?.lookAt?.(target)
  }
  export { element }
</script>

<svg {...attrsOf(props)} bind:this={element}>
  {@html untrack(() => stillMarkup(options))}
</svg>
