/** Always the viewer's, never given to anyone else */
export const OWN_COLOR = '#257de0'

/** The order matters: neighbours stay distinguishable with color blindness */
const COLORS = ['#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647']

export type Marker = 'circle' | 'square' | 'triangle'
const MARKERS: Marker[] = ['circle', 'square', 'triangle']

/** More hues would look alike, so once they run out the marker changes instead */
export function getUserLook(index: number): { color: string; marker: Marker } {
  return {
    color: COLORS[index % COLORS.length],
    marker: MARKERS[Math.floor(index / COLORS.length) % MARKERS.length],
  }
}
