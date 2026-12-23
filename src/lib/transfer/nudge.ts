import type { Item } from './engine';

/**
 * Outreach message tailored to the student's top leak (plus the second one when there is one),
 * written for the student. Nothing is sent from this page.
 */
export function outreachFor(e: Item): string {
  const first = e.firstName || 'there';
  const asks = e.flags.slice(0, 2).map(f => f.ask);
  const body = asks.length
    ? asks.join(' ')
    : "We're checking in to make sure your CSU transfer plan is on track and to see if there's anything you need from us.";
  const sign = e.college ? `${e.college} Transfer Center` : 'Transfer Center';
  return `Hi ${first},\n\n${body}\n\nReply to this email and we'll set up a 10-minute check-in this week.\n\n${sign}`;
}

export const outreachSubject = (e: Item) =>
  e.flags[0]?.kind === 'window' ? 'Your CSU Transfer Success Pathway sign-up' : 'Quick check-in about your CSU transfer plan';

/**
 * A mailto: link that opens the counselor's own email app with the message filled in.
 * The page sends nothing: the counselor reviews and presses Send.
 */
export function mailtoFor(e: Item): string {
  const raw = e.email.trim();
  // Only a plain address goes in the link; anything else (spaces, extra recipients) is dropped.
  const to = /^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/.test(raw) ? raw : '';
  return `mailto:${to}?subject=${encodeURIComponent(outreachSubject(e))}&body=${encodeURIComponent(outreachFor(e))}`;
}
