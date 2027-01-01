import type { ZodExportName, ZodIsoMemberName, ZodMethodName } from '@eslint-zod/zod-api';

import type { ZodSchemaBaseType } from './get-zod-schema-base-type.js';
import type { ZodSchemaConstraint } from './zod-schema.js';
import { ZOD_STRING_FORMAT_METHODS } from './zod-string-format-methods.js';
import { ZOD_STRING_FORMAT_NAMES } from './zod-string-format-names.js';

const STRING = ['string'] as const;
const STRING_OR_ARRAY = ['string', 'array'] as const;
const NUMERIC = ['number', 'bigint'] as const;
const COMPARABLE = ['number', 'bigint', 'date'] as const;
const SIZED = ['set', 'map'] as const;

/** A canonical check name: a standalone check, a chained-only spelling (`nonempty`) or an `iso.*` member. */
type CanonicalCheckName = ZodExportName | ZodIsoMemberName | ('nonempty' & ZodMethodName);

/** The checks with a meaning of their own; the string formats are added below. */
const CHECK_DESCRIPTOR_ENTRIES: ReadonlyArray<readonly [CanonicalCheckName, ZodCheckDescriptor]> = [
  // length
  ['minLength', { appliesTo: STRING_OR_ARRAY, bound: { kind: 'lower', domain: 'length' } }],
  ['maxLength', { appliesTo: STRING_OR_ARRAY, bound: { kind: 'upper', domain: 'length' } }],
  ['length', { appliesTo: STRING_OR_ARRAY, bound: { kind: 'exact', domain: 'length' } }],
  [
    'nonempty',
    { appliesTo: STRING_OR_ARRAY, bound: { kind: 'lower', domain: 'length', fixedValue: 1 } },
  ],
  // size
  ['minSize', { appliesTo: SIZED, bound: { kind: 'lower', domain: 'size' } }],
  ['maxSize', { appliesTo: SIZED, bound: { kind: 'upper', domain: 'size' } }],
  ['size', { appliesTo: SIZED, bound: { kind: 'exact', domain: 'size' } }],
  // value bounds
  ['gt', { appliesTo: COMPARABLE, bound: { kind: 'lower', domain: 'value', exclusive: true } }],
  ['gte', { appliesTo: COMPARABLE, bound: { kind: 'lower', domain: 'value' } }],
  ['lt', { appliesTo: COMPARABLE, bound: { kind: 'upper', domain: 'value', exclusive: true } }],
  ['lte', { appliesTo: COMPARABLE, bound: { kind: 'upper', domain: 'value' } }],
  [
    'positive',
    {
      appliesTo: NUMERIC,
      bound: { kind: 'lower', domain: 'value', exclusive: true, fixedValue: 0 },
    },
  ],
  [
    'negative',
    {
      appliesTo: NUMERIC,
      bound: { kind: 'upper', domain: 'value', exclusive: true, fixedValue: 0 },
    },
  ],
  ['nonnegative', { appliesTo: NUMERIC, bound: { kind: 'lower', domain: 'value', fixedValue: 0 } }],
  ['nonpositive', { appliesTo: NUMERIC, bound: { kind: 'upper', domain: 'value', fixedValue: 0 } }],
  // numeric shape
  ['multipleOf', { appliesTo: NUMERIC, multipleOf: true }],
  ['int', { appliesTo: ['number'], intMarker: true }],
  // string content / casing / pattern
  ['includes', { appliesTo: STRING, content: 'includes' }],
  ['startsWith', { appliesTo: STRING, content: 'startsWith' }],
  ['endsWith', { appliesTo: STRING, content: 'endsWith' }],
  ['lowercase', { appliesTo: STRING, casing: 'lowercase' }],
  ['uppercase', { appliesTo: STRING, casing: 'uppercase' }],
  ['regex', { appliesTo: STRING }],
];

/**
 * Every known check by canonical name — the standalone `$ZodCheck` vocabulary
 * (`minLength`, `gte`, …) plus the string formats, which behave like checks
 * whether they are written as a factory (`z.uuid()`) or chained on a string.
 */
const CHECK_DESCRIPTORS = new Map<string | null, ZodCheckDescriptor>([
  ...CHECK_DESCRIPTOR_ENTRIES,
  ...ZOD_STRING_FORMAT_NAMES.map((name): [string, ZodCheckDescriptor] => [
    name,
    { appliesTo: STRING, format: true },
  ]),
]);

/** Checks with no chained method of that name: `.min()` and `.max()` are resolved per base type below. */
const STANDALONE_ONLY_CHECKS: ReadonlySet<string> = new Set<CanonicalCheckName>([
  'minLength',
  'maxLength',
  'minSize',
  'maxSize',
]);

/**
 * Chained (`zod`) spellings whose canonical name does not depend on the base type:
 * every other check is spelled the same either way, and `step` is the deprecated `multipleOf`.
 */
const CHAINED_COMMON: ReadonlyArray<readonly [string, CanonicalCheckName]> = [
  ...CHECK_DESCRIPTOR_ENTRIES.filter(([name]) => !STANDALONE_ONLY_CHECKS.has(name)).map(
    ([name]) => [name, name] as const,
  ),
  ['step' satisfies ZodMethodName, 'multipleOf'],
];

/**
 * Chained string formats (`z.string().email()`, …) reduce to the top-level
 * factory that replaced them, so a chained format and a top-level one compare
 * as the same check.
 */
const CHAINED_STRING_FORMATS: ReadonlyArray<readonly [ZodMethodName, CanonicalCheckName]> =
  ZOD_STRING_FORMAT_METHODS.map((it) => [it.sourceMethodName, it.replacementMethodName] as const);

/** `.min()` / `.max()` bound a length, a value or a size. */
const LENGTH_BOUNDS: ReadonlyArray<readonly [ZodMethodName, CanonicalCheckName]> = [
  ['min', 'minLength'],
  ['max', 'maxLength'],
];
const VALUE_BOUNDS: ReadonlyArray<readonly [ZodMethodName, CanonicalCheckName]> = [
  ['min', 'gte'],
  ['max', 'lte'],
];
const SIZE_BOUNDS: ReadonlyArray<readonly [ZodMethodName, CanonicalCheckName]> = [
  ['min', 'minSize'],
  ['max', 'maxSize'],
];

/**
 * Chained spellings → canonical check names, per base type. `.min()`/`.max()`
 * are type-dependent: length bounds on strings/arrays, value bounds on
 * numbers/bigints/dates, size bounds on sets/maps.
 */
const CHAINED_CANONICAL = new Map<ZodSchemaBaseType, ReadonlyMap<string, string>>([
  ['string', new Map([...CHAINED_COMMON, ...CHAINED_STRING_FORMATS, ...LENGTH_BOUNDS])],
  ['array', new Map([...CHAINED_COMMON, ...LENGTH_BOUNDS])],
  ['number', new Map([...CHAINED_COMMON, ...VALUE_BOUNDS])],
  ['bigint', new Map([...CHAINED_COMMON, ...VALUE_BOUNDS])],
  ['date', new Map([...CHAINED_COMMON, ...VALUE_BOUNDS])],
  ['set', new Map([...CHAINED_COMMON, ...SIZE_BOUNDS])],
  ['map', new Map([...CHAINED_COMMON, ...SIZE_BOUNDS])],
]);

const CHAINED_CHECK_NAMES: ReadonlySet<string> = new Set(
  [...CHAINED_CANONICAL.values()].flatMap((spellings) => [...spellings.keys()]),
);

/** `zod/mini` exports these as second names for `gte` and `lte`. */
const CHECK_ARGUMENT_ALIASES: ReadonlyMap<string, string> = new Map<
  ZodExportName,
  CanonicalCheckName
>([
  ['minimum', 'gte'],
  ['maximum', 'lte'],
]);

/** What a bound constrains: a string/array length, a set/map size, or a value. */
export type ZodCheckDomain = 'length' | 'size' | 'value';

/** The ordering constraint a check imposes, when it imposes one. */
export interface ZodCheckBound {
  kind: 'lower' | 'upper' | 'exact';
  domain: ZodCheckDomain;
  /** Whether the bound leaves its own value out. */
  exclusive?: true;
  /** Bound value implied by the check itself (e.g. `positive()` = `> 0`). */
  fixedValue?: number;
}

/**
 * What a Zod check means, independently of how it is spelled: which base types
 * accept it and what it constrains. Keyed by canonical name — see
 * {@link canonicalizeZodConstraintName}.
 */
export interface ZodCheckDescriptor {
  /** Base types the check applies to; anything else is a no-op or a mistake. */
  appliesTo: ReadonlyArray<ZodSchemaBaseType>;
  bound?: ZodCheckBound;
  /** A string format assertion (`email`, `uuid`, `iso.date`, …). */
  format?: boolean;
  content?: 'includes' | 'startsWith' | 'endsWith';
  casing?: 'lowercase' | 'uppercase';
  multipleOf?: boolean;
  /** Marks the value as an integer (`int`). */
  intMarker?: boolean;
}

/** Whether a chained method is a check the vocabulary models on some base type (`.min()`, `.email()`). */
export function isZodChainedCheckName(name: string): boolean {
  return CHAINED_CHECK_NAMES.has(name);
}

/**
 * Looks up what a check means by its canonical name (see
 * {@link canonicalizeZodConstraintName}). Returns `null` for names the
 * vocabulary does not model, a `null` one included — callers should skip those rather than guess.
 */
export function getZodCheckDescriptor(canonicalName: string | null): ZodCheckDescriptor | null {
  return CHECK_DESCRIPTORS.get(canonicalName) ?? null;
}

/**
 * Reduces a constraint's source spelling to the canonical check name shared by
 * both API styles, so rule logic can compare `zod`'s `z.string().min(2)` with
 * `zod/mini`'s `z.string().check(z.minLength(2))` as the same constraint.
 *
 * Chained names are type-dependent, hence the `baseType` argument: `.min()` is
 * `minLength` on a string, `gte` on a number and `minSize` on a set.
 * `.check(...)` arguments are already canonical, except the `minimum` / `maximum` aliases.
 *
 * Returns `null` when the spelling has no canonical form for that base type —
 * an unknown method, or one that does not constrain the value.
 *
 * @example
 * ```ts
 * canonicalizeZodConstraintName(minConstraint, 'string'); // 'minLength'
 * canonicalizeZodConstraintName(minConstraint, 'number'); // 'gte'
 * canonicalizeZodConstraintName(emailConstraint, 'string'); // 'email'
 * ```
 */
export function canonicalizeZodConstraintName(
  constraint: Pick<ZodSchemaConstraint, 'name' | 'origin'>,
  baseType: ZodSchemaBaseType,
): string | null {
  const { name, origin } = constraint;
  return origin === 'check-argument'
    ? (CHECK_ARGUMENT_ALIASES.get(name) ?? name)
    : (CHAINED_CANONICAL.get(baseType)?.get(name) ?? null);
}
