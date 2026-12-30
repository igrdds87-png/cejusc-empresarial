/* ==========================================================================
   modelos/suspensao_arquivamento.js — Suspensão / Arquivamento Provisório
   Rito de Conhecimento
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'suspensao_arquivamento',
    rito: 'conhecimento',
    categoria: '5. Suspensão e Casos Especiais',
    titulo: 'Suspensão / Arquivamento Provisório (Réu não localizado / em viagem)',
    subtitulo: 'Remessa ao arquivo mediante requerimento de suspensão, com desarquivamento posterior',
    tipoDecisao: 'DESPACHO',

    manifestacaoAtivo(ctx) {
      const { U, v, roles } = ctx;
      const dias = parseInt(v.suspensaoPrazoDias, 10) || 30;
      const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);
      const motivo = String(v.suspensaoMotivo || '').trim().replace(/\.$/, '');

      if (motivo) {
        const sujeito = roles.ativoArtigo.charAt(0).toUpperCase() + roles.ativoArtigo.slice(1);
        const informou = roles.pluralAtivo ? 'informaram' : 'informou';
        const motivoConc = roles.pluralPassivo
          ? motivo.replace(/^encontra-se\b/i, 'encontram-se').replace(/\be não informou\b/i, 'e não informaram')
          : motivo;
        return `${sujeito} ${informou} que ${roles.passivoArtigo} ${motivoConc}, requerendo a suspensão do processo pelo prazo de ${prazoStr}`;
      }
      return `requerendo a suspensão do processo pelo prazo de ${prazoStr}`;
    },

    gerar(ctx) {
      const { U, v, roles, juizTrans } = ctx;
      const dias = parseInt(v.suspensaoPrazoDias, 10) || 30;
      const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);

      const encontrada = roles.pluralPassivo
        ? (roles.gP === 'o' ? 'encontrados para serem citados' : 'encontradas para serem citadas')
        : (roles.gP === 'o' ? 'encontrado para ser citado' : 'encontrada para ser citada');

      const saiIntimada = roles.pluralAtivo
        ? (roles.gA === 'o' ? `Saem ${roles.ativoArtigo} intimados.` : `Saem ${roles.ativoArtigo} intimadas.`)
        : (roles.gA === 'o' ? `Sai ${roles.ativoArtigo} intimado.` : `Sai ${roles.ativoArtigo} intimada.`);

      return [
        `Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:`,
        `Tendo em vista o requerimento ${roles.doAtivo} no qual ${roles.pluralAtivo ? 'requerem' : 'requer'} a suspensão do feito pelo prazo de ${prazoStr} ` +
        `e considerando que ${roles.passivoArtigo} até o presente momento não ${roles.pluralPassivo ? 'foram' : 'foi'} ${encontrada}, ` +
        `remetam-se os autos ao arquivo, podendo ${roles.ativoArtigo} requerer o desarquivamento caso ${roles.pluralAtivo ? 'localizem' : 'localize'} ` +
        `o endereço atualizado ${roles.doPassivo}.`,
        saiIntimada,
        'Remetam-se os autos ao arquivo.'
      ];
    }
  });
})(window);
