// Entries and WODs belong to calendar days: the forms send YYYY-MM-DD and the server stores UTC
// midnight. "Today" is therefore the local day, while stored dates are shown in UTC.

/** The user's current calendar day as YYYY-MM-DD */
export function todayISO(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function formatCalendarDate(
  date: string,
  locale: string,
  options: Intl.DateTimeFormatOptions = {}
): string {
  return new Date(date).toLocaleDateString(locale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
    timeZone: 'UTC',
  })
}
