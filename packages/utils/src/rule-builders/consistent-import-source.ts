import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import type { OptionsWithDefaults } from '../create-rule-creator.js';
import type { ReportSuggestionArray, RuleContext, RuleFix, RuleListener } from '../rule-types.js';
import type { ZodImportScope, ZodImportSourceExport } from '../zod-import-scope.js';

type MessageIds = 'sourceNotAllowed' | 'replaceSource';

export interface ConsistentImportSourceOptions {
  sources: Array<string>;
}

// A source that only exports zod's namespace can take nothing but that export.
function canSwitchSource(
  node: TSESTree.ImportDeclaration,
  sourceExport: ZodImportSourceExport,
): boolean {
  return (
    sourceExport === null ||
    (node.specifiers.length > 0 &&
      node.specifiers.every(
        (it) =>
          it.type === AST_NODE_TYPES.ImportSpecifier &&
          ('name' in it.imported ? it.imported.name : it.imported.value) === sourceExport,
      ))
  );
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
    const configured = scope.getConfiguredSources(context.settings);
    const unknown = sources.find((it) => !scope.sources.includes(it) && !configured.has(it));
    if (unknown !== undefined) {
      throw new Error(
        `eslint-plugin-${scope.settingsKey}: "${unknown}" is not a Zod import source.` +
          ` Add it to \`settings.${scope.settingsKey}.importSources\` to allow it.`,
      );
    }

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
            sources: sources.map((s) => `"${s}"`).join(', '),
          },
          suggest: sources
            .filter((it) => canSwitchSource(node, configured.get(it) ?? null))
            .map<ReportSuggestionArray<MessageIds>[number]>((it) => ({
              messageId: 'replaceSource',
              data: { valid: it, invalid: sourceValue },
              fix(fixer): RuleFix {
                return fixer.replaceText(
                  node.source,
                  // Replacing using the raw value
                  // to keep quote style consistent with the user code
                  node.source.raw.replace(sourceValue, it),
                );
              },
            })),
        });
      },
    };
  };
}
