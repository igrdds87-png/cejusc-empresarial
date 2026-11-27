/* ==========================================================================
   js/local_engine.js — Motor Local Offline Definitivo (regras_cejusc.txt)
   Suporte completo a colagens cruas do PJe:
   - Ancoragem de Nome/CNPJ/CPF antes de (AUTOR)/(REU) e Advogado antes de (ADVOGADO)
   - Detecção de "pet em id..." sem presença -> Ausente + petição no mesmo parágrafo
   - Detecção de "n cit em id..." -> Ausente + não citada/intimada (sem "desacompanhada")
   - Omissão total do Art. 24 Res. 1074/2016 quando ambas as partes estiverem ausentes
   ========================================================================== */

(function (global) {
  'use strict';

  const U = global.CejuscUtils;

  const NON_NAME_STARTERS = new Set([
    'pediu', 'requereu', 'solicitou', 'informou', 'declarou', 'disse', 'afirmou',
    'alegou', 'manifestou', 'manifestou-se', 'compareceu', 'estava', 'esta', 'estou',
    'foi', 'sera', 'seria', 'nao', 'deixou', 'faltou', 'ausente', 'presente',
    'aceitou', 'recusou', 'propos', 'peticionou', 'pet', 'peticao', 'pagara', 'pagou',
    'recebeu', 'quer', 'queria', 'deseja', 'apresentou', 'juntou', 'concordou',
    'discordou', 'saiu', 'ficou', 'tem', 'teve', 'possui', 'havia', 'consta',
    'deve', 'devera', 'por', 'para', 'que', 'como', 'com', 'sem', 'em', 'no', 'na',
    'nos', 'nas', 'do', 'da', 'dos', 'das', 'se', 'e', 'ou', 'ja', 'tambem', 'ainda',
    'apenas', 'somente', 'so', 'entao', 'pois', 'mas', 'porem', 'contudo', 'tendo',
    'visto', 'citado', 'citada', 'intimado', 'intimada', 'devidamente', 'revelia',
    'acordo', 'desistiu', 'desiste', 'requer', 'pede', 'solicita', 'informa',
    'declara', 'diz', 'apareceu', 'veio', 'enviou', 'mandou', 'protocolou',
    'indicou', 'consulta', 'caso', 'prazo', 'polo', 'ativo', 'passivo', 'sessao',
    'audiencia', 'av', 'avenida', 'rua', 'travessa', 'rodovia', 'alameda', 'n'
  ]);

  const FEMALE_NAME_END_E = new Set([
    'tatiane', 'aline', 'simone', 'denise', 'elaine', 'diane', 'cristiane',
    'viviane', 'fabiane', 'lidiane', 'rosane', 'solange', 'alice', 'clarice',
    'eunice', 'janice', 'beatrice', 'caroline', 'karoline', 'jacqueline',
    'jaqueline', 'michelle', 'michele', 'gisele', 'giselle', 'danielle',
    'daniele', 'gabrielle', 'gabriele', 'emanuelle', 'emmanuelle', 'ane',
    'klayanne', 'luciane', 'juliane', 'regiane', 'ariane', 'mariane',
    'marilene', 'marlene', 'irene', 'helene', 'selene', 'valquirie', 'daiane',
    'dayane', 'rayane', 'raiane', 'tayane', 'thayane', 'nayane', 'naiane',
    'liane', 'eliane', 'oriane', 'keliane', 'cleide', 'neide', 'leide',
    'adelaide', 'matilde', 'clotilde', 'rute', 'celeste', 'salete', 'ivete',
    'anete', 'gorete', 'elisabete', 'izabete', 'janete', 'marinete', 'ivone',
    'mariluce', 'lucicleide', 'francicleide', 'joseane', 'rosiane', 'graciane',
    'ediane', 'elidiane', 'cleidiane', 'meire', 'leila', 'joyce', 'loice',
    'beatriz', 'raquel', 'isabel', 'izabel', 'ester', 'ingrid', 'thais', 'lais',
    'iris', 'suellen', 'helen', 'kellen', 'ellen', 'evelyn', 'yasmim', 'jasmim',
    'carmen', 'miriam', 'lilian', 'vivian'
  ]);

  const MALE_NAME_END_A = new Set([
    'luca', 'josua', 'nikola', 'mustafa', 'djalma', 'ubirajara', 'arimathea'
  ]);

  function inferGenderFromFirstName(fullName) {
    const first = U.normalizeSearch(String(fullName || '').replace(/^(?:dra?\.?)\s+/i, '').trim().split(/\s+/)[0] || '');
    if (!first) return 'M';
    if (FEMALE_NAME_END_E.has(first)) return 'F';
    if (MALE_NAME_END_A.has(first)) return 'M';
    if (first.endsWith('a')) return 'F';
    return 'M';
  }

  function startsWithNonName(str) {
    const clean = String(str || '').trim().replace(/^[\s:,\-–—(]+/, '');
    if (!clean) return true;
    const firstWord = U.normalizeSearch(clean.split(/[\s,.;:()\/]+/)[0]);
    return !firstWord || NON_NAME_STARTERS.has(firstWord);
  }

  function isLikelyPJ(name, doc, hasPreposto) {
    if (hasPreposto) return true;
    if (doc && U.onlyDigits(doc).length === 14) return true;
    return /\b(ltda\.?|s\/a|s\.a\.|eireli|me\b|epp\b|empresa|com[ée]rcio|comercial|servi[çc]os|banco|energia|equatorial|telefonia|supermercado|construtora|ind[úu]stria|distribuidora|cl[íi]nica|hospital|instituto|associa[çc][ãa]o|cooperativa|sebrae|lojas?|magazine|mercado|telecom|seguros|financeira|faculdade|escola|centro|farm[áa]cia|drogaria|posto|hotel|transportes|log[íi]stica|incorporadora|imobili[áa]ria|empreendimentos|atacad[ãa]o|auto\s+pe[çc]as|oficina)\b/i.test(name || '');
  }

  function stripPjeNoise(str) {
    return String(str || '')
      .replace(/\(\s*(?:autor|autora|r[ée]u|r[ée]|exequente|executad[oa]|requerente|requerid[oa]|reclamante|reclamad[oa]|devedor(?:a)?|advogad[oa])\s*\)/gi, ' ')
      .replace(/\bpolo\s+(?:ativo|passivo)\b\s*[:\-]?/gi, ' ')
      .replace(/\b\d{1,2}\s*h\s*\d{0,2}\s*(?:min)?\.?\b/gi, ' ')
      .replace(/\b\d{1,2}:\d{2}\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatOabStr(raw) {
    if (!raw) return '';
    const cleaned = String(raw).trim().replace(/\s+/g, ' ');
    // Suporta "OAB AP3722-A", "OAB/AP 3722-A", "OAB/AP 2468", "OAB 3722-A/AP"
    let m = cleaned.match(/OAB\s*\/?\s*([A-Z]{2})\s*(?:n[º°.]?\s*)?[:\-]?\s*([\d.]+(?:-[A-Z0-9]+)?)/i);
    if (m) return `OAB/${m[1].toUpperCase()} ${m[2].toUpperCase()}`;
    m = cleaned.match(/OAB\s*(?:n[º°.]?\s*)?[:\-]?\s*([\d.]+(?:-[A-Z0-9]+)?)\s*\/?\s*([A-Z]{2})/i);
    if (m) return `OAB/${m[2].toUpperCase()} ${m[1].toUpperCase()}`;
    if (/^OAB/i.test(cleaned)) return cleaned.toUpperCase();
    return 'OAB/' + cleaned.toUpperCase();
  }

  function formatLawyerUpper(rawName, genero) {
    if (!rawName) return '';
    const cleaned = rawName.trim();
    const titleMatch = cleaned.match(/^(dra?\.?)\s+(.+)$/i);
    if (titleMatch) {
      const t = titleMatch[1].toLowerCase().startsWith('dra') ? 'Dra.' : 'Dr.';
      return `${t} ${titleMatch[2].trim().toUpperCase()}`;
    }
    const defaultTitle = genero === 'M' ? 'Dr.' : 'Dra.';
    return `${defaultTitle} ${cleaned.toUpperCase()}`;
  }

  /* ---------- Fase, Data, Horário (Seletor Superior) e Equipe ---------- */
  function detectPhase(norm) {
    if (/\b(execucao|exequente|executada|executado|cumprimento de sentenca|sisbajud|desconto no beneficio|oficio.*inss)\b/.test(norm)) {
      return 'execucao';
    }
    return 'conhecimento';
  }

  function extractHearingDate() {
    // Regra (2): A data do cabeçalho (Data inicial / Data final e I - AUDIÊNCIA) usa SEMPRE a data atual do sistema (hoje),
    // nunca puxando datas de vencimento de parcelas citadas no meio do acordo.
    return U.getTodayInfo();
  }

  function resolveHearingTime(sessionCtx) {
    const slot = (sessionCtx && sessionCtx.horario) || '08:30';
    const parts = slot.split(':').map(Number);
    const h = Number.isFinite(parts[0]) ? parts[0] : 8;
    const m = Number.isFinite(parts[1]) ? parts[1] : 30;
    const fim = U.addMinutes(h, m, 15);
    return {
      inicial: U.formatTimeManual(h, m),
      final: U.formatTimeManual(fim.h, fim.m)
    };
  }

  function resolveTeam(sessionCtx) {
    const ctx = sessionCtx || {};
    const concObj = ctx.conciliador || { nome: 'IGOR DIAS DA SILVA', genero: 'M', titular: false };
    const juizObj = ctx.juiz || { nome: 'Eleusa da Silva Muniz', genero: 'F' };
    const supervisor = (ctx.supervisor || 'ODJAN CRÍSTIAN GUIMARÃES PAES LIMA').toUpperCase();
    const isTitular = Boolean(concObj.titular) || U.normalizeSearch(concObj.nome) === U.normalizeSearch(supervisor);

    return {
      conciliador: (concObj.nome || 'IGOR DIAS DA SILVA').trim().toUpperCase(),
      conciliadorGenero: concObj.genero === 'F' ? 'F' : 'M',
      conciliadorTitular: isTitular,
      supervisor,
      magistrado: (juizObj.nome || '').trim(),
      genero: juizObj.genero === 'M' ? 'M' : 'F'
    };
  }

  /* ---------- Extração de Advogado no Padrão PJe ("NOME - OAB AP3722-A - CPF: ... (ADVOGADO)") ---------- */
  function extractPjeAdvogadoChunk(blockText) {
    // Ex: "TATIANE DOS ANJOS BARROS - OAB AP3722-A - CPF: 804.947.732-00 (ADVOGADO)"
    const rx = /(?:^|[\n.;)]|\(\s*(?:autor|autora|r[ée]u|r[ée]|exequente|executad[oa]|requerente|requerid[oa])\s*\))\s*([A-ZÀ-Ú][A-Za-zÀ-ú\s]{2,70}?)\s*[-–—]\s*(OAB\s*\/?\s*[A-Z]{0,2}\s*[\d.]+(?:-[A-Z0-9]+)?(?:\s*\/?\s*[A-Z]{2})?)(?:\s*[-–—]\s*CPF\s*[:#nº°.]*\s*[\d.-]+)?\s*(?:\(\s*ADVOGAD[OA]\s*\))?/i;
    const m = (blockText || '').match(rx);
    if (!m) return null;

    const rawName = m[1].trim().replace(/^(?:dr\.?|dra\.?)\s+/i, '');
    if (!rawName || startsWithNonName(rawName)) return null;

    const advOab = formatOabStr(m[2]);
    const advGenero = /\bdra\.\b/i.test(m[1]) ? 'F' : (/\bdr\.\b/i.test(m[1]) ? 'M' : inferGenderFromFirstName(rawName));

    // Remove apenas o trecho do advogado (preservando o delimitador inicial como "(AUTOR)")
    const fullMatch = m[0];
    const namePosInMatch = fullMatch.indexOf(m[1]);
    const advOnlySubstring = fullMatch.slice(namePosInMatch);
    const remainingBlock = blockText.replace(advOnlySubstring, ' ').replace(/\s+/g, ' ').trim();

    return {
      advNome: rawName,
      advGenero,
      advOab,
      remainingBlock
    };
  }

  /* ---------- Extração de Petição e Endereço no Bloco (suporta "pet em id 32908910 - Petição (Informar novo endereço), AV ...") ---------- */
  function extractPetitionAndAddressFromBlock(blockText) {
    const s = blockText || '';
    let peticao = null;
    let novoEndereco = '';
    let blockWithoutPetAndAddr = s;

    // Padrão 1 (PJe curto): "pet em id 32908910 - Petição (Informar novo endereço), AV ALAGOAS 541, PACOVAL — MACAPA/AP — 68908-300."
    const pjePetM = s.match(/\bpet(?:i[çc][ãa]o)?\s+(?:em\s+|no\s+)?ID\s*[:#nº°.]*\s*(\d{3,15})\s*(?:[-–—]\s*peti[çc][ãa]o\s*)?(?:\(([^)]+)\))?/i);
    if (pjePetM) {
      const id = pjePetM[1];
      const desc = (pjePetM[2] || '').trim();
      peticao = {
        id,
        rawDesc: desc,
        pedido: desc ? normalizePetitionDesc(desc) : ''
      };
      blockWithoutPetAndAddr = blockWithoutPetAndAddr.replace(pjePetM[0], ' ');
    }

    // Padrão 2 (Narrativo): "peticionou no ID 32908910, requerendo ..."
    if (!peticao) {
      const narM = s.match(/peticionou\s+(?:no|nos\s+autos\s*,?\s*no|em)?\s*ID\s*[:#nº°.]*\s*(\d{3,15})\s*,?\s*(?:requerendo|pedindo|solicitando)\s+([^.\n;]+)/i)
        || s.match(/peti[çc][ãa]o\s+(?:de\s+|no\s+)?ID\s*[:#nº°.]*\s*(\d{3,15})\s*,?\s*(?:requerendo|pedindo|solicitando)\s+([^.\n;]+)/i);
      if (narM) {
        peticao = {
          id: narM[1],
          rawDesc: narM[2].trim(),
          pedido: narM[2].trim().replace(/\.$/, '')
        };
        blockWithoutPetAndAddr = blockWithoutPetAndAddr.replace(narM[0], ' ');
      }
    }

    // Extrai endereço explícito (ex: "AV ALAGOAS 541, PACOVAL — MACAPA/AP — 68908-300.") e remove do bloco de nome da parte!
    const addrM = blockWithoutPetAndAddr.match(/\b((?:AV\.?|AVENIDA|RUA|TRAVESSA|TV\.?|RODOVIA|ALAMEDA|ESTRADA|PASSAGEM|CONJUNTO|LOT\.?|LOTEAMENTO)\s+[^\n]{5,120}?\d{5}-\d{3})\.?/i)
      || blockWithoutPetAndAddr.match(/\b((?:AV\.?|AVENIDA|RUA|TRAVESSA|TV\.?|RODOVIA)\s+[^.\n]{5,100}?\/[A-Z]{2})\.?/i);
    if (addrM) {
      novoEndereco = addrM[1].replace(/\\\.$/, '').replace(/\.$/, '').trim();
      blockWithoutPetAndAddr = blockWithoutPetAndAddr.replace(addrM[0], ' ');
    }

    // Limpa sobras soltas de "Petição (...)" ou "\."
    blockWithoutPetAndAddr = blockWithoutPetAndAddr
      .replace(/\\\./g, '.')
      .replace(/\s+/g, ' ')
      .trim();

    return { peticao, novoEndereco, cleanedBlock: blockWithoutPetAndAddr };
  }

  function normalizePetitionDesc(desc) {
    const n = U.normalizeSearch(desc);
    if (/informar\s+novo\s+enderec|novo\s+enderec|enderec[oa]\s+atualizad/.test(n)) {
      return 'informar novo endereço';
    }
    return desc.replace(/\.$/, '').trim();
  }

  /* ---------- Cruzamento Prioritário com Prepostos (2 passadas sem colisão) ---------- */
  function findKnownPrepostoInSlice(sliceText, prepostos) {
    const normSlice = U.normalizeSearch(sliceText || '');
    const digitsSlice = U.onlyDigits(sliceText || '');
    const list = prepostos || [];

    for (const p of list) {
      const fullNome = p.nome || '';
      const cpf = p.cpf || '';
      const cnpj = p.cnpj || '';
      const empresa = p.empresa || '';

      if (U.onlyDigits(cnpj).length === 14 && digitsSlice.includes(U.onlyDigits(cnpj))) return { preposto: p };
      if (U.onlyDigits(cpf).length === 11 && digitsSlice.includes(U.onlyDigits(cpf))) return { preposto: p };
      if (empresa && normSlice.includes(U.normalizeSearch(empresa))) return { preposto: p };

      if (fullNome) {
        const normFull = U.normalizeSearch(fullNome);
        const tokens = normFull.split(/\s+/).filter(Boolean);
        if (normSlice.includes(normFull)) return { preposto: p };
        if (tokens.length >= 2 && new RegExp(`\\b${tokens[0]}\\s+${tokens[1]}\\b`).test(normSlice)) return { preposto: p };
        if (tokens.length >= 3 && new RegExp(`\\b${tokens[0]}\\s+${tokens[tokens.length - 1]}\\b`).test(normSlice)) return { preposto: p };
      }
    }

    for (const p of list) {
      if (!p.oficial) continue;
      const tokens = U.normalizeSearch(p.nome || '').split(/\s+/).filter(Boolean);
      const first = tokens[0] || '';
      if (first.length >= 5 && new RegExp(`\\b${first}\\b`).test(normSlice)) return { preposto: p };
      if (first.length >= 3 && new RegExp(`\\b(?:prepost[oa]|representad[oa])\\s+(?:por\\s+|pel[oa]\\s+)?${first}\\b`).test(normSlice)) return { preposto: p };
    }

    return null;
  }

  function removeMatchedPrepostoFromText(rawText, matchedPreposto) {
    if (!matchedPreposto || !rawText) return rawText;
    const fullNome = matchedPreposto.nome || '';
    if (!fullNome) return rawText;

    const tokens = fullNome.split(/\s+/).filter(Boolean);
    const makeAccentPattern = (word) => word
      .replace(/[aáàâãä]/gi, '[aáàâãä]')
      .replace(/[eéèêë]/gi, '[eéèêë]')
      .replace(/[iíìîï]/gi, '[iíìîï]')
      .replace(/[oóòôõö]/gi, '[oóòôõö]')
      .replace(/[uúùûü]/gi, '[uúùûü]')
      .replace(/[cç]/gi, '[cç]');

    const accTokens = tokens.map(makeAccentPattern);
    const variants = [];
    if (accTokens.length >= 2) variants.push(accTokens.join('\\s+'));
    if (accTokens.length >= 3) variants.push(accTokens.slice(0, 3).join('\\s+'));
    if (accTokens.length >= 2) variants.push(accTokens.slice(0, 2).join('\\s+'));
    if (accTokens.length >= 3) variants.push(accTokens[0] + '\\s+' + accTokens[accTokens.length - 1]);
    if (tokens[0] && tokens[0].length >= 5) variants.push(accTokens[0]);

    let cleaned = rawText;
    for (const v of variants) {
      const rx = new RegExp(`(?:\\b(?:representad[oa]\\s+(?:por|pel[oa])\\s+)?(?:su[ao]\\s+)?prepost[oa]\\s*[:\\-]?\\s*)?\\b${v}\\b`, 'gi');
      if (rx.test(cleaned)) {
        cleaned = cleaned.replace(rx, ' ');
        break;
      }
    }
    return cleaned.replace(/\s+/g, ' ').trim();
  }

  /* ---------- Extração Ancorada do Nome Real da Parte (Regra 1) ---------- */
  function stripRolePrefix(str) {
    return String(str || '')
      .replace(/^(?:(?:a\s+|o\s+)?(?:parte\s+)?)?(?:requerente|requerida|requerido|exequente|executada|executado|autora|autor|r[ée]u|r[ée]|reclamante|reclamada|reclamado|devedora|devedor)\s*[:\-]\s*/i, '')
      .replace(/^(?:a\s+empresa\s+|a\s+parte\s+|presente\s+|ausente\s+)/i, '')
      .trim();
  }

  function truncateAtBoundary(raw) {
    if (!raw) return '';
    let s = stripRolePrefix(stripPjeNoise(raw).replace(/^[\s:,\-–—.;()\\]+/, ''));

    const boundaryRx = /\s*(?:[,;\n(]|(?:\s+[-–—]\s+)|\b(?:CPF|CNPJ|RG|representad[oa]|acompanhad[oa]|desacompanhad[oa]|prepost[oa]|advogad[oa]|dr\.?|dra\.?|patrono|patrona|carta\s+de\s+preposi|sem\s+carta|com\s+carta|procura[çc][ãa]o|substabelecimento|presente|ausente|compareceu|n[ãa]o\s+compareceu|n[ãa]o\s+apareceu|faltou|deixou\s+de|citad[oa]|intimad[oa]|devidamente|pediu|requereu|solicitou|informou|declarou|disse|manifestou|peticionou|apenas\s+peticionou|aceitou|recusou|prop[ôo]s|pagar[áa]|comp[ôo]s|celebrou|estava|foi\s+|que\s+|consulta\s+[àa]|sem\s+retorno|mandado|carta\s+precat|pesquisa\s+de\s+endere|revelia|acordo|julg(?:amento)?\s+antecipado|prazo\s+p|caso\s+seja|ouvinte|acad[êe]mic|n\.?\s*cit|e\s+a\s+parte|e\s+o\s+|x\s+|contra\s+)\b)/i;
    const idx = s.search(boundaryRx);
    if (idx >= 0) s = s.slice(0, idx);

    s = s.replace(/(?<!\bLtda)(?<!\bS\.A)(?<!\bMe)(?<!\bEpp)(?<!\bCia)(?<!\b[A-Z])\.\s.*$/i, '');
    s = s.replace(/[\s,.\-–—;:()\\]+$/, '').trim();
    s = stripRolePrefix(s);
    return s;
  }

  function extractPartyNameFromBlock(blockText, roleRegex, matchedPreposto) {
    let cleaned = stripPjeNoise(blockText);
    if (matchedPreposto) {
      cleaned = removeMatchedPrepostoFromText(cleaned, matchedPreposto);
    }
    cleaned = cleaned.replace(/^[\s,.;:\-–—\\]*(?:presente|ausente)\b[\s,.;:\-–—\\]*/i, '').trim();

    // PRIORIDADE MÁXIMA (Ancoragem no padrão PJe): texto imediatamente ANTES de "- CNPJ:" ou "- CPF:"
    // Pega o último segmento limpo antes de CNPJ/CPF (preservando iniciais como "C. A. CARVALHO NETO LTDA" e "A S DO MONTE LTDA"!)
    const docAnchorM = cleaned.match(/([^\n;]{2,110}?)\s*(?:[-–—,]|\()?\s*\b(?:CNPJ|CPF)\s*[:#nº°.]*\s*[\d./-]{11,18}/i);
    if (docAnchorM) {
      let rawBefore = docAnchorM[1].trim();
      // Se ainda houver algum prefixo solto antes de um separador forte (ex: "..., ", "— ", "PRESENTE "), pega a parte mais próxima do CNPJ/CPF
      const afterLastSep = rawBefore.split(/(?:,\s+|\s+[—–]\s+|\b(?:presente|ausente)\b\s*)/i).pop().trim();
      const candidate = truncateAtBoundary(afterLastSep || rawBefore);
      if (candidate && candidate.length >= 2 && !startsWithNonName(candidate)) return candidate;
    }

    // Prioridade B: Rótulo explícito com dois-pontos ("Requerida: Comercial Norte Ltda")
    const colonRx = new RegExp(`\\b(?:parte\\s+)?(?:${roleRegex})\\s*:\\s*([^\\n]{2,150})`, 'i');
    const cm = cleaned.match(colonRx);
    if (cm && !startsWithNonName(cm[1])) {
      const candidate = truncateAtBoundary(cm[1]);
      if (candidate && candidate.length >= 2 && !startsWithNonName(candidate)) return candidate;
    }

    // Prioridade C: Rótulo em texto corrido
    const inlineRx = new RegExp(`\\b(?:parte\\s+)?(?:${roleRegex})(?:\\s*[,\\-]\\s*|\\s+)([^\\n]{2,150})`, 'gi');
    let im;
    while ((im = inlineRx.exec(cleaned)) !== null) {
      if (startsWithNonName(im[1])) continue;
      const candidate = truncateAtBoundary(im[1]);
      if (candidate && candidate.length >= 2 && !startsWithNonName(candidate)) return candidate;
    }

    // Prioridade D: Início direto do bloco limpo
    const directCandidate = truncateAtBoundary(cleaned);
    if (directCandidate && directCandidate.length >= 2 && !startsWithNonName(directCandidate)) return directCandidate;

    return '';
  }

  function extractDetailsFromSlice(sliceText, partyName, matchedPreposto, pjeAdv) {
    const s = sliceText || '';

    const cnpjM = s.match(/\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/) || s.match(/\bCNPJ\s*[:#nº°.]*\s*([\d./-]{14,18})/i);
    const cnpj = cnpjM ? (cnpjM[1] ? U.maskCNPJ(cnpjM[1]) : cnpjM[0]) : '';

    const cpfList = [];
    const cpfRx = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\bCPF\s*[:#nº°.]*\s*([\d.-]{11,14})/gi;
    let cm;
    while ((cm = cpfRx.exec(s)) !== null) {
      const formatted = cm[1] ? U.maskCPF(cm[1]) : cm[0];
      if (formatted && !cpfList.includes(formatted)) cpfList.push(formatted);
    }

    let prepostoNome = matchedPreposto ? (matchedPreposto.nome || '') : '';
    let prepostoGenero = matchedPreposto ? (matchedPreposto.genero === 'M' ? 'M' : 'F') : 'F';
    let prepostoCpf = matchedPreposto ? (matchedPreposto.cpf || '') : '';

    if (!prepostoNome) {
      const prepPatterns = [
        /(?:representad[oa]\s+pel[oa]\s+|pel[oa]\s+|como\s+)?prepost([oa])\s*(?:[:\-]|\s+de\s+nome)?\s*([A-ZÀ-Ú][A-Za-zÀ-ú\s]{2,60}?)(?=\s*(?:[,;().\n]|CPF|RG|OAB|portador|inscrit|carta|sem\s+carta|com\s+carta|advogad|acompanhad|desacompanhad|e\s+(?:a\s+|o\s+|pel[oa]\s+|d[oa]\s+)?(?:advogad|dra?\.?|acompanhad)|$))/i,
        /representad[oa]\s+por\s+(?:su[ao]\s+prepost([oa])\s+)?([A-ZÀ-Ú][A-Za-zÀ-ú\s]{2,60}?)(?=\s*(?:[,;().\n]|CPF|RG|OAB|portador|inscrit|carta|sem\s+carta|com\s+carta|advogad|acompanhad|desacompanhad|e\s+(?:a\s+|o\s+|pel[oa]\s+|d[oa]\s+)?(?:advogad|dra?\.?|acompanhad)|$))/i
      ];
      for (const rx of prepPatterns) {
        const pm = s.match(rx);
        if (pm) {
          const cand = (pm[2] || '').replace(/^(?:seu|sua|o|a)\s+/i, '').trim();
          if (cand && !startsWithNonName(cand) && !/^(?:advogad|dr\.?|dra\.?)/i.test(cand)) {
            prepostoNome = cand;
            if (pm[1]) prepostoGenero = pm[1].toLowerCase() === 'o' ? 'M' : 'F';
            else prepostoGenero = /\bpreposto\b/i.test(pm[0]) ? 'M' : 'F';
            break;
          }
        }
      }
    }

    if (!prepostoCpf && prepostoNome) {
      const prepCpfM = s.match(/prepost[oa][^\n;]{0,90}?(?:CPF\s*[:#nº°.]*\s*)(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/i)
        || s.match(/representad[oa][^\n;]{0,90}?(?:CPF\s*[:#nº°.]*\s*)(\d{3}\.?\d{3}\.?\d{3}-?\d{2})/i);
      if (prepCpfM) prepostoCpf = U.maskCPF(prepCpfM[1]);
    }

    let partyDoc = cnpj || (matchedPreposto && matchedPreposto.cnpj ? matchedPreposto.cnpj : '');
    if (!partyDoc) {
      const nonPrepCpf = cpfList.find(c => c !== prepostoCpf);
      if (nonPrepCpf) partyDoc = nonPrepCpf;
    } else if (!prepostoCpf && prepostoNome && cpfList.length > 0) {
      prepostoCpf = cpfList[0];
    }

    const semCarta = /\bsem\s+carta\s+de\s+preposi[çc][ãa]o\b|\bn[ãa]o\s+(?:apresentou|juntou|possui)\s+carta\s+de\s+preposi[çc][ãa]o\b/i.test(s);
    const cartaIdM = s.match(/carta\s+de\s+preposi[çc][ãa]o[^\n;]{0,40}?\bID\s*[:#nº°.]*\s*(\d{3,15})/i)
      || s.match(/\bcarta\s+ID\s*[:#nº°.]*\s*(\d{3,15})/i);
    const cartaId = !semCarta
      ? ((cartaIdM && cartaIdM[1]) || (matchedPreposto && matchedPreposto.cartaId) || '')
      : '';

    const desacompanhada = /\b(desacompanhad[oa]\s+de\s+advogad[oa]|sem\s+advogad[oa])\b/i.test(s);
    let advNome = pjeAdv ? pjeAdv.advNome : '';
    let advGenero = pjeAdv ? pjeAdv.advGenero : 'F';
    let advOab = pjeAdv ? pjeAdv.advOab : '';

    if (!advNome && !desacompanhada) {
      const advPatterns = [
        /(?:acompanhad[oa]\s+(?:d[oa]\s+|de\s+su[ao]\s+)?|e\s+(?:pel[oa]\s+|d[oa]\s+|a\s+|o\s+)?|\b)(advogad([oa])|patron([oa])|dr\.|dra\.)\s*(?:d[oa]\s+(?:empresa|parte|requerente|requerid[oa]|exequente|executad[oa]|autora?|r[ée]u?)\s*)?(?:[:,.\-]\s*)?(?:(dr\.?|dra\.?)\s+)?([A-ZÀ-Ú][A-Za-zÀ-ú\s]{2,60}?)(?=\s*(?:[,;().\n\-]|OAB|CPF|procura|substabel|tel|fone|sem\s+habilit|e\s+a\s+parte|n[ãa]o\s+|$))/i
      ];
      for (const rx of advPatterns) {
        const am = s.match(rx);
        if (am) {
          const prefix = (am[1] || '').toLowerCase();
          const title2 = (am[4] || '').trim();
          const rawName = (am[5] || '').trim();
          if (rawName && !startsWithNonName(rawName)) {
            advNome = title2 ? `${title2} ${rawName}` : (/^dra?\.$/i.test(prefix) ? `${am[1]} ${rawName}` : rawName);
            if (am[2]) advGenero = am[2].toLowerCase() === 'o' ? 'M' : 'F';
            else if (am[3]) advGenero = am[3].toLowerCase() === 'o' ? 'M' : 'F';
            else advGenero = /dra\.?|advogada|patrona/i.test(prefix + ' ' + title2) ? 'F' : 'M';
            break;
          }
        }
      }
    }

    if (!advOab && !desacompanhada) {
      const oabM = s.match(/\bOAB\s*\/?\s*[A-Z]{2}\s*(?:n[º°.]?\s*)?[:\-]?\s*[\d.]+(?:-[A-Z0-9]+)?|\bOAB\s*(?:n[º°.]?\s*)?[:\-]?\s*[\d.]+(?:-[A-Z0-9]+)?\s*\/?\s*[A-Z]{2}\b/i);
      if (oabM) advOab = formatOabStr(oabM[0]);
    }

    const procIdM = s.match(/procura[çc][ãa]o[^\n;]{0,30}?\bID\s*[:#nº°.]*\s*(\d{3,15})/i);
    const substIdM = s.match(/substabelecimento[^\n;]{0,30}?\bID\s*[:#nº°.]*\s*(\d{3,15})/i);
    const advSemHab = /\bsem\s+habilita[çc][ãa]o\b|\bhabilitar(?:-se)?\s+nos\s+autos\b/i.test(s);

    const isPJ = isLikelyPJ(partyName, partyDoc, Boolean(prepostoNome || semCarta || cartaId));

    return {
      doc: partyDoc,
      isPJ,
      prepostoNome,
      prepostoGenero,
      prepostoCpf,
      cartaId,
      semCarta,
      advNome,
      advGenero,
      advOab,
      advIdProc: procIdM ? procIdM[1] : '',
      advIdSubst: substIdM ? substIdM[1] : '',
      advSemHab,
      desacompanhada
    };
  }

  /* ---------- Ouvintes (Acadêmicos de Direito) ---------- */
  function extractOuvintes(text) {
    const m = text.match(/(?:ouvintes?|acad[êe]mic[oa]s?\s+de\s+direito)\s*[:\-]?\s*([^\n.;]+)/i);
    if (!m || !m[1]) return '';
    const nomes = m[1]
      .replace(/^(?:os|as|o|a|de|como|participaram|acompanhou|acompanharam)\s+/i, '')
      .replace(/\s*(?:que\s+acompanh|para\s+fins).*$/i, '')
      .trim();
    if (!nomes || nomes.length < 3) return '';
    const plural = /[,;&]|\be\b/i.test(nomes) || /\bouvintes\b|\bacad[êe]mic[oa]s\b/i.test(m[0]);
    if (plural) {
      return `Presentes, ainda, como ouvintes, os(as) acadêmicos(as) de Direito ${nomes}, que acompanharam a sessão para fins acadêmicos/estágio.`;
    }
    return `Presente, ainda, como ouvinte, o(a) acadêmico(a) de Direito ${nomes}, que acompanhou a sessão para fins acadêmicos/estágio.`;
  }

  /* ---------- Divisão em Polo Ativo e Polo Passivo ---------- */
  function splitIntoPoloBlocks(text) {
    const textSemOuvintes = text.replace(/\b(?:ouvintes?|acad[êe]mic[oa]s?\s+de\s+direito)\s*[:\-]?[^\n.]*\.?/gi, ' ').trim();

    const poloPassivoIdx = textSemOuvintes.search(/\bpolo\s+passivo\b/i);
    const poloAtivoIdx = textSemOuvintes.search(/\bpolo\s+ativo\b/i);

    if (poloAtivoIdx >= 0 && poloPassivoIdx >= 0) {
      if (poloAtivoIdx < poloPassivoIdx) {
        return {
          ativoBlock: textSemOuvintes.slice(poloAtivoIdx, poloPassivoIdx),
          passivoBlock: textSemOuvintes.slice(poloPassivoIdx)
        };
      }
      return {
        passivoBlock: textSemOuvintes.slice(poloPassivoIdx, poloAtivoIdx),
        ativoBlock: textSemOuvintes.slice(poloAtivoIdx)
      };
    }

    const ativoColonIdx = textSemOuvintes.search(/\b(?:parte\s+)?(?:requerente|exequente|autora?|reclamante)\s*:/i);
    const passivoColonIdx = textSemOuvintes.search(/\b(?:parte\s+)?(?:requerid[oa]|executad[oa]|r[ée]u|r[ée]|reclamad[oa])\s*:/i);

    if (ativoColonIdx >= 0 && passivoColonIdx >= 0) {
      if (ativoColonIdx < passivoColonIdx) {
        return {
          ativoBlock: textSemOuvintes.slice(ativoColonIdx, passivoColonIdx),
          passivoBlock: textSemOuvintes.slice(passivoColonIdx)
        };
      }
      return {
        passivoBlock: textSemOuvintes.slice(passivoColonIdx, ativoColonIdx),
        ativoBlock: textSemOuvintes.slice(ativoColonIdx)
      };
    }

    const passivoWordRx = /\b(?:parte\s+)?(?:requerid[oa]|executad[oa]|r[ée]u|r[ée]|reclamad[oa]|devedor(?:a)?)\b/gi;
    let passivoSplitIdx = -1;
    let m;
    while ((m = passivoWordRx.exec(textSemOuvintes)) !== null) {
      const after = textSemOuvintes.slice(m.index + m[0].length, m.index + m[0].length + 40);
      if (!startsWithNonName(after) || /^\s*[:,\-]\s*[A-ZÀ-Ú]/i.test(after)) {
        passivoSplitIdx = m.index;
        break;
      }
    }

    if (passivoSplitIdx > 0) {
      let pBlock = textSemOuvintes.slice(passivoSplitIdx);
      const laterAtivo = pBlock.slice(1).search(/(?:^|[.\n;])\s*(?:a\s+|o\s+)?(?:parte\s+)?(?:requerente|exequente|autora?)\b/i);
      if (laterAtivo > 0) pBlock = pBlock.slice(0, laterAtivo + 1);
      return {
        ativoBlock: textSemOuvintes.slice(0, passivoSplitIdx),
        passivoBlock: pBlock
      };
    }

    const vsM = textSemOuvintes.match(/^(.*?)\s+(?:x|vs\.?|contra)\s+(.*)$/is);
    if (vsM) return { ativoBlock: vsM[1], passivoBlock: vsM[2] };

    return { ativoBlock: textSemOuvintes, passivoBlock: '' };
  }

  function extractParties(text, phase, savedPrepostos) {
    const norm = U.normalizeSearch(text);
    const terms = phase === 'execucao'
      ? { ativo: 'Exequente', passivo: 'Executada', ativoLower: 'exequente', passivoLower: 'executada', tipoAcao: 'execução' }
      : { ativo: 'Requerente', passivo: 'Requerida', ativoLower: 'requerente', passivoLower: 'requerida', tipoAcao: 'ação' };

    const ativoRoleRx = 'requerente|exequente|autora|autor|reclamante|polo\\s+ativo';
    const passivoRoleRx = 'requerida|requerido|executada|executado|r[ée]u|r[ée]|reclamada|reclamado|devedora|devedor|polo\\s+passivo';

    const { ativoBlock, passivoBlock } = splitIntoPoloBlocks(text);

    // 1. Extrai e remove petição + endereço ANTES de extrair o nome da parte (evita pegar "pet em id..." ou "AV ALAGOAS..." como nome!)
    const ativoPetInfo = extractPetitionAndAddressFromBlock(ativoBlock);
    const passivoPetInfo = extractPetitionAndAddressFromBlock(passivoBlock);

    // 2. Extrai e remove bloco PJe de "(ADVOGADO)" ANTES de extrair CPF/CNPJ e nome da parte!
    const ativoPjeAdv = extractPjeAdvogadoChunk(ativoPetInfo.cleanedBlock);
    const passivoPjeAdv = extractPjeAdvogadoChunk(passivoPetInfo.cleanedBlock);

    const ativoCoreBlock = ativoPjeAdv ? ativoPjeAdv.remainingBlock : ativoPetInfo.cleanedBlock;
    const passivoCoreBlock = passivoPjeAdv ? passivoPjeAdv.remainingBlock : passivoPetInfo.cleanedBlock;

    // 3. Cruzamento prioritário com prepostos
    const ativoPrepMatch = findKnownPrepostoInSlice(ativoCoreBlock, savedPrepostos);
    const passivoPrepMatch = findKnownPrepostoInSlice(passivoCoreBlock, savedPrepostos);

    const ativoNome = extractPartyNameFromBlock(ativoCoreBlock, ativoRoleRx, ativoPrepMatch && ativoPrepMatch.preposto);
    const passivoNome = extractPartyNameFromBlock(passivoCoreBlock, passivoRoleRx, passivoPrepMatch && passivoPrepMatch.preposto);

    const ativo = Object.assign(
      { nome: ativoNome, peticao: ativoPetInfo.peticao, novoEndereco: ativoPetInfo.novoEndereco },
      extractDetailsFromSlice(ativoCoreBlock, ativoNome, ativoPrepMatch && ativoPrepMatch.preposto, ativoPjeAdv)
    );
    const passivo = Object.assign(
      { nome: passivoNome, peticao: passivoPetInfo.peticao, novoEndereco: passivoPetInfo.novoEndereco },
      extractDetailsFromSlice(passivoCoreBlock, passivoNome, passivoPrepMatch && passivoPrepMatch.preposto, passivoPjeAdv)
    );

    const normAtivo = U.normalizeSearch(ativoBlock);
    const normPassivo = U.normalizeSearch(passivoBlock);

    // Regra (2): Se a parte autora tem petição nos autos ("pet em id...") e NÃO há indicação de "presente" ou preposto na sala -> AUSENTE!
    const ativoTemSinalPresenca = /\b(presente|compareceu|na\s+sala)\b/.test(normAtivo) || Boolean(ativo.prepostoNome);
    const ativoSoPeticionou = Boolean(ativo.peticao) && !ativoTemSinalPresenca;

    const passivoTemSinalPresenca = /\b(presente|compareceu|na\s+sala)\b/.test(normPassivo) || Boolean(passivo.prepostoNome);
    const passivoSoPeticionou = Boolean(passivo.peticao) && !passivoTemSinalPresenca;

    const isCartaPrecatoria = /\b(carta\s+precatoria|precatoria)\b/.test(norm);
    const semRetornoMandado = !isCartaPrecatoria && /\b(sem\s+retorno\s+do\s+mandado|mandado\s+pendente(?:\s+de\s+devolucao)?|pendente\s+de\s+devolucao|aguardando\s+retorno\s+do\s+mandado|nao\s+houve\s+retorno\s+do\s+mandado|consulta\s+a\s+secretaria)\b/.test(norm);

    // Regra (3): Reconhecimento estrito de "n cit", "nao citada", "não citado", "citação negativa"
    const citacaoNegativa = /\b(n\.?\s*\/?\s*cit|citacao\s+negativa|certidao\s+negativa|nao\s+(?:foi\s+)?citad[oa]|nao\s+ocorreu\s+no\s+prazo\s+legal|fora\s+do\s+prazo\s+legal|sem\s+citacao\s+valida|diligencia\s+negativa)\b/.test(normPassivo || norm) && !semRetornoMandado;

    const ambasAusentes = /\b(ambas\s+(?:as\s+partes\s+)?ausentes|nenhuma\s+(?:das\s+)?partes?\s+(?:compareceu|apareceu)|ningu[ée]m\s+(?:compareceu|apareceu)|ambas\s+n[ãa]o\s+(?:compareceram|apareceram))\b/.test(norm);

    const ativoAusente = ambasAusentes ||
      ativoSoPeticionou ||
      /\b(ausente|nao\s+compareceu|nao\s+apareceu|faltou|deixou\s+de\s+comparecer|sem\s+comparecer)\b/.test(normAtivo) ||
      /\b(ausencia\s+(?:injustificada\s+)?da\s+(?:parte\s+)?(?:autora|requerente|exequente))\b/.test(norm);

    const passivoAusente = ambasAusentes ||
      passivoSoPeticionou ||
      isCartaPrecatoria ||
      semRetornoMandado ||
      citacaoNegativa ||
      /\b(ausente|nao\s+compareceu|nao\s+apareceu|faltou|deixou\s+de\s+comparecer|sem\s+comparecer)\b/.test(normPassivo) ||
      /\b(ausencia\s+(?:injustificada\s+)?d[oa]\s+(?:parte\s+)?(?:requerid[oa]|executad[oa]|reu|re\b)|revelia)\b/.test(norm);

    // Extração do ID da certidão no polo passivo (suporta "n cit em id 32829942 - Certidão de Oficial de Justiça")
    const certSearchArea = passivoBlock || text;
    const certM = certSearchArea.match(/(?:n\.?\s*\/?\s*cit|n[ãa]o\s+citad[oa]|certid[ãa]o|citad[oa]|intimad[oa]|oficial\s+de\s+justi[çc]a)[^\n;]{0,70}?\bID\s*[:#nº°.]*\s*(\d{3,15})\b/i)
      || text.match(/(?:n\.?\s*\/?\s*cit|certid[ãa]o|citad[oa]|intimad[oa]|oficial\s+de\s+justi[çc]a)[^\n;]{0,70}?\bID\s*[:#nº°.]*\s*(\d{3,15})\b/i)
      || text.match(/\bID\s*[:#nº°.]*\s*(\d{3,15})\b(?=[^\n;]{0,40}(?:certid[ãa]o|citad[oa]|cita[çc][ãa]o|revelia))/i);

    const citacaoPositiva = !semRetornoMandado && !citacaoNegativa && !isCartaPrecatoria && (
      /\b(citacao\s+(?:positiva|valida)|devidamente\s+citad|citad[oa]\s+e\s+intimad|citad[oa]\s+(?:no|na|conforme|pelo|em)?\s*id|intimad[oa]\s+validamente|certidao\s+(?:positiva|do\s+oficial|id)|revelia)\b/.test(norm)
    );

    const ativoCertM = ativoBlock.match(/(?:certid[ãa]o|intimad[oa])[^\n;]{0,60}?\bID\s*[:#nº°.]*\s*(\d{3,15})\b/i);

    if (!ativoAusente) {
      ativo.status = 'presente';
    } else if (ativoSoPeticionou) {
      ativo.status = 'ausente_peticionou';
    } else {
      ativo.status = (ativoCertM || /\bdevidamente\s+intimad/i.test(normAtivo)) ? 'ausente_valida' : 'ausente_invalida';
    }
    ativo.idCertidao = ativoCertM ? ativoCertM[1] : '';
    ativo.soPeticionou = ativoSoPeticionou;

    if (!passivoAusente) {
      passivo.status = 'presente';
    } else if (isCartaPrecatoria) {
      passivo.status = 'ausente_precatoria';
    } else if (semRetornoMandado) {
      passivo.status = 'ausente_sem_retorno';
    } else if (citacaoNegativa) {
      passivo.status = 'ausente_citacao_negativa';
    } else if (passivoSoPeticionou) {
      passivo.status = 'ausente_peticionou';
    } else if (citacaoPositiva || Boolean(certM)) {
      passivo.status = 'ausente_valida';
    } else {
      passivo.status = 'ausente_invalida';
    }
    passivo.idCertidao = certM ? certM[1] : '';
    passivo.soPeticionou = passivoSoPeticionou;

    // Se a parte passiva está ausente e não teve advogado próprio listado no PJe, não atribui advogado
    if (passivo.status !== 'presente' && !passivoPjeAdv && !/\badvogad[oa]\s+d[oa]\s+(?:requerid|executad|r[ée]u|reclamad)/i.test(passivoBlock)) {
      passivo.advNome = '';
      passivo.advOab = '';
    }

    return { ativo, passivo, terms };
  }

  /* ---------- Classificador dos Modelos Oficiais ---------- */
  function hasNoMoreProofs(norm) {
    return /\b(sem\s+(?:mais\s+|outras\s+)?provas|nao\s+(?:tem|ter|possui|possuir|ha|haver|existem|pretende|deseja|quer|vai)\s+(?:mais\s+|outras\s+)?provas|inexistencia\s+de\s+(?:mais\s+|outras\s+)?provas|dispens[ao]\w*\s+(?:a\s+)?producao\s+de\s+provas|julg(?:amento)?\s+antecipado)\b/.test(norm);
  }

  function hasAffirmativeProofRequest(norm) {
    if (hasNoMoreProofs(norm)) return false;
    return /\b(com\s+provas\s+a\s+produzir|quer\s+produzir\s+provas|deseja\s+produzir\s+provas|pretende\s+produzir\s+provas|possui\s+(?:mais\s+|outras\s+)?provas\s+a\s+produzir|tem\s+(?:mais\s+|outras\s+)?provas\s+a\s+produzir|requer(?:eu)?\s+(?:a\s+)?producao\s+de\s+provas|pediu\s+(?:a\s+)?producao\s+de\s+provas|prova\s+testemunhal|prova\s+oral|oitiva\s+de\s+testemunha|audiencia\s+de\s+instrucao)\b/.test(norm);
  }

  function detectScenario(text, phase, ativo, passivo) {
    const norm = U.normalizeSearch(text);

    // 1. Acordo
    if (/\b(acordo|compuseram|firmaram.*acordo|transacao|composicao)\b/.test(norm) && !/\bsem\s+acordo\b/.test(norm) && !/\bnao\s+houve\s+acordo\b/.test(norm)) {
      return 'acordo';
    }

    // 2. Consulta à Secretaria — Carta Precatória
    if (passivo.status === 'ausente_precatoria' || /\b(carta\s+precatoria|precatoria)\b/.test(norm)) {
      return 'consulta_precatoria';
    }

    // 3. Sem Retorno do Mandado (Consulta à Secretaria de Mandado)
    if (passivo.status === 'ausente_sem_retorno' || /\b(sem\s+retorno\s+do\s+mandado|mandado\s+pendente|consulta\s+a\s+secretaria)\b/.test(norm)) {
      return 'sem_retorno_mandado';
    }

    // 4. Pesquisa de Endereço (Diretriz Dra. Eleuza)
    if (/\b(pesquisa\s+de\s+endereco|busca\s+de\s+endereco|sisbajud|infojud|localizar\s+endereco|pesquisar\s+endereco)\b/.test(norm)) {
      return 'pesquisa_endereco_eleuza';
    }

    // 5. Novo Endereço / Redesignação (inclusive quando peticionou informando novo endereço!)
    if (/\b(novo\s+endereco|informar\s+novo\s+endereco|redesigna|nova\s+data|nova\s+audiencia)\b/.test(norm) || Boolean(ativo.novoEndereco)) {
      return 'novo_endereco_redesignacao';
    }

    // 6. Citação Negativa (sem novo endereço informado ainda)
    if (passivo.status === 'ausente_citacao_negativa') {
      return 'citacao_negativa';
    }

    // 7. Ausência Injustificada da Parte Autora
    if (ativo.status !== 'presente' && !ativo.soPeticionou && (passivo.status === 'presente' || /\b(ausencia\s+(?:injustificada\s+)?da\s+(?:parte\s+)?(?:autora|requerente)|art\.?\s*51|extincao)\b/.test(norm))) {
      return 'ausencia_autora';
    }

    // 8. Revelia (sem provas vs com provas)
    if (/\brevelia\b/.test(norm) || passivo.status === 'ausente_valida') {
      return hasAffirmativeProofRequest(norm) ? 'revelia_com_provas' : 'revelia_sem_provas';
    }

    // 9. Audiência Infrutífera (ambas presentes, sem acordo)
    if (/\b(infrutifera|sem\s+acordo|nao\s+houve\s+acordo|nao\s+chegaram\s+a\s+(?:uma\s+)?(?:composicao|acordo))\b/.test(norm) || (ativo.status === 'presente' && passivo.status === 'presente')) {
      return 'infrutifera';
    }

    return 'novo_endereco_redesignacao';
  }

  /* ---------- Pedidos no Mesmo Parágrafo ---------- */
  function buildAtivoInlineRequest(text, norm, scenario, ativo, terms) {
    if (ativo.status !== 'presente') return '';

    const clauses = [];
    if (ativo.peticao) {
      const ped = ativo.peticao.pedido === 'informar novo endereço'
        ? `a redesignação da audiência de conciliação e expedição de mandado de citação/intimação para a ${terms.passivo} no novo endereço indicado`
        : ativo.peticao.pedido;
      clauses.push(`que peticionou no ID ${ativo.peticao.id}, requerendo ${ped}`);
    }
    if (ativo.advSemHab) clauses.push('requerendo prazo para habilitação nos autos');

    if (scenario === 'consulta_precatoria') {
      clauses.push('requerendo consulta à Secretaria acerca do cumprimento da Carta Precatória junto ao Juízo deprecado');
    } else if (scenario === 'sem_retorno_mandado') {
      clauses.push(`requerendo consulta à Secretaria acerca do cumprimento do mandado de citação/intimação, com decretação da revelia da ${terms.passivo} caso positiva a diligência ou concessão de prazo para indicação de novo endereço caso negativa`);
    } else if (scenario === 'pesquisa_endereco_eleuza') {
      clauses.push(`requerendo pesquisa de endereço da ${terms.passivo} nos sistemas conveniados`);
    } else if (scenario === 'novo_endereco_redesignacao' && !ativo.peticao) {
      clauses.push(`requerendo a redesignação da audiência de conciliação e expedição de mandado de citação/intimação para a ${terms.passivo} no novo endereço indicado`);
    } else if (scenario === 'revelia_sem_provas') {
      clauses.push(`solicitando a decretação da revelia da ${terms.passivo}, visto o seu não comparecimento injustificado à sessão, bem como o julgamento antecipado da lide, por não possuir mais provas a produzir`);
    } else if (scenario === 'revelia_com_provas') {
      clauses.push(`solicitando a decretação da revelia da ${terms.passivo}, visto o seu não comparecimento injustificado à sessão, manifestando interesse na produção de provas`);
    } else if (scenario === 'citacao_negativa') {
      clauses.push(`requerendo prazo de 05 (cinco) dias para indicação de novo endereço da ${terms.passivo}`);
    }

    return clauses.join(', ');
  }

  /* ---------- Formatação Cirúrgica das Partes ---------- */
  function formatPartyParagraph(p, roleLower, isPassivo, inlineRequest, terms) {
    const cleanedNome = stripRolePrefix(p.nome || '');
    const nomeUpper = cleanedNome ? cleanedNome.toUpperCase() : `[NOME_${roleLower.toUpperCase()}]`;
    const docStr = p.doc ? (p.isPJ ? `, CNPJ ${p.doc}` : `, CPF ${p.doc}`) : '';
    let line = '';

    // PARTE AUSENTE (NUNCA escreve "Presente" nem "desacompanhada de advogado"!)
    if (p.status !== 'presente') {
      line = `**Ausente a ${roleLower}** ${nomeUpper}${docStr}`;

      if (p.status === 'ausente_peticionou' && p.peticao) {
        if (p.advNome) {
          const repAdv = p.advGenero === 'M' ? 'por seu advogado' : 'por sua advogada';
          line += `, representada ${repAdv} ${formatLawyerUpper(p.advNome, p.advGenero)}`;
          if (p.advOab) line += ` - ${p.advOab}`;
        }
        const ped = (!p.peticao.pedido || p.peticao.pedido === 'informar novo endereço')
          ? `a redesignação da audiência de conciliação e expedição de mandado de citação/intimação para a ${terms.passivo} no novo endereço indicado`
          : p.peticao.pedido;
        line += `, que peticionou no ID ${p.peticao.id}, requerendo ${ped}.`;
        return line;
      }

      if (p.status === 'ausente_precatoria') {
        line += ', constando nos autos Carta Precatória pendente de cumprimento';
      } else if (p.status === 'ausente_sem_retorno') {
        line += ', constando nos autos mandado de citação/intimação pendente de devolução';
      } else if (p.status === 'ausente_citacao_negativa') {
        line += p.idCertidao
          ? `, não tendo sido citada/intimada conforme certidão do Oficial de Justiça disposta no ID ${p.idCertidao}`
          : ', não tendo sido citada/intimada conforme certidão nos autos';
      } else if (p.status === 'ausente_valida') {
        const ato = isPassivo ? 'citada/intimada' : 'intimada';
        line += p.idCertidao
          ? `, tendo sido devidamente ${ato} conforme certidão do Oficial de Justiça disposta no ID ${p.idCertidao}`
          : `, devidamente ${ato}`;
      }
      line += '.';

      if (p.peticao) {
        line += ` A parte peticionou no ID ${p.peticao.id}, requerendo ${p.peticao.pedido || 'o prosseguimento do feito'}.`;
      }
      return line;
    }

    // PARTE PRESENTE
    line = `**Presente a ${roleLower}** ${nomeUpper}${docStr}`;

    if (p.isPJ) {
      if (p.prepostoNome) {
        const titulo = p.prepostoGenero === 'M' ? 'seu preposto' : 'sua preposta';
        line += `, representada por ${titulo} ${p.prepostoNome}`;
        if (p.prepostoCpf) line += `, CPF ${p.prepostoCpf}`;
        if (p.semCarta) line += ', sem apresentação de carta de preposição';
        else if (p.cartaId) line += `, conforme carta de preposição no ID ${p.cartaId}`;
      } else if (p.semCarta) {
        line += ', sem apresentação de carta de preposição';
      }

      if (p.advNome) {
        const advExpr = p.advGenero === 'M' ? 'de seu advogado' : 'de sua advogada';
        line += `, acompanhada ${advExpr}, ${formatLawyerUpper(p.advNome, p.advGenero)}`;
        if (p.advOab) line += ` - ${p.advOab}`;
        if (p.advIdProc) line += `, procuração ID ${p.advIdProc}`;
        if (p.advIdSubst) line += `, substabelecimento ID ${p.advIdSubst}`;
      } else if (p.desacompanhada) {
        line += ', desacompanhada de advogado';
      }
    } else {
      if (p.advNome) {
        const advExpr = p.advGenero === 'M' ? 'de seu advogado' : 'de sua advogada';
        line += `, acompanhada ${advExpr}, ${formatLawyerUpper(p.advNome, p.advGenero)}`;
        if (p.advOab) line += ` - ${p.advOab}`;
        if (p.advIdProc) line += `, procuração ID ${p.advIdProc}`;
        if (p.advIdSubst) line += `, substabelecimento ID ${p.advIdSubst}`;
      } else {
        line += ', desacompanhada de advogado';
      }
    }

    if (inlineRequest) line += `, ${inlineRequest}`;
    return line + '.';
  }

  function countPartiesPresent(ativo, passivo) {
    let total = 0;
    if (ativo.status === 'presente') total += 1;
    if (passivo.status === 'presente') total += 1;
    return total;
  }

  /* ---------- Extração Financeira do Acordo ---------- */
  function extractAcordoDetails(text) {
    const norm = U.normalizeSearch(text);

    const totalRx = /(?:valor\s+total(?:\s+do\s+d[ée]bito|\s+do\s+acordo)?|acordo\s+(?:no\s+valor\s+)?de|total\s+de|fixado\s+em|pagar[aá]?\s+(?:o\s+valor\s+de\s+)?)\s*R?\$?\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/i;
    const parcelaValRx = /(?:parcelas?\s+(?:mensais\s+)?(?:e\s+sucessivas\s+)?(?:no\s+valor\s+)?de|valor\s+da\s+parcela\s*(?:de|:)?|cada\s+(?:uma\s+)?(?:no\s+valor\s+)?de|\d+\s*x\s*(?:de)?)\s*R?\$?\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/i;
    const anyMoneyMatches = text.match(/R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/gi) || [];

    let valorTotal = null;
    const tm = text.match(totalRx);
    if (tm) valorTotal = U.parseBRL(tm[1]);
    else if (anyMoneyMatches.length >= 1) valorTotal = U.parseBRL(anyMoneyMatches[0]);

    let valorParcela = null;
    const pm = text.match(parcelaValRx);
    if (pm) valorParcela = U.parseBRL(pm[1]);
    else if (anyMoneyMatches.length >= 2) valorParcela = U.parseBRL(anyMoneyMatches[1]);

    let qtdParcelas = null;
    const parcelaUnica = /\b(parcela\s+unica|a\s+vista|pagamento\s+unico)\b/.test(norm);
    if (parcelaUnica) {
      qtdParcelas = 1;
    } else {
      const qm = text.match(/\b(\d{1,3})\s*(?:\([^)]+\)\s*)?(?:parcelas?|vezes|x\b)/i);
      if (qm) qtdParcelas = parseInt(qm[1], 10);
    }

    // Data da 1ª parcela (suporta "vencendo em 10/12/2026", "vencerá em ...", "1ª parcela em ...", "em 10/12/2026", ou por extenso)
    let dataPrimeiraInfo = null;
    const dataPrimNumM = text.match(/(?:vencimento|vencendo|vencer[áa]|vence|1[ªa]?\s*(?:parcela)?|primeira(?:\s*parcela)?|in[íi]cio|a\s+partir|dia)\s*(?:para\s+o\s+dia|em|no\s+dia|de|:)?\s*(\d{1,2}\/\d{1,2}\/\d{2,4})/i)
      || text.match(/\b(\d{1,2}\/\d{1,2}\/\d{2,4})\b/);
    if (dataPrimNumM) {
      dataPrimeiraInfo = U.parseDateStringToInfo(dataPrimNumM[1]);
    } else {
      const dataPrimExtM = norm.match(/(?:vencimento|vencendo|vencera|vence|1[aª]?\s*(?:parcela)?|primeira(?:\s*parcela)?|inicio|a\s+partir)?\s*(?:para\s+o\s+dia|em|no\s+dia|:)?\s*(\d{1,2}\s+de\s+(?:janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\s+de\s+\d{4})/);
      if (dataPrimExtM) dataPrimeiraInfo = U.parseDateStringToInfo(dataPrimExtM[1]);
    }

    let formaPagamento = '';
    let pixChave = '';
    if (/\bpix\b/.test(norm)) {
      formaPagamento = 'pix';
      const chaveM = text.match(/chave(?:\s+pix)?\s*[:\-]?\s*([^\s,;)\n]+)/i)
        || text.match(/pix\s*[:\-]?\s*([a-zA-Z0-9@._+\-/]{5,})/);
      if (chaveM && !/^(chave|via|por|para|de)$/i.test(chaveM[1])) {
        pixChave = chaveM[1].replace(/[.,;]+$/, '');
      }
    } else if (/\bboleto\b/.test(norm)) {
      formaPagamento = 'boleto';
    } else if (/\btransferencia\s+bancaria|deposito|agencia\b/.test(norm)) {
      formaPagamento = 'transferencia';
    } else if (/\bpagamento\s+direto|diretamente\s+a\s+exequente|direto\s+a\s+exequente\b/.test(norm)) {
      formaPagamento = 'direto_exequente';
    }

    let multa = 10;
    if (/\bmulta\s*(?:de\s*)?5\s*%/.test(norm) || /\b5\s*%\s*de\s*multa/.test(norm)) multa = 5;
    else if (/\bmulta\s*(?:de\s*)?10\s*%/.test(norm) || /\b10\s*%\s*de\s*multa/.test(norm)) multa = 10;
    else {
      const anyMulta = norm.match(/\bmulta\s*(?:de\s*)?(\d{1,2})\s*%/);
      if (anyMulta) multa = parseInt(anyMulta[1], 10);
    }

    const atrasoM = norm.match(/atraso\s*(?:por\s+mais\s+de|superior\s+a|de)?\s*(\d{1,2})\s*dias?/);
    const prazoAtraso = atrasoM ? parseInt(atrasoM[1], 10) : 5;

    return {
      valorTotal,
      valorParcela,
      qtdParcelas,
      dataPrimeiraInfo,
      formaPagamento,
      pixChave,
      multa,
      prazoAtraso
    };
  }

  /* ---------- Montagem Final Definitiva ---------- */
  function generateLocalTerm(relato, sessionCtx) {
    const text = String(relato || '').trim();
    const norm = U.normalizeSearch(text);

    const phase = detectPhase(norm);
    const dateInfo = extractHearingDate();
    const timeInfo = resolveHearingTime(sessionCtx);
    const team = resolveTeam(sessionCtx);
    const prepostosList = (sessionCtx && sessionCtx.prepostos) || (global.CejuscData && global.CejuscData.PREPOSTOS) || [];
    const { ativo, passivo, terms } = extractParties(text, phase, prepostosList);
    const scenario = detectScenario(text, phase, ativo, passivo);
    const ouvintesPara = extractOuvintes(text);

    const blocks = [];

    // Cabeçalho em linha única com espaçamento amplo
    blocks.push(
      `Data inicial: ${dateInfo.extenso} às ${timeInfo.inicial}              Data final: ${dateInfo.extenso} às ${timeInfo.final}`
    );

    // Abertura I - AUDIÊNCIA
    let condExpr = '';
    if (team.conciliadorTitular) {
      condExpr = team.conciliadorGenero === 'F'
        ? `pela Conciliadora Judicial ${team.conciliador}`
        : `pelo Conciliador Judicial ${team.conciliador}`;
    } else {
      condExpr = team.conciliadorGenero === 'F'
        ? `pela Conciliadora Judicial em Formação ${team.conciliador}, supervisionada pelo Conciliador Judicial ${team.supervisor}`
        : `pelo Conciliador Judicial em Formação ${team.conciliador}, supervisionado pelo Conciliador Judicial ${team.supervisor}`;
    }

    blocks.push(
      `**I - AUDIÊNCIA:** Sessão de conciliação realizada em ${dateInfo.extenso} às ${timeInfo.inicial}, no CEJUSC Empresarial, localizado na Sede do SEBRAE-AP, pelo aplicativo ZOOM, conforme Ato Conjunto 614/2021. A sessão foi conduzida ${condExpr}.`
    );

    // Qualificação + Manifestação das partes
    const ativoInline = scenario === 'acordo' ? '' : buildAtivoInlineRequest(text, norm, scenario, ativo, terms);
    const passivoInline = passivo.advSemHab
      ? 'requerendo prazo para habilitação nos autos e informando que apresentará contestação'
      : '';

    blocks.push(formatPartyParagraph(ativo, terms.ativoLower, false, ativoInline, terms));
    blocks.push(formatPartyParagraph(passivo, terms.passivoLower, true, passivoInline, terms));

    if (ouvintesPara) {
      blocks.push(ouvintesPara);
    }

    // Decisão Judicial (SEM prefixo "II - DESPACHO:" ou "II - SENTENÇA:")
    const juizTrans = team.genero === 'M' ? 'o MM. Juiz' : 'a MMª Juíza';
    const advRefAtivo = ativo.advNome && ativo.advGenero === 'F' ? 'de sua advogada' : 'de seu advogado';

    if (scenario === 'consulta_precatoria') {
      const precIdM = text.match(/precat[óo]ria[^\n;]{0,35}?\bID\s*[:#nº°.]*\s*(\d{3,15})/i) || text.match(/\bID\s*[:#nº°.]*\s*(\d{3,15})/i);
      const idRef = precIdM ? ` (ID ${precIdM[1]})` : '';
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        `Consulte a Secretaria acerca do cumprimento da Carta Precatória${idRef} junto ao Juízo deprecado. Após, venham-me os autos conclusos.`
      );
    } else if (scenario === 'sem_retorno_mandado') {
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        `Certifique a Secretaria acerca do cumprimento do mandado de citação/intimação expedido em desfavor da ${terms.passivo}. Restando positiva a diligência, conclusos para sentença com apreciação do pedido de revelia. Caso negativa a diligência, intime-se a parte ${terms.ativo} para que, no prazo de 05 (cinco) dias, indique novo endereço para citação, sob pena de extinção do feito sem resolução do mérito.`
      );
    } else if (scenario === 'pesquisa_endereco_eleuza') {
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        `Indefiro o pedido de pesquisa de endereço, por ora, considerando que a parte ${terms.ativo} não comprovou nos autos o esgotamento dos meios próprios de busca. Intime-se a parte ${terms.ativo}, por meio ${advRefAtivo}, para fornecer o endereço atualizado da ${terms.passivo} no prazo de 15 (quinze) dias, sob pena de extinção do feito sem resolução do mérito, nos termos do art. 20, § 4º, da Resolução nº 001/96 do Conselho Superior dos Juizados Especiais do TJAP.`
      );
    } else if (scenario === 'novo_endereco_redesignacao') {
      const endInfo = ativo.novoEndereco ? ` (${ativo.novoEndereco})` : '';
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        `Defiro o pedido. Redesigno a sessão de conciliação para nova data a ser designada pela Secretaria, expedindo-se mandado de citação/intimação para a parte ${terms.passivo} no endereço indicado nos autos${endInfo}, intimando-se a parte ${terms.ativo} por meio ${advRefAtivo}.`
      );
    } else if (scenario === 'revelia_sem_provas') {
      const idRef = passivo.idCertidao ? ` (ID ${passivo.idCertidao})` : '';
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        `Decreto a revelia da ${terms.passivo}, tendo em vista que, devidamente citada/intimada${idRef}, deixou de comparecer injustificadamente à presente audiência, expondo-se aos efeitos da revelia, nos termos do art. 20 da Lei nº 9.099/95. Tendo em vista que a parte ${terms.ativo} não possui mais provas a produzir e requereu o julgamento antecipado da lide, venham-me os autos conclusos para sentença, da qual as partes serão oportunamente intimadas.`
      );
    } else if (scenario === 'revelia_com_provas') {
      const idRef = passivo.idCertidao ? ` (ID ${passivo.idCertidao})` : '';
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        `Decreto a revelia da ${terms.passivo}, tendo em vista que, devidamente citada/intimada${idRef}, deixou de comparecer injustificadamente à presente audiência, expondo-se aos efeitos da revelia, nos termos do art. 20 da Lei nº 9.099/95. Considerando o interesse na produção de provas, devolvam-se os autos à Vara de origem para designação de audiência de instrução e julgamento, oportunidade em que as partes serão intimadas.`
      );
    } else if (scenario === 'citacao_negativa') {
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        `Considerando a certidão negativa de citação/intimação, intime-se a parte ${terms.ativo} para que, no prazo de 05 (cinco) dias, indique novo endereço para citação da ${terms.passivo}, sob pena de extinção do feito sem resolução do mérito.`
      );
    } else if (scenario === 'ausencia_autora') {
      blocks.push(`**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`);
      blocks.push(
        `Em face da ausência injustificada da parte ${terms.ativo}, devidamente intimada, julgo extinto o processo sem resolução do mérito, com fulcro no art. 51, inciso I, da Lei nº 9.099/95, condenando-a nas custas processuais, se aplicável. Publique-se. Após o trânsito em julgado, arquive-se.`
      );
    } else if (scenario === 'acordo') {
      const ac = extractAcordoDetails(text);
      const valTotalStr = ac.valorTotal !== null ? U.formatValorCompleto(ac.valorTotal) : '[VALOR_TOTAL] ([EXTENSO])';
      const valParcStr = ac.valorParcela !== null ? U.formatValorCompleto(ac.valorParcela) : '[VALOR_PARCELA] ([EXTENSO])';
      const dataPrimExt = ac.dataPrimeiraInfo ? ac.dataPrimeiraInfo.extenso : '[DATA_1_EXTENSO]';
      const diaVenc = ac.dataPrimeiraInfo ? String(ac.dataPrimeiraInfo.dia).padStart(2, '0') : '[DIA]';
      const diasAtrasoStr = U.formatQuantidadeExtenso(ac.prazoAtraso, 'dia', 'dias', false);
      const multaStr = U.formatPercentualExtenso(ac.multa);

      let trechoParcelas = '';
      if (ac.qtdParcelas === 1) {
        const valUnic = ac.valorParcela !== null ? valParcStr : valTotalStr;
        trechoParcelas = `em parcela única no valor de ${valUnic}. A parcela vencerá em ${dataPrimExt}.`;
      } else {
        const qtdStr = ac.qtdParcelas ? U.formatNumeroComExtenso(ac.qtdParcelas, true) : '[PARCELAS] ([EXTENSO])';
        trechoParcelas = `em ${qtdStr} parcelas mensais e sucessivas no valor de ${valParcStr} cada. A primeira parcela vencerá em ${dataPrimExt} e as demais no dia ${diaVenc} dos meses subsequentes.`;
      }

      let trechoPagamento = '';
      if (ac.formaPagamento === 'boleto') {
        trechoPagamento = `O pagamento será realizado diretamente à ${terms.ativo} por meio de boleto bancário.`;
      } else if (ac.formaPagamento === 'transferencia') {
        trechoPagamento = `O pagamento será realizado diretamente à ${terms.ativo} por meio de transferência bancária [DADOS_BANCARIOS].`;
      } else {
        const chavePix = ac.pixChave || '[CHAVE_PIX]';
        trechoPagamento = `O pagamento será realizado diretamente à ${terms.ativo} por meio de transferência bancária via chave PIX: ${chavePix}.`;
      }

      blocks.push(
        `As partes firmaram o seguinte acordo: A ${terms.passivo} pagará à ${terms.ativo} o valor total de ${valTotalStr}, ${trechoParcelas} ${trechoPagamento} Com a quitação do acordo, haverá quitação restrita ao objeto da presente ${terms.tipoAcao}, nada mais sendo devido pela ${terms.passivo} em relação à dívida cobrada. Havendo descumprimento do acordo ou atraso superior a ${diasAtrasoStr} no pagamento de qualquer parcela, incidirá multa de ${multaStr} sobre o saldo devedor, ocorrendo o vencimento antecipado das demais parcelas e o prosseguimento da ${terms.tipoAcao}.`
      );

      blocks.push(`**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`);
      if (phase === 'execucao') {
        blocks.push(
          'Homologo, para que surta seus jurídicos e legais efeitos, o Acordo celebrado entre as partes. Considerando que o cumprimento do acordo ocorrerá por pagamento diretamente à Exequente, arquivem-se os autos, independente de intimação.'
        );
      } else {
        blocks.push(
          "Homologo, para que surta seus jurídicos e legais efeitos, o Acordo celebrado entre as partes, extinguindo o feito com resolução do mérito, nos termos do art. 487, inciso III, alínea 'b', do CPC c/c o art. 22 da Lei nº 9.099/1995. Dou esta por publicada em audiência e as presentes intimadas. Arquive-se."
        );
      }
    } else {
      blocks.push('As partes não chegaram a uma composição amigável, requerendo o regular prosseguimento do feito.');
      blocks.push(`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`);
      blocks.push(
        'Tendo em vista que não houve acordo entre as partes, devolvam-se os autos à Vara de origem para regular prosseguimento do feito, oportunidade em que as partes serão devidamente intimadas.'
      );
    }

    // Regra (4): Art. 24 da Resolução 1074/2016 SOMENTE quando pelo menos 1 parte estiver presente!
    // Ambas ausentes -> OMITIR COMPLETAMENTE!
    const partesPresentes = countPartiesPresent(ativo, passivo);
    if (partesPresentes > 0) {
      const ordem = team.genero === 'M' ? 'De ordem do MM. Juiz' : 'De ordem da MMª Juíza';
      if (partesPresentes === 1) {
        blocks.push(`**${ordem}, registro que a pessoa acima consignada foi dispensada da assinatura do termo, em observância ao disposto no art. 24 da Resolução 1074/2016-TJAP, após ter lido e concordado com todos os termos.**`);
      } else {
        blocks.push(`**${ordem}, registro que as pessoas acima consignadas foram dispensadas da assinatura do termo, em observância ao disposto no art. 24 da Resolução 1074/2016-TJAP, após terem lido e concordado com todos os termos.**`);
      }
    }

    const finalMarkdown = U.stripCitationsAndArtifacts(blocks.join('\n\n'));
    const audit = global.CejuscGemini.auditGeneratedTerm(finalMarkdown);
    return {
      text: finalMarkdown,
      audit,
      engine: 'local'
    };
  }

  global.CejuscLocalEngine = {
    generateLocalTerm
  };
})(window);
