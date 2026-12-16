/* ==========================================================================
   modelos/redesignacao_citacao.js — Redesignação / Renovação de Mandado
   Rito de Conhecimento
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'redesignacao_novo_endereco',
    rito: 'conhecimento',
    categoria: '3. Citação, Redesignação e Pesquisa de Endereço',
    titulo: 'Redesignação / Renovação de Mandado (Novo Endereço, WhatsApp ou Art. 212 CPC)',
    subtitulo: 'Nova data pela Secretaria com mandado padrão, WhatsApp, fora do horário legal ou prazo',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { U, v, roles } = ctx;
      const tipo = v.redesigTipo || 'endereco_informado';
      const cond = global.CejuscModelos.buildRequerimentoCondicional(ctx);

      if (tipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        return `requerendo o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para indicação de novo endereço ${roles.doPassivo}${cond}`;
      }

      const end = String(v.redesigEndereco || '').trim();
      const petId = String(v.redesigPetId || '').trim();
      const zap = String(v.redesigWhatsapp || '').trim();

      if (tipo === 'fora_horario') {
        const endRef = end ? ` (${end})` : '';
        return (
          `requerendo a renovação do mandado de citação no endereço anteriormente indicado${endRef}, ` +
          `solicitando que a diligência seja realizada fora do horário previsto em lei${cond}`
        );
      }

      if (tipo === 'whatsapp') {
        let txt = `requerendo a renovação do mandado de citação para ${roles.passivoArtigo}`;
        if (end) txt += ` no endereço atualizado: ${end}`;
        if (zap) txt += `, e informando o contato para tentativa de citação eletrônica via WhatsApp: ${zap}`;
        else txt += ', requerendo ainda autorização para citação eletrônica via WhatsApp';
        return txt + cond;
      }

      if (petId && end) {
        return `A parte requerente peticionou no ID ${petId}, requerendo a citação/intimação no endereço atualizado ${roles.doPassivo}: ${end}${cond}.`;
      }
      if (end) {
        return `A parte requerente informou novo endereço e requereu a citação/intimação no endereço atualizado ${roles.doPassivo}: ${end}${cond}.`;
      }
      if (petId) {
        return `A parte requerente peticionou no ID ${petId}, requerendo a citação/intimação no endereço atualizado ${roles.doPassivo} indicado nos autos${cond}.`;
      }
      return `A parte requerente requereu a redesignação da audiência de conciliação e a citação/intimação no endereço atualizado ${roles.doPassivo} indicado nos autos${cond}.`;
    },

    gerar(ctx) {
      const {
        U, v, roles, juizTrans, firstPassivoCert,
        temAdvAtivo, advRefAtivo, porMeioAdv,
        intimeAtivo, verboIndique
      } = ctx;

      const tipo = v.redesigTipo || 'endereco_informado';
      const blocks = [`Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`];

      if (tipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);
        const passivosList = Array.isArray(ctx.passivos) ? ctx.passivos : [];
        const naoCitados = passivosList.filter(p => !p.presente);
        const alvos = naoCitados.length > 0 ? naoCitados : passivosList;
        const nomes = alvos.map(p => String(p.nome || '').trim().toUpperCase()).filter(Boolean);
        const nomesStr = nomes.length > 1
          ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
          : (nomes[0] || '');

        const prefixo = ctx.hasPrazoDocAtivo
          ? `Concedo, ainda, o prazo de ${prazoStr}`
          : `Defiro o pedido. Concedo o prazo de ${prazoStr}`;

        let alvoRef = roles.doPassivo;
        let pronome = 'ele';
        if (alvos.length > 1) {
          const allFem = alvos.every(p => p.genero === 'a');
          alvoRef = allFem ? 'das Requeridas' : 'dos Requeridos';
          pronome = allFem ? 'elas' : 'eles';
        } else if (alvos.length === 1) {
          const isFem = alvos[0].genero === 'a';
          alvoRef = isFem ? 'da Requerida' : 'do Requerido';
          pronome = isFem ? 'ela' : 'ele';
        }

        const nomeParte = nomesStr ? ` ${nomesStr}` : '';
        blocks.push(
          `${prefixo} ${roles.aoAtivo} para indicar novo endereço ${alvoRef}${nomeParte}, ` +
          `sob pena de extinção do feito em relação a ${pronome}, nos termos do art. 20, § 4º, ` +
          `da Resolução 001/96 do Conselho Superior dos Juizados Especiais do TJAP. ` +
          `Saem os presentes intimados. Após, conclusos.`
        );
        return blocks;
      }

      const end = String(v.redesigEndereco || '').trim();
      const refId = String(v.redesigPetId || firstPassivoCert || '').trim();
      const intimeLinha = temAdvAtivo
        ? `INTIME-SE ${roles.ativoArtigo} por meio ${advRefAtivo}.`
        : `INTIME-SE ${roles.ativoArtigo}.`;

      blocks.push('Defiro o pedido. Designe-se data para audiência de Conciliação, constando data e link para acesso à audiência.');
      blocks.push(intimeLinha);

      if (tipo === 'fora_horario') {
        const endClause = end
          ? `, observando-se o endereço: ${end}`
          : ' no endereço anteriormente indicado nos autos';
        blocks.push(
          `EXPEÇA-SE mandado de citação/intimação para ${roles.passivoArtigo}${endClause}, ` +
          `ficando o Oficial de Justiça, desde já, autorizado a proceder fora dos horários previstos em lei, ` +
          `nos termos do art. 212, § 2º do CPC.`
        );
        return blocks;
      }

      let expedLine = `EXPEÇA-SE mandado de citação/intimação para ${roles.passivoArtigo} no endereço`;
      if (refId) expedLine += `, conforme ID ${refId}`;
      if (end) expedLine += `, qual seja: ${end}.`;
      else expedLine += ' indicado nos autos.';
      blocks.push(expedLine);

      if (tipo === 'whatsapp') {
        const zap = String(v.redesigWhatsapp || '').trim();
        const zapRef = zap ? `, pelo número ${zap},` : '';
        blocks.push(
          `Fica autorizado o Oficial de Justiça a proceder a citação/intimação ${roles.doPassivo} via WhatsApp${zapRef} ` +
          `mediante confirmação de sua identidade e ciência do mandado, devendo certificar o cumprimento ` +
          `e juntar os respectivos comprovantes aos autos.`
        );
      }

      return blocks;
    }
  });
})(window);
