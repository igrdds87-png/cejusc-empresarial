/* ==========================================================================
   modelos/infrutifera_vara_origem.js — Infrutífera (Devolução à Vara de Origem)
   Sem composição amigável — devolução dos autos à Vara de origem
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'infrutifera',
    categoria: '2. Sem Acordo / Infrutífera',
    titulo: 'Infrutífera — Devolução à Vara de Origem',
    subtitulo: 'Sem composição amigável — devolução à Vara de origem para prosseguimento',
    tipoDecisao: 'DESPACHO',
    fase: null,

    gerar(ctx) {
      const { v, juizTrans } = ctx;

      const obsInf = String(v.infrutiferaObs || '').trim();
      const introInf = obsInf
        ? `As partes não chegaram a uma composição amigável. ${obsInf.endsWith('.') ? obsInf : obsInf + '.'}`
        : 'As partes não chegaram a uma composição amigável, requerendo o regular prosseguimento do feito.';

      return [
        introInf,
        `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
        'Tendo em vista que não houve acordo entre as partes, devolvam-se os autos à Vara de origem ' +
        'para regular prosseguimento do feito, oportunidade em que as partes serão devidamente intimadas.'
      ];
    }
  });
})(window);
