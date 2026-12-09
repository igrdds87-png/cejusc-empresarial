/* ==========================================================================
   modelos/consulta_secretaria.js — Consulta à Secretaria / Pendência Citatória
   Rito de Conhecimento — Mandado sem Retorno (ID) ou Carta Precatória (ID)
   Suporta Blocos de Requerimentos Condicionais (A e B) + pedido complementar.
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'consulta_secretaria',
    rito: 'conhecimento',
    categoria: '3. Citação, Redesignação e Pesquisa de Endereço',
    titulo: 'Consulta à Secretaria (Mandado sem Retorno / Carta Precatória)',
    subtitulo: 'Solicitação de devolução de mandado ou Carta Precatória com requerimentos condicionais',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { v, firstPassivoCert } = ctx;
      const cond = global.CejuscModelos.buildRequerimentoCondicional(ctx);

      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || firstPassivoCert || '').trim();
        const base = precId
          ? `requerendo consulta à Secretaria acerca do cumprimento da Carta Precatória distribuída no ID ${precId}`
          : 'requerendo consulta à Secretaria acerca do cumprimento da Carta Precatória junto ao Juízo deprecado';
        return base + cond;
      }

      const mandadoId = String(v.consultaMandadoId || firstPassivoCert || '').trim();
      const base = mandadoId
        ? `requerendo consulta à Secretaria acerca do cumprimento do mandado de citação/intimação expedido no ID ${mandadoId}`
        : 'requerendo consulta à Secretaria acerca do cumprimento do mandado de citação/intimação';
      return base + cond;
    },

    gerar(ctx) {
      const { v, roles, juizTrans, firstPassivoCert, intimeAtivo, verboIndique } = ctx;
      const blocks = [`Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`];

      if (v.consultaTipo === 'precatoria') {
        const precId = String(v.consultaPrecatoriaId || firstPassivoCert || '').trim();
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
