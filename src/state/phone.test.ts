import { describe, expect, it } from 'vitest';
import { normalizePhone } from './phone';

describe('normalizePhone', () => {
  it('accepts Sri Lankan numbers typed the local way', () => {
    expect(normalizePhone('077 123 4567')).toBe('+94771234567');
    expect(normalizePhone('0771234567')).toBe('+94771234567');
    expect(normalizePhone('771234567')).toBe('+94771234567');
    expect(normalizePhone('94771234567')).toBe('+94771234567');
    expect(normalizePhone('+94 77-123-4567')).toBe('+94771234567');
    expect(normalizePhone('0094771234567')).toBe('+94771234567');
  });
  it('keeps international numbers', () => {
    expect(normalizePhone('+44 7700 900123')).toBe('+447700900123');
  });
  it('rejects things that are not phone numbers', () => {
    expect(normalizePhone('hello')).toBeNull();
    expect(normalizePhone('12345')).toBeNull();
    expect(normalizePhone('')).toBeNull();
  });
});
