import { afterEach, describe, expect, it, vi } from 'vitest'
import { dayOf, getToday, weekStartOf } from '../pages/Dashboard/metrics'
import { emptyForm } from '../pages/Exercises/ExerciseFormDialog'
import { emptyWodForm } from '../pages/Wods/WodFormDialog'
import { formatCalendarDate, todayISO } from './dates'

const setClock = (timeZone: string, now: string) => {
  vi.stubEnv('TZ', timeZone)
  vi.useFakeTimers({ now: new Date(now) })
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('todayISO', () => {
  it.each([
    ['just after midnight in Kyiv, winter', 'Europe/Kyiv', '2026-01-14T22:30:00Z', '2026-01-15'],
    ['just after midnight in Kyiv, summer', 'Europe/Kyiv', '2026-07-14T21:30:00Z', '2026-07-15'],
    ['daytime in Kyiv', 'Europe/Kyiv', '2026-01-15T10:00:00Z', '2026-01-15'],
    ['evening in New York', 'America/New_York', '2026-01-16T02:00:00Z', '2026-01-15'],
    ['new year in Kyiv', 'Europe/Kyiv', '2026-12-31T22:30:00Z', '2027-01-01'],
  ])('is the local calendar day: %s', (_case, timeZone, now, expected) => {
    setClock(timeZone, now)
    expect(todayISO()).toBe(expected)
  })

  it('matches the day the dashboard treats as today', () => {
    setClock('Europe/Kyiv', '2026-01-14T22:30:00Z')
    expect(dayOf({ _id: '1', date: `${todayISO()}T00:00:00.000Z` })).toBe(getToday())
  })
})

describe('empty forms', () => {
  it('take a fresh date when the app stays open past midnight', () => {
    setClock('Europe/Kyiv', '2026-01-14T21:59:00Z')
    expect([emptyForm().date, emptyWodForm().date]).toEqual(['2026-01-14', '2026-01-14'])

    vi.setSystemTime(new Date('2026-01-14T22:01:00Z'))
    expect([emptyForm().date, emptyWodForm().date]).toEqual(['2026-01-15', '2026-01-15'])
  })
})

describe('formatCalendarDate', () => {
  const date = '2026-01-15T00:00:00.000Z'

  it.each(['America/New_York', 'Europe/Kyiv', 'Pacific/Auckland'])(
    'shows the stored day in %s',
    (timeZone) => {
      setClock(timeZone, '2026-01-20T12:00:00Z')
      expect(formatCalendarDate(date, 'en')).toBe('Jan 15, 2026')
    }
  )

  it('uses the language of the app', () => {
    expect(formatCalendarDate(date, 'uk')).toMatch(/^15 січ/)
  })

  it('can include the weekday', () => {
    expect(formatCalendarDate(date, 'en', { weekday: 'short' })).toBe('Thu, Jan 15, 2026')
  })
})

describe('weekStartOf', () => {
  it.each([
    ['Monday', '2026-01-12', '2026-01-12'],
    ['Sunday', '2026-01-18', '2026-01-12'],
    ['a week across the new year', '2026-01-01', '2025-12-29'],
  ])('returns the Monday of the week for %s', (_case, day, monday) => {
    expect(weekStartOf(Date.parse(day))).toBe(Date.parse(monday))
  })
})
