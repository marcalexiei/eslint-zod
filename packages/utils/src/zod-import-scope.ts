import type { Settings } from './rule-types.js';
import { trackZodSchemaImports } from './track-zod-schema-imports.js';
import type { ZodSchemaImportTracker, ZodTrackerOptions } from './track-zod-schema-imports.js';

const isName = (value: unknown): value is string => typeof value === 'string' && value !== '';

/** An `importSources` entry as `[source, export]`, `null` when malformed. */
function parseSourceSetting(entry: unknown): [string, string | null] | null {
  const {
    source,
    export: name,
    ...rest
  } = (typeof entry === 'string' ? { source: entry } : Object(entry)) as Record<string, unknown>;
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
 * const scope = new ZodImportScope('zod', ['zod', 'zod/v4'] as const);
 * scope.isAllowed('zod');      // true
 * scope.isAllowed('zod/mini'); // false
 * ```
 */
export class ZodImportScope<TSources extends ReadonlyArray<string> = ReadonlyArray<string>> {
  /** The list of import source strings recognised by this scope. */
  readonly sources: TSources;

  /** The plugin's key under `settings`, also its name after `eslint-plugin-`. */
  readonly settingsKey: string;

  constructor(settingsKey: string, sources: TSources) {
    this.settingsKey = settingsKey;
    // Copy before freezing:
    // freezing the caller's array in place would be a side effect on their value.
    this.sources = Object.freeze([...sources]) as unknown as TSources;
  }

  /** Returns `true` if `source` is one of the scope's own import sources; configured ones are not. */
  isAllowed(source: string): source is TSources[number] {
    return this.sources.includes(source);
  }

  /**
   * Every source the plugin reads, mapped to the export holding zod's namespace, `null` for all of it:
   * its own, and those `settings[settingsKey].importSources` adds.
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
          'must be a module name or `{ source, export? }` with string values and no other key.',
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
   * Creates an import tracker bound to this scope and the sources users add.
   * Call it once per `create(...)` — a tracker accumulates one file's imports.
   *
   * `kind` is required — `'value'` for a rule resolving calls, `'all'` for a type position.
   * Both wrong answers fail silently.
   * So is `settings`: without it, configured sources go unseen.
   * Pass `sourceCode` to enable `resolveZodImport` / `resolveZodExport`.
   *
   * @example
   * ```ts
   * const { importDeclarationListener, detectZodSchemaRootNode } =
   * zodImportScope.createTracker({ kind: 'value', settings: context.settings });
   * ```
   */
  createTracker(options: ZodTrackerOptions): ZodSchemaImportTracker {
    return trackZodSchemaImports(this, options);
  }
}

/** Pre-built scope for `eslint-plugin-zod`. Recognises `'zod'`, `'zod/v4'`, `'zod/v3'`. */
export const zodImportScope = new ZodImportScope('zod', ['zod', 'zod/v4', 'zod/v3'] as const);

/** Pre-built scope for `eslint-plugin-zod-mini`. Recognises `'zod/mini'`, `'zod/v4-mini'`. */
export const zodMiniImportScope = new ZodImportScope('zod-mini', [
  'zod/mini',
  'zod/v4-mini',
] as const);

/** Pre-built scope for `eslint-plugin-zod-core`. Recognises `'zod/v4/core'`. */
export const zodCoreImportScope = new ZodImportScope('zod-core', ['zod/v4/core'] as const);
