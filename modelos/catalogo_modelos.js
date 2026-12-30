/* ==========================================================================
   modelos/catalogo_modelos.js — Catálogo Central de Modelos de Termos
   CEJUSC Empresarial (TJAP • SEBRAE/AP)
   --------------------------------------------------------------------------
   - Separação estrita de ritos: rito: 'conhecimento' | 'execucao'
   - Texto 100% limpo (sem negritos)
   - Blocos reutilizáveis: cláusulas de acordo, prazo de documento e
     requerimentos condicionais da parte autora (Blocos A e B + complementar)
   ========================================================================== */

(function (global) {
  'use strict';

  const listaModelos = [];
  const mapaModelos = Object.create(null);

  function syncDataList() {
    if (global.CejuscData) {
      global.CejuscData.MODELOS_DESFECHO = listaModelos.map(m => ({
        id: m.id,
        rito: m.rito,
        categoria: m.categoria || 'Outros',
        titulo: m.titulo,
        subtitulo: m.subtitulo,
        tipoDecisao: m.tipoDecisao,
        fase: m.rito
      }));
    }
  }

  function register(modelo) {
    if (!modelo || !modelo.id || typeof modelo.gerar !== 'function') return;
    const normalized = Object.assign({}, modelo, {
      rito: modelo.rito === 'execucao' ? 'execucao' : 'conhecimento'
    });
    if (mapaModelos[normalized.id]) {
      const idx = listaModelos.findIndex(m => m.id === normalized.id);
      if (idx >= 0) listaModelos[idx] = normalized;
    } else {
      listaModelos.push(normalized);
    }
    mapaModelos[normalized.id] = normalized;
    syncDataList();
  }

  function getByRito(rito) {
    const target = rito === 'execucao' ? 'execucao' : 'conhecimento';
    return listaModelos.filter(m => m.rito === target);
  }

  function getById(id, rito) {
    const found = mapaModelos[id];
    if (found && (!rito || found.rito === rito)) return found;
    if (rito) {
      const byRito = getByRito(rito);
      if (byRito.length > 0) return byRito[0];
    }
    return found || listaModelos[0] || null;
  }

  function getAll() {
    return listaModelos.slice();
  }

  /* ---------- Construtor de Requerimentos Condicionais (Blocos A e B) ---------- */
  function buildRequerimentoCondicional(ctx) {
    const { v, roles } = ctx;
    const itensPositivos = [];
    const itensNegativos = [];

    if (v.reqPosJulgamento) {
      itensPositivos.push('pelo julgamento antecipado do mérito');
    }
    if (v.reqPosNovaAudiencia) {
      itensPositivos.push('pela designação de nova audiência');
    }

    if (v.reqNegPrazoEndereco) {
      itensNegativos.push(`pela concessão de prazo para indicação de novo endereço ${roles.doPassivo}`);
    }
    if (v.reqNegPesquisa) {
      itensNegativos.push(`pela pesquisa de endereço ${roles.doPassivo} nos sistemas conveniados`);
    }

    const fraseA = itensPositivos.join(' e ');
    const fraseB = itensNegativos.join(' e ');
    const outro = String(v.reqOutroEspecifico || '').trim().replace(/\.$/, '');

    let clausula = '';
    if (fraseA && fraseB) {
      clausula += `, pugnando, desde já, ${fraseA} caso a citação tenha se operado de forma positiva, ou, em caso negativo, ${fraseB}`;
    } else if (fraseA) {
      clausula += `, pugnando, desde já, ${fraseA} caso a citação tenha se operado de forma positiva`;
    } else if (fraseB) {
      clausula += `, pugnando, desde já, em caso de citação negativa, ${fraseB}`;
    }

    if (outro) {
      clausula += `, requerendo ainda ${outro}`;
    }

    return clausula;
  }

  /* ---------- Cláusula Opcional de Prazo para Carta de Preposição / Substabelecimento ---------- */
  function buildPrazoDocumentoClause(ctx, tipoDoc, diasCustom) {
    const { U, roles } = ctx;
    const dias = parseInt(diasCustom, 10) || 5;
    const prazoStr = U.formatQuantidadeExtenso(dias, 'dia', 'dias', false);
    let nomeDoc = 'Carta de Preposição';
    if (tipoDoc === 'substabelecimento') nomeDoc = 'substabelecimento';
    else if (tipoDoc === 'procuracao_substabelecimento') nomeDoc = 'procuração/substabelecimento';

    return (
      `Defiro o pedido. Concedo o prazo de ${prazoStr} ${roles.aoAtivo} para apresentar ${nomeDoc}, ` +
      `sob pena de EXTINÇÃO processual sem resolução do mérito, com fundamento no artigo 51, inciso I, da Lei nº 9.099/95.`
    );
  }

  /* ---------- Construtor Compartilhado das Cláusulas de Acordo ---------- */
  function buildClausulasAcordo(ctx) {
    const { U, v, roles } = ctx;

    const valorTotalNum = U.parseBRL(v.acordoValorTotal);
    const modoPag = v.acordoParcelamento || 'parcelado';
    const isEntradaParcelas = modoPag === 'entrada_parcelas';
    const qtdParcelas = modoPag === 'unica'
      ? 1
      : (parseInt(v.acordoQtdParcelas, 10) || 1);

    const valorEntradaNum = isEntradaParcelas ? U.parseBRL(v.acordoValorEntrada) : null;
    const entradaNoAto = Boolean(v.acordoEntradaNoAto);
    const dataEntradaInfo = isEntradaParcelas && !entradaNoAto ? U.parseDateStringToInfo(v.acordoDataEntrada) : null;

    let valorParcelaNum = U.parseBRL(v.acordoValorParcela);
    if (valorParcelaNum === null && valorTotalNum !== null && qtdParcelas > 0) {
      const saldo = isEntradaParcelas && valorEntradaNum !== null
        ? Math.max(0, valorTotalNum - valorEntradaNum)
        : valorTotalNum;
      valorParcelaNum = Math.round((saldo / qtdParcelas) * 100) / 100;
    }

    const dataPrimInfo = U.parseDateStringToInfo(v.acordoDataPrimeira);
    const diaSub = parseInt(v.acordoDiaDemais, 10) || (dataPrimInfo ? dataPrimInfo.dia : null);
    const diaSubStr = diaSub ? String(diaSub).padStart(2, '0') : '';

    const multaPct = parseInt(v.acordoMulta, 10) || 10;
    const diasAtraso = parseInt(v.acordoAtrasoDias, 10) || 5;

    const passivoCap = roles.passivoArtigo.charAt(0).toUpperCase() + roles.passivoArtigo.slice(1);
    const verboPagar = roles.pluralPassivo ? 'pagarão' : 'pagará';
    const frases = [];

    // Divisão com sobra de centavos: a última parcela fecha a conta
    let ultimaStr = '';
    if (valorTotalNum !== null && valorParcelaNum !== null && qtdParcelas > 1) {
      const resto = Math.round((valorTotalNum - (valorEntradaNum || 0) - valorParcelaNum * (qtdParcelas - 1)) * 100) / 100;
      const sobra = Math.round(Math.abs(resto - valorParcelaNum) * 100);
      if (sobra > 0 && sobra <= qtdParcelas) ultimaStr = `, sendo a última no valor de ${U.formatValorCompleto(resto)}`;
    }

    let fraseValor = `As partes firmaram o seguinte acordo: ${passivoCap} ${verboPagar} ${roles.aoAtivo}`;
    if (valorTotalNum !== null) {
      fraseValor += ` o valor total de ${U.formatValorCompleto(valorTotalNum)}`;
    } else {
      fraseValor += ' o valor ajustado entre as partes';
    }

    if (isEntradaParcelas) {
      const entradaValStr = valorEntradaNum !== null ? U.formatValorCompleto(valorEntradaNum) : null;
      const entradaVencStr = entradaNoAto
        ? ', paga no ato (na presente audiência)'
        : (dataEntradaInfo ? `, com vencimento em ${dataEntradaInfo.extenso}` : '');
      const qtdStr = U.formatNumeroComExtenso(qtdParcelas, true);
      const parcLabel = qtdParcelas === 1 ? 'parcela restante' : 'parcelas mensais e sucessivas restantes';
      const parcValStr = valorParcelaNum !== null ? ` de ${U.formatValorCompleto(valorParcelaNum)}${qtdParcelas > 1 ? ' cada' : ''}${ultimaStr}` : '';
      fraseValor += `, mediante entrada ${entradaValStr ? `no valor de ${entradaValStr}` : 'no valor acordado'}${entradaVencStr}, e o saldo remanescente em ${qtdStr} ${parcLabel}${parcValStr}.`;
      if (dataPrimInfo) {
        if (qtdParcelas === 1) {
          fraseValor += ` A parcela restante vencerá em ${dataPrimInfo.extenso}, até a quitação integral do débito.`;
        } else if (diaSubStr) {
          fraseValor += ` A primeira parcela restante vencerá em ${dataPrimInfo.extenso}, e as demais no dia ${diaSubStr} dos meses subsequentes, até a quitação integral do débito.`;
        } else {
          fraseValor += ` A primeira parcela restante vencerá em ${dataPrimInfo.extenso}, e as demais nos meses subsequentes, até a quitação integral do débito.`;
        }
      }
    } else if (qtdParcelas === 1) {
      if (valorParcelaNum !== null && valorTotalNum === null) {
        fraseValor += ` em parcela única no valor de ${U.formatValorCompleto(valorParcelaNum)}.`;
      } else {
        fraseValor += ' em parcela única.';
      }
      if (dataPrimInfo) {
        fraseValor += ` A parcela vencerá em ${dataPrimInfo.extenso}, até a quitação integral do débito.`;
      }
    } else {
      const qtdStr = U.formatNumeroComExtenso(qtdParcelas, true);
      if (valorParcelaNum !== null) {
        fraseValor += `, a ser pago em ${qtdStr} parcelas mensais e sucessivas de ${U.formatValorCompleto(valorParcelaNum)} cada${ultimaStr}.`;
      } else {
        fraseValor += `, a ser pago em ${qtdStr} parcelas mensais e sucessivas.`;
      }
      if (dataPrimInfo && diaSubStr) {
        fraseValor += ` A primeira parcela vencerá em ${dataPrimInfo.extenso}, e as demais no dia ${diaSubStr} dos meses subsequentes, até a quitação integral do débito.`;
      } else if (dataPrimInfo) {
        fraseValor += ` A primeira parcela vencerá em ${dataPrimInfo.extenso}, e as demais no mesmo dia dos meses subsequentes, até a quitação integral do débito.`;
      }
    }
    frases.push(fraseValor);

    const forma = v.acordoFormaPagamento || 'pix';
    const pixChave = String(v.acordoPixChave || '').trim().replace(/[.;,]+$/, '');
    const dadosBanc = String(v.acordoDadosBancarios || '').trim().replace(/[.;,]+$/, '');

    if (forma === 'pix') {
      frases.push(
        pixChave
          ? `Os pagamentos serão realizados diretamente ${roles.aoAtivo} por meio de transferência bancária via chave PIX: ${pixChave}.`
          : `Os pagamentos serão realizados diretamente ${roles.aoAtivo} por meio de transferência bancária via PIX.`
      );
    } else if (forma === 'boleto') {
      frases.push(`Os pagamentos serão realizados diretamente ${roles.aoAtivo} por meio de boleto bancário.`);
    } else if (forma === 'transferencia') {
      frases.push(
        dadosBanc
          ? `Os pagamentos serão realizados diretamente ${roles.aoAtivo} por meio de transferência bancária (${dadosBanc}).`
          : `Os pagamentos serão realizados diretamente ${roles.aoAtivo} por meio de transferência bancária.`
      );
    } else {
      frases.push(`Os pagamentos serão realizados diretamente ${roles.aoAtivo}.`);
    }

    const obsExtra = String(v.acordoObservacao || '').trim();
    if (obsExtra) {
      frases.push(obsExtra.endsWith('.') ? obsExtra : obsExtra + '.');
    }

    frases.push(
      `Com a quitação do presente acordo, nada mais será devido ${roles.peloPassivo} ` +
      `em relação à dívida objeto da presente ${roles.tipoAcao}.`
    );
    frases.push(
      `Havendo descumprimento do acordo ou atraso no pagamento de qualquer parcela por mais de ` +
      `${U.formatQuantidadeExtenso(diasAtraso, 'dia', 'dias', false)} a contar do vencimento, ` +
      `ocorrerá o vencimento antecipado das demais parcelas da dívida e o prosseguimento da ${roles.tipoAcao}, ` +
      `com acréscimo de multa de ${U.formatPercentualExtenso(multaPct)} sobre o saldo devedor.`
    );

    return frases.join(' ');
  }

  global.CejuscModelos = {
    register,
    getByRito,
    getById,
    getAll,
    buildRequerimentoCondicional,
    buildClausulasAcordo,
    buildPrazoDocumentoClause
  };
})(window);
