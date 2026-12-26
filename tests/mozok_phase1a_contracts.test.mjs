/*
 * [PT-BR] Teste isolado dos contratos em rascunho da Fase 1A (docs/PHASE1A_CONTRACTS_DRAFT.md). Nao altera UI, 3D, atlas 45/45 ou 7 patologias.
 * [EN-GB] Isolated test for Phase 1A draft contracts (docs/PHASE1A_CONTRACTS_DRAFT.md). Does not alter UI, 3D, 45/45 atlas, or 7 pathologies.
 * [AI-CTX] @llm-context Validates JSON schemas and examples inside docs/PHASE1A_CONTRACTS_DRAFT.md.
 * @llm-invariant Tests doc/spec contract only; no runtime wiring or UI selector changes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const CONTRACT_DOC = path.resolve('docs/PHASE1A_CONTRACTS_DRAFT.md');

function loadJsonBlocks() {
  const md = fs.readFileSync(CONTRACT_DOC, 'utf8');
  const matches = [...md.matchAll(/```json\n([\s\S]*?)\n```/g)];
  assert.equal(matches.length, 4, 'Expected 4 JSON blocks (2 schemas + 2 examples)');
  return matches.map((m) => JSON.parse(m[1]));
}

test('Phase 1A profile contract schema enforces human, biological_sex, age_months -9..1200, and pathology_state', () => {
  const [profileSchema, profileExample] = loadJsonBlocks();

  assert.equal(profileSchema.title, 'MozokProfileV1');
  assert.equal(profileSchema.properties.species.const, 'human');
  assert.deepEqual(profileSchema.properties.biological_sex.enum, ['male', 'female']);
  assert.equal(profileSchema.properties.age_months.type, 'integer');
  assert.equal(profileSchema.properties.age_months.minimum, -9);
  assert.equal(profileSchema.properties.age_months.maximum, 1200);
  assert.deepEqual(profileSchema.required, ['species', 'biological_sex', 'age_months', 'pathology_state']);

  // Validate example conforms to contract bounds
  assert.equal(profileExample.species, 'human');
  assert.ok(['male', 'female'].includes(profileExample.biological_sex));
  assert.ok(Number.isInteger(profileExample.age_months));
  assert.ok(profileExample.age_months >= -9 && profileExample.age_months <= 1200);
  assert.equal(typeof profileExample.pathology_state.mode, 'string');
  assert.ok(
    profileExample.pathology_state.stage === null ||
      (Number.isInteger(profileExample.pathology_state.stage) && profileExample.pathology_state.stage >= 0)
  );
});

test('Phase 1A DCJ Slide 4 contract schema enforces narration_default: false', () => {
  const [, , dcjSchema, dcjExample] = loadJsonBlocks();

  assert.equal(dcjSchema.title, 'MozokDcjSlide4GuidedSimulationV1');
  assert.equal(dcjSchema.properties.narration_default.const, false);
  assert.deepEqual(dcjSchema.required, [
    'narration_default',
    'controls',
    'text_alternative',
    'educational_disclaimer',
  ]);

  assert.equal(dcjExample.narration_default, false);
  assert.equal(typeof dcjExample.text_alternative, 'string');
  assert.ok(dcjExample.text_alternative.length > 0);
  assert.equal(typeof dcjExample.educational_disclaimer, 'string');
  assert.ok(dcjExample.educational_disclaimer.length > 0);
  for (const key of ['play_pause', 'reset', 'step_prev', 'step_next', 'narration_toggle']) {
    assert.equal(typeof dcjExample.controls[key], 'boolean');
  }
});
