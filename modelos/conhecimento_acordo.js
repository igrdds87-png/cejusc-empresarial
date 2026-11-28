/* ==========================================================================
   modelos/conhecimento_acordo.js — Acordo (Fase de Conhecimento)
   Homologação com extinção do mérito (art. 487, III, b, CPC c/c art. 22, Lei 9.099/95)
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'acordo_conhecimento',
    titulo: 'Acordo — Conhecimento',
    subtitulo: 'Homologação com extinção (art. 487, III, b, CPC c/c art. 22, Lei 9.099/95)',
    tipoDecisao: 'SENTENÇA',
    fase: 'conhecimento',

    gerar(ctx) {
      const clausulas = global.CejuscModelos.buildClausulasAcordo(ctx);

      return [
        clausulas,
        `**Em seguida, ${ctx.juizTrans} proferiu a seguinte SENTENÇA:**`,
        "Homologo, para que surta seus jurídicos e legais efeitos, o Acordo celebrado entre as partes, " +
        "extinguindo o feito com resolução do mérito, nos termos do art. 487, inciso III, alínea 'b', " +
        "do CPC c/c o art. 22 da Lei nº 9.099/1995. Dou esta por publicada em audiência e as presentes intimadas. Arquive-se."
      ];
    }
  });
})(window);
