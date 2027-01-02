<!--
[PT-BR] Checklist documental para fechamento da Lacuna #7 (sincronia de DOIs entre JS e Rust e fallback silencioso em web/js/mozok-app.js:751), derivada do inventário da Fase 1 (PR #6 / Issue #5). Sem código novo.
[EN-GB] Documentary checklist to close Gap #7 (JS vs Rust DOI synchronization and silent fallback at web/js/mozok-app.js:751), derived from the Phase 1 inventory (PR #6 / Issue #5). No new code.
[AI-CTX] @llm-context Actionable provenance checklist for Gap #7 of docs/05-provenance-and-licenses-inventory.md. Strictly factual: only repository-verified hashes, blobs, DOI counts, code lines, and references at base commit e571e05 are stated. Do not infer unverified DOIs, licenses, clinical mappings, or provenance.
@llm-invariant Only repository-verified facts at base commit e571e05 are stated as confirmed. All alignment decisions between web/js/mozok-ontology.js, rust/mozok-atlas/src/ontology.rs, and web/js/mozok-app.js:751 remain explicitly pending Pedro decision.
-->

# 12 — Checklist de Sincronia JS × Rust e Fallback de DOI (`web/js/mozok-ontology.js`, `web/js/mozok-app.js`, `rust/mozok-atlas/src/ontology.rs`) — Lacuna #7

- **Escopo:** Checklist estritamente documental para fechamento da **Lacuna #7** do inventário de proveniência (`docs/05-provenance-and-licenses-inventory.md`, seções 5 e 6).
- **Referências:** Issue [#5](https://github.com/pedro-almeida/mozok/issues/5), PR [#6](https://github.com/pedro-almeida/mozok/pull/6) (merge `063a98b`), PR [#7](https://github.com/pedro-almeida/mozok/pull/7) (Lacuna #1, merge `5f2f270`), PR [#9](https://github.com/pedro-almeida/mozok/pull/9) (Lacuna #2, merge `e571e05`), PR [#10](https://github.com/pedro-almeida/mozok/pull/10) (Lacuna #3, aberto/pendente, `08`), PR [#11](https://github.com/pedro-almeida/mozok/pull/11) (Lacuna #4, aberto/pendente, `09`), branch `docs/issue-5-gap-5-vendor-provenance-checklist` (Lacuna #5, commit `1d76dc1`, `10`) e branch `docs/issue-5-gap-6-rust-license-metadata-checklist` (Lacuna #6, commit `209efac`, `11`).
- **Commit-base auditado:** `e571e05` (`origin/main`, pós-merge do PR #9).
- **Justificativa da ordem:** É o item **#7** na seção 6 de `docs/05-provenance-and-licenses-inventory.md`, imediatamente após as Lacunas #1–#6.

> [!IMPORTANT]
> Este documento **não** altera código JS, Rust, HTML, testes, assets, binários ou configurações de publicação/deploy, e **não** inventa ou substitui DOIs, licenças ou mapeamentos clínicos. Toda decisão de sincronização de DOIs ou alteração do comportamento de fallback está marcada explicitamente como **Pendente**.

---

## 1. Arquivos Auditados (Estado Verificado em `e571e05`)

| Arquivo | Tamanho (blob) | SHA-256 | Blob Git | Papel na Lacuna #7 |
| --- | ---: | --- | --- | --- |
| `web/js/mozok-ontology.js` | 101.731 B | `93ac91b42b23b6933f9dd0526d9ed4507f384b49f19fbee7b010fb97bd1eeca9` | `8033fb7` | Define `MOZOK_ONTOLOGY` (45 estruturas), `MOZOK_SCIENTIFIC_DOIS` (linha `712`, 54 entradas) e `MOZOK_PATHOLOGY_DOIS` (linha `713`, 8 entradas) |
| `web/js/mozok-app.js` | 119.958 B | `8e6f74037382b82ac1b940f8261c6820b4a341840d84a8aa9b158c80ef67d1ee` | `d1f1e34` | Contém o fallback silencioso em `buildSelectionViewModel(meta)` (linhas `748-765`, fallback na linha `751`) e o fallback de patologia em `MOZOK_PATHOLOGY_DOIS[key] \|\| MOZOK_PATHOLOGY_DOIS['HEALTHY']` (linha `1413`) |
| `rust/mozok-atlas/src/ontology.rs` | 10.504 B | `103fb47196dfb2ba1552fdcbef7e1ef6f5f3f0216272addc3b348c5c3ffe10ee` | `830f714` | Define 5 DOIs em `OntologyTree::create_alpha_brain_seed()` (linhas `66-307`), dos quais 4 não aparecem em `web/js/mozok-ontology.js` |

---

## 2. Divergências Verificadas entre JS e Rust (`e571e05`)

### 2.1 Contagem consolidada de DOIs em `web/js/mozok-ontology.js`
- `MOZOK_ONTOLOGY`: **45** estruturas macroanatômicas — **45/45** recebem `citation` e `doi` de `MOZOK_SCIENTIFIC_DOIS` no laço das linhas `714-719`.
- `MOZOK_SCIENTIFIC_DOIS` (linha `712`): **54** chaves e **54** DOIs distintos (**45** estruturas de `MOZOK_ONTOLOGY` + **9** subestruturas neuronais: `NEURON_SOMA`, `NEURON_NUCLEUS`, `NEURON_DENDRITES`, `NEURON_AXON`, `NEURON_MYELIN`, `NEURON_SCHWANN`, `NEURON_RANVIER`, `NEURON_TERMINAL`, `NEURON_SYNAPSE`).
- `MOZOK_PATHOLOGY_DOIS` (linha `713`): **8** chaves (`HEALTHY` + 7 patologias clínicas) e **8** DOIs distintos.
- Total de DOIs únicos em `web/js/mozok-ontology.js`: **61** (há 1 DOI compartilhado entre os dois mapas: `10.1038/s41572-019-0118-8`, presente em `MOZOK_SCIENTIFIC_DOIS.MIDDLE_CEREBRAL_ARTERY` e `MOZOK_PATHOLOGY_DOIS.ISCHEMIC_STROKE`).

### 2.2 Comparação dos 5 DOIs de `rust/mozok-atlas/src/ontology.rs` com `web/js/mozok-ontology.js`

| ID / Sigla em Rust | Linha `doi` (`ontology.rs`) | DOI em Rust | Presença em `web/js/mozok-ontology.js` | Entrada(s) relacionadas existentes no JS (com DOI diferente, apenas contraste factual) | Decisão |
| --- | ---: | --- | --- | --- | --- |
| `1` / `WB` | `84` | `10.1016/j.neuroimage.2009.04.041` | **Presente** (`MOZOK_PATHOLOGY_DOIS.HEALTHY`, linha `713`) | Também usado como fallback em `web/js/mozok-app.js:751` e link inicial em `web/index.html:337` | Compartilhado |
| `8` / `BETZ` | `197` | `10.1038/s41586-021-03950-0` | **Ausente** | `PRIMARY_MOTOR_M1_BA4` usa `10.1038/s41586-023-05964-2`; `NEURON_SOMA` usa `10.1038/nrn2286` | **Pendente** |
| `9` / `SYN-M1` | `223` | `10.1126/science.adk4858` | **Ausente** | `NEURON_SYNAPSE` usa `10.1152/physrev.00019.2008` | **Pendente** |
| `10` / `VENT-LAT` | `251` | `10.1126/science.1234098` | **Ausente** | `LATERAL_VENTRICLES` usa `10.1126/scitranslmed.3003748` | **Pendente** |
| `12` / `PULV` | `294` | `10.1016/S1474-4422(09)70291-1` | **Ausente** | `THALAMUS` usa `10.1098/rstb.2002.1161`; `PRION_DCJ` usa `10.1073/pnas.95.23.13363` | **Pendente** |

### 2.3 Fallbacks silenciosos e links estáticos verificados em JS/HTML
- **Fallback silencioso de estrutura (`web/js/mozok-app.js:748-765`, linha `751`):**
  - `buildSelectionViewModel(meta)` resolve `doiInfo` primeiro por `meta.doi && meta.citation` (linhas `749-750`), depois por `MOZOK_SCIENTIFIC_DOIS[meta.id]` (linha `751`), e na ausência de ambos retorna silenciosamente `{ doi: '10.1016/j.neuroimage.2009.04.041', citation: 'Fonov, V. et al. NeuroImage 54, 313–327 (2011).' }`.
  - O resultado alimenta `#card-doi-link` / `#card-doi-citation` (linhas `809-811`) e `#popup-doi-link` / `#popup-doi-citation` (linhas `813-815`) sem sinalizar na UI que uma referência genérica de template foi usada por ausência de DOI específico.
- **Fallback silencioso de patologia (`web/js/mozok-app.js:1413-1419`):**
  - `const pDoi = MOZOK_PATHOLOGY_DOIS[key] || MOZOK_PATHOLOGY_DOIS['HEALTHY'];` (linha `1413`) substitui silenciosamente qualquer chave de patologia ausente pelo DOI de `HEALTHY` (`10.1016/j.neuroimage.2009.04.041`) em `#pathology-doi-link` e `#pathology-doi-citation`.
- **Links estáticos iniciais em `web/index.html`:**
  - `#popup-doi-link` (`web/index.html:102`) e `#card-doi-link` (`web/index.html:409`) iniciam em HTML com `10.1146/annurev.neuro.24.1.167` (`FRONTAL_LOBE`).
  - `#pathology-doi-link` (`web/index.html:337`) inicia em HTML com `10.1016/j.neuroimage.2009.04.041` (`HEALTHY`).
- **Nota de divergência auxiliar (`NEURON_*` em i18n/tools vs JS):** `NEURON_AXON_HILLOCK` e `NEURON_NODE_RANVIER` existem em `tools/generate_i18n_cache.py` (linhas `141` e `162`) e em `web/assets/i18n/*.json` (linhas `873` e `927`), enquanto `web/js/mozok-ontology.js` (`MOZOK_SCIENTIFIC_DOIS`) e `web/js/neural-microcosmos-3d.js` (linhas `112-266`; chaves nas linhas `164` e `215`) utilizam `NEURON_AXON` e `NEURON_RANVIER` (0 referências a `NEURON_AXON_HILLOCK` ou `NEURON_NODE_RANVIER` em `web/js/`).
- **Cobertura de testes automatizados:** nenhum arquivo em `tests/*.mjs` ou `tests/foundation_tests.rs` verifica paridade de DOIs entre `web/js/mozok-ontology.js` e `rust/mozok-atlas/src/ontology.rs` nem valida o comportamento do fallback em `web/js/mozok-app.js:751`.

---

## 3. Checklist da Lacuna #7

- [ ] **Decisão científica sobre os 4 DOIs presentes apenas em Rust:** Pedro decidir, para cada um dos 4 DOIs (`10.1038/s41586-021-03950-0`, `10.1126/science.adk4858`, `10.1126/science.1234098`, `10.1016/S1474-4422(09)70291-1`), entre: (a) incorporar/referenciar em `web/js/mozok-ontology.js` (como citação secundária ou nova entrada), (b) manter escopos distintos entre a semente Rust (`create_alpha_brain_seed`) e o atlas web (`MOZOK_ONTOLOGY`) com justificativa documentada, ou (c) convergir para uma fonte única de verdade (ex.: manifesto compartilhado JSON/TOML em etapa futura). — *Status: Pendente (Pedro).*
- [ ] **Política do fallback silencioso em `web/js/mozok-app.js:751`:** Pedro decidir se, quando `meta.doi`/`meta.citation` e `MOZOK_SCIENTIFIC_DOIS[meta.id]` estiverem ausentes, o app deve: (a) exibir estado explícito de referência ausente/pendente (alinhado ao dever de transparência da RFC 004), (b) sinalizar explicitamente que o DOI exibido é referência genérica de template MNI152, ou (c) manter o fallback atual com documentação explícita. — *Status: Pendente (Pedro).*
- [ ] **Política do fallback de patologia em `web/js/mozok-app.js:1413`:** definir o mesmo critério de explicitação/tratamento para chave de patologia ausente em `MOZOK_PATHOLOGY_DOIS[key] || MOZOK_PATHOLOGY_DOIS['HEALTHY']`. — *Status: Pendente (Pedro).*
- [ ] **Teste automatizado de cobertura/paridade (em PR futuro de código/testes):** após aprovação das políticas acima, decidir adicionar teste em `tests/*.mjs` garantindo que toda entrada renderizável em `MOZOK_ONTOLOGY`, `NEURON_PARTS_META` e `PATHOLOGY_PROFILES` possua DOI explícito e verificando o comportamento acordado de fallback/sincronia JS × Rust. — *Status: Pendente (depende de decisão de Pedro e PR futuro).*
- [ ] **Coordenação com a Lacuna #6 e a Lacuna #3:** alinhar qualquer sincronização de DOIs Rust × JS com a auditoria de licenças da Lacuna #6 (`docs/11-rust-license-metadata-checklist.md`, branch `209efac`) e com a decisão sobre `NEURON_AXON_HILLOCK` / `NEURON_NODE_RANVIER` na Lacuna #3 (PR #10, pendente). — *Status: Pendente.*

---

## 4. Critério de Fechamento da Lacuna #7

A **Lacuna #7** só poderá ser marcada como **fechada** em `docs/05-provenance-and-licenses-inventory.md` quando **todos** os critérios abaixo forem atendidos:

1. **Decisão explícita de Pedro registrada** para cada um dos 4 DOIs exclusivos do Rust (`ontology.rs:197,223,251,294`) quanto à sincronização ou separação documentada em relação a `web/js/mozok-ontology.js`.
2. **Política de fallback definida e aplicada** (em PR futuro dedicado, se houver alteração de código) para `web/js/mozok-app.js:751` e `web/js/mozok-app.js:1413`, eliminando substituições silenciosas não documentadas.
3. **Validação automatizada verde** (`node --test tests/*.mjs`, Night Auditor e CI Rust) confirmando a política escolhida.
4. **Inventário atualizado:** seção 5 e item #7 da seção 6 de `docs/05-provenance-and-licenses-inventory.md` atualizados com o commit/PR de fechamento.

> [!NOTE]
> Último item na ordem do inventário (`docs/05-provenance-and-licenses-inventory.md`, seção 6): **Lacuna #8 — Nota estrutural (`docs/AGENT_CONTEXT.md` como diretório contendo `docs/AGENT_CONTEXT.md/AGENT_CONTEXT.md`)**.
