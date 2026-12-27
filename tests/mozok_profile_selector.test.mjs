/*
 * [PT-BR]: Teste focado no isolamento de estado e acessibilidade logica do seletor de perfil (Masculino/Feminino).
 * [EN-GB]: Focused test for profile selector state isolation and contract enforcement (male/female).
 * [AI-CTX]: @llm-context Tests MozokProfileSelector per-profile isolation with MozokProfileContract.
 * @llm-invariant Switching biological_sex must never leak age_months, pathology_state, or narration_default between profiles.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const MozokProfileSelector = require('../web/js/mozok-profile-selector.js');

test('MozokProfileSelector isolates age, pathology, and narration state between male and female profiles', () => {
  const store = MozokProfileSelector.createProfileStore('male');

  assert.equal(store.getActiveSex(), 'male');
  assert.equal(store.getBadgeLabel(), 'Perfil: Humano · Masculino');
  assert.equal(store.getActiveProfile().species, 'human');
  assert.equal(store.getActiveProfile().narration_default, false);

  store.updateActiveProfile({
    age_months: 480,
    pathology_state: { mode: 'parkinson', stage: 2 },
    narration_default: false,
  });

  // Switch to female: must NOT leak male age or pathology
  const femaleProfile = store.selectSex('female');
  assert.equal(store.getActiveSex(), 'female');
  assert.equal(store.getBadgeLabel(), 'Perfil: Humano · Feminino');
  assert.equal(femaleProfile.biological_sex, 'female');
  assert.equal(femaleProfile.age_months, MozokProfileSelector.DEFAULT_AGE_MONTHS);
  assert.deepEqual(femaleProfile.pathology_state, { mode: 'healthy', stage: null });
  assert.equal(femaleProfile.narration_default, false);

  // Switch back to male: male state must still be intact
  const maleProfile = store.selectSex('male');
  assert.equal(maleProfile.age_months, 480);
  assert.deepEqual(maleProfile.pathology_state, { mode: 'parkinson', stage: 2 });
  assert.equal(maleProfile.narration_default, false);
});

test('MozokProfileSelector rejects invalid sex and forbidden profile updates', () => {
  const store = MozokProfileSelector.createProfileStore('male');
  assert.throws(() => store.selectSex('other'), TypeError);
  assert.throws(() => store.updateActiveProfile({ pathology_state: { mode: 'prenatal', stage: null } }), TypeError);
  assert.throws(() => store.updateActiveProfile({ pathology_state: { mode: 'Trypanosoma cruzi', stage: 1 } }), TypeError);
  assert.throws(() => store.updateActiveProfile({ narration_default: true }), TypeError);
});
