import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

const noRawHtml = [
  'error',
  {
    selector: 'AssignmentExpression[left.property.name=/^(innerHTML|outerHTML)$/]',
    message: 'Never write HTML strings into the DOM. Render with JSX or textContent.',
  },
  {
    selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
    message: 'Never write HTML strings into the DOM.',
  },
  { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'Never write HTML strings into the DOM.' },
];

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dist-preview',
      'dist-backend',
      'dist-ssr',
      'node_modules',
      'prototype',
      'playwright-report',
      'test-results',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettier,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      'no-restricted-syntax': noRawHtml,
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['tests/parity/**'],
    rules: { 'no-restricted-syntax': 'off' },
  },
);
