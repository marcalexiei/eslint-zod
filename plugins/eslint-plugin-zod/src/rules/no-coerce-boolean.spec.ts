import { createSuggestionCases } from '@eslint-zod/tooling/vitest/rule-tester-cases';
import { RuleTester } from '@typescript-eslint/rule-tester';
import dedent from 'dedent';

import { noCoerceBoolean } from './no-coerce-boolean.js';

const { suggest, report } = createSuggestionCases(noCoerceBoolean, {
  messageId: 'noCoerceBoolean',
  suggestionMessageId: 'useStringbool',
});

const SETTINGS = {
  zod: { importSources: ['~/lib/zod', { source: '@hono/zod-openapi', export: 'z' }] },
};

const ruleTester = new RuleTester();

ruleTester.run(noCoerceBoolean.name, noCoerceBoolean, {
  valid: [
    {
      name: 'plain boolean schema',
      code: dedent`
        import * as z from 'zod';
        z.boolean();
      `,
    },
    {
      name: 'stringbool schema',
      code: dedent`
        import * as z from 'zod';
        z.stringbool();
      `,
    },
    {
      name: 'other coerced types',
      code: dedent`
        import * as z from 'zod';
        z.coerce.string();
        z.coerce.number();
        z.coerce.date();
        z.coerce.bigint();
      `,
    },
    {
      name: 'explicit string transform',
      code: dedent`
        import * as z from 'zod';
        z.string().transform((v) => v === 'true');
      `,
    },
    {
      name: 'unrelated coerce helper from another package',
      code: dedent`
        import { coerce } from 'something-else';
        coerce.boolean();
      `,
    },
    {
      name: 'coerce boolean from non-zod source',
      code: dedent`
        import * as z from 'zod-mini';
        z.coerce.boolean();
      `,
    },
    {
      name: 'configured source without settings',
      code: dedent`
        import { z } from '@hono/zod-openapi';
        z.coerce.boolean();
      `,
    },
    {
      name: 'configured source under another plugin key',
      code: dedent`
        import * as z from '~/lib/zod';
        z.coerce.boolean();
      `,
      settings: { 'zod-mini': { importSources: ['~/lib/zod'] } },
    },
    {
      name: 'namespace import of a source configured with an export, not read',
      code: dedent`
        import * as hono from '@hono/zod-openapi';
        hono.z.coerce.boolean();
      `,
      settings: SETTINGS,
    },
  ],
  invalid: [
    suggest(
      'namespace import',
      dedent`
        import * as z from 'zod';
        z.coerce.boolean();
      `,
      dedent`
                import * as z from 'zod';
                z.stringbool();
              `,
    ),
    suggest(
      'default import',
      dedent`
        import z from 'zod';
        z.coerce.boolean();
      `,
      dedent`
                import z from 'zod';
                z.stringbool();
              `,
    ),
    suggest(
      'named z import',
      dedent`
        import { z } from 'zod';
        z.coerce.boolean();
      `,
      dedent`
                import { z } from 'zod';
                z.stringbool();
              `,
    ),
    suggest(
      'aliased namespace import',
      dedent`
        import * as zod from 'zod';
        zod.coerce.boolean();
      `,
      dedent`
                import * as zod from 'zod';
                zod.stringbool();
              `,
    ),
    report(
      'named coerce import (no suggestion)',
      dedent`
        import { coerce } from 'zod';
        coerce.boolean();
      `,
    ),
    suggest(
      'with chained method',
      dedent`
        import * as z from 'zod';
        z.coerce.boolean().optional();
      `,
      dedent`
                import * as z from 'zod';
                z.stringbool().optional();
              `,
    ),
    suggest(
      'inside object schema',
      dedent`
        import * as z from 'zod';
        z.object({ isUrgent: z.coerce.boolean().optional() });
      `,
      dedent`
                import * as z from 'zod';
                z.object({ isUrgent: z.stringbool().optional() });
              `,
    ),
    report(
      'computed coerced factory — reported without a suggestion, and must not crash',
      dedent`
        import * as z from 'zod';
        z.coerce['boolean']();
      `,
    ),
    report(
      'method called after a property access — reported without a suggestion',
      dedent`
        import * as z from 'zod';
        z.coerce.boolean().safeParse(input).success.toString();
      `,
    ),
    report(
      'comment inside the factory — reported without a suggestion',
      dedent`
        import * as z from 'zod';
        z.coerce /* keep */ .boolean();
      `,
    ),
    {
      ...suggest(
        'source configured with an export',
        dedent`
          import { z } from '@hono/zod-openapi';
          z.coerce.boolean();
        `,
        dedent`
                  import { z } from '@hono/zod-openapi';
                  z.stringbool();
                `,
      ),
      settings: SETTINGS,
    },
    {
      ...suggest(
        'source configured as a mirror',
        dedent`
          import * as z from '~/lib/zod';
          z.coerce.boolean();
        `,
        dedent`
                  import * as z from '~/lib/zod';
                  z.stringbool();
                `,
      ),
      settings: SETTINGS,
    },
    {
      ...suggest(
        'source configured with a default export',
        dedent`
          import zod from '~/lib/default';
          zod.coerce.boolean();
        `,
        dedent`
                  import zod from '~/lib/default';
                  zod.stringbool();
                `,
      ),
      settings: { zod: { importSources: [{ source: '~/lib/default', export: 'default' }] } },
    },
  ],
});
