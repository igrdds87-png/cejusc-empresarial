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
      const sujeito = roles.ativoArtigo.charAt(0).toUpperCase() + roles.ativoArtigo.slice(1);
      const pl = roles.pluralAtivo;
      const informou = pl ? 'informaram' : 'informou';
      const requereu = pl ? 'requereram' : 'requereu';
      const peticionou = pl ? 'peticionaram' : 'peticionou';

      if (tipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        return `requerendo o prazo de ${U.formatQuantidadeExtenso(dias, 'dia', 'dias', false)} para indicação de novo endereço ${roles.doPassivo}${cond}`;
      }

      const end = String(v.redesigEndereco || '').trim().replace(/[.;,\s]+$/, '');
      const petId = String(v.redesigPetId || v.desfechoPetId || '').trim();

      if (tipo === 'fora_horario') {
        const endRef = end ? ` (${end})` : '';
        return (
          `requerendo a renovação do mandado de citação no endereço anteriormente indicado${endRef}, ` +
          `solicitando que a diligência seja realizada fora do horário previsto em lei${cond}`
        );
      }

      if (tipo === 'whatsapp') {
        const passivosList = Array.isArray(ctx.passivos) ? ctx.passivos : [];
        const whatsMap = (v.redesigWhatsapps && typeof v.redesigWhatsapps === 'object') ? v.redesigWhatsapps : {};
        const itens = [];
        if (passivosList.length >= 2) {
          passivosList.forEach((p, idx) => {
            const tel = String(whatsMap[idx] || '').trim();
            if (tel) {
              const nome = String(p.nome || '').trim().toUpperCase() || `${p.genero === 'o' ? 'REQUERIDO' : 'REQUERIDA'} ${idx + 1}`;
              itens.push(`de ${nome} pelo telefone ${tel}`);
            }
          });
          if (itens.length > 0) {
            const listaStr = itens.length > 1
              ? `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
              : itens[0];
            return `${sujeito} ${informou} ${itens.length > 1 ? 'novos contatos telefônicos' : 'novo contato telefônico'} e ${requereu} a citação/intimação via WhatsApp ${listaStr}${cond}.`;
          }
        } else {
          const tel1 = String(v.redesigWhatsapp || '').trim();
          const tel2 = String(v.redesigWhatsapp2 || '').trim();
          const nome1 = String((passivosList[0] && passivosList[0].nome) || '').trim().toUpperCase();
          const tels = [tel1, tel2].filter(Boolean);
          if (tels.length > 0) {
            const alvoStr = nome1 ? `de ${nome1}` : roles.doPassivo;
            const telStr = tels.length > 1 ? `pelos telefones ${tels[0]} e ${tels[1]}` : `pelo telefone ${tels[0]}`;
            return `${sujeito} ${informou} ${tels.length > 1 ? 'novos contatos telefônicos' : 'novo contato telefônico'} e ${requereu} a citação/intimação via WhatsApp ${alvoStr} ${telStr}${cond}.`;
          }
        }
        return `${sujeito} ${requereu} a citação/intimação via WhatsApp ${roles.doPassivo}${end ? ` e no endereço atualizado: ${end}` : ''}${cond}.`;
      }

      if (petId && end) {
        return `${sujeito} ${peticionou} no ID ${petId}, requerendo a citação/intimação no endereço atualizado ${roles.doPassivo}: ${end}${cond}.`;
      }
      if (end) {
        return `${sujeito} ${informou} novo endereço e ${requereu} a citação/intimação no endereço atualizado ${roles.doPassivo}: ${end}${cond}.`;
      }
      if (petId) {
        return `${sujeito} ${peticionou} no ID ${petId}, requerendo a citação/intimação no endereço atualizado ${roles.doPassivo} indicado nos autos${cond}.`;
      }
      return `${sujeito} ${requereu} a redesignação da audiência de conciliação e a citação/intimação no endereço atualizado ${roles.doPassivo} indicado nos autos${cond}.`;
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
          `${prefixo} ${roles.aoAtivo} para ${roles.pluralAtivo ? 'indicarem' : 'indicar'} novo endereço ${alvoRef}${nomeParte}, ` +
          `sob pena de extinção do feito em relação a ${pronome}, nos termos do art. 20, § 4º, ` +
          `da Resolução nº 001/96 do Conselho Superior dos Juizados Especiais do TJAP. ` +
          `Saem os presentes intimados. Após, conclusos.`
        );
        return blocks;
      }

      const end = String(v.redesigEndereco || '').trim().replace(/[.;,\s]+$/, '');
      const refId = String(v.redesigPetId || v.desfechoPetId || firstPassivoCert || '').trim();
      const intimeVerbo = roles.pluralAtivo ? 'INTIMEM-SE' : 'INTIME-SE';
      const intimeLinha = temAdvAtivo
        ? `${intimeVerbo} ${roles.ativoArtigo} por meio ${advRefAtivo}.`
        : `${intimeVerbo} ${roles.ativoArtigo}.`;

      const defiro = ctx.hasPrazoDocAtivo ? '' : 'Defiro o pedido. ';
      blocks.push(`${defiro}Designe-se data para audiência de Conciliação, constando data e link para acesso à audiência.`);
      blocks.push(intimeLinha);

      if (tipo === 'fora_horario') {
        const endClause = end
          ? `, observando-se o endereço: ${end}`
          : ' no endereço anteriormente indicado nos autos';
        blocks.push(
          `EXPEÇA-SE mandado de citação/intimação para ${roles.passivoArtigo}${endClause}, ` +
          `ficando o Oficial de Justiça, desde já, autorizado a proceder fora dos horários previstos em lei, ` +
          `nos termos do art. 212, § 2º, do CPC.`
        );
        return blocks;
      }

      if (tipo === 'whatsapp') {
        const passivosList = Array.isArray(ctx.passivos) ? ctx.passivos : [];
        const whatsMap = (v.redesigWhatsapps && typeof v.redesigWhatsapps === 'object') ? v.redesigWhatsapps : {};
        const partesDesp = [];
        if (passivosList.length >= 2) {
          passivosList.forEach((p, idx) => {
            const tel = String(whatsMap[idx] || '').trim();
            if (tel) {
              const nome = String(p.nome || '').trim().toUpperCase() || `${p.genero === 'o' ? 'REQUERIDO' : 'REQUERIDA'} ${idx + 1}`;
              partesDesp.push(`de ${nome}, no telefone ${tel}`);
            }
          });
          if (partesDesp.length > 0) {
            const listaDesp = partesDesp.length > 1
              ? `${partesDesp.slice(0, -1).join(', ')}, e ${partesDesp[partesDesp.length - 1]}`
              : partesDesp[0];
            blocks.push(
              `EXPEÇA-SE mandado de citação/intimação via WhatsApp em desfavor ${listaDesp}, constando data e link para acesso à audiência.`
            );
            return blocks;
          }
        } else {
          const tel1 = String(v.redesigWhatsapp || '').trim();
          const tel2 = String(v.redesigWhatsapp2 || '').trim();
          const nome1 = String((passivosList[0] && passivosList[0].nome) || '').trim().toUpperCase();
          const tels = [tel1, tel2].filter(Boolean);
          if (tels.length > 0) {
            const alvoDesp = nome1 ? `de ${nome1}` : roles.doPassivo;
            const telDesp = tels.length > 1 ? `nos telefones ${tels[0]} e ${tels[1]}` : `no telefone ${tels[0]}`;
            blocks.push(
              `EXPEÇA-SE mandado de citação/intimação via WhatsApp em desfavor ${alvoDesp}, ${telDesp}, constando data e link para acesso à audiência.`
            );
            return blocks;
          }
        }
        blocks.push(
          `EXPEÇA-SE mandado de citação/intimação via WhatsApp em desfavor ${roles.doPassivo}, constando data e link para acesso à audiência.`
        );
        return blocks;
      }

      let expedLine = `EXPEÇA-SE mandado de citação/intimação para ${roles.passivoArtigo} no endereço`;
      if (end) expedLine += `${refId ? `, conforme ID ${refId}` : ''}, qual seja: ${end}.`;
      else expedLine += ` indicado nos autos${refId ? `, conforme ID ${refId}` : ''}.`;
      blocks.push(expedLine);

      return blocks;
    }
  });
})(window);
