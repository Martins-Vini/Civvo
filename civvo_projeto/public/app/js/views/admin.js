/* Administração.
   Painel (#/admin): denúncias de publicações, denúncias de comentários e perfis (ocultar, suspender, excluir).
   Também expõe ações de moderação reutilizadas em outras telas (post.js, profile.js):
   abrirModerarUsuario, askHideComment, admConfirmarExcluirPost e abrirTweetAdmin.
   Demo: continua como "em desenvolvimento". */

const ADM = {
  aba: 'posts',
  posts: null,
  comentarios: null,
  usuarios: null,
  erro: '',
  carregando: false,
  filtro: 'TODAS',
  q: '',
  tipo: '',
  moderados: false,
};

const DEN_STATUS = {
  PENDENTE: 'Pendente',
  ANALISADO: 'Analisada',
  IGNORADO: 'Ignorada',
};

const DURACOES = [
  ['24', '24 horas'],
  ['72', '3 dias'],
  ['168', '7 dias'],
  ['720', '30 dias'],
  ['PERMANENTE', 'Permanente'],
];

const msgErro = (e, padrao) => (e && e.name == 'ApiError' && e.message ? e.message : padrao);

const souSuperAdmin = () => (ME_ADMIN?.role_level || window.__civvoSessao?.usuario?.role_level) === 'SUPER ADMIN';

const dataHora = (v) => (v ? new Date(v).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '');

const opcoesDuracao = (id) =>
  `<select id="${id}" class="in">${DURACOES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>`;

/* texto com links clicáveis (usado pelos tweets do admin) */
const linkificar = (t) =>
  esc(t).replace(/https?:\/\/[^\s<]+/g, (u) => {
    const limpo = u.replace(/[.,;:!?)]+$/, '');
    const resto = u.slice(limpo.length);
    const href = limpo.replace(/&amp;/g, '&');
    return safeUrl(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer nofollow">${limpo}</a>${resto}` : u;
  });

/* ---------------------------------------------------------------- carregamento */
function admCarregar() {
  if (ADM.carregando) return;
  const aba = ADM.aba;
  ADM.carregando = true;

  const busca = {
    posts: () => API.listarDenuncias(),
    comentarios: () => API.listarDenunciasComentarios(),
    usuarios: () => API.adminListarUsuarios({ q: ADM.q, tipo: ADM.tipo, status: ADM.moderados ? 'MODERADOS' : '' }),
  }[aba];

  busca()
    .then((r) => {
      ADM[aba] = Array.isArray(r) ? r : [];
      ADM.erro = '';
    })
    .catch((e) => {
      console.error('Falha ao carregar o painel de administração:', e);
      ADM.erro = msgErro(e, 'Não foi possível carregar esta lista.');
    })
    .finally(() => {
      ADM.carregando = false;
      go();
    });
}

function admRecarregar() {
  ADM.erro = '';
  ADM[ADM.aba] = null;
  go();
}

function admAba(k) {
  ADM.aba = k;
  ADM.filtro = 'TODAS';
  ADM.erro = '';
  go();
}

function filtrarDenuncias(f) {
  ADM.filtro = f;
  go();
}

function admBuscarUsuarios() {
  ADM.q = ($('#admQ')?.value || '').trim();
  ADM.tipo = $('#admTipo')?.value || '';
  ADM.moderados = !!$('#admMod')?.checked;
  ADM.usuarios = null;
  go();
}

/* ---------------------------------------------------------------- denúncias */
async function mudarStatusDenuncia(id, status, btn, lista = 'posts') {
  const d = (ADM[lista] || []).find((x) => x.id == id);
  if (!d) return;

  const ok = await comEspera(btn, 'Salvando…', async () => {
    await (lista == 'posts' ? API.atualizarDenuncia(id, status) : API.atualizarDenunciaComentario(id, status));
    d.status = status;
  });

  if (!ok) return;

  toast(status == 'PENDENTE' ? 'Denúncia reaberta.' : 'Denúncia atualizada.');
  go();
}

const botoesStatus = (d, lista) =>
  d.status == 'PENDENTE'
    ? `<button class="btn light sm" onclick="mudarStatusDenuncia(${d.id}, 'ANALISADO', this, '${lista}')">Marcar como analisada</button>
       <button class="btn ghost sm" onclick="mudarStatusDenuncia(${d.id}, 'IGNORADO', this, '${lista}')">Ignorar</button>`
    : `<button class="btn ghost sm" onclick="mudarStatusDenuncia(${d.id}, 'PENDENTE', this, '${lista}')">Reabrir</button>`;

const btnPerigo = (rotulo, onclick, icone = 'trash-2') =>
  `<button class="btn ghost sm" style="color:var(--bad)" onclick="${onclick}">${lc(icone, 16)} ${rotulo}</button>`;

const nomeSeguro = (n) => esc(String(n || '').replace(/['\\]/g, ''));

const denCard = (d) => {
  const p = POSTS.find((x) => x.id == d.post_id);
  const texto = d.post_caption ?? (p ? p.text : '');
  const trecho = esc(String(texto || '').slice(0, 140)) + (String(texto || '').length > 140 ? '…' : '');
  const nomeOng = d.ong_nome || (p && ong(p.ong) ? ong(p.ong).name : 'ONG #' + d.ong_id);
  const cl = d.status == 'PENDENTE' ? 'warn' : '';

  return `
    <div class="card" style="padding:16px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
        <b>Denúncia #${d.id}</b>
        <span class="tag ${cl}" style="margin:0">${esc(DEN_STATUS[d.status] || d.status)}</span>
      </div>
      <p style="margin:8px 0"><b>Motivo:</b> ${esc(d.reason)}</p>
      <small style="color:var(--mut)">${esc(dia(d.created_at))} · por ${esc(d.autor_denuncia_email || 'usuário #' + d.user_id)}</small>
      <div class="lnk" style="margin-top:10px;display:block">
        <small style="color:var(--mut)">${esc(nomeOng)}${d.post_type == 'TWEET' ? ' · tweet' : ''}</small>
        <p style="margin:4px 0 8px">${trecho || '(sem texto)'}</p>
        ${p ? `<a href="#/post/${p.id}">Ver publicação</a>` : `<small style="color:var(--mut)">Publicação #${d.post_id}</small>`}
      </div>
      <div class="acts" style="margin-top:12px">
        ${botoesStatus(d, 'posts')}
        ${btnPerigo('Excluir publicação', `admConfirmarExcluirPost(${d.post_id})`)}
        ${d.ong_user_id ? btnPerigo('Moderar ONG', `abrirModerarUsuario(${d.ong_user_id}, '${nomeSeguro(nomeOng)}')`, 'shield') : ''}
      </div>
    </div>`;
};

const comCard = (d) => {
  const cl = d.status == 'PENDENTE' ? 'warn' : '';
  const p = POSTS.find((x) => x.id == d.comment_post_id);

  return `
    <div class="card" style="padding:16px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
        <b>Denúncia #${d.id}</b>
        <span class="tag ${cl}" style="margin:0">${esc(DEN_STATUS[d.status] || d.status)}</span>
      </div>
      <p style="margin:8px 0"><b>Motivo:</b> ${esc(d.reason)}</p>
      <small style="color:var(--mut)">${esc(dia(d.created_at))} · por ${esc(d.autor_denuncia_email || 'usuário #' + d.user_id)}</small>
      <div class="lnk" style="margin-top:10px;display:block">
        <small style="color:var(--mut)">Comentário de ${esc(d.autor_comentario_nome || 'usuário #' + d.comment_user_id)}${d.comment_hidden ? ' · oculto' : ''}</small>
        <p style="margin:4px 0 8px">${esc(String(d.comment_content || '').slice(0, 240))}</p>
        ${p ? `<a href="#/post/${p.id}">Ver publicação</a>` : ''}
      </div>
      <div class="acts" style="margin-top:12px">
        ${botoesStatus(d, 'comentarios')}
        ${d.comment_hidden ? '' : `<button class="btn light sm" onclick="askHideComment(${d.comment_id}, ${d.comment_post_id})">${lc('eye-off', 16)} Ocultar</button>`}
        ${btnPerigo('Excluir comentário', `admConfirmarExcluirComentario(${d.comment_id}, ${d.comment_post_id})`)}
        ${btnPerigo('Moderar autor', `abrirModerarUsuario(${d.comment_user_id}, '${nomeSeguro(d.autor_comentario_nome)}')`, 'shield')}
      </div>
    </div>`;
};

/* ---------------------------------------------------------------- excluir publicação */
function admConfirmarExcluirPost(postId) {
  openModal(
    `<h3>Excluir publicação?</h3>
     <p style="margin:8px 0 16px">A publicação, os comentários, as curtidas e as denúncias dela serão apagados. Esta ação não pode ser desfeita.</p>
     <button class="btn full" style="background:var(--bad)" onclick="admExcluirPost(${postId}, this)">Excluir definitivamente</button>`,
    'Excluir publicação'
  );
}

async function admExcluirPost(postId, btn) {
  const ok = await comEspera(btn, 'Excluindo…', async () => {
    await API.adminExcluirPost(postId);
  });
  if (!ok) return;

  const i = POSTS.findIndex((x) => x.id == postId);
  if (i >= 0) POSTS.splice(i, 1);
  if (ADM.posts) ADM.posts = ADM.posts.filter((d) => d.post_id != postId);

  closeModal();
  toast('Publicação excluída.');
  if (location.hash.startsWith('#/post/')) location.hash = '#/feed';
  else go();
}

/* ---------------------------------------------------------------- excluir / ocultar comentário */
function admConfirmarExcluirComentario(id, pid) {
  openModal(
    `<h3>Excluir comentário?</h3>
     <p style="margin:8px 0 16px">As respostas a ele também serão excluídas. Esta ação não pode ser desfeita.</p>
     <button class="btn full" style="background:var(--bad)" onclick="admExcluirComentario(${id}, ${pid}, this)">Excluir definitivamente</button>`,
    'Excluir comentário'
  );
}

async function admExcluirComentario(id, pid, btn) {
  const ok = await comEspera(btn, 'Excluindo…', async () => {
    await API.adminExcluirComentario(id);
  });
  if (!ok) return;

  if (typeof branch == 'function') {
    const ids = branch(id);
    for (let i = COMMENTS.length - 1; i >= 0; i--) if (ids.has(COMMENTS[i].id)) COMMENTS.splice(i, 1);
  }
  if (ADM.comentarios) ADM.comentarios = ADM.comentarios.filter((d) => d.comment_id != id);

  closeModal();
  toast('Comentário excluído.');
  go();
}

function askHideComment(id, pid) {
  openModal(
    `<h3 class="md-h">${lc('eye-off', 20)} Ocultar comentário</h3>
     <p style="margin:8px 0 0;color:var(--mut);font-size:13px">O comentário some para todos. Quando o prazo acabar, ele volta sozinho.</p>
     <label for="hcDur">Por quanto tempo?</label>
     ${opcoesDuracao('hcDur')}
     <p class="dn-err" id="hcErr" role="alert"></p>
     <button class="btn full" onclick="admOcultarComentario(${id}, ${pid}, this)">Ocultar</button>`,
    'Ocultar comentário'
  );
}

async function admOcultarComentario(id, pid, btn) {
  const dur = $('#hcDur').value;
  const ok = await comEspera(btn, 'Ocultando…', async () => {
    await API.adminOcultarComentario(id, dur == 'PERMANENTE' ? null : Number(dur));
  });
  if (!ok) return;

  for (let i = COMMENTS.length - 1; i >= 0; i--) if (COMMENTS[i].id == id) COMMENTS.splice(i, 1);
  (ADM.comentarios || []).forEach((d) => {
    if (d.comment_id == id) d.comment_hidden = 1;
  });

  closeModal();
  toast('Comentário ocultado.');
  go();
}

/* ---------------------------------------------------------------- moderar perfil */
function abrirModerarUsuario(userId, nome) {
  window.__mdConfirmado = false;
  const linha = (valor, rotulo, marcado = false) =>
    `<label class="rd"><input type="radio" name="mdAcao" value="${valor}" ${marcado ? 'checked' : ''} onchange="mdMudou()"> ${rotulo}</label>`;

  openModal(
    `<h3 class="md-h">${lc('shield', 20)} Moderar ${esc(nome || 'perfil')}</h3>
     ${linha('OCULTAR', 'Ocultar perfil (some da busca e do feed, mas a pessoa ainda entra)', true)}
     ${linha('SUSPENDER', 'Suspender conta (some e não consegue entrar)')}
     ${linha('RESTAURAR', 'Restaurar (remove ocultação ou suspensão)')}
     ${souSuperAdmin() ? linha('EXCLUIR', 'Excluir conta permanentemente') : ''}
     <div id="mdDurBox">
       <label for="mdDur">Por quanto tempo?</label>
       ${opcoesDuracao('mdDur')}
       <label for="mdMot">Motivo (opcional)</label>
       <input id="mdMot" class="in" maxlength="255" autocomplete="off">
     </div>
     <p class="dn-err" id="mdErr" role="alert"></p>
     <button class="btn full" id="mdBtn" onclick="admAplicarModeracao(${Number(userId)}, this)">Aplicar</button>`,
    'Moderar perfil'
  );
}

function mdMudou() {
  const acao = document.querySelector('input[name=mdAcao]:checked')?.value;
  window.__mdConfirmado = false;
  const box = $('#mdDurBox');
  const btn = $('#mdBtn');
  if (box) box.style.display = acao == 'RESTAURAR' || acao == 'EXCLUIR' ? 'none' : '';
  if (btn) {
    btn.textContent = acao == 'EXCLUIR' ? 'Excluir conta' : 'Aplicar';
    btn.style.background = acao == 'EXCLUIR' ? 'var(--bad)' : '';
  }
}

async function admAplicarModeracao(userId, btn) {
  const acao = document.querySelector('input[name=mdAcao]:checked')?.value;
  const err = $('#mdErr');
  err.textContent = '';
  if (!acao) return;

  if (acao == 'EXCLUIR' && !window.__mdConfirmado) {
    window.__mdConfirmado = true;
    btn.textContent = 'Confirmar: apagar conta e tudo dela';
    err.textContent = 'Isso apaga a conta e todo o conteúdo dela de vez. Clique de novo para confirmar.';
    return;
  }

  const dur = $('#mdDur')?.value;
  const ok = await comEspera(btn, 'Aplicando…', async () => {
    try {
      if (acao == 'EXCLUIR') await API.adminExcluirUsuario(userId);
      else {
        await API.adminModerarUsuario(userId, {
          acao,
          duracao_horas: dur == 'PERMANENTE' ? null : Number(dur),
          motivo: ($('#mdMot')?.value || '').trim(),
        });
      }
    } catch (e) {
      err.textContent = msgErro(e, 'Não foi possível aplicar a moderação.');
      throw e;
    }
  });
  if (!ok) return;

  closeModal();
  toast(acao == 'EXCLUIR' ? 'Conta excluída.' : acao == 'RESTAURAR' ? 'Perfil restaurado.' : 'Moderação aplicada.');
  ADM.usuarios = null;
  if (acao == 'EXCLUIR' && /^#\/(ong|doador)\//.test(location.hash)) location.hash = '#/admin';
  else go();
}

/* ---------------------------------------------------------------- tweet do admin */
function abrirTweetAdmin() {
  openModal(
    `<h3 class="md-h">${lc('message-circle', 20)} Novo tweet</h3>
     <p style="margin:8px 0 0;color:var(--mut);font-size:13px">Aparece no feed com o selo de administrador. Links são clicáveis.</p>
     <label for="twTxt">Texto</label>
     <textarea id="twTxt" class="in" rows="5" maxlength="2000" placeholder="O que você quer comunicar?"></textarea>
     <p class="dn-err" id="twErr" role="alert"></p>
     <button class="btn full" onclick="admPublicarTweet(this)">Publicar</button>`,
    'Novo tweet'
  );
  $('#twTxt')?.focus();
}

async function admPublicarTweet(btn) {
  const caption = ($('#twTxt')?.value || '').trim();
  const err = $('#twErr');
  err.textContent = '';
  if (!caption) {
    err.textContent = 'Escreva alguma coisa para publicar.';
    return;
  }

  const ok = await comEspera(btn, 'Publicando…', async () => {
    try {
      await API.adminCriarTweet({ caption, media: [] });
    } catch (e) {
      err.textContent = msgErro(e, 'Não foi possível publicar.');
      throw e;
    }
  });
  if (!ok) return;

  closeModal();
  toast('Tweet publicado.');
  recarregarFeed();
  location.hash = '#/feed';
}

/* ---------------------------------------------------------------- telas */
const modEtiqueta = (u) => {
  if (!u.moderacao_ativa) return '';
  const nome = u.mod_status == 'SUSPENSO' ? 'Suspensa' : 'Oculto';
  return `<span class="tag warn" style="margin:0 6px 0 0">${nome} ${u.mod_until ? 'até ' + esc(dataHora(u.mod_until)) : '(permanente)'}</span>`;
};

const usuarioCard = (u) => {
  const nome = u.nome || u.email;
  const perfil = u.user_type == 'ONG' && u.ong_id ? `#/ong/${u.ong_id}` : `#/doador/${u.id}`;
  return `
    <div class="card" style="padding:16px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
        <b>${esc(nome)}</b>
        <span class="tag" style="margin:0">${u.user_type == 'ONG' ? 'ONG' : 'Doador'}</span>
      </div>
      <small style="color:var(--mut)">${esc(u.email)}${u.apelido ? ' · @' + esc(u.apelido) : ''}</small>
      ${u.moderacao_ativa ? `<div style="margin-top:8px">${modEtiqueta(u)}${u.mod_reason ? `<small style="color:var(--mut)">${esc(u.mod_reason)}</small>` : ''}</div>` : ''}
      <div class="acts" style="margin-top:12px">
        <a class="btn light sm" href="${perfil}">Ver perfil</a>
        <button class="btn ghost sm" onclick="abrirModerarUsuario(${u.id}, '${nomeSeguro(nome)}')">${lc('shield', 16)} Moderar</button>
      </div>
    </div>`;
};

V.admin = () => {
  if (DEMO) return emDev('Administração', 'admin');

  const topo = (extra = '') => `
    <div class="top">
      <div><h1>Administração</h1></div>
      <button class="btn sm" onclick="abrirTweetAdmin()">${lc('plus', 16)} Novo tweet</button>
    </div>${extra}`;
  const moldura = (c) => shell(topo(c), 'admin', { rightCol: 0 });

  const pend = (l) => (ADM[l] || []).filter((d) => d.status == 'PENDENTE').length;
  const abas = `<nav class="tabs" aria-label="Seções da administração">${[
    ['posts', `Publicações${ADM.posts ? ` (${pend('posts')})` : ''}`],
    ['comentarios', `Comentários${ADM.comentarios ? ` (${pend('comentarios')})` : ''}`],
    ['usuarios', 'Perfis'],
  ]
    .map(([k, n]) => `<a href="#/admin" class="${ADM.aba == k ? 'on' : ''}" onclick="event.preventDefault();admAba('${k}')">${n}</a>`)
    .join('')}</nav>`;

  if (ADM.erro) {
    return moldura(`${abas}<div class="card emp" role="alert"><p>${esc(ADM.erro)}</p><button class="btn sm" onclick="admRecarregar()">Tentar de novo</button></div>`);
  }

  if (ADM[ADM.aba] === null) {
    admCarregar();
    return moldura(`${abas}<div class="card emp" role="status">Carregando…</div>`);
  }

  if (ADM.aba == 'usuarios') {
    const busca = `
      <div class="card" style="padding:14px;margin-bottom:12px">
        <div class="row2">
          <div><input id="admQ" class="in" placeholder="Buscar por nome, e-mail ou @apelido" value="${esc(ADM.q)}" onkeydown="if(event.key=='Enter')admBuscarUsuarios()"></div>
          <div>
            <select id="admTipo" class="in">
              <option value="" ${ADM.tipo == '' ? 'selected' : ''}>ONGs e doadores</option>
              <option value="ONG" ${ADM.tipo == 'ONG' ? 'selected' : ''}>Só ONGs</option>
              <option value="DOADOR" ${ADM.tipo == 'DOADOR' ? 'selected' : ''}>Só doadores</option>
            </select>
          </div>
        </div>
        <label class="rd"><input type="checkbox" id="admMod" ${ADM.moderados ? 'checked' : ''}> Só perfis ocultos ou suspensos</label>
        <button class="btn sm" style="margin-top:8px" onclick="admBuscarUsuarios()">Buscar</button>
      </div>`;
    const lista = ADM.usuarios.map(usuarioCard).join('');
    return moldura(abas + busca + (lista || '<div class="card emp">Nenhum perfil encontrado.</div>'));
  }

  const lista = ADM[ADM.aba];
  const conta = (s) => lista.filter((d) => d.status == s).length;
  const filtros = [
    ['TODAS', `Todas (${lista.length})`],
    ['PENDENTE', `Pendentes (${conta('PENDENTE')})`],
    ['ANALISADO', `Analisadas (${conta('ANALISADO')})`],
    ['IGNORADO', `Ignoradas (${conta('IGNORADO')})`],
  ];
  const sub = `<nav class="tabs" aria-label="Filtrar denúncias">${filtros
    .map(([k, n]) => `<a href="#/admin" class="${ADM.filtro == k ? 'on' : ''}" onclick="event.preventDefault();filtrarDenuncias('${k}')">${n}</a>`)
    .join('')}</nav>`;

  const cards = lista
    .filter((d) => ADM.filtro == 'TODAS' || d.status == ADM.filtro)
    .map(ADM.aba == 'posts' ? denCard : comCard)
    .join('');

  return moldura(abas + sub + (cards || '<div class="card emp">Nenhuma denúncia nesta lista.</div>'));
};