/** Whole elapsed seconds; malformed or future timestamps never produce negative counters. */
export function elapsedLeadSeconds(timestamp: string, now: number): number {
  const start = Date.parse(timestamp);
  return Number.isFinite(start) ? Math.max(0, Math.floor((now - start) / 1000)) : 0;
}

export function formatLeadDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (minutes < 60) return `${minutes}min ${remainder}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}min ${remainder}s`;
}

export function isLeadOnline(lastActivity: string, now: number): boolean {
  const activity = Date.parse(lastActivity);
  // Server timestamps vs. the viewer's clock: a slightly slow device clock must not hide fresh visitors.
  return Number.isFinite(activity) && now - activity < 45_000;
}

/**
 * Presence timestamp: the last report from a page that was actually on screen.
 * Older rows without it fall back to the last interaction so nobody disappears.
 */
export function leadSeenAt(lead: { seen_at?: string | null; last_activity: string }): string {
  return lead.seen_at ?? lead.last_activity;
}