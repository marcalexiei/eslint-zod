import { buildZodChainRemoveMethodFix } from '../build-zod-chain-remove-method-fix.js';
import { buildZodChainReplacementFix } from '../build-zod-chain-replacement-fix.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { ZOD_MUTATING_CHECK_NAMES } from '../zod-mutating-check-names.js';
import { isZodCheckMethodName } from '../zod-schema.js';
import { ZOD_TYPE_CHANGING_METHODS } from '../zod-type-changing-methods.js';

const REORDER_BARRIERS: ReadonlySet<string> = new Set([
  ...ZOD_MUTATING_CHECK_NAMES,
  ...ZOD_TYPE_CHANGING_METHODS,
]);

/** A deprecated chained method paired with the top-level factory replacing it. */
export interface TopLevelFactoryReplacement {
  /** The deprecated method as chained on the factory (e.g. `uuid`, `safe`). */
  sourceMethodName: string;

  /** The top-level factory replacing it; may be dotted (`iso.date`). */
  replacementMethodName: string;
}

/** Options for {@link buildPreferTopLevelFactoryCreate}. */
export interface PreferTopLevelFactoryOptions<TMessageIds extends string> {
  scope: ZodImportScope;

  /** Factories the deprecated method is chained on (e.g. `string`, `number`). */
  factoryName: string | ReadonlyArray<string>;

  /** Chained method → top-level factory that replaces it. */
  replacements: ReadonlyArray<TopLevelFactoryReplacement>;

  /** Message reported on the schema; gets `factory` / `sourceMethod` / `replacementMethod` data. */
  messageId: TMessageIds;

  /**
   * Factories that already imply the method (`z.int32()` for `.int()`).
   * There the fix removes the call instead, reported with this message and the same data.
   */
  redundant?: { factoryNames: ReadonlyArray<string>; messageId: TMessageIds };

  /** Method names to skip, for rules exposing an `ignore` option. */
  ignore?: ReadonlyArray<string>;
}

/**
 * Prefers a top-level factory over a deprecated method chained on a general one (`z.uuid()` over `z.string().uuid()`, `z.int()` over `z.number().safe()`).
 * The fix rewrites `z.<factory>().<method>(args)` into `z.<replacement>(args)`, or removes the method on a `redundant` factory,
 * keeping the methods in between; it bails on named imports, which would need a new import,
 * on a computed name, on a factory called with arguments,
 * when a mutating or type-changing method or a `.check()` sits in between,
 * and when another of the deprecated methods is chained too.
 */
export function buildPreferTopLevelFactoryCreate<
  TMessageIds extends string,
  TOptions extends ReadonlyArray<unknown> = [],
>(
  options: PreferTopLevelFactoryOptions<TMessageIds>,
): (context: Readonly<RuleContext<TMessageIds, TOptions>>) => RuleListener {
  const { scope, factoryName, replacements, messageId, redundant, ignore = [] } = options;

  const replacementBySource = new Map(
    replacements.map((it) => [it.sourceMethodName, it.replacementMethodName]),
  );
  const factories = [factoryName, redundant?.factoryNames ?? []].flat();

  return function create(context) {
    const { sourceCode } = context;

    return scope.read(context).visitSchemas({
      factory: factories,
      onSchema(schema): void {
        const { node, factory, factoryCall, methods } = schema;
        const method = methods.find(
          (it) => replacementBySource.has(it.name) && !ignore.includes(it.name),
        );
        const replacementMethod = method && replacementBySource.get(method.name);
        if (!method || !replacementMethod) {
          return;
        }

        const data = { factory, sourceMethod: method.name, replacementMethod };

        if (redundant?.factoryNames.includes(factory)) {
          context.report({
            node,
            messageId: redundant.messageId,
            data,
            fix: (fixer) => buildZodChainRemoveMethodFix({ fixer, method, sourceCode }),
          });
          return;
        }

        context.report({
          node,
          messageId,
          data,
          fix(fixer) {
            if (
              // The rewrite drops the factory's own arguments,
              // and moves the method ahead of anything that changes the value it sees.
              factoryCall.node.arguments.length > 0 ||
              methods
                .slice(0, methods.indexOf(method))
                .some((it) => REORDER_BARRIERS.has(it.name) || isZodCheckMethodName(it.name)) ||
              // The replacement may not carry the other deprecated methods: `z.guid().uuid()` throws.
              methods.some((it) => it !== method && replacementBySource.has(it.name))
            ) {
              return null;
            }
            return buildZodChainReplacementFix({
              sourceCode,
              fixer,
              schema,
              method,
              factoryName: replacementMethod,
            });
          },
        });
      },
    });
  };
}
