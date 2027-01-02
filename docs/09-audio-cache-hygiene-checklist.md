<!--
[PT-BR] Checklist documental para fechamento da Lacuna #4 (higiene de cache versionado em web/assets/audio_cache/), derivada do inventário da Fase 1 (PR #6 / Issue #5). Sem código novo.
[EN-GB] Documentary checklist to close Gap #4 (versioned cache hygiene in web/assets/audio_cache/), derived from the Phase 1 inventory (PR #6 / Issue #5). No new code.
[AI-CTX] @llm-context Actionable hygiene and provenance checklist for Gap #4 of docs/05-provenance-and-licenses-inventory.md. Strictly factual: only repository-verified hashes, sizes, commits, workflow steps, and code references at base commit e571e05 are stated. Do not infer unverified licenses, DOIs, providers, voices, consent, or live deployment behavior.
@llm-invariant Only repository-verified facts at base commit e571e05 are stated as confirmed. All decisions, future hygiene actions, and external/runtime behaviors not verified in git are explicitly marked as pending.
-->

# 09 — Checklist de Higiene de Cache Versionado (`web/assets/audio_cache/`) — Lacuna #4

- **Escopo:** Checklist estritamente documental para fechamento da **Lacuna #4** do inventário de proveniência (`docs/05-provenance-and-licenses-inventory.md`, seções 3 e 6).
- **Referências:** Issue [#5](https://github.com/pedro-almeida/mozok/issues/5), PR [#6](https://github.com/pedro-almeida/mozok/pull/6) (merge `063a98b`), PR [#7](https://github.com/pedro-almeida/mozok/pull/7) (Lacuna #1, merge `5f2f270`), PR [#9](https://github.com/pedro-almeida/mozok/pull/9) (Lacuna #2, merge `e571e05`) e PR [#10](https://github.com/pedro-almeida/mozok/pull/10) (Lacuna #3, aberto/pendente).
- **Commit-base auditado:** `e571e05` (`origin/main`, pós-merge do PR #9).
- **Justificativa da ordem:** É o item **#4** na seção 6 de `docs/05-provenance-and-licenses-inventory.md`, imediatamente após as Lacunas #1 e #2 (mescladas em `main`) e a Lacuna #3 (checklist aberto em revisão no PR #10, ocupando a numeração `08`).

> [!IMPORTANT]
> Este documento **não** altera código de aplicação, `.gitignore`, binários, assets, workflows ou configurações de publicação/deploy, e **não** presume licenças, DOIs, provedores, vozes ou consentimentos não comprovados no repositório. Toda decisão, remoção futura ou verificação externa está marcada explicitamente como **Pendente**.

---

## 1. Arquivos Versionados em `web/assets/audio_cache/` (Estado Verificado em `e571e05`)

| Arquivo | Tamanho (blob) | SHA-256 | Blob Git | Commit de entrada | Conteúdo / Função verificada no repo | Status |
| --- | ---: | --- | --- | --- | --- | --- |
| `web/assets/audio_cache/.key_rotation_state.json` | 11 B | `aa89dc831557f56a7d4a9739c6cf8ce8f28e16fccbe5ed3270b9de0a379d8583` | `4247cf1` | `9647062` (2026-11-11) | `{"slot": 5}` (sem quebra de linha final; contador JSON local de rotação de índice; **não** contém chaves de API ou segredos) | **Lacuna aberta** |
| `web/assets/audio_cache/.gitkeep` | 0 B | `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855` | `e69de29` | `a523e09` (2026-11-02) | Marcador de diretório vazio, explicitamente preservado em `.gitignore:25` | Controle de escopo |

**Fatos estruturais adicionais verificados em `e571e05`:**
- O único outro dotfile versionado sob `web/` em `origin/main` é `web/.nojekyll`.
- No histórico de `origin/main`, `web/assets/audio_cache/.key_rotation_state.json` possui exatamente **1** commit (`9647062`, sem alterações posteriores).

---

## 2. Evidências e Referências Verificadas no Repositório (`e571e05`)

### 2.1 Leitura e escrita do arquivo de estado (`tools/gemini_tts_bridge.py`)
- `_rotation_state_path()` (`tools/gemini_tts_bridge.py:132-136`): resolve `exe_dir / "web" / "assets" / "audio_cache" / ".key_rotation_state.json"` e executa `p.parent.mkdir(parents=True, exist_ok=True)`.
- `_get_and_advance_slot(total_slots)` (`tools/gemini_tts_bridge.py:139-156`): lê `"slot"` se o arquivo existir (assumindo `0` caso ausente ou inválido) e sobrescreve o arquivo com `{"slot": (slot + 1) % total_slots}`.
- Pontos de chamada verificados no mesmo arquivo:
  - `load_gemini_api_key()` (`tools/gemini_tts_bridge.py:164`);
  - `translate_payload()` (`tools/gemini_tts_bridge.py:211`);
  - `synthesize_gemini_pcm16()` (`tools/gemini_tts_bridge.py:437` e `tools/gemini_tts_bridge.py:484`).
- Efeito operacional verificado pelo código: por estar rastreado no Git e ser reescrito em disco durante execuções locais do script, qualquer invocação com ao menos uma chave Gemini configurada altera o arquivo versionado e suja o *working tree* local.

### 2.2 Uso do diretório `web/assets/audio_cache/` no runtime nativo (`rust/mozok-native/src/main.rs`)
- `rust/mozok-native/src/main.rs:366-369`:
  - `let cache_dir = web_root.join("assets").join("audio_cache");`
  - `let _ = fs::create_dir_all(&cache_dir);`
  - gera arquivos de cache no formato `<lang>_<hash>.mp3` (`cache_dir.join(format!("{}_{}.mp3", lang, hash))`) e invoca `tools/gemini_tts_bridge.py` quando o arquivo de cache não existe (`rust/mozok-native/src/main.rs:371-397`).
- `rust/mozok-native/src/main.rs` **não** referencia `.key_rotation_state.json` diretamente.
- O binário versionado `mozok-native.exe` na raiz do repositório apresenta ocorrência da string `audio_cache` (verificada via `git grep` em `origin/main`).

### 2.3 Regras atuais de `.gitignore`
- `.gitignore:23-25` contém apenas:
  ```gitignore
  # Audio cache
  web/assets/audio_cache/*.wav
  !web/assets/audio_cache/.gitkeep
  ```
- **Lacuna de cobertura verificada:** `.gitignore` **não** ignora `web/assets/audio_cache/.key_rotation_state.json` nem `web/assets/audio_cache/*.mp3` (extensão gravada por `rust/mozok-native/src/main.rs:369`).

### 2.4 Runtime web, indexação e workflows de CI/Pages
- **Runtime web (`web/sw.js` e `web/js/`):** `web/sw.js` não lista `audio_cache` nem `.key_rotation_state.json` em `CORE_ASSETS`, e nenhum arquivo em `web/js/` referencia `audio_cache` ou `.key_rotation_state.json`.
- **Indexação (`web/robots.txt` e `web/sitemap.xml`):** `web/robots.txt:8` declara `Disallow: /mozok/assets/audio_cache/`; `web/sitemap.xml` não referencia `audio_cache`.
- **Validação e empacotamento em CI (`.github/workflows/web-pages.yml`):**
  - Linhas `67-74`: o passo `Validate JSON assets (manifest, version, i18n)` itera sobre `pathlib.Path('web').rglob('*.json')`, o que inclui `web/assets/audio_cache/.key_rotation_state.json` enquanto versionado sob `web/`.
  - Linhas `87-93` e `99-103`: o diretório completo `web` é empacotado no artefato `mozok-web-preview` (`actions/upload-artifact@v4`, `path: web`) e, em `push` para `main` ou `workflow_dispatch`, no artefato do GitHub Pages (`actions/upload-pages-artifact@v3`, `path: web`).
  - O comportamento efetivo de entrega HTTP de dotfiles pelo GitHub Pages em produção **não** é comprovado pelo repositório — *Status: Pendente (verificação externa, se necessária).*

---

## 3. Checklist da Lacuna #4

- [ ] **Decisão de remoção do versionamento (`web/assets/audio_cache/.key_rotation_state.json`):** Pedro confirmar se o arquivo deve ser removido do Git (`git rm`) em PR futuro dedicado de higiene (fora deste PR documental). — *Status: Pendente (Pedro).*
- [ ] **Cobertura de `.gitignore` (em PR futuro de higiene):** decidir adicionar regras em `.gitignore` para `web/assets/audio_cache/.key_rotation_state.json` e `web/assets/audio_cache/*.mp3` (ou ignorar todo o conteúdo de `web/assets/audio_cache/*` com exceção explícita de `.gitkeep`, caso mantido) para evitar re-versionamento acidental de estado operacional ou áudios de cache gerados por `rust/mozok-native/src/main.rs:369`. — *Status: Pendente (Pedro).*
- [ ] **Destino de `web/assets/audio_cache/.gitkeep`:** decidir se o diretório `web/assets/audio_cache/` deve permanecer ancorado no Git via `.gitkeep` ou ser criado sob demanda apenas em runtime (comportamento já implementado em `tools/gemini_tts_bridge.py:135` e `rust/mozok-native/src/main.rs:367`). — *Status: Pendente (Pedro).*
- [ ] **Caminho do arquivo de estado em `tools/gemini_tts_bridge.py`:** decidir em PR futuro de código se `_rotation_state_path()` (`tools/gemini_tts_bridge.py:132-136`) continuará gravando em `web/assets/audio_cache/.key_rotation_state.json` (ignorado pelo Git) ou será movido para fora do diretório `web/` (evitando qualquer estado operacional dentro da árvore publicada no GitHub Pages). — *Status: Pendente (Pedro).*
- [ ] **Verificação pós-remoção no pipeline `web-pages.yml`:** após eventual remoção futura, confirmar que os passos `Validate JSON assets`, `Upload downloadable web preview artifact` e `Run MOZOK Night Auditor & SemVer Gate` continuam verdes e que nenhum arquivo de estado operacional permanece no artefato `mozok-web-preview`. — *Status: Pendente (depende de PR futuro de execução).*
- [ ] **Fronteira de proveniência/licenciamento de caches futuros:** registrar que `.key_rotation_state.json` é apenas estado operacional JSON local (sem licença de terceiros, DOI, provedor ou consentimento vocal aplicável) e que nenhum arquivo de áudio eventualmente gravado em `web/assets/audio_cache/` (`.mp3`/`.wav`) deve ser versionado sem atender aos critérios da Lacuna #3 (PR #10, pendente). — *Status: Pendente (Pedro / revisão).*

---

## 4. Critério de Fechamento da Lacuna #4

A **Lacuna #4** só poderá ser marcada como **fechada** em `docs/05-provenance-and-licenses-inventory.md` quando **todos** os critérios abaixo forem atendidos:

1. **Decisão explícita de Pedro registrada** sobre a remoção de `web/assets/audio_cache/.key_rotation_state.json` do Git e o destino de `.gitkeep` / `_rotation_state_path()`.
2. **Higiene aplicada em PR futuro dedicado** (caso aprovada a remoção): arquivo removido do índice Git e `.gitignore` atualizado para impedir novo rastreamento de `.key_rotation_state.json` e de caches `.mp3`/`.wav` gerados em `web/assets/audio_cache/`.
3. **Verificação de integridade concluída:** validações de `web-pages.yml` (JSON, testes Node e Night Auditor) verdes sem regressão após a alteração.
4. **Inventário atualizado:** item #4 da seção 6 (e observação da seção 3) de `docs/05-provenance-and-licenses-inventory.md` atualizado com o commit/PR de fechamento.

> [!NOTE]
> Próxima lacuna na ordem do inventário (`docs/05-provenance-and-licenses-inventory.md`, seção 6): **Lacuna #5 — Terceiros (`web/js/vendor/`: `three.min.js` e `OrbitControls.js`)**.
