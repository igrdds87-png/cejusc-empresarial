/* ==========================================================================
   modelos/indeferimento_pesquisa_eleusa.js — Indeferimento Pesquisa de Endereço
   Diretriz Dra. Eleusa — Prazo de 15 dias sob pena de extinção (art. 20, § 4º, Res. 001/96)
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'indeferimento_pesquisa_eleusa',
    categoria: '3. Citação, Redesignação e Pesquisa de Endereço',
    titulo: 'Indeferimento Pesquisa de Endereço (Dra. Eleusa)',
    subtitulo: 'Prazo de 15 dias sob pena de extinção (art. 20, § 4º, Res. 001/96)',
    tipoDecisao: 'DESPACHO',
    fase: null,

    manifestacaoAtivo(ctx) {
      const { v, roles } = ctx;
      const sis = String(v.pesquisaSistemas || '').trim();
      return `requerendo pesquisa de endereço ${roles.doPassivo}${sis ? ` via ${sis}` : ' nos sistemas conveniados'}`;
    },

    gerar(ctx) {
      const {
        U, v, roles, juizTrans,
        porMeioAdv, intimeAtivo, verboComprovou
      } = ctx;

      const dias = parseInt(v.pesquisaPrazoDias, 10) || 15;
      const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);
      const intimeCap = intimeAtivo.charAt(0).toUpperCase() + intimeAtivo.slice(1);

      return [
        `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
        `Indefiro o pedido de pesquisa de endereço, por ora, considerando que ${roles.ativoArtigo} ` +
        `${verboComprovou} nos autos o esgotamento dos meios próprios de busca. ` +
        `${intimeCap}${porMeioAdv} para fornecer o endereço atualizado ${roles.doPassivo} ` +
        `no prazo de ${prazoStr}, sob pena de extinção do feito sem resolução do mérito, ` +
        `nos termos do art. 20, § 4º, da Resolução nº 001/96 do Conselho Superior dos Juizados Especiais do TJAP.`
      ];
    }
  });
})(window);
