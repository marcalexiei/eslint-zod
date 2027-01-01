import type { TSESTree } from '@typescript-eslint/types';

import { isZodSchemaFactoryName } from './zod-schema-factory-names.js';
import { ZOD_TYPE_CHANGING_METHODS } from './zod-type-changing-methods.js';

/** One zod import: the export it names, its local identifier, and the declaration carrying it. */
export interface ZodImport {
  /** The zod export name, or `'*'` for the namespace (`import * as z`, `import { z }`). */
  name: string;
  local: TSESTree.Identifier;
  declaration: TSESTree.ImportDeclaration;
}

/** A callee a fixer can rename in place: `z.string` or `<schema>.min`, not computed. */
export type ZodCallMember = TSESTree.MemberExpressionNonComputedName & {
  property: TSESTree.Identifier;
};

/** One call building a schema: its factory, or a method chained on it. */
export interface ZodCall {
  /** The method, or the factory's own name: `string` for an aliased `str()`, `date` for `z.iso.date()`. */
  name: string;
  node: TSESTree.CallExpression;
  /** `null` for a bare named import (`string()`) and a computed name (`z['string']()`): report without a fix. */
  member: ZodCallMember | null;
}

/**
 * A constraint on a schema, seen the same way across the two API styles:
 * `chained` for `.min(2)` (`zod`), `check-argument` for `.check(z.minLength(2))` (`zod/mini`).
 */
export interface ZodSchemaConstraint {
  origin: 'chained' | 'check-argument';
  /** The name as written; map it with `canonicalizeZodConstraintName`, as `min` depends on the type. */
  name: string;
  /** The call carrying the constraint's arguments. */
  node: TSESTree.CallExpression;
  /** The chained call it sits in: itself, or the `.check(...)`. */
  call: ZodCall;
  /** Index of `call` in {@link ZodSchema.calls}. */
  callIndex: number;
}

/** What a {@link ZodSchema} is built from. */
export type ZodSchemaParts = Pick<
  ZodSchema,
  'node' | 'factory' | 'calls' | 'ownStart' | 'binding' | 'source'
>;

/** Whether a chained method is `.check(...)` or its alias `.with(...)`. */
export function isZodCheckMethodName(name: string): boolean {
  return name === 'check' || name === 'with';
}

/**
 * The run of calls building one schema, `z.string().min(1)`.
 * What does not return a schema (`.parse(x)`) ends it,
 * and a property access starts another one: `z.object({…}).shape.a.optional()` holds two.
 */
export class ZodSchema {
  /** The last call, which evaluates to the schema. */
  readonly node: TSESTree.CallExpression;

  /**
   * The export building the schema, its namespace included: `string`, `iso.date`, `coerce.number`.
   * `null` when unknown: after a property access, or on a schema imported from another module.
   */
  readonly factory: string | null;

  /** Every call, the factory first, the ones behind {@link binding} included. */
  readonly calls: ReadonlyArray<ZodCall>;

  /** Index in {@link calls} of the first one written here rather than behind {@link binding}. */
  readonly ownStart: number;

  /** The local variable the chain continues from, or from a property of (`base.optional()`, `user.shape.a.optional()`). */
  readonly binding: TSESTree.Identifier | null;

  /** The zod import the chain starts at; `null` when it starts at another module's import. */
  readonly source: ZodImport | null;

  readonly #getChain: (node: TSESTree.Node) => ZodSchema | null;
  #constraints: ReadonlyArray<ZodSchemaConstraint> | undefined;

  constructor(
    { node, factory, calls, ownStart, binding, source }: ZodSchemaParts,
    getChain: (node: TSESTree.Node) => ZodSchema | null,
  ) {
    this.node = node;
    this.factory = factory;
    this.calls = calls;
    this.ownStart = ownStart;
    this.binding = binding;
    this.source = source;
    this.#getChain = getChain;
  }

  /** The call building the schema, `null` when {@link factory} is. */
  get factoryCall(): ZodCall | null {
    return this.factory === null ? null : this.calls[0];
  }

  /** The calls chained on the factory. */
  get methods(): ReadonlyArray<ZodCall> {
    return this.factory === null ? this.calls : this.calls.slice(1);
  }

  /** The calls written here; the others are reported on {@link binding}'s own chain. */
  get ownCalls(): ReadonlyArray<ZodCall> {
    return this.calls.slice(this.ownStart);
  }

  /** Whether it surely builds a schema: not a standalone check (`z.minLength(1)`), nor a chain on another module's import. */
  get isProven(): boolean {
    return this.source !== null && (this.factory === null || isZodSchemaFactoryName(this.factory));
  }

  /** Index of the first method giving a schema of another type (`.array()`, `.pipe()`), or the call count. */
  get typeEnd(): number {
    const index = this.calls.findIndex(
      (call) => call !== this.factoryCall && ZOD_TYPE_CHANGING_METHODS.includes(call.name),
    );
    return index === -1 ? this.calls.length : index;
  }

  /**
   * The constraints in source order: each chained method, and each zod call passed to `.check(...)`.
   * The standard way to read a schema's checks in a rule shared between plugins.
   */
  get constraints(): ReadonlyArray<ZodSchemaConstraint> {
    this.#constraints ??= this.calls.flatMap((call, callIndex) =>
      call === this.factoryCall ? [] : this.#readConstraints(call, callIndex),
    );
    return this.#constraints;
  }

  #readConstraints(call: ZodCall, callIndex: number): Array<ZodSchemaConstraint> {
    if (!isZodCheckMethodName(call.name)) {
      return [{ origin: 'chained', name: call.name, node: call.node, call, callIndex }];
    }
    return call.node.arguments.flatMap((argument) => {
      const check = this.#getChain(argument);
      return check?.factory && !check.binding
        ? [{ origin: 'check-argument', name: check.factory, node: check.node, call, callIndex }]
        : [];
    });
  }
}
