import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { seedSql } from '../../scripts/seed-sql';

it('supabase/seed.sql matches the app content (run npm run db:seed)', () => {
  expect(readFileSync('supabase/seed.sql', 'utf8')).toBe(seedSql());
});
