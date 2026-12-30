/* ==========================================================================
   modelos/revelia_art20.js — Revelia (Art. 20 da Lei nº 9.099/95)
   Rito de Conhecimento — com suporte aos Blocos de Requerimentos Condicionais
   ========================================================================== */

(function (global) {
  'use strict';

  // Mesmo critério do app (getAtivoPrazoRepresentacao), para não duplicar o prazo
  function prazoJaPedido(ctx) {
    const ativos = ctx.ativos || [];
    if (ctx.v.reveliaPrazoDoc === 'carta_preposicao') {
      return ativos.some(a => a.presente && a.prepostoTipo && a.prepostoTipo !== 'nao' &&
        a.prepostoQualidade !== 'proprietario' && a.cartaTipo === 'prazo');
    }
    if (ctx.v.reveliaPrazoDoc === 'substabelecimento') {
      return ativos.some(a => (a.presente || a.ausenciaMotivo === 'so_advogado') && a.temAdv && a.advSituacao === 'prazo');
    }
    return false;
  }

  global.CejuscModelos.register({
    id: 'revelia_art20',
    rito: 'conhecimento',
    categoria: '4. Revelia e Extinção',
    titulo: 'Revelia — Art. 20 (Lei 9.099/95)',
    subtitulo: 'Decretação de revelia com conclusão para Sentença ou AIJ (+ opcional prazo de documento)',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { v, roles } = ctx;
      const cond = global.CejuscModelos.buildRequerimentoCondicional(ctx);
      const sujeito = roles.ativoArtigo.charAt(0).toUpperCase() + roles.ativoArtigo.slice(1);
      const pl = roles.pluralAtivo;
      // Prazo já pedido na ficha da parte autora não é repetido aqui
      const prazoDoc = prazoJaPedido(ctx) ? 'nao' : (v.reveliaPrazoDoc || 'nao');
      const docNome = prazoDoc === 'substabelecimento'
        ? 'substabelecimento'
        : (prazoDoc === 'carta_preposicao' ? 'Carta de Preposição' : '');
      const prefixoDoc = docNome
        ? `${sujeito} ${pl ? 'requereram' : 'requereu'} o prazo de 05 (cinco) dias para apresentação de ${docNome} nos autos e, em razão da ausência injustificada `
        : `${sujeito}, em razão da ausência injustificada `;
      const solicita = pl ? 'solicitam' : 'solicita';

      if (v.reveliaProvas === 'com_provas') {
        return (
          `${prefixoDoc}${roles.doPassivo}, ${solicita} a decretação da revelia, ` +
          `manifestando interesse na produção de provas${cond}`
        );
      }

      return (
        `${prefixoDoc}${roles.doPassivo}, ${solicita} a decretação da revelia ` +
        `e o julgamento antecipado da lide, tendo em vista que não ${pl ? 'possuem' : 'possui'} outras provas a produzir${cond}`
      );
    },

    gerar(ctx) {
      const { v, roles, juizTrans, firstPassivoCert } = ctx;

      const certId = String(v.reveliaCertId || firstPassivoCert || '').trim();
      const idRef = certId ? ` (ID ${certId})` : '';
      const cit = roles.pluralPassivo
        ? (roles.gP === 'o' ? 'citados/intimados' : 'citadas/intimadas')
        : (roles.gP === 'o' ? 'citado/intimado' : 'citada/intimada');
      const deixou = roles.pluralPassivo ? 'deixaram' : 'deixou';

      const blocks = [`Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`];

      const prazoDoc = prazoJaPedido(ctx) ? 'nao' : (v.reveliaPrazoDoc || 'nao');
      if (prazoDoc === 'substabelecimento' || prazoDoc === 'carta_preposicao') {
        blocks.push(global.CejuscModelos.buildPrazoDocumentoClause(ctx, prazoDoc, 5));
      }

      blocks.push(
        `Decreto a revelia ${roles.doPassivo}, tendo em vista que, devidamente ${cit}${idRef}, ` +
        `${deixou} de comparecer, injustificadamente, à presente audiência, expondo-se aos efeitos da revelia, ` +
        `nos termos do art. 20 da Lei nº 9.099/95.`
      );

      if (v.reveliaProvas === 'com_provas') {
        blocks.push(
          'Considerando o interesse na produção de provas, devolvam-se os autos à Vara de origem ' +
          'para designação de audiência de instrução e julgamento, oportunidade em que as partes serão intimadas.'
        );
      } else {
        blocks.push('Venham os autos conclusos para Sentença.');
      }

      return blocks;
    }
  });
})(window);
