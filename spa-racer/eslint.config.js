import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'ios', 'android'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { rules: { '@typescript-eslint/no-extraneous-class': ['error', { allowStaticOnly: true }] } },
  {
    files: ['**/*.ts'],
    rules: {
      // Array reads are bounds-checked by noUncheckedIndexedAccess; the numeric kernels assert explicitly.
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  {
    files: ['public/sw.js'],
    languageOptions: { globals: Object.fromEntries(['self', 'caches', 'fetch', 'Request', 'URL', 'setTimeout'].map((name) => [name, 'readonly'])) },
  },
);
