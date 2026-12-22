const NOTIFS = [];
const VOLUNT = [];
const ONG_PEND = [];
const ONGS = [];
const POSTS = [];
const COMMENTS = [];
const DONATIONS = [];
const DEMANDS = [];
const TRANSP = [];
const STORIES = [];
const CHATS = [];
const REPORTS = [];
const AUDIT = [];

const USER = {
  nome: '',
  sobrenome: '',
  apelido_unico: '',
  bio: '',
  avatar_url: '',
  banner_url: '',
  bannerCor: '',
  cpf: '',
  plano: 'GRATUITO',
  apoios: [],
  social: {},
  causas: [],
  end: {},
  tel: {},
  pix: [],
  cartoes: [],
};

/* Preço mensal (R$) dos planos pagos. O valor de cada benefício e o total estão em views/plans.js (PLANOS).
   O anual equivale a ~2 meses grátis. */
const PRECOS = {
  APOIADOR: 9.9,
  PRO: 44.9,
};

const PRECOS_ANUAL = {
  APOIADOR: 99,
  PRO: 449,
};

const CAUSAS = [
  'Combate à fome',
  'Educação',
  'Saúde',
  'Proteção animal',
  'Meio ambiente',
  'Moradia',
  'Infância e juventude',
  'Idosos',
  'Cultura e esporte',
  'Inclusão e acessibilidade',
];

const DASH = {
  periodos: {
    dia: [],
    semana: [],
    mes: [],
  },
};

const FIN = [];
const ESTOQUE = [];

const ADMIN = {
  volume: null,
  ongsAtivas: null,
};

/* DEMO quando a sessão foi criada com ?demo ou quando o app é aberto sem o bridge (sem sessão).
   Sessão real (login no back) = DEMO desligado: sem latência simulada (ver src/bridge.js). */
const DEMO = !window.__civvoSessao || !!window.__civvoSessao.demo;

let MOSTRAR_SELETOR = true;

const LOGIN_URL = '#/sair';

if (DEMO) {
  Object.assign(USER, {
    nome: 'Felipe',
    sobrenome: 'Gonçalves',
    apelido_unico: 'felipe.g',
    bio: 'Apoiador de causas sociais e voluntário em educação e segurança alimentar na Zona Leste.',
    bannerCor: '#39677e',
    causas: ['Educação', 'Combate à fome', 'Infância e juventude'],
    apoios: [1, 2],
    end: { cep: '08470-000', estado: 'SP', rua: 'Av. dos Metalúrgicos, 420', bairro: 'Cidade Tiradentes', cidade: 'São Paulo' },
    tel: { ddd: '11', numero: '988887777', whats: true },
    social: { instagram: 'https://instagram.com/civvo.projeto' },
    pix: [{ id: 1, tipo: 'E-mail', chave: 'felipe.demo@civvo.org' }],
  });

  ONGS.push(
    {
      id: 1,
      name: 'Instituto Esperança',
      razao: 'Instituto Esperança de Ação Comunitária',
      cnpj: '12.345.678/0001-90',
      cnae: '9499-5/00',
      cat: 'Combate à fome, Educação',
      city: 'São Paulo',
      bio: 'Atendemos mais de 400 famílias na Cidade Tiradentes com reforço escolar, oficinas culturais e cestas básicas mensais.',
      plano: 'PRO',
      transp: '94%',
      followers: 1280,
      bannerCor: '#2d4f61',
      social: { instagram: 'https://instagram.com/institutoesperanca', youtube: 'https://youtube.com/@institutoesperanca' },
      estatuto: {
        missao: 'Garantir alimentação digna e acesso à educação complementar para crianças e jovens.',
        objetivos: 'Ampliar as oficinas de tecnologia e alcançar 600 famílias atendidas até o fim do ano.',
        gestao: 'Conselho comunitário eleito bienalmente com prestação de contas aberta.',
      },
      governanca: ['Ana Beatriz Silva', 'Carlos Eduardo Souza'],
      certidoes: { federal: 'Regular', estadual: 'Regular', trabalhista: 'Regular', fgts: 'Regular' },
      h: 200,
      ver: true,
      pix: '12345678000190',
    },
    {
      id: 2,
      name: 'Casa Amiga',
      razao: 'Associação Casa Amiga da Zona Leste',
      cnpj: '98.765.432/0001-10',
      cnae: '8800-6/00',
      cat: 'Proteção animal, Meio ambiente',
      city: 'São Paulo',
      bio: 'Resgate, castração e adoção responsável de cães e gatos em situação de vulnerabilidade.',
      plano: 'GRATUITO',
      transp: '88%',
      followers: 840,
      bannerCor: '#0d9488',
      social: { instagram: 'https://instagram.com/casaamigazl' },
      estatuto: {
        missao: 'Promover o bem-estar animal e conscientização comunitária.',
        objetivos: 'Realizar 150 castrações gratuitas por trimestre.',
        gestao: 'Diretoria voluntária com relatórios trimestrais.',
      },
      governanca: ['Mariana Costa'],
      certidoes: { federal: 'Regular', estadual: 'Regular', trabalhista: 'Regular', fgts: 'Regular' },
      h: 170,
      ver: true,
      pix: 'contato@casaamiga.org',
    },
    {
      id: 3,
      name: 'Projeto Horizonte',
      razao: 'Centro Cultural Projeto Horizonte',
      cnpj: '45.678.912/0001-33',
      cnae: '9493-6/00',
      cat: 'Cultura e esporte, Inclusão e acessibilidade',
      city: 'São Paulo',
      bio: 'Esporte adaptado, música e inclusão digital para jovens da periferia.',
      plano: 'GRATUITO',
      transp: '82%',
      followers: 510,
      bannerCor: '#4f46e5',
      social: {},
      estatuto: { missao: 'Incluir jovens através da arte e do esporte.', objetivos: 'Equipar a sala de informática.', gestao: 'Coordenadoria participativa.' },
      governanca: ['Rafael Lima'],
      certidoes: {},
      h: 245,
      ver: false,
      pix: '',
    }
  );

  POSTS.push(
    {
      id: 101,
      ong: 1,
      kind: 'CAMPANHA',
      text: 'Mutirão de Inverno 2026: estamos arrecadando recursos para montar 200 kits com alimentos, cobertores e material escolar para famílias de Cidade Tiradentes.',
      imgs: [],
      likes: 48,
      comments: 2,
      liked: true,
      time: 'há 2 h',
      boosted: true,
      boostEnd: '30/12/2026',
      camp: { id: 1, meta: 8000, atual: 5450, limite: '30/12/2026', status: 'EM_ANDAMENTO' },
      vol: null,
    },
    {
      id: 102,
      ong: 2,
      kind: 'VOLUNTARIO',
      text: 'Precisamos de voluntários para a feira de adoção deste sábado! Apoio na organização do espaço, recepção de adotantes e orientação de cuidados.',
      imgs: [],
      likes: 31,
      comments: 1,
      liked: false,
      time: 'há 5 h',
      boosted: false,
      camp: null,
      vol: { vagas: 8, local: 'Presencial', necessidades: 'Disponibilidade sábado das 9h às 15h e carinho por animais.', ate: '28/12/2026' },
    },
    {
      id: 103,
      ong: 3,
      kind: 'POST',
      text: 'Fechamos a semana com 35 novos alunos inscritos nas oficinas de violão e programação básica. Obrigado a cada apoiador que fortalece o Projeto Horizonte!',
      imgs: [],
      likes: 27,
      comments: 0,
      liked: false,
      time: 'ontem',
      boosted: false,
      camp: null,
      vol: null,
    }
  );

  COMMENTS.push(
    { id: 1, post: 101, parent: null, user: 'marina.s', nome: 'Marina Souza', h: 120, text: 'Acabei de contribuir via Pix! Parabéns pelo trabalho lindo na região.', time: '16/12/2026' },
    { id: 2, post: 101, parent: 1, user: 'Instituto Esperança', nome: 'Instituto Esperança', h: 200, text: 'Muito obrigado, Marina! Cada apoio faz diferença direta para as famílias.', time: '16/12/2026' },
    { id: 3, post: 102, parent: null, user: 'felipe.g', nome: 'Felipe Gonçalves', h: 200, text: 'Quero muito participar no sábado!', time: '16/12/2026' }
  );

  DONATIONS.push(
    { id: 501, ong_id: 1, ong: 'Instituto Esperança', ong_nome: 'Instituto Esperança', valor: 50, metodo: 'PIX', status: 'APROVADO', data: '14/12/2026', created_at: '2026-12-14T15:00:00Z' },
    { id: 502, ong_id: 2, ong: 'Casa Amiga', ong_nome: 'Casa Amiga', valor: 25, metodo: 'PIX', status: 'APROVADO', data: '10/12/2026', created_at: '2026-12-10T18:30:00Z' }
  );

  NOTIFS.push(
    { kind: 'CAMPANHA', text: 'Instituto Esperança iniciou a campanha Mutirão de Inverno 2026.', time: 'há 2 h', href: '#/post/101' },
    { kind: 'VOLUNTARIADO', text: 'Casa Amiga abriu 8 vagas de voluntariado para a feira de adoção.', time: 'há 5 h', href: '#/post/102' },
    { kind: 'DOAÇÃO', role: 'doador', text: 'Sua doação de R$ 50,00 para Instituto Esperança foi aprovada.', time: 'há 2 d', href: '#/recibo/501' }
  );

  DEMANDS.push(
    { id: 1, ong: 1, titulo: 'Compra de 200 cestas básicas', status: 'EM ARRECADAÇÃO' },
    { id: 2, ong: 1, titulo: 'Relatório de transparência Q4', status: 'CONCLUÍDO' }
  );

  REPORTS.push(
    { id: 1, titulo: 'Comentário #44 em análise', motivo: 'Possível spam denunciado por usuário.', status: 'PENDENTE', data: '16/12/2026' }
  );
}
