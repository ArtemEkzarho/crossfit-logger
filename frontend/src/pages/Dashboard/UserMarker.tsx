import type { Marker } from './userColors'

interface MarkerShapeProps {
  marker: Marker
  cx: number
  cy: number
  r: number
  color: string
  isHollow?: boolean
  opacity?: number
}

/** A shape on the chart, centred on the point */
export function MarkerShape({ marker, cx, cy, r, color, isHollow, opacity }: MarkerShapeProps) {
  const style = { fill: isHollow ? 'white' : color, stroke: color, strokeWidth: 2, opacity }
  if (marker === 'square') {
    return <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} {...style} />
  }
  if (marker === 'triangle') {
    const points = `${cx},${cy - r * 1.2} ${cx + r * 1.2},${cy + r} ${cx - r * 1.2},${cy + r}`
    return <polygon points={points} strokeLinejoin="round" {...style} />
  }
  return <circle cx={cx} cy={cy} r={r} {...style} />
}

/** The same shape next to the user's name */
export default function UserMarker({ marker, color }: { marker: Marker; color: string }) {
  return (
    <svg width={12} height={12} aria-hidden style={{ flexShrink: 0 }}>
      <MarkerShape marker={marker} color={color} cx={6} cy={6} r={4} />
    </svg>
  )
}
