import js from '@eslint/js';
import oxlint from 'eslint-plugin-oxlint';
import reactPlugin from 'eslint-plugin-react';
import reactHooksPlugin from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const PARENT_IMPORT = '(^|/)\\.\\.(/|$)';
const SRC_FROM_TESTS = '^(\\.{1,2}/)+src(/|$)';
const LEGACY_ALIAS =
  '^@(utils|constants|app-types|components|pages|hooks|contexts|shared|ui)(/|$)';
const ALIAS_MESSAGE =
  'Import across folders with an alias, "@/" (src/), "@tests/", "@scripts/", "@cloudflare/" or "@functions/"; "./" is only for files inside the same folder.';

function importBoundaries(...patterns) {
  return {
    'no-restricted-imports': [
      'error',
      { patterns: patterns.map((regex) => ({ regex, message: ALIAS_MESSAGE })) }
    ]
  };
}

const dynamicImportBoundaries = (...patterns) =>
  patterns.map((regex) => ({
    selector: `ImportExpression[source.value=/${regex.replaceAll('/', '\\/')}/]`,
    message: ALIAS_MESSAGE
  }));

const TEST_MUST_RUN = 'Every test must run; fix or delete it instead.';

export default tseslint.config(
  {
    ignores: [
      'build/',
      'dist/',
      '.wrangler/',
      'node_modules/',
      '.tmp/',
      'supabase/',
      'public/wasm/popeye/py.mjs',
      'public/wasm/stockfish/',
      'archive/'
    ]
  },

  { linterOptions: { noInlineConfig: true } },

  js.configs.recommended,
  ...tseslint.configs.strict,

  {
    files: ['**/*.{js,cjs,mjs,jsx,ts,tsx}'],

    languageOptions: {
      parser: tseslint.parser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      },
      globals: {
        ...globals.browser,
        ...globals.node
      }
    },

    plugins: {
      react: reactPlugin,
      'react-hooks': reactHooksPlugin,
      'react-refresh': reactRefresh
    },

    settings: {
      react: {
        version: 'detect'
      }
    },

    rules: {
      'react/prop-types': 'off',
      'react/display-name': 'error',
      'react-refresh/only-export-components': [
        'error',
        { allowConstantExport: true }
      ],
      'react/jsx-key': 'error',
      'react/jsx-no-target-blank': ['error', { allowReferrer: false }],
      'react/no-array-index-key': 'error',
      'react/jsx-uses-vars': 'error',

      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',

      'no-unused-vars': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/no-dynamic-delete': 'off',
      '@typescript-eslint/no-invalid-void-type': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          ignoreRestSiblings: true
        }
      ],

      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-expressions': 'error',
      'no-useless-escape': 'error',
      'no-console': 'off',
      'no-debugger': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
      'no-warning-comments': [
        'error',
        { terms: ['todo', 'fixme', 'xxx', 'hack'], location: 'start' }
      ]
    }
  },

  {
    files: [
      'src/**/*.{js,ts,tsx}',
      'tests/**/*.ts',
      'e2e/**/*.ts',
      'scripts/**/*.{mjs,ts}',
      '*.{js,ts}'
    ],
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': [
        'error',
        {
          groups: [
            ['^node:', '^@?\\w'],
            ['^@/'],
            ['^@tests/', '^@scripts/', '^@cloudflare/', '^@functions/'],
            ['^\\.'],
            ['^\\u0000']
          ]
        }
      ],
      'simple-import-sort/exports': 'error'
    }
  },

  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts', 'e2e/**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname
      }
    },
    rules: {
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          allowForKnownSafeCalls: [
            {
              from: 'package',
              package: 'node:test',
              name: ['describe', 'suite', 'test', 'it']
            }
          ]
        }
      ],
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: false }
      ],
      '@typescript-eslint/switch-exhaustiveness-check': [
        'error',
        { considerDefaultExhaustiveForUnions: true }
      ],
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'inline-type-imports' }
      ],
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/no-unnecessary-boolean-literal-compare': 'error',
      '@typescript-eslint/prefer-optional-chain': 'error',
      '@typescript-eslint/dot-notation': 'error',
      '@typescript-eslint/return-await': ['error', 'in-try-catch']
    }
  },

  {
    files: ['src/**/*.{js,ts,tsx}'],
    rules: {
      ...importBoundaries(PARENT_IMPORT, LEGACY_ALIAS),
      'no-restricted-syntax': [
        'error',
        ...dynamicImportBoundaries(PARENT_IMPORT, LEGACY_ALIAS),
        {
          selector:
            "TSAsExpression > TSAsExpression[typeAnnotation.type='TSUnknownKeyword']",
          message:
            'A forced cast hides type errors: narrow the value with a type guard.'
        }
      ]
    }
  },

  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { '@typescript-eslint/no-non-null-assertion': 'error' }
  },

  {
    files: ['tests/**/*.ts', 'e2e/**/*.ts'],
    rules: {
      ...importBoundaries(PARENT_IMPORT, SRC_FROM_TESTS, LEGACY_ALIAS),
      'no-restricted-properties': [
        'error',
        ...['describe', 'test', 'it', 'suite'].flatMap((object) =>
          ['only', 'skip', 'todo'].map((property) => ({
            object,
            property,
            message: TEST_MUST_RUN
          }))
        )
      ],
      'no-restricted-syntax': [
        'error',
        ...dynamicImportBoundaries(SRC_FROM_TESTS, LEGACY_ALIAS),
        {
          selector:
            'CallExpression[callee.object.name=/^(t|context)$/][callee.property.name=/^(skip|todo|runOnly)$/]',
          message: TEST_MUST_RUN
        },
        {
          selector:
            'Property[key.name=/^(skip|todo|only)$/][parent.parent.callee.name=/^(test|it|describe|suite)$/]',
          message: TEST_MUST_RUN
        }
      ]
    }
  },

  ...oxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  {
    plugins: { 'react-hooks': reactHooksPlugin },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error'
    }
  }
);
