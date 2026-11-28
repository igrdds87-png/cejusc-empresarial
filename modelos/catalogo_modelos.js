/* ==========================================================================
   modelos/catalogo_modelos.js — Catálogo Central de Modelos de Termos
   CEJUSC Empresarial (TJAP • SEBRAE/AP)
   --------------------------------------------------------------------------
   Centraliza o registro de todos os modelos da pasta modelos/ e mantém
   sincronizado CejuscData.MODELOS_DESFECHO automaticamente.
   ========================================================================== */

(function (global) {
  'use strict';

  const listaModelos = [];
  const mapaModelos = Object.create(null);

  function syncDataList() {
    if (global.CejuscData) {
      global.CejuscData.MODELOS_DESFECHO = listaModelos.map(m => ({
        id: m.id,
        titulo: m.titulo,
        subtitulo: m.subtitulo,
        tipoDecisao: m.tipoDecisao,
        fase: m.fase
      }));
    }
  }

  function register(modelo) {
    if (!modelo || !modelo.id || typeof modelo.gerar !== 'function') return;
    if (mapaModelos[modelo.id]) {
      const idx = listaModelos.findIndex(m => m.id === modelo.id);
      if (idx >= 0) listaModelos[idx] = modelo;
    } else {
      listaModelos.push(modelo);
    }
    mapaModelos[modelo.id] = modelo;
    syncDataList();
  }

  function getById(id) {
    return mapaModelos[id] || mapaModelos.infrutifera || listaModelos[0] || null;
  }

  function getAll() {
    return listaModelos.slice();
  }

  /* ---------- Construtor Compartilhado das Cláusulas de Acordo ---------- */
  function buildClausulasAcordo(ctx) {
    const { U, v, roles } = ctx;

    const valorTotalNum = U.parseBRL(v.acordoValorTotal);
    const qtdParcelas = v.acordoParcelamento === 'unica'
      ? 1
      : (parseInt(v.acordoQtdParcelas, 10) || 1);

    let valorParcelaNum = U.parseBRL(v.acordoValorParcela);
    if (valorParcelaNum === null && valorTotalNum !== null && qtdParcelas > 0) {
      valorParcelaNum = Math.round((valorTotalNum / qtdParcelas) * 100) / 100;
    }

    const dataPrimInfo = U.parseDateStringToInfo(v.acordoDataPrimeira);
    const diaSub = parseInt(v.acordoDiaDemais, 10) || (dataPrimInfo ? dataPrimInfo.dia : null);
    const diaSubStr = diaSub ? String(diaSub).padStart(2, '0') : '';

    const multaPct = parseInt(v.acordoMulta, 10) || 10;
    const diasAtraso = parseInt(v.acordoAtrasoDias, 10) || 5;

    const passivoCap = roles.passivoArtigo.charAt(0).toUpperCase() + roles.passivoArtigo.slice(1);
    const verboPagar = roles.pluralPassivo ? 'pagarão' : 'pagará';
    const frases = [];

    // 1. Valor e parcelamento
    let fraseValor = `As partes firmaram o seguinte acordo: ${passivoCap} ${verboPagar} ${roles.aoAtivo}`;
    if (valorTotalNum !== null) {
      fraseValor += ` o valor total de ${U.formatValorCompleto(valorTotalNum)}`;
    } else {
      fraseValor += ' o valor ajustado entre as partes';
    }

    if (qtdParcelas === 1) {
      if (valorParcelaNum !== null && valorTotalNum === null) {
        fraseValor += ` em parcela única no valor de ${U.formatValorCompleto(valorParcelaNum)}.`;
      } else {
        fraseValor += ' em parcela única.';
      }
      if (dataPrimInfo) {
        fraseValor += ` A parcela vencerá em ${dataPrimInfo.extenso}.`;
      }
    } else {
      const qtdStr = U.formatNumeroComExtenso(qtdParcelas, true);
      if (valorParcelaNum !== null) {
        fraseValor += `, em ${qtdStr} parcelas mensais e sucessivas no valor de ${U.formatValorCompleto(valorParcelaNum)} cada.`;
      } else {
        fraseValor += `, em ${qtdStr} parcelas mensais e sucessivas.`;
      }
      if (dataPrimInfo && diaSubStr) {
        fraseValor += ` A primeira parcela vencerá em ${dataPrimInfo.extenso} e as demais no dia ${diaSubStr} dos meses subsequentes.`;
      } else if (dataPrimInfo) {
        fraseValor += ` A primeira parcela vencerá em ${dataPrimInfo.extenso} e as demais nos meses subsequentes.`;
      }
    }
    frases.push(fraseValor);

    // 2. Forma de pagamento
    const forma = v.acordoFormaPagamento || 'pix';
    const pixChave = String(v.acordoPixChave || '').trim();
    const dadosBanc = String(v.acordoDadosBancarios || '').trim();

    if (forma === 'pix') {
      frases.push(
        pixChave
          ? `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária via chave PIX: ${pixChave}.`
          : `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária via PIX.`
      );
    } else if (forma === 'boleto') {
      frases.push(`O pagamento será realizado diretamente ${roles.aoAtivo} por meio de boleto bancário.`);
    } else if (forma === 'transferencia') {
      frases.push(
        dadosBanc
          ? `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária (${dadosBanc}).`
          : `O pagamento será realizado diretamente ${roles.aoAtivo} por meio de transferência bancária.`
      );
    } else {
      frases.push(`O pagamento será realizado diretamente ${roles.aoAtivo}.`);
    }

    // 3. Cláusula extra opcional
    const obsExtra = String(v.acordoObservacao || '').trim();
    if (obsExtra) {
      frases.push(obsExtra.endsWith('.') ? obsExtra : obsExtra + '.');
    }

    // 4. Quitação e cláusula penal
    frases.push(
      `Com a quitação do acordo, haverá quitação restrita ao objeto da presente ${roles.tipoAcao}, ` +
      `nada mais sendo devido ${roles.peloPassivo} em relação à dívida cobrada.`
    );
    frases.push(
      `Havendo descumprimento do acordo ou atraso superior a ${U.formatQuantidadeExtenso(diasAtraso, 'dia', 'dias', false)} ` +
      `no pagamento de qualquer parcela, incidirá multa de ${U.formatPercentualExtenso(multaPct)} sobre o saldo devedor, ` +
      `ocorrendo o vencimento antecipado das demais parcelas e o prosseguimento da ${roles.tipoAcao}.`
    );

    return frases.join(' ');
  }

  global.CejuscModelos = {
    register,
    getById,
    getAll,
    buildClausulasAcordo
  };
})(window);
