import fs from 'node:fs/promises';
import path from 'node:path';

interface ConfigLike {
  name?: string;
  rules?: object;
  plugins?: object;
}

/** The parts of a registered rule the helpers read. */
interface RuleLike {
  meta: { deprecated?: boolean | object; docs?: { url?: string } };
}

function getRules(plugin: PluginLike): Record<string, RuleLike> {
  return (plugin.rules ?? {}) as Record<string, RuleLike>;
}

/**
 * Minimal structural view of a plugin used by the data helpers.
 * Matches the `satisfies ESLint.Plugin as CompatiblePlugin` shape each
 * plugin's `index.ts` exports.
 */
export interface PluginLike {
  meta: { name: string; version: string };
  rules?: object;
  configs: Record<string, ConfigLike> & { recommended: ConfigLike };
}

/** Returns the sorted rule names derived from the files inside `<srcDir>/rules`. */
export async function getRuleFileNames(srcDir: string): Promise<Array<string>> {
  const entries = await fs.readdir(path.join(srcDir, 'rules'), { withFileTypes: true });

  return entries
    .filter((item) => item.isFile() && !item.name.includes('.spec'))
    .map((item) => path.basename(item.name, '.ts'))
    .toSorted();
}

/** Returns the sorted rule names derived from the files inside `<srcDir>/../docs/rules`. */
export async function getDocFileNames(srcDir: string): Promise<Array<string>> {
  const entries = await fs.readdir(path.join(srcDir, '..', 'docs', 'rules'));

  return entries
    .filter((name) => name.endsWith('.md'))
    .map((name) => path.basename(name, '.md'))
    .toSorted();
}

/** Returns the sorted names of the rules registered in the plugin's `rules` map. */
export function getRegisteredRuleNames(plugin: PluginLike): Array<string> {
  return Object.keys(getRules(plugin)).toSorted();
}

/** Returns the sorted names of the registered rules that are not deprecated. */
export function getNonDeprecatedRuleNames(plugin: PluginLike): Array<string> {
  return Object.entries(getRules(plugin))
    .filter(([, rule]) => !(rule.meta.deprecated ?? false))
    .map(([ruleName]) => ruleName)
    .toSorted();
}

/**
 * For each registered rule, returns its name together with the documentation
 * file name (without extension) referenced by its `meta.docs.url`.
 */
export function getRuleDocReferences(
  plugin: PluginLike,
): Array<{ ruleName: string; docFileName: string | undefined }> {
  return Object.entries(getRules(plugin)).map(([ruleName, rule]) => {
    const ruleDocsURL = rule.meta.docs?.url;
    const docFileName = ruleDocsURL?.split('/').pop();

    return {
      ruleName,
      docFileName: docFileName === undefined ? undefined : path.basename(docFileName, '.md'),
    };
  });
}

/**
 * For each entry of the given config, returns the config key together
 * with the registered rule it points to (`undefined` when it doesn't resolve).
 */
export function getConfigRuleEntries(
  plugin: PluginLike,
  configName: string,
): Array<{ configRuleName: string; rule: RuleLike | undefined }> {
  const rules = getRules(plugin);

  return Object.keys(plugin.configs[configName].rules ?? {}).map((configRuleName) => ({
    configRuleName,
    rule: rules[configRuleName.slice(configRuleName.indexOf('/') + 1)],
  }));
}

/** Returns the sorted names of the rules whose `create` never reads `settings[settingsKey]`. */
export function getRuleNamesIgnoringSettings(
  plugin: PluginLike,
  settingsKey: string,
): Array<string> {
  const rules = (plugin.rules ?? {}) as Record<string, { create: (context: object) => unknown }>;
  return Object.entries(rules)
    .filter(([, rule]) => {
      const read = new Set<PropertyKey>();
      const settings = new Proxy(
        {},
        {
          get(_, key): undefined {
            read.add(key);
            return undefined;
          },
        },
      );
      rule.create({ settings, options: [], sourceCode: {} });
      return !read.has(settingsKey);
    })
    .map(([ruleName]) => ruleName)
    .toSorted();
}
