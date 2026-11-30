/* ==========================================================================
   modelos/acordo_conhecimento.js — Acordo (Fase de Conhecimento)
   Homologação com extinção do mérito (art. 487, III, b, CPC c/c art. 22, Lei 9.099/95)
   Inclui automaticamente prazo para Carta de Preposição se pendente no Polo Ativo.
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'acordo_conhecimento',
    categoria: '1. Acordo (Homologação)',
    titulo: 'Acordo — Conhecimento',
    subtitulo: 'Homologação com extinção do mérito (art. 487, III, b, CPC c/c art. 22, Lei 9.099/95)',
    tipoDecisao: 'SENTENÇA',
    fase: 'conhecimento',

    gerar(ctx) {
      const clausulas = global.CejuscModelos.buildClausulasAcordo(ctx);
      const blocks = [
        clausulas,
        `**Em seguida, ${ctx.juizTrans} proferiu a seguinte SENTENÇA:**`
      ];

      // Se algum Polo Ativo compareceu com preposto sem Carta de Preposição (prazo p/ juntar)
      const ativoSemCarta = (ctx.ativos || []).find(
        a => a.presente && a.prepostoTipo !== 'nao' && a.cartaTipo === 'prazo'
      );
      if (ativoSemCarta) {
        blocks.push(
          global.CejuscModelos.buildPrazoDocumentoClause(
            ctx,
            'carta_preposicao',
            ativoSemCarta.cartaPrazoDias || 5
          )
        );
      }

      blocks.push(
        "Homologo, por Sentença, o acordo celebrado entre as partes, para que surta seus jurídicos e legais efeitos, " +
        "e extingo o feito com fulcro no art. 487, inciso III, alínea 'b', do Código de Processo Civil, " +
        "c/c o art. 22 da Lei nº 9.099/1995. Dou esta por publicada em audiência e as presentes intimadas. Arquive-se."
      );

      return blocks;
    }
  });
})(window);
