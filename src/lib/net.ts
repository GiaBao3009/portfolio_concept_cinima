import type { FeatureId } from '../content'

/** What the browser knows about the connection. Only Chromium tells; elsewhere it is undefined. */
interface Connection {
  saveData?: boolean
  effectiveType?: string
  downlink?: number
}
// A browser that has not measured anything yet reports about 1.5 Mbps, so only less than that counts as slow.
function isSlow() {
  const c = (navigator as Navigator & { connection?: Connection }).connection
  return !!c && (!!c.saveData || (c.effectiveType ?? '4g') !== '4g' || (c.downlink ?? 10) < 1.2)
}

// Decided once, so a film never changes files halfway through.
const light = isSlow() || Math.min(screen.width, screen.height) < 600

/**
 * Each recording comes in two sizes: the original, and a light copy (`-s`, 1280 wide) about a quarter of the weight.
 * Phones and slow lines get the light one. The close-up asks for the original, unless the line is slow.
 */
export const reelSrc = (id: FeatureId, closeUp = false) => `/reels/${id}${(closeUp ? isSlow() : light) ? '-s' : ''}.mp4`
