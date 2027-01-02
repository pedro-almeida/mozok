<!--
[PT-BR] Checklist documental para fechamento da Lacuna #6 (metadados de licença hardcoded em rust/mozok-atlas/src/ontology.rs), derivada do inventário da Fase 1 (PR #6 / Issue #5). Sem código novo.
[EN-GB] Documentary checklist to close Gap #6 (hardcoded license metadata in rust/mozok-atlas/src/ontology.rs), derived from the Phase 1 inventory (PR #6 / Issue #5). No new code.
[AI-CTX] @llm-context Actionable provenance and licensing checklist for Gap #6 of docs/05-provenance-and-licenses-inventory.md. Strictly factual: only repository-verified hashes, blobs, commits, struct fields, and line references at base commit e571e05 are stated. Do not infer publisher, article, or dataset licenses.
@llm-invariant Only repository-verified facts at base commit e571e05 are stated as confirmed. All 5 hardcoded "CC-BY-4.0" strings in rust/mozok-atlas/src/ontology.rs and the fixture in tests/foundation_tests.rs remain unverified against upstream publisher/dataset terms and are explicitly marked pending.
-->

# 11 — Checklist de Metadados de Licença em Rust (`rust/mozok-atlas/src/ontology.rs`) — Lacuna #6

- **Escopo:** Checklist estritamente documental para fechamento da **Lacuna #6** do inventário de proveniência (`docs/05-provenance-and-licenses-inventory.md`, seções 5.4 e 6).
- **Referências:** Issue [#5](https://github.com/pedro-almeida/mozok/issues/5), PR [#6](https://github.com/pedro-almeida/mozok/pull/6) (merge `063a98b`), PR [#7](https://github.com/pedro-almeida/mozok/pull/7) (Lacuna #1, merge `5f2f270`), PR [#9](https://github.com/pedro-almeida/mozok/pull/9) (Lacuna #2, merge `e571e05`), PR [#10](https://github.com/pedro-almeida/mozok/pull/10) (Lacuna #3, aberto/pendente, `08`), PR [#11](https://github.com/pedro-almeida/mozok/pull/11) (Lacuna #4, aberto/pendente, `09`) e branch `docs/issue-5-gap-5-vendor-provenance-checklist` (Lacuna #5, commit `1d76dc1`, PR pendente, `10`).
- **Commit-base auditado:** `e571e05` (`origin/main`, pós-merge do PR #9).
- **Justificativa da ordem:** É o item **#6** na seção 6 de `docs/05-provenance-and-licenses-inventory.md`, imediatamente após as Lacunas #1 e #2 (mescladas em `main`), as Lacunas #3 e #4 (PRs #10 e #11 abertos/pendentes) e a Lacuna #5 (branch `1d76dc1` enviada).

> [!IMPORTANT]
> Este documento **não** altera código Rust, testes, structs, assets, binários ou configurações de publicação/deploy, e **não** declara ou infere a licença real de nenhum artigo científico, editora ou conjunto de dados listado abaixo. Toda verificação de termos editoriais/dados e qualquer decisão de refatoração futura estão marcadas explicitamente como **Pendente**.

---

## 1. Arquivos Rust Auditados (Estado Verificado em `e571e05`)

| Arquivo | Tamanho (blob) | SHA-256 | Blob Git | Papel na Lacuna #6 |
| --- | ---: | --- | --- | --- |
| `rust/mozok-atlas/src/ontology.rs` | 10.504 B | `103fb47196dfb2ba1552fdcbef7e1ef6f5f3f0216272addc3b348c5c3ffe10ee` | `830f714` | Contém os **5** blocos `ScientificProvenance` com `license: "CC-BY-4.0".into()` hardcoded em `OntologyTree::create_alpha_brain_seed()` (linhas `66-307`) |
| `rust/mozok-core/src/dataset.rs` | 3.221 B | `863dd644280d2b15248ecc60d7520d5ce6c7f0b58249b14a432a3085efd05f49` | `e2cfffe` | Define `pub struct ScientificProvenance` (linhas `34-49`) com `pub license: String` obrigatório (linhas `43-44`) |

---

## 2. Inventário das 5 Atribuições Hardcoded `license: "CC-BY-4.0"` em `rust/mozok-atlas/src/ontology.rs`

Em `OntologyTree::create_alpha_brain_seed()` (`rust/mozok-atlas/src/ontology.rs:66-307`), há **12** regiões anatômicas (`ID 1` a `ID 12`). **5** possuem `.with_provenance(ScientificProvenance { ... })`, todas com `license: "CC-BY-4.0".into()` e `is_peer_reviewed: true`:

| ID / Sigla | Região declarada no código | Bloco (`ontology.rs`) | Linha `doi` | DOI registrado no código | Linha `license` | Autores / Ano declarados | Commit do bloco (`git blame`) | Licença real (artigo vs dataset) |
| --- | --- | --- | ---: | --- | ---: | --- | --- | --- |
| `1` / `WB` | Whole Human Brain (Мозок) | `83-93` | `84` | `10.1016/j.neuroimage.2009.04.041` | `90` | Fonov et al. (ICBM / MNI Consortium), `2011` | `85b8359` (2026-10-28) | **Pendente** |
| `8` / `BETZ` | Giant Pyramidal Cell of Betz (Volodymyr Bets, Kyiv 1874) | `196-205` | `197` | `10.1038/s41586-021-03950-0` | `202` | BRAIN Initiative Cell Census Network (BICCN), `2021` | `8f95ff4` (2026-10-21) | **Pendente** |
| `9` / `SYN-M1` | Corticospinal Glutamatergic Synapse | `222-233` | `223` | `10.1126/science.adk4858` | `229` | Shapson-Coe et al. (Harvard / Google Connectomics), `2024` | `85b8359` (2026-10-28) | **Pendente** |
| `10` / `VENT-LAT` | Lateral Ventricles & Choroid Plexus (CSF) | `250-260` | `251` | `10.1126/science.1234098` | `256` | Nedergaard et al. (Glymphatic System Discovery), `2013` | `1905220` (2026-10-21) | **Pendente** |
| `12` / `PULV` | Pulvinar & Medial Thalamus (CJD Target) | `293-303` | `294` | `10.1016/S1474-4422(09)70291-1` | `299` | Zerr et al. (European CJD Surveillance Consortium), `2009` | `1905220` (2026-10-21) | **Pendente** |

**Fatos adicionais verificados no repositório (`e571e05`):**
- **7 nós sem `.with_provenance(...)` (`provenance: None`) em `create_alpha_brain_seed()`:** `ID 2` (`FL`, linhas `96-105`), `ID 3` (`TL`, linhas `107-116`), `ID 4` (`PrG`, linhas `118-132`), `ID 5` (`HIP`, linhas `134-148`), `ID 6` (`SNc`, linhas `150-164`), `ID 7` (`L5-M1`, linhas `166-180`) e `ID 11` (`AQUEDUCT`, linhas `263-277`).
- **Tipo estrutural em `rust/mozok-core/src/dataset.rs:34-49`:** `ScientificProvenance` declara `pub doi: Option<String>` (linha `36`), mas exige `pub license: String` não opcional (linhas `43-44`), sem tipo dedicado para distinguir licença de publicação bibliográfica, licença de dataset redistribuído ou estado ainda não verificado.
- **Diferença em relação ao esquema RFC 004 (`docs/04-biological-provenance.md:6-13`):** RFC 004 lista `publication_year` e `curator_verification` (linhas `10` e `12`), enquanto `ScientificProvenance` em `rust/mozok-core/src/dataset.rs:34-49` usa `year: u16` (linha `40`), `citation: String` (linha `42`) e `is_peer_reviewed: bool` (linha `48`), sem campo `curator_verification`.
- **Fixture de teste relacionada (`tests/foundation_tests.rs`):**
  - `test_scientific_provenance_and_multi_system_dataset` (linhas `113-148`) instancia `ScientificProvenance` com `doi: Some("10.1038/s41586-021-03950-0".into())` (linha `119`) e `license: "CC-BY-4.0".into()` (linha `123`), mas **não** faz `assert` sobre o campo `license` (valida apenas `system_kind`, `is_peer_reviewed` e `doi` nas linhas `142-147`).
  - `test_alpha_seed_ontology_and_logarithmic_camera` (linhas `150-227`) valida `tree.len() == 12` (linha `153`), `prov.doi` (`10.1038/s41586-021-03950-0`, linha `170`) e `prov.is_peer_reviewed` (linha `171`), sem validar `prov.license`.
- **Presença dos 5 DOIs fora de `ontology.rs`:** apenas `10.1016/j.neuroimage.2009.04.041` aparece em `web/js/mozok-ontology.js:713` (`MOZOK_PATHOLOGY_DOIS.HEALTHY`), `web/js/mozok-app.js:751` (fallback) e `web/index.html:337`; os outros 4 DOIs não estão presentes em `web/js/mozok-ontology.js` (tema específico da Lacuna #7).

---

## 3. Checklist da Lacuna #6

- [ ] **Auditoria individual dos 5 registros bibliográficos/datasets:** verificar nas páginas oficiais dos DOIs/editores (e, quando aplicável, nas páginas oficiais dos templates/datasets associados) a licença real de cada item, separando claramente **direitos autorais da publicação bibliográfica** versus **licença de uso/redistribuição do dado ou template**:
  - `10.1016/j.neuroimage.2009.04.041` (ID `1` / `WB`, `ontology.rs:84,90`) — *Status: Pendente (verificação externa / Pedro).*
  - `10.1038/s41586-021-03950-0` (ID `8` / `BETZ`, `ontology.rs:197,202`) — *Status: Pendente (verificação externa / Pedro).*
  - `10.1126/science.adk4858` (ID `9` / `SYN-M1`, `ontology.rs:223,229`) — *Status: Pendente (verificação externa / Pedro).*
  - `10.1126/science.1234098` (ID `10` / `VENT-LAT`, `ontology.rs:251,256`) — *Status: Pendente (verificação externa / Pedro).*
  - `10.1016/S1474-4422(09)70291-1` (ID `12` / `PULV`, `ontology.rs:294,299`) — *Status: Pendente (verificação externa / Pedro).*
- [ ] **Distinção semântica entre citação bibliográfica e licença de dataset em `ScientificProvenance` (`rust/mozok-core/src/dataset.rs:34-49`):** decidir em PR futuro de código se `license` passará a `Option<String>` (ou enum/campo separado `dataset_license` vs `citation_only`) para evitar atribuir `"CC-BY-4.0"` a registros que representam apenas citação científica sem redistribuição de arquivo/dataset. — *Status: Pendente (Pedro).*
- [ ] **Alinhamento de esquema com RFC 004 (`docs/04-biological-provenance.md:6-13`):** decidir se `curator_verification` será adicionado a `ScientificProvenance` ou se RFC 004 será ajustada para refletir os campos reais do struct (`year`, `citation`, `is_peer_reviewed`). — *Status: Pendente (Pedro).*
- [ ] **Correção dos 5 valores em `rust/mozok-atlas/src/ontology.rs` e fixture em `tests/foundation_tests.rs:123`:** após aprovação dos itens acima, atualizar em PR futuro de código as 5 strings `license` em `ontology.rs` (linhas `90`, `202`, `229`, `256`, `299`) e revisar a fixture em `tests/foundation_tests.rs:123`, executando `cargo test` em ambiente com crates em cache / CI. — *Status: Pendente (depende de decisão de Pedro e PR futuro).*
- [ ] **Escopo dos 7 nós sem proveniência (`provenance: None`):** registrar se os 7 nós sem `.with_provenance(...)` em `create_alpha_brain_seed()` (`IDs 2, 3, 4, 5, 6, 7, 11`) permanecerão com `None` na semente Alpha ou receberão referências auditadas em etapa posterior. — *Status: Pendente (Pedro).*

---

## 4. Critério de Fechamento da Lacuna #6

A **Lacuna #6** só poderá ser marcada como **fechada** em `docs/05-provenance-and-licenses-inventory.md` quando **todos** os critérios abaixo forem atendidos:

1. **Verificação primária concluída** para os 5 DOIs em `rust/mozok-atlas/src/ontology.rs`, distinguindo licença do artigo bibliográfico versus licença de eventual dataset/template referenciado (sem inferência).
2. **Decisão de modelagem registrada por Pedro** sobre `ScientificProvenance.license` em `rust/mozok-core/src/dataset.rs` (ex.: `Option<String>`, separação de citação vs dataset) e alinhamento com `docs/04-biological-provenance.md`.
3. **Código e testes atualizados em PR futuro dedicado**, eliminando qualquer afirmação `"CC-BY-4.0"` não comprovada em `rust/mozok-atlas/src/ontology.rs` e `tests/foundation_tests.rs`, com CI Rust verde (`ubuntu-latest` e `windows-latest`).
4. **Inventário atualizado:** seção 5.4 e item #6 da seção 6 de `docs/05-provenance-and-licenses-inventory.md` atualizados com o commit/PR de fechamento.

> [!NOTE]
> Próxima lacuna na ordem do inventário (`docs/05-provenance-and-licenses-inventory.md`, seção 6): **Lacuna #7 — Sincronia JS × Rust (4 DOIs presentes apenas em Rust e fallback silencioso em `web/js/mozok-app.js:751`)**.
