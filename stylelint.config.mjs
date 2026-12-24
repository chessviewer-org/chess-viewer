const CLASS_NAME = '^[a-z][a-zA-Z0-9]*(-[a-z0-9]+)*$';
const RAW_RADIUS = '/(^|\\s)(?!50%)\\d*\\.?\\d+(px|rem|em|%)/';

export default {
  extends: ['stylelint-config-standard-scss'],
  ignoreFiles: ['build/**', 'dist/**', 'node_modules/**', 'public/**'],
  rules: {
    'selector-class-pattern': CLASS_NAME,
    'declaration-property-value-disallowed-list': {
      '/^border(-[a-z]+)*-radius$/': [RAW_RADIUS]
    },
    'declaration-no-important': true,
    'selector-max-id': 0,
    'color-named': 'never',
    'color-no-hex': true,
    'font-weight-notation': 'numeric',
    'number-max-precision': 4,
    'max-nesting-depth': [
      3,
      { ignore: ['pseudo-classes', 'blockless-at-rules'] }
    ],
    'selector-max-compound-selectors': 4,
    'scss/at-mixin-argumentless-call-parentheses': 'never',
    'scss/declaration-nested-properties': 'never',
    'scss/dimension-no-non-numeric-values': true,
    'scss/no-duplicate-mixins': true,
    'selector-pseudo-class-no-unknown': [
      true,
      { ignorePseudoClasses: ['global', 'local'] }
    ],
    'unit-no-unknown': [true, { ignoreFunctions: ['radius', 'shadow'] }],
    'value-keyword-case': [
      'lower',
      {
        ignoreKeywords: [
          'currentColor',
          'optimizeLegibility',
          'BlinkMacSystemFont',
          'Roboto',
          'Helvetica',
          'Arial'
        ]
      }
    ],
    'length-zero-no-unit': null,
    'selector-not-notation': null,
    'declaration-property-value-keyword-no-deprecated': null,
    'alpha-value-notation': 'number',
    'media-feature-range-notation': 'prefix',
    'custom-property-pattern': null,
    'color-function-notation': null,
    'color-function-alias-notation': null,
    'property-no-vendor-prefix': null,
    'selector-no-vendor-prefix': null,
    'value-no-vendor-prefix': null,
    'at-rule-empty-line-before': null,
    'custom-property-empty-line-before': null,
    'declaration-empty-line-before': null,
    'rule-empty-line-before': null,
    'scss/dollar-variable-empty-line-before': null,
    'scss/operator-no-newline-after': null
  },
  overrides: [
    {
      files: ['src/styles/themes/*.scss', 'src/styles/abstracts/_palette.scss'],
      rules: { 'color-no-hex': null }
    },
    {
      files: ['src/styles/**/*.scss'],
      rules: { 'selector-max-id': null, 'declaration-no-important': null }
    }
  ]
};
