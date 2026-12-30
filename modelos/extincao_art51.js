/* ==========================================================================
   modelos/extincao_art51.js — Extinção por Ausência Injustificada da Autora
   Rito de Conhecimento — Art. 51, inciso I, da Lei nº 9.099/95
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'extincao_art51',
    rito: 'conhecimento',
    categoria: '4. Revelia e Extinção',
    titulo: 'Extinção — Art. 51, I (Ausência Injustificada da Autora)',
    subtitulo: 'Extinção sem resolução do mérito com arquivamento independentemente de intimação',
    tipoDecisao: 'SENTENÇA',

    gerar(ctx) {
      const { v, roles, juizTrans } = ctx;
      const queira = roles.pluralAtivo ? 'queiram' : 'queira';
      const devera = roles.pluralAtivo ? 'deverão' : 'deverá';

      let clausulaCustas = ` Caso ${roles.ativoArtigo} ${queira} ajuizar novamente esta ação, ${devera} pagar as custas deste processo.`;
      if (v.extincaoCustas === 'sem_custas') {
        clausulaCustas = ' Sem condenação em custas processuais.';
      } else if (v.extincaoCustas === 'com_custas') {
        const pron = roles.pluralAtivo
          ? (roles.gA === 'o' ? 'Condeno-os' : 'Condeno-as')
          : (roles.gA === 'o' ? 'Condeno-o' : 'Condeno-a');
        clausulaCustas = ` ${pron} ao pagamento das custas processuais.`;
      }

      return [
        `Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:`,
        `Em face da ausência injustificada ${roles.doAtivo} na audiência de Conciliação e com fundamento no artigo 51, ` +
        `inciso I, da Lei nº 9.099/95, JULGO EXTINTO o processo sem resolução do mérito.${clausulaCustas} ` +
        `Dou esta Sentença por publicada em audiência. Arquive-se, independentemente de intimação.`
      ];
    }
  });
})(window);
