<!--
[PT-BR] Checklist documental para fechamento da Lacuna #5 (bibliotecas de terceiros em web/js/vendor/), derivada do inventário da Fase 1 (PR #6 / Issue #5). Sem código novo.
[EN-GB] Documentary checklist to close Gap #5 (third-party libraries in web/js/vendor/), derived from the Phase 1 inventory (PR #6 / Issue #5). No new code.
[AI-CTX] @llm-context Actionable provenance and licensing checklist for Gap #5 of docs/05-provenance-and-licenses-inventory.md. Strictly factual: only repository-verified hashes, sizes, headers, commits, and references at base commit e571e05 are stated. Do not infer unverified licenses, versions, DOIs, providers, voices, or consent.
@llm-invariant Only repository-verified facts at base commit e571e05 are stated as confirmed. In particular, web/js/vendor/OrbitControls.js has no license/copyright/version header in the file and must remain pending upstream verification without inference.
-->

# 10 — Checklist de Proveniência e Licenças: Terceiros (`web/js/vendor/`) — Lacuna #5

- **Escopo:** Checklist estritamente documental para fechamento da **Lacuna #5** do inventário de proveniência (`docs/05-provenance-and-licenses-inventory.md`, seções 4 e 6).
- **Referências:** Issue [#5](https://github.com/pedro-almeida/mozok/issues/5), PR [#6](https://github.com/pedro-almeida/mozok/pull/6) (merge `063a98b`), PR [#7](https://github.com/pedro-almeida/mozok/pull/7) (Lacuna #1, merge `5f2f270`), PR [#9](https://github.com/pedro-almeida/mozok/pull/9) (Lacuna #2, merge `e571e05`), PR [#10](https://github.com/pedro-almeida/mozok/pull/10) (Lacuna #3, aberto/pendente, `08`) e branch `docs/issue-5-gap-4-audio-cache-hygiene-checklist` (Lacuna #4, commit `38ca543`, PR pendente, `09`).
- **Commit-base auditado:** `e571e05` (`origin/main`, pós-merge do PR #9).
- **Justificativa da ordem:** É o item **#5** na seção 6 de `docs/05-provenance-and-licenses-inventory.md`, imediatamente após as Lacunas #1 e #2 (mescladas em `main`), a Lacuna #3 (PR #10 aberto/pendente, `08`) e a Lacuna #4 (branch enviada em `38ca543`, `09`).

> [!IMPORTANT]
> Este documento **não** altera código de aplicação, bibliotecas em `web/js/vendor/`, arquivos de licença/aviso (`LICENSE`, `NOTICE`, `THIRD_PARTY_NOTICES.md`), binários ou configurações de publicação/deploy, e **não** presume licenças, versões, DOIs, provedores, vozes ou consentimentos não comprovados no repositório. Toda verificação externa ou decisão autoral está marcada explicitamente como **Pendente**.

---

## 1. Arquivos Versionados em `web/js/vendor/` (Estado Verificado em `e571e05`)

| Arquivo | Tamanho (blob) | SHA-256 | Blob Git | Commit de entrada | Metadados embutidos verificados no arquivo | Status |
| --- | ---: | --- | --- | --- | --- | --- |
| `web/js/vendor/three.min.js` | 603.445 B | `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2` | `b14f47c` | `c9179fd` (2026-10-23) | Cabeçalho (linhas 1–5): `@license`, `Copyright 2010-2021 Three.js Authors`, `SPDX-License-Identifier: MIT`; revisão na linha 6: `const e="128"` exportada como `t.REVISION=e` | Licença explícita no arquivo; falta `NOTICE` / `THIRD_PARTY_NOTICES.md` e confirmação de checksum upstream |
| `web/js/vendor/OrbitControls.js` | 26.375 B (1.045 linhas) | `02bb4ade710f3e607329e37a21f098bc3ac70eb6e33daf8a65e79f4db785e7b2` | `0873097` | `c9179fd` (2026-10-23) | **Nenhum cabeçalho** de copyright, licença, SPDX, autor, revisão, versão ou URL nas 1.045 linhas; exporta `THREE.MapControls` e `THREE.OrbitControls` (linhas 1042–1043) | **Lacuna aberta** (origem, versão e licença não comprovadas no arquivo) |

**Fatos estruturais verificados na raiz em `e571e05`:**
- O único arquivo de licença na raiz do repositório é `LICENSE` (`Apache-2.0`); **não** há arquivo `NOTICE`, `THIRD_PARTY_NOTICES.md` nem cópia integral do texto da licença MIT no repositório.
- Ambos os arquivos em `web/js/vendor/` possuem exatamente **1** commit no histórico de `origin/main` (`c9179fd`, 2026-10-23, sem alterações posteriores).

---

## 2. Referências Verificadas no Repositório (`e571e05`)

### 2.1 Carregamento em runtime e fallbacks CDN (`web/index.html`)
- `web/index.html:618`:
  `<script defer src="./js/vendor/three.min.js" onerror="this.onerror=null;this.src='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'"></script>`
- `web/index.html:619`:
  `<script defer src="./js/vendor/OrbitControls.js" onerror="this.onerror=null;this.src='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'"></script>`
- **Observações factuais:**
  - Nenhuma das duas tags `<script>` declara atributo `integrity` (Subresource Integrity — SRI) para os fallbacks CDN.
  - A URL de fallback em `web/index.html:619` (`three@0.128.0/examples/js/controls/OrbitControls.js`) é uma referência operacional no HTML e **não** comprova, por si só, a origem exata, versão ou licença do arquivo versionado `web/js/vendor/OrbitControls.js`.

### 2.2 Cache offline, uso em código e governança de auditoria
- `web/sw.js:17-18`: lista `./js/vendor/three.min.js` e `./js/vendor/OrbitControls.js` em `CORE_ASSETS`.
- `web/js/mozok-app.js:1725`: instancia `new global.THREE.OrbitControls(camera, renderer.domElement)`.
- `.gitattributes:7`: marca `web/js/vendor/** linguist-vendored=true`.
- `tools/night_auditor_buttons.py:164` (laço das linhas `160-169`): exclui `web/js/vendor/` da varredura de referências locais proibidas.
- `tests/mozok_assertions.mjs:35` (função `collectWebTextFiles`, linhas `28-45`): exclui `web/js/vendor` da coleta de arquivos de texto web.

---

## 3. Checklist da Lacuna #5

- [ ] **Verificação upstream de `web/js/vendor/three.min.js`:** confirmar URL/tag/commit oficial upstream da revisão `128` (`Three.js`), verificar correspondência do SHA-256 (`9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2`) com o artefato oficial e registrar a cópia integral do aviso de copyright e texto da licença MIT. — *Status: Pendente (verificação externa / Pedro).*
- [ ] **Origem, versão e licença de `web/js/vendor/OrbitControls.js`:** identificar o arquivo-fonte upstream exato (URL, tag/commit), comparar o SHA-256 (`02bb4ade710f3e607329e37a21f098bc3ac70eb6e33daf8a65e79f4db785e7b2`) contra o artefato oficial e confirmar copyright e licença aplicáveis sem inferência a partir de `web/index.html:619`. — *Status: Pendente (verificação externa / Pedro).*
- [ ] **Criação de `NOTICE` / `THIRD_PARTY_NOTICES.md` (em PR futuro):** Pedro aprovar formato e localização do arquivo consolidado de avisos de terceiros cobrindo `web/js/vendor/three.min.js` (copyright `2010-2021 Three.js Authors`, texto integral MIT) e `web/js/vendor/OrbitControls.js` (após confirmação do item anterior), documentando a compatibilidade com `LICENSE` (`Apache-2.0`). — *Status: Pendente (Pedro).*
- [ ] **Cabeçalho de `web/js/vendor/OrbitControls.js`:** decidir em PR futuro se o arquivo será preservado como está com registro em `NOTICE` / `THIRD_PARTY_NOTICES.md` ou substituído por cópia oficial upstream verificada com cabeçalho/proveniência documentada. — *Status: Pendente (Pedro).*
- [ ] **Política dos fallbacks CDN (`web/index.html:618-619`):** decidir em PR futuro se os fallbacks `cdnjs.cloudflare.com` e `cdn.jsdelivr.net` serão mantidos, endurecidos com verificação de integridade ou removidos em favor de ativos exclusivamente locais. — *Status: Pendente (Pedro).*
- [ ] **Fronteira de escopo de terceiros:** decidir se o futuro `NOTICE` / `THIRD_PARTY_NOTICES.md` cobrirá inicialmente apenas `web/js/vendor/` ou também será estendido posteriormente para dependências Rust (`Cargo.toml` / `rust/*/Cargo.toml`) em trilha separada. — *Status: Pendente (Pedro).*

---

## 4. Critério de Fechamento da Lacuna #5

A **Lacuna #5** só poderá ser marcada como **fechada** em `docs/05-provenance-and-licenses-inventory.md` quando **todos** os critérios abaixo forem atendidos:

1. **Checksum e origem upstream confirmados** para `web/js/vendor/three.min.js` e `web/js/vendor/OrbitControls.js` (URL/tag/commit exatos, sem inferência).
2. **Licença e copyright comprovados** para `web/js/vendor/OrbitControls.js` (e texto integral MIT preservado para `three.min.js`), com compatibilidade com `Apache-2.0` decidida por Pedro.
3. **Arquivo de avisos consolidado publicado** (`NOTICE` e/ou `THIRD_PARTY_NOTICES.md`) em PR futuro aprovado por Pedro.
4. **Decisão sobre fallbacks CDN registrada** para `web/index.html:618-619`.
5. **Inventário atualizado:** seção 4 e item #5 da seção 6 de `docs/05-provenance-and-licenses-inventory.md` atualizados com o commit/PR de fechamento.

> [!NOTE]
> Próxima lacuna na ordem do inventário (`docs/05-provenance-and-licenses-inventory.md`, seção 6): **Lacuna #6 — Metadados de licença em `rust/mozok-atlas/src/ontology.rs` (5 atribuições hardcoded `license: "CC-BY-4.0"`)**.
