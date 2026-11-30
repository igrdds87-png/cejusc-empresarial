/* ==========================================================================
   modelos/consulta_secretaria.js — Consulta à Secretaria
   Devolução de Mandado sem Retorno (ID) ou Carta Precatória (ID)
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'consulta_secretaria',
    categoria: '3. Citação, Redesignação e Pesquisa de Endereço',
    titulo: 'Consulta à Secretaria (Mandado sem Retorno / Carta Precatória)',
    subtitulo: 'Solicitação de devolução de mandado expedido ou informações de Carta Precatória',
    tipoDecisao: 'DESPACHO',
    fase: null,

    manifestacaoAtivo(ctx) {
      const { v, roles } = ctx;
      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || '').trim();
        return precId
          ? `requerendo consulta à Secretaria para obter informações sobre o cumprimento da Carta Precatória distribuída no ID ${precId}`
          : 'requerendo consulta à Secretaria para obter informações sobre o cumprimento da Carta Precatória junto ao Juízo deprecado';
      }

      return (
        `requerendo consulta à Secretaria acerca do cumprimento do mandado de citação/intimação e, ` +
        `caso ${roles.passivoArtigo} tenha sido devidamente ${roles.gP === 'o' ? 'citado' : 'citada'}, ` +
        `requer a decretação da revelia e o julgamento antecipado da lide; contudo, caso não tenha sido realizada a citação, ` +
        `requer o prazo de 05 (cinco) dias para apresentar endereço atualizado`
      );
    },

    gerar(ctx) {
      const { v, roles, juizTrans, firstPassivoCert, intimeAtivo, verboIndique } = ctx;
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];

      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || '').trim();
        const idRef = precId ? ` no ID ${precId}` : ' junto ao Juízo deprecado';

        blocks.push(`Consulte a Secretaria informações acerca do cumprimento da Carta Precatória${idRef}. Após, conclusos.`);
        return blocks;
      }

      const mandadoId = String(v.consultaMandadoId || firstPassivoCert || '').trim();
      if (mandadoId) {
        blocks.push(`Solicite à Secretaria a devolução do mandado de citação/intimação expedido no ID ${mandadoId}. Após, conclusos.`);
      } else {
        blocks.push(
          `Certifique a Secretaria acerca do cumprimento do mandado de citação/intimação expedido em desfavor ${roles.doPassivo}. ` +
          `Restando positiva a diligência, conclusos para sentença com apreciação do pedido de revelia. ` +
          `Caso negativa a diligência, ${intimeAtivo} para que, no prazo de 05 (cinco) dias, ${verboIndique} ` +
          `novo endereço para citação, sob pena de extinção do feito sem resolução do mérito.`
        );
      }

      return blocks;
    }
  });
})(window);
