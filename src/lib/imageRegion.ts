export type RegionId = 'full' | 'center' | 'bottom' | 'card'

export function regionBounds(
  w: number,
  h: number,
  region: RegionId,
): { sx: number; sy: number; sw: number; sh: number } {
  switch (region) {
    case 'card':
      return { sx: w * 0.04, sy: h * 0.12, sw: w * 0.92, sh: h * 0.46 }
    case 'center': {
      const margin = 0.08
      return {
        sx: w * margin,
        sy: h * margin,
        sw: w * (1 - 2 * margin),
        sh: h * (1 - 2 * margin),
      }
    }
    case 'bottom':
      return { sx: 0, sy: h * 0.38, sw: w, sh: h * 0.62 }
    default:
      return { sx: 0, sy: 0, sw: w, sh: h }
  }
}
