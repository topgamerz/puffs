export type Point = readonly [x: number, y: number]

export type Oklch = readonly [lightness: number, chroma: number, hue: number]

/** Hex colours of a body, from the side that faces the light to the other. */
export type Paint = readonly [light: string, shade: string]
