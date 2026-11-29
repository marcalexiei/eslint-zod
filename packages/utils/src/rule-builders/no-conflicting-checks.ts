import type { ZodExportName, ZodIsoMemberName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { areSameArguments } from '../are-same-arguments.js';
import type { ZodSchemaConstraint } from '../collect-zod-schema-constraints.js';
import { getZodSchemaBaseType } from '../get-zod-schema-base-type.js';
import type { ZodSchemaBaseType } from '../get-zod-schema-base-type.js';
import { getOpaqueCheckChainIndexes, mayRewriteZodValue } from '../has-opaque-zod-check.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodCheckBound, ZodCheckDescriptor, ZodCheckDomain } from '../zod-check-vocabulary.js';
import { canonicalizeZodConstraintName, getZodCheckDescriptor } from '../zod-check-vocabulary.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { ZOD_MUTATING_CHECK_NAMES } from '../zod-mutating-check-names.js';
import { ZOD_NON_SCHEMA_PRODUCING_METHODS } from '../zod-non-schema-producing-methods.js';
import { ZOD_TYPE_CHANGING_METHODS } from '../zod-type-changing-methods.js';

/** Options contract implemented by each plugin's rule. */
export interface NoConflictingChecksOptions {
  /** Provably unsatisfiable combinations — the checks can never all pass. */
  checkImpossibleCases?: boolean;
  /** Technically valid but almost certainly a mistake: redundant / no-op combinations. */
  checkConfusingCases?: boolean;
  /** Checks that don't apply to the schema's base type (only reachable via `.check()`). */
  checkInapplicableChecks?: boolean;
}

/** Message ids reported by the rule; implemented by each plugin's `messages`. */
export type NoConflictingChecksMessageIds =
  | 'impossibleCase'
  | 'redundantCheck'
  | 'confusingCombination'
  | 'pointlessCheck'
  | 'inapplicableCheck';

/** Length range `[min, max]` of well-known fixed-shape formats. */
const FORMAT_LENGTH_RANGES: ReadonlyMap<string, [number, number]> = new Map<
  ZodExportName | ZodIsoMemberName,
  [number, number]
>([
  ['uuid', [36, 36]],
  ['uuidv4', [36, 36]],
  ['uuidv6', [36, 36]],
  ['uuidv7', [36, 36]],
  ['guid', [36, 36]],
  ['ulid', [26, 26]],
  ['nanoid', [21, 21]],
  ['ksuid', [27, 27]],
  ['xid', [20, 20]],
  ['mac', [17, 17]],
  ['ipv4', [7, 15]],
  ['ipv6', [2, 45]],
  ['e164', [8, 16]],
  // 12-19 digits, single spaces or dashes tolerated between them: /^\d(?:[ -]?\d){11,18}$/ —
  // 12 bare, 19 digits + 18 separators
  ['creditCard', [12, 37]],
  ['jwt', [8, Number.POSITIVE_INFINITY]],
  ['iso.date', [10, 10]],
]);

/**
 * String formats that are narrowings of another format:
 * every value matching the key also matches each listed name.
 * Combining two of them is a valid refinement (`z.string().uuid().uuidv4()`), not a contradiction,
 * so {@link areFormatsCompatible} exempts these pairs.
 *
 * Only the GUID/UUID family overlaps — `guid` accepts any `8-4-4-4-12` hex shape,
 * `uuid` additionally requires a valid variant/version nibble,
 * and `uuidv4`/`uuidv6`/`uuidv7` pin that version.
 * Every other format pair is mutually exclusive.
 */
const FORMAT_SUPERSETS: ReadonlyMap<string, ReadonlyArray<string>> = new Map<
  ZodExportName,
  ReadonlyArray<ZodExportName>
>([
  ['uuid', ['guid']],
  ['uuidv4', ['uuid', 'guid']],
  ['uuidv6', ['uuid', 'guid']],
  ['uuidv7', ['uuid', 'guid']],
]);

/** True when two format checks can both hold for the same value. */
function areFormatsCompatible(a: string, b: string): boolean {
  return (
    a === b ||
    (FORMAT_SUPERSETS.get(a)?.includes(b) ?? false) ||
    (FORMAT_SUPERSETS.get(b)?.includes(a) ?? false)
  );
}

type LiteralValue = string | number | bigint | boolean;

interface AnalyzedCheck {
  canonical: string;
  descriptor: ZodCheckDescriptor;
  /** Node carrying the check's arguments; used for reporting. */
  node: TSESTree.CallExpression;
  /** Name as written in the source, for messages. */
  rawName: string;
  /** First argument when it is a plain literal. */
  literalValue?: LiteralValue;
  /** Position in the chain, to report the later element of a pair. */
  index: number;
  origin: ZodSchemaConstraint['origin'];
  /** Written at the reported chain rather than behind its binding. */
  local: boolean;
}

interface Bound {
  value: number | bigint;
  inclusive: boolean;
  check: AnalyzedCheck;
}

function asNumeric(value: unknown): number | bigint | undefined {
  return typeof value === 'number' || typeof value === 'bigint' ? value : undefined;
}

/**
 * Equality across `number` and `bigint`, e.g. `5` and `5n`.
 * Strict `===` is always `false` between the two types, but `<`/`>` compare them mathematically,
 * so `!(a < b) && !(a > b)` means "equal in value".
 * Needed because the plugin lints plain JS,
 * where a schema's bounds can mix literal types (`z.bigint().gt(5n).lte(5)`).
 */
function numericEqual(a: number | bigint, b: number | bigint): boolean {
  return !(a < b) && !(a > b);
}

/** `lower`/`upper` bounds that cannot both hold leave the range empty. */
function boundsConflict(lower: Bound, upper: Bound): boolean {
  if (lower.value > upper.value) {
    return true;
  }
  return numericEqual(lower.value, upper.value) && !(lower.inclusive && upper.inclusive);
}

/** The tightest bound: the highest lower or the lowest upper one, an exclusive one winning a tie. */
function findStrongestBound(bounds: Array<Bound>, kind: 'lower' | 'upper'): Bound | undefined {
  return bounds.reduce<Bound | undefined>((best, bound) => {
    if (!best) {
      return bound;
    }
    const tighter = kind === 'lower' ? bound.value > best.value : bound.value < best.value;
    const tie = numericEqual(bound.value, best.value) && !bound.inclusive && best.inclusive;
    return tighter || tie ? bound : best;
  }, undefined);
}

/** The bounds `checks` impose in `domain`, by kind; a check whose value is unknown has none. */
function collectBounds(
  checks: ReadonlyArray<AnalyzedCheck>,
  domain: ZodCheckDomain,
): Record<ZodCheckBound['kind'], Array<Bound>> {
  const bounds: Record<ZodCheckBound['kind'], Array<Bound>> = { lower: [], upper: [], exact: [] };
  for (const check of checks) {
    const { bound } = check.descriptor;
    const value =
      bound?.domain === domain ? (bound.fixedValue ?? asNumeric(check.literalValue)) : undefined;
    if (bound && value !== undefined) {
      bounds[bound.kind].push({ value, inclusive: bound.inclusive ?? true, check });
    }
  }
  return bounds;
}

/** Whether `value` is a multiple of `divisor`; `undefined` across number and bigint, or for a zero divisor. */
function isMultipleOf(value: number | bigint, divisor: number | bigint): boolean | undefined {
  if (typeof value === 'number' && typeof divisor === 'number' && divisor !== 0) {
    return value % divisor === 0;
  }
  if (typeof value === 'bigint' && typeof divisor === 'bigint' && divisor !== BigInt(0)) {
    return value % divisor === BigInt(0);
  }
  return undefined;
}

function readLiteralArgument(node: TSESTree.CallExpression): LiteralValue | undefined {
  const argument = node.arguments.at(0);
  // `-5` parses as a unary expression around the literal `5`.
  if (
    argument?.type === AST_NODE_TYPES.UnaryExpression &&
    argument.operator === '-' &&
    argument.argument.type === AST_NODE_TYPES.Literal
  ) {
    const magnitude = asNumeric(argument.argument.value);
    return magnitude === undefined ? undefined : -magnitude;
  }
  const value = argument?.type === AST_NODE_TYPES.Literal ? argument.value : undefined;
  return typeof value === 'string' || typeof value === 'boolean' ? value : asNumeric(value);
}

/**
 * Builds the `create` function for the `no-conflicting-checks` rule.
 *
 * All detection is written against `collectZodSchemaConstraints`,
 * so chained methods (`zod`) and `.check(...)` arguments (`zod/mini`) —
 * including multi-argument and repeated `.check()` calls —
 * are analyzed by the same engine in both plugins.
 * Only literal arguments are analyzed;
 * constraints with non-literal arguments are excluded from value reasoning.
 * A chain continuing from a local schema is analyzed whole,
 * but only a finding on a check written at that chain is reported.
 */
export function buildNoConflictingChecksCreate(
  scope: ZodImportScope,
): (
  context: Readonly<RuleContext<NoConflictingChecksMessageIds, [NoConflictingChecksOptions]>>,
) => RuleListener {
  return function create(context) {
    const options = {
      checkImpossibleCases: true,
      checkConfusingCases: true,
      checkInapplicableChecks: true,
      ...context.options.at(0),
    };

    const {
      createSchemaVisitor,
      collectZodSchemaChain,
      collectZodChainConstraints,
      isZodFactoryChainItem,
    } = scope.createTracker({ kind: 'value', sourceCode: context.sourceCode });
    // The local schema the visited chain continues from.
    let binding: TSESTree.Identifier | null = null;

    function describe(check: AnalyzedCheck): string {
      const args = check.node.arguments
        .map((argument) => context.sourceCode.getText(argument))
        .join(', ');
      return `${check.rawName}(${args})`;
    }

    /** Where a check behind the binding lives, for the message. */
    function describeOrigin(check: AnalyzedCheck): string {
      return check.local || !binding ? '' : ` on \`${binding.name}\``;
    }

    /** Reports a pair on its later check. */
    function reportPair(
      messageId: 'impossibleCase' | 'confusingCombination',
      a: AnalyzedCheck,
      b: AnalyzedCheck,
    ): void {
      const [first, second] = a.index <= b.index ? [a, b] : [b, a];
      // Both behind the binding: the binding's own chain reports it.
      if (!second.local) {
        return;
      }
      context.report({
        node: second.node,
        messageId,
        data: {
          first: describe(first),
          firstBinding: describeOrigin(first),
          second: describe(second),
        },
      });
    }

    function reportImpossiblePair(a: AnalyzedCheck, b: AnalyzedCheck): void {
      if (options.checkImpossibleCases) {
        reportPair('impossibleCase', a, b);
      }
    }

    /**
     * zod builds one pattern from a string's `min` and `max` whatever sits between them,
     * and throws on an empty one, so that pair is compared across segments too.
     */
    function analyzeStringLengthRange(
      checks: Array<AnalyzedCheck>,
      segmentOf: Map<AnalyzedCheck, number>,
    ): void {
      const bounds = collectBounds(checks, 'length');
      const lower = findStrongestBound(bounds.lower, 'lower');
      const upper = findStrongestBound(bounds.upper, 'upper');
      // A pair inside one segment is already reported by `analyzeBounds`.
      if (
        lower &&
        upper &&
        segmentOf.get(lower.check) !== segmentOf.get(upper.check) &&
        boundsConflict(lower, upper)
      ) {
        reportImpossiblePair(lower.check, upper.check);
      }
    }

    function reportRedundant(redundant: AnalyzedCheck, by: AnalyzedCheck): void {
      // A check behind the binding still matters wherever else the binding is used.
      if (!options.checkConfusingCases || !redundant.local) {
        return;
      }
      context.report({
        node: redundant.node,
        messageId: 'redundantCheck',
        data: { redundant: describe(redundant), by: describe(by), byBinding: describeOrigin(by) },
      });
    }

    function reportPointless(check: AnalyzedCheck, reason: string): void {
      if (!options.checkConfusingCases || !check.local) {
        return;
      }
      context.report({
        node: check.node,
        messageId: 'pointlessCheck',
        data: { check: describe(check), reason },
      });
    }

    function reportInapplicable(check: AnalyzedCheck, baseType: string): void {
      if (!options.checkInapplicableChecks || !check.local) {
        return;
      }
      context.report({
        node: check.node,
        messageId: 'inapplicableCheck',
        data: { check: describe(check), baseType },
      });
    }

    /** Bounds reasoning: empty ranges (impossible) and implied bounds (redundant). */
    function analyzeBounds(checks: Array<AnalyzedCheck>, domain: ZodCheckDomain): void {
      const { lower: lowers, upper: uppers, exact: exacts } = collectBounds(checks, domain);
      // Lower/upper length bounds implied by content and format checks.
      let impliedLower: Bound | undefined;
      let impliedUpper: Bound | undefined;

      for (const check of domain === 'length' ? checks : []) {
        const { content, format } = check.descriptor;
        if (content && typeof check.literalValue === 'string') {
          const needed = check.literalValue.length;
          if (!impliedLower || needed > impliedLower.value) {
            impliedLower = { value: needed, inclusive: true, check };
          }
        }
        if (format) {
          // `z.mac({ delimiter: '' })` changes the length, so params void the range.
          const hasShapingParams = check.canonical === 'mac' && check.node.arguments.length > 0;
          const range = hasShapingParams ? undefined : FORMAT_LENGTH_RANGES.get(check.canonical);
          if (range) {
            const [formatMin, formatMax] = range;
            if (!impliedLower || formatMin > impliedLower.value) {
              impliedLower = { value: formatMin, inclusive: true, check };
            }
            if (Number.isFinite(formatMax) && (!impliedUpper || formatMax < impliedUpper.value)) {
              impliedUpper = { value: formatMax, inclusive: true, check };
            }
          }
        }
      }

      const lower = findStrongestBound(lowers, 'lower');
      const upper = findStrongestBound(uppers, 'upper');

      // impossible: empty explicit range
      if (lower && upper && boundsConflict(lower, upper)) {
        reportImpossiblePair(lower.check, upper.check);
      }

      // impossible: exact value outside the explicit or implied range
      for (const exact of exacts) {
        for (const low of [lower, impliedLower]) {
          if (low && boundsConflict(low, exact)) {
            reportImpossiblePair(low.check, exact.check);
          }
        }
        for (const high of [upper, impliedUpper]) {
          if (high && boundsConflict(exact, high)) {
            reportImpossiblePair(exact.check, high.check);
          }
        }
      }

      // impossible: two different exact values; redundant: repeated equal ones
      const [firstExact] = exacts;
      for (const exact of exacts.slice(1)) {
        if (numericEqual(exact.value, firstExact.value)) {
          reportRedundant(exact.check, firstExact.check);
        } else {
          reportImpossiblePair(firstExact.check, exact.check);
        }
      }

      // impossible: implied bounds against explicit ones
      if (impliedLower && upper && boundsConflict(impliedLower, upper)) {
        reportImpossiblePair(impliedLower.check, upper.check);
      }
      if (impliedUpper && lower && boundsConflict(lower, impliedUpper)) {
        reportImpossiblePair(lower.check, impliedUpper.check);
      }

      // redundant: every explicit bound the strongest one already implies
      for (const bound of lowers) {
        if (lower && bound !== lower) {
          reportRedundant(bound.check, lower.check);
        }
      }
      for (const bound of uppers) {
        if (upper && bound !== upper) {
          reportRedundant(bound.check, upper.check);
        }
      }
    }

    /** Any two mutually exclusive string formats can never both match. */
    function analyzeFormats(checks: Array<AnalyzedCheck>): void {
      const formats = checks.filter((check) => check.descriptor.format);
      const [first] = formats;
      for (const format of formats.slice(1)) {
        if (!areFormatsCompatible(first.canonical, format.canonical)) {
          reportImpossiblePair(first, format);
        }
      }
    }

    /** Reports each check another one already guarantees; of two identical ones, only the later. */
    function reportImplied(
      entries: ReadonlyArray<AnalyzedCheck>,
      implies: (stronger: AnalyzedCheck, weaker: AnalyzedCheck) => boolean,
    ): void {
      for (const weaker of entries.filter((it) => it.local)) {
        let strongest: AnalyzedCheck | undefined;
        for (const candidate of entries) {
          if (candidate === weaker || !implies(candidate, weaker)) {
            continue;
          }
          if (implies(weaker, candidate) && candidate.index > weaker.index) {
            continue;
          }
          if (!strongest || implies(candidate, strongest)) {
            strongest = candidate;
          }
        }
        if (strongest) {
          reportRedundant(weaker, strongest);
        }
      }
    }

    /** Anchored content checks are compatible only when one extends the other. */
    function reportAnchorConflicts(
      entries: ReadonlyArray<AnalyzedCheck>,
      holds: (stronger: AnalyzedCheck, weaker: AnalyzedCheck) => boolean,
    ): void {
      for (const [index, a] of entries.entries()) {
        for (const b of entries.slice(index + 1)) {
          // Both behind the binding: the binding's own chain reports it.
          if (b.local && !holds(a, b) && !holds(b, a)) {
            reportImpossiblePair(a, b);
          }
        }
      }
    }

    /** Prefixes/suffixes that cannot coexist, and content checks another one already covers. */
    function analyzeContent(checks: Array<AnalyzedCheck>): void {
      for (const kind of ['startsWith', 'endsWith', 'includes'] as const) {
        const entries = checks.filter(
          (check) => check.descriptor.content === kind && typeof check.literalValue === 'string',
        );
        const holds = (stronger: AnalyzedCheck, weaker: AnalyzedCheck): boolean =>
          (stronger.literalValue as string)[kind](weaker.literalValue as string);

        // `includes` anchors nothing, so two unrelated substrings can both match
        if (kind !== 'includes') {
          reportAnchorConflicts(entries, holds);
        }
        reportImplied(entries, holds);
      }
    }

    /**
     * Repeated `regex(...)`, compared by source text: two spellings of one pattern stay distinct.
     * Across the binding the text may be read in another scope or at another time.
     */
    function analyzeRegex(checks: Array<AnalyzedCheck>): void {
      const entries = checks.filter(
        (check) =>
          check.canonical === 'regex' &&
          check.node.arguments.length > 0 &&
          check.node.arguments[0].type !== AST_NODE_TYPES.SpreadElement,
      );
      const pattern = (check: AnalyzedCheck): string =>
        context.sourceCode.getText(check.node.arguments[0]);
      reportImplied(entries, (stronger, weaker) =>
        stronger.local === weaker.local
          ? pattern(stronger) === pattern(weaker)
          : areSameArguments(
              stronger.node.arguments.slice(0, 1),
              weaker.node.arguments.slice(0, 1),
              context.sourceCode,
            ),
      );
    }

    /** `lowercase` + `uppercase` only matches strings without case distinctions. */
    function analyzeCasing(checks: Array<AnalyzedCheck>): void {
      const lower = checks.find((check) => check.descriptor.casing === 'lowercase');
      const upper = checks.find((check) => check.descriptor.casing === 'uppercase');
      if (options.checkConfusingCases && lower && upper) {
        reportPair('confusingCombination', lower, upper);
      }
    }

    /** `multipleOf` values where one implies the other, and `int` + `multipleOf(1)`. */
    function analyzeMultiples(checks: Array<AnalyzedCheck>): void {
      const multiples = checks.filter(
        (check) => check.descriptor.multipleOf && asNumeric(check.literalValue) !== undefined,
      );
      const intMarker = checks.find((check) => check.descriptor.intMarker);

      for (const [index, a] of multiples.entries()) {
        // `multiples` is filtered on `asNumeric(...) !== undefined`,
        // so both sides are numeric here; only their types may differ.
        const left = asNumeric(a.literalValue)!;
        for (const b of multiples.slice(index + 1)) {
          const right = asNumeric(b.literalValue)!;
          // A zero divisor never divides anything.
          if (!left || !right) {
            continue;
          }
          if (left === right) {
            reportRedundant(b, a);
          } else if (isMultipleOf(right, left)) {
            reportRedundant(a, b);
          } else if (isMultipleOf(left, right)) {
            reportRedundant(b, a);
          }
        }
        if (intMarker && (left === 1 || left === BigInt(1))) {
          reportRedundant(a, intMarker);
        }
      }
    }

    /** Evaluates a check against a literal value: `true`, `false`, or not decidable. */
    function evaluateOnLiteral(check: AnalyzedCheck, literal: LiteralValue): boolean | undefined {
      const { bound, content, casing, multipleOf, intMarker } = check.descriptor;

      if (bound) {
        const lengthOf = typeof literal === 'string' ? literal.length : undefined;
        const subject = bound.domain === 'length' ? lengthOf : asNumeric(literal);
        const value = bound.fixedValue ?? asNumeric(check.literalValue);
        if (subject === undefined || value === undefined) {
          return undefined;
        }
        if (bound.kind === 'exact') {
          return numericEqual(subject, value);
        }
        if (bound.kind === 'lower') {
          return subject > value || (numericEqual(subject, value) && (bound.inclusive ?? true));
        }
        return subject < value || (numericEqual(subject, value) && (bound.inclusive ?? true));
      }

      if (content && typeof literal === 'string' && typeof check.literalValue === 'string') {
        return literal[content](check.literalValue);
      }
      if (casing && typeof literal === 'string') {
        return casing === 'lowercase'
          ? literal === literal.toLowerCase()
          : literal === literal.toUpperCase();
      }
      if (multipleOf) {
        const value = asNumeric(literal);
        const divisor = asNumeric(check.literalValue);
        return value === undefined || divisor === undefined
          ? undefined
          : isMultipleOf(value, divisor);
      }
      if (intMarker) {
        return typeof literal === 'number' ? Number.isInteger(literal) : undefined;
      }
      return undefined; // formats, regex — not evaluated
    }

    /** A literal either already satisfies a check (pointless) or never can (impossible). */
    function analyzeLiteral(factory: TSESTree.CallExpression, checks: Array<AnalyzedCheck>): void {
      const literal = readLiteralArgument(factory);
      if (literal === undefined) {
        return;
      }
      // `LiteralValue` is exactly the primitives whose `typeof` names a base type.
      const literalBase = typeof literal as Extract<
        ZodSchemaBaseType,
        'string' | 'number' | 'bigint' | 'boolean'
      >;
      const literalDisplay: AnalyzedCheck = {
        canonical: 'literal',
        descriptor: { appliesTo: [] },
        node: factory,
        rawName: 'literal',
        index: -1,
        origin: 'chained',
        local: !binding,
      };

      for (const check of checks) {
        if (!check.descriptor.appliesTo.includes(literalBase)) {
          reportInapplicable(check, literalBase);
          continue;
        }
        const verdict = evaluateOnLiteral(check, literal);
        if (verdict === true) {
          reportPointless(check, 'the literal already satisfies it');
        } else if (verdict === false) {
          reportImpossiblePair(literalDisplay, check);
        }
      }
    }

    return createSchemaVisitor({
      localSchemas: true,
      onSchema(node, zodSchemaMeta): void {
        const { methods: chain, localStart, binding: continuedFrom } = collectZodSchemaChain(node);
        binding = continuedFrom;
        // `detectZodSchemaRootNode` resolves computed-member factories (`z['uuid']()`) that `collectZodChainMethods` cannot navigate,
        // leaving `chain` empty.
        // Bail rather than deref `chain[0]`.
        // After a property access (`z.array(x).element.min(1)`) the checks are another schema's.
        if (chain.length === 0 || !isZodFactoryChainItem(chain[0])) {
          return;
        }
        const baseType = getZodSchemaBaseType(zodSchemaMeta.schemaType);
        if (!baseType) {
          return;
        }

        const checks: Array<AnalyzedCheck> = [];
        // A mutating check (`.trim()`) starts a new segment:
        // what precedes it constrained another value, so the two sides are never compared.
        const segmentStarts = [0];

        // A string-format factory (`z.uuid()`, `z.email()`, …) behaves like a format check applied to a string schema.
        // `z.iso.date()` detects as `iso`; the format is the member called on it.
        const baseName =
          zodSchemaMeta.schemaType === 'iso' ? `iso.${chain[0].name}` : zodSchemaMeta.schemaType;
        const baseDescriptor = getZodCheckDescriptor(baseName);
        if (baseDescriptor?.format) {
          checks.push({
            canonical: baseName,
            descriptor: baseDescriptor,
            node: chain[0].node,
            rawName: baseName,
            index: 0,
            origin: 'chained',
            local: !binding,
          });
        }

        // What follows constrains another schema, or is not called on a schema at all.
        const schemaEnd = chain.findIndex(
          (item, index) =>
            index > 0 &&
            (ZOD_TYPE_CHANGING_METHODS.includes(item.name) ||
              ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(item.name)),
        );
        const constraints = collectZodChainConstraints(chain).filter(
          (it) => schemaEnd === -1 || it.chainIndex < schemaEnd,
        );
        // A `.check(...)` with an argument that is not a zod call (a callback, `trimIt`) may mutate too.
        const opaqueChainIndexes = getOpaqueCheckChainIndexes(chain, constraints);
        for (const [index, constraint] of constraints.entries()) {
          const { chainIndex } = constraint;
          // the call a constraint sits in, or one passed since the previous constraint
          const after = index === 0 ? 0 : constraints[index - 1].chainIndex;
          const crossesOpaqueCheck = opaqueChainIndexes.some(
            (opaque) => opaque === chainIndex || (opaque > after && opaque < chainIndex),
          );

          if (crossesOpaqueCheck || mayRewriteZodValue(constraint.name)) {
            segmentStarts.push(checks.length);
          }
          if (ZOD_MUTATING_CHECK_NAMES.includes(constraint.name)) {
            continue;
          }

          const canonical = canonicalizeZodConstraintName(constraint, baseType);
          if (canonical === null) {
            continue;
          }

          const descriptor = getZodCheckDescriptor(canonical);
          if (descriptor === null) {
            continue;
          }
          checks.push({
            canonical,
            descriptor,
            node: constraint.node,
            // an `iso.*` check argument detects as `iso` too
            rawName: constraint.name === 'iso' ? canonical : constraint.name,
            literalValue: readLiteralArgument(constraint.node),
            index: index + 1,
            origin: constraint.origin,
            local: chainIndex >= localStart,
          });
        }

        if (checks.length === 0) {
          return;
        }

        if (baseType === 'literal') {
          // Past a mutating check the value is no longer the literal.
          analyzeLiteral(chain[0].node, checks.slice(0, segmentStarts.at(1)));
          return;
        }

        if (baseType === 'any' || baseType === 'unknown' || baseType === 'never') {
          const reason =
            baseType === 'never'
              ? '`never` already matches nothing'
              : `it constrains \`${baseType}\` — use a typed schema instead`;
          for (const check of checks) {
            reportPointless(check, reason);
          }
          return;
        }

        const applicable: Array<AnalyzedCheck> = [];
        for (const check of checks) {
          if (check.descriptor.appliesTo.includes(baseType)) {
            applicable.push(check);
            continue;
          }
          // Chained spellings are type-safe;
          // only `.check(...)` can carry an inapplicable check (which silently no-ops or rejects everything).
          if (check.origin === 'check-argument') {
            reportInapplicable(check, baseType);
          }
        }

        const segmentOf = new Map<AnalyzedCheck, number>();
        for (const [position, start] of segmentStarts.entries()) {
          const segment = new Set(checks.slice(start, segmentStarts[position + 1]));
          const segmentChecks = applicable.filter((check) => segment.has(check));
          for (const check of segmentChecks) {
            segmentOf.set(check, position);
          }

          analyzeBounds(segmentChecks, 'length');
          analyzeBounds(segmentChecks, 'size');
          analyzeBounds(segmentChecks, 'value');
          analyzeFormats(segmentChecks);
          analyzeContent(segmentChecks);
          analyzeRegex(segmentChecks);
          analyzeCasing(segmentChecks);
          analyzeMultiples(segmentChecks);
        }

        if (baseType === 'string') {
          analyzeStringLengthRange(applicable, segmentOf);
        }
      },
    });
  };
}
