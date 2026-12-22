import { backendConfigured, getClient } from './supabase';

export const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL || 'hello@thanuwa.lk';
export const TOPICS = ['question', 'feedback', 'bug', 'song', 'rights', 'teach', 'other'] as const;
export type Topic = (typeof TOPICS)[number];
export interface ContactMessage {
  name: string;
  email: string;
  topic: Topic;
  body: string;
}
export type ContactResult = 'sent' | 'mail' | 'limited' | 'offline' | 'invalid';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Sends a contact message. With the database it is stored for the team (Admin → Messages);
 * without it, the visitor's email app opens with the message filled in.
 */
export async function sendContact(m: ContactMessage): Promise<ContactResult> {
  const msg = { ...m, name: m.name.trim(), email: m.email.trim(), body: m.body.trim() };
  if (!msg.name || !EMAIL_RE.test(msg.email) || msg.body.length < 10) return 'invalid';
  const sb = getClient();
  if (!backendConfigured || !sb) {
    const subject = encodeURIComponent(`[Thanuwa] ${msg.topic}`);
    const body = encodeURIComponent(`${msg.body}\n\n${msg.name} <${msg.email}>`);
    location.href = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;
    return 'mail';
  }
  try {
    const { error } = await (await sb).from('contact_messages').insert(msg);
    if (!error) return 'sent';
    return /rate_limited/.test(error.message) ? 'limited' : error.code === '23514' ? 'invalid' : 'offline';
  } catch {
    return 'offline';
  }
}
