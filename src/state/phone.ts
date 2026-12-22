/**
 * Turns what people type into an E.164 number. Sri Lankan numbers can be typed the local way:
 * "077 123 4567" → "+94771234567". Returns null if it can't be a phone number.
 */
export function normalizePhone(input: string): string | null {
  let s = input.replace(/[\s().-]/g, '');
  if (s.startsWith('00')) s = '+' + s.slice(2);
  if (/^0\d{9}$/.test(s)) s = '+94' + s.slice(1);
  else if (/^94\d{9}$/.test(s)) s = '+' + s;
  else if (/^7\d{8}$/.test(s)) s = '+94' + s;
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
