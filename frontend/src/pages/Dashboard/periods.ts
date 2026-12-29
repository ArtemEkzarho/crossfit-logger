export const PERIOD_OPTIONS = [7, 14, 30, 90, 180, 365] as const
export type Period = (typeof PERIOD_OPTIONS)[number]
