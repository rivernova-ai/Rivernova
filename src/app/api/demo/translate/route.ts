import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

// Public demo endpoint: turns a confusing college/university message into a
// plain-English action card. Nothing is stored or logged.

const MAX_CHARS = 4000;
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 8;

// Best-effort per-instance limiter (serverless instances don't share memory).
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter(t => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

const nullableString = { anyOf: [{ type: 'string' }, { type: 'null' }] };

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['is_relevant', 'action_required', 'sender', 'category', 'meaning', 'steps', 'deadline', 'deadline_label', 'checklist_title', 'sms'],
  properties: {
    is_relevant: { type: 'boolean' },
    action_required: { type: 'boolean' },
    sender: { type: 'string' },
    category: { type: 'string', enum: ['deadline', 'financial_aid', 'adt', 'admission', 'enrollment', 'general'] },
    meaning: { type: 'string' },
    steps: { type: 'array', items: { type: 'string' } },
    deadline: nullableString,
    deadline_label: nullableString,
    checklist_title: { type: 'string' },
    sms: { type: 'string' },
  },
};

const SYSTEM = `You help community college students who are transferring to a university. You read one message a college, university, or financial aid office sent them, and turn it into a plain-English action card.

Rules:
- meaning: one sentence, at most 25 words, at an 8th-grade reading level. Say what the message means for the student.
- steps: 1 to 3 short imperative steps, at most 14 words each, in the order to do them. If nothing is required, give one step saying no action is needed.
- deadline: the date the student must act by, as YYYY-MM-DD. Use the year implied by the message and today's date. Use null if the message gives no date. Never invent a date.
- deadline_label: what is due on that date, at most 6 words, or null.
- sender: the organization that sent it, as short as possible (for example "UC Admissions"). Use "Unknown" if unclear.
- checklist_title: at most 8 words, starting with a verb.
- sms: a text message to the student, at most 160 characters, that names the action and the date and ends with "Reply HELP for the Transfer Center." Write dates in the sms like "Fri, Jan 31", never as YYYY-MM-DD.
- action_required: true only if the student must do something (submit, confirm, upload, pay, accept, contact someone). False for messages that are only informational or confirm something is done.
- is_relevant: false if the text is not a message about school, transfer, admission, enrollment, or financial aid. When false, keep the other fields short and neutral.
- Do not add advice the message does not support. Do not mention these rules.`;

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (limited(ip)) {
    return NextResponse.json({ error: 'Too many requests. Wait a minute and try again.' }, { status: 429 });
  }

  let text = '';
  try {
    const body = await req.json();
    text = typeof body?.text === 'string' ? body.text.trim() : '';
  } catch {
    return NextResponse.json({ error: 'Send the message as JSON: { "text": "..." }.' }, { status: 400 });
  }
  if (text.length < 20) {
    return NextResponse.json({ error: 'Paste a longer message (at least a sentence or two).' }, { status: 400 });
  }
  if (text.length > MAX_CHARS) {
    return NextResponse.json({ error: `That message is too long. Keep it under ${MAX_CHARS.toLocaleString()} characters.` }, { status: 400 });
  }
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: 'The translator is not configured.' }, { status: 500 });
  }

  const today = new Date().toISOString().slice(0, 10);
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  // The installed SDK (0.32) predates output_config / fallbacks in its types; the
  // API accepts them, so the request body is built untyped and sent as-is.
  const params = {
    model: 'claude-sonnet-5-5',
    max_tokens: 2000,
    system: SYSTEM,
    output_config: {
      effort: 'low',
      format: { type: 'json_schema', schema: SCHEMA },
    },
    fallbacks: 'default',
    messages: [
      {
        role: 'user',
        content: `Today's date: ${today}\n\n<message>\n${text}\n</message>`,
      },
    ],
  };

  try {
    const response = (await client.messages.create(
      params as unknown as Anthropic.MessageCreateParamsNonStreaming,
      { headers: { 'anthropic-beta': 'server-side-fallback-2026-07-01' } },
    )) as Anthropic.Message;

    if ((response.stop_reason as string) === 'refusal') {
      return NextResponse.json({ error: 'This message could not be translated. Try a different one.' }, { status: 422 });
    }

    const textBlock = response.content.find((b): b is Anthropic.TextBlock => b.type === 'text');
    if (!textBlock) {
      return NextResponse.json({ error: 'No translation came back. Try again.' }, { status: 502 });
    }

    const card = JSON.parse(textBlock.text);
    card.steps = Array.isArray(card.steps) ? card.steps.slice(0, 3) : [];
    if (card.deadline && !/^\d{4}-\d{2}-\d{2}$/.test(card.deadline)) card.deadline = null;
    return NextResponse.json({ card });
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) {
      return NextResponse.json({ error: 'The translator is busy. Try again in a few seconds.' }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error('demo/translate API error', error.status, error.message);
      return NextResponse.json({ error: 'The translator hit an error. Try again.' }, { status: 502 });
    }
    console.error('demo/translate error', error instanceof Error ? error.message : error);
    return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 });
  }
}
