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
      cpf: '',
      genero: 'F',
      oficial: true
    },
    {
      id: 'prep_klayanne',
      nome: 'Klayanne Francimary Feitosa Seabra',
      cpf: '',
      genero: 'F',
      oficial: true
    },
    {
      id: 'prep_ane',
      nome: 'Ane Manoelle Silva Oliveira',
      cpf: '',
      genero: 'F',
      oficial: true
    },
    {
      id: 'prep_victoria',
      nome: 'Victoria Bezerra da Silva',
      cpf: '',
      genero: 'F',
      oficial: true
    }
  ];

  // CPFs embaralhados (AES-GCM): o repositório é público. A senha não fica no código.
  const COFRE_CPFS = {"salt": "jJRrayv38+525vYD9kBB1A==", "iv": "+QeiogcwkxkJ4DdD", "dados": "YJ6AuZdg2hx94Fap0uYU3MQjIJzQNAWXnCJONun/uzwFuR2Sz82akb33d80/Nynp6TTiupIvr4HgLA3oOWEPKPy/AOdXxVIgOLXthfezpZ4Q0olO9JHqX/NCZm4mq65cAorlUekEZM5+cKKxKfl9Au0asEeHroxY40NrAS9MahGbDiG+dthXt5OsMajwXA8Fn3XOnEYmfw=="};
  let cpfsSalvos = {};
  try { cpfsSalvos = JSON.parse(global.localStorage.getItem('cejusc_cpfs_prepostos')) || {}; } catch (e) { /* sem armazenamento */ }
  PREPOSTOS_OFICIAIS.forEach(p => { p.cpf = cpfsSalvos[p.id] || ''; });

  async function liberarCpfs(senha) {
    const bytes = t => Uint8Array.from(global.atob(t), c => c.charCodeAt(0));
    const s = global.crypto.subtle;
    const base = await s.importKey('raw', new TextEncoder().encode(senha.trim().toLowerCase()), 'PBKDF2', false, ['deriveKey']);
    const chave = await s.deriveKey({ name: 'PBKDF2', salt: bytes(COFRE_CPFS.salt), iterations: 600000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const aberto = await s.decrypt({ name: 'AES-GCM', iv: bytes(COFRE_CPFS.iv) }, chave, bytes(COFRE_CPFS.dados));
    const cpfs = JSON.parse(new TextDecoder().decode(aberto));
    PREPOSTOS_OFICIAIS.forEach(p => { p.cpf = cpfs[p.id] || ''; });
    try { global.localStorage.setItem('cejusc_cpfs_prepostos', JSON.stringify(cpfs)); } catch (e) { /* vale só nesta aba */ }
  }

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

  // Modelos Oficiais de Desfecho — preenchido automaticamente por modelos/catalogo_modelos.js
  const MODELOS_DESFECHO = [];

  // Motivos de Ausência — Polo Ativo
  const AUSENCIA_ATIVO_OPCOES = [
    { id: 'injustificada', label: 'Ausência injustificada (Extinção Art. 51, I)' },
    { id: 'peticionou', label: 'Ausente, mas peticionou nos autos' },
    { id: 'so_advogado', label: 'Presente apenas o Advogado' }
  ];

  // Motivos de Ausência — Polo Passivo (Situação Citatória / Intimatória)
  const AUSENCIA_PASSIVO_OPCOES = [
    { id: 'mandado_negativo', label: 'Citação negativa (não localizado / mudou-se)' },
    { id: 'sem_retorno', label: 'Mandado sem retorno (aguardando devolução)' },
    { id: 'carta_precatoria', label: 'Carta Precatória (sem cumprimento / aguardando devolução)' },
    { id: 'revelia', label: 'Citação positiva (sem comparecimento / revelia)' },
    { id: 'obito', label: 'Falecimento / Óbito' },
    { id: 'peticionou', label: 'Peticionou nos autos' },
    { id: 'empresa_baixada', label: 'Empresa baixada' }
  ];

  // Cadastro fixo de endereços de empresas recorrentes (preenchimento automático da Coluna E na Ficha)
  const ENDERECOS_EMPRESAS_CEJUSC = {
    'C. A. CARVALHO NETO LTDA': 'Rua: Marabá (LOT.PARQUE DOS BURITIS), nº 918, Infraero, CEP n° 68.908-808',
    'CM PONTES DA CUNHA': 'Rua São Paulo, nº 301, Bairro Pacoval, CEP: 68.908-370, Macapá/AP.',
    'F. DOS SANTOS SILVA': 'Avenida Coqueiro, n°. 710, Brasil Novo, CEP: 68.909-315, Macapá/AP',
    'DR DISTRIBUIDORA LTDA EPP': 'Avenida Henrique Galúcio, N° 2170, Centro, CEP: 68.900-115 - Macapá/AP',
    'C. A. TERTULIANO': 'Avenida Pedro Lazarino, nº 423-A, Bairro Beirol, CEP 68.902-080, Macapá/AP.',
    'A. E. OLIVEIRA DA SILVA': 'Avenida Senador Nilo Coelho, nº 200, Bairro: Remédios, CEP: 68.927-066, Santana/AP.',
    'A CORREIA LIMA': 'Rua: Presidente Tancredo Neves, n° 297, Paraíso, CEP: 68.928-081, Santana/AP',
    'A APARECIDO PINTO': 'Rua Manoel Eudóxio Pereira, Nº 3542, Beirol, Zona Sul, CEP: 68.902-000',
    'C NEVES DOS SANTOS STUDIO FOTOGRAFICO LTDA': 'Avenida Rômulo Maiorana, nº 520, Bairro Marco, na cidade de Belém - PA, CEP: 66.093-005',
    'IMMES - INSTITUTO MACAPAENSE DE ENSINO SUPERIOR S.S LTDA': 'Rua Jovino Dinoá, nº 2.085, Bairro Central, CEP: 68.900-075, Macapá'
  };

  global.CejuscData = {
    PREPOSTOS: PREPOSTOS_OFICIAIS,
    PREPOSTOS_OFICIAIS,
    liberarCpfs,
    JUIZES,
    CONCILIADORES,
    SUPERVISOR,
    HORARIOS_MANHA,
    HORARIOS_TARDE,
    HORARIOS_PAUTA,
    MODELOS_DESFECHO,
    AUSENCIA_ATIVO_OPCOES,
    AUSENCIA_PASSIVO_OPCOES,
    ENDERECOS_EMPRESAS_CEJUSC
  };
})(window);
