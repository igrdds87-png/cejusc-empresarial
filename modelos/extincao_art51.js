/* ==========================================================================
   modelos/extincao_art51.js — Extinção por Ausência da Parte Autora
   Art. 51, inciso I, da Lei nº 9.099/95 (sem resolução do mérito)
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'extincao_art51',
    titulo: 'Extinção — Art. 51, I (Ausência da Autora)',
    subtitulo: 'Extinção sem resolução do mérito por ausência injustificada',
    tipoDecisao: 'SENTENÇA',
    fase: null,

    gerar(ctx) {
      const { v, roles, juizTrans } = ctx;

      const intim = roles.pluralAtivo
        ? (roles.gA === 'o' ? 'intimados' : 'intimadas')
        : (roles.gA === 'o' ? 'intimado' : 'intimada');

      const pron = roles.pluralAtivo
        ? (roles.gA === 'o' ? 'condenando-os' : 'condenando-as')
        : (roles.gA === 'o' ? 'condenando-o' : 'condenando-a');

      let custas = `, ${pron} nas custas processuais, se aplicável`;
      if (v.extincaoCustas === 'sem_custas') {
        custas = ', sem condenação em custas processuais';
      } else if (v.extincaoCustas === 'com_custas') {
        custas = `, ${pron} ao pagamento das custas processuais`;
      }

      return [
        `**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`,
        `Em face da ausência injustificada ${roles.doAtivo}, devidamente ${intim}, ` +
        `julgo extinto o processo sem resolução do mérito, com fulcro no art. 51, inciso I, ` +
        `da Lei nº 9.099/95${custas}. Publique-se. Após o trânsito em julgado, arquive-se.`
      ];
    }
  });
})(window);
