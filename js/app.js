/* ==========================================================================
   js/app.js — Controlador das 4 Etapas do CEJUSC Empresarial
   1. Tela Inicial (#landing-screen)
   2. Splash Editorial IGRDDS (3,8s — pulável por clique, Enter ou Esc)
   3. Lobby de Preparação com Carneirinhos + Seleção de Equipe
   4. Bancada de Trabalho Passo a Passo ("Um de Cada Vez") com suporte a
      múltiplos polos ativos e passivos + Espelho PJe opcional / manual
      + Cópia Rica PJe + Rascunho automático em sessionStorage contra F5
   ========================================================================== */

(function () {
  'use strict';

  const D = window.CejuscData;
  const U = window.CejuscUtils;
  const M = window.CejuscManual;

  const $ = (id) => document.getElementById(id);

  const THEME_STORAGE_KEY = 'cejusc_theme_mode_v4';
  const TEAM_STORAGE_KEY = 'cejusc_team_prefs_v4';
  const DRAFT_SESSION_KEY = 'cejusc_workbench_draft_v4';

  const SPLASH_DURATION_MS = 3800;
  const LOBBY_TRANSITION_MS = 800;

  let splashTimer = null;
  let isTransitioning = false;

  /* ---------- Estado Padrão do Aplicativo ---------- */
  function createDefaultParty(isPassivo) {
    return {
      nome: '',
      doc: '',
      telefone: '',
      citacaoId: '',
      genero: 'a',
      generoManual: false,
      presente: true,
      prepostoTipo: 'nao', // nao | oficial | avulso
      prepostoQualidade: 'preposto', // preposto | proprietario
      prepostoOficialId: D.PREPOSTOS_OFICIAIS[0].id,
      prepostoNome: '',
      prepostoCpf: '',
      prepostoGenero: 'F',
      atoTipo: 'dispensa', // dispensa | id
      atoId: '',
      cartaTipo: 'juntada', // juntada | prazo
      cartaId: '',
      cartaPrazoDias: 5,
      temAdv: false,
      advNome: '',
      advGenero: 'F',
      advOab: '',
      advSituacao: 'procuracao', // procuracao | substabelecimento | prazo
      advProcId: '',
      advPrazoDias: 5,
      // Ausência
      ausenciaMotivo: isPassivo ? 'mandado_negativo' : 'injustificada',
      ausenciaIntimacaoId: '',
      ausenciaCertId: '',
      ausenciaArId: '',
      ausenciaPetId: ''
    };
  }

  function createDefaultVariaveis() {
    return {
      acordoValorTotal: '',
      acordoParcelamento: 'parcelado', // unica | parcelado | entrada_parcelas
      acordoValorEntrada: '',
      acordoEntradaNoAto: true,
      acordoDataEntrada: '',
      acordoQtdParcelas: '2',
      acordoValorParcela: '',
      acordoDataPrimeira: '',
      acordoDiaDemais: '',
      acordoFormaPagamento: 'pix',
      acordoPixChave: '',
      acordoDadosBancarios: '',
      acordoMulta: '10',
      acordoAtrasoDias: '5',
      acordoObservacao: '',
      redesigTipo: 'endereco_informado',
      redesigEndereco: '',
      redesigPetId: '',
      redesigWhatsapp: '',
      redesigPrazoDias: '5',
      reveliaProvas: 'sem_provas',
      reveliaCertId: '',
      reveliaPrazoDoc: 'nao',
      consultaTipo: 'mandado',
      consultaMandadoId: '',
      consultaPrecatoriaId: '',
      pesquisaPrazoDias: '15',
      pesquisaSistemas: 'SISBAJUD e INFOJUD',
      extincaoCustas: 'se_aplicavel',
      suspensaoPrazoDias: '30',
      suspensaoMotivo: 'encontra-se em viagem e não informou a data de seu retorno a Macapá',
      obitoAcao: 'suspensao_15',
      obitoCertId: '',
      baixadaAcao: 'manifestacao_5',
      baixadaCertId: '',
      aijData: '',
      aijHorario: '09:15',
      aijLink: 'https://us02web.zoom.us/j/9670489274',
      aijReuniaoId: '967 048 9274',
      aijMotivo: '',
      infrutiferaObs: '',
      reqPosJulgamento: false,
      reqPosNovaAudiencia: false,
      reqNegPrazoEndereco: false,
      reqNegPesquisa: false,
      reqOutroEspecifico: ''
    };
  }

  function createDefaultOuvinte() {
    return {
      nome: '',
      cpf: '',
      matricula: ''
    };
  }

  const FICHA_STATUS_VALIDOS = ['REDESIGNADA', 'ACORDO', 'EXTINTA', 'NEGATIVA'];

  function normalizeFichaStatus(val) {
    const up = String(val || '').trim().toUpperCase();
    if (FICHA_STATUS_VALIDOS.includes(up)) return up;
    if (up === 'INFRUTÍFERA' || up === 'INFRUTIFERA' || up === 'REVELIA') return 'NEGATIVA';
    if (up === 'PENDENTE') return 'REDESIGNADA';
    return 'NEGATIVA';
  }

  function createDefaultFicha() {
    return {
      data: U.getTodayInfo().numerica,
      responsavel: '',
      razaoSocial: '',
      cpfCnpjAtivo: '',
      endereco: 'X',
      email: 'X',
      telefone: 'X',
      nomeRequerida: '',
      cpfCnpjRequerida: '',
      contatoRequerida: 'x',
      preposto: 'x',
      natureza: 'PROCESSUAL',
      descricao: '',
      status: 'REDESIGNADA'
    };
  }

  function createDefaultState() {
    const savedTeam = loadTeamPrefs();
    return {
      screen: 'landing',
      step: 1,
      conciliadorId: savedTeam.conciliadorId,
      juizId: savedTeam.juizId,
      horario: D.HORARIOS_PAUTA[0],
      fase: 'conhecimento',
      ativos: [createDefaultParty(false)],
      passivos: [createDefaultParty(true)],
      activeAtivoIdx: 0,
      activePassivoIdx: 0,
      ouvinte: {
        ativo: false,
        lista: [createDefaultOuvinte()],
        activeIdx: 0
      },
      modelo: 'acordo_conhecimento',
      modeloManual: false,
      variaveis: createDefaultVariaveis(),
      ficha: createDefaultFicha(),
      termoHtml: '',
      termoMarkdown: ''
    };
  }

  let state = createDefaultState();

  function getActiveParty(prefix) {
    const isPassivo = prefix === 'passivo';
    const list = isPassivo ? state.passivos : state.ativos;
    const idxKey = isPassivo ? 'activePassivoIdx' : 'activeAtivoIdx';
    if (!Array.isArray(list) || list.length === 0) {
      if (isPassivo) state.passivos = [createDefaultParty(true)];
      else state.ativos = [createDefaultParty(false)];
      state[idxKey] = 0;
    }
    const curList = isPassivo ? state.passivos : state.ativos;
    if (state[idxKey] < 0 || state[idxKey] >= curList.length) {
      state[idxKey] = 0;
    }
    return curList[state[idxKey]];
  }

  /* ---------- Persistência (localStorage para Tema/Equipe + sessionStorage para Rascunho F5) ---------- */
  function loadTeamPrefs() {
    const fallback = {
      conciliadorId: 'igor',
      juizId: 'eleusa'
    };
    try {
      const raw = localStorage.getItem(TEAM_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const concId = parsed.conciliadorId === 'dinaura' ? 'nara' : parsed.conciliadorId;
      return {
        conciliadorId: D.CONCILIADORES.some(c => c.id === concId) ? concId : fallback.conciliadorId,
        juizId: D.JUIZES.some(j => j.id === parsed.juizId) ? parsed.juizId : fallback.juizId
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveTeamPrefs() {
    try {
      localStorage.setItem(TEAM_STORAGE_KEY, JSON.stringify({
        conciliadorId: state.conciliadorId,
        juizId: state.juizId
      }));
    } catch (_) { /* ignore */ }
  }

  function saveDraftToSession() {
    try {
      sessionStorage.setItem(DRAFT_SESSION_KEY, JSON.stringify(state));
    } catch (_) { /* ignore */ }
  }

  function loadDraftFromSession() {
    try {
      const raw = sessionStorage.getItem(DRAFT_SESSION_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return false;

      const base = createDefaultState();
      state = Object.assign(base, parsed);

      // Migração compatível com rascunhos anteriores (single -> arrays)
      if (Array.isArray(parsed.ativos) && parsed.ativos.length > 0) {
        state.ativos = parsed.ativos.map(p => Object.assign(createDefaultParty(false), p || {}));
      } else if (parsed.ativo) {
        state.ativos = [Object.assign(createDefaultParty(false), parsed.ativo)];
      } else {
        state.ativos = [createDefaultParty(false)];
      }

      if (Array.isArray(parsed.passivos) && parsed.passivos.length > 0) {
        state.passivos = parsed.passivos.map(p => Object.assign(createDefaultParty(true), p || {}));
      } else if (parsed.passivo) {
        state.passivos = [Object.assign(createDefaultParty(true), parsed.passivo)];
      } else {
        state.passivos = [createDefaultParty(true)];
      }

      state.activeAtivoIdx = Math.min(Math.max(0, Number(parsed.activeAtivoIdx) || 0), state.ativos.length - 1);
      state.activePassivoIdx = Math.min(Math.max(0, Number(parsed.activePassivoIdx) || 0), state.passivos.length - 1);

      const rawOuv = parsed.ouvinte || {};
      let ouvLista = [];
      if (Array.isArray(rawOuv.lista) && rawOuv.lista.length > 0) {
        ouvLista = rawOuv.lista.map(o => Object.assign(createDefaultOuvinte(), o || {}));
      } else if (rawOuv.nomes && String(rawOuv.nomes).trim()) {
        ouvLista = [Object.assign(createDefaultOuvinte(), { nome: String(rawOuv.nomes).trim() })];
      } else {
        ouvLista = [createDefaultOuvinte()];
      }
      state.ouvinte = {
        ativo: Boolean(rawOuv.ativo),
        lista: ouvLista,
        activeIdx: Math.min(Math.max(0, Number(rawOuv.activeIdx) || 0), ouvLista.length - 1)
      };
      state.variaveis = Object.assign(createDefaultVariaveis(), parsed.variaveis || {});
      state.ficha = Object.assign(createDefaultFicha(), parsed.ficha || {});

      if (state.conciliadorId === 'dinaura') state.conciliadorId = 'nara';
      if (!D.CONCILIADORES.some(c => c.id === state.conciliadorId)) state.conciliadorId = 'igor';
      if (!D.JUIZES.some(j => j.id === state.juizId)) state.juizId = 'eleusa';
      if (!D.HORARIOS_PAUTA.includes(state.horario)) state.horario = D.HORARIOS_PAUTA[0];
      if (!D.MODELOS_DESFECHO.some(m => m.id === state.modelo)) state.modelo = 'acordo_conhecimento';
      return true;
    } catch (_) {
      return false;
    }
  }

  function clearDraftSession() {
    try {
      sessionStorage.removeItem(DRAFT_SESSION_KEY);
    } catch (_) { /* ignore */ }
  }

  /* ---------- Toast ---------- */
  let toastHideTimer = null;

  function showToast(message, type) {
    const container = $('toastContainer');
    if (!container) return;
    clearTimeout(toastHideTimer);
    container.innerHTML = '';
    const div = document.createElement('div');
    div.className = 'toast' + (type ? ' ' + type : '');
    div.textContent = message;
    container.appendChild(div);
    toastHideTimer = setTimeout(() => {
      div.style.opacity = '0';
      div.style.transition = 'opacity 0.2s ease';
      setTimeout(() => div.remove(), 220);
    }, 3000);
  }

  /* ---------- Tema Claro / Escuro ---------- */
  function getSavedTheme() {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
    } catch (_) {
      return 'light';
    }
  }

  function applyTheme(mode) {
    const isDark = mode === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch (_) { /* ignore */ }

    document.querySelectorAll('.theme-toggle-btn').forEach(btn => {
      const moon = btn.querySelector('.icon-moon');
      const sun = btn.querySelector('.icon-sun');
      if (moon) moon.classList.toggle('hidden', isDark);
      if (sun) sun.classList.toggle('hidden', !isDark);
      btn.title = isDark ? 'Mudar para modo claro' : 'Mudar para modo escuro';
    });
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  /* ---------- Navegação entre as 5 Etapas ---------- */
  function showScreen(screenName) {
    $('landing-screen').classList.toggle('hidden', screenName !== 'landing');
    $('lobby-screen').classList.toggle('hidden', screenName !== 'lobby');
    $('workbench-screen').classList.toggle('hidden', screenName !== 'workbench');
    $('ficha-screen').classList.toggle('hidden', screenName !== 'ficha');
    state.screen = screenName;
    saveDraftToSession();
  }

  function startSplashToLobby() {
    if (isTransitioning) return;
    isTransitioning = true;

    const landing = $('landing-screen');
    const splash = $('splash-screen');

    landing.classList.add('fade-out');

    setTimeout(() => {
      landing.classList.add('hidden');
      landing.classList.remove('fade-out');

      splash.classList.remove('hidden', 'fade-out', 'visible', 'animating');
      void splash.offsetWidth;
      splash.classList.add('visible', 'animating');
      splash.focus();

      clearTimeout(splashTimer);
      splashTimer = setTimeout(() => {
        finishSplashToLobby();
      }, SPLASH_DURATION_MS);
    }, 200);
  }

  function finishSplashToLobby() {
    const splash = $('splash-screen');
    if (splash.classList.contains('hidden')) return;

    clearTimeout(splashTimer);
    splashTimer = null;
    splash.classList.add('fade-out');

    setTimeout(() => {
      splash.classList.add('hidden');
      splash.classList.remove('visible', 'animating', 'fade-out');
      isTransitioning = false;
      renderLobbySelectors();
      showScreen('lobby');
    }, 340);
  }

  function confirmLobbyToWorkbench() {
    if (isTransitioning) return;
    isTransitioning = true;
    saveTeamPrefs();
    updateTopbarTeamSummary();

    const trans = $('lobbyTransition');
    trans.classList.remove('hidden');
    void trans.offsetWidth;
    trans.classList.add('visible');

    setTimeout(() => {
      showScreen('workbench');
      trans.classList.remove('visible');
      setTimeout(() => {
        trans.classList.add('hidden');
        isTransitioning = false;
      }, 220);
    }, LOBBY_TRANSITION_MS);
  }

  /* ---------- Lobby (Etapa 3) ---------- */
  function renderLobbySelectors() {
    const concGrid = $('lobbyConciliadorGrid');
    const juizGrid = $('lobbyJuizGrid');

    concGrid.innerHTML = D.CONCILIADORES.map(c => {
      const selected = c.id === state.conciliadorId;
      const titulo = c.rotulo || c.nome;
      const meta = c.titular ? 'Conciliador(a) Judicial • Sem supervisão' : 'Conciliador(a) em Formação';
      return `
        <button type="button" class="choice-card ${selected ? 'selected' : ''}" data-lobby-conc="${c.id}" role="radio" aria-checked="${selected}">
          <span class="choice-title">${U.escapeHtml(titulo)}</span>
          <span class="choice-meta">${meta}</span>
        </button>
      `;
    }).join('');

    juizGrid.innerHTML = D.JUIZES.map(j => {
      const selected = j.id === state.juizId;
      const cargo = j.genero === 'M' ? 'MM. Juiz' : 'MMª Juíza';
      return `
        <button type="button" class="choice-card ${selected ? 'selected' : ''}" data-lobby-juiz="${j.id}" role="radio" aria-checked="${selected}">
          <span class="choice-title">${U.escapeHtml(j.nome)}</span>
          <span class="choice-meta">${cargo}</span>
        </button>
      `;
    }).join('');
  }

  function updateTopbarTeamSummary() {
    const conc = D.CONCILIADORES.find(c => c.id === state.conciliadorId) || D.CONCILIADORES[0];
    const juiz = D.JUIZES.find(j => j.id === state.juizId) || D.JUIZES[0];
    $('activeTeamSummary').textContent = `${conc.curto} • ${juiz.curto}`;
  }

  function populateModeloSelectByRito(rito) {
    const targetRito = rito === 'execucao' ? 'execucao' : 'conhecimento';
    const filtrados = D.MODELOS_DESFECHO.filter(m => m.rito === targetRito);
    const gruposModelos = [];
    const gruposMapa = Object.create(null);

    filtrados.forEach(m => {
      const cat = m.categoria || 'Outros';
      if (!gruposMapa[cat]) {
        gruposMapa[cat] = [];
        gruposModelos.push({ categoria: cat, itens: gruposMapa[cat] });
      }
      gruposMapa[cat].push(m);
    });

    $('selModelo').innerHTML = gruposModelos
      .map(g =>
        `<optgroup label="${U.escapeHtml(g.categoria)}">` +
        g.itens.map(m => `<option value="${m.id}">${U.escapeHtml(m.titulo)}</option>`).join('') +
        `</optgroup>`
      ).join('');

    if (!filtrados.some(m => m.id === state.modelo) && filtrados.length > 0) {
      state.modelo = filtrados[0].id;
    }
    $('selModelo').value = state.modelo;
  }

  /* ---------- População Inicial dos Selects da Bancada ---------- */
  function populateStaticSelects() {
    const manhaOpts = D.HORARIOS_MANHA.map(h => `<option value="${h}">${h}</option>`).join('');
    const tardeOpts = D.HORARIOS_TARDE.map(h => `<option value="${h}">${h}</option>`).join('');
    $('selHorario').innerHTML = `
      <optgroup label="Manhã (08:30 às 11:00)">${manhaOpts}</optgroup>
      <optgroup label="Tarde (14:00 às 17:00)">${tardeOpts}</optgroup>
    `;

    const prepOpts = D.PREPOSTOS_OFICIAIS.map(p => `<option value="${p.id}">${U.escapeHtml(p.nome)}</option>`).join('');
    $('ativoPrepostoOficial').innerHTML = prepOpts;
    $('passivoPrepostoOficial').innerHTML = prepOpts;

    $('ativoAusenciaMotivo').innerHTML = D.AUSENCIA_ATIVO_OPCOES
      .map(o => `<option value="${o.id}">${U.escapeHtml(o.label)}</option>`).join('');
    $('passivoAusenciaMotivo').innerHTML = D.AUSENCIA_PASSIVO_OPCOES
      .map(o => `<option value="${o.id}">${U.escapeHtml(o.label)}</option>`).join('');

    populateModeloSelectByRito(state.fase);

    $('modalSelConciliador').innerHTML = D.CONCILIADORES
      .map(c => `<option value="${c.id}">${U.escapeHtml(c.rotulo ? `${c.rotulo} (${c.nome})` : c.nome)}</option>`).join('');
    $('modalSelJuiz').innerHTML = D.JUIZES
      .map(j => `<option value="${j.id}">${U.escapeHtml(j.nome)} (${j.genero === 'M' ? 'MM. Juiz' : 'MMª Juíza'})</option>`).join('');
  }

  /* ---------- Gestão de Múltiplos Polos Ativos e Passivos ---------- */
  function addParty(prefix) {
    const isPassivo = prefix === 'passivo';
    const list = isPassivo ? state.passivos : state.ativos;
    list.push(createDefaultParty(isPassivo));
    if (isPassivo) state.activePassivoIdx = list.length - 1;
    else state.activeAtivoIdx = list.length - 1;

    renderEntradaModoUI();
    renderPartyUI(prefix);
    saveDraftToSession();
  }

  function removeParty(prefix, idx) {
    const isPassivo = prefix === 'passivo';
    const list = isPassivo ? state.passivos : state.ativos;
    if (list.length <= 1) return;
    list.splice(idx, 1);
    const idxKey = isPassivo ? 'activePassivoIdx' : 'activeAtivoIdx';
    if (state[idxKey] >= list.length) state[idxKey] = list.length - 1;

    state.modeloManual = false;
    syncModelIfAutomatic();
    renderEntradaModoUI();
    renderPartyUI(prefix);
    saveDraftToSession();
  }

  function renderPartyTabs(prefix) {
    const isPassivo = prefix === 'passivo';
    const list = isPassivo ? state.passivos : state.ativos;
    const activeIdx = isPassivo ? state.activePassivoIdx : state.activeAtivoIdx;
    const baseLabel = isPassivo ? 'Passivo' : 'Ativo';
    const bar = $(isPassivo ? 'passivoTabsBar' : 'ativoTabsBar');

    const tabsHtml = list.map((p, i) => {
      const isActive = i === activeIdx;
      const snippet = String(p.nome || '').trim();
      const label = snippet
        ? (snippet.length > 20 ? snippet.slice(0, 20) + '…' : snippet)
        : `${baseLabel} ${i + 1}`;
      const canRemove = list.length > 1;
      return `
        <div class="party-tab ${isActive ? 'active' : ''}" data-select-party="${prefix}" data-idx="${i}">
          <span class="party-tab-dot ${p.presente ? '' : 'ausente'}" aria-hidden="true"></span>
          <span class="party-tab-text" role="button" tabindex="0">${i + 1}. ${U.escapeHtml(label)}</span>
          ${canRemove ? `<button type="button" class="party-tab-remove" data-remove-party="${prefix}" data-idx="${i}" title="Remover ${baseLabel} ${i + 1}" aria-label="Remover">✕</button>` : ''}
        </div>
      `;
    }).join('');

    bar.innerHTML = tabsHtml + `
      <button type="button" class="btn-add-mini" data-add-party="${prefix}">+ Adicionar Polo ${baseLabel}</button>
    `;
  }

  /* ---------- Sincronização Automática do Modelo (Passo 4 — Respeitando Rito Estrito) ---------- */
  function computeRecommendedModel() {
    const isExec = state.fase === 'execucao';
    const allAtivosAusentesInjust = state.ativos.every(a => !a.presente && a.ausenciaMotivo === 'injustificada');
    if (allAtivosAusentesInjust) {
      return isExec ? 'execucao_extincao' : 'extincao_art51';
    }

    const algumPassivoPresente = state.passivos.some(p => p.presente);
    if (!algumPassivoPresente) {
      if (state.passivos.some(p => p.ausenciaMotivo === 'carta_precatoria')) {
        state.variaveis.consultaTipo = 'precatoria';
        return isExec ? 'execucao_consulta_secretaria' : 'consulta_secretaria';
      }
      if (state.passivos.some(p => p.ausenciaMotivo === 'sem_retorno')) {
        return isExec ? 'execucao_consulta_secretaria' : 'consulta_secretaria';
      }
      if (state.passivos.some(p => p.ausenciaMotivo === 'revelia')) {
        return isExec ? 'execucao_infrutifera' : 'revelia_art20';
      }
      if (state.passivos.some(p => p.ausenciaMotivo === 'obito')) {
        return isExec ? 'execucao_suspensao' : 'obito';
      }
      if (state.passivos.some(p => p.ausenciaMotivo === 'empresa_baixada')) {
        return isExec ? 'execucao_suspensao' : 'empresa_baixada';
      }
      if (state.passivos.some(p => p.ausenciaMotivo === 'mandado_negativo' || p.ausenciaMotivo === 'peticionou')) {
        return isExec ? 'execucao_redesignacao' : 'redesignacao_novo_endereco';
      }
    }

    if (state.ativos.every(a => !a.presente && a.ausenciaMotivo === 'peticionou')) {
      return isExec ? 'execucao_redesignacao' : 'redesignacao_novo_endereco';
    }

    return isExec ? 'acordo_execucao' : 'acordo_conhecimento';
  }

  function syncModelIfAutomatic() {
    if (!state.modeloManual) {
      const rec = computeRecommendedModel();
      state.modelo = rec;
      const firstCert = (state.passivos.find(p => p.ausenciaCertId) || {}).ausenciaCertId || '';
      const firstPet = (state.ativos.find(a => a.ausenciaPetId) || {}).ausenciaPetId || '';
      if (rec === 'revelia_art20' && firstCert && !state.variaveis.reveliaCertId) {
        state.variaveis.reveliaCertId = firstCert;
      }
      if (rec === 'obito' && firstCert && !state.variaveis.obitoCertId) {
        state.variaveis.obitoCertId = firstCert;
      }
      if (rec === 'empresa_baixada' && firstCert && !state.variaveis.baixadaCertId) {
        state.variaveis.baixadaCertId = firstCert;
      }
      if (rec === 'redesignacao_novo_endereco' && firstPet && !state.variaveis.redesigPetId) {
        state.variaveis.redesigPetId = firstPet;
      }
    }
  }

  /* ---------- Renderização dos Passos & Sincronia UI <-> State ---------- */
  function setStep(stepNum) {
    const n = Math.max(1, Math.min(4, parseInt(stepNum, 10) || 1));
    state.step = n;

    document.querySelectorAll('.step-panel').forEach(panel => {
      panel.classList.toggle('hidden', Number(panel.dataset.stepPanel) !== n);
    });

    document.querySelectorAll('.step-pill').forEach(pill => {
      const pNum = Number(pill.dataset.step);
      pill.classList.toggle('active', pNum === n);
      pill.classList.toggle('completed', pNum < n);
      pill.setAttribute('aria-selected', pNum === n ? 'true' : 'false');
    });

    $('stepperProgressFill').style.width = `${n * 25}%`;
    $('btnStepPrev').disabled = n === 1;
    $('btnStepNext').classList.toggle('hidden', n === 4);
    $('btnGerarTermo').classList.toggle('hidden', n !== 4);

    if (n === 1) renderEntradaModoUI();
    if (n === 2) renderPartyUI('ativo');
    if (n === 3) renderPartyUI('passivo');
    if (n === 4) {
      syncModelIfAutomatic();
      renderStep4UI();
    }

    const body = document.querySelector('.stepper-body');
    if (body) body.scrollTop = 0;

    saveDraftToSession();
  }

  function updateHorarioHint() {
    const r = U.getSlotTimeRange(state.horario);
    $('horarioRangeHint').textContent = `${r.inicial} às ${r.final} (intervalo de 15 min)`;
  }

  function updateFaseLabels() {
    const isExec = state.fase === 'execucao';
    document.querySelectorAll('[data-fase]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.fase === state.fase);
    });
    $('faseHint').textContent = isExec
      ? 'Exequente / Executada • Apenas modelos de Execução'
      : 'Requerente / Requerida • Apenas modelos de Conhecimento';
    $('manualAtivoNomeLabel').textContent = isExec ? 'Polo Ativo (Exequente)' : 'Polo Ativo (Requerente)';
    $('manualPassivoNomeLabel').textContent = isExec ? 'Polo Passivo (Executada)' : 'Polo Passivo (Requerida)';
    $('step2Title').textContent = isExec
      ? 'Passo 2 — Polo Ativo (Exequente)'
      : 'Passo 2 — Polo Ativo (Autor / Requerente)';
    $('step3Title').textContent = isExec
      ? 'Passo 3 — Polo Passivo (Executado/a) & Ouvinte'
      : 'Passo 3 — Polo Passivo (Réu / Requerida) & Ouvinte';
    populateModeloSelectByRito(state.fase);
  }

  function renderManualList(prefix) {
    const isPassivo = prefix === 'passivo';
    const list = isPassivo ? state.passivos : state.ativos;
    const container = $(isPassivo ? 'manualPassivosList' : 'manualAtivosList');
    const canRemove = list.length > 1;

    container.innerHTML = list.map((p, idx) => `
      <div class="manual-party-row">
        <input
          type="text"
          class="control"
          data-manual-nome="${prefix}"
          data-idx="${idx}"
          value="${U.escapeHtml(p.nome || '')}"
          placeholder="Nome / Razão Social (${idx + 1})"
        />
        <input
          type="text"
          class="control"
          data-manual-doc="${prefix}"
          data-idx="${idx}"
          value="${U.escapeHtml(p.doc || '')}"
          placeholder="CPF ou CNPJ"
        />
        ${canRemove ? `<button type="button" class="btn-row-remove" data-manual-remove="${prefix}" data-idx="${idx}" title="Remover" aria-label="Remover">✕</button>` : '<span></span>'}
      </div>
    `).join('');
  }

  function renderEntradaModoUI() {
    renderManualList('ativo');
    renderManualList('passivo');
  }

  function inferPartyGenero(nome, doc) {
    if (U.isLikelyPJ(nome, doc)) return 'a';
    if (!String(nome || '').trim()) return 'a';
    return U.inferGenderFromFirstName(nome) === 'M' ? 'o' : 'a';
  }

  function renderPartyUI(prefix) {
    const isPassivo = prefix === 'passivo';
    const p = getActiveParty(prefix);

    renderPartyTabs(prefix);

    $(`${prefix}Nome`).value = p.nome || '';
    $(`${prefix}Doc`).value = p.doc || '';
    const telEl = $(`${prefix}Telefone`);
    if (telEl) telEl.value = p.telefone || '';
    if (isPassivo) {
      const citEl = $('passivoCitacaoId');
      if (citEl) citEl.value = p.citacaoId || '';
    }

    if (isPassivo) {
      document.querySelectorAll('[data-passivo-gen]').forEach(b => {
        b.classList.toggle('active', b.dataset.passivoGen === (p.genero === 'o' ? 'o' : 'a'));
      });
    }

    document.querySelectorAll(`[data-${prefix}-presenca]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Presenca`] === (p.presente ? 'presente' : 'ausente'));
    });

    $(`${prefix}PresenteBox`).classList.toggle('hidden', !p.presente);
    $(`${prefix}AusenteBox`).classList.toggle('hidden', p.presente);

    // Representante da Empresa (Preposto vs. Proprietário / Sócio-Administrador)
    const qualidade = p.prepostoQualidade === 'proprietario' ? 'proprietario' : 'preposto';
    document.querySelectorAll(`[data-${prefix}-preposto]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Preposto`] === p.prepostoTipo);
    });
    document.querySelectorAll(`[data-${prefix}-qualidade]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Qualidade`] === qualidade);
    });
    $(`${prefix}RepQualidadeWrap`).classList.toggle('hidden', p.prepostoTipo === 'nao');
    $(`${prefix}PrepostoOficialWrap`).classList.toggle('hidden', p.prepostoTipo !== 'oficial');
    $(`${prefix}PrepostoAvulsoWrap`).classList.toggle('hidden', p.prepostoTipo !== 'avulso');
    $(`${prefix}AtoWrap`).classList.toggle('hidden', p.prepostoTipo === 'nao' || qualidade !== 'proprietario');
    $(`${prefix}CartaWrap`).classList.toggle('hidden', p.prepostoTipo === 'nao' || qualidade === 'proprietario');

    const atoTipo = p.atoTipo === 'id' ? 'id' : 'dispensa';
    document.querySelectorAll(`[data-${prefix}-ato]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Ato`] === atoTipo);
    });
    $(`${prefix}AtoIdWrap`).classList.toggle('hidden', atoTipo !== 'id');
    $(`${prefix}AtoId`).value = p.atoId || '';

    $(`${prefix}PrepostoOficial`).value = p.prepostoOficialId || D.PREPOSTOS_OFICIAIS[0].id;
    const foundOf = D.PREPOSTOS_OFICIAIS.find(item => item.id === $(`${prefix}PrepostoOficial`).value);
    mostrarCpfPreposto(prefix, foundOf);

    $(`${prefix}PrepostoNome`).value = p.prepostoNome || '';
    $(`${prefix}PrepostoCpf`).value = p.prepostoCpf || '';
    document.querySelectorAll(`[data-${prefix}-prepgen]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Prepgen`] === p.prepostoGenero);
    });

    // Carta de preposição
    document.querySelectorAll(`[data-${prefix}-carta]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Carta`] === p.cartaTipo);
    });
    $(`${prefix}CartaIdWrap`).classList.toggle('hidden', p.cartaTipo !== 'juntada');
    $(`${prefix}CartaPrazoWrap`).classList.toggle('hidden', p.cartaTipo !== 'prazo');
    $(`${prefix}CartaId`).value = p.cartaId || '';
    $(`${prefix}CartaPrazoDias`).value = p.cartaPrazoDias || 5;

    // Advogado toggle
    document.querySelectorAll(`[data-${prefix}-adv]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Adv`] === (p.temAdv ? 'sim' : 'nao'));
    });

    // Ausência
    $(`${prefix}AusenciaMotivo`).value = p.ausenciaMotivo;

    let showAdvFields = false;
    if (!isPassivo) {
      $('ativoAusenciaInjustWrap').classList.toggle('hidden', p.ausenciaMotivo !== 'injustificada');
      $('ativoAusenciaIntimacaoId').value = p.ausenciaIntimacaoId || '';

      showAdvFields = (p.presente && p.temAdv)
        || (!p.presente && (p.ausenciaMotivo === 'so_advogado' || (p.ausenciaMotivo === 'peticionou' && (p.temAdv || p.advNome))));
      $('ativoAdvTitle').textContent = (!p.presente && p.ausenciaMotivo === 'so_advogado')
        ? 'Advogado(a) Presente na Sessão — Polo Ativo'
        : 'Dados do(a) Advogado(a) — Polo Ativo';
    } else {
      const m = p.ausenciaMotivo;
      const showCert = ['mandado_negativo', 'sem_retorno', 'carta_precatoria', 'revelia', 'obito', 'empresa_baixada'].includes(m);
      const showAr = ['mandado_negativo', 'revelia'].includes(m);
      $('passivoAusenciaCertWrap').classList.toggle('hidden', !showCert);
      $('passivoAusenciaArWrap').classList.toggle('hidden', !showAr);

      const certLabels = {
        mandado_negativo: 'ID da Certidão negativa (opcional)',
        sem_retorno: 'ID do Mandado expedido (opcional)',
        carta_precatoria: 'ID da Carta Precatória (opcional)',
        revelia: 'ID da Certidão de citação positiva (opcional)',
        obito: 'ID da Certidão / Documento de óbito (opcional)',
        empresa_baixada: 'ID da Certidão / Comprovante de baixa (opcional)'
      };
      $('passivoAusenciaCertLabel').textContent = certLabels[m] || 'ID da Certidão (opcional)';
      $('passivoAusenciaArLabel').textContent = m === 'revelia'
        ? 'ID do AR positivo (opcional)'
        : 'ID do AR negativo (opcional)';
      $('passivoAusenciaCertId').value = p.ausenciaCertId || '';
      $('passivoAusenciaArId').value = p.ausenciaArId || '';

      showAdvFields = (p.presente && p.temAdv)
        || (!p.presente && m === 'peticionou' && (p.temAdv || p.advNome));
    }

    $(`${prefix}AdvFieldsWrap`).classList.toggle('hidden', !showAdvFields);
    $(`${prefix}AdvNome`).value = p.advNome || '';
    $(`${prefix}AdvOab`).value = p.advOab || '';
    const advSit = p.advSituacao || 'procuracao';
    $(`${prefix}AdvSituacao`).value = advSit;
    $(`${prefix}AdvDocIdWrap`).classList.toggle('hidden', advSit === 'prazo');
    $(`${prefix}AdvDocIdLabel`).textContent = advSit === 'substabelecimento'
      ? 'ID do Substabelecimento (opcional)'
      : 'ID da Procuração (opcional)';
    $(`${prefix}AdvProcId`).value = p.advProcId || '';
    $(`${prefix}AdvPrazoWrap`).classList.toggle('hidden', advSit !== 'prazo');
    $(`${prefix}AdvPrazoDias`).value = p.advPrazoDias || 5;
    document.querySelectorAll(`[data-${prefix}-advgen]`).forEach(b => {
      b.classList.toggle('active', b.dataset[`${prefix}Advgen`] === p.advGenero);
    });
  }

  function getActiveOuvinte() {
    if (!state.ouvinte || !Array.isArray(state.ouvinte.lista) || state.ouvinte.lista.length === 0) {
      state.ouvinte = {
        ativo: Boolean(state.ouvinte && state.ouvinte.ativo),
        lista: [createDefaultOuvinte()],
        activeIdx: 0
      };
    }
    if (state.ouvinte.activeIdx < 0 || state.ouvinte.activeIdx >= state.ouvinte.lista.length) {
      state.ouvinte.activeIdx = 0;
    }
    return state.ouvinte.lista[state.ouvinte.activeIdx];
  }

  function addOuvinte() {
    getActiveOuvinte();
    state.ouvinte.lista.push(createDefaultOuvinte());
    state.ouvinte.activeIdx = state.ouvinte.lista.length - 1;
    renderOuvinteUI();
    saveDraftToSession();
    setTimeout(() => $('ouvinteNome').focus(), 20);
  }

  function removeOuvinte(idx) {
    getActiveOuvinte();
    if (state.ouvinte.lista.length <= 1) return;
    state.ouvinte.lista.splice(idx, 1);
    if (state.ouvinte.activeIdx >= state.ouvinte.lista.length) {
      state.ouvinte.activeIdx = state.ouvinte.lista.length - 1;
    }
    renderOuvinteUI();
    saveDraftToSession();
  }

  function renderOuvinteTabs() {
    const bar = $('ouvinteTabsBar');
    if (!bar) return;
    getActiveOuvinte();
    const list = state.ouvinte.lista;
    const activeIdx = state.ouvinte.activeIdx;
    const canRemove = list.length > 1;

    const tabsHtml = list.map((o, i) => {
      const isActive = i === activeIdx;
      const snippet = String(o.nome || '').trim();
      const label = snippet
        ? (snippet.length > 20 ? snippet.slice(0, 20) + '…' : snippet)
        : `Acadêmico ${i + 1}`;
      return `
        <div class="party-tab ${isActive ? 'active' : ''}" data-select-ouvinte="${i}">
          <span class="party-tab-dot" aria-hidden="true"></span>
          <span class="party-tab-text" role="button" tabindex="0">${i + 1}. ${U.escapeHtml(label)}</span>
          ${canRemove ? `<button type="button" class="party-tab-remove" data-remove-ouvinte="${i}" title="Remover Acadêmico ${i + 1}" aria-label="Remover">✕</button>` : ''}
        </div>
      `;
    }).join('');

    bar.innerHTML = tabsHtml + `
      <button type="button" class="btn-add-mini" data-add-ouvinte="1">+ Adicionar Acadêmico</button>
    `;
  }

  function renderOuvinteUI() {
    const cur = getActiveOuvinte();
    $('ouvinteToggle').checked = Boolean(state.ouvinte.ativo);
    $('ouvinteInputWrap').classList.toggle('hidden', !state.ouvinte.ativo);
    renderOuvinteTabs();
    $('ouvinteNome').value = cur.nome || '';
    $('ouvinteCpf').value = cur.cpf || '';
    $('ouvinteMatricula').value = cur.matricula || '';
  }

  function renderRequerimentosCondicionaisHtml(v) {
    return `
      <div class="cond-req-stack">
        <div class="cond-req-group">
          <p class="cond-req-title">Bloco A — Caso a citação/intimação seja POSITIVA:</p>
          <label class="cond-check-row">
            <input type="checkbox" data-var-check="reqPosJulgamento" ${v.reqPosJulgamento ? 'checked' : ''} />
            <span>Julgamento antecipado do mérito</span>
          </label>
          <label class="cond-check-row">
            <input type="checkbox" data-var-check="reqPosNovaAudiencia" ${v.reqPosNovaAudiencia ? 'checked' : ''} />
            <span>Designação de nova audiência</span>
          </label>
        </div>

        <div class="cond-req-group">
          <p class="cond-req-title">Bloco B — Caso a citação/intimação seja NEGATIVA:</p>
          <label class="cond-check-row">
            <input type="checkbox" data-var-check="reqNegPrazoEndereco" ${v.reqNegPrazoEndereco ? 'checked' : ''} />
            <span>Concessão de prazo para indicação de novo endereço da parte requerida</span>
          </label>
          <label class="cond-check-row">
            <input type="checkbox" data-var-check="reqNegPesquisa" ${v.reqNegPesquisa ? 'checked' : ''} />
            <span>Pesquisa de endereço nos sistemas conveniados</span>
          </label>
        </div>

        <div class="field">
          <label for="varReqOutro">Outro requerimento específico da parte (opcional)</label>
          <input type="text" id="varReqOutro" class="control" data-var="reqOutroEspecifico" value="${U.escapeHtml(v.reqOutroEspecifico || '')}" placeholder="Ex.: juntada de comprovante atualizado em 05 dias..." />
        </div>
      </div>
    `;
  }

  /* ---------- Renderização Dinâmica do Passo 4 (Apenas Campos Variáveis do Modelo) ---------- */
  function renderStep4UI() {
    populateModeloSelectByRito(state.fase);
    $('selModelo').value = state.modelo;
    const modObj = D.MODELOS_DESFECHO.find(m => m.id === state.modelo) || D.MODELOS_DESFECHO[0];
    $('modeloSubtituloHint').textContent = modObj ? modObj.subtitulo : '';
    $('modeloAutoHint').textContent = state.modeloManual ? 'Seleção manual' : 'Sincronizado automaticamente';

    const v = state.variaveis;
    const firstCert = (state.passivos.find(p => p.ausenciaCertId) || {}).ausenciaCertId || '';
    const wrap = $('modeloVariaveisWrap');
    let html = '';

    if (state.modelo === 'acordo_conhecimento' || state.modelo === 'acordo_execucao') {
      const modoPag = v.acordoParcelamento || 'parcelado';
      const isUnica = modoPag === 'unica';
      const isEntrada = modoPag === 'entrada_parcelas';
      const isParcelado = modoPag === 'parcelado' || isEntrada;
      html = `
        <div class="card-section">
          <div class="field">
            <label>Forma de Pagamento do Acordo</label>
            <div class="segmented" role="group">
              <button type="button" class="seg-btn ${isUnica ? 'active' : ''}" data-var-seg="acordoParcelamento" data-val="unica">À Vista</button>
              <button type="button" class="seg-btn ${modoPag === 'parcelado' ? 'active' : ''}" data-var-seg="acordoParcelamento" data-val="parcelado">Parcelado</button>
              <button type="button" class="seg-btn ${isEntrada ? 'active' : ''}" data-var-seg="acordoParcelamento" data-val="entrada_parcelas">Entrada + Parcelas</button>
            </div>
          </div>

          <div class="form-row form-row-2">
            <div class="field">
              <label for="varAcordoTotal">Valor Total do Acordo (R$)</label>
              <input type="text" id="varAcordoTotal" class="control" data-var="acordoValorTotal" value="${U.escapeHtml(v.acordoValorTotal)}" placeholder="Ex.: 2.500,00" />
            </div>
            ${isEntrada ? `
            <div class="field">
              <label for="varAcordoEntrada">Valor da Entrada (R$)</label>
              <input type="text" id="varAcordoEntrada" class="control" data-var="acordoValorEntrada" value="${U.escapeHtml(v.acordoValorEntrada || '')}" placeholder="Ex.: 500,00" />
            </div>` : `
            <div class="field">
              <label for="varAcordoForma">Meio de Pagamento</label>
              <select id="varAcordoForma" class="control" data-var="acordoFormaPagamento">
                <option value="pix" ${v.acordoFormaPagamento === 'pix' ? 'selected' : ''}>PIX</option>
                <option value="boleto" ${v.acordoFormaPagamento === 'boleto' ? 'selected' : ''}>Boleto bancário</option>
                <option value="transferencia" ${v.acordoFormaPagamento === 'transferencia' ? 'selected' : ''}>Transferência bancária</option>
                <option value="direto" ${v.acordoFormaPagamento === 'direto' ? 'selected' : ''}>Pagamento direto</option>
              </select>
            </div>`}
          </div>

          ${isEntrada ? `
          <div class="form-row form-row-2">
            <div class="field">
              <label class="cond-check-row" style="margin-top: 4px;">
                <input type="checkbox" data-var-check="acordoEntradaNoAto" ${v.acordoEntradaNoAto ? 'checked' : ''} />
                <span>Entrada paga no ato (na presente audiência)</span>
              </label>
            </div>
            ${!v.acordoEntradaNoAto ? `
            <div class="field">
              <label for="varAcordoDataEntrada">Vencimento da Entrada</label>
              <input type="date" id="varAcordoDataEntrada" class="control" data-var="acordoDataEntrada" value="${U.escapeHtml(v.acordoDataEntrada || '')}" />
            </div>` : ''}
          </div>` : ''}

          ${isParcelado ? `
          <div class="form-row form-row-2">
            <div class="field">
              <label for="varAcordoQtd">${isEntrada ? 'Parcelas restantes (qtd.)' : 'Quantidade de Parcelas'}</label>
              <input type="number" id="varAcordoQtd" class="control" min="${isEntrada ? '1' : '2'}" max="120" data-var="acordoQtdParcelas" value="${U.escapeHtml(v.acordoQtdParcelas)}" />
            </div>
            <div class="field">
              <label for="varAcordoValParc">Valor de cada Parcela (R$)</label>
              <input type="text" id="varAcordoValParc" class="control" data-var="acordoValorParcela" value="${U.escapeHtml(v.acordoValorParcela)}" placeholder="Auto ou digite..." />
            </div>
          </div>` : ''}

          <div class="form-row form-row-2">
            <div class="field">
              <label for="varAcordoData1">${isEntrada ? 'Vencimento da 1ª Parcela Restante' : (isParcelado ? 'Vencimento da 1ª Parcela' : 'Data de Vencimento')}</label>
              <input type="date" id="varAcordoData1" class="control" data-var="acordoDataPrimeira" value="${U.escapeHtml(v.acordoDataPrimeira)}" />
            </div>
            ${isParcelado ? `
            <div class="field">
              <label for="varAcordoDia">Dia das demais parcelas</label>
              <input type="number" id="varAcordoDia" class="control" min="1" max="31" data-var="acordoDiaDemais" value="${U.escapeHtml(v.acordoDiaDemais)}" placeholder="Ex.: 10" />
            </div>` : ''}
          </div>

          ${isEntrada ? `
          <div class="field">
            <label for="varAcordoForma">Meio de Pagamento</label>
            <select id="varAcordoForma" class="control" data-var="acordoFormaPagamento">
              <option value="pix" ${v.acordoFormaPagamento === 'pix' ? 'selected' : ''}>PIX</option>
              <option value="boleto" ${v.acordoFormaPagamento === 'boleto' ? 'selected' : ''}>Boleto bancário</option>
              <option value="transferencia" ${v.acordoFormaPagamento === 'transferencia' ? 'selected' : ''}>Transferência bancária</option>
              <option value="direto" ${v.acordoFormaPagamento === 'direto' ? 'selected' : ''}>Pagamento direto</option>
            </select>
          </div>` : ''}

          ${v.acordoFormaPagamento === 'pix' ? `
          <div class="field">
            <label for="varAcordoPix">Chave PIX (opcional)</label>
            <input type="text" id="varAcordoPix" class="control" data-var="acordoPixChave" value="${U.escapeHtml(v.acordoPixChave)}" placeholder="CNPJ, CPF, e-mail, telefone ou chave aleatória" />
          </div>` : ''}

          ${v.acordoFormaPagamento === 'transferencia' ? `
          <div class="field">
            <label for="varAcordoBanc">Dados Bancários (opcional)</label>
            <input type="text" id="varAcordoBanc" class="control" data-var="acordoDadosBancarios" value="${U.escapeHtml(v.acordoDadosBancarios)}" placeholder="Banco, agência e conta" />
          </div>` : ''}

          <div class="form-row form-row-2">
            <div class="field">
              <label for="varAcordoMulta">Multa por descumprimento (%)</label>
              <input type="number" id="varAcordoMulta" class="control" min="1" max="50" data-var="acordoMulta" value="${U.escapeHtml(v.acordoMulta || '10')}" />
            </div>
            <div class="field">
              <label for="varAcordoAtraso">Atraso de parcela (dias)</label>
              <input type="number" id="varAcordoAtraso" class="control" min="1" max="30" data-var="acordoAtrasoDias" value="${U.escapeHtml(v.acordoAtrasoDias || '5')}" />
            </div>
          </div>

          <div class="field">
            <label for="varAcordoObs">Cláusula adicional (opcional)</label>
            <input type="text" id="varAcordoObs" class="control" data-var="acordoObservacao" value="${U.escapeHtml(v.acordoObservacao)}" placeholder="Ex.: Envio do comprovante pelo WhatsApp do advogado..." />
          </div>
        </div>
      `;
    } else if (state.modelo === 'redesignacao_novo_endereco' || state.modelo === 'execucao_redesignacao') {
      const tipo = v.redesigTipo || 'endereco_informado';
      const isPrazo = tipo === 'prazo_endereco';
      const isWhats = tipo === 'whatsapp';
      const isFora = tipo === 'fora_horario';
      html = `
        <div class="card-section">
          <div class="field">
            <label for="varRedesigTipo">Modalidade da Redesignação / Mandado</label>
            <select id="varRedesigTipo" class="control" data-var="redesigTipo">
              <option value="endereco_informado" ${tipo === 'endereco_informado' ? 'selected' : ''}>Novo endereço informado (Mandado padrão)</option>
              <option value="whatsapp" ${isWhats ? 'selected' : ''}>Mandado + Autorização de Citação via WhatsApp</option>
              <option value="fora_horario" ${isFora ? 'selected' : ''}>Mandado fora do horário previsto em lei (art. 212, § 2º, CPC)</option>
              <option value="prazo_endereco" ${isPrazo ? 'selected' : ''}>Conceder prazo p/ parte autora indicar endereço</option>
            </select>
          </div>

          ${!isPrazo ? `
          <div class="field">
            <label for="varRedesigEnd">${isFora ? 'Endereço para diligência (opcional)' : 'Endereço atualizado (opcional)'}</label>
            <input type="text" id="varRedesigEnd" class="control" data-var="redesigEndereco" value="${U.escapeHtml(v.redesigEndereco)}" placeholder="Ex.: Rua Três, nº 47, Conjunto Mônaco, Pedrinhas, Macapá/AP" />
          </div>
          ${isWhats ? (state.passivos.length >= 2 ? `
          <div class="field">
            <label>WhatsApp por Requerido (preencha apenas os que precisam de citação via WhatsApp)</label>
            <div class="conditional-stack">
              ${state.passivos.map((p, idx) => {
                const nomeP = String(p.nome || '').trim().toUpperCase() || `Requerido ${idx + 1}`;
                const valW = (v.redesigWhatsapps && v.redesigWhatsapps[idx]) ? v.redesigWhatsapps[idx] : '';
                return `
                  <div class="field">
                    <label for="varRedesigZap_${idx}">WhatsApp — ${U.escapeHtml(nomeP)}</label>
                    <input type="text" id="varRedesigZap_${idx}" class="control" data-var-whats-idx="${idx}" data-phone-mask="1" value="${U.escapeHtml(valW)}" placeholder="(00) 00000-0000" />
                  </div>
                `;
              }).join('')}
            </div>
          </div>` : `
          <div class="form-row form-row-2">
            <div class="field">
              <label for="varRedesigZap">Telefone / WhatsApp da parte requerida</label>
              <input type="text" id="varRedesigZap" class="control" data-var="redesigWhatsapp" data-phone-mask="1" value="${U.escapeHtml(v.redesigWhatsapp)}" placeholder="(00) 00000-0000" />
            </div>
            <div class="field">
              <label for="varRedesigZap2">2º Telefone / WhatsApp (opcional)</label>
              <input type="text" id="varRedesigZap2" class="control" data-var="redesigWhatsapp2" data-phone-mask="1" value="${U.escapeHtml(v.redesigWhatsapp2 || '')}" placeholder="(00) 00000-0000" />
            </div>
          </div>`) : ''}
          ${!isFora ? `
          <div class="field">
            <label for="varRedesigPetId">ID da Petição / Documento com endereço (opcional)</label>
            <input type="text" id="varRedesigPetId" class="control" data-var="redesigPetId" value="${U.escapeHtml(v.redesigPetId)}" placeholder="Ex.: 32368540" />
          </div>` : ''}` : `
          <div class="field">
            <label for="varRedesigPrazo">Prazo concedido (dias)</label>
            <input type="number" id="varRedesigPrazo" class="control" min="1" max="30" data-var="redesigPrazoDias" value="${U.escapeHtml(v.redesigPrazoDias || '5')}" />
          </div>`}

          ${renderRequerimentosCondicionaisHtml(v)}
        </div>
      `;
    } else if (state.modelo === 'pesquisa_sisbajud_infojud' || state.modelo === 'execucao_pesquisa_endereco') {
      html = `
        <div class="card-section">
          <div class="field">
            <label for="varPesqSisDef">Sistemas de Pesquisa Deferidos</label>
            <input type="text" id="varPesqSisDef" class="control" data-var="pesquisaSistemas" value="${U.escapeHtml(v.pesquisaSistemas || 'SISBAJUD e INFOJUD')}" placeholder="Ex.: SISBAJUD e INFOJUD" />
            <span class="field-hint">Gera o despacho oficial de pesquisa via sistemas conveniados.</span>
          </div>
        </div>
      `;
    } else if (state.modelo === 'revelia_art20') {
      const comProvas = v.reveliaProvas === 'com_provas';
      const prazoDoc = v.reveliaPrazoDoc || 'nao';
      html = `
        <div class="card-section">
          <div class="field">
            <label>Produção de Provas</label>
            <div class="segmented" role="group">
              <button type="button" class="seg-btn ${!comProvas ? 'active' : ''}" data-var-seg="reveliaProvas" data-val="sem_provas">Sem provas (Conclusos p/ Sentença)</button>
              <button type="button" class="seg-btn ${comProvas ? 'active' : ''}" data-var-seg="reveliaProvas" data-val="com_provas">Com provas (Devolver p/ AIJ)</button>
            </div>
          </div>
          <div class="form-row form-row-2">
            <div class="field">
              <label for="varRevCertId">ID da Certidão de citação positiva (opcional)</label>
              <input type="text" id="varRevCertId" class="control" data-var="reveliaCertId" value="${U.escapeHtml(v.reveliaCertId || firstCert)}" placeholder="Ex.: 30807324" />
            </div>
            <div class="field">
              <label for="varRevPrazoDoc">Prazo p/ juntada de documento (05 dias)</label>
              <select id="varRevPrazoDoc" class="control" data-var="reveliaPrazoDoc">
                <option value="nao" ${prazoDoc === 'nao' ? 'selected' : ''}>Não se aplica</option>
                <option value="substabelecimento" ${prazoDoc === 'substabelecimento' ? 'selected' : ''}>Substabelecimento (05 dias)</option>
                <option value="carta_preposicao" ${prazoDoc === 'carta_preposicao' ? 'selected' : ''}>Carta de Preposição (05 dias)</option>
              </select>
            </div>
          </div>
          ${renderRequerimentosCondicionaisHtml(v)}
        </div>
      `;
    } else if (state.modelo === 'consulta_secretaria' || state.modelo === 'execucao_consulta_secretaria') {
      const isPrec = v.consultaTipo === 'precatoria';
      html = `
        <div class="card-section">
          <div class="field">
            <label>Objeto da Consulta à Secretaria</label>
            <div class="segmented" role="group">
              <button type="button" class="seg-btn ${!isPrec ? 'active' : ''}" data-var-seg="consultaTipo" data-val="mandado">Mandado pendente</button>
              <button type="button" class="seg-btn ${isPrec ? 'active' : ''}" data-var-seg="consultaTipo" data-val="precatoria">Carta Precatória</button>
            </div>
          </div>
          ${isPrec ? `
          <div class="field">
            <label for="varPrecId">ID da Carta Precatória (opcional)</label>
            <input type="text" id="varPrecId" class="control" data-var="consultaPrecatoriaId" value="${U.escapeHtml(v.consultaPrecatoriaId || firstCert)}" placeholder="Ex.: 31591870" />
          </div>` : `
          <div class="field">
            <label for="varMandId">ID do Mandado expedido (opcional)</label>
            <input type="text" id="varMandId" class="control" data-var="consultaMandadoId" value="${U.escapeHtml(v.consultaMandadoId || firstCert)}" placeholder="Ex.: 31086423" />
          </div>`}
          ${renderRequerimentosCondicionaisHtml(v)}
        </div>
      `;
    } else if (state.modelo === 'indeferimento_pesquisa_eleusa') {
      html = `
        <div class="card-section">
          <div class="form-row form-row-2">
            <div class="field">
              <label for="varPesqPrazo">Prazo concedido (dias)</label>
              <input type="number" id="varPesqPrazo" class="control" min="5" max="30" data-var="pesquisaPrazoDias" value="${U.escapeHtml(v.pesquisaPrazoDias || '15')}" />
              <span class="field-hint">Padrão Dra. Eleusa: 15 dias (Res. 001/96 CSJE/TJAP)</span>
            </div>
            <div class="field">
              <label for="varPesqSis">Sistemas mencionados (opcional)</label>
              <input type="text" id="varPesqSis" class="control" data-var="pesquisaSistemas" value="${U.escapeHtml(v.pesquisaSistemas)}" placeholder="Ex.: SISBAJUD / INFOJUD" />
            </div>
          </div>
        </div>
      `;
    } else if (state.modelo === 'extincao_art51') {
      html = `
        <div class="card-section">
          <div class="field">
            <label for="varExtCustas">Custas Processuais</label>
            <select id="varExtCustas" class="control" data-var="extincaoCustas">
              <option value="se_aplicavel" ${v.extincaoCustas === 'se_aplicavel' ? 'selected' : ''}>Pagamento de custas em caso de novo ajuizamento (padrão CEJUSC)</option>
              <option value="sem_custas" ${v.extincaoCustas === 'sem_custas' ? 'selected' : ''}>Sem condenação em custas</option>
              <option value="com_custas" ${v.extincaoCustas === 'com_custas' ? 'selected' : ''}>Com condenação direta em custas</option>
            </select>
          </div>
        </div>
      `;
    } else if (state.modelo === 'suspensao_arquivamento' || state.modelo === 'execucao_suspensao') {
      html = `
        <div class="card-section">
          <div class="form-row form-row-2">
            <div class="field">
              <label for="varSuspPrazo">Prazo de suspensão requerido (dias)</label>
              <input type="number" id="varSuspPrazo" class="control" min="5" max="180" data-var="suspensaoPrazoDias" value="${U.escapeHtml(v.suspensaoPrazoDias || '30')}" />
            </div>
            <div class="field">
              <label for="varSuspMotivo">Motivo informado (opcional)</label>
              <input type="text" id="varSuspMotivo" class="control" data-var="suspensaoMotivo" value="${U.escapeHtml(v.suspensaoMotivo)}" placeholder="Ex.: encontra-se em viagem e não informou data de retorno" />
            </div>
          </div>
        </div>
      `;
    } else if (state.modelo === 'infrutifera_aij') {
      html = `
        <div class="card-section">
          <div class="form-row form-row-2">
            <div class="field">
              <label for="varAijData">Data da AIJ</label>
              <input type="date" id="varAijData" class="control" data-var="aijData" value="${U.escapeHtml(v.aijData)}" />
            </div>
            <div class="field">
              <label for="varAijHora">Horário da AIJ</label>
              <input type="time" id="varAijHora" class="control" data-var="aijHorario" value="${U.escapeHtml(v.aijHorario || '09:15')}" />
            </div>
          </div>
          <div class="form-row form-row-2">
            <div class="field">
              <label for="varAijLink">Link Zoom da AIJ</label>
              <input type="text" id="varAijLink" class="control" data-var="aijLink" value="${U.escapeHtml(v.aijLink || 'https://us02web.zoom.us/j/9670489274')}" />
            </div>
            <div class="field">
              <label for="varAijReuniao">ID da Reunião Zoom</label>
              <input type="text" id="varAijReuniao" class="control" data-var="aijReuniaoId" value="${U.escapeHtml(v.aijReuniaoId || '967 048 9274')}" />
            </div>
          </div>
          <div class="field">
            <label for="varAijMotivo">Motivo / ID da contestação ou alegação (opcional)</label>
            <input type="text" id="varAijMotivo" class="control" data-var="aijMotivo" value="${U.escapeHtml(v.aijMotivo)}" placeholder="Ex.: visto que o requerido alega no ID 32102159 que requer produzir provas documentais e orais" />
          </div>
        </div>
      `;
    } else if (state.modelo === 'infrutifera_julgamento_antecipado') {
      html = `
        <div class="card-section">
          <div class="field">
            <label for="varInfObs">Observação complementar (opcional)</label>
            <input type="text" id="varInfObs" class="control" data-var="infrutiferaObs" value="${U.escapeHtml(v.infrutiferaObs)}" placeholder="Opcional — o despacho padrão já determina: Venham os autos conclusos para Sentença." />
          </div>
        </div>
      `;
    } else if (state.modelo === 'obito') {
      html = `
        <div class="card-section">
          <div class="field">
            <label for="varObitoAcao">Encaminhamento Judicial</label>
            <select id="varObitoAcao" class="control" data-var="obitoAcao">
              <option value="suspensao_15" ${v.obitoAcao === 'suspensao_15' ? 'selected' : ''}>Suspensão + intimação da autora (15 dias)</option>
              <option value="vara_origem" ${v.obitoAcao === 'vara_origem' ? 'selected' : ''}>Devolver à Vara de origem para deliberação</option>
              <option value="extincao_obito" ${v.obitoAcao === 'extincao_obito' ? 'selected' : ''}>Sentença de extinção (art. 51, Lei 9.099/95)</option>
            </select>
          </div>
          <div class="field">
            <label for="varObitoId">ID da Certidão / Documento de Óbito (opcional)</label>
            <input type="text" id="varObitoId" class="control" data-var="obitoCertId" value="${U.escapeHtml(v.obitoCertId || firstCert)}" placeholder="Ex.: 32904411" />
          </div>
        </div>
      `;
    } else if (state.modelo === 'empresa_baixada') {
      html = `
        <div class="card-section">
          <div class="field">
            <label for="varBaixadaAcao">Encaminhamento Judicial</label>
            <select id="varBaixadaAcao" class="control" data-var="baixadaAcao">
              <option value="manifestacao_5" ${v.baixadaAcao === 'manifestacao_5' ? 'selected' : ''}>Intimação da autora para manifestação (05 dias)</option>
              <option value="manifestacao_15" ${v.baixadaAcao === 'manifestacao_15' ? 'selected' : ''}>Intimação da autora para manifestação (15 dias)</option>
              <option value="vara_origem" ${v.baixadaAcao === 'vara_origem' ? 'selected' : ''}>Devolver à Vara de origem para análise</option>
            </select>
          </div>
          <div class="field">
            <label for="varBaixadaId">ID da Certidão / Consulta de Baixa (opcional)</label>
            <input type="text" id="varBaixadaId" class="control" data-var="baixadaCertId" value="${U.escapeHtml(v.baixadaCertId || firstCert)}" placeholder="Ex.: 32905522" />
          </div>
        </div>
      `;
    } else {
      html = `
        <div class="card-section">
          <div class="field">
            <label for="varInfObs">Observação / Requerimento adicional (opcional)</label>
            <input type="text" id="varInfObs" class="control" data-var="infrutiferaObs" value="${U.escapeHtml(v.infrutiferaObs)}" placeholder="Ex.: A parte requerida informou que apresentará contestação." />
          </div>
        </div>
      `;
    }

    wrap.innerHTML = html;
    bindDynamicVariableEvents();
    const desfechoPetEl = $('desfechoPeticaoId');
    if (desfechoPetEl) {
      desfechoPetEl.value = state.variaveis.desfechoPetId || '';
    }
  }

  function formatPhoneBR(raw) {
    const d = String(raw || '').replace(/\D/g, '').slice(0, 11);
    if (!d) return '';
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }

  function bindDynamicVariableEvents() {
    const wrap = $('modeloVariaveisWrap');

    wrap.querySelectorAll('[data-var]').forEach(el => {
      const key = el.dataset.var;
      const evtName = el.tagName === 'SELECT' || el.type === 'date' || el.type === 'time' ? 'change' : 'input';
      el.addEventListener(evtName, () => {
        if (el.dataset.phoneMask === '1') {
          el.value = formatPhoneBR(el.value);
        }
        state.variaveis[key] = el.value;

        if (
          (key === 'acordoValorTotal' || key === 'acordoValorEntrada' || key === 'acordoQtdParcelas') &&
          (state.variaveis.acordoParcelamento === 'parcelado' || state.variaveis.acordoParcelamento === 'entrada_parcelas')
        ) {
          const total = U.parseBRL(state.variaveis.acordoValorTotal);
          const entrada = state.variaveis.acordoParcelamento === 'entrada_parcelas'
            ? (U.parseBRL(state.variaveis.acordoValorEntrada) || 0)
            : 0;
          const qtd = parseInt(state.variaveis.acordoQtdParcelas, 10);
          if (total !== null && qtd >= 1) {
            const saldo = Math.max(0, total - entrada);
            const parcVal = Math.round((saldo / qtd) * 100) / 100;
            const formatted = parcVal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
            state.variaveis.acordoValorParcela = formatted;
            const parcEl = $('varAcordoValParc');
            if (parcEl) parcEl.value = formatted;
          }
        }

        if (key === 'acordoDataPrimeira' && el.value) {
          const info = U.parseDateStringToInfo(el.value);
          if (info) {
            state.variaveis.acordoDiaDemais = String(info.dia);
            const diaEl = $('varAcordoDia');
            if (diaEl) diaEl.value = String(info.dia);
          }
        }

        if (key === 'acordoFormaPagamento' || key === 'redesigTipo') {
          renderStep4UI();
        }

        saveDraftToSession();
      });
    });

    wrap.querySelectorAll('[data-var-whats-idx]').forEach(el => {
      el.addEventListener('input', () => {
        el.value = formatPhoneBR(el.value);
        if (!state.variaveis.redesigWhatsapps || typeof state.variaveis.redesigWhatsapps !== 'object') {
          state.variaveis.redesigWhatsapps = {};
        }
        state.variaveis.redesigWhatsapps[el.dataset.varWhatsIdx] = el.value;
        saveDraftToSession();
      });
    });

    wrap.querySelectorAll('[data-var-check]').forEach(cb => {
      cb.addEventListener('change', () => {
        state.variaveis[cb.dataset.varCheck] = cb.checked;
        if (cb.dataset.varCheck === 'acordoEntradaNoAto') {
          renderStep4UI();
        }
        saveDraftToSession();
      });
    });

    wrap.querySelectorAll('[data-var-seg]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.varSeg;
        state.variaveis[key] = btn.dataset.val;
        renderStep4UI();
        saveDraftToSession();
      });
    });
  }

  function renderAllWorkbenchUI() {
    updateTopbarTeamSummary();
    $('selHorario').value = state.horario;
    updateHorarioHint();
    updateFaseLabels();
    renderEntradaModoUI();
    renderPartyUI('ativo');
    renderPartyUI('passivo');
    renderOuvinteUI();
    renderStep4UI();
    setStep(state.step || 1);

    if (state.termoHtml) {
      renderOutputHtml(state.termoHtml);
    } else {
      clearOutputUI(false);
    }
  }

  /* ---------- Geração, Prévia e Cópia em Texto Limpo para PJe ---------- */
  function getOutputPlainText() {
    const outEl = $('termoOutput');
    const paragraphs = Array.from(outEl.querySelectorAll('p'));
    let raw = '';
    if (paragraphs.length > 0) {
      raw = paragraphs.map(p => (p.innerText || p.textContent || '').trim()).filter(Boolean).join('\n\n');
    } else {
      raw = (outEl.innerText || outEl.textContent || '').trim();
    }
    return U.stripMarkdownBold(raw);
  }

  function updateAuditStrip(plainText) {
    const strip = $('outputAlertStrip');
    const audit = M.auditGeneratedTerm(plainText);
    if (audit.warnings.length > 0) {
      strip.textContent = audit.warnings.join(' ');
      strip.classList.toggle('error', audit.hasCritical);
      strip.classList.remove('hidden');
    } else {
      strip.classList.add('hidden');
      strip.classList.remove('error');
      strip.textContent = '';
    }
  }

  function renderOutputHtml(html) {
    const emptyEl = $('outputEmptyState');
    const outEl = $('termoOutput');
    emptyEl.classList.add('hidden');
    outEl.innerHTML = html;
    outEl.classList.remove('hidden');
    $('btnCopiarTermo').disabled = false;
    $('btnAvancarFicha').disabled = false;
    updateAuditStrip(getOutputPlainText());
  }

  function clearOutputUI(persist) {
    $('outputEmptyState').classList.remove('hidden');
    $('termoOutput').classList.add('hidden');
    $('termoOutput').innerHTML = '';
    $('outputAlertStrip').classList.add('hidden');
    $('btnCopiarTermo').disabled = true;
    $('btnAvancarFicha').disabled = true;
    if (persist) {
      state.termoHtml = '';
      state.termoMarkdown = '';
      saveDraftToSession();
    }
  }

  function handleGenerateTermo() {
    const result = M.generateTermFromState(state);
    state.termoMarkdown = result.text;
    state.termoHtml = result.html;
    renderOutputHtml(result.html);
    saveDraftToSession();
    showToast('Termo de audiência gerado.');
  }

  async function handleCopyTermo() {
    const plainText = getOutputPlainText();
    if (!plainText) return;

    if (/\bOCORR[EÊ]NCIAS?\b/i.test(plainText)) {
      showToast('Bloqueado: remova a palavra proibida "ocorrências" antes de copiar.', 'error');
      return;
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(plainText);
        showToast('Termo copiado em texto limpo para o PJe.');
        return;
      }
      throw new Error('Clipboard writeText unavailable');
    } catch (_) {
      try {
        const ta = document.createElement('textarea');
        ta.value = plainText;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showToast('Termo copiado em texto limpo para o PJe.');
      } catch (_) {
        showToast('Selecione o texto do termo e pressione Ctrl+C.', 'error');
      }
    }
  }

  /* ---------- Etapa 5 — Ficha de Controle / Planilha (Colunas A até N) ---------- */
  let fichaFeedbackTimer = null;

  function getConciliadorPrimeiroNome(concId) {
    const conc = D.CONCILIADORES.find(c => c.id === concId) || D.CONCILIADORES[0];
    const first = String((conc && (conc.curto || conc.nome)) || '').trim().split(/\s+/)[0] || '';
    if (!first) return '';
    return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
  }

  function getAtivoPrepostoNome() {
    const names = [];
    (state.ativos || []).forEach(a => {
      if (!a || !a.presente) return;
      if (a.prepostoTipo === 'oficial') {
        const found = D.PREPOSTOS_OFICIAIS.find(item => item.id === a.prepostoOficialId);
        if (found && found.nome) names.push(found.nome);
      } else if (a.prepostoTipo === 'avulso') {
        const n = String(a.prepostoNome || '').trim();
        if (n) names.push(n);
      }
    });
    return names.length ? names.join(' / ') : 'x';
  }

  function mapModeloToFichaStatus(modeloId, termoPlain) {
    // 1. Acordo
    if (modeloId === 'acordo_conhecimento' || modeloId === 'acordo_execucao') {
      return 'ACORDO';
    }

    // 2. Extinção / Desistência / Ausência do autor com extinção
    if (modeloId === 'extincao_art51' || modeloId === 'execucao_extincao') {
      return 'EXTINTA';
    }
    if (modeloId === 'obito' && state.variaveis && state.variaveis.obitoAcao === 'extincao_obito') {
      return 'EXTINTA';
    }

    // 3. Redesignação / Remarcação / Citação pendente com nova data
    if (
      modeloId === 'redesignacao_novo_endereco' ||
      modeloId === 'execucao_redesignacao' ||
      modeloId === 'pesquisa_sisbajud_infojud' ||
      modeloId === 'execucao_pesquisa_endereco' ||
      modeloId === 'consulta_secretaria' ||
      modeloId === 'execucao_consulta_secretaria' ||
      modeloId === 'indeferimento_pesquisa_eleusa'
    ) {
      return 'REDESIGNADA';
    }

    // 4. Sem acordo / Infrutífera / AIJ / Julgamento Antecipado / Revelia sem acordo
    if (
      modeloId === 'infrutifera' ||
      modeloId === 'execucao_infrutifera' ||
      modeloId === 'infrutifera_julgamento_antecipado' ||
      modeloId === 'infrutifera_aij' ||
      modeloId === 'revelia_art20' ||
      modeloId === 'suspensao_arquivamento' ||
      modeloId === 'execucao_suspensao'
    ) {
      return 'NEGATIVA';
    }

    // Fallback pelo conteúdo do termo gerado
    const txt = String(termoPlain || '');
    if (/\bhomologo\b[\s\S]{0,60}\bacordo\b/i.test(txt)) return 'ACORDO';
    if (/\bjulgo\s+extinto\b|\bdesist[êe]ncia\b/i.test(txt)) return 'EXTINTA';
    if (/\bredesign(?:o|a[çc][ãa]o|ada)\b|\bnova\s+data\b|\bremarca[çc][ãa]o\b/i.test(txt)) return 'REDESIGNADA';

    return 'NEGATIVA';
  }

  function normalizeEmpresaKey(nome) {
    return String(nome || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
  }

  function normalizeEmpresaCore(nome) {
    return String(nome || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/\b(LTDA|EPP|MEI|ME|EIRELI|S\.?S\.?|S\.?A\.?)\b/g, ' ')
      .replace(/[^A-Z0-9]/g, '');
  }

  function lookupEnderecoEmpresa(razaoSocial) {
    const mapa = D.ENDERECOS_EMPRESAS_CEJUSC || {};
    const partes = String(razaoSocial || '')
      .split('/')
      .map(s => s.trim())
      .filter(Boolean);
    if (!partes.length) return '';

    const entries = Object.keys(mapa).map(k => ({
      key: normalizeEmpresaKey(k),
      core: normalizeEmpresaCore(k),
      endereco: mapa[k]
    }));

    for (let i = 0; i < partes.length; i++) {
      const alvoKey = normalizeEmpresaKey(partes[i]);
      const alvoCore = normalizeEmpresaCore(partes[i]);
      if (!alvoKey) continue;

      const exact = entries.find(e => e.key === alvoKey || (alvoCore && e.core === alvoCore));
      if (exact) return exact.endereco;

      if (alvoCore.length >= 5) {
        const partial = entries.find(e => e.core.includes(alvoCore) || alvoCore.includes(e.core));
        if (partial) return partial.endereco;
      }
    }
    return '';
  }

  function syncFichaFromCurrentCase() {
    const prev = Object.assign(createDefaultFicha(), state.ficha || {});
    const ativosNomes = (state.ativos || [])
      .map(a => String(a.nome || '').trim().toUpperCase())
      .filter(Boolean)
      .join(' / ');
    const ativosDocs = (state.ativos || [])
      .map(a => String(a.doc || '').trim())
      .filter(Boolean)
      .join(' / ');
    const passivosNomes = (state.passivos || [])
      .map(p => String(p.nome || '').trim().toUpperCase())
      .filter(Boolean)
      .join(' / ');
    const passivosDocs = (state.passivos || [])
      .map(p => String(p.doc || '').trim())
      .filter(Boolean)
      .join(' / ');

    const termoPlain = getOutputPlainText() || U.stripMarkdownBold(state.termoMarkdown || '');
    const enderecoAuto = lookupEnderecoEmpresa(ativosNomes);
    const mesmaEmpresa = prev.razaoSocial === ativosNomes;
    const enderecoFinal = (mesmaEmpresa && prev.endereco && prev.endereco !== 'X')
      ? prev.endereco
      : (enderecoAuto || 'X');

    const ativosTels = (state.ativos || [])
      .map(a => String(a.telefone || '').trim())
      .filter(Boolean)
      .join(' / ');
    const passivosTels = (state.passivos || [])
      .map(p => String(p.telefone || '').trim())
      .filter(Boolean)
      .join(' / ');

    state.ficha = {
      data: U.getTodayInfo().numerica,
      responsavel: getConciliadorPrimeiroNome(state.conciliadorId),
      razaoSocial: ativosNomes,
      cpfCnpjAtivo: ativosDocs,
      endereco: enderecoFinal,
      email: prev.email || 'X',
      telefone: ativosTels || prev.telefone || 'X',
      nomeRequerida: passivosNomes,
      cpfCnpjRequerida: passivosDocs,
      contatoRequerida: passivosTels || prev.contatoRequerida || 'x',
      preposto: getAtivoPrepostoNome(),
      natureza: prev.natureza === 'PRÉ-PROCESSUAL' ? 'PRÉ-PROCESSUAL' : 'PROCESSUAL',
      descricao: termoPlain,
      status: mapModeloToFichaStatus(state.modelo, termoPlain)
    };
  }

  function renderFichaUI() {
    const f = Object.assign(createDefaultFicha(), state.ficha || {});
    f.status = normalizeFichaStatus(f.status);
    state.ficha = f;

    $('fichaColA').value = f.data;
    $('fichaColB').value = f.responsavel;
    $('fichaColC').value = f.razaoSocial;
    $('fichaColD').value = f.cpfCnpjAtivo;
    $('fichaColE').value = f.endereco;
    $('fichaColF').value = f.email;
    $('fichaColG').value = f.telefone;
    $('fichaColH').value = f.nomeRequerida;
    $('fichaColI').value = f.cpfCnpjRequerida;
    $('fichaColJ').value = f.contatoRequerida;
    $('fichaColK').value = f.preposto;
    $('fichaColL').value = f.natureza;
    $('fichaColM').value = f.descricao;
    $('fichaColN').value = f.status;
  }

  function openFichaScreen() {
    syncFichaFromCurrentCase();
    renderFichaUI();
    $('fichaCopyFeedback').classList.add('hidden');
    showScreen('ficha');
  }

  function escapeTsvCell(value) {
    const str = String(value == null ? '' : value)
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '\n');
    if (str.includes('\t') || str.includes('\n') || str.includes('"')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function buildFichaTsvLine() {
    const f = Object.assign(createDefaultFicha(), state.ficha || {});
    const cols = [
      f.data,
      f.responsavel,
      f.razaoSocial,
      f.cpfCnpjAtivo,
      f.endereco,
      f.email,
      f.telefone,
      f.nomeRequerida,
      f.cpfCnpjRequerida,
      f.contatoRequerida,
      f.preposto,
      f.natureza,
      f.descricao,
      f.status
    ];
    return cols.map(escapeTsvCell).join('\t');
  }

  function showFichaCopyConfirmation() {
    const fb = $('fichaCopyFeedback');
    fb.textContent = 'Copiado! Cole na coluna A da planilha (Ctrl + V)';
    fb.classList.remove('hidden');
    clearTimeout(fichaFeedbackTimer);
    fichaFeedbackTimer = setTimeout(() => {
      fb.classList.add('hidden');
    }, 4500);
    showToast('Copiado! Cole na coluna A da planilha (Ctrl + V)');
  }

  async function handleCopyFicha() {
    const tsv = buildFichaTsvLine();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(tsv);
        showFichaCopyConfirmation();
        return;
      }
      throw new Error('Clipboard API unavailable');
    } catch (_) {
      try {
        const ta = document.createElement('textarea');
        ta.value = tsv;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        showFichaCopyConfirmation();
      } catch (_) {
        showToast('Não foi possível copiar automaticamente. Tente novamente.', 'error');
      }
    }
  }

  function handleNewHearing() {
    const concId = state.conciliadorId;
    const juizId = state.juizId;
    const horarioAtual = state.horario;

    state = createDefaultState();
    state.screen = 'workbench';
    state.step = 1;
    state.conciliadorId = concId;
    state.juizId = juizId;
    state.horario = horarioAtual;

    renderAllWorkbenchUI();
    showScreen('workbench');
    setStep(1);
    saveDraftToSession();
    showToast('Nova audiência iniciada — campos limpos.');
  }

  /* ---------- Vinculação de Eventos ---------- */
  /* ---------- CPF dos prepostos: cadastrado uma vez, fica só neste navegador ---------- */
  function mostrarCpfPreposto(prefix, prep) {
    const el = $(`${prefix}PrepostoOficialCpf`);
    if (!prep) { el.textContent = ''; return; }
    el.textContent = prep.cpf ? `CPF automático: ${prep.cpf} (clique para trocar)` : 'CPF não cadastrado neste computador: clique aqui';
    el.style.cursor = 'pointer';
    el.onclick = () => {
      const digitado = window.prompt(`CPF de ${prep.nome}:`, prep.cpf);
      if (digitado === null) return;
      const n = U.onlyDigits(digitado);
      if (n && n.length !== 11) { window.alert('O CPF precisa ter 11 dígitos.'); return; }
      prep.cpf = n ? U.maskCPF(n) : '';
      try {
        const salvos = JSON.parse(localStorage.getItem('cejusc_cpfs_prepostos')) || {};
        salvos[prep.id] = prep.cpf;
        localStorage.setItem('cejusc_cpfs_prepostos', JSON.stringify(salvos));
      } catch (e) { window.alert('Não consegui guardar o CPF neste navegador.'); }
      // redispara a escolha para o termo ser gerado de novo
      $(`${prefix}PrepostoOficial`).dispatchEvent(new Event('change', { bubbles: true }));
    };
  }

  function bindPartyEvents(prefix) {
    const isPassivo = prefix === 'passivo';
    const getParty = () => getActiveParty(prefix);
    const tabsBar = $(isPassivo ? 'passivoTabsBar' : 'ativoTabsBar');

    tabsBar.addEventListener('click', e => {
      const remBtn = e.target.closest('[data-remove-party]');
      if (remBtn) {
        e.stopPropagation();
        removeParty(remBtn.dataset.removeParty, Number(remBtn.dataset.idx));
        return;
      }
      const addBtn = e.target.closest('[data-add-party]');
      if (addBtn) {
        addParty(addBtn.dataset.addParty);
        return;
      }
      const selTab = e.target.closest('[data-select-party]');
      if (selTab) {
        const idx = Number(selTab.dataset.idx);
        if (isPassivo) state.activePassivoIdx = idx;
        else state.activeAtivoIdx = idx;
        renderPartyUI(prefix);
        saveDraftToSession();
      }
    });

    $(`${prefix}Nome`).addEventListener('input', e => {
      const party = getParty();
      party.nome = e.target.value;
      if (!party.generoManual) {
        party.genero = inferPartyGenero(party.nome, party.doc);
        if (isPassivo) {
          document.querySelectorAll('[data-passivo-gen]').forEach(b => {
            b.classList.toggle('active', b.dataset.passivoGen === (party.genero === 'o' ? 'o' : 'a'));
          });
        }
      }
      renderPartyTabs(prefix);
      saveDraftToSession();
    });

    $(`${prefix}Doc`).addEventListener('input', e => {
      const masked = U.maskCpfOrCnpj(e.target.value);
      e.target.value = masked;
      const party = getParty();
      party.doc = masked;
      const digitsLen = U.onlyDigits(masked).length;
      if (digitsLen === 14) {
        party.genero = 'a';
        party.generoManual = false;
      } else if (!party.generoManual) {
        party.genero = inferPartyGenero(party.nome, party.doc);
      }
      if (isPassivo) {
        document.querySelectorAll('[data-passivo-gen]').forEach(b => {
          b.classList.toggle('active', b.dataset.passivoGen === (party.genero === 'o' ? 'o' : 'a'));
        });
      }
      saveDraftToSession();
    });

    if (isPassivo) {
      document.querySelectorAll('[data-passivo-gen]').forEach(btn => {
        btn.addEventListener('click', () => {
          const party = getParty();
          party.genero = btn.dataset.passivoGen === 'o' ? 'o' : 'a';
          party.generoManual = true;
          renderPartyUI('passivo');
          saveDraftToSession();
        });
      });
    }

    document.querySelectorAll(`[data-${prefix}-presenca]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().presente = btn.dataset[`${prefix}Presenca`] === 'presente';
        state.modeloManual = false;
        syncModelIfAutomatic();
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    document.querySelectorAll(`[data-${prefix}-preposto]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().prepostoTipo = btn.dataset[`${prefix}Preposto`];
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    document.querySelectorAll(`[data-${prefix}-qualidade]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().prepostoQualidade = btn.dataset[`${prefix}Qualidade`];
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    document.querySelectorAll(`[data-${prefix}-ato]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().atoTipo = btn.dataset[`${prefix}Ato`];
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    $(`${prefix}AtoId`).addEventListener('input', e => {
      getParty().atoId = e.target.value;
      saveDraftToSession();
    });

    $(`${prefix}PrepostoOficial`).addEventListener('change', e => {
      getParty().prepostoOficialId = e.target.value;
      renderPartyUI(prefix);
      saveDraftToSession();
    });

    $(`${prefix}PrepostoNome`).addEventListener('input', e => {
      getParty().prepostoNome = e.target.value;
      saveDraftToSession();
    });

    $(`${prefix}PrepostoCpf`).addEventListener('input', e => {
      const masked = U.maskCPF(e.target.value);
      e.target.value = masked;
      getParty().prepostoCpf = masked;
      saveDraftToSession();
    });

    document.querySelectorAll(`[data-${prefix}-prepgen]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().prepostoGenero = btn.dataset[`${prefix}Prepgen`];
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    document.querySelectorAll(`[data-${prefix}-carta]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().cartaTipo = btn.dataset[`${prefix}Carta`];
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    $(`${prefix}CartaId`).addEventListener('input', e => {
      getParty().cartaId = e.target.value;
      saveDraftToSession();
    });

    $(`${prefix}CartaPrazoDias`).addEventListener('input', e => {
      getParty().cartaPrazoDias = e.target.value;
      saveDraftToSession();
    });

    document.querySelectorAll(`[data-${prefix}-adv]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().temAdv = btn.dataset[`${prefix}Adv`] === 'sim';
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    $(`${prefix}AdvNome`).addEventListener('input', e => {
      getParty().advNome = e.target.value;
      saveDraftToSession();
    });

    $(`${prefix}AdvOab`).addEventListener('input', e => {
      getParty().advOab = e.target.value;
      saveDraftToSession();
    });

    $(`${prefix}AdvSituacao`).addEventListener('change', e => {
      getParty().advSituacao = e.target.value;
      renderPartyUI(prefix);
      saveDraftToSession();
    });

    $(`${prefix}AdvProcId`).addEventListener('input', e => {
      getParty().advProcId = e.target.value;
      saveDraftToSession();
    });

    $(`${prefix}AdvPrazoDias`).addEventListener('input', e => {
      getParty().advPrazoDias = e.target.value;
      saveDraftToSession();
    });

    document.querySelectorAll(`[data-${prefix}-advgen]`).forEach(btn => {
      btn.addEventListener('click', () => {
        getParty().advGenero = btn.dataset[`${prefix}Advgen`];
        renderPartyUI(prefix);
        saveDraftToSession();
      });
    });

    $(`${prefix}AusenciaMotivo`).addEventListener('change', e => {
      getParty().ausenciaMotivo = e.target.value;
      state.modeloManual = false;
      syncModelIfAutomatic();
      renderPartyUI(prefix);
      saveDraftToSession();
    });

    const telEl = $(`${prefix}Telefone`);
    if (telEl) {
      telEl.addEventListener('input', e => {
        e.target.value = formatPhoneBR(e.target.value);
        getParty().telefone = e.target.value;
        saveDraftToSession();
      });
    }
    if (isPassivo) {
      const citEl = $('passivoCitacaoId');
      if (citEl) {
        citEl.addEventListener('input', e => {
          getParty().citacaoId = e.target.value;
          saveDraftToSession();
        });
      }
    }

    if (!isPassivo) {
      $('ativoAusenciaIntimacaoId').addEventListener('input', e => {
        getParty().ausenciaIntimacaoId = e.target.value;
        saveDraftToSession();
      });
    } else {
      $('passivoAusenciaCertId').addEventListener('input', e => {
        getParty().ausenciaCertId = e.target.value;
        saveDraftToSession();
      });
      $('passivoAusenciaArId').addEventListener('input', e => {
        getParty().ausenciaArId = e.target.value;
        saveDraftToSession();
      });
    }
  }

  function bindEvents() {
    const desfechoPetEl = $('desfechoPeticaoId');
    if (desfechoPetEl) {
      desfechoPetEl.addEventListener('input', e => {
        state.variaveis.desfechoPetId = e.target.value;
        saveDraftToSession();
      });
    }
    ['btnThemeLanding', 'btnThemeLobby', 'btnThemeApp', 'btnThemeFicha'].forEach(id => {
      $(id).addEventListener('click', toggleTheme);
    });

    $('btnIniciarSessao').addEventListener('click', startSplashToLobby);
    $('splash-screen').addEventListener('click', finishSplashToLobby);

    document.addEventListener('keydown', e => {
      const splash = $('splash-screen');
      if (!splash.classList.contains('hidden')) {
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          finishSplashToLobby();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (!$('teamModal').classList.contains('hidden')) {
          $('teamModal').classList.add('hidden');
          return;
        }
        if (!$('settingsModal').classList.contains('hidden')) {
          $('settingsModal').classList.add('hidden');
          return;
        }
      }

      if (e.key === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
        if (!$('landing-screen').classList.contains('hidden') && !isTransitioning) {
          if (document.activeElement && document.activeElement.id === 'btnThemeLanding') return;
          e.preventDefault();
          startSplashToLobby();
        }
      }
    });

    // Lobby
    $('btnLobbyVoltar').addEventListener('click', () => showScreen('landing'));

    $('lobbyConciliadorGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-lobby-conc]');
      if (!card) return;
      state.conciliadorId = card.dataset.lobbyConc;
      saveTeamPrefs();
      saveDraftToSession();
      renderLobbySelectors();
    });

    $('lobbyJuizGrid').addEventListener('click', e => {
      const card = e.target.closest('[data-lobby-juiz]');
      if (!card) return;
      state.juizId = card.dataset.lobbyJuiz;
      saveTeamPrefs();
      saveDraftToSession();
      renderLobbySelectors();
    });

    $('btnConfirmarLobby').addEventListener('click', confirmLobbyToWorkbench);

    // Topbar e Modais
    $('btnVoltarInicio').addEventListener('click', () => showScreen('landing'));

    $('btnTrocarEquipe').addEventListener('click', () => {
      $('modalSelConciliador').value = state.conciliadorId;
      $('modalSelJuiz').value = state.juizId;
      $('teamModal').classList.remove('hidden');
    });

    $('btnCloseTeamModal').addEventListener('click', () => $('teamModal').classList.add('hidden'));
    $('btnCancelTeamModal').addEventListener('click', () => $('teamModal').classList.add('hidden'));
    $('teamModal').addEventListener('click', e => {
      if (e.target === $('teamModal')) $('teamModal').classList.add('hidden');
    });
    $('btnAbrirLobbyDeNovo').addEventListener('click', () => {
      $('teamModal').classList.add('hidden');
      renderLobbySelectors();
      showScreen('lobby');
    });
    $('btnSaveTeamModal').addEventListener('click', () => {
      state.conciliadorId = $('modalSelConciliador').value;
      state.juizId = $('modalSelJuiz').value;
      saveTeamPrefs();
      saveDraftToSession();
      updateTopbarTeamSummary();
      $('teamModal').classList.add('hidden');
      showToast('Equipe da sessão atualizada.');
    });

    $('btnOpenSettings').addEventListener('click', () => $('settingsModal').classList.remove('hidden'));
    $('btnCloseSettings').addEventListener('click', () => $('settingsModal').classList.add('hidden'));
    $('btnOkSettings').addEventListener('click', () => $('settingsModal').classList.add('hidden'));
    $('settingsModal').addEventListener('click', e => {
      if (e.target === $('settingsModal')) $('settingsModal').classList.add('hidden');
    });
    $('btnLimparRascunhoModal').addEventListener('click', () => {
      clearDraftSession();
      handleNewHearing();
      $('settingsModal').classList.add('hidden');
    });

    // Stepper
    document.querySelectorAll('.step-pill').forEach(pill => {
      pill.addEventListener('click', () => setStep(Number(pill.dataset.step)));
    });

    $('btnStepPrev').addEventListener('click', () => setStep(state.step - 1));
    $('btnStepNext').addEventListener('click', () => setStep(state.step + 1));
    $('btnNovoTermo').addEventListener('click', handleNewHearing);
    $('btnGerarTermo').addEventListener('click', handleGenerateTermo);

    // Passo 1 — Horário, Fase, Entrada PJe / Manual com múltiplos polos
    $('selHorario').addEventListener('change', e => {
      state.horario = e.target.value;
      updateHorarioHint();
      saveDraftToSession();
    });

    document.querySelectorAll('[data-fase]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.fase = btn.dataset.fase;
        state.modeloManual = false;
        syncModelIfAutomatic();
        updateFaseLabels();
        renderStep4UI();
        saveDraftToSession();
      });
    });

    $('btnManualAddAtivo').addEventListener('click', () => addParty('ativo'));
    $('btnManualAddPassivo').addEventListener('click', () => addParty('passivo'));

    $('entradaManualBox').addEventListener('input', e => {
      const nomeAttr = e.target.dataset.manualNome;
      const docAttr = e.target.dataset.manualDoc;
      const idx = Number(e.target.dataset.idx);
      if (nomeAttr) {
        const list = nomeAttr === 'passivo' ? state.passivos : state.ativos;
        if (list[idx]) {
          list[idx].nome = e.target.value;
          list[idx].genero = inferPartyGenero(list[idx].nome, list[idx].doc);
          saveDraftToSession();
        }
      } else if (docAttr) {
        const list = docAttr === 'passivo' ? state.passivos : state.ativos;
        if (list[idx]) {
          const masked = U.maskCpfOrCnpj(e.target.value);
          e.target.value = masked;
          list[idx].doc = masked;
          list[idx].genero = inferPartyGenero(list[idx].nome, list[idx].doc);
          saveDraftToSession();
        }
      }
    });

    $('entradaManualBox').addEventListener('click', e => {
      const rem = e.target.closest('[data-manual-remove]');
      if (rem) {
        removeParty(rem.dataset.manualRemove, Number(rem.dataset.idx));
      }
    });

    // Passos 2 e 3
    bindPartyEvents('ativo');
    bindPartyEvents('passivo');

    // Ouvinte (Acadêmicos de Direito)
    $('ouvinteToggle').addEventListener('change', e => {
      state.ouvinte.ativo = e.target.checked;
      renderOuvinteUI();
      saveDraftToSession();
      if (e.target.checked) setTimeout(() => $('ouvinteNome').focus(), 20);
    });
    $('ouvinteTabsBar').addEventListener('click', e => {
      const addBtn = e.target.closest('[data-add-ouvinte]');
      if (addBtn) {
        addOuvinte();
        return;
      }
      const remBtn = e.target.closest('[data-remove-ouvinte]');
      if (remBtn) {
        e.stopPropagation();
        removeOuvinte(Number(remBtn.dataset.removeOuvinte));
        return;
      }
      const tab = e.target.closest('[data-select-ouvinte]');
      if (tab) {
        state.ouvinte.activeIdx = Number(tab.dataset.selectOuvinte);
        renderOuvinteUI();
        saveDraftToSession();
      }
    });
    $('ouvinteNome').addEventListener('input', e => {
      getActiveOuvinte().nome = e.target.value;
      renderOuvinteTabs();
      saveDraftToSession();
    });
    $('ouvinteCpf').addEventListener('input', e => {
      const masked = U.maskCPF(e.target.value);
      e.target.value = masked;
      getActiveOuvinte().cpf = masked;
      saveDraftToSession();
    });
    $('ouvinteMatricula').addEventListener('input', e => {
      getActiveOuvinte().matricula = e.target.value;
      saveDraftToSession();
    });

    // Passo 4 — Seletor de Modelo
    $('selModelo').addEventListener('change', e => {
      state.modelo = e.target.value;
      state.modeloManual = true;
      if (state.modelo === 'acordo_execucao') {
        state.fase = 'execucao';
        updateFaseLabels();
      } else if (state.modelo === 'acordo_conhecimento') {
        state.fase = 'conhecimento';
        updateFaseLabels();
      }
      renderStep4UI();
      saveDraftToSession();
    });

    // Coluna Direita
    $('btnLimparTermo').addEventListener('click', () => {
      clearOutputUI(true);
      showToast('Prévia do termo limpa.');
    });

    $('btnCopiarTermo').addEventListener('click', handleCopyTermo);
    $('btnAvancarFicha').addEventListener('click', openFichaScreen);

    // Etapa 5 — Ficha de Controle / Planilha
    $('btnVoltarTermo').addEventListener('click', () => showScreen('workbench'));
    $('btnCopiarFicha').addEventListener('click', handleCopyFicha);
    $('btnFichaNovaAudiencia').addEventListener('click', handleNewHearing);

    document.querySelectorAll('[data-ficha-key]').forEach(el => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, e => {
        if (!state.ficha) state.ficha = createDefaultFicha();
        state.ficha[e.target.dataset.fichaKey] = e.target.value;
        saveDraftToSession();
      });
    });

    $('termoOutput').addEventListener('input', () => {
      state.termoHtml = $('termoOutput').innerHTML;
      const plain = getOutputPlainText();
      updateAuditStrip(plain);
      saveDraftToSession();
    });
  }

  /* ---------- Animação Natalina Minimalista (Tela Inicial e Preparação) ---------- */
  function initHolidaySnow(containerId) {
    const container = $(containerId);
    if (!container || container.childElementCount > 0) return;

    const FLAKE_SVG =
      '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.05" stroke-linecap="round">' +
        '<line x1="6" y1="1.1" x2="6" y2="10.9"/>' +
        '<line x1="1.75" y1="3.55" x2="10.25" y2="8.45"/>' +
        '<line x1="10.25" y1="3.55" x2="1.75" y2="8.45"/>' +
      '</svg>';

    const TINTS = ['', ' tint-ice', ' tint-slate'];
    const COUNT = 32;
    const frag = document.createDocumentFragment();

    for (let i = 0; i < COUNT; i++) {
      const particle = document.createElement('span');
      const shapeMod = i % 3; // 0: floco vetorial, 1: ponto suave, 2: micro-bloco/cristal geométrico
      const tintClass = TINTS[i % TINTS.length];
      particle.className = `snow-particle${tintClass}`;

      // Distribuição estratificada pela largura para evitar aglomerações
      const slot = ((i + 0.5) / COUNT) * 96 + 2;
      const jitter = (Math.random() - 0.5) * 2.8;
      const xPct = Math.min(98, Math.max(2, slot + jitter));

      let size;
      let glyphClass;
      if (shapeMod === 0) {
        size = (7.5 + Math.random() * 3.5).toFixed(1); // 7.5px - 11px
        glyphClass = 'snow-glyph snow-glyph--flake';
      } else if (shapeMod === 2) {
        size = (4.2 + Math.random() * 2.8).toFixed(1); // 4.2px - 7.0px
        glyphClass = 'snow-glyph snow-glyph--block';
      } else {
        size = (4.0 + Math.random() * 2.5).toFixed(1); // 4.0px - 6.5px
        glyphClass = 'snow-glyph snow-glyph--dot';
      }

      const opacityLight = (0.55 + Math.random() * 0.30).toFixed(2);
      const opacityDark = (0.50 + Math.random() * 0.35).toFixed(2);
      const duration = (10 + Math.random() * 9).toFixed(2);
      const delay = (-Math.random() * Number(duration)).toFixed(2);
      const sway = (14 + Math.random() * 20).toFixed(1);
      const swayDur = (4.0 + Math.random() * 3.8).toFixed(2);
      const swayDelay = (-Math.random() * Number(swayDur)).toFixed(2);

      particle.style.setProperty('--snow-x', `${xPct.toFixed(2)}%`);
      particle.style.setProperty('--snow-size', `${size}px`);
      particle.style.setProperty('--snow-opacity', opacityLight);
      particle.style.setProperty('--snow-opacity-dark', opacityDark);
      particle.style.setProperty('--snow-duration', `${duration}s`);
      particle.style.setProperty('--snow-delay', `${delay}s`);
      particle.style.setProperty('--snow-sway', `${sway}px`);
      particle.style.setProperty('--snow-sway-duration', `${swayDur}s`);
      particle.style.setProperty('--snow-sway-delay', `${swayDelay}s`);

      const glyph = document.createElement('span');
      glyph.className = glyphClass;
      if (shapeMod === 0) glyph.innerHTML = FLAKE_SVG;

      particle.appendChild(glyph);
      frag.appendChild(particle);
    }

    container.appendChild(frag);
  }

  function initHolidaySleigh(layerSelector) {
    const track = document.querySelector(`${layerSelector} .holiday-sleigh-track`);
    const sleigh = document.querySelector(`${layerSelector} .holiday-sleigh`);
    if (!track || !sleigh || sleigh.dataset.bound === '1') return;
    sleigh.dataset.bound = '1';

    let goingRight = Math.random() >= 0.5;
    let lastTop = -1;

    function pickNextTop() {
      let nextTop = 12 + Math.random() * 66; // 12% a 78%
      if (lastTop >= 0) {
        let attempts = 0;
        while (Math.abs(nextTop - lastTop) < 16 && attempts < 10) {
          nextTop = 12 + Math.random() * 66;
          attempts++;
        }
      }
      lastTop = nextTop;
      return nextTop;
    }

    function launchNextPass() {
      const topPct = pickNextTop();
      const durationSec = 15 + Math.random() * 3; // 15s a 18s
      const ampPx = 14 + Math.random() * 10; // 14px a 24px senoide suave
      const waveDurSec = 2.5 + Math.random() * 0.9; // 2.5s a 3.4s por meio-ciclo

      sleigh.classList.remove('is-flying-ltr', 'is-flying-rtl');
      track.style.setProperty('--sleigh-top', `${topPct.toFixed(1)}%`);
      sleigh.style.setProperty('--sleigh-duration', `${durationSec.toFixed(2)}s`);
      sleigh.style.setProperty('--sleigh-amp', `${ampPx.toFixed(1)}px`);
      sleigh.style.setProperty('--sleigh-wave-dur', `${waveDurSec.toFixed(2)}s`);

      // Força reflow para reiniciar a travessia continuamente
      void sleigh.offsetWidth;
      sleigh.classList.add(goingRight ? 'is-flying-ltr' : 'is-flying-rtl');
      goingRight = !goingRight;
    }

    sleigh.addEventListener('animationend', e => {
      if (e.target !== sleigh) return;
      launchNextPass();
    });

    launchNextPass();
  }

  /* ---------- Inicialização ---------- */
  function init() {
    applyTheme(getSavedTheme());
    initHolidaySnow('landingSnowLayer');
    initHolidaySleigh('#landingHolidayLayer');
    initHolidaySnow('lobbySnowLayer');
    initHolidaySleigh('#lobbyHolidayLayer');
    initHolidaySnow('fichaSnowLayer');
    initHolidaySleigh('#fichaHolidayLayer');
    populateStaticSelects();

    const restored = loadDraftFromSession();
    renderLobbySelectors();
    renderAllWorkbenchUI();
    renderFichaUI();
    bindEvents();

    if (restored && (state.screen === 'workbench' || state.screen === 'lobby' || state.screen === 'ficha')) {
      showScreen(state.screen);
    } else {
      showScreen('landing');
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
