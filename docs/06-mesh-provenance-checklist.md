<!--
[PT-BR] Checklist documental para fechamento da Lacuna #1 (malhas 3D MNI152 / BrainBrowser em web/data/*.bin.gz), derivada do inventário da Fase 1 (PR #6 / Issue #5). Sem código novo.
[EN-GB] Documentary checklist to close Gap #1 (MNI152 / BrainBrowser 3D meshes in web/data/*.bin.gz), derived from the Phase 1 inventory (PR #6 / Issue #5). No new code.
[AI-CTX] @llm-context Actionable provenance checklist for Gap #1 of docs/05-provenance-and-licenses-inventory.md. Strictly factual: no unverified URLs, DOIs, licenses, or upstream terms are assumed.
@llm-invariant Only repository-verified facts at base commit 063a98b are stated as confirmed. All external facts are explicitly marked as pending Pedro/external verification.
-->

# 06 — Checklist de Proveniência: Malhas 3D (`web/data/*.bin.gz`) — Lacuna #1

- **Escopo:** Checklist estritamente documental para fechamento da **Lacuna #1** do inventário de proveniência (`docs/05-provenance-and-licenses-inventory.md`, seções 1 e 6).
- **Referências:** Issue [#5](https://github.com/pedro-almeida/mozok/issues/5) e PR [#6](https://github.com/pedro-almeida/mozok/pull/6) (merge `063a98b`).
- **Commit-base analisado:** `063a98b` (`main`, pós-merge do PR #6).
- **Justificativa da ordem:** É o item **#1** na ordem e prioridade da seção 6 de `docs/05-provenance-and-licenses-inventory.md` e o primeiro conjunto de ativos (`web/data/`) ainda aberto. Nenhum PR aberto trata desta ou de outra lacuna de proveniência (o único PR aberto é o #1, `[ImgBot] Optimize images`).

> [!IMPORTANT]
> Este documento **não** altera código, sistemas, assets, dados, configuração ou publicação/deploy, e **não** declara licença upstream, URL, commit ou DOI que não esteja comprovado no repositório. Todo item dependente de fonte externa ou confirmação autoral está marcado como **Pendente**.

---

## 1. Ativos Cobertos (Estado Verificado em `063a98b`)

| Arquivo | Tamanho em disco (comprimido) | Tamanho desc. (ref. PR #6) | Magic / Estrutura (`mozok-mesh-loader.js`) | SHA-256 | Commit de entrada | Licença upstream no repo |
| --- | ---: | ---: | --- | --- | --- | --- |
| `web/data/brain-mesh-lod0.bin.gz` | 93.723 B | 129.097 B | `MBM0`, 6.531 vértices, 13.894 triângulos, `scale = 4747.826171875` | `900e78f41e39d60eac3d180c90849e12cc6d251e976561089de9c173f089c958` | `9c930c2` | **Ausente** |
| `web/data/brain-mesh-full.verts.bin.gz` | 559.158 B | 573.480 B | `MBMV`, 81.924 vértices, `scale = 4747.826171875` | `6fa993ee79882a8e6851e22678a0f7aa47f5fca7e6ac256a6130afccd038bcd7` | `9c930c2` | **Ausente** |
| `web/data/brain-mesh-full.indices.bin.gz` | 603.887 B | 1.966.088 B | `MBMI`, 163.840 triângulos (delta-encoded) | `a795a8917c3d7f92b5b8ab439151b1f8a832ee6e63417fca143c3f11f4f75374` | `9c930c2` | **Ausente** |

**Fatos comprovados no repositório:**
- O carregador `web/js/mozok-mesh-loader.js` decodifica `MBM0` (`decodeMBM0`), `MBMV` (`decodeMBMV`) e `MBMI` (`decodeMBMI`).
- Os diretórios `datasets/` e `models/` contêm apenas `.gitkeep`.
- O diretório `tools/` **não** contém script de geração ou conversão para `brain-mesh-*.bin.gz` (contém apenas `gemini_tts_bridge.py`, `generate_audio_mp3_cache.py`, `generate_i18n_cache.py`, `install_mozok_icons.py`, `night_auditor_buttons.py` e `resynthesize_cyber_intro_and_semver.py`).
- Textos no repositório atribuem a superfície a `McGill BrainBrowser` / `MNI152` (81.924 vértices / 163.840 triângulos): `README.md:33,84`, `web/js/cns-anatomy-3d.js:4,8,185,260`, `web/js/mozok-i18n.js:339,546,753,960,1167` e `web/js/mozok-app.js:1765,1775`.
- O DOI `10.1016/j.neuroimage.2009.04.041` (Fonov, V. et al., *NeuroImage* 54, 313–327, 2011) consta no repositório para `HEALTHY` (`docs/05-provenance-and-licenses-inventory.md`, seção 5.3), mas **não** há comprovação no repositório de que os binários em `web/data/` derivam diretamente dessa publicação específica.
- A licença declarada do repositório é `Apache-2.0` (`LICENSE`), sem arquivo de licença separado para `web/data/`.

---

## 2. Checklist da Lacuna #1

### 2.1 Origem exata e linhagem upstream
- [ ] **O que falta comprovar/obter:** Identificar o arquivo-fonte bruto original de onde foram extraídos os 81.924 vértices e 163.840 triângulos, a versão/commit/tag upstream e a URL canônica da fonte (ex.: se proveniente de malha de exemplo do BrainBrowser, superfície CIVET, template ICBM 2009c ou outra). — *Status: Pendente (fonte externa / Pedro).*
- [ ] **Evidências aceitas:** URL oficial do repositório/portal upstream com commit/release fixo, nome exato do arquivo de entrada, hash SHA-256 do arquivo bruto original (quando verificável) e registro da citação/DOI primário aplicável **à superfície** (não apenas ao template volumétrico).
- [ ] **Responsável / decisão necessária:** Pedro confirmar a origem real usada no commit `9c930c2` (ou indicar onde o arquivo-fonte foi obtido).

### 2.2 Licença upstream e compatibilidade com `Apache-2.0`
- [ ] **O que falta comprovar/obter:** Texto literal ou identificador SPDX oficial da licença/termos de redistribuição do ativo upstream (incluindo exigências de atribuição, *share-alike*, restrição não comercial ou aviso de copyright). — *Status: Pendente (fonte externa / Pedro).*
- [ ] **Evidências aceitas:** Cópia ou link permanente para o arquivo `LICENSE` / página oficial de termos do upstream **na versão/commit correspondente**, acompanhado de análise de compatibilidade com a redistribuição dentro de repositório `Apache-2.0` (`LICENSE`).
- [ ] **Responsável / decisão necessária:** Pedro (com revisão documental Gemini/auditoria) decidir entre: (a) manter os binários com atribuição/aviso em arquivo de terceiros futuro, (b) isolar/baixar em tempo de build fora do Git se houver restrição, ou (c) substituir por superfície com licença aberta comprovada.

### 2.3 Processo de conversão e reprodutibilidade (`MBM0`, `MBMV`, `MBMI`)
- [ ] **O que falta comprovar/obter:** Documentar (ou registrar ausência irrecuperável) o procedimento/script que gerou `brain-mesh-lod0.bin.gz`, `brain-mesh-full.verts.bin.gz` e `brain-mesh-full.indices.bin.gz` a partir do arquivo bruto, incluindo parâmetros de quantização (`scale = 4747.826171875`), codificação de sulco/giro (`gyrus` uint8), delta-encoding de índices (`MBMI`) e decimação do LOD0 (6.531 vértices / 13.894 triângulos). — *Status: Pendente (Pedro).*
- [ ] **Evidências aceitas:** Script/ferramenta versionado (em PR separado de código/tooling) ou nota documental explícita com parâmetros exatos, versão da ferramenta usada e checksums antes/depois que permitam auditar a transformação.
- [ ] **Responsável / decisão necessária:** Pedro decidir se o script original será adicionado posteriormente ao repositório ou se os binários serão regenerados de forma reprodutível a partir da fonte verificada.

### 2.4 Metadados obrigatórios de proveniência (`docs/04-biological-provenance.md`)
- [ ] **O que falta comprovar/obter:** Preencher os 6 campos exigidos por `docs/04-biological-provenance.md` (seção 2) para o conjunto de malhas `web/data/*.bin.gz`:
  - `doi` — *Pendente (confirmar se o DOI da superfície é `10.1016/j.neuroimage.2009.04.041` ou outro)*
  - `authors` — *Pendente*
  - `publication_year` — *Pendente*
  - `specimen_context` (ex.: template populacional/post-mortem, resolução, técnica) — *Pendente*
  - `curator_verification` (atestação/assinatura de validação científica) — *Pendente*
  - `license` (licença real verificada) — *Pendente*
- [ ] **Evidências aceitas:** Registro factual preenchido em documentação ou manifesto de proveniência aprovado (em PR futuro), com cada campo sustentado por fonte primária verificável.
- [ ] **Responsável / decisão necessária:** Pedro aprovar o preenchimento final e designar a verificação científica (`curator_verification`).

### 2.5 Alinhamento das referências textuais no repositório (somente após validação)
- [ ] **O que falta comprovar/obter:** Conferir se a atribuição exibida hoje como `McGill BrainBrowser` / `MNI152` em `README.md:33,84`, `web/js/cns-anatomy-3d.js`, `web/js/mozok-i18n.js` e `web/js/mozok-app.js` corresponde exatamente à fonte e aos créditos exigidos pela licença upstream. — *Status: Pendente (depende dos itens 2.1 e 2.2).*
- [ ] **Evidências aceitas:** Comparação linha a linha entre o texto exigido pelo aviso de atribuição upstream e as strings atuais do repositório.
- [ ] **Responsável / decisão necessária:** Pedro autorizar, em PR futuro de execução (fora deste PR documental), eventual ajuste de textos/atribuições ou adição de aviso de terceiros.

---

## 3. Critério de Fechamento da Lacuna #1

A **Lacuna #1** só poderá ser marcada como **fechada** em `docs/05-provenance-and-licenses-inventory.md` quando **todos** os critérios abaixo forem atendidos:

1. **Origem inequívoca:** URL/commit/release upstream e arquivo-fonte bruto identificados e verificáveis, com DOI/citação primária correta da superfície (sem inferência).
2. **Licença comprovada:** Texto/identificador oficial de licença upstream arquivado ou referenciado com link permanente, e compatibilidade com `Apache-2.0` decidida explicitamente por Pedro.
3. **Transformação rastreável:** Procedimento de conversão para `MBM0`, `MBMV` e `MBMI` documentado (ou decisão formal de regeneração/substituição registrada).
4. **Esquema RFC 004 completo:** Os 6 campos de `docs/04-biological-provenance.md` (`doi`, `authors`, `publication_year`, `specimen_context`, `curator_verification`, `license`) preenchidos sem marcadores pendentes.
5. **Decisão de atribuição/redistribuição registrada:** Se mantidos os arquivos em `web/data/`, créditos e avisos exigidos pelo upstream definidos para inclusão no repositório.

> [!NOTE]
> Após o fechamento (ou bloqueio aguardando insumos externos de Pedro) da Lacuna #1, a próxima lacuna na ordem do inventário (`docs/05-provenance-and-licenses-inventory.md`, seção 6) é a **Lacuna #2 — Ícones raster (`assets/icon.{ico,png}`, `web/assets/*.png`, `web/favicon.ico`)**.
