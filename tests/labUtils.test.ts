import assert from 'node:assert/strict';
import test from 'node:test';
import {
  parseModelJsonOutput,
  parseToolsDefinition,
  validateAgainstJsonSchema,
} from '../src/lib/labUtils';

test('Ajv validation enforces nested, string, array, uniqueness, and extra-property constraints', () => {
  const schema = {
    type: 'object',
    required: ['email', 'tags'],
    properties: {
      email: { type: 'string', pattern: '^[^@]+@[^@]+\\.[^@]+$' },
      tags: { type: 'array', minItems: 1, uniqueItems: true, items: { type: 'string' } },
    },
    additionalProperties: false,
  };

  assert.equal(
    validateAgainstJsonSchema({ email: 'test@example.com', tags: ['safe', 'useful'] }, schema).valid,
    true
  );
  const invalid = validateAgainstJsonSchema(
    { email: 'invalid', tags: ['duplicate', 'duplicate'], extra: true },
    schema
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 3);
});

test('schema compilation errors fail closed', () => {
  const result = validateAgainstJsonSchema('anything', {
    type: 'not-a-json-schema-type',
  });
  assert.equal(result.valid, false);
  assert.match(result.errors[0] ?? '', /Invalid JSON Schema/);
});

test('model JSON parser accepts raw and fenced JSON but rejects malformed output', () => {
  assert.deepEqual(parseModelJsonOutput('{"ok":true}').value, { ok: true });
  assert.equal(parseModelJsonOutput('```json\n{"ok":true}\n```').extractedFromFence, true);
  assert.equal(parseModelJsonOutput('{broken').ok, false);
});

test('tool definition parser rejects malformed declarations', () => {
  assert.equal(parseToolsDefinition('[{"type":"function","function":{"name":"lookup"}}]').ok, true);
  assert.equal(parseToolsDefinition('[{"type":"other","function":{"name":"lookup"}}]').ok, false);
});
