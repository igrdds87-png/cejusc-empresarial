/* ==========================================================================
   modelos/infrutifera_aij.js — Sem Acordo com Designação de AIJ
   Audiência de Instrução e Julgamento por videoconferência (Zoom + FECOMÉRCIO)
   ========================================================================== */

(function (global) {
  'use strict';

  global.CejuscModelos.register({
    id: 'infrutifera_aij',
    categoria: '2. Sem Acordo / Infrutífera',
    titulo: 'Infrutífera — Designação de AIJ (Videoconferência Zoom)',
    subtitulo: 'Designa Audiência de Instrução e Julgamento com link Zoom e aviso FECOMÉRCIO',
    tipoDecisao: 'DESPACHO',
    fase: null,

    gerar(ctx) {
      const { U, v, juizTrans } = ctx;

      const motivo = String(v.aijMotivo || '').trim().replace(/\.$/, '');
      const relato = motivo
        ? `As partes não compuseram acordo durante a audiência e requereram a designação de audiência de instrução e julgamento, ${motivo}.`
        : 'As partes não compuseram acordo durante a audiência e requereram a designação de audiência de instrução e julgamento para produção de provas documentais e orais.';

      const dataInfo = U.parseDateStringToInfo(v.aijData);
      const dataStr = dataInfo ? dataInfo.numerica : 'a ser definida pela Secretaria';

      const horaRaw = String(v.aijHorario || '09:15').trim();
      const parts = horaRaw.split(':').map(Number);
      const horaFmt = (Number.isFinite(parts[0]) && Number.isFinite(parts[1]))
        ? U.formatTimeManual(parts[0], parts[1])
        : horaRaw;

      const link = String(v.aijLink || 'https://us02web.zoom.us/j/9670489274').trim();
      const reuniaoId = String(v.aijReuniaoId || '967 048 9274').trim();

      const dataHoraClause = dataInfo
        ? `para o dia ${dataStr} às\u00A0${horaFmt}`
        : `para data a ser designada pela Secretaria`;

      return [
        relato,
        `**Em seguida, ${juizTrans} proferiu o seguinte DESPACHO:**`,
        `Designo audiência de Instrução e Julgamento ${dataHoraClause}, a qual ocorrerá por meio de videoconferência. ` +
        `Saem os presentes, neste ato, intimados, bem como cientificados que deverão apresentar provas documentais ou testemunhais para o deslinde da causa.`,
        `Link para acesso à audiência por videoconferência:\nAplicativo Zoom Meeting\n${link}\nID da reunião: ${reuniaoId}`,
        'Observação: Em caso de impossibilidade técnica ou problemas de conexão com a internet, deverá se dirigir, ' +
        '15 minutos antes da audiência, ao prédio da FECOMÉRCIO (Av. Procópio Rola, esquina com a Rua Eliezer Levy - 2º andar).'
      ];
    }
  });
})(window);
