<!--
[PT-BR] Checklist documental para fechamento da Lacuna #2 (ícones raster em assets/ e web/assets/), derivada do inventário da Fase 1 (PR #6 / Issue #5) e vinculada à Issue #8. Sem código novo.
[EN-GB] Documentary checklist to close Gap #2 (raster icons in assets/ and web/assets/), derived from the Phase 1 inventory (PR #6 / Issue #5) and linked to Issue #8. No new code.
[AI-CTX] @llm-context Actionable provenance checklist for Gap #2 of docs/05-provenance-and-licenses-inventory.md. Strictly factual: no unverified licenses, prompts, or upstream terms are assumed.
@llm-invariant Only repository-verified facts at base commit 5f2f270 are stated as confirmed. All external facts are explicitly marked as pending Pedro verification.
-->

# 07 — Checklist de Proveniência: Ícones Raster (`assets/`, `web/assets/`, `web/favicon.ico`) — Lacuna #2

- **Escopo:** Checklist estritamente documental para fechamento da **Lacuna #2** do inventário de proveniência (`docs/05-provenance-and-licenses-inventory.md`, seções 2 e 6).
- **Referências:** Issue [#8](https://github.com/pedro-almeida/mozok/issues/8), Issue [#5](https://github.com/pedro-almeida/mozok/issues/5), PR [#6](https://github.com/pedro-almeida/mozok/pull/6) e PR [#7](https://github.com/pedro-almeida/mozok/pull/7).
- **Commit-base analisado:** `5f2f270` (`main`, pós-merge do PR #7).
- **Justificativa da ordem:** É o item **#2** na ordem da seção 6 de `docs/05-provenance-and-licenses-inventory.md` e a próxima lacuna após o checklist da Lacuna #1 (`docs/06-mesh-provenance-checklist.md`).

> [!IMPORTANT]
> Este documento **não** altera código de aplicação, assets, dados, dependências ou configurações de build, e **não** presume termos de uso ou licenças não comprovadas no repositório. Itens dependentes de fonte externa ou confirmação autoral estão marcados como **Pendente**.

---

## 1. Ativos Cobertos (Estado Verificado em `5f2f270`)

| Arquivo | Tamanho em disco | SHA-256 | Commit de entrada | Origem declarada no repo | Licença no repo |
| --- | ---: | --- | --- | --- | --- |
| `assets/icon.ico` | 142.809 B | `6af9c22732d7f82046469c40128eddf53b8dec41c9912e7095287b6838df0a22` | `654a699` | `tools/install_mozok_icons.py` | **Ausente** |
| `assets/icon.png` | 372.423 B | `e09d6120bf7f00889d11f1c142407565dfecd109c6f2dbbd05e59e1d29566660` | `654a699` | `tools/install_mozok_icons.py` (idêntico a `web/assets/icon-512.png`) | **Ausente** |
| `web/assets/icon-512.png` | 372.423 B | `e09d6120bf7f00889d11f1c142407565dfecd109c6f2dbbd05e59e1d29566660` | `654a699` | `tools/install_mozok_icons.py` (mesmo hash de `assets/icon.png`) | **Ausente** |
| `web/assets/icon-192.png` | 56.594 B | `c7537635d9ca4718ca5f694daa9a0dd7f6ef68b434081d736141a86e0ee68b70` | `654a699` | `tools/install_mozok_icons.py` | **Ausente** |
| `web/assets/apple-touch-icon.png` | 49.906 B | `d851c68555b79cbc3f628c43c9ac01dc340a7f132fa952e1fd986c9e242a51ee` | `654a699` | `tools/install_mozok_icons.py` | **Ausente** |
| `web/assets/social-preview.png` | 519.667 B | `5f837e56b43e04f3b98136434b3f9b1650d712fa065269dc3ce1d25b711ab107` | `9c930c2` | `create_social_preview` em `tools/install_mozok_icons.py` | **Ausente** |
| `web/favicon.ico` | 10.848 B | `6b5504b02d43eecd30e3e07ddfa7a6cc6f8f4f0d9b21675549b1f4f8134a57f6` | `654a699` | `tools/install_mozok_icons.py` | **Ausente** |

**Ativo relacionado (controle de autoria):**
- `assets/icon.svg` — 969 B, SHA-256 `2a990dd22ee37e4ba09333998e394f8b4c605c89cffb21710d30cf806a0620a9`, commit `654a699` (SVG vetorial próprio no repo, sem cabeçalho de licença individual).

**Evidência principal no repositório:**
- `tools/install_mozok_icons.py:11` referencia caminho local externo:
  `PRIMARY_ICON_SOURCE = r"E:\OneDrive\Downloads\Gemini_Generated_Image_bdp3mcbdp3mcbdp3.jpeg"`

---

## 2. Checklist da Lacuna #2

- [ ] **Origem:** confirmar se os 7 arquivos raster derivam de `Gemini_Generated_Image_bdp3mcbdp3mcbdp3.jpeg` (ou registrar a fonte real) e documentar data, modelo e contexto/prompt de geração. — *Status: Pendente (Pedro).*
- [ ] **Licença:** registrar os termos de uso da plataforma geradora (Google Gemini) aplicáveis na época da geração e confirmar compatibilidade com redistribuição sob `Apache-2.0` (`LICENSE`), ou decidir substituição. — *Status: Pendente (Pedro / revisão).*
- [ ] **Atribuição:** definir se há aviso de atribuição/origem exigido e o local de registro (ex.: `NOTICE` ou documentação). — *Status: Pendente.*
- [ ] **Hashes/Versões:** registrar o SHA-256 da imagem mestre original (quando disponível) e confirmar correspondência com os 7 hashes derivados acima. — *Status: Pendente (Pedro).*
- [ ] **Rastreabilidade:** decidir entre preservar/referenciar a fonte mestre de forma reproduzível ou regenerar os ícones a partir de ativo versionado no repo (`assets/icon.svg` ou `create_procedural_brain_icon` em `tools/install_mozok_icons.py`). — *Status: Pendente (Pedro).*
- [ ] **Autoria de `assets/icon.svg`:** confirmar autoria própria para cobertura explícita sob `Apache-2.0`. — *Status: Pendente (Pedro).*

---

## 3. Critério de Fechamento da Lacuna #2

A **Lacuna #2** só poderá ser marcada como **fechada** em `docs/05-provenance-and-licenses-inventory.md` quando todos os itens da seção 2 forem resolvidos e validados, com decisão explícita de Pedro sobre manter, atribuir ou substituir os arquivos raster.

> [!NOTE]
> Próxima lacuna na ordem do inventário (`docs/05-provenance-and-licenses-inventory.md`, seção 6): **Lacuna #3 — Áudios TTS (`web/assets/audio/`, 315 `.mp3`)**.
