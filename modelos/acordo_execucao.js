/* ==========================================================================
   modelos/acordo_execucao.js — Acordo (Rito de Execução)
   Homologação com arquivamento independentemente de intimação
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'acordo_execucao',
    rito: 'execucao',
    categoria: '1. Acordo (Execução)',
    titulo: 'Acordo — Execução',
    subtitulo: 'Homologação com arquivamento independentemente de intimação',
    tipoDecisao: 'SENTENÇA',

    gerar(ctx) {
      const { roles, juizTrans } = ctx;
      const clausulas = global.CejuscModelos.buildClausulasAcordo(ctx);

      // O prazo para carta de preposição/procuração é inserido pelo motor
      // (manual_prompt.js) logo após "Em seguida"; não repetir aqui.
      return [
        clausulas,
        `Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:`,
        `Homologo, por Sentença, o acordo celebrado entre as partes, para que surta seus jurídicos e legais efeitos. ` +
        `Considerando que o cumprimento do acordo ocorrerá por pagamento diretamente ${roles.aoAtivo}, ` +
        `arquivem-se os autos, independentemente de intimação.`
      ];
    }
  });
})(window);
