import { describe, expect, it } from 'vitest';

import { ZOD_RECORD_FACTORY_NAMES } from './zod-record-factory-names.js';

describe('ZOD_RECORD_FACTORY_NAMES', () => {
  it('is frozen', () => {
    expect(Object.isFrozen(ZOD_RECORD_FACTORY_NAMES)).toBe(true);
  });
});
