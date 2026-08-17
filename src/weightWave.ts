export const TEXT = 'JANUARY01'
export const ROWS = 9
export const PERIOD_SEC = 2.4

export type FontId = 'sofia' | 'sofia-cond' | 'archivo' | 'flex'

export type FontOption = {
  id: FontId
  label: string
  family: string
  min: number
  max: number
}

export const FONTS: FontOption[] = [
  { id: 'sofia', label: 'Sofia', family: 'Sofia Sans', min: 1, max: 1000 },
  {
    id: 'sofia-cond',
    label: 'Extra Cond',
    family: 'Sofia Sans Extra Condensed',
    min: 1,
    max: 1000,
  },
  { id: 'archivo', label: 'Archivo', family: 'Archivo', min: 100, max: 900 },
  { id: 'flex', label: 'Flex', family: 'Roboto Flex', min: 100, max: 1000 },
]

/** Rows of falloff around the cursor. Wider = smoother band. */
const SPOTLIGHT_SIGMA = 1.4

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function spotlightWeight(
  index: number,
  band: number,
  amount: number,
  min: number,
  max: number,
): number {
  const dist = index - band
  const lobe = Math.exp(-(dist * dist) / (2 * SPOTLIGHT_SIGMA * SPOTLIGHT_SIGMA))
  const t = clamp(lobe * amount, 0, 1)
  return min + t * (max - min)
}

export function rowFromPointer(clientY: number, stack: DOMRect): number {
  const t = clamp((clientY - stack.top) / stack.height, 0, 1)
  return t * (ROWS - 1)
}
