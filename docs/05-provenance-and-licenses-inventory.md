<!--
[PT-BR] Inventário documental de proveniência, licenças, DOIs individuais e lacunas da fase 1 (Issue #5). Sem código novo.
[EN-GB] Documentary inventory of provenance, licenses, individual DOIs, and phase 1 gaps (Issue #5). No new code.
[AI-CTX] @llm-context Documentary baseline for Issue #5 (pedro-almeida/mozok). Records verified asset hashes, declared origins, DOI coverage, and open provenance/licensing gaps for Gemini review and Pedro decision.
@llm-invariant Strictly factual: every hash, path, line reference, and count matches the repository snapshot at base commit 0b4d9c0. Do not infer unverified licenses.
-->

# 05 — Inventário de Proveniência e Licenças (Fase 1 — Issue #5)

- **Escopo:** Inventário estritamente documental de malhas, ícones/imagens, áudios, bibliotecas de terceiros (`vendor`), DOIs individuais e lacunas de proveniência/licenciamento.
- **Referência:** Issue [#5](https://github.com/pedro-almeida/mozok/issues/5)
- **Commit-base auditado:** `0b4d9c0` (`docs: add fixed agent context for Mozok`, versão `v1.2.1+build.14`)
- **Licença declarada do código do repositório:** `Apache-2.0` (`LICENSE`, `Cargo.toml:30`, `README.md:3`, `license.workspace = true` em todos os 8 crates em `rust/*/Cargo.toml`).

> [!IMPORTANT]
> Este documento **não** cria código novo, **não** altera sistemas e **não** declara licenças de terceiros não comprovadas no repositório. Itens sem evidência primária no repositório estão marcados explicitamente como **Lacuna aberta**.

---

## 1. Malhas 3D (`web/data/`)

| Arquivo | Tamanho | Magic / Conteúdo verificado | SHA-256 | Commit de entrada | Origem declarada no repo | Licença no repo | Status |
| --- | ---: | --- | --- | --- | --- | --- | --- |
| `web/data/brain-mesh-lod0.bin.gz` | 92 KB (129.097 B desc.) | `MBM0`, 6.531 vértices, 13.894 triângulos, `scale = 4747.826171875` | `900e78f41e39d60eac3d180c90849e12cc6d251e976561089de9c173f089c958` | `9c930c2` | McGill BrainBrowser / MNI152 (`web/js/cns-anatomy-3d.js`, `web/js/mozok-i18n.js`, `README.md`) | Ausente | **Lacuna aberta** |
| `web/data/brain-mesh-full.verts.bin.gz` | 547 KB (573.480 B desc.) | `MBMV`, 81.924 vértices, `scale = 4747.826171875` | `6fa993ee79882a8e6851e22678a0f7aa47f5fca7e6ac256a6130afccd038bcd7` | `9c930c2` | McGill BrainBrowser / MNI152 (mesmas referências acima) | Ausente | **Lacuna aberta** |
| `web/data/brain-mesh-full.indices.bin.gz` | 590 KB (1.966.088 B desc.) | `MBMI`, 163.840 triângulos (delta-encoded) | `a795a8917c3d7f92b5b8ab439151b1f8a832ee6e63417fca143c3f11f4f75374` | `9c930c2` | McGill BrainBrowser / MNI152 (mesmas referências acima) | Ausente | **Lacuna aberta** |

**Observações e lacunas de malhas:**
- O carregador `web/js/mozok-mesh-loader.js` decodifica `MBM0`, `MBMV` e `MBMI` em tempo de execução, mas **não** há arquivo-fonte bruto, script de conversão/geração, URL/commit upstream exato, nem arquivo de licença upstream no repositório.
- O comentário em `docs/04-biological-provenance.md` define os campos obrigatórios (`doi`, `authors`, `publication_year`, `specimen_context`, `curator_verification`, `license`), ainda não anexados aos binários em `web/data/`.
- `README.md` e `web/js/mozok-i18n.js` referem-se à malha como `McGill BrainBrowser` / `MNI152` (81.924 vértices / 163.840 triângulos), enquanto `mozok-ontology.js` cita `Fonov et al. (2011)` (`10.1016/j.neuroimage.2009.04.041`) para `HEALTHY`. Falta registrar a linhagem exata da superfície (ex.: se derivada de BrainBrowser sample mesh, CIVET ou ICBM 2009c) e seus termos de redistribuição.
- Diretórios `models/` e `datasets/` contêm apenas `.gitkeep`.

---

## 2. Ícones e Imagens (`assets/`, `web/assets/`, `web/favicon.ico`)

| Arquivo | Tamanho | SHA-256 | Commit de entrada | Origem declarada no repo | Licença no repo | Status |
| --- | ---: | --- | --- | --- | --- | --- |
| `assets/icon.ico` | 140 KB | `6af9c22732d7f82046469c40128eddf53b8dec41c9912e7095287b6838df0a22` | `654a699` | Derivado via `tools/install_mozok_icons.py` | Ausente | **Lacuna aberta** |
| `assets/icon.png` | 364 KB | `e09d6120bf7f00889d11f1c142407565dfecd109c6f2dbbd05e59e1d29566660` | `654a699` | Derivado via `tools/install_mozok_icons.py` (idêntico a `web/assets/icon-512.png`) | Ausente | **Lacuna aberta** |
| `assets/icon.svg` | 969 B | `2a990dd22ee37e4ba09333998e394f8b4c605c89cffb21710d30cf806a0620a9` | `654a699` | SVG vetorial próprio no repo (nós/arestas neurais) | Coberto por `LICENSE` (Apache-2.0) se autoral; sem cabeçalho próprio | Confirmar autoria |
| `web/assets/icon-512.png` | 364 KB | `e09d6120bf7f00889d11f1c142407565dfecd109c6f2dbbd05e59e1d29566660` | `654a699` | Derivado via `tools/install_mozok_icons.py` (mesmo hash de `assets/icon.png`) | Ausente | **Lacuna aberta** |
| `web/assets/icon-192.png` | 56 KB | `c7537635d9ca4718ca5f694daa9a0dd7f6ef68b434081d736141a86e0ee68b70` | `654a699` | Derivado via `tools/install_mozok_icons.py` | Ausente | **Lacuna aberta** |
| `web/assets/apple-touch-icon.png` | 49 KB | `d851c68555b79cbc3f628c43c9ac01dc340a7f132fa952e1fd986c9e242a51ee` | `654a699` | Derivado via `tools/install_mozok_icons.py` | Ausente | **Lacuna aberta** |
| `web/assets/social-preview.png` | 508 KB | `5f837e56b43e04f3b98136434b3f9b1650d712fa065269dc3ce1d25b711ab107` | `9c930c2` | Derivado via `create_social_preview` em `tools/install_mozok_icons.py` | Ausente | **Lacuna aberta** |
| `web/favicon.ico` | 11 KB | `6b5504b02d43eecd30e3e07ddfa7a6cc6f8f4f0d9b21675549b1f4f8134a57f6` | `654a699` | Derivado via `tools/install_mozok_icons.py` | Ausente | **Lacuna aberta** |

**Observações e lacunas de ícones/imagens:**
- `tools/install_mozok_icons.py:11` aponta para um caminho local fora do repositório:
  `PRIMARY_ICON_SOURCE = r"E:\OneDrive\Downloads\Gemini_Generated_Image_bdp3mcbdp3mcbdp3.jpeg"`
- Não há no repositório: cópia/hash da imagem mestre original, prompt/modelo/data de geração, nem registro dos termos de uso da plataforma geradora (Google Gemini) para redistribuição sob Apache-2.0.

---

## 3. Áudios (`web/assets/audio/`)

Total verificado: **315 arquivos `.mp3`** distribuídos em 5 idiomas:

| Idioma | Arquivos | Tamanho dir. | Diferença em relação a `en-GB` |
| --- | ---: | ---: | --- |
| `pt-BR` | 67 | 14 MB | +5 arquivos: `DOOM3_SEG_0.mp3` a `DOOM3_SEG_4.mp3` |
| `en-GB` | 62 | 15 MB | Base |
| `es-ES` | 62 | 15 MB | Nenhuma |
| `it-IT` | 62 | 14 MB | Nenhuma |
| `uk-UA` | 62 | 14 MB | Nenhuma |

**Origem identificada nos scripts do repositório:**
- `tools/generate_audio_mp3_cache.py` sintetiza narrações em lote via **Gemini TTS (`Aoede`)** (REST TTS e Live WebSocket `BidiGenerateContent`), convertidas com `ffmpeg` (`libmp3lame`, 48 kbps, mono).
- `tools/resynthesize_cyber_intro_and_semver.py` (commit `3319fec`) re-sintetizou os 25 arquivos `CYBER_INTRO_1..5.mp3` (5 idiomas × 5 segmentos) via Gemini Live WS TTS (`Aoede`).
- `DOOM3_SEG_0..4.mp3` existem apenas em `pt-BR` (commit `9647062`, "Doom 3 / John Carmack homage intro") e **não** possuem referência ativa encontrada na busca em `web/`, `tools/`, `rust/` ou `docs/`.

**Observações e lacunas de áudios:**
- Não há manifesto de proveniência/licença dos áudios (data de geração, versão exata do modelo TTS, hash da entrada de texto, nem registro dos termos de uso do serviço Gemini TTS para redistribuição).
- **Observação de higiene:** `web/assets/audio_cache/.key_rotation_state.json` (`{"slot": 5}`) está versionado no Git (não contém chave, mas é estado operacional local).
- **Mapeamento áudio × DOI (`pt-BR`):** dos 67 `.mp3`, 54 correspondem diretamente a entradas de `MOZOK_SCIENTIFIC_DOIS`. Os 13 restantes sem entrada direta são:
  - `ABOUT_MOZOK` (institucional)
  - `CYBER_INTRO_1..5` (abertura cinemática)
  - `DOOM3_SEG_0..4` (legado `pt-BR`, sem referência ativa)
  - `NEURON_AXON_HILLOCK` e `NEURON_NODE_RANVIER` (presentes em `web/assets/i18n/*.json` e `tools/generate_i18n_cache.py`, mas sem chave homônima em `MOZOK_SCIENTIFIC_DOIS`).

---

## 4. Bibliotecas de Terceiros (`web/js/vendor/`)

| Arquivo | Tamanho | SHA-256 | Cabeçalho de licença / versão | Status |
| --- | ---: | --- | --- | --- |
| `web/js/vendor/three.min.js` | 590 KB | `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2` | `Copyright 2010-2021 Three.js Authors`, `SPDX-License-Identifier: MIT`, revisão `128` | Licença explícita no arquivo; falta `NOTICE` / `THIRD_PARTY_NOTICES.md` consolidado |
| `web/js/vendor/OrbitControls.js` | 26 KB | `02bb4ade710f3e607329e37a21f098bc3ac70eb6e33daf8a65e79f4db785e7b2` | **Sem cabeçalho** de copyright, licença ou versão no arquivo | **Lacuna aberta** (origem/versão presumivelmente Three.js r128 MIT, não comprovada no arquivo) |

---

## 5. DOIs Individuais

### 5.1 Resumo de cobertura em `web/js/mozok-ontology.js`

- `MOZOK_ONTOLOGY`: **45** estruturas anatômicas — **45/45** têm entrada correspondente em `MOZOK_SCIENTIFIC_DOIS`.
- `MOZOK_SCIENTIFIC_DOIS`: **54** entradas totais (45 de `MOZOK_ONTOLOGY` + 9 `NEURON_*`), **0** DOIs duplicados.
- `MOZOK_PATHOLOGY_DOIS`: **8** entradas (`HEALTHY` + 7 patologias clínicas), todas com DOI individual.
- **Fallback silencioso identificado:** `web/js/mozok-app.js:751` usa `10.1016/j.neuroimage.2009.04.041` (Fonov et al. 2011) como fallback quando `meta.doi` e `MOZOK_SCIENTIFIC_DOIS[meta.id]` não estão presentes.

### 5.2 Tabela — `MOZOK_SCIENTIFIC_DOIS` (54 entradas)

| # | ID | DOI | Citação registrada no repo |
| ---: | --- | --- | --- |
| 1 | `MENINGES_DURA_ARACHNOID_PIA` | `10.1038/nature14432` | Louveau, A. et al. *Nature* 523, 337–341 (2015). |
| 2 | `FRONTAL_LOBE` | `10.1146/annurev.neuro.24.1.167` | Miller, E. K. & Cohen, J. D. *Annu. Rev. Neurosci.* 24, 167–202 (2001). |
| 3 | `PARIETAL_LOBE` | `10.1016/S0959-4388(00)00191-4` | Culham, J. C. & Kanwisher, N. G. *Curr. Opin. Neurobiol.* 11, 157–163 (2001). |
| 4 | `TEMPORAL_LOBE` | `10.1093/brain/123.12.2371` | Binder, J. R. et al. *Brain* 123, 2371–2385 (2000). |
| 5 | `OCCIPITAL_LOBE` | `10.1016/j.neuron.2007.10.012` | Wandell, B. A., Dumoulin, S. O. & Brewer, A. A. *Neuron* 56, 366–383 (2007). |
| 6 | `INSULAR_CORTEX` | `10.1038/nrn2555` | Craig, A. D. *Nat. Rev. Neurosci.* 10, 59–70 (2009). |
| 7 | `CEREBELLUM` | `10.3389/neuro.09.031.2009` | Herculano-Houzel, S. *Front. Hum. Neurosci.* 3, 31 (2009). |
| 8 | `CORPUS_CALLOSUM` | `10.1093/brain/123.7.1293` | Gazzaniga, M. S. *Brain* 123, 1293–1326 (2000). |
| 9 | `THALAMUS` | `10.1098/rstb.2002.1161` | Sherman, S. M. & Guillery, R. W. *Philos. Trans. R. Soc. Lond. B* 357, 1695–1708 (2002). |
| 10 | `HYPOTHALAMUS` | `10.1016/j.cub.2014.10.023` | Saper, C. B. & Lowell, B. B. *Curr. Biol.* 24, R1111–R1116 (2014). |
| 11 | `HIPPOCAMPUS` | `10.1136/jnnp.20.1.11` | Scoville, W. B. & Milner, B. *J. Neurol. Neurosurg. Psychiatry* 20, 11–21 (1957). |
| 12 | `AMYGDALA` | `10.1146/annurev.neuro.23.1.155` | LeDoux, J. E. *Annu. Rev. Neurosci.* 23, 155–184 (2000). |
| 13 | `BASAL_GANGLIA` | `10.1146/annurev.ne.09.030186.002041` | Alexander, G. E., DeLong, M. R. & Strick, P. L. *Annu. Rev. Neurosci.* 9, 357–381 (1986). |
| 14 | `MIDBRAIN` | `10.1152/physrev.00029.2012` | Roeper, J. *Physiol. Rev.* 93, 281–320 (2013). |
| 15 | `PONS` | `10.1093/brain/120.9.1609` | Schmahmann, J. D. & Pandya, D. N. *Brain* 120, 1609–1639 (1997). |
| 16 | `MEDULLA_OBLONGATA` | `10.1126/science.1683005` | Smith, J. C. et al. *Science* 254, 726–729 (1991). |
| 17 | `SPINAL_CORD` | `10.1146/annurev.neuro.31.060407.125547` | Lemon, R. N. *Annu. Rev. Neurosci.* 31, 195–218 (2008). |
| 18 | `OLFACTORY_NERVE_CN1` | `10.1016/0092-8674(91)90418-X` | Buck, L. & Axel, R. *Cell* 65, 175–187 (1991). |
| 19 | `OPTIC_NERVE_CN2` | `10.1016/S1474-4422(13)70259-X` | Toosy, A. T., Mason, D. F. & Miller, D. H. *Lancet Neurol.* 13, 83–99 (2014). |
| 20 | `OCULOMOTOR_NERVES_CN3_4_6` | `10.1016/S0079-6123(05)51004-5` | Büttner-Ennever, J. A. *Prog. Brain Res.* 151, 95–125 (2006). |
| 21 | `TRIGEMINAL_NERVE_CN5` | `10.1212/WNL.0000000000002840` | Cruccu, G. et al. *Neurology* 87, 220–228 (2016). |
| 22 | `FACIAL_VESTIBULOCOCHLEAR_CN7_8` | `10.1136/jnnp-2014-309563` | Eviston, T. J. et al. *J. Neurol. Neurosurg. Psychiatry* 86, 1356–1361 (2015). |
| 23 | `VAGUS_NERVE_CN10` | `10.1038/nature01321` | Tracey, K. J. *Nature* 420, 853–859 (2002). |
| 24 | `GLOSSOPHARYNGEAL_ACCESSORY_HYPOGLOSSAL_CN9_11_12` | `10.1055/s-0028-1124027` | Erman, A. B. et al. *Semin. Neurol.* 29, 85–92 (2009). |
| 25 | `CERVICAL_PLEXUS_PHRENIC` | `10.1148/rg.2018170196` | Kim, J. S. et al. *RadioGraphics* 38, 1153–1171 (2018). |
| 26 | `BRACHIAL_PLEXUS` | `10.1002/mus.20131` | Ferrante, M. A. *Muscle Nerve* 30, 547–568 (2004). |
| 27 | `MEDIAN_ULNAR_RADIAL_NERVES` | `10.1016/S1474-4422(16)30231-9` | Padua, L. et al. *Lancet Neurol.* 15, 1273–1284 (2016). |
| 28 | `INTERCOSTAL_SYMPATHETIC_CHAIN` | `10.1002/cphy.c150037` | Wehrwein, E. A., Orer, H. S. & Barman, S. M. *Compr. Physiol.* 6, 1239–1278 (2016). |
| 29 | `LUMBOSACRAL_PLEXUS` | `10.1212/01.CON.0000455877.60932.d3` | Dyck, P. J. B. & Thaisetthawatkul, P. *Continuum* 20, 1343–1358 (2014). |
| 30 | `SCIATIC_TIBIAL_FIBULAR_NERVES` | `10.1056/NEJMra1410151` | Ropper, A. H. & Zafonte, R. D. *N. Engl. J. Med.* 372, 1240–1248 (2015). |
| 31 | `INTERNAL_CAROTID_ARTERIES` | `10.1056/NEJMoa0912321` | Brott, T. G. et al. *N. Engl. J. Med.* 363, 11–23 (2010). |
| 32 | `VERTEBRAL_BASILAR_ARTERIES` | `10.1056/NEJMra041544` | Savitz, S. I. & Caplan, L. R. *N. Engl. J. Med.* 352, 2618–2626 (2005). |
| 33 | `CIRCLE_OF_WILLIS` | `10.1016/S0140-6736(07)60153-6` | van Gijn, J., Kerr, R. S. & Rinkel, G. J. *Lancet* 369, 306–318 (2007). |
| 34 | `MIDDLE_CEREBRAL_ARTERY` | `10.1038/s41572-019-0118-8` | Campbell, B. C. V. et al. *Nat. Rev. Dis. Primers* 5, 70 (2019). |
| 35 | `DURAL_VENOUS_SINUSES` | `10.1056/NEJMra042354` | Stam, J. *N. Engl. J. Med.* 352, 1791–1798 (2005). |
| 36 | `LATERAL_VENTRICLES` | `10.1126/scitranslmed.3003748` | Iliff, J. J. et al. *Sci. Transl. Med.* 4, 147ra111 (2012). |
| 37 | `THIRD_FOURTH_VENTRICLES` | `10.1016/S0140-6736(15)60694-8` | Kahle, K. T. et al. *Lancet* 387, 788–799 (2016). |
| 38 | `BROCA_AREA_BA44_45` | `10.1093/brain/awm042` | Dronkers, N. F. et al. *Brain* 130, 1432–1441 (2007). |
| 39 | `WERNICKE_AREA_BA22` | `10.1038/nrn2113` | Hickok, G. & Poeppel, D. *Nat. Rev. Neurosci.* 8, 393–402 (2007). |
| 40 | `ARCUATE_FASCICULUS_BA39_40` | `10.1002/ana.20319` | Catani, M., Jones, D. K. & ffytche, D. H. *Ann. Neurol.* 57, 8–16 (2005). |
| 41 | `PREFRONTAL_DLPFC_BA9_46` | `10.1038/nrn1201` | Baddeley, A. *Nat. Rev. Neurosci.* 4, 829–839 (2003). |
| 42 | `PRIMARY_MOTOR_M1_BA4` | `10.1038/s41586-023-05964-2` | Gordon, E. M. et al. *Nature* 617, 351–359 (2023). |
| 43 | `PRIMARY_SOMATOSENSORY_S1_BA312` | `10.1016/j.neuron.2013.07.051` | Abraira, V. E. & Ginty, D. D. *Neuron* 79, 618–639 (2013). |
| 44 | `PRIMARY_AUDITORY_A1_BA41_42` | `10.3389/fnins.2014.00225` | Moerel, M., De Martino, F. & Formisano, E. *Front. Neurosci.* 8, 225 (2014). |
| 45 | `PRIMARY_VISUAL_V1_BA17` | `10.1113/jphysiol.1962.sp006837` | Hubel, D. H. & Wiesel, T. N. *J. Physiol.* 160, 106–154 (1962). |
| 46 | `NEURON_SOMA` | `10.1038/nrn2286` | Spruston, N. *Nat. Rev. Neurosci.* 9, 206–221 (2008). |
| 47 | `NEURON_NUCLEUS` | `10.1016/j.neuron.2018.09.044` | Yap, E. L. & Greenberg, M. E. *Neuron* 100, 330–348 (2018). |
| 48 | `NEURON_DENDRITES` | `10.1016/0014-4886(59)90046-9` | Rall, W. *Exp. Neurol.* 1, 491–527 (1959). |
| 49 | `NEURON_AXON` | `10.1038/nn2040` | Kole, M. H. P. et al. *Nat. Neurosci.* 11, 178–186 (2008). |
| 50 | `NEURON_MYELIN` | `10.1146/annurev-cellbio-100913-013101` | Nave, K. A. & Werner, H. B. *Annu. Rev. Cell Dev. Biol.* 30, 503–533 (2014). |
| 51 | `NEURON_SCHWANN` | `10.1038/nature11007` | Fünfschilling, U. et al. *Nature* 485, 517–521 (2012). |
| 52 | `NEURON_RANVIER` | `10.1038/s41583-020-00406-8` | Rasband, M. N. & Peles, E. *Nat. Rev. Neurosci.* 22, 7–20 (2021). |
| 53 | `NEURON_TERMINAL` | `10.1016/j.neuron.2013.10.022` | Südhof, T. C. *Neuron* 80, 675–690 (2013). |
| 54 | `NEURON_SYNAPSE` | `10.1152/physrev.00019.2008` | Kano, M. et al. *Physiol. Rev.* 89, 309–380 (2009). |

### 5.3 Tabela — `MOZOK_PATHOLOGY_DOIS` (8 entradas)

| ID | DOI | Citação registrada no repo |
| --- | --- | --- |
| `HEALTHY` | `10.1016/j.neuroimage.2009.04.041` | Fonov, V. et al. *NeuroImage* 54, 313–327 (2011). |
| `ISCHEMIC_STROKE` | `10.1038/s41572-019-0118-8` | Campbell, B. C. V. et al. *Nat. Rev. Dis. Primers* 5, 70 (2019). |
| `ALZHEIMER` | `10.1016/S0140-6736(20)32205-4` | Scheltens, P. et al. *Lancet* 397, 1577–1590 (2021). |
| `PARKINSON` | `10.1038/nrdp.2017.13` | Poewe, W. et al. *Nat. Rev. Dis. Primers* 3, 17013 (2017). |
| `MULTIPLE_SCLEROSIS` | `10.1056/NEJMra1401483` | Reich, D. S., Lucchinetti, C. F. & Calabresi, P. A. *N. Engl. J. Med.* 378, 169–180 (2018). |
| `PRION_DCJ` | `10.1073/pnas.95.23.13363` | Prusiner, S. B. *Proc. Natl. Acad. Sci. USA* 95, 13363–13383 (1998). |
| `ALS_ELA` | `10.1056/NEJMra1603471` | Brown, R. H. & Al-Chalabi, A. *N. Engl. J. Med.* 377, 162–172 (2017). |
| `EPILEPSY` | `10.1016/S0140-6736(18)32596-0` | Thijs, R. D. et al. *Lancet* 393, 689–701 (2019). |

### 5.4 DOIs em `rust/mozok-atlas/src/ontology.rs` (5 entradas)

| Linha | DOI | Autores / Ano declarados | Licença declarada no código | Observação |
| ---: | --- | --- | --- | --- |
| 84 | `10.1016/j.neuroimage.2009.04.041` | Fonov et al. (ICBM / MNI Consortium), 2011 | `CC-BY-4.0` | **Lacuna:** `license` hardcoded sem verificação da licença do artigo Elsevier nem dos termos do template ICBM/MNI152. |
| 197 | `10.1038/s41586-021-03950-0` | BICCN, 2021 | `CC-BY-4.0` | Ausente em `mozok-ontology.js`. Verificar licença exata do dataset/artigo. |
| 223 | `10.1126/science.adk4858` | Shapson-Coe et al., 2024 | `CC-BY-4.0` | Ausente em `mozok-ontology.js`. Verificar licença exata do dataset/artigo. |
| 251 | `10.1126/science.1234098` | Nedergaard et al., 2013 | `CC-BY-4.0` | Ausente em `mozok-ontology.js`. **Lacuna:** artigo da *Science* — confirmar se `CC-BY-4.0` se aplica. |
| 294 | `10.1016/S1474-4422(09)70291-1` | Zerr et al., 2009 | `CC-BY-4.0` | Ausente em `mozok-ontology.js`. **Lacuna:** artigo da *Lancet Neurol.* — confirmar se `CC-BY-4.0` se aplica. |

---

## 6. Lacunas Consolidadas para Revisão Gemini e Decisão de Pedro

1. **Malhas MNI152 / BrainBrowser (`web/data/*.bin.gz`):** confirmar URL/commit/versão upstream exata, script de conversão e licença de redistribuição compatível com `Apache-2.0`.
2. **Ícones raster (`assets/icon.{ico,png}`, `web/assets/{icon-192,icon-512,apple-touch-icon,social-preview}.png`, `web/favicon.ico`):** fonte aponta para arquivo local externo (`Gemini_Generated_Image_bdp3mcbdp3mcbdp3.jpeg`); registrar proveniência, termos de uso e decisão de licença.
3. **Áudios TTS (`web/assets/audio/`, 315 `.mp3`):** registrar termos de uso do Gemini TTS (`Aoede`), data/modelo de síntese e decidir destino dos 5 arquivos órfãos `pt-BR/DOOM3_SEG_0..4.mp3` e da divergência `NEURON_AXON_HILLOCK` / `NEURON_NODE_RANVIER` vs `MOZOK_SCIENTIFIC_DOIS`.
4. **Higiene de cache versionado:** decidir remoção futura de `web/assets/audio_cache/.key_rotation_state.json` do Git.
5. **Terceiros (`web/js/vendor/`):** adicionar futuramente arquivo `NOTICE` / `THIRD_PARTY_NOTICES.md` cobrindo `three.min.js` (MIT r128) e confirmar cabeçalho/versão/licença exata de `OrbitControls.js`.
6. **Metadados de licença em `rust/mozok-atlas/src/ontology.rs`:** auditar e corrigir as 5 atribuições hardcoded `license: "CC-BY-4.0"` em registros bibliográficos.
7. **Sincronia JS × Rust:** decidir se os 4 DOIs presentes apenas em Rust devem ser alinhados a `web/js/mozok-ontology.js` e se o fallback silencioso em `web/js/mozok-app.js:751` deve ser mantido ou explicitado.
8. **Nota estrutural:** `docs/AGENT_CONTEXT.md` no repositório atual é um diretório contendo `AGENT_CONTEXT.md` (`docs/AGENT_CONTEXT.md/AGENT_CONTEXT.md`).
