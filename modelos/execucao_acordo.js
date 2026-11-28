/* ==========================================================================
   modelos/execucao_acordo.js — Acordo (Fase de Execução)
   Homologação com arquivamento independente de intimação
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'acordo_execucao',
    titulo: 'Acordo — Execução',
    subtitulo: 'Homologação com arquivamento independente de intimação',
    tipoDecisao: 'SENTENÇA',
    fase: 'execucao',

    gerar(ctx) {
      const { roles, juizTrans } = ctx;
      const clausulas = global.CejuscModelos.buildClausulasAcordo(ctx);

      const exeqDestino = roles.pluralAtivo
        ? (roles.gA === 'o' ? 'aos Exequentes' : 'às Exequentes')
        : (roles.gA === 'o' ? 'ao Exequente' : 'à Exequente');

      return [
        clausulas,
        `**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`,
        `Homologo, para que surta seus jurídicos e legais efeitos, o Acordo celebrado entre as partes. ` +
        `Considerando que o cumprimento do acordo ocorrerá por pagamento diretamente ${exeqDestino}, ` +
        `arquivem-se os autos, independente de intimação.`
      ];
    }
  });
})(window);
