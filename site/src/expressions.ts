import type { State } from 'botijo'

type Example = readonly [name: string, does: string]

export const EXAMPLES: Readonly<Record<State, Example>> = {
  idle: ['ada', 'Breathes, blinks and looks around.'],
  listening: ['lynn', 'Perks up and pulses with your voice.'],
  thinking: ['grace', 'Goes soft and stares into space.'],
  reading: ['margaret', 'Follows each line across the page.'],
  searching: ['karen', 'Looks here, there and everywhere.'],
  working: ['vint', 'Gets its head down and gets to work.'],
  writing: ['evelyn', 'Types away, line after line.'],
  speaking: ['joan', 'Bounces with every syllable.'],
  waiting: ['ken', 'Hops until you answer.'],
  confused: ['ralph', 'Tilts its head, one eye half closed.'],
  success: ['mary', 'Cheers, then keeps beaming.'],
  error: ['linus', 'Slumps with crossed eyes.'],
  sleeping: ['tim', 'Sinks and breathes slowly.'],
  offline: ['rob', 'Loses its colour.'],
  happy: ['hedy', 'Sways from side to side.'],
  excited: ['barbara', 'Bounces with stars in its eyes.'],
  laughing: ['guido', 'Laughs with both eyes shut tight.'],
  love: ['sophie', 'Heart eyes, heartbeat included.'],
  shy: ['donald', 'Blushes, looks away and peeks back.'],
  sad: ['james', 'Droops and looks down.'],
  scared: ['kurt', 'Turns pale and trembles.'],
  surprised: ['adele', 'Jumps with its eyes wide open.'],
  angry: ['steve', 'Turns red and fumes.'],
  dizzy: ['brian', 'Sees spirals.'],
}
