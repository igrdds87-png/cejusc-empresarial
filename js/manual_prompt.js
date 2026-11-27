/* ==========================================================================
   js/manual_prompt.js — Motor Jurídico Oficial e Prompt CEJUSC Empresarial
   Tribunal de Justiça do Estado do Amapá (TJAP) • SEBRAE/AP
   Regras Estritas:
   - Data atual do sistema com espaço inquebrável (às\u00A008h45min)
   - Horários sem ponto após min e sem 00min em horas cheias
   - Omissão de supervisão quando ODJAN conduzir a sessão
   - Advogado SEMPRE após preposto na qualificação
   - Proibição absoluta: "ocorrências", tempo de espera, "II - DESPACHO", [PLACEHOLDERS]
   - Art. 24 Res. 1074/2016-TJAP em negrito SOMENTE quando houver parte presente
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

  /* ---------- Qualificação das Partes (Preposto ANTES de Advogado) ---------- */
  function buildPrepostoSegment(party, generoParte) {
    const D = getData();
    const U = getUtils();
    const rep = generoParte === 'o' ? 'representado' : 'representada';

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

    const titulo = prepGenero === 'M' ? 'seu preposto' : 'sua preposta';
    let seg = `, ${rep} por ${titulo} ${prepNome}`;
    if (prepCpf) seg += `, CPF ${prepCpf}`;

    if (party.cartaTipo === 'juntada' && String(party.cartaId || '').trim()) {
      seg += `, conforme carta de preposição no ID ${String(party.cartaId).trim()}`;
    } else if (party.cartaTipo === 'prazo') {
      const dias = parseInt(party.cartaPrazoDias, 10) || 5;
      seg += `, sem apresentação de carta de preposição, concedido o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para juntada aos autos`;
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
    if (oab) seg += ` - ${oab}`;

    const procId = String(party.advProcId || '').trim();
    if (procId) seg += `, procuração ID ${procId}`;

    return seg;
  }

  function formatDocClause(rawDoc) {
    const U = getUtils();
    const digits = U.onlyDigits(rawDoc);
    if (digits.length === 14) return `, CNPJ ${U.maskCNPJ(digits)}`;
    if (digits.length === 11) return `, CPF ${U.maskCPF(digits)}`;
    return '';
  }

  function buildAtivoInlineManifestation(state, roles, party) {
    const U = getUtils();
    const modelo = state.modelo;
    const v = state.variaveis || {};
    const isAtivoPresente = party.presente || (!party.presente && party.ausenciaMotivo === 'so_advogado');

    if (!isAtivoPresente) return '';

    if (modelo === 'revelia_art20') {
      const naoComp = roles.pluralPassivo ? 'o seu não comparecimento injustificado à sessão' : 'o seu não comparecimento injustificado à sessão';
      if (v.reveliaProvas === 'com_provas') {
        return `solicitando a decretação da revelia ${roles.doPassivo}, visto ${naoComp}, manifestando interesse na produção de provas`;
      }
      return `solicitando a decretação da revelia ${roles.doPassivo}, visto ${naoComp}, bem como o julgamento antecipado da lide, por não possuir mais provas a produzir`;
    }

    if (modelo === 'consulta_secretaria') {
      if (v.consultaTipo === 'precatoria') {
        return 'requerendo consulta à Secretaria acerca do cumprimento da Carta Precatória junto ao Juízo deprecado';
      }
      return `requerendo consulta à Secretaria acerca do cumprimento do mandado de citação/intimação, com decretação da revelia ${roles.doPassivo} caso positiva a diligência ou concessão de prazo para indicação de novo endereço caso negativa`;
    }

    if (modelo === 'indeferimento_pesquisa_eleusa') {
      const sis = String(v.pesquisaSistemas || '').trim();
      return `requerendo pesquisa de endereço ${roles.doPassivo}${sis ? ` via ${sis}` : ' nos sistemas conveniados'}`;
    }

    if (modelo === 'redesignacao_novo_endereco') {
      if (v.redesigTipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        return `requerendo o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para indicação de novo endereço ${roles.doPassivo}`;
      }
      const petId = String(v.redesigPetId || '').trim();
      if (petId) {
        return `que peticionou no ID ${petId}, requerendo a redesignação da audiência de conciliação e expedição de mandado de citação/intimação para ${roles.passivoArtigo} no novo endereço indicado`;
      }
      return `requerendo a redesignação da audiência de conciliação e expedição de mandado de citação/intimação para ${roles.passivoArtigo} no novo endereço indicado`;
    }

    return '';
  }

  function buildAtivoParagraph(party, fase, state, roles, attachInlineReq) {
    const U = getUtils();
    const role = getSinglePartyRole(fase, false, party.genero);
    const nomeUp = String(party.nome || '').trim().toUpperCase();
    const docStr = formatDocClause(party.doc);
    const nomeParte = nomeUp ? ` ${nomeUp}` : '';
    const inlineReq = attachInlineReq ? buildAtivoInlineManifestation(state, roles, party) : '';

    if (party.presente) {
      let line = `**Presente ${role.artigo}**${nomeParte}${docStr}`;
      // Regra estrita: PREPOSTO sempre antes de ADVOGADO
      line += buildPrepostoSegment(party, role.g);
      line += buildAdvogadoSegment(party, role.g);
      if (inlineReq) line += `, ${inlineReq}`;
      return line + '.';
    }

    // Polo Ativo Ausente
    const motivo = party.ausenciaMotivo || 'injustificada';
    let line = `**Ausente ${role.artigo}**${nomeParte}${docStr}`;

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
      const petId = String(party.ausenciaPetId || '').trim();
      const petPedido = String(party.ausenciaPetPedido || '').trim().replace(/\.$/, '');
      line += petId ? `, que peticionou no ID ${petId}` : ', que peticionou nos autos';
      if (petPedido) {
        line += `, requerendo ${petPedido}`;
      }
      return line + '.';
    }

    if (motivo === 'so_advogado') {
      const advNomeClean = String(party.advNome || '').trim();
      if (advNomeClean) {
        const advGen = party.advGenero === 'M' ? 'M' : 'F';
        const seuAdv = advGen === 'M' ? 'seu advogado' : 'sua advogada';
        line += `, comparecendo apenas ${seuAdv}, ${U.formatLawyerName(advNomeClean, advGen)}`;
        const oab = U.formatOab(party.advOab);
        if (oab) line += ` - ${oab}`;
        const procId = String(party.advProcId || '').trim();
        if (procId) line += `, procuração ID ${procId}`;
      } else {
        line += ', comparecendo apenas seu causídico';
      }
      if (inlineReq) line += `, ${inlineReq}`;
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
      let line = `**Presente ${role.artigo}**${nomeParte}${docStr}`;
      // Regra estrita: PREPOSTO sempre antes de ADVOGADO
      line += buildPrepostoSegment(party, role.g);
      line += buildAdvogadoSegment(party, role.g);
      return line + '.';
    }

    // Polo Passivo Ausente (6 hipóteses)
    const motivo = party.ausenciaMotivo || 'mandado_negativo';
    const cit = role.g === 'o' ? 'citado/intimado' : 'citada/intimada';
    const certId = String(party.ausenciaCertId || '').trim();
    let line = `**Ausente ${role.artigo}**${nomeParte}${docStr}`;

    if (motivo === 'mandado_negativo') {
      line += certId
        ? `, não tendo sido ${cit} conforme certidão/AR de ID ${certId}`
        : `, não tendo sido ${cit} conforme certidão negativa nos autos`;
      return line + '.';
    }

    if (motivo === 'sem_retorno') {
      if (state.modelo === 'consulta_secretaria' && v.consultaTipo === 'precatoria') {
        line += ', constando nos autos Carta Precatória pendente de cumprimento';
      } else {
        line += ', constando nos autos mandado de citação/intimação pendente de devolução';
      }
      return line + '.';
    }

    if (motivo === 'revelia') {
      line += certId
        ? `, tendo sido devidamente ${cit} conforme certidão de ID ${certId}`
        : `, tendo sido devidamente ${cit}`;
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
      const petId = String(party.ausenciaPetId || '').trim();
      const petPedido = String(party.ausenciaPetPedido || '').trim().replace(/\.$/, '');
      line += petId ? `, que peticionou no ID ${petId}` : ', que peticionou nos autos';
      if (petPedido) line += `, requerendo ${petPedido}`;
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
        ? '**Presente a acadêmica de Direito**'
        : '**Presente o acadêmico de Direito**';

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

  /* ---------- Construção dos 10 Modelos Oficiais de Desfecho ---------- */
  function buildAcordoBlocks(state, roles, juizTrans, isExec) {
    const U = getUtils();
    const v = state.variaveis || {};
    const blocks = [];

    const valorTotalNum = U.parseBRL(v.acordoValorTotal);
    const qtdParcelas = v.acordoParcelamento === 'unica' ? 1 : (parseInt(v.acordoQtdParcelas, 10) || 1);
    let valorParcelaNum = U.parseBRL(v.acordoValorParcela);
    if (valorParcelaNum === null && valorTotalNum !== null && qtdParcelas > 0) {
      valorParcelaNum = Math.round((valorTotalNum / qtdParcelas) * 100) / 100;
    }

    const dataPrimInfo = U.parseDateStringToInfo(v.acordoDataPrimeira);
    const diaSub = parseInt(v.acordoDiaDemais, 10) || (dataPrimInfo ? dataPrimInfo.dia : null);
    const diaSubStr = diaSub ? String(diaSub).padStart(2, '0') : '';

    const multaPct = parseInt(v.acordoMulta, 10) || 10;
    const diasAtraso = parseInt(v.acordoAtrasoDias, 10) || 5;

    const passivoCap = roles.passivoArtigo.charAt(0).toUpperCase() + roles.passivoArtigo.slice(1);
    const verboPagar = roles.pluralPassivo ? 'pagarão' : 'pagará';
    const frases = [];

    // Valor e forma de parcelamento (sem nunca emitir [PLACEHOLDERS])
    let fraseValor = `As partes firmaram o seguinte acordo: ${passivoCap} ${verboPagar} ${roles.aoAtivo}`;
    if (valorTotalNum !== null) {
      fraseValor += ` o valor total de ${U.formatValorCompleto(valorTotalNum)}`;
    } else {
      fraseValor += ' o valor ajustado entre as partes';
    }

    if (qtdParcelas === 1) {
      if (valorParcelaNum !== null && valorTotalNum === null) {
        fraseValor += ` em parcela única no valor de ${U.formatValorCompleto(valorParcelaNum)}.`;
      } else {
        fraseValor += ' em parcela única.';
      }
      if (dataPrimInfo) {
        fraseValor += ` A parcela vencerá em ${dataPrimInfo.extenso}.`;
      }
    } else {
      const qtdStr = U.formatNumeroComExtenso(qtdParcelas, true);
      if (valorParcelaNum !== null) {
        fraseValor += `, em ${qtdStr} parcelas mensais e sucessivas no valor de ${U.formatValorCompleto(valorParcelaNum)} cada.`;
      } else {
        fraseValor += `, em ${qtdStr} parcelas mensais e sucessivas.`;
      }
      if (dataPrimInfo && diaSubStr) {
        fraseValor += ` A primeira parcela vencerá em ${dataPrimInfo.extenso} e as demais no dia ${diaSubStr} dos meses subsequentes.`;
      } else if (dataPrimInfo) {
        fraseValor += ` A primeira parcela vencerá em ${dataPrimInfo.extenso} e as demais nos meses subsequentes.`;
      }
    }
    frases.push(fraseValor);

    // Forma de pagamento
    const forma = v.acordoFormaPagamento || 'pix';
    const pixChave = String(v.acordoPixChave || '').trim();
    const dadosBanc = String(v.acordoDadosBancarios || '').trim();

    if (forma === 'pix') {
      frases.push(
        pixChave
          ? `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária via chave PIX: ${pixChave}.`
          : `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária via PIX.`
      );
    } else if (forma === 'boleto') {
      frases.push(`O pagamento será realizado diretamente ${roles.aoAtivo} por meio de boleto bancário.`);
    } else if (forma === 'transferencia') {
      frases.push(
        dadosBanc
          ? `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária (${dadosBanc}).`
          : `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária.`
      );
    } else {
      frases.push(`O pagamento será realizado diretamente ${roles.aoAtivo}.`);
    }

    // Cláusula extra opcional
    const obsExtra = String(v.acordoObservacao || '').trim();
    if (obsExtra) {
      frases.push(obsExtra.endsWith('.') ? obsExtra : obsExtra + '.');
    }

    // Quitação e cláusula penal
    frases.push(
      `Com a quitação do acordo, haverá quitação restrita ao objeto da presente ${roles.tipoAcao}, nada mais sendo devido ${roles.peloPassivo} em relação à dívida cobrada.`
    );
    frases.push(
      `Havendo descumprimento do acordo ou atraso superior a ${U.formatQuantidadeExtenso(diasAtraso, 'dia', 'dias', false)} no pagamento de qualquer parcela, incidirá multa de ${U.formatPercentualExtenso(multaPct)} sobre o saldo devedor, ocorrendo o vencimento antecipado das demais parcelas e o prosseguimento da ${roles.tipoAcao}.`
    );

    blocks.push(frases.join(' '));

    // Sentença Homologatória (SEM "II - SENTENÇA:")
    blocks.push(`**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`);
    if (isExec) {
      const exeqDestino = roles.pluralAtivo
        ? (roles.gA === 'o' ? 'aos Exequentes' : 'às Exequentes')
        : (roles.gA === 'o' ? 'ao Exequente' : 'à Exequente');
      blocks.push(
        `Homologo, para que surta seus jurídicos e legais efeitos, o Acordo celebrado entre as partes. Considerando que o cumprimento do acordo ocorrerá por pagamento diretamente ${exeqDestino}, arquivem-se os autos, independente de intimação.`
      );
    } else {
      blocks.push(
        "Homologo, para que surta seus jurídicos e legais efeitos, o Acordo celebrado entre as partes, extinguindo o feito com resolução do mérito, nos termos do art. 487, inciso III, alínea 'b', do CPC c/c o art. 22 da Lei nº 9.099/1995. Dou esta por publicada em audiência e as presentes intimadas. Arquive-se."
      );
    }

    return blocks;
  }

  function buildDecisionBlocks(state, roles, team, ativos, passivos) {
    const U = getUtils();
    const modelo = state.modelo;
    const v = state.variaveis || {};
    const juizTrans = team.juizGenero === 'M' ? 'o MM. Juiz' : 'a MMª Juíza';
    const firstAtivoWithAdv = ativos.find(a => (a.temAdv && String(a.advNome || '').trim()) || (!a.presente && a.ausenciaMotivo === 'so_advogado'));
    const temAdvAtivo = Boolean(firstAtivoWithAdv);
    const advRefAtivo = firstAtivoWithAdv && firstAtivoWithAdv.advGenero === 'M' ? 'de seu advogado' : 'de sua advogada';
    const porMeioAdv = temAdvAtivo ? `, por meio ${advRefAtivo},` : '';
    const firstPassivoCert = (passivos.find(p => String(p.ausenciaCertId || '').trim()) || {}).ausenciaCertId || '';

    const intimeAtivo = roles.pluralAtivo ? `intimem-se ${roles.ativoArtigo}` : `intime-se ${roles.ativoArtigo}`;
    const verboIndique = roles.pluralAtivo ? 'indiquem' : 'indique';
    const verboManifeste = roles.pluralAtivo ? 'manifestem-se' : 'manifeste-se';
    const verboPromova = roles.pluralAtivo ? 'promovam' : 'promova';
    const verboRequeira = roles.pluralAtivo ? 'requeiram' : 'requerendo';
    const verboComprovou = roles.pluralAtivo ? 'não comprovaram' : 'não comprovou';
    const verboPossui = roles.pluralAtivo ? 'não possuem' : 'não possui';
    const verboRequereu = roles.pluralAtivo ? 'requereram' : 'requereu';

    // 1. Acordo — Conhecimento
    if (modelo === 'acordo_conhecimento') {
      return buildAcordoBlocks(state, roles, juizTrans, false);
    }

    // 2. Acordo — Execução
    if (modelo === 'acordo_execucao') {
      return buildAcordoBlocks(state, roles, juizTrans, true);
    }

    // 3. Redesignação / Novo Endereço
    if (modelo === 'redesignacao_novo_endereco') {
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];
      if (v.redesigTipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);
        blocks.push(
          `Considerando a certidão negativa de citação/intimação, ${intimeAtivo}${porMeioAdv} para que, no prazo de ${prazoStr}, ${verboIndique} novo endereço para citação ${roles.doPassivo}, sob pena de extinção do feito sem resolução do mérito.`
        );
      } else {
        const end = String(v.redesigEndereco || '').trim();
        const endInfo = end ? ` (${end})` : '';
        const intAdv = temAdvAtivo ? ` por meio ${advRefAtivo}` : '';
        blocks.push(
          `Defiro o pedido. Redesigno a sessão de conciliação para nova data a ser designada pela Secretaria, expedindo-se mandado de citação/intimação para ${roles.passivoArtigo} no endereço indicado nos autos${endInfo}, intimando-se ${roles.ativoArtigo}${intAdv}.`
        );
      }
      return blocks;
    }

    // 4. Revelia — Art. 20 (Lei 9.099/95)
    if (modelo === 'revelia_art20') {
      const certId = String(v.reveliaCertId || firstPassivoCert || '').trim();
      const idRef = certId ? ` (ID ${certId})` : '';
      const cit = roles.pluralPassivo
        ? (roles.gP === 'o' ? 'citados/intimados' : 'citadas/intimadas')
        : (roles.gP === 'o' ? 'citado/intimado' : 'citada/intimada');
      const deixou = roles.pluralPassivo ? 'deixaram' : 'deixou';
      const expondo = roles.pluralPassivo ? 'expondo-se' : 'expondo-se';
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];
      if (v.reveliaProvas === 'com_provas') {
        blocks.push(
          `Decreto a revelia ${roles.doPassivo}, tendo em vista que, devidamente ${cit}${idRef}, ${deixou} de comparecer injustificadamente à presente audiência, ${expondo} aos efeitos da revelia, nos termos do art. 20 da Lei nº 9.099/95. Considerando o interesse na produção de provas, devolvam-se os autos à Vara de origem para designação de audiência de instrução e julgamento, oportunidade em que as partes serão intimadas.`
        );
      } else {
        blocks.push(
          `Decreto a revelia ${roles.doPassivo}, tendo em vista que, devidamente ${cit}${idRef}, ${deixou} de comparecer injustificadamente à presente audiência, ${expondo} aos efeitos da revelia, nos termos do art. 20 da Lei nº 9.099/95. Tendo em vista que ${roles.ativoArtigo} ${verboPossui} mais provas a produzir e ${verboRequereu} o julgamento antecipado da lide, venham-me os autos conclusos para sentença, da qual as partes serão oportunamente intimadas.`
        );
      }
      return blocks;
    }

    // 5. Consulta à Secretaria
    if (modelo === 'consulta_secretaria') {
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];
      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || '').trim();
        const idRef = precId ? ` (ID ${precId})` : '';
        blocks.push(
          `Consulte a Secretaria acerca do cumprimento da Carta Precatória${idRef} junto ao Juízo deprecado. Após, venham-me os autos conclusos.`
        );
      } else {
        blocks.push(
          `Certifique a Secretaria acerca do cumprimento do mandado de citação/intimação expedido em desfavor ${roles.doPassivo}. Restando positiva a diligência, conclusos para sentença com apreciação do pedido de revelia. Caso negativa a diligência, ${intimeAtivo} para que, no prazo de 05 (cinco) dias, ${verboIndique} novo endereço para citação, sob pena de extinção do feito sem resolução do mérito.`
        );
      }
      return blocks;
    }

    // 6. Indeferimento Pesquisa de Endereço (Diretriz Dra. Eleusa)
    if (modelo === 'indeferimento_pesquisa_eleusa') {
      const dias = parseInt(v.pesquisaPrazoDias, 10) || 15;
      const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];
      blocks.push(
        `Indefiro o pedido de pesquisa de endereço, por ora, considerando que ${roles.ativoArtigo} ${verboComprovou} nos autos o esgotamento dos meios próprios de busca. ${intimeAtivo.charAt(0).toUpperCase() + intimeAtivo.slice(1)}${porMeioAdv} para fornecer o endereço atualizado ${roles.doPassivo} no prazo de ${prazoStr}, sob pena de extinção do feito sem resolução do mérito, nos termos do art. 20, § 4º, da Resolução nº 001/96 do Conselho Superior dos Juizados Especiais do TJAP.`
      );
      return blocks;
    }

    // 7. Extinção — Art. 51, I
    if (modelo === 'extincao_art51') {
      const intim = roles.pluralAtivo
        ? (roles.gA === 'o' ? 'intimados' : 'intimadas')
        : (roles.gA === 'o' ? 'intimado' : 'intimada');
      const pron = roles.pluralAtivo
        ? (roles.gA === 'o' ? 'condenando-os' : 'condenando-as')
        : (roles.gA === 'o' ? 'condenando-o' : 'condenando-a');
      let custas = `, ${pron} nas custas processuais, se aplicável`;
      if (v.extincaoCustas === 'sem_custas') custas = ', sem condenação em custas processuais';
      else if (v.extincaoCustas === 'com_custas') custas = `, ${pron} ao pagamento das custas processuais`;

      const blocks = [`**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`];
      blocks.push(
        `Em face da ausência injustificada ${roles.doAtivo}, devidamente ${intim}, julgo extinto o processo sem resolução do mérito, com fulcro no art. 51, inciso I, da Lei nº 9.099/95${custas}. Publique-se. Após o trânsito em julgado, arquive-se.`
      );
      return blocks;
    }

    // 8. Óbito / Falecimento
    if (modelo === 'obito') {
      const certId = String(v.obitoCertId || firstPassivoCert || '').trim();
      const idRef = certId ? ` (ID ${certId})` : '';
      const acao = v.obitoAcao || 'suspensao_15';

      if (acao === 'extincao_obito') {
        return [
          `**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`,
          `Considerando o falecimento ${roles.doPassivo}${idRef} e a incompatibilidade do prosseguimento com o rito dos Juizados Especiais, julgo extinto o processo sem resolução do mérito, nos termos do art. 51 da Lei nº 9.099/95. Publique-se. Após o trânsito em julgado, arquive-se.`
        ];
      }
      if (acao === 'vara_origem') {
        return [
          `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
          `Considerando a notícia de falecimento ${roles.doPassivo}${idRef}, devolvam-se os autos à Vara de origem para apreciação e deliberação acerca do prosseguimento do feito.`
        ];
      }
      return [
        `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
        `Considerando a notícia de falecimento ${roles.doPassivo}${idRef}, suspendo o curso do processo e determino a intimação ${roles.doAtivo}${porMeioAdv} para que, no prazo de 15 (quinze) dias, ${verboManifeste} nos autos e ${verboPromova} a regularização do polo passivo ou ${roles.pluralAtivo ? 'requeiram o que entenderem' : 'requeira o que entender'} de direito, sob pena de extinção do feito sem resolução do mérito.`
      ];
    }

    // 9. Empresa Baixada
    if (modelo === 'empresa_baixada') {
      const certId = String(v.baixadaCertId || firstPassivoCert || '').trim();
      const idRef = certId ? ` (ID ${certId})` : '';
      const acao = v.baixadaAcao || 'manifestacao_5';
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];

      if (acao === 'vara_origem') {
        blocks.push(
          `Considerando a informação de baixa cadastral ${roles.doPassivo}${idRef}, devolvam-se os autos à Vara de origem para análise e deliberação acerca do prosseguimento do feito.`
        );
      } else if (acao === 'manifestacao_15') {
        blocks.push(
          `Considerando a informação de baixa cadastral ${roles.doPassivo}${idRef}, ${intimeAtivo}${porMeioAdv} para que, no prazo de 15 (quinze) dias, ${verboManifeste} sobre o prosseguimento do feito, sob pena de extinção sem resolução do mérito.`
        );
      } else {
        blocks.push(
          `Considerando a informação de baixa cadastral ${roles.doPassivo}${idRef}, ${intimeAtivo}${porMeioAdv} para que, no prazo de 05 (cinco) dias, ${verboManifeste} sobre o prosseguimento do feito, sob pena de extinção sem resolução do mérito.`
        );
      }
      return blocks;
    }

    // 10. Audiência Infrutífera
    const obsInf = String(v.infrutiferaObs || '').trim();
    const introInf = obsInf
      ? `As partes não chegaram a uma composição amigável. ${obsInf.endsWith('.') ? obsInf : obsInf + '.'}`
      : 'As partes não chegaram a uma composição amigável, requerendo o regular prosseguimento do feito.';

    return [
      introInf,
      `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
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

    // Fase sincronizada com modelos de acordo
    let fase = state.fase || 'conhecimento';
    if (state.modelo === 'acordo_execucao') fase = 'execucao';
    else if (state.modelo === 'acordo_conhecimento') fase = 'conhecimento';

    const roles = getGroupRoleTerms(fase, ativos, passivos);
    const blocks = [];

    // 1. Cabeçalho com data atual do sistema e espaço inquebrável (às\u00A008h45min)
    blocks.push(
      `Data inicial: ${today.extenso} às${NBSP}${timeRange.inicial}              Data final: ${today.extenso} às${NBSP}${timeRange.final}`
    );

    // 2. Abertura I - AUDIÊNCIA
    const conducao = buildConducaoClause(team);
    blocks.push(
      `**I - AUDIÊNCIA:** Sessão de conciliação realizada em ${today.extenso} às${NBSP}${timeRange.inicial}, no CEJUSC Empresarial, localizado na Sede do SEBRAE-AP, pelo aplicativo ZOOM, conforme Ato Conjunto 614/2021. A sessão foi conduzida ${conducao}.`
    );

    // 3. Qualificação de todos os Polos Ativos (anexa requerimento no último polo ativo presente)
    let lastPresentAtivoIdx = -1;
    ativos.forEach((a, idx) => {
      if (a.presente || (!a.presente && a.ausenciaMotivo === 'so_advogado')) {
        lastPresentAtivoIdx = idx;
      }
    });
    ativos.forEach((a, idx) => {
      blocks.push(buildAtivoParagraph(a, fase, state, roles, idx === lastPresentAtivoIdx));
    });

    // 4. Qualificação de todos os Polos Passivos
    passivos.forEach(p => {
      blocks.push(buildPassivoParagraph(p, fase, state));
    });

    // 5. Ouvinte(s) (Acadêmico de Direito), se ativado — um parágrafo por acadêmico
    const ouvinteBlocks = buildOuvinteParagraphs(state.ouvinte);
    ouvinteBlocks.forEach(b => blocks.push(b));

    // 6. Desfecho / Decisão Judicial
    const decisionBlocks = buildDecisionBlocks(state, roles, team, ativos, passivos);
    decisionBlocks.forEach(b => blocks.push(b));

    // 7. Cláusula final Art. 24 Res. 1074/2016-TJAP em negrito SOMENTE quando houver parte presente
    const presentCount = countPresentParties(ativos, passivos);
    if (presentCount > 0) {
      const ordem = team.juizGenero === 'M' ? 'De ordem do MM. Juiz' : 'De ordem da MMª Juíza';
      if (presentCount === 1) {
        blocks.push(
          `**${ordem}, registro que a pessoa acima consignada foi dispensada da assinatura do termo, em observância ao disposto no art. 24 da Resolução 1074/2016-TJAP, após ter lido e concordado com todos os termos.**`
        );
      } else {
        blocks.push(
          `**${ordem}, registro que as pessoas acima consignadas foram dispensadas da assinatura do termo, em observância ao disposto no art. 24 da Resolução 1074/2016-TJAP, após terem lido e concordado com todos os termos.**`
        );
      }
    }

    // Garantia estrita final: nunca retornar [PLACEHOLDERS] nem referências [1]
    const markdown = U.stripCitationsAndArtifacts(blocks.join('\n\n'));
    const audit = auditGeneratedTerm(markdown);

    return {
      text: markdown,
      html: U.markdownBoldToHtml(markdown),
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
