import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { collectZodSchemaConstraints } from './collect-zod-schema-constraints.js';
import type { ZodSchemaConstraint } from './collect-zod-schema-constraints.js';
import {
  detectZodSchemaRootNode,
  isOutermostCallExpression,
  isZodSchemaOfType,
  parseZodCallExpression,
} from './detect-zod-schema-root-node.js';
import type { ZodImports, ZodSchemaMeta } from './detect-zod-schema-root-node.js';
import { findVariable } from './find-variable.js';
import {
  followIdentifierValue,
  getIdentifierValue,
  isTypeAssertion,
  skipTypeAssertions,
} from './get-binding-initializer.js';
import { getImportedSchemaCalls } from './get-imported-schema-calls.js';
import { getStaticPropertyName } from './get-static-property-name.js';
import { getZodChainedMethodNames } from './get-zod-chained-method-names.js';
import { getImportedName } from './import-syntax-helpers.js';
import { isZodFactoryChainItem } from './is-zod-factory-chain-item.js';
import type { RuleListener, Settings, SourceCode } from './rule-types.js';
import type { ZodImportScope } from './zod-import-scope.js';
import { restoresZodMetadata } from './zod-metadata.js';
import {
  ZOD_NON_SCHEMA_PRODUCING_METHODS,
  chainsZodNonSchemaMethod,
} from './zod-non-schema-producing-methods.js';
import { isZodSchemaFactoryCall } from './zod-schema-factory-names.js';
import { ZOD_TYPE_CHANGING_METHODS } from './zod-type-changing-methods.js';

/** One zod import: the export it names, its local identifier, and the declaration carrying it. */
interface ZodImportBinding {
  /** The zod export name, or `'*'` for a namespace (`import * as z`, `import { z }`). */
  name: string;
  local: TSESTree.Identifier;
  declaration: TSESTree.ImportDeclaration;
}

/**
 * Which import specifiers a tracker records.
 *
 * - `value` — skip `import type { … }` and `{ type … }`, which a call-site rule wants:
 * those bindings are erased at runtime.
 * - `type` — only those.
 * - `all` — both, for a rule reading a type position, which either form reaches.
 */
type ZodImportKind = 'value' | 'type' | 'all';

/** What {@link ZodSchemaImportTracker.findZodChainedMethod} found. */
interface ZodChainedMethodMatch {
  /** The matched method name — one of the names asked for. */
  name: string;

  /** The chain from `collectZodChainMethods`. */
  methods: Array<ZodChainItem>;

  /** Index of the match in `methods`, `-1` when the walker could not name the matched call. */
  index: number;

  /** The matched call's callee, `null` whenever `index` is `-1` — report without a fix. */
  member: ZodChainMember | null;
}

function isZodChainMember(callee: TSESTree.Expression): callee is ZodChainMember {
  return (
    callee.type === AST_NODE_TYPES.MemberExpression &&
    !callee.computed &&
    callee.property.type === AST_NODE_TYPES.Identifier
  );
}

/** A schema's chain followed through local bindings, from {@link ZodSchemaImportTracker.collectZodSchemaChain}. */
interface ZodSchemaChain {
  /** The calls behind the bindings, then the ones written at the node; empty when any is unnameable. */
  methods: Array<ZodChainItem>;

  /** Index in `methods` of the first call written at the node; the ones before sit behind `binding`. */
  localStart: number;

  /** The local schema the node's chain continues from, `null` when it starts at a zod import. */
  binding: TSESTree.Identifier | null;
}

/** Options for {@link ZodSchemaImportTracker.createSchemaVisitor}. */
interface ZodSchemaVisitorOptions<TSchemaType extends string> {
  /**
   * Only run `onSchema` for these factories —
   * one name (`'string'`) or a list (`ZOD_OBJECT_METHODS`).
   * Omit to receive every zod schema.
   */
  schemaType?: TSchemaType | ReadonlyArray<TSchemaType>;

  /**
   * Also visit a chain rooted at a local `const` schema (`base.optional()`),
   * with `meta` describing the whole schema across the binding.
   * `node` is the local call, so `collectZodChainMethods(node)` and a fix only reach that part:
   * check the rule's fixer before opting in.
   * Needs a tracker built with a `sourceCode`.
   */
  localSchemas?: boolean;

  /** Called with each matching schema root and its detection metadata. */
  onSchema: (
    node: TSESTree.CallExpression,
    meta: ZodSchemaMeta & { schemaType: TSchemaType },
  ) => void;

  /**
   * Called with the outermost call of a chain on an imported schema (`imported.optional().parse(x)`),
   * in a file that imports zod too; see {@link ZodSchemaImportTracker.getImportedSchemaCalls}.
   * There is no `meta`, since what the import holds is unknown.
   * Needs a tracker built with a `sourceCode`.
   */
  onImportedSchema?: (node: TSESTree.CallExpression) => void;
}

/** Options for {@link ZodImportScope.createTracker}. */
export interface ZodTrackerOptions {
  /**
   * Required, because both wrong answers fail silently.
   * A call-site rule wants `'value'`; see {@link ZodImportKind}.
   */
  kind: ZodImportKind;
  /** The rule's `context.settings`, read for `importSources`. */
  settings: Readonly<Settings>;
  /** Enables the scope-aware `resolveZodImport` / `resolveZodExport` / `resolveZodSchema`. */
  sourceCode?: SourceCode;
}

/** The callee of a chain call written as a member: `z.string` or `<schema>.min`. */
export type ZodChainMember = TSESTree.MemberExpressionNonComputedName & {
  property: TSESTree.Identifier;
};

/** One call in a zod chain: the method's name and the call expression carrying it. */
export interface ZodChainItem {
  name: string;
  node: TSESTree.CallExpression;
  /** The call's callee; `null` only for a bare named-import factory (`string()`), so never past index 0. */
  member: ZodChainMember | null;
}

export interface ZodSchemaImportTracker {
  /**
   * Add this handler to your `ImportDeclaration` node visitor to allow tracking of `zod` imports
   *
   * @example
   * ```ts
   * const tracker = scope.createTracker({ kind: 'value', settings: context.settings });
   *
   * return {
   * ImportDeclaration: tracker.importDeclarationListener,
   * }
   * ```
   */
  importDeclarationListener: (node: TSESTree.ImportDeclaration) => void;

  /**
   * Builds the `{ ImportDeclaration, CallExpression }` visitor almost every rule needs:
   * it wires `importDeclarationListener`,
   * detects the schema root and applies the `schemaType` filter, so `onSchema` only sees matches.
   *
   * Prefer this over hand-wiring the two listeners —
   * forgetting `ImportDeclaration` silently disables detection for the whole file.
   * Spread it to add more visitor keys.
   *
   * @example
   * ```ts
   * return tracker.createSchemaVisitor({
   * schemaType: 'string',
   * onSchema(node, meta) { ... },
   * });
   * ```
   */
  createSchemaVisitor: <TSchemaType extends string = string>(
    options: ZodSchemaVisitorOptions<TSchemaType>,
  ) => RuleListener;

  /**
   * Returns true if the given name was imported as a zod namespace (e.g. `import * as z` or `import { z }`).
   * Must be called after `importDeclarationListener` has processed the file's imports.
   */
  isZodNamespace: (name: string) => boolean;

  /**
   * Given a local name used in code, returns the original zod export name,
   * or undefined if the name was not imported from zod as a named import.
   *
   * @example `import { output as ZodOutput } from 'zod'` → getNamedImportOriginal('ZodOutput') === 'output'
   */
  getNamedImportOriginal: (localName: string) => string | undefined;

  /**
   * Given an original zod export name, returns the local name used in code,
   * or undefined if that export was not imported.
   *
   * @example `import { output as ZodOutput } from 'zod'` → getNamedImportLocal('output') === 'ZodOutput'
   */
  getNamedImportLocal: (originalName: string) => string | undefined;

  /**
   * Check if given node is a zod schema
   */
  detectZodSchemaRootNode: (node: TSESTree.Node) => ZodSchemaMeta | null;

  /**
   * Walks up a chain of method calls and returns each call with its node.
   * Use this over `detectZodSchemaRootNode(...).methods` when the nodes are needed:
   * it only names plain-identifier properties, so every item is safe to rewrite,
   * while `methods` also covers computed members (`z['uuid']()`).
   *
   * The result is all-or-nothing:
   * either every call from the start of the chain to the outermost one is named —
   * so `chain[i]` lines up with `collectZodSchemaConstraints`' `chainIndex` —
   * or the array is empty.
   * It is never a partial chain missing its leading calls.
   *
   * The chain starts at the factory unless a property access precedes it, where the walk stops:
   * `z.object({…}).shape.a.optional()` gives `[optional]`, so `chain[0]` is not the factory there.
   *
   * Returns an empty array if the expression isn't a navigable zod chain,
   * which includes zod schemas built through a computed member (`z['string']().min(1)`):
   * those are still *detected*,
   * so a rule that reports on `onSchema` must handle an empty chain rather than index it.
   */
  collectZodChainMethods: (node: TSESTree.CallExpression) => Array<ZodChainItem>;

  /** Whether a chain item is the schema factory rather than a method called on a schema. */
  isZodFactoryChainItem: (item: Pick<ZodChainItem, 'member'>) => boolean;

  /**
   * Where the schema ends in a chain: the index of the first method, factory excluded,
   * that is not called on a schema (`.parse()` and its kin), or `chain.length`.
   * With `typeChange`, a method giving another schema (`.array()`, `.pipe()`, …) ends it too.
   */
  getZodSchemaChainEnd: (
    chain: ReadonlyArray<Pick<ZodChainItem, 'name' | 'member'>>,
    options?: { typeChange?: boolean },
  ) => number;

  /**
   * The factory call `collectZodChainMethods` starts at.
   * `null` when the chain is empty, or starts at a method: after a property access, or on a local schema.
   */
  getZodChainFactory: (node: TSESTree.CallExpression) => ZodChainItem | null;

  /**
   * Locates a method chained onto a schema — one name, or the first chained of several.
   * Presence is decided on `getZodChainedMethodNames`,
   * so an aliased factory (`import { number as finite }`) is not a match
   * and a computed factory (`z['number']().finite()`) still is.
   *
   * `null` means not chained: do not report.
   * A match with `member: null` means chained but unnameable: report without a fix.
   */
  findZodChainedMethod: (
    node: TSESTree.CallExpression,
    meta: ZodSchemaMeta,
    methodName: string | ReadonlyArray<string>,
  ) => ZodChainedMethodMatch | null;

  /**
   * Flattens a zod call chain into the constraints applied to the schema,
   * seen uniformly across API styles:
   * chained methods (`z.string().min(2)`, `zod`) become `chained` constraints,
   * recognized zod calls among `.check(...)` arguments (`z.string().check(z.minLength(2))`, `zod/mini`) become `check-argument` constraints.
   */
  collectZodSchemaConstraints: (node: TSESTree.CallExpression) => Array<ZodSchemaConstraint>;

  /**
   * The chain of the schema `node` builds, followed through local bindings:
   * with `const base = z.string().min(5)`, `base.max(3)` gives `[string, min, max]` and `localStart: 2`.
   * Needs a tracker built with a `sourceCode`.
   */
  collectZodSchemaChain: (node: TSESTree.CallExpression) => ZodSchemaChain;

  /** The constraints of a chain such as `collectZodSchemaChain`'s; their `chainIndex` indexes it. */
  collectZodChainConstraints: (methods: ReadonlyArray<ZodChainItem>) => Array<ZodSchemaConstraint>;

  /**
   * Whether removing the call at `chainIndex` of `node`'s own chain would bring back metadata it dropped,
   * read across local bindings when the tracker has a `sourceCode`.
   * Without an index, whether removing a wrapper around `node` would.
   */
  restoresZodMetadata: (node: TSESTree.CallExpression, chainIndex?: number) => boolean;

  /**
   * True if `node` is a zod call chain built from `schemaType`,
   * including inner calls such as the object of `z.number().min(0).isInt`.
   */
  isZodSchemaOfType: (node: TSESTree.Node, schemaType: string) => boolean;

  /**
   * Every tracked binding, in source order.
   * Use it when a fixer must pick an import to write against, or extend one.
   */
  getZodImportBindings: () => ReadonlyArray<ZodImportBinding>;

  /**
   * Whether a fixer may add a named zod export to `declaration`.
   * `false` for a configured source that only provides zod's namespace (`{ source, export }`).
   */
  acceptsNamedZodImports: (declaration: TSESTree.ImportDeclaration) => boolean;

  /**
   * The zod import an identifier resolves to, honouring lexical scope.
   * A shadowed `z` resolves to `null`, where {@link isZodNamespace} matches any name in the file.
   * Needs a tracker built with a `sourceCode`.
   */
  resolveZodImport: (node: TSESTree.Node) => ZodImportBinding | null;

  /**
   * The zod export a callee names: `string()` and `z.string()` both give `string`.
   * `null` for a bare namespace, a computed identifier key, or an optional member.
   * Needs a tracker built with a `sourceCode`.
   */
  resolveZodExport: (node: TSESTree.Node) => ZodImportBinding | null;

  /**
   * The schema an expression evaluates to, followed through `const` bindings:
   * with `const base = z.string()`, `base.optional()` gives the meta of `z.string().optional()`.
   * Unlike detection, the call need not be outermost.
   * `null` unless every step is provably a schema:
   * a non-zod import, a parse result, a helper call or a destructured binding is not one.
   * Needs a tracker built with a `sourceCode`.
   */
  resolveZodSchema: (node: TSESTree.Node) => ZodSchemaMeta | null;

  /**
   * The calls building `node` from a non-zod import, when each one is a schema method:
   * `imported.optional()`, `schemas.user.shape.id.nullable()`, or the same through a local variable.
   * It is a bet on the method names, not a proof as {@link resolveZodSchema} is.
   * `null` otherwise, as for a call to the import itself (`makeSchema()`).
   * Needs a tracker built with a `sourceCode`.
   */
  getImportedSchemaCalls: (node: TSESTree.CallExpression) => Array<TSESTree.CallExpression> | null;
}

/**
 * Creates a tracker for one file, scoped to `importScope`.
 * Rules normally reach it through {@link ZodImportScope.createTracker}.
 */
export function trackZodSchemaImports(
  scope: ZodImportScope,
  { kind, settings, sourceCode }: ZodTrackerOptions,
): ZodSchemaImportTracker {
  const sources = scope.getSources(settings);
  const imports: ZodImports = {
    namespaces: new Set<string>(),
    // localName → original export name
    named: new Map<string, string>(),
  };
  // original export name → localName (last import wins)
  const zodNamedImportsByOriginal = new Map<string, string>();
  const bindings: Array<ZodImportBinding> = [];

  // Safe to cache: the walk only reads the import map for the head of a named-import chain,
  // and imports are visited before the code that uses them.
  const chainCache = new WeakMap<TSESTree.CallExpression, Array<ZodChainItem>>();

  function collectZodChainMethods(node: TSESTree.CallExpression): Array<ZodChainItem> {
    const cached = chainCache.get(node);
    if (cached) {
      return cached;
    }

    const methods: Array<ZodChainItem> = [];
    let current: TSESTree.Expression | null = node;

    while (current.type === AST_NODE_TYPES.CallExpression) {
      const { callee } = current as { callee: TSESTree.Expression };

      // Match: z.number(), z.int(), z.minLength(), etc.
      if (isZodChainMember(callee)) {
        methods.unshift({
          name: callee.property.name,
          node: current,
          member: callee,
        });

        current = callee.object;
        continue;
      }

      // Match named import: number(), int(), etc.
      if (callee.type === AST_NODE_TYPES.Identifier) {
        methods.unshift({
          // the export name, so an aliased import (`import { custom as c }`) is still found by name
          name: imports.named.get(callee.name) ?? callee.name,
          node: current,
          member: null,
        });

        break;
      }

      // Unnameable callee (`z['string']()`): a partial chain would miss its leading calls, so return none.
      methods.length = 0;
      break;
    }

    chainCache.set(node, methods);
    return methods;
  }

  function findZodChainedMethod(
    node: TSESTree.CallExpression,
    meta: ZodSchemaMeta,
    methodName: string | ReadonlyArray<string>,
  ): ZodChainedMethodMatch | null {
    const wanted = typeof methodName === 'string' ? [methodName] : methodName;
    const name = getZodChainedMethodNames(meta).find((it) => wanted.includes(it));
    if (name === undefined) {
      return null;
    }

    const methods = collectZodChainMethods(node);
    // Skip index 0: the factory, which shares the name only by coincidence (`z.finite()`).
    const index = methods.findIndex((it, position) => position > 0 && it.name === name);

    return { name, methods, index, member: methods[index]?.member ?? null };
  }

  function records(isTypeOnly: boolean): boolean {
    return kind === 'all' || isTypeOnly === (kind === 'type');
  }

  function importDeclarationListener(node: TSESTree.ImportDeclaration): void {
    const sourceExport = sources.get(node.source.value);
    if (sourceExport === undefined) {
      return;
    }
    const typeDeclaration = node.importKind === 'type';
    if (typeDeclaration && !records(true)) {
      return;
    }

    for (const spec of node.specifiers) {
      const isImportSpecifier = spec.type === AST_NODE_TYPES.ImportSpecifier;
      if (!records(typeDeclaration || (isImportSpecifier && spec.importKind === 'type'))) {
        continue;
      }
      const name = getImportedName(spec);
      // A named `z` is the namespace; a configured export source provides only that one export.
      const isNamespace =
        sourceExport === null ? !isImportSpecifier || name === 'z' : name === sourceExport;
      if (isNamespace) {
        imports.namespaces.add(spec.local.name);
        bindings.push({ name: '*', local: spec.local, declaration: node });
      } else if (sourceExport === null && name !== null) {
        imports.named.set(spec.local.name, name);
        zodNamedImportsByOriginal.set(name, spec.local.name);
        bindings.push({ name, local: spec.local, declaration: node });
      }
    }
  }

  function resolveZodImport(node: TSESTree.Node): ZodImportBinding | null {
    if (node.type !== AST_NODE_TYPES.Identifier) {
      return null;
    }
    if (!sourceCode) {
      throw new Error('resolveZodImport needs a tracker created with a `sourceCode`.');
    }
    const variable = findVariable(sourceCode.getScope(node), node.name);
    // more than one definition means the binding is re-declared, so the import does not settle its value
    const definition = variable?.defs.length === 1 ? variable.defs[0] : undefined;
    if (
      definition?.type !== 'ImportBinding' ||
      definition.node.type === AST_NODE_TYPES.TSImportEqualsDeclaration
    ) {
      return null;
    }
    const { local } = definition.node;
    return bindings.find((item) => item.local === local) ?? null;
  }

  function resolveZodExport(node: TSESTree.Node): ZodImportBinding | null {
    if (node.type === AST_NODE_TYPES.Identifier) {
      const found = resolveZodImport(node);
      return found && found.name !== '*' ? found : null;
    }
    if (node.type !== AST_NODE_TYPES.MemberExpression || node.optional) {
      return null;
    }
    const found = resolveZodImport(node.object);
    const name = getStaticPropertyName(node);
    return found?.name === '*' && name ? { ...found, name } : null;
  }

  function isZodImportName(name: string): boolean {
    return imports.namespaces.has(name) || imports.named.has(name);
  }

  const schemaCache = new WeakMap<TSESTree.Node, ZodSchemaMeta | null>();

  function resolveZodSchema(node: TSESTree.Node): ZodSchemaMeta | null {
    if (!sourceCode) {
      throw new Error('resolveZodSchema needs a tracker created with a `sourceCode`.');
    }
    const cached = schemaCache.get(node);
    if (cached !== undefined) {
      return cached;
    }
    // A node reached again while it resolves is a binding cycle, which is a TDZ error at runtime.
    schemaCache.set(node, null);
    let result: ZodSchemaMeta | null = null;
    if (isTypeAssertion(node)) {
      result = resolveZodSchema(node.expression);
    } else if (node.type === AST_NODE_TYPES.Identifier) {
      const init = getIdentifierValue(sourceCode, node);
      result = init && resolveZodSchema(init);
    } else if (node.type === AST_NODE_TYPES.CallExpression) {
      const meta = parseZodCallExpression(node, imports, resolveZodSchema);
      result =
        meta && isZodSchemaFactoryCall(meta) && !chainsZodNonSchemaMethod(meta) ? meta : null;
    }
    schemaCache.set(node, result);
    return result;
  }

  function resolveImportedSchemaCalls(
    node: TSESTree.CallExpression,
  ): Array<TSESTree.CallExpression> | null {
    if (!sourceCode) {
      throw new Error('getImportedSchemaCalls needs a tracker created with a `sourceCode`.');
    }
    const found = getImportedSchemaCalls(sourceCode, node);
    return found && !resolveZodImport(found.root) ? found.calls : null;
  }

  function getZodSchemaChainEnd(
    chain: ReadonlyArray<Pick<ZodChainItem, 'name' | 'member'>>,
    { typeChange = false }: { typeChange?: boolean } = {},
  ): number {
    const end = chain.findIndex(
      (item) =>
        (ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(item.name) ||
          (typeChange && ZOD_TYPE_CHANGING_METHODS.includes(item.name))) &&
        !isZodFactoryChainItem(item, isZodImportName),
    );
    return end === -1 ? chain.length : end;
  }

  /** Whether `node` ends a chain on an imported schema, `.parse()` and its kin allowed after it. */
  function isImportedSchemaChain(node: TSESTree.CallExpression): boolean {
    if (bindings.length === 0 || !isOutermostCallExpression(node)) {
      return false;
    }
    const chain = collectZodChainMethods(node);
    const last = chain.slice(0, getZodSchemaChainEnd(chain)).at(-1);
    return last !== undefined && resolveImportedSchemaCalls(last.node) !== null;
  }

  const collectZodChainConstraints = (
    methods: ReadonlyArray<ZodChainItem>,
  ): Array<ZodSchemaConstraint> =>
    collectZodSchemaConstraints(
      methods,
      (argument) => detectZodSchemaRootNode(argument, imports),
      isZodImportName,
    );

  const collectConstraints = (node: TSESTree.CallExpression): Array<ZodSchemaConstraint> =>
    collectZodChainConstraints(collectZodChainMethods(node));

  const schemaChainCache = new WeakMap<TSESTree.CallExpression, ZodSchemaChain>();

  function collectZodSchemaChain(node: TSESTree.CallExpression): ZodSchemaChain {
    if (!sourceCode) {
      throw new Error('collectZodSchemaChain needs a tracker created with a `sourceCode`.');
    }
    const local = collectZodChainMethods(node);
    const head = local.at(0);
    const receiver = head?.member && skipTypeAssertions(head.member.object);
    // `resolveZodSchema` proves every step behind the receiver is a schema, so the walk ends.
    if (
      !head ||
      receiver?.type !== AST_NODE_TYPES.Identifier ||
      isZodFactoryChainItem(head, isZodImportName) ||
      !resolveZodSchema(receiver)
    ) {
      return { methods: local, localStart: 0, binding: null };
    }
    const cached = schemaChainCache.get(node);
    if (cached) {
      return cached;
    }
    const value = followIdentifierValue(sourceCode, receiver);
    const behind =
      value?.type === AST_NODE_TYPES.CallExpression ? collectZodSchemaChain(value).methods : [];
    // All-or-nothing, as `collectZodChainMethods` is: an unnameable base leaves no chain.
    const chain: ZodSchemaChain = {
      methods: behind.length === 0 ? [] : [...behind, ...local],
      localStart: behind.length,
      binding: receiver,
    };
    schemaChainCache.set(node, chain);
    return chain;
  }

  return {
    importDeclarationListener,

    createSchemaVisitor<TSchemaType extends string>({
      schemaType,
      localSchemas = false,
      onSchema,
      onImportedSchema,
    }: ZodSchemaVisitorOptions<TSchemaType>): RuleListener {
      const allowed: ReadonlyArray<string> | undefined =
        typeof schemaType === 'string' ? [schemaType] : schemaType;
      if (localSchemas && !sourceCode) {
        throw new Error(
          'createSchemaVisitor({ localSchemas }) needs a tracker created with a `sourceCode`.',
        );
      }
      const resolveRoot = localSchemas ? resolveZodSchema : undefined;

      return {
        ImportDeclaration: importDeclarationListener,
        CallExpression(node): void {
          const meta = detectZodSchemaRootNode(node, imports, resolveRoot);
          if (!meta) {
            if (onImportedSchema && isImportedSchemaChain(node)) {
              onImportedSchema(node);
            }
            return;
          }
          if (allowed && !allowed.includes(meta.schemaType)) {
            return;
          }
          // `includes` cannot narrow, and with no filter `TSchemaType` is `string`.
          onSchema(node, meta as ZodSchemaMeta & { schemaType: TSchemaType });
        },
      };
    },

    isZodNamespace: (name) => imports.namespaces.has(name),

    getNamedImportOriginal: (localName) => imports.named.get(localName),

    getNamedImportLocal: (originalName) => zodNamedImportsByOriginal.get(originalName),

    detectZodSchemaRootNode: (node) => detectZodSchemaRootNode(node, imports),

    collectZodChainMethods,

    findZodChainedMethod,

    isZodFactoryChainItem: (item) => isZodFactoryChainItem(item, isZodImportName),

    getZodSchemaChainEnd,

    getZodChainFactory: (node): ZodChainItem | null => {
      const head = collectZodChainMethods(node).at(0);
      return head && isZodFactoryChainItem(head, isZodImportName) ? head : null;
    },

    collectZodSchemaConstraints: collectConstraints,

    collectZodSchemaChain,

    collectZodChainConstraints,

    restoresZodMetadata(node, chainIndex): boolean {
      // Metadata written behind a binding comes back too, when every call there is named.
      const chain = sourceCode && collectZodSchemaChain(node);
      const { methods, localStart } = chain?.methods.length
        ? chain
        : { methods: collectZodChainMethods(node), localStart: 0 };
      return restoresZodMetadata(
        methods,
        collectZodChainConstraints(methods),
        chainIndex === undefined ? methods.length : localStart + chainIndex,
      );
    },

    isZodSchemaOfType: (node, schemaType) => isZodSchemaOfType(node, schemaType, imports),

    getZodImportBindings: () => bindings,

    acceptsNamedZodImports: (declaration) => sources.get(declaration.source.value) === null,

    resolveZodImport,

    resolveZodExport,

    resolveZodSchema,

    getImportedSchemaCalls: resolveImportedSchemaCalls,
  };
}
