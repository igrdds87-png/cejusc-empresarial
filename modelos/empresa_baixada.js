/* ==========================================================================
   modelos/empresa_baixada.js — Empresa Baixada
   Providência diante da baixa cadastral da empresa requerida/executada
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'empresa_baixada',
    categoria: '5. Suspensão e Casos Especiais',
    titulo: 'Empresa Baixada',
    subtitulo: 'Providência diante da baixa cadastral da empresa requerida/executada',
    tipoDecisao: 'DESPACHO',
    fase: null,

    gerar(ctx) {
      const {
        v, roles, juizTrans, firstPassivoCert,
        porMeioAdv, intimeAtivo, verboManifeste
      } = ctx;

      const certId = String(v.baixadaCertId || firstPassivoCert || '').trim();
      const idRef = certId ? ` (ID ${certId})` : '';
      const acao = v.baixadaAcao || 'manifestacao_5';
      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];

      if (acao === 'vara_origem') {
        blocks.push(
          `Considerando a informação de baixa cadastral ${roles.doPassivo}${idRef}, ` +
          `devolvam-se os autos à Vara de origem para análise e deliberação acerca do prosseguimento do feito.`
        );
      } else if (acao === 'manifestacao_15') {
        blocks.push(
          `Considerando a informação de baixa cadastral ${roles.doPassivo}${idRef}, ` +
          `${intimeAtivo}${porMeioAdv} para que, no prazo de 15 (quinze) dias, ` +
          `${verboManifeste} sobre o prosseguimento do feito, sob pena de extinção sem resolução do mérito.`
        );
      } else {
        blocks.push(
          `Considerando a informação de baixa cadastral ${roles.doPassivo}${idRef}, ` +
          `${intimeAtivo}${porMeioAdv} para que, no prazo de 05 (cinco) dias, ` +
          `${verboManifeste} sobre o prosseguimento do feito, sob pena de extinção sem resolução do mérito.`
        );
      }

      return blocks;
    }
  });
})(window);
