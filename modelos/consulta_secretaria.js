/* ==========================================================================
   modelos/consulta_secretaria.js — Consulta à Secretaria
   Mandado pendente de devolução ou Carta Precatória pendente de cumprimento
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'consulta_secretaria',
    titulo: 'Consulta à Secretaria',
    subtitulo: 'Mandado pendente de devolução ou Carta Precatória',
    tipoDecisao: 'DESPACHO',
    fase: null,

    gerar(ctx) {
      const { v, roles, juizTrans, intimeAtivo, verboIndique } = ctx;
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];

      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || '').trim();
        const idRef = precId ? ` (ID ${precId})` : '';

        blocks.push(
          `Consulte a Secretaria acerca do cumprimento da Carta Precatória${idRef} junto ao Juízo deprecado. ` +
          `Após, venham-me os autos conclusos.`
        );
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
