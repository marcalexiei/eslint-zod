import type { ZodMethodName, ZodMiniMethodName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { findVariable } from './find-variable.js';
import {
  getBindingInitializer,
  isTypeAssertion,
  skipTypeAssertions,
} from './get-binding-initializer.js';
import { getStaticPropertyName } from './get-static-property-name.js';
import { bindsWholeModule, getImportedName } from './import-syntax-helpers.js';
import type { RuleContext, RuleListener, ScopeVariable, SourceCode } from './rule-types.js';
import type { ZodImportScope } from './zod-import-scope.js';
import { isZodMetadataWritingMethod } from './zod-metadata.js';
import { isZodNonSchemaHelperName } from './zod-non-schema-helper-names.js';
import { ZOD_NON_SCHEMA_PRODUCING_METHODS } from './zod-non-schema-producing-methods.js';
import { ZodSchema } from './zod-schema.js';
import type { ZodCall, ZodCallMember, ZodImport, ZodSchemaParts } from './zod-schema.js';

/** What a {@link ZodFile} reads from a rule's context. */
export type ZodFileContext = Readonly<Pick<RuleContext<never>, 'settings' | 'sourceCode'>>;

/** What an expression holds: a schema, or what one is read from. */
interface Held extends Omit<ZodSchemaParts, 'node'> {
  /** A module namespace, whose exports may be schemas but which is not one itself. */
  isModule?: boolean;
}

/** A schema whose `factory` is known to be one of `TFactory`. */
type ZodSchemaOf<TFactory extends string | null> = ZodSchema & {
  factory: TFactory;
  factoryCall: TFactory extends string ? ZodCall : ZodCall | null;
};

/** Options for {@link ZodFile.visitSchemas}. */
interface ZodSchemaVisitorOptions<TFactory extends string | null> {
  /** Only visit schemas built by these factories, e.g. `'string'` or `'coerce.boolean'`. */
  factory?: TFactory | ReadonlyArray<TFactory>;

  /**
   * Also visit a chain continuing from a local variable (`base.optional()`).
   * Its first calls are shared with the variable's other uses, so a fix must leave them alone.
   */
  localSchemas?: boolean;

  /** Also visit a chain on another module's import (`imported.optional()`), a bet on the method names. */
  importedSchemas?: boolean;

  onSchema: (schema: ZodSchemaOf<TFactory>) => void;
}

/**
 * Methods taken as proof that their receiver is a schema, when it is imported from another module.
 * Names other values share are left out: string formats (`ids.uuid()`), `int` (`faker.number.int()`), `size`, `trim`, …
 */
const SCHEMA_METHODS: ReadonlySet<string> = new Set<ZodMethodName | ZodMiniMethodName>([
  // wrappers
  'optional',
  'exactOptional',
  'nonoptional',
  'nullable',
  'nullish',
  'default',
  'prefault',
  'catch',
  'readonly',
  'brand',
  'unwrap',
  'removeDefault',
  'removeCatch',

  // composition
  'array',
  'and',
  'or',
  'pipe',
  'transform',
  'refine',
  'superRefine',
  'overwrite',
  'check',
  'with',

  // objects and enums
  'extend',
  'safeExtend',
  'merge',
  'pick',
  'omit',
  'partial',
  'deepPartial',
  'required',
  'keyof',
  'catchall',
  'strict',
  'strip',
  'loose',
  'passthrough',
  'exclude',
  'extract',

  // checks
  'min',
  'max',
  'nonempty',
  'gt',
  'gte',
  'lt',
  'lte',
  'positive',
  'negative',
  'nonnegative',
  'nonpositive',
  'multipleOf',
  'regex',
]);

function toZodCallMember(callee: TSESTree.Expression): ZodCallMember | null {
  return callee.type === AST_NODE_TYPES.MemberExpression &&
    !callee.computed &&
    callee.property.type === AST_NODE_TYPES.Identifier
    ? (callee as ZodCallMember)
    : null;
}

/** Whether a method returns a schema; `.meta()` without arguments reads the metadata instead. */
function returnsSchema(name: string, node: TSESTree.CallExpression): boolean {
  return (
    !ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(name) &&
    !(name === 'meta' && node.arguments.length === 0)
  );
}

/** The method called directly on `node`: `z.string().min(1)` for `z.string()`. */
function getNextCall(node: TSESTree.CallExpression): TSESTree.CallExpression | null {
  let receiver: TSESTree.Node = node;
  while (isTypeAssertion(receiver.parent)) {
    receiver = receiver.parent;
  }
  const member = receiver.parent;
  return member.type === AST_NODE_TYPES.MemberExpression &&
    member.object === receiver &&
    member.parent.type === AST_NODE_TYPES.CallExpression &&
    member.parent.callee === member
    ? member.parent
    : null;
}

/**
 * A file as zod sees it: its zod imports and the schemas they build.
 * References are followed by lexical scope, so a shadowed `z` is never zod.
 * Rules reach it through {@link ZodImportScope.read}, which shares one per file.
 */
export class ZodFile {
  /** Every zod import, in source order. */
  readonly imports: ReadonlyArray<ZodImport>;

  readonly #sourceCode: Readonly<SourceCode>;
  readonly #sources: ReadonlyMap<string, string | null>;
  readonly #references = new Map<TSESTree.Node, ZodImport>();
  readonly #chains = new Map<TSESTree.CallExpression, ZodSchema | null>();
  readonly #variables = new Map<ScopeVariable, Held | null>();
  /** The last answer of {@link #getWholeChain}, which every rule asks for in turn. */
  #visited: { node: TSESTree.CallExpression; schema: ZodSchema | null } | null = null;

  constructor(scope: ZodImportScope, context: ZodFileContext, includeTypes: boolean) {
    this.#sourceCode = context.sourceCode;
    this.#sources = scope.getSources(context.settings);
    this.imports = context.sourceCode.ast.body.flatMap((statement) =>
      statement.type === AST_NODE_TYPES.ImportDeclaration &&
      (includeTypes || statement.importKind !== 'type')
        ? this.#readImports(statement, includeTypes)
        : [],
    );
    for (const item of this.imports) {
      for (const variable of this.#sourceCode.getDeclaredVariables(item.local.parent)) {
        for (const { identifier } of variable.references) {
          this.#references.set(identifier, item);
        }
      }
    }
  }

  /** The zod import an identifier refers to. */
  getImport(node: TSESTree.Node): ZodImport | null {
    return this.#references.get(node) ?? null;
  }

  /** The zod export an expression names, and its import: `string` and `z.string` give `string`, `z.iso.date` gives `iso.date`. */
  resolveExport(node: TSESTree.Node): { name: string; source: ZodImport } | null {
    const path: Array<string> = [];
    let current = node;
    while (current.type === AST_NODE_TYPES.MemberExpression) {
      const name = getStaticPropertyName(current);
      if (name === null) {
        return null;
      }
      path.unshift(name);
      current = current.object;
    }
    const source = this.getImport(current);
    if (source && source.name !== '*') {
      path.unshift(source.name);
    }
    return source && path.length > 0 ? { name: path.join('.'), source } : null;
  }

  /**
   * How to write a zod export at `at`, as `union` or `z.union`, from the same module as `source`
   * and in its style when both are imported.
   * `null` when no import provides it there.
   */
  getExportText(name: string, at: TSESTree.Node, source: ZodImport | null): string | null {
    const scope = this.#sourceCode.getScope(at);
    const reachable = this.imports.filter(
      ({ declaration, local }) =>
        declaration.source.value === source?.declaration.source.value &&
        findVariable(scope, local.name)?.defs[0]?.node === local.parent,
    );
    const named = reachable.find((it) => it.name === name);
    const namespace = reachable.find((it) => it.name === '*');
    if (named && !(namespace && source?.name === '*')) {
      return named.local.name;
    }
    return namespace ? `${namespace.local.name}.${name}` : null;
  }

  /** Whether a fixer may add a named zod export to `declaration`: not when it only provides zod's namespace. */
  acceptsNamedImports(declaration: TSESTree.ImportDeclaration): boolean {
    return this.#sources.get(declaration.source.value) === null;
  }

  /**
   * The chain a call ends: of a schema, a standalone check (`z.minLength(1)`) or another module's import.
   * `null` for a helper (`z.toJSONSchema(…)`), a parse result, and anything that is not a call.
   * To ask whether a value is a schema, use {@link resolveSchema}.
   */
  getChain(node: TSESTree.Node): ZodSchema | null {
    if (node.type !== AST_NODE_TYPES.CallExpression) {
      return null;
    }
    let schema = this.#chains.get(node);
    if (schema === undefined) {
      schema = this.#readChain(node);
      this.#chains.set(node, schema);
    }
    return schema;
  }

  /**
   * The schema an expression is proven to hold, followed through local variables.
   * `null` for a check, a chain on another module's import, and a property of a schema.
   */
  resolveSchema(node: TSESTree.Node): ZodSchema | null {
    const held = this.#read(node);
    return held instanceof ZodSchema && held.isProven ? held : null;
  }

  /** Whether an expression is a proven schema, or a property of one (`user.shape.name`). */
  isSchemaOrProperty(node: TSESTree.Node): boolean {
    return Boolean(this.#read(node)?.source);
  }

  /**
   * The visitor almost every rule returns: `onSchema` runs once per schema, on its whole chain.
   * Empty when the file imports no zod, so the linter skips the rule there.
   */
  visitSchemas<TFactory extends string | null = string | null>({
    factory,
    localSchemas = false,
    importedSchemas = false,
    onSchema,
  }: ZodSchemaVisitorOptions<TFactory>): RuleListener {
    if (this.imports.length === 0) {
      return {};
    }
    const factories: ReadonlyArray<string | null> | undefined =
      typeof factory === 'string' || factory === null ? [factory] : factory;
    return {
      CallExpression: (node): void => {
        const schema = this.#getWholeChain(node);
        if (
          schema &&
          (schema.ownStart === 0 || !schema.source || localSchemas) &&
          (schema.source || importedSchemas) &&
          (!factories || factories.includes(schema.factory))
        ) {
          // `includes` cannot narrow.
          onSchema(schema as ZodSchemaOf<TFactory>);
        }
      },
    };
  }

  #readImports(declaration: TSESTree.ImportDeclaration, includeTypes: boolean): Array<ZodImport> {
    const sourceExport = this.#sources.get(declaration.source.value);
    if (sourceExport === undefined) {
      return [];
    }
    return declaration.specifiers.flatMap((specifier) => {
      const isImportSpecifier = specifier.type === AST_NODE_TYPES.ImportSpecifier;
      if (!includeTypes && isImportSpecifier && specifier.importKind === 'type') {
        return [];
      }
      const name = getImportedName(specifier);
      // A configured export source provides only that one export.
      const isNamespace =
        sourceExport === null ? bindsWholeModule(specifier) : name === sourceExport;
      if (isNamespace) {
        return [{ name: '*', local: specifier.local, declaration }];
      }
      return sourceExport === null && name !== null
        ? [{ name, local: specifier.local, declaration }]
        : [];
    });
  }

  /** The chain a call ends, `null` when another call continues it. */
  #getWholeChain(node: TSESTree.CallExpression): ZodSchema | null {
    if (this.#visited?.node !== node) {
      const schema = this.getChain(node);
      const next = schema && getNextCall(node);
      this.#visited = { node, schema: next && this.getChain(next) ? null : schema };
    }
    return this.#visited.schema;
  }

  #readChain(node: TSESTree.CallExpression): ZodSchema | null {
    const { callee } = node;
    const build = (held: Held, name: string): ZodSchema =>
      new ZodSchema(
        { ...held, node, calls: [...held.calls, { name, node, member: toZodCallMember(callee) }] },
        (argument) => this.getChain(argument),
      );

    const factory = this.resolveExport(callee);
    if (factory) {
      const { name, source } = factory;
      return isZodNonSchemaHelperName(name)
        ? null
        : build(
            { factory: name, calls: [], ownStart: 0, binding: null, source },
            name.slice(name.lastIndexOf('.') + 1),
          );
    }

    if (callee.type !== AST_NODE_TYPES.MemberExpression) {
      return null;
    }
    const name = getStaticPropertyName(callee);
    const receiver =
      name !== null && returnsSchema(name, node) && this.#readReceiver(callee.object);
    return receiver &&
      !receiver.isModule &&
      (receiver.source || SCHEMA_METHODS.has(name) || isZodMetadataWritingMethod(name))
      ? build(receiver, name)
      : null;
  }

  /** {@link #read}, with the calls behind a variable marked as its own. */
  #readReceiver(node: TSESTree.Node): Held | null {
    const held = this.#read(node);
    const variable = skipTypeAssertions(node);
    return held && held.calls.length > 0 && variable.type === AST_NODE_TYPES.Identifier
      ? { ...held, ownStart: held.calls.length, binding: variable }
      : held;
  }

  #read(node: TSESTree.Node): Held | null {
    const value = skipTypeAssertions(node);
    if (value.type === AST_NODE_TYPES.Identifier) {
      return this.#readVariable(value);
    }
    if (value.type !== AST_NODE_TYPES.MemberExpression) {
      return this.getChain(value);
    }
    const held = this.#readReceiver(value.object);
    // What a property holds is unknown, so its schema starts over.
    return held && { ...held, factory: null, calls: [], ownStart: 0, isModule: false };
  }

  #readVariable(identifier: TSESTree.Identifier): Held | null {
    const variable = findVariable(this.#sourceCode.getScope(identifier), identifier.name);
    if (!variable) {
      return null;
    }
    let held = this.#variables.get(variable);
    if (held === undefined) {
      // Reached again while it resolves, it is a cycle, which is a TDZ error at runtime.
      this.#variables.set(variable, null);
      held = this.#readDefinition(variable);
      this.#variables.set(variable, held);
    }
    return held;
  }

  #readDefinition(variable: ScopeVariable): Held | null {
    const definition = variable.defs.at(0);
    if (definition?.type === 'ImportBinding') {
      const isModule = definition.node.type === AST_NODE_TYPES.ImportNamespaceSpecifier;
      return this.imports.some((it) => it.local.parent === definition.node)
        ? null
        : { factory: null, calls: [], ownStart: 0, binding: null, source: null, isModule };
    }
    const init = getBindingInitializer(variable);
    const held = init && this.#read(init);
    // A variable must hold a proven schema, not a check or a property of one (`const { shape } = schema`).
    return held && (held.source === null || this.resolveSchema(init)) ? held : null;
  }
}
