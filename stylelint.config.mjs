const CLASS_NAME = '^[a-z][a-zA-Z0-9]*(-[a-z0-9]+)*$';

export default {
  extends: ['stylelint-config-standard-scss'],
  ignoreFiles: ['build/**', 'dist/**', 'node_modules/**', 'public/**'],
  rules: {
    'selector-class-pattern': CLASS_NAME,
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
  }
};
