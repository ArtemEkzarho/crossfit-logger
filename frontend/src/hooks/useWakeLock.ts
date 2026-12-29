import { useEffect } from 'react'

/** Keeps the screen on while active. Does nothing where the browser can't do it. */
export function useWakeLock(isActive: boolean) {
  useEffect(() => {
    if (!isActive || !('wakeLock' in navigator)) return

    let isCancelled = false
    let lock: WakeLockSentinel | null = null

    const request = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (isCancelled) await next.release()
        else lock = next
      } catch {
        // Refused, for example in battery saver mode
      }
    }

    request()
    // The browser releases the lock whenever the page is hidden
    document.addEventListener('visibilitychange', request)
    return () => {
      isCancelled = true
      document.removeEventListener('visibilitychange', request)
      lock?.release().catch(() => {})
    }
  }, [isActive])
}
