/* ==========================================================================
   modelos/infrutifera_julgamento_antecipado.js — Sem Acordo (Julgamento Antecipado)
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'infrutifera_julgamento_antecipado',
    rito: 'conhecimento',
    categoria: '2. Sem Acordo / Infrutífera',
    titulo: 'Infrutífera — Julgamento Antecipado (Conclusos p/ Sentença)',
    subtitulo: 'Partes dispensam provas adicionais e pedem julgamento antecipado da lide',
    tipoDecisao: 'DESPACHO',

    gerar(ctx) {
      const { v, juizTrans } = ctx;
      const obsExtra = String(v.infrutiferaObs || '').trim();
      const complemento = obsExtra ? ` ${obsExtra.endsWith('.') ? obsExtra : obsExtra + '.'}` : '';

      return [
        'As partes não compuseram acordo durante a audiência. Diante disso, a parte autora informa não possuir outras provas a produzir ' +
        'e requer o julgamento antecipado da lide. A parte ré manifesta concordância, requerendo igualmente o julgamento antecipado da lide.' +
        complemento,
        `Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`,
        'Venham os autos conclusos para Sentença.'
      ];
    }
  });
})(window);
