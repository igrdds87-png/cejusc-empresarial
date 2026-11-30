/* ==========================================================================
   modelos/obito.js — Falecimento / Óbito da Parte Passiva
   Providência diante da notícia ou certidão de óbito nos autos
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'obito',
    categoria: '5. Suspensão e Casos Especiais',
    titulo: 'Falecimento / Óbito',
    subtitulo: 'Providência diante da notícia ou certidão de óbito da parte passiva',
    tipoDecisao: 'DESPACHO',
    fase: null,

    gerar(ctx) {
      const {
        v, roles, juizTrans, firstPassivoCert,
        porMeioAdv, verboManifeste, verboPromova
      } = ctx;

      const certId = String(v.obitoCertId || firstPassivoCert || '').trim();
      const idRef = certId ? ` (ID ${certId})` : '';
      const acao = v.obitoAcao || 'suspensao_15';

      if (acao === 'extincao_obito') {
        return [
          `**Em seguida, ${juizTrans} proferiu a seguinte SENTENÇA:**`,
          `Considerando o falecimento ${roles.doPassivo}${idRef} e a incompatibilidade do prosseguimento ` +
          `com o rito dos Juizados Especiais, julgo extinto o processo sem resolução do mérito, ` +
          `nos termos do art. 51 da Lei nº 9.099/95. Publique-se. Após o trânsito em julgado, arquive-se.`
        ];
      }

      if (acao === 'vara_origem') {
        return [
          `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
          `Considerando a notícia de falecimento ${roles.doPassivo}${idRef}, devolvam-se os autos ` +
          `à Vara de origem para apreciação e deliberação acerca do prosseguimento do feito.`
        ];
      }

      const requerer = roles.pluralAtivo ? 'requeiram o que entenderem' : 'requeira o que entender';
      return [
        `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
        `Considerando a notícia de falecimento ${roles.doPassivo}${idRef}, suspendo o curso do processo ` +
        `e determino a intimação ${roles.doAtivo}${porMeioAdv} para que, no prazo de 15 (quinze) dias, ` +
        `${verboManifeste} nos autos e ${verboPromova} a regularização do polo passivo ou ` +
        `${requerer} de direito, sob pena de extinção do feito sem resolução do mérito.`
      ];
    }
  });
})(window);
