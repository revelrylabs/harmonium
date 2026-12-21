/**
 * How the docs say a React component has no Elixir version, from its reason
 * in packages/harmonium_ex/parity.json. Used by scripts/generate-llm-docs.ts
 * (llms-full.txt) and the Storybook docs page
 * (packages/docs/.storybook/ComponentDocsPage.tsx).
 */

/**
 * "Slider has no Elixir component yet: it needs ...", "Grid has no Elixir
 * component yet." or "X is intentionally React-only: ...".
 */
export function noElixirVersion(name: string, reason = ''): string {
  const intentional = reason.match(/^Intentionally React-only: (.+)/)
  if (intentional)
    return `${name} is intentionally React-only: ${intentional[1]}.`
  const detail = reason.replace(/^Not ported yet(: )?/, '')
  return `${name} has no Elixir component yet${detail ? `: ${detail}` : ''}.`
}
