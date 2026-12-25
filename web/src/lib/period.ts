export type Period = 'morning' | 'evening'

/** Morning adkar until early afternoon, evening adkar from 3 pm to dawn. */
export function currentPeriod(date = new Date()): Period {
  const hour = date.getHours()
  return hour >= 4 && hour < 15 ? 'morning' : 'evening'
}
