import type { Evaluated } from './engine';

/** A draft message for the counselor to send themselves. Nothing is sent from this page. */
export function nudgeFor(e: Evaluated): string {
  const first = (e.row.name ?? '').trim().split(/\s+/)[0] || 'there';
  const top = e.reasons[0]?.text ?? 'Checking in on your transfer plan';
  return `Hi ${first}, it's the Ohlone Transfer Center. ${top}. Reply and we'll book you a 10-min check-in this week.`;
}
