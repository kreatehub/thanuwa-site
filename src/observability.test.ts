import { expect, it } from 'vitest';
import { scrub } from './observability';

it('removes emails and phone numbers from error text', () => {
  expect(scrub('Failed for kasun.p@example.lk at +94 77 123 4567')).toBe('Failed for [email] at [phone]');
  expect(scrub('Song 12 not found')).toBe('Song 12 not found');
});
