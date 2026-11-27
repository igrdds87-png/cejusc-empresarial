/* ==========================================================================
   js/gemini.js — Integração Direta com Gemini 2.5 Flash + Auditoria Pós-Geração
   ========================================================================== */

(function (global) {
  'use strict';

  const MODEL = 'gemini-2.5-flash';
  const ENDPOINT_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

  function sanitizeTermOutput(text) {
    let out = String(text || '').trim();
    // Remove blocos de código markdown caso o modelo envolva a resposta
    out = out.replace(/^```(?:text|txt|markdown)?\s*/i, '').replace(/\s*```$/i, '').trim();
    // Remove referências numéricas tipo [1], [8]
    out = global.CejuscUtils.stripCitationsAndArtifacts(out);
    return out;
  }

  function auditGeneratedTerm(text) {
    const plain = global.CejuscUtils.stripMarkdownBold(text);
    const warnings = [];
    let hasCritical = false;

    if (/\bOCORR[EÊ]NCIAS?\b/i.test(plain)) {
      hasCritical = true;
      warnings.push('Atenção: a palavra proibida "OCORRÊNCIAS" apareceu no texto — remova antes de copiar.');
    }
    if (/\btoler[aâ]ncia\b|\btempo de espera\b/i.test(plain)) {
      hasCritical = true;
      warnings.push('Atenção: menção a tolerância/tempo de espera detectada (vedado pela Regra 1.1).');
    }
    if (/\d{1,2}h\d{2}min\./.test(plain)) {
      warnings.push('Verifique os horários: não utilizar ponto após "min".');
    }
    if (/\bII\s*[-–—]\s*(DESPACHO|SENTEN[ÇC]A)\s*:/i.test(plain)) {
      warnings.push('Atenção: remova o prefixo "II - DESPACHO:" / "II - SENTENÇA:".');
    }

    const placeholders = plain.match(/\[[^\]\n]{2,60}\]/g);
    if (placeholders && placeholders.length > 0) {
      const unique = Array.from(new Set(placeholders)).slice(0, 4);
      warnings.push(`Campos pendentes de preenchimento manual: ${unique.join(', ')}${placeholders.length > 4 ? '…' : ''}.`);
    }

    return { hasCritical, warnings };
  }

  async function generateTermWithGemini(relatoUsuario, store, apiKey) {
    if (!apiKey || !apiKey.trim()) {
      const err = new Error('NO_API_KEY');
      err.code = 'NO_API_KEY';
      throw err;
    }

    const systemPrompt = global.CejuscManual.buildSystemPrompt(store);
    const url = `${ENDPOINT_BASE}/${MODEL}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

    const body = {
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `RELATO DA AUDIÊNCIA FORNECIDO PELO OPERADOR:\n\n${relatoUsuario.trim()}\n\nRedija agora APENAS o Termo de Audiência seguindo rigorosamente o Molde Mestre Oficial (usando **apenas** nos negritos especificados pelo molde, sem citações como [1] ou [8] e sem comentários extras).`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.1,
        topP: 0.9,
        maxOutputTokens: 8192
      }
    };

    let response;
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
    } catch (networkErr) {
      throw new Error('Falha de conexão com a API do Gemini. Verifique sua internet.');
    }

    let data = null;
    try {
      data = await response.json();
    } catch (_) {
      data = null;
    }

    if (!response.ok) {
      const apiMsg = data && data.error && data.error.message ? data.error.message : '';
      if (response.status === 400 && /api.?key/i.test(apiMsg)) {
        throw new Error('Chave da API Gemini inválida.');
      }
      if (response.status === 401 || response.status === 403) {
        throw new Error('Chave da API Gemini sem permissão ou inválida.');
      }
      if (response.status === 429) {
        throw new Error('Limite temporário da chave gratuita atingido.');
      }
      throw new Error(apiMsg || `Erro na API Gemini (HTTP ${response.status}).`);
    }

    const candidate = data && data.candidates && data.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    const rawText = Array.isArray(parts) ? parts.map(p => p.text || '').join('') : '';

    if (!rawText.trim()) {
      throw new Error('A API retornou uma resposta vazia.');
    }

    const cleanText = sanitizeTermOutput(rawText);
    const audit = auditGeneratedTerm(cleanText);
    return { text: cleanText, audit };
  }

  global.CejuscGemini = {
    MODEL,
    generateTermWithGemini,
    auditGeneratedTerm
  };
})(window);
