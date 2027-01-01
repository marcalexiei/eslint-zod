import { describe, expect, it } from 'vitest';

import { createPluginConfig, indexRulesByName } from './create-plugin-config.js';

const plugin = { meta: { name: 'eslint-plugin-example', version: '1.0.0' } };

describe(createPluginConfig, () => {
  it('names the config after the plugin and registers the plugin under the namespace', () => {
    const rules = { 'example/a': 'error' } as const;

    expect(
      createPluginConfig(plugin, { namespace: 'example', name: 'recommended', rules }),
    ).toStrictEqual({
      name: 'eslint-plugin-example/recommended',
      files: ['**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}'],
      plugins: { example: plugin },
      rules,
    });
  });

  it('registers the plugin object itself', () => {
    expect(
      createPluginConfig(plugin, { namespace: 'example', name: 'all', rules: {} }).plugins.example,
    ).toBe(plugin);
  });
});

describe(indexRulesByName, () => {
  it('keys each rule by its name, in array order', () => {
    const bRule = { name: 'b-rule' };
    const aRule = { name: 'a-rule' };
    const rules = indexRulesByName([bRule, aRule]);

    expect(Object.keys(rules)).toStrictEqual(['b-rule', 'a-rule']);
    expect(rules['b-rule']).toBe(bRule);
    expect(rules['a-rule']).toBe(aRule);
  });
});
