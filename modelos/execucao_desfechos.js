/* ==========================================================================
   modelos/execucao_desfechos.js — Modelos Exclusivos do Rito de Execução
   (Infrutífera, Redesignação/Mandado, Consulta à Secretaria, Pesquisa de
   Endereço, Extinção por Ausência e Suspensão/Arquivamento na Execução)
   ========================================================================== */

(function (global) {
  'use strict';

  // Endereço digitado sem a pontuação final (evita ".." e ".," no texto)
  function limparEndereco(valor) {
    return String(valor || '').trim().replace(/[\s.;,]+$/, '');
  }

  // Números de WhatsApp informados: por executado (2 ou mais no polo passivo)
  // ou até dois números do único executado.
  function montarWhatsapp(ctx) {
    const { v } = ctx;
    const passivos = Array.isArray(ctx.passivos) ? ctx.passivos : [];
    let itens = [];
    if (passivos.length >= 2) {
      const mapa = v.redesigWhatsapps || {};
      passivos.forEach((p, idx) => {
        const tel = String(mapa[idx] || '').trim();
        const nome = String(p.nome || '').trim().toUpperCase() || `Executado ${idx + 1}`;
        if (tel) itens.push(`pelo número ${tel}, de ${nome}`);
      });
      return itens.join(', e ');
    }
    itens = [v.redesigWhatsapp, v.redesigWhatsapp2].map(t => String(t || '').trim()).filter(Boolean);
    if (!itens.length) return '';
    return itens.length > 1 ? `pelos números ${itens[0]} e ${itens[1]}` : `pelo número ${itens[0]}`;
  }

  // 1. Execução Infrutífera (Sem Acordo — Prosseguimento da Execução)
  global.CejuscModelos.register({
    id: 'execucao_infrutifera',
    rito: 'execucao',
    categoria: '2. Sem Acordo (Execução)',
    titulo: 'Execução Infrutífera — Prosseguimento na Vara de Origem',
    subtitulo: 'Sem composição amigável na execução — devolução para regular prosseguimento executivo',
    tipoDecisao: 'DESPACHO',

    gerar(ctx) {
      const { v, juizTrans } = ctx;
      const obs = String(v.infrutiferaObs || '').trim();
      const intro = obs
        ? `As partes não chegaram a uma composição amigável na presente execução. ${obs.endsWith('.') ? obs : obs + '.'}`
        : 'As partes não chegaram a uma composição amigável, requerendo o regular prosseguimento da execução.';

      return [
        intro,
        `Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`,
        'Tendo em vista que não houve acordo entre as partes, devolvam-se os autos à Vara de origem ' +
        'para regular prosseguimento da execução, oportunidade em que as partes serão devidamente intimadas.'
      ];
    }
  });

  // 2. Execução — Redesignação / Renovação de Mandado
  global.CejuscModelos.register({
    id: 'execucao_redesignacao',
    rito: 'execucao',
    categoria: '3. Citação, Intimação e Pesquisa (Execução)',
    titulo: 'Execução — Redesignação / Renovação de Mandado',
    subtitulo: 'Nova data com mandado no endereço atualizado, WhatsApp, art. 212 CPC ou prazo',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { U, v, roles } = ctx;
      const tipo = v.redesigTipo || 'endereco_informado';
      const cond = global.CejuscModelos.buildRequerimentoCondicional(ctx);

      if (tipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        return `requerendo o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para indicação de novo endereço ${roles.doPassivo}${cond}`;
      }

      const end = limparEndereco(v.redesigEndereco);

      if (tipo === 'fora_horario') {
        return `requerendo a renovação do mandado de citação/intimação na execução fora do horário previsto em lei${end ? ` (${end})` : ''}${cond}`;
      }
      if (tipo === 'whatsapp') {
        const zap = montarWhatsapp(ctx);
        return `requerendo a renovação do mandado de citação/intimação para ${roles.passivoArtigo}${end ? ` no endereço ${end}` : ''}${zap ? `, com autorização via WhatsApp, ${zap}` : ', com autorização via WhatsApp'}${cond}`;
      }
      return `requerendo a redesignação da sessão de conciliação e a expedição de novo mandado para ${roles.passivoArtigo}${end ? ` no endereço: ${end}` : ''}${cond}`;
    },

    gerar(ctx) {
      const {
        U, v, roles, juizTrans, firstPassivoCert,
        temAdvAtivo, advRefAtivo, porMeioAdv, intimeAtivo, verboIndique, hasPrazoDocAtivo
      } = ctx;

      const tipo = v.redesigTipo || 'endereco_informado';
      const blocks = [`Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`];

      if (tipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);
        blocks.push(
          `Considerando a certidão negativa nos autos da execução, ${intimeAtivo}${porMeioAdv} para que, ` +
          `no prazo de ${prazoStr}, ${verboIndique} novo endereço ${roles.doPassivo}, sob pena de extinção da execução.`
        );
        return blocks;
      }

      const end = limparEndereco(v.redesigEndereco);
      const refId = String(v.redesigPetId || v.desfechoPetId || firstPassivoCert || '').trim();
      const intimeVerbo = roles.pluralAtivo ? 'INTIMEM-SE' : 'INTIME-SE';
      const intimeLinha = temAdvAtivo
        ? `${intimeVerbo} ${roles.ativoArtigo} por meio ${advRefAtivo}.`
        : `${intimeVerbo} ${roles.ativoArtigo}.`;

      // Com prazo de documento, o motor já abre o despacho com "Defiro os pedidos."
      const defiro = hasPrazoDocAtivo ? '' : 'Defiro o pedido. ';
      blocks.push(`${defiro}Designe-se nova data para audiência de Conciliação na execução, constando data e link para acesso.`);
      blocks.push(intimeLinha);

      if (tipo === 'fora_horario') {
        blocks.push(
          `EXPEÇA-SE mandado de citação/intimação para ${roles.passivoArtigo}${end ? `, no endereço: ${end}` : ' no endereço indicado nos autos'}, ` +
          `ficando o Oficial de Justiça autorizado a proceder fora dos horários previstos em lei, nos termos do art. 212, § 2º do CPC.`
        );
        return blocks;
      }

      let expedLine = `EXPEÇA-SE mandado de citação/intimação para ${roles.passivoArtigo} no endereço`;
      if (end) expedLine += `${refId ? `, conforme ID ${refId}` : ''}, qual seja: ${end}.`;
      else expedLine += ` indicado nos autos${refId ? `, conforme ID ${refId}` : ''}.`;
      blocks.push(expedLine);

      if (tipo === 'whatsapp') {
        const zap = montarWhatsapp(ctx);
        blocks.push(
          `Fica autorizado o Oficial de Justiça a proceder à intimação ${roles.doPassivo} via WhatsApp${zap ? `, ${zap},` : ''} ` +
          `mediante confirmação de identidade e ciência do mandado, juntando os comprovantes aos autos.`
        );
      }

      return blocks;
    }
  });

  // 3. Execução — Consulta à Secretaria (Mandado / Carta Precatória)
  global.CejuscModelos.register({
    id: 'execucao_consulta_secretaria',
    rito: 'execucao',
    categoria: '3. Citação, Intimação e Pesquisa (Execução)',
    titulo: 'Execução — Consulta à Secretaria (Mandado / Carta Precatória)',
    subtitulo: 'Consulta de cumprimento de mandado ou Carta Precatória com requerimentos condicionais',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { v, firstPassivoCert } = ctx;
      const cond = global.CejuscModelos.buildRequerimentoCondicional(ctx);

      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || firstPassivoCert || '').trim();
        const base = precId
          ? `requerendo consulta à Secretaria acerca do cumprimento da Carta Precatória distribuída no ID ${precId}`
          : 'requerendo consulta à Secretaria acerca do cumprimento da Carta Precatória junto ao Juízo deprecado';
        return base + cond;
      }

      const mandId = String(v.consultaMandadoId || firstPassivoCert || '').trim();
      const base = mandId
        ? `requerendo consulta à Secretaria acerca do cumprimento do mandado expedido no ID ${mandId}`
        : 'requerendo consulta à Secretaria acerca do cumprimento do mandado de citação/intimação na execução';
      return base + cond;
    },

    gerar(ctx) {
      const { v, juizTrans, firstPassivoCert } = ctx;
      const blocks = [`Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`];

      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || firstPassivoCert || '').trim();
        blocks.push(`Consulte a Secretaria informações acerca do cumprimento da Carta Precatória${precId ? ` no ID ${precId}` : ' junto ao Juízo deprecado'}. Após, conclusos.`);
        return blocks;
      }

      const mandId = String(v.consultaMandadoId || firstPassivoCert || '').trim();
      blocks.push(
        mandId
          ? `Solicite-se à Secretaria a devolução do mandado expedido no ID ${mandId}. Após, conclusos para regular prosseguimento da execução.`
          : 'Certifique a Secretaria acerca do cumprimento do mandado expedido na execução. Após, conclusos.'
      );
      return blocks;
    }
  });

  // 4. Execução — Pesquisa de Endereço / Bens (SISBAJUD e INFOJUD)
  global.CejuscModelos.register({
    id: 'execucao_pesquisa_endereco',
    rito: 'execucao',
    categoria: '3. Citação, Intimação e Pesquisa (Execução)',
    titulo: 'Execução — Pesquisa de Endereço (SISBAJUD e INFOJUD)',
    subtitulo: 'Deferimento de pesquisa via sistemas conveniados na fase de execução',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { v, roles } = ctx;
      const petId = String(v.desfechoPetId || v.pesquisaPetId || '').trim();
      const sis = String(v.pesquisaSistemas || 'SISBAJUD e INFOJUD').trim();
      const sisClause = sis ? `nos sistemas conveniados (${sis})` : 'nos sistemas conveniados';
      if (petId) {
        return `A parte exequente peticionou no ID ${petId}, requerendo a pesquisa de endereço ${roles.doPassivo} ${sisClause}.`;
      }
      return `A parte exequente requereu a pesquisa de endereço ${roles.doPassivo} ${sisClause}.`;
    },

    gerar(ctx) {
      const { v, roles, juizTrans, temAdvAtivo, advRefAtivo, intimeAtivo, hasPrazoDocAtivo } = ctx;
      const sistemas = String(v.pesquisaSistemas || 'SISBAJUD e INFOJUD').trim();
      const porAdv = temAdvAtivo ? `, por meio ${advRefAtivo},` : '';

      return [
        `Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`,
        `${hasPrazoDocAtivo ? '' : 'Defiro o pedido. '}Proceda-se à pesquisa de endereço ${roles.doPassivo} via ${sistemas}.`,
        `1) Localizado novo endereço, designe-se nova data de conciliação na execução, intimando-se as partes.`,
        `2) Caso não haja novo endereço, ${intimeAtivo}${porAdv} para ${roles.pluralAtivo ? 'manifestarem-se' : 'manifestar-se'} no prazo de 15 (quinze) dias sobre o prosseguimento da execução, sob pena de extinção.`
      ];
    }
  });

  // 5. Execução — Extinção por Ausência Injustificada da Parte Exequente
  global.CejuscModelos.register({
    id: 'execucao_extincao',
    rito: 'execucao',
    categoria: '4. Extinção e Suspensão (Execução)',
    titulo: 'Execução — Extinção por Ausência da Parte Exequente (Art. 51, I)',
    subtitulo: 'Extinção da execução sem resolução do mérito por ausência injustificada',
    tipoDecisao: 'SENTENÇA',

    gerar(ctx) {
      const { roles, juizTrans } = ctx;
      return [
        `Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:`,
        `Em face da ausência injustificada ${roles.doAtivo} na audiência designada e com fundamento no artigo 51, inciso I, ` +
        `da Lei nº 9.099/95, JULGO EXTINTA a presente execução. Dou esta Sentença por publicada em audiência. Arquive-se, independentemente de intimação.`
      ];
    }
  });

  // 6. Execução — Suspensão / Arquivamento Provisório
  global.CejuscModelos.register({
    id: 'execucao_suspensao',
    rito: 'execucao',
    categoria: '4. Extinção e Suspensão (Execução)',
    titulo: 'Execução — Suspensão / Arquivamento Provisório',
    subtitulo: 'Remessa ao arquivo provisório com possibilidade de desarquivamento na execução',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { U, v } = ctx;
      const dias = parseInt(v.suspensaoPrazoDias, 10) || 30;
      return `requerendo a suspensão da execução pelo prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)}`;
    },

    gerar(ctx) {
      const { U, v, roles, juizTrans } = ctx;
      const dias = parseInt(v.suspensaoPrazoDias, 10) || 30;
      const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);

      return [
        `Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`,
        `Tendo em vista o requerimento ${roles.doAtivo} de suspensão da execução pelo prazo de ${prazoStr}, ` +
        `remetam-se os autos ao arquivo provisório, podendo ${roles.ativoArtigo} requerer o desarquivamento ` +
        `assim que ${roles.pluralAtivo ? 'localizarem' : 'localizar'} endereço ou bens passíveis de penhora ${roles.doPassivo}.`
      ];
    }
  });
})(window);
