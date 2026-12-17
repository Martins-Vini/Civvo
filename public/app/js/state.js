let ROLE = 'doador',
  CUR = 1,
  SIDX = 0,
  IIDX = 0,
  TM,
  FEED = 0;

let DON = { valor: 0, met: 'PIX', cpf: '' },
  PER = 'mes',
  ONG_PLANO = 'GRATUITO',
  ONG_IMPULSOS = { mes: '', usados: 0 },
  ME_ONG = null,
  /* admin logado: { nome_completo, role_level, ong_profile_id... } (vem de GET /admin/me); o perfil público dele usa ME_ONG */
  ME_ADMIN = null;
const FOLLOW = new Set(),
  VOL = new Set();

let DFIL = 'TODAS';