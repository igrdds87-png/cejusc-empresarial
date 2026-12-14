/* ==========================================================================
   js/manual_prompt.js — Motor Jurídico Oficial e Prompt CEJUSC Empresarial
   Tribunal de Justiça do Estado do Amapá (TJAP) • SEBRAE/AP
   Regras Estritas:
   - Data atual do sistema com espaço inquebrável (às\u00A008h45min)
   - Horários sem ponto após min e sem 00min em horas cheias
   - Omissão de supervisão quando ODJAN conduzir a sessão
   - Advogado SEMPRE após representante (preposto/proprietário) na qualificação
   - Proibição absoluta: "ocorrências", tempo de espera, "II - DESPACHO", [PLACEHOLDERS]
   - Texto 100% limpo sem negritos
   - Art. 24 Res. 1074/2016-TJAP SOMENTE quando houver parte presente
   ========================================================================== */

(function (global) {
  'use strict';

  const NBSP = '\u00A0';

  function getUtils() {
    return global.CejuscUtils;
  }

  function getData() {
    return global.CejuscData;
  }

  /* ---------- Resolução da Equipe (Conciliador / Magistrado) ---------- */
  function resolveTeam(sessionCtx) {
    const D = getData();
    const U = getUtils();
    const ctx = sessionCtx || {};

    const juiz = D.JUIZES.find(j => j.id === ctx.juizId)
      || (ctx.juiz && ctx.juiz.nome ? ctx.juiz : D.JUIZES[0]);

    const conc = D.CONCILIADORES.find(c => c.id === ctx.conciliadorId)
      || (ctx.conciliador && ctx.conciliador.nome ? ctx.conciliador : D.CONCILIADORES[0]);

    const supervisor = String(ctx.supervisor || D.SUPERVISOR || 'ODJAN CRÍSTIAN GUIMARÃES PAES LIMA').toUpperCase();
    const concNomeUp = String(conc.nome || 'IGOR DIAS DA SILVA').trim().toUpperCase();
    const normConc = U.normalizeSearch(concNomeUp);

    // Omissão obrigatória da supervisão para ODJAN CRÍSTIAN GUIMARÃES PAES LIMA
    const omitSupervisao = Boolean(conc.titular)
      || normConc.includes('odjan');

    return {
      conciliadorNome: concNomeUp,
      conciliadorGenero: conc.genero === 'F' ? 'F' : 'M',
      omitSupervisao,
      supervisor,
      juizNome: juiz.nome,
      juizGenero: juiz.genero === 'M' ? 'M' : 'F'
    };
  }

  function buildConducaoClause(team) {
    if (team.omitSupervisao) {
      return team.conciliadorGenero === 'F'
        ? `pela Conciliadora Judicial ${team.conciliadorNome}`
        : `pelo Conciliador Judicial ${team.conciliadorNome}`;
    }
    return team.conciliadorGenero === 'F'
      ? `pela Conciliadora Judicial em Formação ${team.conciliadorNome}, supervisionada pelo Conciliador Judicial ${team.supervisor}`
      : `pelo Conciliador Judicial em Formação ${team.conciliadorNome}, supervisionado pelo Conciliador Judicial ${team.supervisor}`;
  }

  /* ---------- Vocabulário Processual por Fase, Gênero e Pluralidade ---------- */
  function getSinglePartyRole(fase, isPassivo, genero) {
    const isExec = fase === 'execucao';
    const g = genero === 'o' ? 'o' : 'a';
    let subst = '';
    if (!isPassivo) {
      subst = isExec ? 'exequente' : 'requerente';
    } else {
      subst = isExec
        ? (g === 'o' ? 'executado' : 'executada')
        : (g === 'o' ? 'requerido' : 'requerida');
    }
    return {
      g,
      subst,
      artigo: `${g} ${subst}`
    };
  }

  function getGroupRoleTerms(fase, ativos, passivos) {
    const isExec = fase === 'execucao';
    const aList = ativos && ativos.length ? ativos : [{ genero: 'a' }];
    const pList = passivos && passivos.length ? passivos : [{ genero: 'a' }];

    const pluralAtivo = aList.length > 1;
    const pluralPassivo = pList.length > 1;

    const allAtivoFem = aList.every(p => p.genero !== 'o');
    const allPassivoFem = pList.every(p => p.genero !== 'o');

    const gA = allAtivoFem ? 'a' : 'o';
    const gP = allPassivoFem ? 'a' : 'o';

    const ativoSubst = isExec
      ? (pluralAtivo ? 'exequentes' : 'exequente')
      : (pluralAtivo ? 'requerentes' : 'requerente');

    const passivoSubst = isExec
      ? (pluralPassivo ? (allPassivoFem ? 'executadas' : 'executados') : (gP === 'o' ? 'executado' : 'executada'))
      : (pluralPassivo ? (allPassivoFem ? 'requeridas' : 'requeridos') : (gP === 'o' ? 'requerido' : 'requerida'));

    const ativoArtigo = pluralAtivo ? `${allAtivoFem ? 'as' : 'os'} ${ativoSubst}` : `${gA} ${ativoSubst}`;
    const passivoArtigo = pluralPassivo ? `${allPassivoFem ? 'as' : 'os'} ${passivoSubst}` : `${gP} ${passivoSubst}`;

    const doAtivo = pluralAtivo ? `${allAtivoFem ? 'das' : 'dos'} ${ativoSubst}` : `${gA === 'o' ? 'do' : 'da'} ${ativoSubst}`;
    const doPassivo = pluralPassivo ? `${allPassivoFem ? 'das' : 'dos'} ${passivoSubst}` : `${gP === 'o' ? 'do' : 'da'} ${passivoSubst}`;

    const aoAtivo = pluralAtivo ? `${allAtivoFem ? 'às' : 'aos'} ${ativoSubst}` : `${gA === 'o' ? 'ao' : 'à'} ${ativoSubst}`;
    const aoPassivo = pluralPassivo ? `${allPassivoFem ? 'às' : 'aos'} ${passivoSubst}` : `${gP === 'o' ? 'ao' : 'à'} ${passivoSubst}`;

    const peloPassivo = pluralPassivo
      ? `${allPassivoFem ? 'pelas' : 'pelos'} ${passivoSubst}`
      : `${gP === 'o' ? 'pelo' : 'pela'} ${passivoSubst}`;

    return {
      isExec,
      tipoAcao: isExec ? 'execução' : 'ação',
      pluralAtivo,
      pluralPassivo,
      gA,
      gP,
      ativoSubst,
      passivoSubst,
      ativoArtigo,
      passivoArtigo,
      doAtivo,
      doPassivo,
      aoAtivo,
      aoPassivo,
      peloPassivo
    };
  }

  /* ---------- Qualificação das Partes (Representante ANTES de Advogado) ---------- */
  function buildPrepostoSegment(party, generoParte) {
    const D = getData();
    const U = getUtils();
    const rep = generoParte === 'o' ? 'representado' : 'representada';
    const qualidade = party.prepostoQualidade === 'proprietario' ? 'proprietario' : 'preposto';

    let prepNome = '';
    let prepCpf = '';
    let prepGenero = 'F';

    if (party.prepostoTipo === 'oficial') {
      const found = D.PREPOSTOS_OFICIAIS.find(p => p.id === party.prepostoOficialId);
      if (found) {
        prepNome = found.nome;
        prepCpf = found.cpf;
        prepGenero = found.genero;
      }
    } else if (party.prepostoTipo === 'avulso') {
      prepNome = String(party.prepostoNome || '').trim();
      prepCpf = party.prepostoCpf ? U.maskCPF(party.prepostoCpf) : '';
      prepGenero = party.prepostoGenero === 'M' ? 'M' : (prepNome ? U.inferGenderFromFirstName(prepNome) : 'F');
    }

    if (!prepNome) return '';

    let titulo = '';
    if (qualidade === 'proprietario') {
      titulo = prepGenero === 'M'
        ? 'seu proprietário/sócio-administrador'
        : 'sua proprietária/sócia-administradora';
    } else {
      titulo = prepGenero === 'M' ? 'seu preposto' : 'sua preposta';
    }

    let seg = `, ${rep} por ${titulo} ${prepNome}`;
    if (prepCpf) seg += `, CPF nº ${prepCpf}`;

    if (qualidade === 'preposto') {
      if (party.cartaTipo === 'juntada' && String(party.cartaId || '').trim()) {
        seg += `, conforme carta de preposição no ID ${String(party.cartaId).trim()}`;
      } else if (party.cartaTipo === 'prazo') {
        const dias = parseInt(party.cartaPrazoDias, 10) || 5;
        seg += `, requerendo o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para juntada da respectiva carta de preposição aos autos`;
      }
    } else if (qualidade === 'proprietario') {
      if (party.atoTipo === 'id' && String(party.atoId || '').trim()) {
        seg += `, conforme contrato social/atos constitutivos no ID ${String(party.atoId).trim()}`;
      }
    }

    return seg;
  }

  function buildAdvogadoSegment(party, generoParte) {
    const U = getUtils();
    const acomp = generoParte === 'o' ? 'acompanhado' : 'acompanhada';
    const desacomp = generoParte === 'o' ? 'desacompanhado' : 'desacompanhada';

    if (!party.temAdv) {
      return `, ${desacomp} de advogado`;
    }

    const advNomeClean = String(party.advNome || '').trim();
    if (!advNomeClean) {
      return '';
    }

    const advGen = party.advGenero === 'M' ? 'M' : 'F';
    const advExpr = advGen === 'M' ? 'de seu advogado' : 'de sua advogada';
    let seg = `, ${acomp} ${advExpr}, ${U.formatLawyerName(advNomeClean, advGen)}`;

    const oab = U.formatOab(party.advOab);
    if (oab) seg += `, ${oab}`;

    const sit = party.advSituacao || 'procuracao';
    const procId = String(party.advProcId || '').trim();
    if (sit === 'substabelecimento') {
      seg += procId ? `, conforme substabelecimento no ID ${procId}` : ', conforme substabelecimento nos autos';
    } else if (sit === 'prazo') {
      const dias = parseInt(party.advPrazoDias, 10) || 5;
      seg += `, que requer o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para juntada de procuração/substabelecimento aos autos`;
    } else if (procId) {
      seg += `, conforme procuração no ID ${procId}`;
    }

    return seg;
  }

  function formatDocClause(rawDoc) {
    const U = getUtils();
    const digits = U.onlyDigits(rawDoc);
    if (digits.length === 14) return `, CNPJ ${U.maskCNPJ(digits)}`;
    if (digits.length === 11) return `, CPF ${U.maskCPF(digits)}`;
    return '';
  }

  function buildPedidoAutoraParagraph(state, roles, ativos, passivos) {
    const U = getUtils();
    const ativoPresente = ativos.find(a => a.presente || (!a.presente && a.ausenciaMotivo === 'so_advogado'));
    const modeloObj = global.CejuscModelos && global.CejuscModelos.getById(state.modelo, state.fase);
    if (!modeloObj || typeof modeloObj.manifestacaoAtivo !== 'function') return '';

    // Para redesignação com novo endereço informado, permite gerar mesmo se autora ausente/peticionou
    if (!ativoPresente && state.modelo !== 'redesignacao_novo_endereco' && state.modelo !== 'execucao_redesignacao') {
      return '';
    }

    const firstPassivoCert = (passivos.find(p => String(p.ausenciaCertId || '').trim()) || {}).ausenciaCertId || '';
    const raw = modeloObj.manifestacaoAtivo({
      state,
      v: state.variaveis || {},
      U,
      roles,
      party: ativoPresente || ativos[0],
      firstPassivoCert
    });
    const text = String(raw || '').trim();
    if (!text) return '';

    // Se o modelo já devolveu frase completa começando por sujeito ("A parte requerente..."), usa direto
    if (/^(A\s+parte|As\s+partes|O\s+requerente|A\s+requerente|Os\s+requerentes|As\s+requerentes|O\s+exequente|A\s+exequente|Os\s+exequentes|As\s+exequentes)/i.test(text)) {
      return text.endsWith('.') ? text : text + '.';
    }

    const sujeito = roles.ativoArtigo.charAt(0).toUpperCase() + roles.ativoArtigo.slice(1);
    const body = text.replace(/\.$/, '');
    if (/^requerendo\b/i.test(body)) {
      const verbo = roles.pluralAtivo ? 'requereram' : 'requereu';
      return `${sujeito} ${body.replace(/^requerendo\b/i, verbo)}.`;
    }
    if (/^informando\b/i.test(body)) {
      const verbo = roles.pluralAtivo ? 'informaram' : 'informou';
      return `${sujeito} ${body.replace(/^informando\b/i, verbo)}.`;
    }
    if (/^que\s+peticionou\b/i.test(body)) {
      return `${sujeito} ${body.replace(/^que\s+/i, '')}.`;
    }
    return `${sujeito} manifestou-se ${body}.`;
  }

  function buildAtivoParagraph(party, fase, state, roles) {
    const U = getUtils();
    const role = getSinglePartyRole(fase, false, party.genero);
    const nomeUp = String(party.nome || '').trim().toUpperCase();
    const docStr = formatDocClause(party.doc);
    const nomeParte = nomeUp ? ` ${nomeUp}` : '';

    if (party.presente) {
      let line = `Presente ${role.artigo}${nomeParte}${docStr}`;
      // Regra estrita: REPRESENTANTE sempre antes de ADVOGADO (sem misturar pedido da autora aqui)
      line += buildPrepostoSegment(party, role.g);
      line += buildAdvogadoSegment(party, role.g);
      return line + '.';
    }

    // Polo Ativo Ausente
    const motivo = party.ausenciaMotivo || 'injustificada';
    let line = `Ausente ${role.artigo}${nomeParte}${docStr}`;

    if (motivo === 'peticionou') {
      const advNomeClean = String(party.advNome || '').trim();
      if (party.temAdv && advNomeClean) {
        const advGen = party.advGenero === 'M' ? 'M' : 'F';
        const rep = role.g === 'o' ? 'representado' : 'representada';
        const porAdv = advGen === 'M' ? 'por seu advogado' : 'por sua advogada';
        line += `, ${rep} ${porAdv} ${U.formatLawyerName(advNomeClean, advGen)}`;
        const oab = U.formatOab(party.advOab);
        if (oab) line += ` - ${oab}`;
      }
      const petId = String(party.ausenciaPetId || (state.variaveis && state.variaveis.desfechoPetId) || '').trim();
      line += petId ? `, que peticionou no ID ${petId}` : ', que peticionou nos autos';
      return line + '.';
    }

    if (motivo === 'so_advogado') {
      const advNomeClean = String(party.advNome || '').trim();
      if (advNomeClean) {
        const advGen = party.advGenero === 'M' ? 'M' : 'F';
        const seuAdv = advGen === 'M' ? 'seu advogado' : 'sua advogada';
        line += `, comparecendo apenas ${seuAdv}, ${U.formatLawyerName(advNomeClean, advGen)}`;
        const oab = U.formatOab(party.advOab);
        if (oab) line += `, ${oab}`;
        const sit = party.advSituacao || 'procuracao';
        const procId = String(party.advProcId || '').trim();
        if (sit === 'substabelecimento') {
          line += procId ? `, conforme substabelecimento no ID ${procId}` : ', conforme substabelecimento nos autos';
        } else if (sit === 'prazo') {
          const dias = parseInt(party.advPrazoDias, 10) || 5;
          line += `, que requer o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para juntada de procuração/substabelecimento aos autos`;
        } else if (procId) {
          line += `, conforme procuração no ID ${procId}`;
        }
      } else {
        line += ', comparecendo apenas seu causídico';
      }
      return line + '.';
    }

    // Ausência injustificada (Art. 51, I)
    const intId = String(party.ausenciaIntimacaoId || '').trim();
    const intim = role.g === 'o' ? 'intimado' : 'intimada';
    line += intId
      ? `, devidamente ${intim} conforme certidão de ID ${intId}`
      : `, devidamente ${intim}`;
    return line + '.';
  }

  function buildPassivoParagraph(party, fase, state) {
    const U = getUtils();
    const role = getSinglePartyRole(fase, true, party.genero);
    const v = state.variaveis || {};
    const nomeUp = String(party.nome || '').trim().toUpperCase();
    const docStr = formatDocClause(party.doc);
    const nomeParte = nomeUp ? ` ${nomeUp}` : '';

    if (party.presente) {
      let line = `Presente ${role.artigo}${nomeParte}${docStr}`;
      // Regra estrita: REPRESENTANTE sempre antes de ADVOGADO
      line += buildPrepostoSegment(party, role.g);
      line += buildAdvogadoSegment(party, role.g);
      return line + '.';
    }

    // Polo Passivo Ausente (7 hipóteses de situação citatória/ausência)
    const motivo = party.ausenciaMotivo || 'mandado_negativo';
    const cit = role.g === 'o' ? 'citado/intimado' : 'citada/intimada';
    const certId = String(party.ausenciaCertId || '').trim();
    const arId = String(party.ausenciaArId || '').trim();
    let line = `Ausente ${role.artigo}${nomeParte}${docStr}`;

    if (motivo === 'mandado_negativo') {
      if (certId && arId) {
        line += `, não tendo sido ${cit} conforme certidão de ID ${certId} e AR de ID ${arId}`;
      } else if (certId) {
        line += `, não tendo sido ${cit} conforme certidão de ID ${certId}`;
      } else if (arId) {
        line += `, não tendo sido ${cit} conforme AR de ID ${arId}`;
      } else {
        line += `, não tendo sido ${cit} conforme certidão negativa nos autos`;
      }
      return line + '.';
    }

    if (motivo === 'carta_precatoria') {
      line += certId
        ? `, constando nos autos Carta Precatória (ID ${certId}) pendente de cumprimento`
        : ', constando nos autos Carta Precatória pendente de cumprimento';
      return line + '.';
    }

    if (motivo === 'sem_retorno') {
      if ((state.modelo === 'consulta_secretaria' || state.modelo === 'execucao_consulta_secretaria') && v.consultaTipo === 'precatoria') {
        line += certId
          ? `, constando nos autos Carta Precatória (ID ${certId}) pendente de cumprimento`
          : ', constando nos autos Carta Precatória pendente de cumprimento';
      } else {
        line += certId
          ? `, constando nos autos mandado de citação/intimação (ID ${certId}) pendente de devolução`
          : ', constando nos autos mandado de citação/intimação pendente de devolução';
      }
      return line + '.';
    }

    if (motivo === 'revelia') {
      if (certId && arId) {
        line += `, tendo sido devidamente ${cit} conforme certidão de ID ${certId} e AR de ID ${arId}`;
      } else if (certId) {
        line += `, tendo sido devidamente ${cit} conforme certidão de ID ${certId}`;
      } else if (arId) {
        line += `, tendo sido devidamente ${cit} conforme AR de ID ${arId}`;
      } else {
        line += `, tendo sido devidamente ${cit}`;
      }
      return line + '.';
    }

    if (motivo === 'obito') {
      line += certId
        ? `, constando nos autos notícia de falecimento/óbito conforme documento de ID ${certId}`
        : ', constando nos autos notícia de falecimento/óbito';
      return line + '.';
    }

    if (motivo === 'peticionou') {
      const advNomeClean = String(party.advNome || '').trim();
      if (party.temAdv && advNomeClean) {
        const advGen = party.advGenero === 'M' ? 'M' : 'F';
        const rep = role.g === 'o' ? 'representado' : 'representada';
        const porAdv = advGen === 'M' ? 'por seu advogado' : 'por sua advogada';
        line += `, ${rep} ${porAdv} ${U.formatLawyerName(advNomeClean, advGen)}`;
        const oab = U.formatOab(party.advOab);
        if (oab) line += ` - ${oab}`;
      }
      const petId = String(party.ausenciaPetId || (state.variaveis && state.variaveis.desfechoPetId) || '').trim();
      line += petId ? `, que peticionou no ID ${petId}` : ', que peticionou nos autos';
      return line + '.';
    }

    if (motivo === 'empresa_baixada') {
      line += certId
        ? `, constando nos autos informação de baixa cadastral da empresa conforme ID ${certId}`
        : ', constando nos autos informação de baixa cadastral da empresa';
      return line + '.';
    }

    return line + '.';
  }

  function buildOuvinteParagraphs(ouvinte) {
    if (!ouvinte || !ouvinte.ativo) return [];
    const U = getUtils();

    let lista = [];
    if (Array.isArray(ouvinte.lista)) {
      lista = ouvinte.lista;
    } else if (ouvinte.nomes && String(ouvinte.nomes).trim()) {
      lista = [{ nome: String(ouvinte.nomes).trim(), cpf: '', matricula: '' }];
    }

    const paragraphs = [];
    lista.forEach(item => {
      if (!item) return;
      const nomeRaw = String(item.nome || '').trim();
      if (!nomeRaw) return;

      const nomeUp = nomeRaw.toUpperCase();
      const gen = U.inferGenderFromFirstName(nomeRaw);
      const prefix = gen === 'F'
        ? 'Presente a acadêmica de Direito'
        : 'Presente o acadêmico de Direito';

      let line = `${prefix} ${nomeUp}`;

      const cpfRaw = String(item.cpf || '').trim();
      if (cpfRaw) {
        const cpfFmt = U.onlyDigits(cpfRaw).length === 11 ? U.maskCPF(cpfRaw) : cpfRaw;
        line += `, CPF ${cpfFmt}`;
      }

      const matRaw = String(item.matricula || '').trim().replace(/^(?:matr[ií]cula\s*(?:n[º°.]?\s*)?|n[º°.]\s*)/i, '');
      if (matRaw) {
        line += `, matrícula ${matRaw}`;
      }

      paragraphs.push(line + '.');
    });

    return paragraphs;
  }

  /* ---------- Construção dos Modelos Oficiais de Desfecho (via pasta modelos/) ---------- */
  function buildDecisionBlocks(state, roles, team, ativos, passivos) {
    const U = getUtils();
    const catalogo = global.CejuscModelos;
    const v = state.variaveis || {};
    const juizTrans = team.juizGenero === 'M' ? 'o MM. Juiz' : 'a MMª Juíza';
    const firstAtivoWithAdv = ativos.find(a => (a.temAdv && String(a.advNome || '').trim()) || (!a.presente && a.ausenciaMotivo === 'so_advogado'));
    const temAdvAtivo = Boolean(firstAtivoWithAdv);
    const advRefAtivo = firstAtivoWithAdv && firstAtivoWithAdv.advGenero === 'M' ? 'de seu advogado' : 'de sua advogada';
    const porMeioAdv = temAdvAtivo ? `, por meio ${advRefAtivo},` : '';
    const firstPassivoCert = (passivos.find(p => String(p.ausenciaCertId || '').trim()) || {}).ausenciaCertId || '';

    const ctx = {
      state,
      v,
      U,
      roles,
      team,
      ativos,
      passivos,
      juizTrans,
      temAdvAtivo,
      advRefAtivo,
      porMeioAdv,
      firstPassivoCert,
      intimeAtivo: roles.pluralAtivo ? `intimem-se ${roles.ativoArtigo}` : `intime-se ${roles.ativoArtigo}`,
      verboIndique: roles.pluralAtivo ? 'indiquem' : 'indique',
      verboManifeste: roles.pluralAtivo ? 'manifestem-se' : 'manifeste-se',
      verboPromova: roles.pluralAtivo ? 'promovam' : 'promova',
      verboComprovou: roles.pluralAtivo ? 'não comprovaram' : 'não comprovou',
      verboPossui: roles.pluralAtivo ? 'não possuem' : 'não possui',
      verboRequereu: roles.pluralAtivo ? 'requereram' : 'requereu'
    };

    const modeloObj = catalogo && catalogo.getById(state.modelo, state.fase);
    if (modeloObj && typeof modeloObj.gerar === 'function') {
      return modeloObj.gerar(ctx);
    }

    return [
      'As partes não chegaram a uma composição amigável, requerendo o regular prosseguimento do feito.',
      `Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`,
      'Tendo em vista que não houve acordo entre as partes, devolvam-se os autos à Vara de origem para regular prosseguimento do feito, oportunidade em que as partes serão devidamente intimadas.'
    ];
  }

  /* ---------- Contagem de Presentes para Art. 24 Res. 1074/2016-TJAP ---------- */
  function countPresentParties(ativos, passivos) {
    let count = 0;
    ativos.forEach(a => {
      if (a.presente || (!a.presente && a.ausenciaMotivo === 'so_advogado')) count += 1;
    });
    passivos.forEach(p => {
      if (p.presente) count += 1;
    });
    return count;
  }

  /* ---------- Geração Completa do Termo a partir do Estado Estruturado ---------- */
  function generateTermFromState(state) {
    const U = getUtils();
    const today = U.getTodayInfo();
    const timeRange = U.getSlotTimeRange(state.horario || '08:30');
    const team = resolveTeam(state);

    const ativos = (Array.isArray(state.ativos) && state.ativos.length > 0)
      ? state.ativos
      : (state.ativo ? [state.ativo] : []);
    const passivos = (Array.isArray(state.passivos) && state.passivos.length > 0)
      ? state.passivos
      : (state.passivo ? [state.passivo] : []);

    // Fase / Rito estrito conforme seleção do usuário
    const fase = state.fase === 'execucao' ? 'execucao' : 'conhecimento';

    const roles = getGroupRoleTerms(fase, ativos, passivos);
    const blocks = [];

    // 1. Cabeçalho com data atual do sistema e espaço inquebrável (às\u00A008h45min)
    blocks.push(
      `Data inicial: ${today.extenso} às${NBSP}${timeRange.inicial}              Data final: ${today.extenso} às${NBSP}${timeRange.final}`
    );

    // 2. Abertura I - AUDIÊNCIA (texto limpo, sem negrito)
    const conducao = buildConducaoClause(team);
    blocks.push(
      `I - AUDIÊNCIA: Sessão de conciliação realizada em ${today.extenso} às${NBSP}${timeRange.inicial}, no CEJUSC Empresarial, localizado na Sede do SEBRAE-AP, pelo aplicativo ZOOM, conforme Ato Conjunto 614/2021. A sessão foi conduzida ${conducao}.`
    );

    // 3. Qualificação de todos os Polos Ativos (estritamente qualificação, sem pedido inline)
    ativos.forEach(a => {
      blocks.push(buildAtivoParagraph(a, fase, state, roles));
    });

    // 4. Qualificação de todos os Polos Passivos
    passivos.forEach(p => {
      blocks.push(buildPassivoParagraph(p, fase, state));
    });

    // 5. Ouvinte(s) (Acadêmico de Direito), se ativado — um parágrafo por acadêmico
    const ouvinteBlocks = buildOuvinteParagraphs(state.ouvinte);
    ouvinteBlocks.forEach(b => blocks.push(b));

    // 5.5. Pedido / Requerimento da Parte Autora em parágrafo próprio (abaixo do Polo Passivo)
    const pedidoAutora = buildPedidoAutoraParagraph(state, roles, ativos, passivos);
    if (pedidoAutora) blocks.push(pedidoAutora);

    // 6. Desfecho / Decisão Judicial (reflete também prazo de juntada de procuração/substabelecimento se solicitado)
    const decisionBlocks = buildDecisionBlocks(state, roles, team, ativos, passivos);
    const advPrazoAtivo = ativos.find(a => (a.presente || a.ausenciaMotivo === 'so_advogado') && a.temAdv && a.advSituacao === 'prazo');
    const advPrazoPassivo = passivos.find(p => p.presente && p.temAdv && p.advSituacao === 'prazo');
    if ((advPrazoAtivo || advPrazoPassivo) && decisionBlocks.length > 0 && global.CejuscModelos && global.CejuscModelos.buildPrazoDocumentoClause) {
      const idxTrans = decisionBlocks.findIndex(b => /^Em seguida,/i.test(b));
      if (idxTrans >= 0) {
        const extraPrazos = [];
        if (advPrazoAtivo) {
          extraPrazos.push(global.CejuscModelos.buildPrazoDocumentoClause({ U, roles }, 'procuracao_substabelecimento', advPrazoAtivo.advPrazoDias || 5));
        }
        if (advPrazoPassivo) {
          const diasP = parseInt(advPrazoPassivo.advPrazoDias, 10) || 5;
          extraPrazos.push(
            `Concedo o prazo de ${U.formatQuantidadeExtenso(diasP, 'dia', 'dias', false)} ${roles.aoPassivo} para juntada de procuração/substabelecimento aos autos.`
          );
        }
        decisionBlocks.splice(idxTrans + 1, 0, ...extraPrazos);
      }
    }
    decisionBlocks.forEach(b => blocks.push(b));

    // 7. Cláusula final Art. 24 Res. 1074/2016-TJAP (texto limpo, SOMENTE quando houver parte presente)
    const presentCount = countPresentParties(ativos, passivos);
    if (presentCount > 0) {
      const ordem = team.juizGenero === 'M' ? 'De ordem do MM. Juiz' : 'De ordem da MMª Juíza';
      if (presentCount === 1) {
        blocks.push(
          `${ordem}, registro que a pessoa acima consignada foi dispensada da assinatura do termo, em observância ao disposto no art. 24 da Resolução 1074/2016-TJAP, após ter lido e concordado com todos os termos.`
        );
      } else {
        blocks.push(
          `${ordem}, registro que as pessoas acima consignadas foram dispensadas da assinatura do termo, em observância ao disposto no art. 24 da Resolução 1074/2016-TJAP, após terem lido e concordado com todos os termos.`
        );
      }
    }

    // Garantia estrita final: texto 100% limpo sem negritos, [PLACEHOLDERS] nem referências [1]
    const plainText = U.stripMarkdownBold(blocks.join('\n\n'));
    const audit = auditGeneratedTerm(plainText);

    return {
      text: plainText,
      html: U.markdownBoldToHtml(plainText),
      audit
    };
  }

  /* ---------- Auditoria Estrita das Regras Jurídicas ---------- */
  function auditGeneratedTerm(text) {
    const U = getUtils();
    const plain = U.stripMarkdownBold(text || '');
    const warnings = [];
    let hasCritical = false;

    if (/\bOCORR[EÊ]NCIAS?\b/i.test(plain)) {
      hasCritical = true;
      warnings.push('Palavra proibida "ocorrências" detectada — remova antes de copiar.');
    }
    if (/\btempo de espera\b|\bprazo de toler[aâ]ncia\b|\bminutos de toler[aâ]ncia\b/i.test(plain)) {
      hasCritical = true;
      warnings.push('Menção proibida a tempo de espera/tolerância detectada.');
    }
    if (/\d{1,2}h\d{2}min\./.test(plain)) {
      warnings.push('Horário com ponto após "min" detectado.');
    }
    if (/\d{1,2}h00min/.test(plain)) {
      warnings.push('Hora cheia com "00min" detectada (usar apenas "9h", "10h", etc.).');
    }
    if (/\bII\s*[-–—]\s*(DESPACHO|SENTEN[ÇC]A)\b/i.test(plain)) {
      hasCritical = true;
      warnings.push('Prefixo proibido "II - DESPACHO" / "II - SENTENÇA" detectado.');
    }
    if (/\[[A-Z0-9_\s]{2,40}\]/.test(plain)) {
      hasCritical = true;
      warnings.push('Placeholder entre colchetes detectado no termo.');
    }

    return { hasCritical, warnings };
  }

  /* ---------- Prompt de Sistema para IA Opcional (Gemini) ---------- */
  function buildSystemPrompt(sessionCtx) {
    const U = getUtils();
    const today = U.getTodayInfo();
    const timeRange = U.getSlotTimeRange(sessionCtx && sessionCtx.horario);
    const team = resolveTeam(sessionCtx);
    const conducao = buildConducaoClause(team);

    return [
      'Você é o redator oficial de Termos de Audiência do CEJUSC Empresarial (TJAP • SEBRAE/AP).',
      'Regras absolutas:',
      `1. Data atual do sistema: ${today.extenso}. Horário: ${timeRange.inicial} às ${timeRange.final} (sem ponto após min e sem 00min em horas cheias).`,
      `2. Condução: A sessão foi conduzida ${conducao}.`,
      `3. Magistrado(a): ${team.juizGenero === 'M' ? 'MM. Juiz' : 'MMª Juíza'} ${team.juizNome}.`,
      '4. Proibição absoluta: palavra "ocorrências", tempo de espera, "II - DESPACHO", "II - SENTENÇA" e qualquer [PLACEHOLDER].',
      '5. Advogado sempre posicionado depois do preposto na qualificação.',
      '6. Cláusula do art. 24 da Resolução 1074/2016-TJAP inteira em negrito SOMENTE quando houver parte presente (singular para 1, plural para 2+).'
    ].join('\n');
  }

  global.CejuscManual = {
    resolveTeam,
    buildConducaoClause,
    generateTermFromState,
    auditGeneratedTerm,
    buildSystemPrompt
  };
})(window);
