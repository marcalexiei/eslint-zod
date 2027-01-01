import type { TSESTree } from '@typescript-eslint/types';

import type { Settings } from './rule-types.js';
import { ZodFile } from './zod-file.js';
import type { ZodFileContext } from './zod-file.js';

const isName = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** An `importSources` entry as `[source, export]`, `null` when malformed. */
function parseSourceSetting(entry: unknown): [string, string | null] | null {
  const {
    source,
    export: name,
    ...rest
  } = (typeof entry === 'string' ? { source: entry } : new Object(entry)) as Record<
    string,
    unknown
  >;
  // An unknown key is likely a typo of `export`, which would turn the entry into a mirror.
  return isName(source) && (name === undefined || isName(name)) && Object.keys(rest).length === 0
    ? [source, name ?? null]
    : null;
}

/**
 * Defines the set of import source strings (e.g. `'zod'`, `'zod/mini'`) that a plugin considers in-scope.
 * Used by each plugin's rules to ignore files that import from a different Zod surface.
 *
 * @example
 * ```ts
 * const scope = new ZodImportScope('zod', ['zod', 'zod/v4']);
 * scope.isAllowed('zod');      // true
 * scope.isAllowed('zod/mini'); // false
 * ```
 */
export class ZodImportScope {
  /** The list of import source strings recognised by this scope. */
  readonly sources: ReadonlyArray<string>;

  /** The plugin's key under `settings`, also its name after `eslint-plugin-`. */
  readonly settingsKey: string;

  // Keyed by the AST: Oxlint reuses one `sourceCode` object for every file.
  readonly #files = new WeakMap<
    TSESTree.Program,
    Array<{ settings: Readonly<Settings>; includeTypes: boolean; file: ZodFile }>
  >();

  constructor(settingsKey: string, sources: ReadonlyArray<string>) {
    this.settingsKey = settingsKey;
    // Copy before freezing:
    // freezing the caller's array in place would be a side effect on their value.
    this.sources = Object.freeze([...sources]);
  }

  /** Returns `true` if `source` is one of the scope's own import sources; configured ones are not. */
  isAllowed(source: string): boolean {
    return this.sources.includes(source);
  }

  /**
   * Every source the plugin reads, its own and those `settings[settingsKey].importSources` adds,
   * mapped to the export holding zod's namespace (`null` when the module mirrors zod).
   * Throws on a malformed, built-in or repeated entry, naming it.
   */
  getSources(settings: Readonly<Settings>): ReadonlyMap<string, string | null> {
    const path = `settings.${this.settingsKey}.importSources`;
    const fail = (where: string, problem: string): TypeError =>
      new TypeError(`eslint-plugin-${this.settingsKey}: \`${where}\` ${problem}`);

    const entries = (settings[this.settingsKey] as { importSources?: unknown } | undefined)
      ?.importSources;
    if (entries !== undefined && !Array.isArray(entries)) {
      throw fail(path, 'must be an array.');
    }

    const sources = new Map<string, string | null>(this.sources.map((source) => [source, null]));
    for (const [index, entry] of (entries ?? []).entries()) {
      const where = `${path}[${index}]`;
      const parsed = parseSourceSetting(entry);
      if (!parsed) {
        throw fail(
          where,
          'must be a module name or `{ source, export }` with non-empty string values and no other key.',
        );
      }
      const [source] = parsed;
      if (sources.has(source)) {
        throw fail(
          where,
          this.isAllowed(source) ? `is "${source}", which is built in.` : `repeats "${source}".`,
        );
      }
      sources.set(...parsed);
    }
    return sources;
  }

  /**
   * The file being linted, as this scope sees it; every rule asking for it shares one.
   * `includeTypes` also reads the type-only imports, for a rule on type positions.
   */
  read(context: ZodFileContext, { includeTypes = false } = {}): ZodFile {
    const { ast } = context.sourceCode;
    const files = this.#files.get(ast) ?? [];
    this.#files.set(ast, files);
    let entry = files.find(
      (it) => it.settings === context.settings && it.includeTypes === includeTypes,
    );
    if (!entry) {
      const file = new ZodFile(this, context, includeTypes);
      entry = { settings: context.settings, includeTypes, file };
      files.push(entry);
    }
    return entry.file;
  }
}

/** Pre-built scope for `eslint-plugin-zod`. Recognises `'zod'`, `'zod/v4'`, `'zod/v3'`. */
export const zodImportScope = new ZodImportScope('zod', ['zod', 'zod/v4', 'zod/v3']);

/** Pre-built scope for `eslint-plugin-zod-mini`. Recognises `'zod/mini'`, `'zod/v4-mini'`. */
export const zodMiniImportScope = new ZodImportScope('zod-mini', ['zod/mini', 'zod/v4-mini']);

/** Pre-built scope for `eslint-plugin-zod-core`. Recognises `'zod/v4/core'`. */
export const zodCoreImportScope = new ZodImportScope('zod-core', ['zod/v4/core']);
