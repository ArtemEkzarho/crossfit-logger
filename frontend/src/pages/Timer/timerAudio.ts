type Note = { frequency: number; duration: number; delay?: number }

/** A sound that could not be played in time would only confuse */
const MAX_DELAY_MS = 500

// Phones allow only a few contexts, and only ones resumed by a tap may play
let context: AudioContext | null = null

function getContext(): AudioContext | null {
  try {
    context ??= new AudioContext()
    return context
  } catch {
    return null
  }
}

/** Call from a tap handler, otherwise phones keep the sound off */
export function unlockAudio() {
  getContext()
    ?.resume()
    .catch(() => {})
}

function schedule(ctx: AudioContext, { frequency, duration, delay = 0 }: Note) {
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.frequency.value = frequency
  gain.gain.setValueAtTime(0.3, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
  oscillator.start(start)
  oscillator.stop(start + duration)
}

function play(notes: Note[]) {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'running') {
    notes.forEach((note) => schedule(ctx, note))
    return
  }

  // Phones suspend the sound after a call or a locked screen
  const requestedAt = Date.now()
  ctx
    .resume()
    .then(() => {
      if (Date.now() - requestedAt < MAX_DELAY_MS) notes.forEach((note) => schedule(ctx, note))
    })
    .catch(() => {})
}

export const playCountdown = () => play([{ frequency: 440, duration: 0.12 }])

export const playTransition = () =>
  play([
    { frequency: 660, duration: 0.15 },
    { frequency: 660, duration: 0.15, delay: 0.22 },
  ])

export const playDone = () =>
  play([
    { frequency: 880, duration: 0.4 },
    { frequency: 880, duration: 0.4, delay: 0.55 },
    { frequency: 880, duration: 0.4, delay: 1.1 },
  ])
