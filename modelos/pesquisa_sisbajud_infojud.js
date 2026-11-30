/* ==========================================================================
   modelos/pesquisa_sisbajud_infojud.js — Deferimento de Pesquisa de Endereço
   Pesquisa via SISBAJUD e INFOJUD com as 3 hipóteses oficiais (TJAP)
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'pesquisa_sisbajud_infojud',
    categoria: '3. Citação, Redesignação e Pesquisa de Endereço',
    titulo: 'Pesquisa de Endereço — Deferimento (SISBAJUD e INFOJUD)',
    subtitulo: 'Deferimento com as 3 hipóteses: novo endereço, mesmo endereço (15d) ou múltiplos endereços (5d)',
    tipoDecisao: 'DESPACHO',
    fase: null,

    manifestacaoAtivo(ctx) {
      const { v, roles } = ctx;
      const sistemas = String(v.pesquisaSistemas || 'SISBAJUD e INFOJUD').trim();
      return `requerendo a pesquisa de endereço ${roles.doPassivo} através dos sistemas ${sistemas}`;
    },

    gerar(ctx) {
      const { v, roles, juizTrans, temAdvAtivo, advRefAtivo, intimeAtivo, verboManifeste } = ctx;
      const sistemas = String(v.pesquisaSistemas || 'SISBAJUD e INFOJUD').trim();
      const porAdv = temAdvAtivo ? `, por meio ${advRefAtivo},` : '';
      const intimeComAdv = temAdvAtivo ? ` por meio ${advRefAtivo}` : '';

      return [
        `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
        `Defiro o pedido. Proceda-se à pesquisa via ${sistemas}.`,
        `1) Havendo mudança de endereço, designe-se nova data para audiência de Conciliação, ` +
        `citando-se e intimando-se conforme novo endereço, e intimando-se ${roles.ativoArtigo}${intimeComAdv}.`,
        `2) Caso o endereço seja o mesmo, ${intimeAtivo}${porAdv} para, no prazo de 15 (quinze) dias, ` +
        `informar o endereço atualizado ${roles.doPassivo}, sob pena de extinção, nos termos do art. 20, § 4º ` +
        `da Resolução nº 001/96 do Conselho Superior dos Juizados Especiais do TJAP.`,
        `3) Sendo encontrado mais de um endereço ainda não diligenciado, ${intimeAtivo}${porAdv} para, ` +
        `no prazo de 05 (cinco) dias, ${verboManifeste} acerca de qual endereço pertence ${roles.aoPassivo}, ` +
        `para o cumprimento das diligências, sob pena de arquivamento.`
      ];
    }
  });
})(window);
