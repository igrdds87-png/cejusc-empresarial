/* ==========================================================================
   modelos/acordo_execucao.js — Acordo (Rito de Execução)
   Homologação com arquivamento independente de intimação
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'acordo_execucao',
    rito: 'execucao',
    categoria: '1. Acordo (Execução)',
    titulo: 'Acordo — Execução',
    subtitulo: 'Homologação com arquivamento independente de intimação',
    tipoDecisao: 'SENTENÇA',

    gerar(ctx) {
      const { roles, juizTrans } = ctx;
      const clausulas = global.CejuscModelos.buildClausulasAcordo(ctx);

      const exeqDestino = roles.pluralAtivo
        ? (roles.gA === 'o' ? 'aos Exequentes' : 'às Exequentes')
        : (roles.gA === 'o' ? 'ao Exequente' : 'à Exequente');

      const blocks = [
        clausulas,
        `Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:`
      ];

      const ativoSemCarta = (ctx.ativos || []).find(
        a => a.presente && a.prepostoTipo !== 'nao' && a.prepostoQualidade !== 'proprietario' && a.cartaTipo === 'prazo'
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
        `Homologo, por Sentença, o acordo celebrado entre as partes, para que surta seus jurídicos e legais efeitos. ` +
        `Considerando que o cumprimento do acordo ocorrerá por pagamento diretamente ${exeqDestino}, ` +
        `arquivem-se os autos, independente de intimação.`
      );

      return blocks;
    }
  });
})(window);
