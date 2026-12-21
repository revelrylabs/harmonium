import {basename, dirname, resolve} from 'path'
import {defineConfig} from 'vitest/config'
import {globalClassName, toKebab} from '../harmonium/scripts/css-classes'

export default defineConfig({
  esbuild: {jsx: 'automatic'},
  resolve: {
    alias: {harmonium: resolve(__dirname, '../harmonium/src')},
  },
  css: {
    modules: {
      // The plain-HTML class each CSS Module class becomes in harmonium.css
      // (Card.module.css .header -> hm-card-header), so React renders the
      // same class names as the Elixir components.
      generateScopedName: (name, filename) =>
        globalClassName(toKebab(basename(dirname(filename))), name),
    },
  },
  test: {
    environment: 'jsdom',
    include: ['test/**/*.test.{ts,tsx}'],
    css: {include: /.+/, modules: {classNameStrategy: 'scoped'}},
  },
})
