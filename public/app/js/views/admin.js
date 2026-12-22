/* Administração.
   Painel (#/admin): denúncias de publicações, denúncias de comentários e perfis (ocultar, suspender, excluir).
   Também expõe ações de moderação reutilizadas em outras telas (post.js, profile.js):
   abrirModerarUsuario, askHideComment, admConfirmarExcluirPost e abrirDialogoAdmin.
   Demo: continua como "em desenvolvimento". */

/* Estilos do painel e dos modais de moderação (menus escuros legíveis, opções em cartões). */
(function admEstilos() {
  if (document.getElementById('adm-css')) return;
  const st = document.createElement('style');
  st.id = 'adm-css';
  st.textContent = `
    select.adm-sel{width:100%;color:inherit;color-scheme:dark;font:inherit;cursor:pointer;appearance:none;-webkit-appearance:none;
      padding-right:40px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%239ca3af' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
      background-repeat:no-repeat;background-position:right 14px center}
    select.adm-sel option{background:var(--card,#17181b);color:inherit;padding:8px}
    .adm-rd{display:flex;align-items:flex-start;gap:12px;padding:12px 14px;margin:8px 0;cursor:pointer;line-height:1.35;
      border:1px solid color-mix(in srgb,currentColor 16%,transparent);border-radius:12px;transition:background .15s,border-color .15s}
    .adm-rd:hover{background:color-mix(in srgb,currentColor 6%,transparent)}
    .adm-rd:has(input:checked){border-color:#8fd3f8;background:rgba(143,211,248,.1)}
    .adm-rd input{margin-top:3px;accent-color:#8fd3f8;flex:none}
    .adm-rd span{display:flex;flex-direction:column;gap:2px}
    .adm-rd small{color:var(--mut);font-size:12.5px}
    .adm-rd.perigo:has(input:checked){border-color:var(--bad,#ef4444);background:rgba(239,68,68,.1)}
    .md-h{display:flex;align-items:center;gap:10px;margin:0 0 4px}
    .adm-lab{display:block;margin:16px 0 6px;font-size:13px;font-weight:600;color:var(--mut)}
    .adm-onde{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;margin-top:10px}
    .adm-onde .tag{margin:0}
    /* diálogo no feed: sem banner, com faixa laranja do operador */
    .dlg{box-shadow:inset 3px 0 0 #f97316}
    .dlg .pm-default{display:none}
    .dlg-vid{display:grid;gap:8px;padding:0 18px 10px}
    .dlg-vid video{width:100%;max-height:520px;border-radius:12px;background:#000;display:block}
    .dlg-txt{white-space:pre-wrap;word-break:break-word;font-size:17px;line-height:1.5;padding:2px 18px 12px;cursor:pointer}
    .dlg-h{display:flex;align-items:center;gap:12px;padding:16px 18px 10px}
    .dlg-who{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.3}
    .dlg-who a{color:inherit;text-decoration:none}
    .dlg-who small{color:var(--mut)}
    .dlg-tools{display:flex;align-items:center;gap:2px}
    .dlg-acts{display:flex;align-items:center;gap:6px;padding:8px 14px 14px}
    .dlg-img{display:grid;gap:4px;margin:0 18px 10px;border-radius:14px;overflow:hidden}
    .dlg-img.n1{grid-template-columns:1fr}
    .dlg-img:not(.n1){grid-template-columns:1fr 1fr}
    .dlg-img img{width:100%;height:100%;object-fit:cover;display:block;cursor:pointer;max-height:420px;aspect-ratio:16/10}
    .dlg-img.n1 img{aspect-ratio:auto;max-height:520px}
    .dg-prev{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;margin-top:10px}
    .dg-it{position:relative;aspect-ratio:1;border-radius:10px;overflow:hidden;background:#000}
    .dg-it img,.dg-it video{width:100%;height:100%;object-fit:cover;display:block}
    .dg-it button{position:absolute;top:4px;right:4px;width:26px;height:26px;border-radius:50%;border:0;display:grid;place-items:center;cursor:pointer;background:rgba(0,0,0,.65);color:#fff}
    .dg-it button:hover{background:rgba(0,0,0,.85)}
    .dg-it .dg-tipo{position:absolute;left:6px;bottom:6px;display:inline-flex;gap:4px;align-items:center;padding:2px 7px;border-radius:999px;font-size:11px;background:rgba(0,0,0,.65);color:#fff}
  `;
  document.head.appendChild(st);
})();

/* Ícones que o app ainda não carrega (o lc() usa window.LUCIDE_SVG): entram no mesmo formato do lucide-static. */
(function admIcones() {
  const svg = (n, corpo) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${n}">${corpo}</svg>`;
  const EXTRA = {
    shield: svg('shield', '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>'),
    'eye-off': svg('eye-off', '<path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49"/><path d="M14.084 14.158a3 3 0 0 1-4.242-4.242"/><path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143"/><path d="m2 2 20 20"/>'),
    image: svg('image', '<rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>'),
    video: svg('video', '<path d="m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"/><rect x="2" y="6" width="14" height="12" rx="2"/>'),
  };
  const original = window.LUCIDE_SVG;
  window.LUCIDE_SVG = (nome) => (typeof original == 'function' && original(nome)) || EXTRA[nome] || '';
})();

const ADM = {
  aba: 'denuncias',
  denuncias: null,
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
  `<select id="${id}" class="in adm-sel">${DURACOES.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>`;

/* texto com links clicáveis (usado pelos diálogos do admin) */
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
    denuncias: () =>
      Promise.all([API.listarDenuncias(), API.listarDenunciasComentarios()]).then(([p, c]) => {
        ADM.posts = Array.isArray(p) ? p : [];
        ADM.comentarios = Array.isArray(c) ? c : [];
        return [];
      }),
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
  if (ADM.aba == 'denuncias') ADM.posts = ADM.comentarios = null;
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

const TIPO_POST_ADM = { POST: 'Publicação', CAMPANHA: 'Campanha', VOLUNTARIADO: 'Voluntariado', DIALOGO: 'Diálogo' };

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
        <div class="adm-onde">
          <span class="tag">Em publicação</span>
          <small style="color:var(--mut)">${esc(TIPO_POST_ADM[d.post_type] || 'Publicação')} de ${esc(nomeOng)} · #${d.post_id}</small>
        </div>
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
        <div class="adm-onde">
          <span class="tag">Em comentário</span>
          <small style="color:var(--mut)">Escrito por ${esc(d.autor_comentario_nome || 'usuário #' + d.comment_user_id)} · na publicação #${d.comment_post_id}${p && ong(p.ong) ? ' de ' + esc(ong(p.ong).name) : ''}${d.comment_hidden ? ' · oculto' : ''}</small>
        </div>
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
     <label class="adm-lab" for="hcDur">Por quanto tempo?</label>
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
  const linha = (valor, titulo, desc, marcado = false) =>
    `<label class="adm-rd ${valor == 'EXCLUIR' ? 'perigo' : ''}"><input type="radio" name="mdAcao" value="${valor}" ${marcado ? 'checked' : ''} onchange="mdMudou()"><span><b>${titulo}</b><small>${desc}</small></span></label>`;

  openModal(
    `<h3 class="md-h">${lc('shield', 20)} Moderar ${esc(nome || 'perfil')}</h3>
     <div style="margin-top:12px">
     ${linha('OCULTAR', 'Ocultar perfil', 'Some da busca e do feed, mas a pessoa ainda consegue entrar.', true)}
     ${linha('SUSPENDER', 'Suspender conta', 'Some e a pessoa não consegue entrar.')}
     ${linha('RESTAURAR', 'Restaurar', 'Remove a ocultação ou a suspensão.')}
     ${souSuperAdmin() ? linha('EXCLUIR', 'Excluir conta', 'Apaga a conta e todo o conteúdo dela. Não dá para desfazer.') : ''}
     </div>
     <div id="mdDurBox">
       <label class="adm-lab" for="mdDur">Por quanto tempo?</label>
       ${opcoesDuracao('mdDur')}
       <label class="adm-lab" for="mdMot">Motivo (opcional)</label>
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

/* ---------------------------------------------------------------- diálogo do admin */
const DG_MAX = 4;
const DG_IMG_MB = 8;
const DG_VID_MB = 50;
let DG_ARQ = []; /* arquivos escolhidos: [{ file, url, video }] */

function abrirDialogoAdmin() {
  DG_ARQ.forEach((a) => URL.revokeObjectURL(a.url));
  DG_ARQ = [];
  openModal(
    `<h3 class="md-h">${lc('message-circle', 20)} Novo diálogo</h3>
     <p style="margin:8px 0 0;color:var(--mut);font-size:13px">Aparece no feed com o selo de operador da Civvo. Links são clicáveis.</p>
     <label class="adm-lab" for="dgTxt">Texto</label>
     <textarea id="dgTxt" class="in" rows="5" maxlength="2000" placeholder="O que você quer comunicar?"></textarea>
     <span class="adm-lab">Imagens e vídeos <span style="font-weight:400">(até ${DG_MAX})</span></span>
     <label class="dz" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();document.getElementById('dgArq').click()}">
       <span class="dz-ic">${lc('upload', 22)}</span>
       <b>Anexar imagens ou vídeos</b>
       <small>Imagens até ${DG_IMG_MB} MB · vídeos mp4, webm ou mov até ${DG_VID_MB} MB</small>
       <input id="dgArq" type="file" accept="image/*,video/mp4,video/webm,video/quicktime" multiple onchange="dgEscolher(this)">
     </label>
     <div id="dgPrev" class="dg-prev"></div>
     <p class="dn-err" id="dgErr" role="alert"></p>
     <button class="btn full" onclick="admPublicarDialogo(this)">Publicar</button>`,
    'Novo diálogo'
  );
  $('#dgTxt')?.focus();
}

function dgEscolher(input) {
  const err = $('#dgErr');
  err.textContent = '';

  for (const file of [...input.files]) {
    const video = file.type.startsWith('video/');
    const imagem = file.type.startsWith('image/');
    if (!video && !imagem) {
      err.textContent = `"${file.name}" não é uma imagem nem um vídeo.`;
      continue;
    }
    if (DG_ARQ.length >= DG_MAX) {
      err.textContent = `Você pode anexar no máximo ${DG_MAX} arquivos.`;
      break;
    }
    if (file.size > (video ? DG_VID_MB : DG_IMG_MB) * 1024 * 1024) {
      err.textContent = `"${file.name}" é grande demais (máximo de ${video ? DG_VID_MB : DG_IMG_MB} MB).`;
      continue;
    }
    DG_ARQ.push({ file, video, url: URL.createObjectURL(file) });
  }

  input.value = '';
  dgDesenhar();
}

function dgRemover(i) {
  const [a] = DG_ARQ.splice(i, 1);
  if (a) URL.revokeObjectURL(a.url);
  dgDesenhar();
}

function dgDesenhar() {
  const box = $('#dgPrev');
  if (!box) return;
  box.innerHTML = DG_ARQ.map(
    (a, i) => `
      <div class="dg-it">
        ${a.video ? `<video src="${esc(a.url)}" muted preload="metadata"></video>` : `<img src="${esc(a.url)}" alt="">`}
        <span class="dg-tipo">${lc(a.video ? 'video' : 'image', 12)} ${a.video ? 'Vídeo' : 'Imagem'}</span>
        <button type="button" aria-label="Remover anexo" title="Remover" onclick="dgRemover(${i})">${lc('x', 14)}</button>
      </div>`
  ).join('');
}

async function admPublicarDialogo(btn) {
  const caption = ($('#dgTxt')?.value || '').trim();
  const err = $('#dgErr');
  err.textContent = '';
  if (!caption && !DG_ARQ.length) {
    err.textContent = 'Escreva um texto ou anexe uma imagem ou vídeo.';
    return;
  }

  const dados = new FormData();
  dados.append('caption', caption);
  DG_ARQ.forEach((a) => dados.append('midias', a.file));

  const ok = await comEspera(btn, DG_ARQ.some((a) => a.video) ? 'Enviando… vídeos podem demorar' : 'Publicando…', async () => {
    try {
      await API.adminCriarDialogo(dados);
    } catch (e) {
      err.textContent = msgErro(e, 'Não foi possível publicar.');
      throw e;
    }
  });
  if (!ok) return;

  DG_ARQ.forEach((a) => URL.revokeObjectURL(a.url));
  DG_ARQ = [];
  closeModal();
  toast('Diálogo publicado.');
  recarregarFeed();
  location.hash = '#/feed';
}

/* Editar o texto do diálogo (só o dono ou um SUPER ADMIN; o servidor confere) */
function abrirEditarDialogo(id) {
  const p = POSTS.find((x) => x.id == id);
  if (!p) return;
  openModal(
    `<h3 class="md-h">${lc('pencil', 20)} Editar diálogo</h3>
     <label class="adm-lab" for="dgEdTxt">Texto</label>
     <textarea id="dgEdTxt" class="in" rows="6" maxlength="2000">${esc(p.text || '')}</textarea>
     <p class="dn-err" id="dgEdErr" role="alert"></p>
     <button class="btn full" onclick="admSalvarDialogo(${Number(id)}, this)">Salvar</button>`,
    'Editar diálogo'
  );
  $('#dgEdTxt')?.focus();
}

async function admSalvarDialogo(id, btn) {
  const p = POSTS.find((x) => x.id == id);
  const texto = ($('#dgEdTxt')?.value || '').trim();
  const err = $('#dgEdErr');
  err.textContent = '';

  const ok = await comEspera(btn, 'Salvando…', async () => {
    try {
      await API.adminEditarDialogo(id, texto);
    } catch (e) {
      err.textContent = msgErro(e, 'Não foi possível salvar.');
      throw e;
    }
  });
  if (!ok) return;

  if (p) {
    p.text = texto;
    p.edited = true;
  }
  closeModal();
  toast('Diálogo atualizado.');
  go();
}

/* Card do feed. Publicações comuns usam o postH original (para o admin, sem os botões de doar, voluntário e chat).
   O diálogo do admin é desenhado aqui como um post de rede social: foto pequena, nome com selo, texto, mídia e
   ações. Curtir, comentar e compartilhar vêm do próprio card original, para continuarem funcionando. */
function postItem(p) {
  const html = postH(p);
  if (!p || (!p.dialogo && ROLE != 'admin')) return html;

  const molde = document.createElement('template');
  molde.innerHTML = html.trim();
  const raiz = molde.content.firstElementChild;
  if (!raiz) return html;

  if (!p.dialogo) {
    raiz.querySelectorAll('a[href^="#/doar"], [onclick*="volunteer("], [onclick*="chatAbrir"]').forEach((e) => e.remove());
    return raiz.outerHTML;
  }

  /* ações originais (curtir, comentar, compartilhar), sem o "Ver ONG" */
  const contador = raiz.querySelector('[data-cm]');
  const linha = contador && contador.closest('button, a') ? contador.closest('button, a').parentElement : null;
  let acoes = '';
  if (linha) {
    const copia = linha.cloneNode(true);
    copia.querySelectorAll('a[href^="#/ong"], [onclick*="#/ong"]').forEach((e) => e.remove());
    [...copia.querySelectorAll('a, button')].filter((e) => /ver ong/i.test(e.textContent)).forEach((e) => e.remove());
    acoes = copia.outerHTML;
  } else {
    acoes = `<button class="ic-btn" aria-label="Comentários" onclick="openPost(${p.id})">${lc('message-circle', 18)} <span data-cm="${p.id}">${p.comments || 0}</span></button>`;
  }

  const denunciar = ROLE == 'admin' ? null : raiz.querySelector('[onclick*="eport"], [onclick*="enunc"], [aria-label*="enunci"]');

  const o = ong(p.ong) || {};
  const nome = o.name || ME_ADMIN?.nome_completo || 'Administração Civvo';
  const imagens = (p.imgs || []).slice(0, 4);
  const videos = (p.videos || []).filter((u) => safeUrl(u));

  const grade = imagens.length
    ? `<div class="dlg-img n${imagens.length}">${imagens.map((u) => `<img src="${esc(u)}" alt="" loading="lazy" onclick="openPost(${p.id})">`).join('')}</div>`
    : '';
  const clipes = videos.length
    ? `<div class="dlg-vid">${videos.map((u) => `<video controls preload="metadata" playsinline src="${esc(u)}"></video>`).join('')}</div>`
    : '';

  return `
    <article class="card post dlg" data-post="${p.id}" aria-label="Diálogo de ${esc(nome)}">
      <div class="dlg-h">
        <a href="#/ong/${p.ong}" class="dlg-av" aria-label="Perfil de ${esc(nome)}">${av(nome, o.h || 200, 44, o.logo)}</a>
        <div class="dlg-who">
          <a href="#/ong/${p.ong}"><b>${esc(nome)}</b>${VER_ADMIN}</a>
          <small>Operador da Civvo · ${esc(p.time || '')}${p.edited ? ' · editado' : ''}</small>
        </div>
        <div class="dlg-tools">
          ${denunciar ? denunciar.outerHTML : ''}
          ${ROLE == 'admin' ? `<button class="ic-btn" aria-label="Editar diálogo" title="Editar" onclick="abrirEditarDialogo(${p.id})">${lc('pencil', 18)}</button>
          <button class="ic-btn bad" aria-label="Excluir diálogo" title="Excluir" onclick="admConfirmarExcluirPost(${p.id})">${lc('trash-2', 18)}</button>` : ''}
        </div>
      </div>
      ${p.text ? `<div class="dlg-txt" onclick="if(!event.target.closest('a'))openPost(${p.id})">${linkificar(p.text)}</div>` : ''}
      ${grade}
      ${clipes}
      <div class="dlg-acts">${acoes}</div>
    </article>`;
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
  if (ROLE != 'admin') {
    return shell('<div class="card emp">Esta área é exclusiva da administração da Civvo.</div>', 'feed', { rightCol: 0 });
  }
  if (DEMO) {
    const cards = (REPORTS || []).map((r) => `
      <div class="card" style="padding:16px;margin-bottom:12px">
        <div style="display:flex;justify-content:space-between;gap:8px;align-items:center">
          <b>${esc(r.titulo)}</b>
          <span class="tag warn" style="margin:0">${esc(r.status)}</span>
        </div>
        <p style="margin:8px 0 4px;color:var(--mut);font-size:13.5px">${esc(r.motivo)}</p>
        <small style="color:var(--mut)">${esc(r.data)}</small>
      </div>
    `).join('') || '<div class="card emp">Nenhuma denúncia pendente na demonstração.</div>';
    return shell(
      `<div class="top"><h1>Administração</h1><span class="tag" style="margin:0">Demonstração</span></div>
       ${cards}`,
      'admin',
      { rightCol: 0 }
    );
  }

  const topo = (extra = '') => `
    <div class="top">
      <div><h1>Administração</h1></div>
      <button class="btn sm" onclick="abrirDialogoAdmin()">${lc('plus', 16)} Novo diálogo</button>
    </div>${extra}`;
  const moldura = (c) => shell(topo(c), 'admin', { rightCol: 0 });

  const pend = (l) => (ADM[l] || []).filter((d) => d.status == 'PENDENTE').length;
  const abas = `<nav class="tabs" aria-label="Seções da administração">${[
    ['denuncias', `Denúncias${ADM.posts && ADM.comentarios ? ` (${pend('posts') + pend('comentarios')})` : ''}`],
    ['posts', `Publicações${ADM.posts ? ` (${pend('posts')})` : ''}`],
    ['comentarios', `Comentários${ADM.comentarios ? ` (${pend('comentarios')})` : ''}`],
    ['usuarios', 'Perfis'],
  ]
    .map(([k, n]) => `<a href="#/admin" class="${ADM.aba == k ? 'on' : ''}" onclick="event.preventDefault();admAba('${k}')">${n}</a>`)
    .join('')}</nav>`;

  if (ADM.erro) {
    return moldura(`${abas}<div class="card emp" role="alert"><p>${esc(ADM.erro)}</p><button class="btn sm" onclick="admRecarregar()">Tentar de novo</button></div>`);
  }

  if (ADM[ADM.aba] === null || (ADM.aba == 'denuncias' && (ADM.posts === null || ADM.comentarios === null))) {
    admCarregar();
    return moldura(`${abas}<div class="card emp" role="status">Carregando…</div>`);
  }

  if (ADM.aba == 'usuarios') {
    const busca = `
      <div class="card" style="padding:14px;margin-bottom:12px">
        <div class="row2">
          <div><input id="admQ" class="in" placeholder="Buscar por nome, e-mail ou @apelido" value="${esc(ADM.q)}" onkeydown="if(event.key=='Enter')admBuscarUsuarios()"></div>
          <div>
            <select id="admTipo" class="in adm-sel">
              <option value="" ${ADM.tipo == '' ? 'selected' : ''}>ONGs e doadores</option>
              <option value="ONG" ${ADM.tipo == 'ONG' ? 'selected' : ''}>Só ONGs</option>
              <option value="DOADOR" ${ADM.tipo == 'DOADOR' ? 'selected' : ''}>Só doadores</option>
            </select>
          </div>
        </div>
        <label class="adm-rd" style="margin-top:10px"><input type="checkbox" id="admMod" ${ADM.moderados ? 'checked' : ''}> Só perfis ocultos ou suspensos</label>
        <button class="btn sm" style="margin-top:8px" onclick="admBuscarUsuarios()">Buscar</button>
      </div>`;
    const lista = ADM.usuarios.map(usuarioCard).join('');
    return moldura(abas + busca + (lista || '<div class="card emp">Nenhum perfil encontrado.</div>'));
  }

  /* "Denúncias" junta as de publicações e as de comentários, da mais recente para a mais antiga */
  const todas = ADM.aba == 'denuncias';
  const lista = todas
    ? [
        ...(ADM.posts || []).map((d) => ({ ...d, _lista: 'posts' })),
        ...(ADM.comentarios || []).map((d) => ({ ...d, _lista: 'comentarios' })),
      ].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    : ADM[ADM.aba];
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
    .map((d) => ((todas ? d._lista : ADM.aba) == 'posts' ? denCard(d) : comCard(d)))
    .join('');

  return moldura(abas + sub + (cards || '<div class="card emp">Nenhuma denúncia nesta lista.</div>'));
};