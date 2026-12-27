/*
 * [PT-BR] Teste isolado dos contratos em rascunho da Fase 1A (docs/PHASE1A_CONTRACTS_DRAFT.md) e do modulo web/js/mozok-profile-contract.js. Nao altera UI, 3D, atlas 45/45 ou 7 patologias.
 * [EN-GB] Isolated test for Phase 1A draft contracts (docs/PHASE1A_CONTRACTS_DRAFT.md) and web/js/mozok-profile-contract.js. Does not alter UI, 3D, 45/45 atlas, or 7 pathologies.
 * [AI-CTX] @llm-context Validates JSON schemas, examples, and pure JS profile validator/normalizer.
 * @llm-invariant Isolated contract test only; no runtime UI wiring.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const MozokProfileContract = require('../web/js/mozok-profile-contract.js');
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

test('MozokProfileContract accepts valid male/female profiles and boundary ages (-9, 0, 1200)', () => {
  for (const [sex, age] of [
    ['male', -9],
    ['female', 0],
    ['male', 1200],
  ]) {
    const normalized = MozokProfileContract.normalizeProfileContract({
      species: 'human',
      biological_sex: sex,
      age_months: age,
      pathology_state: { mode: 'healthy', stage: null },
      narration_default: false,
    });
    assert.equal(normalized.species, 'human');
    assert.equal(normalized.biological_sex, sex);
    assert.equal(normalized.age_months, age);
    assert.equal(normalized.narration_default, false);
  }
});

test('MozokProfileContract rejects invalid species, sex, age, narration_default, and forbidden modes', () => {
  const invalidCases = [
    { species: 'canine', biological_sex: 'male', age_months: 120, pathology_state: { mode: 'healthy', stage: null } },
    { species: 'veterinary', biological_sex: 'female', age_months: 120, pathology_state: { mode: 'healthy', stage: null } },
    { species: 'human', biological_sex: 'unknown', age_months: 120, pathology_state: { mode: 'healthy', stage: null } },
    { species: 'human', biological_sex: 'male', age_months: -10, pathology_state: { mode: 'healthy', stage: null } },
    { species: 'human', biological_sex: 'female', age_months: 1201, pathology_state: { mode: 'healthy', stage: null } },
    { species: 'human', biological_sex: 'male', age_months: 12.5, pathology_state: { mode: 'healthy', stage: null } },
    { species: 'human', biological_sex: 'male', age_months: '30', pathology_state: { mode: 'healthy', stage: null } },
    { species: 'human', biological_sex: 'male', age_months: 120, pathology_state: { mode: 'healthy', stage: null }, narration_default: true },
    { species: 'human', biological_sex: 'male', age_months: 120, pathology_state: { mode: 'prenatal', stage: null } },
    { species: 'human', biological_sex: 'male', age_months: 120, pathology_state: { mode: 'multi-organ', stage: null } },
    { species: 'human', biological_sex: 'female', age_months: 120, pathology_state: { mode: 'Trypanosoma cruzi', stage: 1 } },
  ];

  for (const c of invalidCases) {
    const res = MozokProfileContract.validateProfileContract(c);
    assert.equal(res.valid, false, `Expected invalid for case: ${JSON.stringify(c)}`);
    assert.ok(res.errors.length > 0);
  }
});
