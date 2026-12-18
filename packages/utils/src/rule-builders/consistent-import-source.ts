import type { OptionsWithDefaults } from '../create-rule-creator.js';
import { getImportedName } from '../import-syntax-helpers.js';
import type { ReportSuggestionArray, RuleContext, RuleFix, RuleListener } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';

type MessageIds = 'sourceNotAllowed' | 'replaceSource';

export interface ConsistentImportSourceOptions {
  sources: Array<string>;
}

/**
 * Reports an import from one of the scope's own sources that `sources` does not list.
 * Configured sources (`settings.<plugin>.importSources`) are never reported, but may be listed.
 * Throws on a listed source that is neither the scope's nor configured.
 */
export function buildConsistentImportSourceCreate(
  scope: ZodImportScope,
): (
  context: Readonly<RuleContext<MessageIds, [ConsistentImportSourceOptions]>>,
  options: Readonly<OptionsWithDefaults<[ConsistentImportSourceOptions]>>,
) => RuleListener {
  return function create(context, [{ sources }]) {
    const known = scope.getSources(context.settings);
    const unknown = sources.find((it) => !known.has(it));
    if (unknown !== undefined) {
      const list = [...known.keys()].map((it) => `"${it}"`).join(', ');
      throw new TypeError(
        `eslint-plugin-${scope.settingsKey}: \`sources\` lists "${unknown}", which is not one of ${list}.` +
          ` A module re-exporting Zod must first be added to \`settings.${scope.settingsKey}.importSources\`.`,
      );
    }
    // Written between quotes as is, so a quote, backslash or line break would change it.
    const writable = sources.filter((it) => !/['"\\\n\r\u{2028}\u{2029}]/u.test(it));

    return {
      ImportDeclaration(node): void {
        const sourceValue = node.source.value;
        if (!scope.isAllowed(sourceValue) || sources.includes(sourceValue)) {
          return;
        }

        context.report({
          node,
          messageId: 'sourceNotAllowed',
          data: {
            source: sourceValue,
            sources: sources.map((source) => `"${source}"`).join(', '),
          },
          suggest: writable
            .filter((it) => {
              // A source that only exports zod's namespace takes an import of zod's namespace under that name.
              const sourceExport = known.get(it);
              return (
                sourceExport === null ||
                ((sourceExport === 'z' || sourceExport === 'default') &&
                  node.specifiers.length > 0 &&
                  node.specifiers.every((spec) => getImportedName(spec) === sourceExport))
              );
            })
            .map<ReportSuggestionArray<MessageIds>[number]>((it) => ({
              messageId: 'replaceSource',
              data: { valid: it, invalid: sourceValue },
              fix(fixer): RuleFix {
                const quote = node.source.raw.charAt(0);
                return fixer.replaceText(node.source, `${quote}${it}${quote}`);
              },
            })),
        });
      },
    };
  };
}
