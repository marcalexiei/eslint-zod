import { trackZodSchemaImports } from './track-zod-schema-imports.js';
import type { ZodSchemaImportTracker, ZodTrackerOptions } from './track-zod-schema-imports.js';

/** The export a configured source provides zod's namespace under, `null` when the module mirrors zod. */
export type ZodImportSourceExport = string | null;

/** The configured sources by name, read from a rule's `context.settings`. */
export type ZodConfiguredSources = ReadonlyMap<string, ZodImportSourceExport>;

function parseSourceSetting(
  entry: unknown,
): { source: string; export: ZodImportSourceExport } | null {
  if (typeof entry === 'string') {
    return entry === '' ? null : { source: entry, export: null };
  }
  if (typeof entry !== 'object' || entry === null) {
    return null;
  }
  const { source, export: name, ...rest } = entry as Record<string, unknown>;
  // An unknown key is likely a typo of `export`, which would turn the entry into a mirror.
  if (typeof source !== 'string' || source === '' || Object.keys(rest).length > 0) {
    return null;
  }
  if (name === undefined) {
    return { source, export: null };
  }
  return typeof name === 'string' && name !== '' ? { source, export: name } : null;
}

interface ZodImportScopeOptions<TSources extends ReadonlyArray<string>> {
  /** The plugin's key under `settings`, also its name after `eslint-plugin-`. */
  settingsKey: string;
  sources: TSources;
}

/**
 * Defines the set of import source strings (e.g. `'zod'`, `'zod/mini'`) that a plugin considers in-scope.
 * Used by each plugin's rules to ignore files that import from a different Zod surface.
 * Users add sources through `settings[settingsKey].importSources`, read by trackers and `consistent-import-source`.
 *
 * @example
 * ```ts
 * const scope = new ZodImportScope({ settingsKey: 'zod', sources: ['zod', 'zod/v4'] as const });
 * scope.isAllowed('zod');      // true
 * scope.isAllowed('zod/mini'); // false
 * ```
 */
export class ZodImportScope<TSources extends ReadonlyArray<string> = ReadonlyArray<string>> {
  /** The plugin's key under `settings`. */
  readonly settingsKey: string;

  /** The list of import source strings recognised by this scope. */
  readonly sources: TSources;

  private readonly configuredCache = new WeakMap<object, ZodConfiguredSources>();

  constructor({ settingsKey, sources }: ZodImportScopeOptions<TSources>) {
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
   * The sources `settings[settingsKey].importSources` adds.
   * An entry is a module mirroring zod, or `{ source, export }` for a module whose `export` is zod's namespace.
   * Throws on a malformed entry, naming it.
   */
  getConfiguredSources(settings: Readonly<Record<string, unknown>>): ZodConfiguredSources {
    const cached = this.configuredCache.get(settings);
    if (cached) {
      return cached;
    }

    const path = `settings.${this.settingsKey}.importSources`;
    const pluginSettings = settings[this.settingsKey];
    const entries: unknown =
      typeof pluginSettings === 'object' && pluginSettings !== null
        ? (pluginSettings as Record<string, unknown>).importSources
        : undefined;
    if (entries !== undefined && !Array.isArray(entries)) {
      throw new TypeError(`eslint-plugin-${this.settingsKey}: \`${path}\` must be an array.`);
    }

    const configured = new Map<string, ZodImportSourceExport>();
    for (const [index, entry] of (entries ?? []).entries()) {
      const parsed = parseSourceSetting(entry);
      if (!parsed) {
        throw new TypeError(
          `eslint-plugin-${this.settingsKey}: \`${path}[${index}]\` must be a module name` +
            ' or `{ source, export? }` with string values and no other key.',
        );
      }
      if (this.isAllowed(parsed.source)) {
        throw new TypeError(
          `eslint-plugin-${this.settingsKey}: \`${path}[${index}]\` is "${parsed.source}", which is built in.`,
        );
      }
      if (configured.has(parsed.source)) {
        throw new TypeError(
          `eslint-plugin-${this.settingsKey}: \`${path}[${index}]\` repeats "${parsed.source}".`,
        );
      }
      configured.set(parsed.source, parsed.export);
    }

    this.configuredCache.set(settings, configured);
    return configured;
  }

  /**
   * Creates an import tracker bound to this scope and the user's configured sources.
   * Call it once per `create(...)` — a tracker accumulates one file's imports.
   *
   * `kind` is required — `'value'` for a rule resolving calls, `'all'` for a type position.
   * Both wrong answers fail silently.
   * `settings` is required for the same reason: without it, configured sources go unseen.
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
export const zodImportScope = new ZodImportScope({
  settingsKey: 'zod',
  sources: ['zod', 'zod/v4', 'zod/v3'] as const,
});

/** Pre-built scope for `eslint-plugin-zod-mini`. Recognises `'zod/mini'`, `'zod/v4-mini'`. */
export const zodMiniImportScope = new ZodImportScope({
  settingsKey: 'zod-mini',
  sources: ['zod/mini', 'zod/v4-mini'] as const,
});

/** Pre-built scope for `eslint-plugin-zod-core`. Recognises `'zod/v4/core'`. */
export const zodCoreImportScope = new ZodImportScope({
  settingsKey: 'zod-core',
  sources: ['zod/v4/core'] as const,
});
