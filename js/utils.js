/* ==========================================================================
   js/utils.js — Máscaras CPF/CNPJ, Datas, Horários Oficiais (+15 min),
   Conversor por Extenso e Extrator Cirúrgico do Espelho do PJe
   ========================================================================== */

(function (global) {
  'use strict';

  const MESES = [
    'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
    'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'
  ];

  const MESES_MAP = {
    janeiro: 1, fevereiro: 2, marco: 3, abril: 4, maio: 5, junho: 6,
    julho: 7, agosto: 8, setembro: 9, outubro: 10, novembro: 11, dezembro: 12
  };

  const FEMALE_NAME_SPECIAL = new Set([
    'tatiane', 'aline', 'simone', 'denise', 'elaine', 'diane', 'cristiane',
    'viviane', 'fabiane', 'lidiane', 'rosane', 'solange', 'alice', 'clarice',
    'eunice', 'janice', 'beatrice', 'caroline', 'karoline', 'jacqueline',
    'jaqueline', 'michelle', 'michele', 'gisele', 'giselle', 'danielle',
    'daniele', 'gabrielle', 'gabriele', 'emanuelle', 'emmanuelle', 'ane',
    'klayanne', 'luciane', 'juliane', 'regiane', 'ariane', 'mariane',
    'marilene', 'marlene', 'irene', 'helene', 'selene', 'daiane', 'dayane',
    'rayane', 'raiane', 'tayane', 'thayane', 'nayane', 'naiane', 'liane',
    'eliane', 'oriane', 'keliane', 'cleide', 'neide', 'leide', 'adelaide',
    'matilde', 'clotilde', 'rute', 'celeste', 'salete', 'ivete', 'anete',
    'gorete', 'elisabete', 'izabete', 'janete', 'marinete', 'ivone', 'meire',
    'leila', 'joyce', 'beatriz', 'raquel', 'isabel', 'izabel', 'ester',
    'ingrid', 'thais', 'lais', 'iris', 'suellen', 'helen', 'kellen', 'ellen',
    'evelyn', 'yasmim', 'jasmim', 'carmen', 'miriam', 'lilian', 'vivian'
  ]);

  const MALE_NAME_END_A = new Set([
    'luca', 'josua', 'nikola', 'mustafa', 'djalma', 'ubirajara', 'arimathea'
  ]);

  function onlyDigits(str) {
    return String(str || '').replace(/\D/g, '');
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeSearch(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
  }

  /* ---------- Máscaras Exatas de CPF e CNPJ ---------- */
  function maskCPF(value) {
    const d = onlyDigits(value).slice(0, 11);
    let out = d.slice(0, 3);
    if (d.length > 3) out += '.' + d.slice(3, 6);
    if (d.length > 6) out += '.' + d.slice(6, 9);
    if (d.length > 9) out += '-' + d.slice(9, 11);
    return out;
  }

  function maskCNPJ(value) {
    const d = onlyDigits(value).slice(0, 14);
    let out = d.slice(0, 2);
    if (d.length > 2) out += '.' + d.slice(2, 5);
    if (d.length > 5) out += '.' + d.slice(5, 8);
    if (d.length > 8) out += '/' + d.slice(8, 12);
    if (d.length > 12) out += '-' + d.slice(12, 14);
    return out;
  }

  function maskCpfOrCnpj(value) {
    const d = onlyDigits(value);
    if (!d) return '';
    if (d.length <= 11) return maskCPF(d);
    return maskCNPJ(d);
  }

  function detectDocType(doc) {
    const len = onlyDigits(doc).length;
    if (len === 14) return 'CNPJ';
    if (len === 11) return 'CPF';
    return '';
  }

  /* ---------- Datas ---------- */
  function getTodayInfo() {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const dd = String(d).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    return {
      iso: `${y}-${mm}-${dd}`,
      dia: d,
      mes: m,
      ano: y,
      numerica: `${dd}/${mm}/${y}`,
      extenso: `${d} de ${MESES[m - 1]} de ${y}`
    };
  }

  function formatDateFromParts(dia, mes, ano) {
    const d = parseInt(dia, 10);
    const m = parseInt(mes, 10);
    let y = parseInt(ano, 10);
    if (y < 100) y += 2000;
    if (!d || !m || m < 1 || m > 12 || !y) return null;
    const dd = String(d).padStart(2, '0');
    const mm = String(m).padStart(2, '0');
    return {
      dia: d,
      mes: m,
      ano: y,
      iso: `${y}-${mm}-${dd}`,
      numerica: `${dd}/${mm}/${y}`,
      extenso: `${d} de ${MESES[m - 1]} de ${y}`
    };
  }

  function parseDateStringToInfo(dateStr) {
    if (!dateStr) return null;
    const s = String(dateStr).trim();
    const isoM = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (isoM) return formatDateFromParts(isoM[3], isoM[2], isoM[1]);

    const numM = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
    if (numM) return formatDateFromParts(numM[1], numM[2], numM[3]);

    const norm = normalizeSearch(s);
    const extM = norm.match(/^(\d{1,2})\s+de\s+(janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+(\d{4})$/);
    if (extM) return formatDateFromParts(extM[1], MESES_MAP[extM[2]], extM[3]);
    return null;
  }

  /* ---------- Regra Oficial de Hora (sem ponto após min e sem 00min em horas cheias) ---------- */
  function formatTimeManual(h, m) {
    const hourNum = parseInt(h, 10);
    const hh = hourNum === 8 ? '08' : String(hourNum);
    const min = parseInt(m, 10) || 0;
    if (min === 0) return `${hh}h`;
    const mm = String(min).padStart(2, '0');
    return `${hh}h${mm}min`;
  }

  function addMinutes(h, m, delta) {
    const total = (parseInt(h, 10) * 60 + (parseInt(m, 10) || 0) + delta) % (24 * 60);
    return {
      h: Math.floor(total / 60),
      m: total % 60
    };
  }

  function getSlotTimeRange(slotStr) {
    const parts = String(slotStr || '08:30').split(':').map(Number);
    const h = Number.isFinite(parts[0]) ? parts[0] : 8;
    const m = Number.isFinite(parts[1]) ? parts[1] : 30;
    const fim = addMinutes(h, m, 15);
    return {
      inicial: formatTimeManual(h, m),
      final: formatTimeManual(fim.h, fim.m)
    };
  }

  /* ---------- Conversor Numérico e Monetário por Extenso ---------- */
  const UNIDADES_M = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const UNIDADES_F = ['', 'uma', 'duas', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
  const DEZ_A_DEZENOVE = [
    'dez', 'onze', 'doze', 'treze', 'quatorze',
    'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'
  ];
  const DEZENAS = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
  const CENTENAS_M = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const CENTENAS_F = ['', 'cento', 'duzentas', 'trezentas', 'quatrocentas', 'quinhentas', 'seiscentas', 'setecentas', 'oitocentas', 'novecentas'];

  function centenaPorExtenso(n, feminino) {
    if (n === 0) return '';
    if (n === 100) return 'cem';
    const c = Math.floor(n / 100);
    const resto = n % 100;
    const d = Math.floor(resto / 10);
    const u = resto % 10;
    const partes = [];
    if (c > 0) partes.push(feminino ? CENTENAS_F[c] : CENTENAS_M[c]);
    if (resto >= 10 && resto <= 19) {
      partes.push(DEZ_A_DEZENOVE[resto - 10]);
    } else {
      if (d > 0) partes.push(DEZENAS[d]);
      if (u > 0) partes.push(feminino ? UNIDADES_F[u] : UNIDADES_M[u]);
    }
    return partes.join(' e ');
  }

  function inteiroPorExtenso(num, feminino) {
    const n = Math.floor(Math.abs(Number(num) || 0));
    if (n === 0) return 'zero';

    const bilhoes = Math.floor(n / 1000000000);
    const milhoes = Math.floor((n % 1000000000) / 1000000);
    const milhares = Math.floor((n % 1000000) / 1000);
    const unidades = n % 1000;

    const grupos = [];
    if (bilhoes > 0) grupos.push({ valor: bilhoes, texto: centenaPorExtenso(bilhoes, false) + (bilhoes === 1 ? ' bilhão' : ' bilhões') });
    if (milhoes > 0) grupos.push({ valor: milhoes, texto: centenaPorExtenso(milhoes, false) + (milhoes === 1 ? ' milhão' : ' milhões') });
    if (milhares > 0) grupos.push({ valor: milhares, texto: centenaPorExtenso(milhares, false) + ' mil' });
    if (unidades > 0) grupos.push({ valor: unidades, texto: centenaPorExtenso(unidades, Boolean(feminino)), isUnidade: true });

    if (grupos.length === 1) return grupos[0].texto;

    let res = '';
    for (let i = 0; i < grupos.length; i++) {
      const g = grupos[i];
      if (i === 0) {
        res = g.texto;
      } else if (i === grupos.length - 1) {
        if (g.isUnidade && (g.valor < 100 || g.valor % 100 === 0)) res += ' e ' + g.texto;
        else if (!g.isUnidade) res += ' e ' + g.texto;
        else res += ', ' + g.texto;
      } else {
        res += ', ' + g.texto;
      }
    }
    return res;
  }

  function formatBRL(num) {
    if (num === null || num === undefined || !Number.isFinite(num)) return '';
    return 'R$ ' + num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function valorPorExtenso(num) {
    if (num === null || num === undefined || !Number.isFinite(num) || num < 0) return '';
    const totalCentavos = Math.round(num * 100);
    const reais = Math.floor(totalCentavos / 100);
    const centavos = totalCentavos % 100;
    if (reais === 0 && centavos === 0) return 'zero real';

    const partes = [];
    if (reais > 0) {
      const ext = inteiroPorExtenso(reais, false);
      const precisaDe = reais >= 1000000 && reais % 1000000 === 0;
      const moeda = reais === 1 ? 'real' : (precisaDe ? 'de reais' : 'reais');
      partes.push(`${ext} ${moeda}`);
    }
    if (centavos > 0) {
      const ext = inteiroPorExtenso(centavos, false);
      partes.push(`${ext} ${centavos === 1 ? 'centavo' : 'centavos'}`);
    }
    return partes.join(' e ');
  }

  function formatValorCompleto(num) {
    if (num === null || num === undefined || !Number.isFinite(num)) return '';
    return `${formatBRL(num)} (${valorPorExtenso(num)})`;
  }

  function formatQuantidadeExtenso(qtd, singular, plural, feminino) {
    const n = parseInt(qtd, 10);
    if (!Number.isFinite(n) || n <= 0) return '';
    const numStr = n < 10 ? String(n).padStart(2, '0') : String(n);
    const ext = inteiroPorExtenso(n, Boolean(feminino));
    return `${numStr} (${ext}) ${n === 1 ? singular : plural}`;
  }

  function formatNumeroComExtenso(qtd, feminino) {
    const n = parseInt(qtd, 10);
    if (!Number.isFinite(n) || n <= 0) return '';
    const numStr = n < 10 ? String(n).padStart(2, '0') : String(n);
    const ext = inteiroPorExtenso(n, Boolean(feminino));
    return `${numStr} (${ext})`;
  }

  function formatPercentualExtenso(pct) {
    const n = parseFloat(String(pct).replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) return '';
    const intPart = Math.round(n);
    return `${intPart}% (${inteiroPorExtenso(intPart, false)} por cento)`;
  }

  function parseBRL(str) {
    if (str === null || str === undefined) return null;
    if (typeof str === 'number') return Number.isFinite(str) && str >= 0 ? Math.round(str * 100) / 100 : null;
    let s = String(str).replace(/R\$/gi, '').replace(/reais?/gi, '').trim();
    if (!s) return null;
    if (s.includes(',')) {
      s = s.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    const num = parseFloat(s);
    return Number.isFinite(num) && num >= 0 ? Math.round(num * 100) / 100 : null;
  }

  /* ---------- Gênero e Formatação Jurídica ---------- */
  function inferGenderFromFirstName(fullName) {
    const first = normalizeSearch(
      String(fullName || '')
        .replace(/^(?:dra?\.?)\s+/i, '')
        .trim()
        .split(/\s+/)[0] || ''
    );
    if (!first) return 'M';
    if (FEMALE_NAME_SPECIAL.has(first)) return 'F';
    if (MALE_NAME_END_A.has(first)) return 'M';
    if (first.endsWith('a')) return 'F';
    return 'M';
  }

  function isLikelyPJ(name, doc) {
    if (doc && onlyDigits(doc).length === 14) return true;
    return /\b(ltda\.?|s\/a|s\.a\.|eireli|me\b|epp\b|s\.?s\.?\b|mei\b|empresa|com[ée]rcio|comercial|servi[çc]os|banco|energia|equatorial|telefonia|supermercado|construtora|ind[úu]stria|distribuidora|cl[íi]nica|hospital|instituto|associa[çc][ãa]o|cooperativa|sebrae|lojas?|magazine|mercado|telecom|seguros|financeira|faculdade|escola|centro|farm[áa]cia|drogaria|posto|hotel|transportes|log[íi]stica|incorporadora|imobili[áa]ria|empreendimentos|atacad[ãa]o|auto\s+pe[çc]as|oficina|materiais|solu[çc][õo]es)\b/i.test(name || '');
  }

  function formatOab(raw) {
    if (!raw) return '';
    const cleaned = String(raw).trim().replace(/\s+/g, ' ');
    let m = cleaned.match(/OAB\s*\/?\s*([A-Z]{2})\s*(?:n[º°.]?\s*)?[:\-]?\s*([\d.]+(?:-[A-Z0-9]+)?)/i);
    if (m) return `OAB/${m[1].toUpperCase()} ${m[2].toUpperCase()}`;
    m = cleaned.match(/OAB\s*(?:n[º°.]?\s*)?[:\-]?\s*([\d.]+(?:-[A-Z0-9]+)?)\s*\/?\s*([A-Z]{2})/i);
    if (m) return `OAB/${m[2].toUpperCase()} ${m[1].toUpperCase()}`;
    m = cleaned.match(/^([A-Z]{2})\s*[-/\s]?\s*([\d.]+(?:-[A-Z0-9]+)?)$/i);
    if (m) return `OAB/${m[1].toUpperCase()} ${m[2].toUpperCase()}`;
    if (/^OAB/i.test(cleaned)) return cleaned.toUpperCase();
    return cleaned.toUpperCase();
  }

  function formatLawyerName(rawName, genero) {
    const clean = String(rawName || '')
      .replace(/^(?:dr\.?|dra\.?)\s+/i, '')
      .trim()
      .toUpperCase();
    if (!clean) return '';
    const prefix = genero === 'M' ? 'Dr.' : 'Dra.';
    return `${prefix} ${clean}`;
  }

  /* ---------- Extrator Cirúrgico do Espelho do PJe ---------- */
  // Corte obrigatório para jamais misturar advogado no nome da parte:
  const ADV_CUT_REGEX = /\b(?:advogad[oa]s?|adv\.?|dr\.?|dra\.?)\b/i;

  function cleanPartyNameRaw(str) {
    let s = String(str || '');
    // Remove tudo a partir de menções a advogado/Dr./Dra.
    const advIdx = s.search(ADV_CUT_REGEX);
    if (advIdx >= 0) s = s.slice(0, advIdx);

    // Remove qualquer trecho com OAB
    const oabIdx = s.search(/\bOAB\b/i);
    if (oabIdx >= 0) s = s.slice(0, oabIdx);

    // Remove tags e ruídos do PJe
    s = s
      .replace(/\(\s*(?:autor|autora|r[ée]u|r[ée]|exequente|executad[oa]|requerente|requerid[oa]|reclamante|reclamad[oa]|devedor(?:a)?|terceir[oa]|interessad[oa])\s*\)/gi, ' ')
      .replace(/\bpolo\s+(?:ativo|passivo)\b\s*[:\-–—]?/gi, ' ')
      .replace(/^(?:(?:a\s+|o\s+)?(?:parte\s+)?)?(?:requerente|requerida|requerido|exequente|executada|executado|autora|autor|r[ée]u|r[ée]|reclamante|reclamada|reclamado|devedora|devedor)\s*[:\-–—]\s*/i, '')
      .replace(/\b(?:CNPJ|CPF|RG)\s*[:#nº°.]*\s*[\d./-]+/gi, ' ')
      .replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g, ' ')
      .replace(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/g, ' ')
      .replace(/\b(?:presente|ausente|n\.?\s*\/?\s*cit|pet(?:i[çc][ãa]o)?\s+(?:em|no)\s+id\s*\d+)\b.*$/i, ' ')
      .replace(/^[\s\-–—:,.;()•*]+/, '')
      .replace(/[\s\-–—:,.;()•*]+$/, '')
      .replace(/\s+/g, ' ')
      .trim();

    return s.toUpperCase();
  }

  function extractAdvFromBlock(block) {
    const raw = String(block || '');
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    // 1. Linha estilo PJe: "NOME DO ADVOGADO - OAB AP3722-A - CPF: 000.000.000-00 (ADVOGADO)"
    for (const line of lines) {
      const hasAdvHint = ADV_CUT_REGEX.test(line) || /\bOAB\b/i.test(line);
      if (!hasAdvHint) continue;

      const pjeM = line.match(/^(?:(?:advogad[oa]s?|adv\.?)\s*[:\-–—]?\s*)?(?:(dr\.?|dra\.?)\s+)?([A-ZÀ-Úa-zà-ú][A-ZÀ-Úa-zà-ú\s.'-]{2,80}?)\s*[-–—]\s*(OAB\s*\/?\s*[A-Z]{0,2}\s*[\d.]+(?:-[A-Z0-9]+)?(?:\s*\/?\s*[A-Z]{2})?)/i);
      if (pjeM) {
        const titleHint = (pjeM[1] || '').toLowerCase();
        const nome = pjeM[2]
          .replace(/^(?:advogad[oa]s?|adv\.?|dr\.?|dra\.?)\s*[:\-–—]?\s*/i, '')
          .replace(/\s+/g, ' ')
          .trim()
          .toUpperCase();
        const oab = formatOab(pjeM[3]);
        const genero = titleHint.startsWith('dra')
          ? 'F'
          : (titleHint.startsWith('dr') ? 'M' : inferGenderFromFirstName(nome));
        return {
          temAdv: true,
          advNome: nome,
          advOab: oab,
          advGenero: genero,
          matchedLine: line
        };
      }
    }

    // 2. Fallback inline usando a regex de corte \b(?:advogad[oa]s?|adv\.?|dr\.?|dra\.?)\b
    const inlineRx = /\b(advogad([oa])s?|adv\.?|dra\.?|dr\.?)\s*[:\-–—]?\s*(?:(dra?\.?)\s+)?([A-ZÀ-Ú][A-ZÀ-Úa-zà-ú\s.'-]{2,70}?)(?=\s*(?:[-–—,;(\n]|OAB|CPF|CNPJ|\(\s*ADV|$))/i;
    const im = raw.match(inlineRx);
    if (im) {
      const marker = (im[1] || '').toLowerCase();
      const title2 = (im[3] || '').toLowerCase();
      const nome = (im[4] || '').replace(/\s+/g, ' ').trim().toUpperCase();
      const afterSlice = raw.slice(im.index, im.index + 160);
      const oabM = afterSlice.match(/\bOAB\s*\/?\s*[A-Z]{2}\s*[:\-]?\s*[\d.]+(?:-[A-Z0-9]+)?|\bOAB\s*[:\-]?\s*[\d.]+(?:-[A-Z0-9]+)?\s*\/?\s*[A-Z]{2}\b/i);
      const oab = oabM ? formatOab(oabM[0]) : '';
      let genero = inferGenderFromFirstName(nome);
      if (title2.startsWith('dra') || marker === 'dra.' || marker === 'dra' || im[2] === 'a') genero = 'F';
      else if (title2.startsWith('dr') || marker === 'dr.' || marker === 'dr' || im[2] === 'o') genero = 'M';

      if (nome.length >= 3) {
        return {
          temAdv: true,
          advNome: nome,
          advOab: oab,
          advGenero: genero,
          matchedLine: ''
        };
      }
    }

    return { temAdv: false, advNome: '', advOab: '', advGenero: 'F', matchedLine: '' };
  }

  function parseSinglePoloBlock(block) {
    const raw = String(block || '').trim();
    if (!raw) {
      return {
        nome: '',
        doc: '',
        docType: '',
        genero: 'a',
        temAdv: false,
        advNome: '',
        advOab: '',
        advGenero: 'F',
        peticaoId: '',
        certidaoId: '',
        isNaoCitado: false
      };
    }

    // 1. Primeiro isola e extrai o advogado para nunca contaminar nome nem CPF da parte
    const advInfo = extractAdvFromBlock(raw);
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    // Remove linhas que pertencem exclusivamente a advogados
    const nonAdvLines = lines.filter(line => {
      if (advInfo.matchedLine && line === advInfo.matchedLine) return false;
      if (/\(\s*ADVOGAD[OA]\s*\)/i.test(line)) return false;
      if (/^\s*(?:advogad[oa]s?|adv\.?|dr\.?|dra\.?)\b/i.test(line)) return false;
      if (/\bOAB\s*\/?\s*[A-Z]{2}/i.test(line) && !/\(\s*(?:AUTOR|AUTORA|R[ÉE]U|R[ÉE]|EXEQUENTE|EXECUTAD[OA]|REQUERENTE|REQUERID[OA])\s*\)/i.test(line)) {
        return false;
      }
      return true;
    });

    // Texto apenas da parte (cortando antes de qualquer menção inline de advogado)
    const partyAreaRaw = nonAdvLines.join('\n');
    const partyCutIdx = partyAreaRaw.search(ADV_CUT_REGEX);
    const partyOnlyText = partyCutIdx >= 0 ? partyAreaRaw.slice(0, partyCutIdx) : partyAreaRaw;

    // 2. Extrai CNPJ (14 dígitos) ou CPF (11 dígitos) SOMENTE da área da parte
    let doc = '';
    let docType = '';
    const cnpjM = partyOnlyText.match(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/)
      || partyOnlyText.match(/\bCNPJ\s*[:#nº°.]*\s*([\d./-]{14,18})/i);
    if (cnpjM) {
      const digits = onlyDigits(cnpjM[1] || cnpjM[0]);
      if (digits.length === 14) {
        doc = maskCNPJ(digits);
        docType = 'CNPJ';
      }
    }
    if (!doc) {
      const cpfM = partyOnlyText.match(/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/)
        || partyOnlyText.match(/\bCPF\s*[:#nº°.]*\s*([\d.-]{11,14})/i);
      if (cpfM) {
        const digits = onlyDigits(cpfM[1] || cpfM[0]);
        if (digits.length === 11) {
          doc = maskCPF(digits);
          docType = 'CPF';
        }
      }
    }

    // 3. Extrai nome da parte em CAIXA ALTA sem nunca incluir advogado
    let nome = '';
    // Prioridade A: linha com âncora CNPJ/CPF ou tag (AUTOR)/(REU)/(EXEQUENTE)/(EXECUTADO)
    for (const line of nonAdvLines) {
      const beforeAdv = line.search(ADV_CUT_REGEX) >= 0 ? line.slice(0, line.search(ADV_CUT_REGEX)) : line;
      if (/^(?:polo\s+(?:ativo|passivo))$/i.test(beforeAdv.trim())) continue;

      const docAnchor = beforeAdv.match(/^(.*?)\s*(?:[-–—,]|\()?\s*\b(?:CNPJ|CPF)\s*[:#nº°.]*\s*[\d./-]{11,18}/i);
      if (docAnchor) {
        const cand = cleanPartyNameRaw(docAnchor[1]);
        if (cand.length >= 2) {
          nome = cand;
          break;
        }
      }

      const tagAnchor = beforeAdv.match(/^(.*?)\(\s*(?:autor|autora|r[ée]u|r[ée]|exequente|executad[oa]|requerente|requerid[oa])\s*\)/i);
      if (tagAnchor) {
        const cand = cleanPartyNameRaw(tagAnchor[1]);
        if (cand.length >= 2) {
          nome = cand;
          break;
        }
      }
    }

    // Prioridade B: primeira linha substantiva limpa
    if (!nome) {
      for (const line of nonAdvLines) {
        if (/^(?:polo\s+(?:ativo|passivo)|processo|classe|assunto|orgao|órgão|juiz|valor|data)\b/i.test(line.trim())) continue;
        const cand = cleanPartyNameRaw(line);
        if (cand.length >= 2) {
          nome = cand;
          break;
        }
      }
    }

    // 4. Determina artigo/gênero da parte ('a' ou 'o')
    const pj = isLikelyPJ(nome, doc);
    let genero = 'a';
    if (!pj && nome) {
      genero = inferGenderFromFirstName(nome) === 'M' ? 'o' : 'a';
    }

    // 5. Pistas opcionais do PJe (petição ID, não citado ID)
    const petM = raw.match(/\bpet(?:i[çc][ãa]o)?\s+(?:em\s+|no\s+)?ID\s*[:#nº°.]*\s*(\d{3,15})/i);
    const certM = raw.match(/(?:n\.?\s*\/?\s*cit|n[ãa]o\s+citad[oa]|certid[ãa]o|citad[oa]|oficial)[^\n;]{0,60}?\bID\s*[:#nº°.]*\s*(\d{3,15})/i);
    const isNaoCitado = /\b(n\.?\s*\/?\s*cit|n[ãa]o\s+(?:foi\s+)?citad[oa]|cita[çc][ãa]o\s+negativa|mandado\s+negativo)\b/i.test(raw);

    return {
      nome,
      doc,
      docType,
      genero,
      temAdv: advInfo.temAdv,
      advNome: advInfo.advNome,
      advOab: advInfo.advOab,
      advGenero: advInfo.advGenero,
      peticaoId: petM ? petM[1] : '',
      certidaoId: certM ? certM[1] : '',
      isNaoCitado
    };
  }

  function isAdvLine(line) {
    if (!line) return false;
    if (/\(\s*ADVOGAD[OA]S?\s*\)/i.test(line)) return true;
    if (/^\s*(?:advogad[oa]s?|adv\.?|dr\.?|dra\.?)\b/i.test(line)) return true;
    if (/\bOAB\s*\/?\s*[A-Z]{2}/i.test(line)
      && !/\(\s*(?:AUTOR|AUTORA|R[ÉE]U|R[ÉE]|EXEQUENTE|EXECUTAD[OA]|REQUERENTE|REQUERID[OA]|RECLAMANTE|RECLAMAD[OA])\s*\)/i.test(line)) {
      return true;
    }
    return false;
  }

  function parseMultiplePoloBlock(block) {
    const raw = String(block || '').trim();
    if (!raw) return [];

    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const groups = [];
    let currentGroup = null;

    for (const line of lines) {
      if (/^(?:polo\s+(?:ativo|passivo))(?:\s*[:\-–—])?$/i.test(line)) continue;

      if (isAdvLine(line)) {
        if (!currentGroup) {
          currentGroup = { lines: [line], hasPartyLine: false };
          groups.push(currentGroup);
        } else {
          currentGroup.lines.push(line);
        }
        continue;
      }

      // Verifica se esta linha inicia uma nova parte (tem tag PJe, CNPJ/CPF ou já existe uma parte no grupo atual)
      const looksLikeParty = /\(\s*(?:AUTOR|AUTORA|R[ÉE]U|R[ÉE]|EXEQUENTE|EXECUTAD[OA]|REQUERENTE|REQUERID[OA]|RECLAMANTE|RECLAMAD[OA]|DEVEDOR(?:A)?)\s*\)/i.test(line)
        || /\b(?:CNPJ|CPF)\s*[:#nº°.]*\s*[\d./-]{11,18}/i.test(line)
        || /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b|\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(line);

      const looksLikeMeta = /^(?:processo|classe|assunto|[óo]rg[ãa]o|juiz|valor|data|pet(?:i[çc][ãa]o)?\s+(?:em|no)\s+id|n\.?\s*\/?\s*cit)/i.test(line);

      if (!currentGroup) {
        currentGroup = { lines: [line], hasPartyLine: !looksLikeMeta };
        groups.push(currentGroup);
      } else if (looksLikeMeta) {
        currentGroup.lines.push(line);
      } else if (currentGroup.hasPartyLine && (looksLikeParty || cleanPartyNameRaw(line).length >= 3)) {
        currentGroup = { lines: [line], hasPartyLine: true };
        groups.push(currentGroup);
      } else {
        currentGroup.lines.push(line);
        if (looksLikeParty || !looksLikeMeta) currentGroup.hasPartyLine = true;
      }
    }

    const parsed = groups
      .map(g => parseSinglePoloBlock(g.lines.join('\n')))
      .filter(p => p.nome || p.doc || p.temAdv);

    if (parsed.length === 0) {
      const single = parseSinglePoloBlock(raw);
      return (single.nome || single.doc || single.temAdv) ? [single] : [];
    }

    // Se houver várias partes e apenas a última trouxe advogado (padrão PJe em bloco), preserva advogado individual
    return parsed;
  }

  function extractPjeData(rawText) {
    const text = String(rawText || '').trim();
    if (!text) return null;

    const norm = normalizeSearch(text);
    const fase = /\b(exequente|executad[oa]|execucao|cumprimento\s+de\s+sentenca)\b/.test(norm)
      ? 'execucao'
      : 'conhecimento';

    let ativoBlock = '';
    let passivoBlock = '';

    // Estratégia 1: Marcadores explícitos "Polo ativo" / "Polo passivo"
    const idxAtivo = text.search(/\bpolo\s+ativo\b/i);
    const idxPassivo = text.search(/\bpolo\s+passivo\b/i);

    if (idxAtivo >= 0 && idxPassivo >= 0) {
      if (idxAtivo < idxPassivo) {
        ativoBlock = text.slice(idxAtivo, idxPassivo);
        passivoBlock = text.slice(idxPassivo);
      } else {
        passivoBlock = text.slice(idxPassivo, idxAtivo);
        ativoBlock = text.slice(idxAtivo);
      }
    } else if (idxPassivo >= 0) {
      ativoBlock = text.slice(0, idxPassivo);
      passivoBlock = text.slice(idxPassivo);
    } else {
      // Estratégia 2: Dividir por rótulos explícitos (REU/REQUERIDO/EXECUTADO)
      const lines = text.split(/\r?\n/);
      let splitLineIdx = -1;
      for (let i = 0; i < lines.length; i++) {
        if (/\(\s*(?:r[ée]u|r[ée]|requerid[oa]|executad[oa]|reclamad[oa])\s*\)/i.test(lines[i])
          || /^\s*(?:r[ée]u|r[ée]|requerid[oa]|executad[oa]|reclamad[oa]|devedor(?:a)?)\s*[:\-–—]/i.test(lines[i])) {
          splitLineIdx = i;
          break;
        }
      }
      if (splitLineIdx > 0) {
        ativoBlock = lines.slice(0, splitLineIdx).join('\n');
        passivoBlock = lines.slice(splitLineIdx).join('\n');
      } else if (/\s+(?:x|vs\.?|contra)\s+/i.test(text)) {
        const parts = text.split(/\s+(?:x|vs\.?|contra)\s+/i);
        ativoBlock = parts[0] || '';
        passivoBlock = parts.slice(1).join(' ') || '';
      } else {
        ativoBlock = text;
        passivoBlock = '';
      }
    }

    const ativos = parseMultiplePoloBlock(ativoBlock);
    const passivos = parseMultiplePoloBlock(passivoBlock);

    return {
      fase,
      ativos,
      passivos,
      ativo: ativos[0] || parseSinglePoloBlock(''),
      passivo: passivos[0] || parseSinglePoloBlock('')
    };
  }

  /* ---------- Utilitários de Texto e HTML ---------- */
  function stripCitationsAndArtifacts(text) {
    return String(text || '').replace(/\s*\[\d{1,3}\]/g, '');
  }

  function markdownBoldToHtml(mdText) {
    const clean = stripCitationsAndArtifacts(mdText).trim();
    if (!clean) return '';
    const paragraphs = clean.split(/\n{2,}/);
    return paragraphs.map(p => {
      const escaped = escapeHtml(p.trim())
        .replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
      return `<p>${escaped}</p>`;
    }).join('');
  }

  function stripMarkdownBold(mdText) {
    return stripCitationsAndArtifacts(mdText).replace(/\*\*([^*\n]+)\*\*/g, '$1').trim();
  }

  global.CejuscUtils = {
    MESES,
    MESES_MAP,
    ADV_CUT_REGEX,
    onlyDigits,
    escapeHtml,
    normalizeSearch,
    maskCPF,
    maskCNPJ,
    maskCpfOrCnpj,
    detectDocType,
    getTodayInfo,
    formatDateFromParts,
    parseDateStringToInfo,
    formatTimeManual,
    addMinutes,
    getSlotTimeRange,
    inteiroPorExtenso,
    formatBRL,
    valorPorExtenso,
    formatValorCompleto,
    formatQuantidadeExtenso,
    formatNumeroComExtenso,
    formatPercentualExtenso,
    parseBRL,
    inferGenderFromFirstName,
    isLikelyPJ,
    formatOab,
    formatLawyerName,
    extractPjeData,
    stripCitationsAndArtifacts,
    markdownBoldToHtml,
    stripMarkdownBold
  };
})(window);
