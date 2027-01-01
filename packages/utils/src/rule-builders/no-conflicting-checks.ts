import type { ZodExportName, ZodIsoMemberName } from '@eslint-zod/zod-api';
import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { areSameArguments } from '../are-same-arguments.js';
import type { OptionsWithDefaults } from '../create-rule-creator.js';
import { getZodSchemaBaseType } from '../get-zod-schema-base-type.js';
import type { ZodSchemaBaseType } from '../get-zod-schema-base-type.js';
import { getOpaqueCheckIndexes, mayRewriteZodValue } from '../has-opaque-zod-check.js';
import type { RuleContext, RuleListener } from '../rule-types.js';
import type { ZodCheckBound, ZodCheckDescriptor, ZodCheckDomain } from '../zod-check-vocabulary.js';
import { canonicalizeZodConstraintName, getZodCheckDescriptor } from '../zod-check-vocabulary.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import type { ZodSchemaConstraint } from '../zod-schema.js';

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
  // country, check digits and an 11-30 character BBAN: /^[A-Z]{2}(?!00|01|99)\d{2}[A-Z0-9]{11,30}$/
  ['iban', [15, 34]],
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
function areFormatsCompatible(format: string, other: string): boolean {
  return (
    format === other ||
    (FORMAT_SUPERSETS.get(format)?.includes(other) ?? false) ||
    (FORMAT_SUPERSETS.get(other)?.includes(format) ?? false)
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
  /** The local schema the check sits behind, `null` when written at the reported chain. */
  binding: TSESTree.Identifier | null;
}

interface Bound {
  value: number | bigint;
  exclusive?: true;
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
function numericEqual(left: number | bigint, right: number | bigint): boolean {
  return !(left < right) && !(left > right);
}

/** `lower`/`upper` bounds that cannot both hold leave the range empty. */
function boundsConflict(lower: Bound, upper: Bound): boolean {
  return (
    lower.value > upper.value ||
    (numericEqual(lower.value, upper.value) && (lower.exclusive ?? upper.exclusive ?? false))
  );
}

/** The tightest bound: the highest lower or the lowest upper one, an exclusive one winning a tie. */
function findStrongestBound(bounds: Array<Bound>, kind: 'lower' | 'upper'): Bound | undefined {
  let best: Bound | undefined;
  for (const bound of bounds) {
    const tighter =
      !best || (kind === 'lower' ? bound.value > best.value : bound.value < best.value);
    const tie =
      best !== undefined &&
      numericEqual(bound.value, best.value) &&
      bound.exclusive &&
      !best.exclusive;
    if (tighter || tie) {
      best = bound;
    }
  }
  return best;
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
      bounds[bound.kind].push({ value, exclusive: bound.exclusive, check });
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
    if (numericEqual(subject, value)) {
      return !bound.exclusive;
    }
    return bound.kind !== 'exact' && (bound.kind === 'lower' ? subject > value : subject < value);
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
    return value === undefined || divisor === undefined ? undefined : isMultipleOf(value, divisor);
  }
  // Formats and regex are not evaluated.
  return intMarker ? Number.isInteger(literal) : undefined;
}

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

/**
 * Builds the `create` function for the `no-conflicting-checks` rule.
 *
 * All detection is written against `ZodSchema#constraints`,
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
  options: Readonly<OptionsWithDefaults<[NoConflictingChecksOptions]>>,
) => RuleListener {
  return function create(context, [options]) {
    function describe(check: AnalyzedCheck): string {
      const args = check.node.arguments
        .map((argument) => context.sourceCode.getText(argument))
        .join(', ');
      const origin = check.binding ? ` on \`${check.binding.name}\`` : '';
      return `\`${check.rawName}(${args})\`${origin}`;
    }

    /** A check behind a binding is the binding's own chain's to report, and its other uses need it. */
    function report(
      check: AnalyzedCheck,
      messageId: NoConflictingChecksMessageIds,
      data: Record<string, string>,
    ): void {
      if (!check.binding) {
        context.report({ node: check.node, messageId, data });
      }
    }

    /** Reports a pair on its later check. */
    function reportPair(
      messageId: 'impossibleCase' | 'confusingCombination',
      check: AnalyzedCheck,
      other: AnalyzedCheck,
    ): void {
      const [first, second] = check.index <= other.index ? [check, other] : [other, check];
      report(second, messageId, { first: describe(first), second: describe(second) });
    }

    function reportImpossiblePair(check: AnalyzedCheck, other: AnalyzedCheck): void {
      if (options.checkImpossibleCases) {
        reportPair('impossibleCase', check, other);
      }
    }

    function reportRedundant(redundant: AnalyzedCheck, by: AnalyzedCheck): void {
      if (options.checkConfusingCases) {
        report(redundant, 'redundantCheck', { redundant: describe(redundant), by: describe(by) });
      }
    }

    function reportPointless(check: AnalyzedCheck, reason: string): void {
      if (options.checkConfusingCases) {
        report(check, 'pointlessCheck', { check: describe(check), reason });
      }
    }

    function reportInapplicable(check: AnalyzedCheck, baseType: string): void {
      if (options.checkInapplicableChecks) {
        report(check, 'inapplicableCheck', { check: describe(check), baseType });
      }
    }

    function reportEmptyRange(low: Bound | undefined, high: Bound | undefined): void {
      if (low && high && boundsConflict(low, high)) {
        reportImpossiblePair(low.check, high.check);
      }
    }

    /** Bounds reasoning: empty ranges (impossible) and implied bounds (redundant). */
    function analyzeBounds(checks: Array<AnalyzedCheck>, domain: ZodCheckDomain): void {
      const { lower: lowers, upper: uppers, exact: exacts } = collectBounds(checks, domain);
      // Length bounds implied by content and format checks.
      const impliedLowers: Array<Bound> = [];
      const impliedUppers: Array<Bound> = [];
      for (const check of domain === 'length' ? checks : []) {
        if (check.descriptor.content && typeof check.literalValue === 'string') {
          impliedLowers.push({ value: check.literalValue.length, check });
        }
        // `z.mac({ delimiter: '' })` changes the length, so params void the range.
        const hasShapingParams = check.canonical === 'mac' && check.node.arguments.length > 0;
        const range = hasShapingParams ? undefined : FORMAT_LENGTH_RANGES.get(check.canonical);
        if (range) {
          impliedLowers.push({ value: range[0], check });
          impliedUppers.push({ value: range[1], check });
        }
      }

      const lower = findStrongestBound(lowers, 'lower');
      const upper = findStrongestBound(uppers, 'upper');
      const impliedLower = findStrongestBound(impliedLowers, 'lower');
      const impliedUpper = findStrongestBound(impliedUppers, 'upper');

      // impossible: empty explicit range
      reportEmptyRange(lower, upper);

      // impossible: exact value outside the explicit or implied range
      for (const exact of exacts) {
        reportEmptyRange(lower, exact);
        reportEmptyRange(impliedLower, exact);
        reportEmptyRange(exact, upper);
        reportEmptyRange(exact, impliedUpper);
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
      reportEmptyRange(impliedLower, upper);
      reportEmptyRange(lower, impliedUpper);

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
      // Checks behind the binding are never reported, so a long chain stays cheap.
      for (const weaker of entries.filter((it) => !it.binding)) {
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
      for (const [index, check] of entries.entries()) {
        for (const other of entries.slice(index + 1)) {
          if (!other.binding && !holds(check, other) && !holds(other, check)) {
            reportImpossiblePair(check, other);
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
        stronger.binding === weaker.binding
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
      // A zero divisor never divides anything.
      const multiples = checks.flatMap((check) => {
        const value = check.descriptor.multipleOf ? asNumeric(check.literalValue) : undefined;
        return value ? [{ check, value }] : [];
      });
      const intMarker = checks.find((check) => check.descriptor.intMarker);

      for (const [index, { check, value: left }] of multiples.entries()) {
        for (const { check: other, value: right } of multiples.slice(index + 1)) {
          if (left === right) {
            reportRedundant(other, check);
          } else if (isMultipleOf(right, left)) {
            reportRedundant(check, other);
          } else if (isMultipleOf(left, right)) {
            reportRedundant(other, check);
          }
        }
        if (intMarker && (left === 1 || left === BigInt(1))) {
          reportRedundant(check, intMarker);
        }
      }
    }

    /** A literal either already satisfies a check (pointless) or never can (impossible). */
    function analyzeLiteral(
      factory: TSESTree.CallExpression,
      binding: TSESTree.Identifier | null,
      checks: Array<AnalyzedCheck>,
    ): void {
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
        binding,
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

    return scope.read(context).visitSchemas({
      localSchemas: true,
      onSchema(schema): void {
        const { factory, factoryCall, binding, ownStart } = schema;
        const baseType = factory === null ? null : getZodSchemaBaseType(factory);
        if (factory === null || !factoryCall || !baseType) {
          return;
        }

        // A mutating check (`.trim()`) starts a new segment:
        // what precedes it constrained another value, so the two sides are never compared.
        let segment: Array<AnalyzedCheck> = [];
        const segments = [segment];

        // A string-format factory (`z.uuid()`, `z.email()`, …) behaves like a format check applied to a string schema.
        const baseDescriptor = getZodCheckDescriptor(factory);
        if (baseDescriptor?.format) {
          segment.push({
            canonical: factory,
            descriptor: baseDescriptor,
            node: factoryCall.node,
            rawName: factory,
            index: 0,
            origin: 'chained',
            binding,
          });
        }

        // What follows constrains another schema.
        const { typeEnd } = schema;
        const constraints = schema.constraints.filter((it) => it.callIndex < typeEnd);
        // A `.check(...)` with an argument that is not a zod call (a callback, `trimIt`) may mutate too.
        const opaqueIndexes = getOpaqueCheckIndexes(schema);
        for (const [index, constraint] of constraints.entries()) {
          const { callIndex } = constraint;
          // the call a constraint sits in, or one passed since the previous constraint
          const after = index === 0 ? 0 : constraints[index - 1].callIndex;
          const crossesOpaqueCheck = opaqueIndexes.some(
            (opaque) => opaque === callIndex || (opaque > after && opaque < callIndex),
          );

          if (crossesOpaqueCheck || mayRewriteZodValue(constraint.name)) {
            segment = [];
            segments.push(segment);
          }

          const canonical = canonicalizeZodConstraintName(constraint, baseType);
          const descriptor = getZodCheckDescriptor(canonical);
          if (canonical === null || descriptor === null) {
            continue;
          }
          segment.push({
            canonical,
            descriptor,
            node: constraint.node,
            rawName: constraint.name,
            literalValue: readLiteralArgument(constraint.node),
            index: index + 1,
            origin: constraint.origin,
            binding: callIndex < ownStart ? binding : null,
          });
        }

        if (baseType === 'literal') {
          // Past a mutating check the value is no longer the literal.
          analyzeLiteral(factoryCall.node, binding, segments[0]);
          return;
        }

        if (baseType === 'any' || baseType === 'unknown' || baseType === 'never') {
          const reason =
            baseType === 'never'
              ? '`never` already matches nothing'
              : `it constrains \`${baseType}\` — use a typed schema instead`;
          for (const check of segments.flat()) {
            reportPointless(check, reason);
          }
          return;
        }

        const isApplicable = ({ descriptor }: AnalyzedCheck): boolean =>
          descriptor.appliesTo.includes(baseType);
        for (const check of segments.flat()) {
          // Chained spellings are type-safe;
          // only `.check(...)` can carry an inapplicable check (which silently no-ops or rejects everything).
          if (check.origin === 'check-argument' && !isApplicable(check)) {
            reportInapplicable(check, baseType);
          }
        }

        for (const checks of segments) {
          const segmentChecks = checks.filter((check) => isApplicable(check));

          analyzeBounds(segmentChecks, 'length');
          analyzeBounds(segmentChecks, 'size');
          analyzeBounds(segmentChecks, 'value');
          analyzeFormats(segmentChecks);
          analyzeContent(segmentChecks);
          analyzeRegex(segmentChecks);
          analyzeCasing(segmentChecks);
          analyzeMultiples(segmentChecks);
        }
      },
    });
  };
}
