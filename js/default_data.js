/* ==========================================================================
   js/default_data.js — Base Oficial do CEJUSC Empresarial (TJAP • SEBRAE/AP)
   ========================================================================== */

(function (global) {
  'use strict';

  // 4 Prepostas Oficiais Frequentes (com CPF automático)
  const PREPOSTOS_OFICIAIS = [
    {
      id: 'prep_nathalia',
      nome: 'Nathalia Nayelly Marques Lisboa',
      cpf: '044.889.932-90',
      genero: 'F',
      oficial: true
    },
    {
      id: 'prep_klayanne',
      nome: 'Klayanne Francimary Feitosa Seabra',
      cpf: '928.338.102-53',
      genero: 'F',
      oficial: true
    },
    {
      id: 'prep_ane',
      nome: 'Ane Manoelle Silva Oliveira',
      cpf: '007.323.242-46',
      genero: 'F',
      oficial: true
    },
    {
      id: 'prep_victoria',
      nome: 'Victoria Bezerra da Silva',
      cpf: '034.855.912-70',
      genero: 'F',
      oficial: true
    }
  ];

  // Magistrados da Pauta em ordem alfabética (Eleusa com S — padrão)
  const JUIZES = [
    {
      id: 'eleusa',
      nome: 'Eleusa da Silva Muniz',
      curto: 'Dra. Eleusa Muniz',
      genero: 'F'
    },
    {
      id: 'luiza',
      nome: 'Luiza Vaz Domingues Moreno',
      curto: 'Dra. Luiza Moreno',
      genero: 'F'
    },
    {
      id: 'marconi',
      nome: 'Marconi Marinho Pimenta',
      curto: 'Dr. Marconi Pimenta',
      genero: 'M'
    }
  ];

  // Conciliadores da Pauta em ordem alfabética
  // ODJAN CRÍSTIAN GUIMARÃES PAES LIMA omite a cláusula de supervisão (titular: true)
  const CONCILIADORES = [
    {
      id: 'ariane',
      nome: 'ARIANE KETELLY MARCIEL SANTOS',
      curto: 'Ariane Santos',
      genero: 'F',
      titular: false
    },
    {
      id: 'glaucicleia',
      nome: 'GLAUCICLEIA GOMES BARBOSA',
      curto: 'Glaucicleia Barbosa',
      genero: 'F',
      titular: false
    },
    {
      id: 'igor',
      nome: 'IGOR DIAS DA SILVA',
      curto: 'Igor Dias',
      genero: 'M',
      titular: false
    },
    {
      id: 'julia',
      nome: 'JULIA FIGUEIREDO ROCHA',
      curto: 'Julia Figueiredo',
      genero: 'F',
      titular: false
    },
    {
      id: 'lethycia',
      nome: 'LETHYCIA DEL CASTILLA PONTES',
      curto: 'Lethycia Pontes',
      genero: 'F',
      titular: false
    },
    {
      id: 'nara',
      nome: 'NARA DOS SANTOS CORREA',
      curto: 'Nara Correa',
      genero: 'F',
      titular: false
    },
    {
      id: 'odjan',
      nome: 'ODJAN CRÍSTIAN GUIMARÃES PAES LIMA',
      curto: 'Odjan Paes Lima',
      genero: 'M',
      titular: true
    }
  ];

  const SUPERVISOR = 'ODJAN CRÍSTIAN GUIMARÃES PAES LIMA';

  // Turnos exatos: 08:30 até 11:00 e 14:00 até 17:00, intervalos de 15 min
  const HORARIOS_MANHA = [
    '08:30', '08:45', '09:00', '09:15', '09:30',
    '09:45', '10:00', '10:15', '10:30', '10:45', '11:00'
  ];

  const HORARIOS_TARDE = [
    '14:00', '14:15', '14:30', '14:45', '15:00',
    '15:15', '15:30', '15:45', '16:00', '16:15',
    '16:30', '16:45', '17:00'
  ];

  const HORARIOS_PAUTA = HORARIOS_MANHA.concat(HORARIOS_TARDE);

  // Modelos Oficiais de Desfecho (10 modelos)
  const MODELOS_DESFECHO = [
    {
      id: 'acordo_conhecimento',
      titulo: 'Acordo — Conhecimento',
      subtitulo: 'Homologação com extinção (art. 487, III, b, CPC c/c art. 22, Lei 9.099/95)',
      tipoDecisao: 'SENTENÇA',
      fase: 'conhecimento'
    },
    {
      id: 'acordo_execucao',
      titulo: 'Acordo — Execução',
      subtitulo: 'Homologação com arquivamento independente de intimação',
      tipoDecisao: 'SENTENÇA',
      fase: 'execucao'
    },
    {
      id: 'redesignacao_novo_endereco',
      titulo: 'Redesignação / Novo Endereço',
      subtitulo: 'Nova data pela Secretaria com mandado no endereço indicado ou prazo',
      tipoDecisao: 'DESPACHO',
      fase: null
    },
    {
      id: 'revelia_art20',
      titulo: 'Revelia — Art. 20 (Lei 9.099/95)',
      subtitulo: 'Decretação de revelia com conclusão para sentença ou AIJ',
      tipoDecisao: 'DESPACHO',
      fase: null
    },
    {
      id: 'consulta_secretaria',
      titulo: 'Consulta à Secretaria',
      subtitulo: 'Mandado pendente de devolução ou Carta Precatória',
      tipoDecisao: 'DESPACHO',
      fase: null
    },
    {
      id: 'indeferimento_pesquisa_eleusa',
      titulo: 'Indeferimento Pesquisa de Endereço (Dra. Eleusa)',
      subtitulo: 'Prazo de 15 dias sob pena de extinção (art. 20, § 4º, Res. 001/96)',
      tipoDecisao: 'DESPACHO',
      fase: null
    },
    {
      id: 'extincao_art51',
      titulo: 'Extinção — Art. 51, I (Ausência da Autora)',
      subtitulo: 'Extinção sem resolução do mérito por ausência injustificada',
      tipoDecisao: 'SENTENÇA',
      fase: null
    },
    {
      id: 'obito',
      titulo: 'Falecimento / Óbito',
      subtitulo: 'Providência diante da notícia ou certidão de óbito da parte passiva',
      tipoDecisao: 'DESPACHO',
      fase: null
    },
    {
      id: 'empresa_baixada',
      titulo: 'Empresa Baixada',
      subtitulo: 'Providência diante da baixa cadastral da empresa requerida/executada',
      tipoDecisao: 'DESPACHO',
      fase: null
    },
    {
      id: 'infrutifera',
      titulo: 'Audiência Infrutífera',
      subtitulo: 'Sem composição amigável — devolução à Vara de origem',
      tipoDecisao: 'DESPACHO',
      fase: null
    }
  ];

  // Motivos de Ausência — Polo Ativo
  const AUSENCIA_ATIVO_OPCOES = [
    { id: 'injustificada', label: 'Ausência injustificada (Extinção Art. 51, I)' },
    { id: 'peticionou', label: 'Ausente, mas peticionou nos autos' },
    { id: 'so_advogado', label: 'Presente apenas o Advogado' }
  ];

  // Motivos de Ausência — Polo Passivo
  const AUSENCIA_PASSIVO_OPCOES = [
    { id: 'mandado_negativo', label: 'Não citado — Mandado/AR negativo' },
    { id: 'sem_retorno', label: 'Não citado — Sem retorno do mandado' },
    { id: 'revelia', label: 'Citado — Revelia' },
    { id: 'obito', label: 'Falecimento / Óbito' },
    { id: 'peticionou', label: 'Peticionou nos autos' },
    { id: 'empresa_baixada', label: 'Empresa baixada' }
  ];

  global.CejuscData = {
    PREPOSTOS: PREPOSTOS_OFICIAIS,
    PREPOSTOS_OFICIAIS,
    JUIZES,
    CONCILIADORES,
    SUPERVISOR,
    HORARIOS_MANHA,
    HORARIOS_TARDE,
    HORARIOS_PAUTA,
    MODELOS_DESFECHO,
    AUSENCIA_ATIVO_OPCOES,
    AUSENCIA_PASSIVO_OPCOES
  };
})(window);
