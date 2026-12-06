/** "14:05" today, "Mon" this week, otherwise "3 Dec". */
export const formatChatTime = (date: string): string => {
  const d = new Date(date)
  if (Number.isNaN(d.getTime())) {
    return ''
  }
  const now = new Date()
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  }
  if (now.getTime() - d.getTime() < 6 * 86_400_000) {
    return d.toLocaleDateString('en-GB', { weekday: 'short' })
  }
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
