<!--
[PT-BR] Especificação em rascunho (Fase 1, fatia 1A): contrato de perfil e contrato da simulação guiada DCJ Slide 4. Sem integração na UI.
[EN-GB] Draft specification (Phase 1, slice 1A): profile contract and DCJ Slide 4 guided simulation contract. No UI wiring.
[AI-CTX] @llm-context Doc/spec-only draft schemas for Mozok Phase 1A.
@llm-invariant No UI wiring, no 3D rendering changes, no atlas 45/45 changes, no 7 pathology changes, no pt-BR behavior changes.
Inputs: User slice 1A requirements.
Outputs: JSON Schema draft definitions for profile and DCJ Slide 4 guided simulation contracts.
Tests: Doc-only; checked via JSON block validity and git diff.
-->

# Phase 1A: Draft Contracts Specification (Doc Only)

> Status: `DRAFT` (no UI wiring, no runtime enforcement yet)
> Branch: `chore/mozok-phase1a-license-inventory`

## 1. Profile Contract (`mozok.profile.v1`)

Defines the anatomical and physiological profile context for a simulation session.

### Fields
- `species`: constant `"human"` (required)
- `biological_sex`: enum `"male" | "female"` (required)
- `age_months`: integer in range `-9` to `1200` (inclusive; `-9` = prenatal baseline, `0` = birth, `1200` = 100 years) (required)
- `pathology_state`: object describing the active pathology selection and severity stage (required)

### Draft JSON Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://mozok.local/schemas/profile.v1.draft.json",
  "title": "MozokProfileV1",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "species",
    "biological_sex",
    "age_months",
    "pathology_state"
  ],
  "properties": {
    "species": {
      "const": "human",
      "description": "Supported species identifier."
    },
    "biological_sex": {
      "type": "string",
      "enum": ["male", "female"],
      "description": "Biological sex parameter for the anatomical/physiological profile."
    },
    "age_months": {
      "type": "integer",
      "minimum": -9,
      "maximum": 1200,
      "description": "Age in months from prenatal (-9) through 100 years (1200)."
    },
    "pathology_state": {
      "type": "object",
      "additionalProperties": false,
      "required": ["mode", "stage"],
      "properties": {
        "mode": {
          "type": "string",
          "description": "Active state identifier (healthy or one of the 7 supported clinical pathologies)."
        },
        "stage": {
          "type": ["integer", "null"],
          "minimum": 0,
          "description": "Optional discrete severity stage; null when healthy or un-staged."
        }
      }
    }
  }
}
```

### Example

```json
{
  "species": "human",
  "biological_sex": "female",
  "age_months": 360,
  "pathology_state": {
    "mode": "healthy",
    "stage": null
  }
}
```

## 2. DCJ Slide 4 Guided Simulation Contract (`mozok.dcj_slide4.v1`)

Defines the guided simulation contract for DCJ Slide 4, ensuring narration is opt-in, controls are explicit, a text alternative is provided, and an educational disclaimer is always present.

### Fields
- `narration_default`: constant `false` (required)
- `controls`: explicit playback and interaction controls configuration (required)
- `text_alternative`: accessible non-visual/non-audio summary matching the guided simulation content (required)
- `educational_disclaimer`: explicit educational-use-only disclaimer text (required)

### Draft JSON Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://mozok.local/schemas/dcj-slide4.v1.draft.json",
  "title": "MozokDcjSlide4GuidedSimulationV1",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "narration_default",
    "controls",
    "text_alternative",
    "educational_disclaimer"
  ],
  "properties": {
    "narration_default": {
      "const": false,
      "description": "Narration must start disabled by default until explicitly enabled by the user."
    },
    "controls": {
      "type": "object",
      "additionalProperties": false,
      "required": ["play_pause", "reset", "step_prev", "step_next", "narration_toggle"],
      "properties": {
        "play_pause": { "type": "boolean" },
        "reset": { "type": "boolean" },
        "step_prev": { "type": "boolean" },
        "step_next": { "type": "boolean" },
        "narration_toggle": { "type": "boolean" }
      }
    },
    "text_alternative": {
      "type": "string",
      "minLength": 1,
      "description": "Plain-text accessible description of the guided simulation steps and state changes."
    },
    "educational_disclaimer": {
      "type": "string",
      "minLength": 1,
      "description": "Notice stating that the simulation is strictly educational and not for clinical diagnosis or treatment."
    }
  }
}
```

### Example

```json
{
  "narration_default": false,
  "controls": {
    "play_pause": true,
    "reset": true,
    "step_prev": true,
    "step_next": true,
    "narration_toggle": true
  },
  "text_alternative": "Resumo textual da simulacao guiada do Slide 4 da DCJ (placeholder para revisao de conteudo).",
  "educational_disclaimer": "Simulacao exclusivamente educacional; nao substitui avaliacao, diagnostico ou conduta clinica."
}
```

## 3. Out of Scope for Slice 1A
- No UI wiring or DOM changes.
- No changes to 3D rendering, atlas 45/45, 7 pathologies, or `pt-BR` behavior.
- No runtime validation integration in `web/js/` or `rust/`.
