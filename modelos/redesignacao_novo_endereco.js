/* ==========================================================================
   modelos/redesignacao_novo_endereco.js — Redesignação / Novo Endereço
   Nova data pela Secretaria com mandado no endereço indicado ou prazo para indicar
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'redesignacao_novo_endereco',
    titulo: 'Redesignação / Novo Endereço',
    subtitulo: 'Nova data pela Secretaria com mandado no endereço indicado ou prazo',
    tipoDecisao: 'DESPACHO',
    fase: null,

    gerar(ctx) {
      const {
        U, v, roles, juizTrans,
        temAdvAtivo, advRefAtivo, porMeioAdv,
        intimeAtivo, verboIndique
      } = ctx;

      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];

      if (v.redesigTipo === 'prazo_endereco') {
        const dias = parseInt(v.redesigPrazoDias, 10) || 5;
        const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);

        blocks.push(
          `Considerando a certidão negativa de citação/intimação, ${intimeAtivo}${porMeioAdv} para que, ` +
          `no prazo de ${prazoStr}, ${verboIndique} novo endereço para citação ${roles.doPassivo}, ` +
          `sob pena de extinção do feito sem resolução do mérito.`
        );
      } else {
        const end = String(v.redesigEndereco || '').trim();
        const endInfo = end ? ` (${end})` : '';
        const intAdv = temAdvAtivo ? ` por meio ${advRefAtivo}` : '';

        blocks.push(
          `Defiro o pedido. Redesigno a sessão de conciliação para nova data a ser designada pela Secretaria, ` +
          `expedindo-se mandado de citação/intimação para ${roles.passivoArtigo} no endereço indicado nos autos${endInfo}, ` +
          `intimando-se ${roles.ativoArtigo}${intAdv}.`
        );
      }

      return blocks;
    }
  });
})(window);
