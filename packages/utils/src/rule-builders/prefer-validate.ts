import type { TSESTree } from '@typescript-eslint/types';
import { AST_NODE_TYPES } from '@typescript-eslint/types';

import { findVariable } from '../find-variable.js';
import { getIdentifierValue } from '../get-binding-initializer.js';
import { getStaticPropertyName } from '../get-static-property-name.js';
import { hasCommentInRange } from '../has-comment-in-range.js';
import type { RuleContext, RuleFix, RuleListener, ScopeVariable } from '../rule-types.js';
import type { ZodImportScope } from '../zod-import-scope.js';
import { ZOD_NON_SCHEMA_PRODUCING_METHODS } from '../zod-non-schema-producing-methods.js';
import { isZodSchemaFactoryName } from '../zod-schema-factory-names.js';

type MessageIds = 'preferValidate' | 'useValidate';

interface Edit {
  range: TSESTree.Range;
  text: string;
}

/**
 * Computed forms (`obj[validate]`) are references, so only static names count.
 * Shorthand needs no guard: its binding is collected where it is declared.
 */
function isPropertyName(node: TSESTree.Identifier): boolean {
  const { parent } = node;
  const isMember = parent.type === AST_NODE_TYPES.MemberExpression;
  if (!isMember && parent.type !== AST_NODE_TYPES.Property) {
    return false;
  }
  return !parent.computed && node === (isMember ? parent.property : parent.key);
}

/**
 * How a plugin's Zod entry point exposes validation.
 * `schema-method` (`zod`) has `.validate()` and the `.spa()` alias.
 * `standalone` (`zod/mini`, `zod/v4/core`) has only `validate(schema, data)`.
 */
export type ZodValidateApiStyle = 'schema-method' | 'standalone';

/**
 * Finds success-only parse results using lexical bindings, without type services.
 * Suggestions are atomic across local result reads; escaping results are ignored.
 */
// eslint-disable-next-line max-lines-per-function -- predates the size limits
export function buildPreferValidateCreate(
  scope: ZodImportScope,
  api: ZodValidateApiStyle,
): (context: Readonly<RuleContext<MessageIds>>) => RuleListener {
  // eslint-disable-next-line max-lines-per-function -- predates the size limits
  return function create(context) {
    const { sourceCode } = context;
    const tracker = scope.createTracker({ kind: 'value', settings: context.settings, sourceCode });
    const calls: Array<TSESTree.CallExpression> = [];
    const identifiers = new Set<string>();

    function variable(node: TSESTree.Identifier): ScopeVariable | null {
      return findVariable(sourceCode.getScope(node), node.name);
    }

    function schemaSource(
      node: TSESTree.Node,
      seen = new Set<TSESTree.Node>(),
    ): TSESTree.ImportDeclaration | undefined {
      if (node.type === AST_NODE_TYPES.Identifier) {
        const init = getIdentifierValue(sourceCode, node);
        if (!init || seen.has(init)) {
          return undefined;
        }
        seen.add(init);
        return schemaSource(init, seen);
      }
      if (node.type !== AST_NODE_TYPES.CallExpression || node.optional) {
        return undefined;
      }
      const imported = tracker.resolveZodExport(node.callee);
      if (imported && isZodSchemaFactoryName(imported.name)) {
        return imported.declaration;
      }
      if (node.callee.type !== AST_NODE_TYPES.MemberExpression || node.callee.optional) {
        return undefined;
      }
      const name = getStaticPropertyName(node.callee);
      if (
        !name ||
        // apply() returns the callback's result, which need not be a schema.
        name === 'apply' ||
        name === 'isOptional' ||
        name === 'isNullable' ||
        (name === 'meta' && node.arguments.length === 0) ||
        ZOD_NON_SCHEMA_PRODUCING_METHODS.includes(name)
      ) {
        return undefined;
      }
      // Nested factory namespaces: z.iso.date(), z.coerce.number().
      const namespace =
        tracker.resolveZodExport(node.callee.object) ??
        tracker.resolveZodImport(node.callee.object);
      return namespace && (namespace.name === 'iso' || namespace.name === 'coerce')
        ? namespace.declaration
        : schemaSource(node.callee.object, seen);
    }

    function accessorStart(node: TSESTree.MemberExpression): number {
      // Parentheses can surround both the receiver and a computed property.
      const token = sourceCode.getTokenAfter(node.object, {
        filter: (it) => it.value === (node.computed ? '[' : '.'),
      });
      return (token ?? node.property).range[0];
    }

    // eslint-disable-next-line complexity -- predates the size limits
    function isSuccessRead(
      node: TSESTree.Identifier | TSESTree.CallExpression | TSESTree.AwaitExpression,
    ): TSESTree.MemberExpression | undefined {
      const { parent } = node;
      if (
        parent.type !== AST_NODE_TYPES.MemberExpression ||
        parent.object !== node ||
        parent.optional ||
        getStaticPropertyName(parent) !== 'success'
      ) {
        return undefined;
      }
      let target: TSESTree.Node = parent;
      while (
        target.parent.type === AST_NODE_TYPES.TSNonNullExpression ||
        target.parent.type === AST_NODE_TYPES.TSAsExpression ||
        target.parent.type === AST_NODE_TYPES.TSTypeAssertion ||
        target.parent.type === AST_NODE_TYPES.TSSatisfiesExpression ||
        target.parent.type === AST_NODE_TYPES.ArrayPattern ||
        target.parent.type === AST_NODE_TYPES.ObjectPattern ||
        target.parent.type === AST_NODE_TYPES.RestElement ||
        (target.parent.type === AST_NODE_TYPES.AssignmentPattern &&
          target.parent.left === target) ||
        (target.parent.type === AST_NODE_TYPES.Property &&
          target.parent.value === target &&
          target.parent.parent.type === AST_NODE_TYPES.ObjectPattern)
      ) {
        target = target.parent;
      }
      const usage = target.parent;
      return (usage.type === AST_NODE_TYPES.AssignmentExpression && usage.left === target) ||
        usage.type === AST_NODE_TYPES.UpdateExpression ||
        ((usage.type === AST_NODE_TYPES.ForOfStatement ||
          usage.type === AST_NODE_TYPES.ForInStatement) &&
          usage.left === target) ||
        (usage.type === AST_NODE_TYPES.NewExpression && usage.callee === target) ||
        (usage.type === AST_NODE_TYPES.UnaryExpression && usage.operator === 'delete') ||
        (usage.type === AST_NODE_TYPES.CallExpression && usage.callee === target) ||
        (usage.type === AST_NODE_TYPES.TaggedTemplateExpression && usage.tag === target)
        ? undefined
        : parent;
    }

    function validationTarget(
      declaration: TSESTree.ImportDeclaration,
      name: string,
      at: TSESTree.Node,
    ): { text: string; edit?: Edit } {
      const accessible = tracker
        .getZodImportBindings()
        .filter(
          (item) =>
            item.declaration.source.value === declaration.source.value &&
            findVariable(sourceCode.getScope(at), item.local.name)?.defs[0]?.node ===
              item.local.parent,
        );
      const named = accessible.find((item) => item.name === name);
      if (named) {
        return { text: named.local.name };
      }
      const namespace = accessible.find((item) => item.name === '*');
      if (namespace) {
        return { text: `${namespace.local.name}.${name}` };
      }
      let local = name;
      let suffix = 2;
      while (identifiers.has(local)) {
        local = `${name}${suffix}`;
        suffix += 1;
      }
      const specifier = local === name ? name : `${name} as ${local}`;
      // A second import from the same module would trip `import/no-duplicates`.
      const last = declaration.specifiers.findLast(
        (item) => item.type === AST_NODE_TYPES.ImportSpecifier,
      );
      return {
        text: local,
        edit: last
          ? { range: [last.range[1], last.range[1]], text: `, ${specifier}` }
          : {
              range: [declaration.range[0], declaration.range[0]],
              text: `import { ${specifier} } from ${sourceCode.getText(declaration.source)};\n`,
            },
      };
    }

    // eslint-disable-next-line complexity, max-statements -- predates the size limits
    function check(call: TSESTree.CallExpression): void {
      if (call.optional) {
        return;
      }
      const imported = tracker.resolveZodExport(call.callee);
      const member = call.callee.type === AST_NODE_TYPES.MemberExpression ? call.callee : undefined;
      if (member?.optional) {
        return;
      }
      const name = imported?.name ?? (member ? getStaticPropertyName(member) : null);
      if (
        name !== 'safeParse' &&
        name !== 'safeParseAsync' &&
        !(api === 'schema-method' && !imported && name === 'spa')
      ) {
        return;
      }
      const schema = imported ? call.arguments[0] : member?.object;
      const declaration = imported ? imported.declaration : schema && schemaSource(schema);
      if (!declaration || !schema || call.arguments.length < (imported ? 2 : 1)) {
        return;
      }
      const async = name !== 'safeParse';
      const result =
        async && call.parent.type === AST_NODE_TYPES.AwaitExpression ? call.parent : call;
      if (async && result === call) {
        return;
      }
      const edits: Array<Edit> = [];
      const direct = isSuccessRead(result);
      if (direct) {
        edits.push({
          range: [accessorStart(direct), direct.range[1]],
          text: '',
        });
      } else {
        const declarator = result.parent;
        if (
          declarator.type !== AST_NODE_TYPES.VariableDeclarator ||
          declarator.init !== result ||
          declarator.parent.parent.type === AST_NODE_TYPES.ExportNamedDeclaration
        ) {
          return;
        }
        const { id } = declarator;
        if (id.typeAnnotation) {
          return;
        }
        if (id.type === AST_NODE_TYPES.ObjectPattern) {
          if (id.properties.length !== 1) {
            return;
          }
          const [property] = id.properties;
          if (
            property.type !== AST_NODE_TYPES.Property ||
            getStaticPropertyName(property) !== 'success' ||
            property.value.type !== AST_NODE_TYPES.Identifier
          ) {
            return;
          }
          edits.push({ range: id.range, text: sourceCode.getText(property.value) });
        } else if (id.type === AST_NODE_TYPES.Identifier) {
          const found = variable(id);
          if (
            found?.defs.length !== 1 ||
            found.references.some((reference) => reference.isWrite() && reference.identifier !== id)
          ) {
            return;
          }
          const reads = found.references.filter((reference) => reference.isRead());
          if (reads.length === 0) {
            return;
          }
          for (const reference of reads) {
            if (reference.identifier.type !== AST_NODE_TYPES.Identifier) {
              return;
            }
            const read = isSuccessRead(reference.identifier);
            if (!read) {
              return;
            }
            edits.push({
              range: [accessorStart(read), read.range[1]],
              text: '',
            });
          }
        } else {
          return;
        }
      }
      const replacement = async ? 'validateAsync' : 'validate';
      let unsupported = false;
      // A namespace call and a classic schema method both keep their shape.
      if (member && (imported || api === 'schema-method')) {
        edits.push({
          range: member.property.range,
          text: member.computed ? `'${replacement}'` : replacement,
        });
      } else {
        const target = validationTarget(declaration, replacement, call);
        if (target.edit) {
          unsupported = !tracker.acceptsNamedZodImports(declaration);
          edits.push(target.edit);
        }
        if (imported) {
          edits.push({ range: call.callee.range, text: target.text });
        } else {
          // Keep the original schema expression, including its enclosing parentheses.
          const opening = sourceCode.getTokenAfter(call.callee);
          if (!member || opening?.value !== '(' || call.typeArguments) {
            unsupported = true;
          } else {
            edits.push(
              { range: [call.range[0], call.range[0]], text: `${target.text}(` },
              {
                range: [accessorStart(member), opening.range[1]],
                text: ', ',
              },
            );
          }
        }
      }
      // Do not discard comments from accessors, destructuring, or the method call.
      const unsafe = edits.some((edit) => hasCommentInRange(sourceCode, edit.range));
      context.report({
        node: call,
        messageId: 'preferValidate',
        data: { method: replacement },
        suggest:
          unsafe || unsupported
            ? []
            : [
                {
                  messageId: 'useValidate',
                  data: { method: replacement },
                  fix: (fixer): Array<RuleFix> =>
                    edits.map((edit) => fixer.replaceTextRange(edit.range, edit.text)),
                },
              ],
      });
    }

    return {
      ImportDeclaration(node): void {
        // v3 has no `validate`, so its imports are left alone.
        if (node.source.value !== 'zod/v3') {
          tracker.importDeclarationListener(node);
        }
      },
      Identifier(node): void {
        // `obj.validate` is not a binding and must not push the import to `validate2`.
        if (!isPropertyName(node)) {
          identifiers.add(node.name);
        }
      },
      CallExpression(node): void {
        calls.push(node);
      },
      // eslint-disable-next-line @typescript-eslint/naming-convention
      'Program:exit': (): void => {
        for (const call of calls) {
          check(call);
        }
      },
    };
  };
}
