/** The slice of a plugin its declarations expose, so they need no `eslint` types. */
export interface CompatiblePlugin {
  meta: {
    name: string;
    version: string;
  };
}

/** The slice of a flat config its declarations expose. */
export interface CompatibleConfig {
  name: string;
  /** Not `object`, which Oxlint's `rules` rejects. */
  rules: Record<string, 'error' | 'warn'>;
  plugins: Record<string, CompatiblePlugin>;
}

/** A config as {@link createPluginConfig} builds it, precise enough to check against `Linter.Config`. */
export interface PluginConfig<TRules extends object> {
  name: string;
  files: Array<string>;
  plugins: Record<string, CompatiblePlugin>;
  rules: TRules;
}

/**
 * Builds a flat config named `<plugin name>/<name>` that registers `plugin` under `namespace`.
 * It matches every JavaScript and TypeScript file extension.
 */
export function createPluginConfig<TRules extends object>(
  plugin: CompatiblePlugin,
  { namespace, name, rules }: { namespace: string; name: string; rules: TRules },
): PluginConfig<TRules> {
  return {
    name: `${plugin.meta.name}/${name}`,
    files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
    plugins: { [namespace]: plugin },
    rules,
  };
}

/** A plugin's `rules` map, keyed by each rule's `name`. */
export function indexRulesByName<TRule extends { name: string }>(
  rules: ReadonlyArray<TRule>,
): Record<string, TRule> {
  return Object.fromEntries(rules.map((rule) => [rule.name, rule]));
}
