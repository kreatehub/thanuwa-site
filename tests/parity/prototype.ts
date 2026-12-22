import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

/**
 * Loads the pure functions straight out of the prototype's <script>, so our TypeScript
 * port can be checked against the original behaviour on thousands of inputs.
 */
const html = readFileSync(resolve(__dirname, '../../prototype/thanuwa_index.html'), 'utf8');
const between = (a: string, b: string) => {
  const i = html.indexOf(a);
  const j = html.indexOf(b, i);
  if (i < 0 || j < 0) throw new Error(`Prototype markers not found: ${a} … ${b}`);
  return html.slice(i, j);
};

const code =
  between('/* ======== theory ======== */', '/* ======== diagram ======== */') +
  between('function parseCP(', 'const PAL=') +
  `;({NOTES,IDX,isChord,shapeFor,transposeChord,isEasy,capoFind,nameFromShape,parseCP,songChords,levelOf,toText,toCho,convertAbove})`;

type Fn = (...args: never[]) => unknown;
export const proto = vm.runInNewContext(code, {}) as Record<string, Fn> & {
  NOTES: string[];
};
