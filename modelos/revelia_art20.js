/* ==========================================================================
   modelos/revelia_art20.js — Revelia (Art. 20 da Lei nº 9.099/95)
   Decretação de revelia com conclusão para sentença ou envio para AIJ
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'revelia_art20',
    titulo: 'Revelia — Art. 20 (Lei 9.099/95)',
    subtitulo: 'Decretação de revelia com conclusão para sentença ou AIJ',
    tipoDecisao: 'DESPACHO',
    fase: null,

    gerar(ctx) {
      const {
        v, roles, juizTrans, firstPassivoCert,
        verboPossui, verboRequereu
      } = ctx;

      const certId = String(v.reveliaCertId || firstPassivoCert || '').trim();
      const idRef = certId ? ` (ID ${certId})` : '';
      const cit = roles.pluralPassivo
        ? (roles.gP === 'o' ? 'citados/intimados' : 'citadas/intimadas')
        : (roles.gP === 'o' ? 'citado/intimado' : 'citada/intimada');
      const deixou = roles.pluralPassivo ? 'deixaram' : 'deixou';

      const blocks = [`**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`];

      if (v.reveliaProvas === 'com_provas') {
        blocks.push(
          `Decreto a revelia ${roles.doPassivo}, tendo em vista que, devidamente ${cit}${idRef}, ` +
          `${deixou} de comparecer injustificadamente à presente audiência, expondo-se aos efeitos da revelia, ` +
          `nos termos do art. 20 da Lei nº 9.099/95. Considerando o interesse na produção de provas, ` +
          `devolvam-se os autos à Vara de origem para designação de audiência de instrução e julgamento, ` +
          `oportunidade em que as partes serão intimadas.`
        );
      } else {
        blocks.push(
          `Decreto a revelia ${roles.doPassivo}, tendo em vista que, devidamente ${cit}${idRef}, ` +
          `${deixou} de comparecer injustificadamente à presente audiência, expondo-se aos efeitos da revelia, ` +
          `nos termos do art. 20 da Lei nº 9.099/95. Tendo em vista que ${roles.ativoArtigo} ${verboPossui} ` +
          `mais provas a produzir e ${verboRequereu} o julgamento antecipado da lide, ` +
          `venham-me os autos conclusos para sentença, da qual as partes serão oportunamente intimadas.`
        );
      }

      return blocks;
    }
  });
})(window);
