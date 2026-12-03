/* Dados reais do back-end (modo não-DEMO): feed e momentos → POSTS / ONGS / VOLUNT / STORIES. */

const TIPO_POST = { POST: 'POST', CAMPANHA: 'CAMPANHA', VOLUNTARIADO: 'VOLUNTARIO' };

let FEED_PROMISE = null;
let FEED_ERRO = '';

function tempoRelativo(v) {
  const t = new Date(v).getTime();
  if (!t) return '';

  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'agora';
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  if (s < 7 * 86400) return `há ${Math.floor(s / 86400)} d`;
  return dia(String(v));
}

const adaptApi = {
  ong: (r) => ({
    id: r.ong_id,
    name: r.ong_nome || 'ONG',
    logo: imgOk(r.ong_logo || r.ong_avatar),
    cnpj: r.ong_cnpj || '',
    cat: '',
    city: '',
    bio: '',
    plano: 'GRATUITO',
    transp: '',
    followers: +r.ong_seguidores || 0,
    social: {},
    estatuto: {},
    governanca: [],
    certidoes: {},
    h: (r.ong_id * 70) % 360,
    ver: !!r.is_verified /* selo azul: o feed devolve is_verified (perfil 100% preenchido) */,
    admin: !!r.ong_is_admin || ADMIN_IDS.has(String(r.ong_id)), /* selo laranja: o feed/busca precisam devolver ong_is_admin (ONGS_PROFILES.is_admin) */
  }),

  momento: (r) => ({
    id: r.id ?? null,
    criado: r.created_at ? new Date(r.created_at).getTime() : 0,
    src: r.media_url,
    caption: r.caption || '',
    exp: r.expires_at ? new Date(r.expires_at).getTime() : 0,
  }),

  post: (r, curtidos) => {
    const kind = TIPO_POST[r.type] || 'POST';
    const liked = curtidos.has(r.id || r.post_id);
    const ativoImpulso = !!r.is_boosted && (!r.boosted_until || new Date(r.boosted_until) > new Date());
    const postId = r.id || r.post_id;

    return {
      id: postId,
      ong: r.ong_id,
      kind,
      text: r.caption || r.content || '',
      title: '',
      imgs: (r.media || []).filter((m) => m.media_type != 'VIDEO').map((m) => imgOk(m.file_url)).filter(Boolean),
      likes: Math.max(+(r.total_likes ?? r.likes_count ?? r.likes) || 0, liked ? 1 : 0),
      comments: +(r.total_comments ?? r.comments_count ?? r.comments) || 0,
      liked,
      edited: !!r.is_edited,
      dialogo: r.type == 'DIALOGO',
      videos: (r.media || []).filter((m) => m.media_type == 'VIDEO').map((m) => imgOk(m.file_url) || m.file_url).filter(Boolean),
      time: tempoRelativo(r.created_at),
      boosted: ativoImpulso,
      boostEnd: r.boosted_until ? dia(r.boosted_until) : '',
      camp:
        r.meta_valor != null
          ? {
              id: r.campaign_id ?? null,
              meta: +r.meta_valor,
              atual: +r.valor_atual || 0,
              limite: dia(r.data_limite),
              status: r.campanha_status || 'EM_ANDAMENTO',
            }
          : null,
      vol:
        kind == 'VOLUNTARIO'
          ? {
              vagas: r.vagas_disponiveis ?? null,
              local: '',
              necessidades: '',
              ate: r.data_limite_inscricao ? dia(r.data_limite_inscricao) : '',
            }
          : null,
    };
  },
};

function aplicarFeedReal(feed, curtidas, candidaturas, momentos = []) {
  const curtidos = new Set(curtidas.map((p) => p.id || p.post_id));

  const meu = ME_ONG != null ? ONGS.find((o) => o.id == ME_ONG) : null;

  momentos = momentos.filter((r) => imgOk(r.media_url)); /* momento só com foto enviada pelo app */

  const porId = new Map();
  [...feed, ...momentos].forEach((r) => {
    if (!porId.has(String(r.ong_id))) porId.set(String(r.ong_id), adaptApi.ong(r));
  });
  if (meu) porId.set(String(meu.id), Object.assign(meu, porId.get(String(meu.id)) || {}));
  /* o admin ainda sem publicações não vem no feed: cria o perfil dele para o #/perfil funcionar */
  if (ROLE == 'admin' && ME_ONG != null && !porId.has(String(ME_ONG))) {
    porId.set(String(ME_ONG), {
      ...adaptApi.ong({ ong_id: ME_ONG, ong_nome: ME_ADMIN?.nome_completo || 'Administração Civvo' }),
      admin: true,
    });
  }

  ONGS.length = 0;
  ONGS.push(...porId.values());

  POSTS.length = 0;
  POSTS.push(...feed.map((r) => adaptApi.post(r, curtidos)));

  /* comentários que já vêm junto com o feed: aparecem na hora ao abrir a publicação,
     e as fotos de quem comentou começam a baixar antes de você abrir */
  const avatares = new Set();
  feed.forEach((r) => {
    if (!Array.isArray(r.comentarios)) return;
    substituirComentarios(r.id || r.post_id, r.comentarios);
    r.comentarios.forEach((c) => c.autor_avatar && avatares.add(otimizaAvatar(c.autor_avatar)));
  });
  [...avatares].slice(0, 40).forEach((u) => {
    const im = new Image();
    im.src = u;
  });

  STORIES.length = 0;
  const grupos = new Map();
  momentos.forEach((r) => {
    const k = String(r.ong_id);
    if (!grupos.has(k)) {
      const g = { o: r.ong_id, imgs: [] };
      grupos.set(k, g);
      STORIES.push(g);
    }
    grupos.get(k).imgs.unshift(adaptApi.momento(r));
  });

  VOLUNT.length = 0;
  candidaturas.forEach((p) =>
    VOLUNT.push({ id: 'a' + (p.id || p.post_id), ong: p.ong_id, post: (p.id || p.post_id), user: USER.apelido_unico, status: 'APROVADO', data: '' })
  );

  FEED = 1;
  FEED_N = PAG;
}

async function buscarFeedReal() {
  const opcional = (p) => p.catch(() => []);
  const [feed, curtidas, candidaturas, momentos, seguidas, vistos, meuPerfil, doacoes, seguindoLista, adminEu] = await Promise.all([
    API.listarFeed(),
    opcional(API.historicoCurtidas()),
    ROLE == 'doador' ? opcional(API.historicoVoluntariado()) : Promise.resolve([]),
    opcional(API.listarMomentos()),
    opcional(API.minhasOngsSeguidas()),
    opcional(API.momentosVistos()),
    ROLE == 'admin' ? Promise.resolve(null) : opcional(API.meuPerfil()),
    ROLE == 'doador' ? opcional(API.minhasDoacoes()) : Promise.resolve([]),
    opcional(API.minhaListaSeguindo()),
    ROLE == 'admin' ? opcional(API.adminMe()) : Promise.resolve(null),
  ]);

  if (!Array.isArray(feed)) throw new Error('Resposta inesperada do servidor.');

  /* quem é o admin logado e qual é o perfil público dele (definido antes de montar o feed) */
  if (ROLE == 'admin' && adminEu && !Array.isArray(adminEu)) {
    ME_ADMIN = adminEu;
    if (adminEu.ong_profile_id != null) {
      ME_ONG = adminEu.ong_profile_id;
      ADMIN_IDS.add(String(ME_ONG));
    }
  }

  const lista = (x) => (Array.isArray(x) ? x : []);
  aplicarFeedReal(feed, lista(curtidas), lista(candidaturas), lista(momentos));

  /* "Seu impacto" (app-shell.js) conta aprovadas em DONATIONS; sem isso ficava sempre em 0 */
  DONATIONS.length = 0;
  DONATIONS.push(...lista(doacoes));

  FOLLOW.clear();
  lista(seguidas).forEach((x) => FOLLOW.add(Number(x)));

  /* doadores que eu sigo (USERS.id): sem isso o botão "Seguindo" voltava para "Seguir" ao recarregar */
  FOLLOW_DOADORES.clear();
  lista(seguindoLista).forEach((u) => {
    if (u && u.ong_id == null && u.user_id != null) FOLLOW_DOADORES.add(Number(u.user_id));
  });
  carregarContagensMinhaConta();

  /* momentos que eu já vi (moldura cinza) */
  MOM_VISTOS.clear();
  lista(vistos).forEach((x) => MOM_VISTOS.add('m' + x));

  /* meus dados salvos no banco (perfil, foto, capa, pendências) */
  if (meuPerfil && !Array.isArray(meuPerfil) && meuPerfil.tipo) aplicarMeuPerfil(meuPerfil);
}

const atualizarFeedReal = buscarFeedReal;

function carregarFeedReal() {
  FEED_PROMISE ??= (async () => {
    try {
      await buscarFeedReal();
      FEED_ERRO = '';
    } catch (e) {
      console.error('Falha ao carregar o feed:', e);
      FEED_ERRO = e.name == 'ApiError' && e.message ? e.message : 'Não foi possível carregar o feed.';
      FEED_PROMISE = null;
    } finally {
      go();
    }
  })();

  return FEED_PROMISE;
}

function recarregarFeed() {
  FEED = 0;
  FEED_ERRO = '';
  FEED_PROMISE = null;
  go();
}