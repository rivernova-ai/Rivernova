import type { Evaluated } from './engine';

/**
 * A draft message for the counselor to send themselves, written for the student
 * (not in counselor shorthand). Nothing is sent from this page.
 */
export function nudgeFor(e: Evaluated): string {
  const first = (e.row.name ?? '').trim().split(/\s+/)[0] || 'there';
  const top = e.reasons[0]?.ask ?? "We're checking in on your transfer plan and want to make sure we have your latest info.";
  return `Hi ${first}, it's the Ohlone Transfer Center. ${top} Reply and we'll book you a 10-min check-in this week.`;
}
