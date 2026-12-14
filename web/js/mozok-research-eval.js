/**
 * [PT-BR]: Módulo sob demanda de Prova Neuroanatômica (Pré/Pós-Teste), Ganho de Hake (g), NASA-TLX, Escala SUS e Exportação CSV/JSON.
 * [EN-GB]: Lazy-loaded Neuroanatomical Quiz (Pre/Post-Test), Hake Normalized Gain (g), NASA-TLX, SUS Scale, and CSV/JSON Export module.
 * [AI-CTX]: @llm-context: Loaded dynamically only when #btn-research-eval is clicked; keeps initial page lightweight while preserving full scientific validation suite.
 *           @llm-invariant: Exports unified SemVer '1.2.1+build.14' and manages modal accessibility (inert/Escape/focus).
 */
(function (global) {
    'use strict';

    function initResearchModule() {
        const SCIENTIFIC_QUIZ_BANK = [
                {
                    q: '1. Qual estrutura cortical no giro frontal inferior esquerdo (BA 44/45) coordena a programação motora da fala e é classicamente afetada na oclusão do ramo superior da Artéria Cerebral Média esquerda?',
                    opts: ['Área de Wernicke (BA 22)', 'Área de Broca (BA 44/45)', 'Giro Fusiforme (BA 37)', 'Córtex Calcarino (BA 17)'],
                    ans: 1
                },
                {
                    q: '2. Em qual camada citoarquitetônica do córtex motor primário (M1 — Giro Pré-Central) localizam-se os neurônios piramidais gigantes descritos por Volodymyr Bets em Kyiv (1874)?',
                    opts: ['Camada I (Molecular)', 'Camada III (Piramidal Externa)', 'Camada V (Piramidal Interna)', 'Camada VI (Multiforme)'],
                    ans: 2
                },
                {
                    q: '3. Qual é o mecanismo biofísico responsável pela condução saltatória de alta velocidade (~110 m/s) nos axônios mielinizados?',
                    opts: ['Difusão passiva contínua sem canais iônicos', 'Regeneração do potencial de ação nos Nódulos de Ranvier ricos em canais Nav1.6', 'Bloqueio irreversível da bomba Na+/K+ ATPase', 'Liberação retrógrada de endocanabinoides na mielina'],
                    ans: 1
                },
                {
                    q: '4. Na Doença de Alzheimer, quais são os dois marcadores neuropatológicos clássicos que se correlacionam com a atrofia hipocampal precoce?',
                    opts: ['Corpos de Lewy de alfa-sinucleína e perda da Substância Negra', 'Placas extracelulares de Beta-Amiloide (Aβ42) e emaranhados intracelulares de Tau hiperfosforilada', 'Vacúolos espongiformes priônicos PrPSc e placas Kuru', 'Bandas oligoclonais IgG e dedos de Dawson no corpo caloso'],
                    ans: 1
                },
                {
                    q: '5. Na Doença de Parkinson, a bradicinesia e o tremor de repouso decorrem primariamente da degeneração dos neurônios dopaminérgicos de qual núcleo do mesencéfalo?',
                    opts: ['Núcleo Rubro', 'Colículo Superior', 'Substância Negra pars compacta (SNpc)', 'Núcleo Olivar Inferior'],
                    ans: 2
                },
                {
                    q: '6. Qual fascículo de substância branca conecta bidirecionalmente a Área de Wernicke (temporal posterior) à Área de Broca (frontal inferior)?',
                    opts: ['Fórnix', 'Fascículo Arqueado', 'Trato Espinotalâmico Lateral', 'Comissura Anterior'],
                    ans: 1
                },
                {
                    q: '7. Como o líquor (LCR) produzido nos plexos coroides retorna fisiologicamente para a circulação venosa sistêmica?',
                    opts: ['Pelas Granulações Aracnoideas de Pacchioni para o Seio Sagital Superior', 'Diretamente pela Artéria Basilar', 'Pelo Gânglio da Raiz Dorsal (DRG)', 'Pelo Canal de Schlemm'],
                    ans: 0
                },
                {
                    q: '8. Qual neurotransmissor excitatório principal atua nos receptores AMPA e NMDA das espinhas dendríticas corticais?',
                    opts: ['GABA (Ácido Gama-Aminobutírico)', 'Glicina', 'L-Glutamato', 'Acetilcolina Muscarínica'],
                    ans: 2
                },
                {
                    q: '9. Na escala de organelas intracelulares (50 nm) do soma neuronal, qual estrutura fornece o ATP essencial para sustentar o gradiente iônico da bomba Na+/K+ ATPase?',
                    opts: ['Mitocôndrias com cristas bioenergéticas', 'Lisossomos secundários', 'Peroxissomos', 'Centríolos'],
                    ans: 0
                },
                {
                    q: '10. Qual espaço estereotáxico canônico serve como referência populacional internacional para a reconstrução cortical humana no MOZOK?',
                    opts: ['Waxholm Space (WHS)', 'MNI152 (Montreal Neurological Institute / ICBM)', 'Allen Mouse CCFv3', 'Talairach 1967 Bruto'],
                    ans: 1
                }
            ];

            let preTestScore = null;
            let postTestScore = null;
            const visitedStructures = new Set(['FRONTAL_LOBE']);

            const modal = document.getElementById('mozok-research-modal');
            const btnOpen = document.getElementById('btn-research-eval');
            const btnClose = document.getElementById('btn-close-research-modal');

            // Renderiza as 10 questões sem respostas pré-marcadas (integridade psicométrica)
            const quizContainer = document.getElementById('res-quiz-container');
            if (quizContainer) {
                SCIENTIFIC_QUIZ_BANK.forEach((item, qIdx) => {
                    const card = document.createElement('div');
                    card.className = 'quiz-question-card';
                    let optsHtml = '';
                    item.opts.forEach((optText, oIdx) => {
                        optsHtml += `
                            <label class="quiz-opt-label">
                                <input type="radio" name="mozok_q_${qIdx}" value="${oIdx}" />
                                <span>${optText}</span>
                            </label>
                        `;
                    });
                    card.innerHTML = `<div class="quiz-q-title">${item.q}</div><div class="quiz-options-grid">${optsHtml}</div>`;
                    quizContainer.appendChild(card);
                });
            }

            function gradeCurrentQuiz() {
                let correct = 0;
                SCIENTIFIC_QUIZ_BANK.forEach((item, qIdx) => {
                    const sel = document.querySelector(`input[name="mozok_q_${qIdx}"]:checked`);
                    if (sel && Number(sel.value) === item.ans) correct++;
                });
                return Math.round((correct / SCIENTIFIC_QUIZ_BANK.length) * 100);
            }

            function computeMetrics() {
                // Cálculo oficial SUS (System Usability Scale: ímpares (x-1), pares (5-x), soma * 2.5)
                let susSum = 0;
                for (let i = 1; i <= 10; i++) {
                    const val = Math.max(1, Math.min(5, Number(document.getElementById(`sus-q${i}`).value) || 3));
                    if (i % 2 === 1) susSum += (val - 1);
                    else susSum += (5 - val);
                }
                const susScore = susSum * 2.5;

                // Cálculo NASA-TLX (média das 6 subescalas)
                const tlxIds = ['tlx-mental', 'tlx-physical', 'tlx-temporal', 'tlx-perf', 'tlx-effort', 'tlx-frust'];
                let tlxSum = 0;
                tlxIds.forEach(id => {
                    const v = Number(document.getElementById(id).value) || 20;
                    tlxSum += v;
                    const lbl = document.getElementById('lbl-' + id);
                    if (lbl) lbl.textContent = String(v);
                });
                const tlxMean = tlxSum / 6.0;

                const hasPre = preTestScore !== null;
                const hasPost = postTestScore !== null;
                let hakeG = null;
                let hakeDisplay = '—';
                if (hasPre && hasPost) {
                    const denom = Math.max(1, 100 - preTestScore);
                    hakeG = Math.max(0, (postTestScore - preTestScore) / denom);
                    const hakeClass = hakeG >= 0.7 ? 'Alto' : (hakeG >= 0.3 ? 'Médio' : 'Baixo');
                    hakeDisplay = `${hakeG.toFixed(2)} (${hakeClass})`;
                }

                document.getElementById('kpi-pre-score').textContent = hasPre ? `${preTestScore}%` : '—';
                document.getElementById('kpi-post-score').textContent = hasPost ? `${postTestScore}%` : '—';
                document.getElementById('kpi-hake-g').textContent = hakeDisplay;
                document.getElementById('kpi-sus-score').textContent = `${susScore.toFixed(1)} (${susScore >= 80.3 ? 'A+' : (susScore >= 68 ? 'B' : 'C')})`;
                document.getElementById('kpi-tlx-score').textContent = `${tlxMean.toFixed(1)}`;

                return {
                    participantId: (document.getElementById('res-participant-id').value || '').trim() || 'ANON-001',
                    cohort: document.getElementById('res-cohort-group').value,
                    preTestScore,
                    postTestScore,
                    hakeNormalizedGain: hakeG !== null ? Number(hakeG.toFixed(4)) : null,
                    susScore: Number(susScore.toFixed(2)),
                    nasaTlxMean: Number(tlxMean.toFixed(2)),
                    timestamp: new Date().toISOString(),
                    version: '1.2.1+build.14'
                };
            }

            document.querySelectorAll('.res-tab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    document.querySelectorAll('.res-tab-btn').forEach(b => b.classList.remove('active'));
                    document.querySelectorAll('.res-tab-pane').forEach(p => p.classList.remove('active'));
                    btn.classList.add('active');
                    const pane = document.getElementById(btn.dataset.rtab);
                    if (pane) pane.classList.add('active');
                    computeMetrics();
                });
            });

            ['tlx-mental', 'tlx-physical', 'tlx-temporal', 'tlx-perf', 'tlx-effort', 'tlx-frust'].forEach(id => {
                const el = document.getElementById(id);
                if (el) el.addEventListener('input', computeMetrics);
            });
            for (let i = 1; i <= 10; i++) {
                const el = document.getElementById(`sus-q${i}`);
                if (el) el.addEventListener('input', computeMetrics);
            }

            document.getElementById('btn-save-pretest').addEventListener('click', () => {
                preTestScore = gradeCurrentQuiz();
                computeMetrics();
                document.getElementById('res-save-status').textContent = `Pré-Teste gravado (${preTestScore}%)!`;
            });
            document.getElementById('btn-save-posttest').addEventListener('click', () => {
                postTestScore = gradeCurrentQuiz();
                computeMetrics();
                document.getElementById('res-save-status').textContent = `Pós-Teste gravado (${postTestScore}%)!`;
            });

            document.getElementById('btn-export-research-csv').addEventListener('click', () => {
                const m = computeMetrics();
                const headers = ['participant_id', 'cohort', 'pre_test_pct', 'post_test_pct', 'hake_g', 'sus_score', 'nasa_tlx_mean', 'version', 'timestamp'];
                const row = [m.participantId, m.cohort, m.preTestScore, m.postTestScore, m.hakeNormalizedGain, m.susScore, m.nasaTlxMean, m.version, m.timestamp];
                const csvContent = headers.join(',') + '\n' + row.join(',') + '\n';
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `mozok_scientific_validation_${m.participantId}.csv`;
                a.click();
                document.getElementById('res-save-status').textContent = 'Planilha .CSV exportada com sucesso!';
            });

            document.getElementById('btn-export-research-json').addEventListener('click', () => {
                const m = computeMetrics();
                const blob = new Blob([JSON.stringify(m, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `mozok_scientific_validation_${m.participantId}.json`;
                a.click();
                document.getElementById('res-save-status').textContent = 'Dataset .JSON exportado com sucesso!';
            });

            

        function openResearchModal() {
            computeMetrics();
            if (modal) {
                modal.hidden = false;
                modal.removeAttribute('inert');
                modal.classList.remove('hidden');
                const focusTarget = modal.querySelector('#btn-close-research-modal') || modal.querySelector('button');
                if (focusTarget) focusTarget.focus();
            }
        }

        function closeResearchModal() {
            if (modal) {
                modal.classList.add('hidden');
                modal.hidden = true;
                modal.setAttribute('inert', '');
                const trigger = document.getElementById('btn-research-eval');
                if (trigger) trigger.focus();
            }
        }

        if (btnClose && !btnClose.dataset.bound) {
            btnClose.dataset.bound = '1';
            btnClose.addEventListener('click', closeResearchModal);
        }
        if (modal && !modal.dataset.bound) {
            modal.dataset.bound = '1';
            modal.addEventListener('click', (e) => {
                if (e.target === modal) closeResearchModal();
            });
            global.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && modal && !modal.hidden) {
                    closeResearchModal();
                }
            });
        }

        return { open: openResearchModal, close: closeResearchModal, computeMetrics };
    }

    global.MozokResearchEval = {
        init: initResearchModule
    };
})(window);
