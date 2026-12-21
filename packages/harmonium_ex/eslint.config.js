import js from '@eslint/js'
import globals from 'globals'
import prettierConfig from 'eslint-config-prettier'

export default [
  js.configs.recommended,
  prettierConfig,
  {
    files: ['priv/static/*.js', 'test/js/**/*.js'],
    languageOptions: {globals: globals.browser},
  },
  {
    files: ['test/js/**/*.js'],
    languageOptions: {globals: globals.node},
  },
  {ignores: ['deps/', '_build/', 'doc/', 'node_modules/', '*.config.js']},
]
