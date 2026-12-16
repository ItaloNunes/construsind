// Conteúdo oficial da Construsind 2027 (fonte: apresentação "Instituições e Expositores").
// Tudo que aparece na landing page sai daqui; para mudar um texto ou valor, mude só este arquivo.

export const FEIRA = {
  nome: 'Construsind 2027',
  subtitulo: 'Feira da Construção Civil · Sinduscon Oeste',
  edicao: '3ª edição',
  datas: '18 a 20 de março de 2027',
  datasCurtas: '18—20.03.2027',
  local: 'Requinte Buffet',
  cidade: 'Mossoró/RN',
  // Abertura da exposição de estandes no primeiro dia (horário de Brasília).
  abertura: '2027-03-18T16:00:00-03:00',
  realizacao: 'Sinduscon Oeste RN',
  filiacao: 'Filiado à FIERN e à CBIC',
  telefone: '+55 84 8726-6324',
  whatsapp: '558487266324',
  secretaria: 'Melissa, secretária executiva',
  atendimento: 'Segunda a sexta, das 8h às 12h e das 14h às 18h',
  comercializacao: 'Personal Marketing',
  frase: 'Associe sua marca ao principal ambiente de negócios, conhecimento e relacionamento da construção civil no Oeste Potiguar.',
};

export const CATEGORIAS = [
  'Materiais', 'Acabamentos', 'Serviços', 'Máquinas', 'Equipamentos',
  'Casas', 'Apartamentos', 'Terrenos', 'Sustentabilidade', 'Inovação',
];

// Comparativo 2025 × 2026. "valor" numérico serve para animar as barras.
export const CRESCIMENTO = [
  { rotulo: 'Visitantes', antes: 2400, depois: 8000, fmt: 'int', variacao: '+233%' },
  { rotulo: 'Estandes vendidos', antes: 51, depois: 80, fmt: 'int', variacao: '+57%' },
  { rotulo: 'Programação científica', antes: 8, depois: 23, fmt: 'h', variacao: '+188%' },
  { rotulo: 'Vendas apuradas', antes: 2.5, depois: 31.8, fmt: 'mi', variacao: '12,7×' },
] as const;

export const TAMANHO_2026 = [
  { valor: 8000, fmt: 'int', rotulo: 'visitantes' },
  { valor: 80, fmt: 'int', rotulo: 'estandes vendidos de 90', sufixo: '/90' },
  { valor: 23, fmt: 'h', rotulo: 'de programação científica' },
  { valor: 14, fmt: 'h', rotulo: 'de programação cultural' },
] as const;

export const PESQUISA = [
  { pct: 75, titulo: 'Prospecção', texto: 'avaliaram como alta ou muito alta a prospecção e a realização de negócios', cor: '#FF7A00' },
  { pct: 81, titulo: 'Orçamentos', texto: 'avaliaram de média a muito alta a geração de orçamentos', cor: '#0B1F55' },
  { pct: 87, titulo: 'Próxima edição', texto: 'querem voltar com estande na próxima edição', cor: '#1565C0' },
];

export const RODADA = {
  valor: 6944357.74,
  reunioes: 119,
  ancoras: 11,
  fornecedores: 24,
};

export const DIMENSOES = [
  { titulo: 'Feira e exposição', texto: 'Contato direto com quem compra, especifica e decide. São 90 estandes em um único percurso.', imagem: 'feira-estandes' },
  { titulo: 'Arena científica', texto: 'Mesa redonda inédita e palestras ao longo dos três dias, com SEMPAT e ALCONPAT Brasil.', imagem: 'feira-palco' },
  { titulo: 'Rodadas de negócios', texto: 'Encontros comerciais organizados para gerar resultado: quem vende e quem compra na mesma mesa.', imagem: 'feira-convivencia' },
  { titulo: 'Cultura', texto: 'Talentos e artistas da região no palco, todas as noites, das 20h às 22h.', imagem: 'feira-abertura' },
  { titulo: 'Inclusão', texto: 'Uma feira conectada à sociedade e acessível, com ilhas para associações de pessoas com deficiência.', imagem: 'feira-lounge' },
];

export const PLANTA_FATOS = [
  { valor: '90', rotulo: 'estandes de 9 m²' },
  { valor: '10 × 4 m', rotulo: 'palco principal' },
  { valor: '2', rotulo: 'ilhas PCD para associações' },
  { valor: '2', rotulo: 'salas de vidro / TV' },
];

export type Atividade = { inicio: string; fim: string; titulo: string; nota?: string; local?: string };
export const PROGRAMACAO: { dia: string; semana: string; data: string; itens: Atividade[] }[] = [
  {
    dia: '18', semana: 'Quinta-feira', data: '18 de março',
    itens: [
      { inicio: '17:00', fim: '18:45', titulo: 'Mesa redonda', nota: 'Novidade 2027', local: 'Arena científica' },
      { inicio: '19:00', fim: '20:00', titulo: 'Cerimônia de abertura do evento', local: 'Palco principal' },
    ],
  },
  {
    dia: '19', semana: 'Sexta-feira', data: '19 de março',
    itens: [
      { inicio: '14:00', fim: '18:00', titulo: 'Rodada de Negócios', local: 'Salas de negócios' },
      { inicio: '18:30', fim: '22:00', titulo: 'SEMPAT 2027', nota: 'Palestras e minicursos', local: 'Arena científica' },
    ],
  },
  {
    dia: '20', semana: 'Sábado', data: '20 de março',
    itens: [{ inicio: '16:00', fim: '22:00', titulo: 'Arena Científica', local: 'Piso superior' }],
  },
];

export const PARALELO: Atividade[] = [
  { inicio: '16:00', fim: '22:00', titulo: 'Exposição de estandes' },
  { inicio: '18:00', fim: '20:00', titulo: 'Receptivo' },
  { inicio: '20:00', fim: '22:00', titulo: 'Apresentações culturais' },
];

export type Cota = {
  nome: 'Ouro' | 'Prata';
  valor: number;
  chamada: string;
  itens: { texto: string; incluso: boolean }[];
};

export const COTAS: Record<'expositores' | 'instituicoes', { titulo: string; quem: string; resumo: string; cotas: Cota[] }> = {
  expositores: {
    titulo: 'Empresas expositoras',
    quem: 'Indústrias, lojas, fornecedores e prestadores de serviço que querem vender e gerar negócios na feira.',
    resumo: 'Seu estande no centro do principal encontro da construção civil do Oeste Potiguar.',
    cotas: [
      {
        nome: 'Ouro', valor: 15000, chamada: 'Destaque e conteúdo para a sua marca.',
        itens: [
          { texto: 'Estande de 9 m²', incluso: true },
          { texto: 'Apresentação do produto', incluso: true },
          { texto: 'Destaque nos canais do evento', incluso: true },
          { texto: 'Visita e material produzido por influenciadoras do evento', incluso: true },
          { texto: 'Presença nos canais do evento', incluso: true },
          { texto: 'Conexão com visitantes e profissionais', incluso: true },
        ],
      },
      {
        nome: 'Prata', valor: 10000, chamada: 'Presença garantida na feira.',
        itens: [
          { texto: 'Estande de 9 m²', incluso: true },
          { texto: 'Apresentação do produto', incluso: false },
          { texto: 'Destaque nos canais do evento', incluso: false },
          { texto: 'Visita e material produzido por influenciadoras do evento', incluso: false },
          { texto: 'Presença nos canais do evento', incluso: true },
          { texto: 'Conexão com visitantes e profissionais', incluso: true },
        ],
      },
    ],
  },
  instituicoes: {
    titulo: 'Instituições parceiras',
    quem: 'Bancos, entidades e marcas que querem visibilidade e relacionamento com todo o setor.',
    resumo: 'Sua marca entra na conversa do setor antes, durante e depois da feira.',
    cotas: [
      {
        nome: 'Ouro', valor: 35000, chamada: 'Presença máxima em toda a jornada.',
        itens: [
          { texto: 'Estande de 9 m²', incluso: true },
          { texto: 'Assessoria de imprensa', incluso: true },
          { texto: 'Painel de LED', incluso: true },
          { texto: 'Tráfego pago', incluso: true },
          { texto: 'Podcast', incluso: true },
          { texto: 'Outdoor', incluso: true },
          { texto: 'TV e rádios', incluso: true },
        ],
      },
      {
        nome: 'Prata', valor: 20000, chamada: 'Presença estratégica e conexão direta.',
        itens: [
          { texto: 'Estande de 9 m²', incluso: true },
          { texto: 'Assessoria de imprensa', incluso: true },
          { texto: 'Painel de LED', incluso: true },
          { texto: 'Tráfego pago', incluso: true },
          { texto: 'Podcast', incluso: false },
          { texto: 'Outdoor', incluso: false },
          { texto: 'TV e rádios', incluso: false },
        ],
      },
    ],
  },
};

export const JORNADA = [
  { titulo: 'Antes', texto: 'Campanha, imprensa e mídia' },
  { titulo: 'Durante', texto: 'Estande, palco e ativações' },
  { titulo: 'Relacionamento', texto: 'Conteúdo e networking' },
  { titulo: 'Legado', texto: 'Autoridade e lembrança' },
];

export const AMPLIFICACAO = [
  { titulo: 'Assessoria de imprensa', texto: 'Repercussão editorial e veículos' },
  { titulo: 'Painel de LED', texto: 'Presença visual de alto impacto' },
  { titulo: 'Tráfego pago', texto: 'Alcance e frequência para a campanha' },
  { titulo: 'Podcast', texto: 'Conteúdo, entrevistas e transmissão' },
  { titulo: 'Outdoor', texto: 'Presença urbana na cota Ouro' },
  { titulo: 'TV e rádios', texto: 'Cobertura regional na cota Ouro' },
  { titulo: 'Estande próprio', texto: 'Relacionamento no centro da feira' },
];

export const GALERIA = [
  { src: 'feira-multidao', legenda: 'Corredores lotados na edição 2026' },
  { src: 'feira-castel', legenda: 'Estandes de marcas da região' },
  { src: 'feira-abertura', legenda: 'Cerimônia de abertura' },
  { src: 'feira-corredor', legenda: 'Oito mil visitantes em três dias' },
  { src: 'feira-placa', legenda: 'Construsind 2026' },
  { src: 'feira-noite', legenda: 'Exposição até as 22h' },
];

export const RENDERS = [
  { src: '3d-externa', titulo: 'A feira vista de cima', legenda: 'Área externa na Rua Dracon de Albuquerque: duas entradas, Arena Inovação, casa steel frame e máquinas.', inteira: true },
  { src: '3d-fachada', titulo: 'Chegada', legenda: 'Entrada principal do Requinte Buffet com a marca Construsind e FIERN.' },
  { src: '3d-rua', titulo: 'Rua Dracon de Albuquerque', legenda: 'A rua vira área de exposição: máquinas e equipamentos ao ar livre, ao lado da entrada.' },
  { src: '3d-maquinas', titulo: 'Máquinas na rua', legenda: 'Vista de cima da área externa, com espaço para equipamentos de grande porte.' },
  { src: '3d-hall', titulo: 'Hall de recepção', legenda: 'Credenciamento e boas-vindas, com acesso direto ao pavilhão.' },
  { src: '3d-mezanino', titulo: 'Pavilhão de estandes', legenda: 'Os corredores de estandes vistos do mezanino.' },
  { src: '3d-pavilhao', titulo: 'Vista aérea do pavilhão', legenda: 'Os 90 estandes organizados em um único percurso.' },
  { src: '3d-planta', titulo: 'Arena científica', legenda: 'No piso superior: auditório para palestras e minicursos, com área de convivência.' },
];
