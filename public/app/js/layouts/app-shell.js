/* Moldura das telas internas: menu por perfil (doador, ONG, admin), barra superior no celular, barra inferior e coluna de sugestões.
   Visão (Doador/ONG/Admin) e "Sair" ficam: na lateral (telas largas) ou no Menu (telas médias e celular). */

const NAV = {
  doador: [
    ['feed', 'home', 'Feed'],
    ['buscar', 'search', 'Buscar'],
    ['chats', 'chat', 'Chats', () => !DEMO && typeof chatNaoLidas == 'function' && chatNaoLidas() > 0],
    ['avisos', 'bell', 'Avisos'],
    ['perfil', 'user', 'Perfil'],
    ['config', 'gear', 'Config'],
  ],
  ong: [
    ['feed', 'home', 'Feed'],
    ['buscar', 'search', 'Buscar'],
    ['chats', 'chat', 'Chats', () => !DEMO && typeof chatNaoLidas == 'function' && chatNaoLidas() > 0],
    ['avisos', 'bell', 'Avisos'],
    ['painel', 'dash', 'Painel'],
    ['perfil', 'user', 'Perfil', () => !DEMO && typeof pendenciasOng == 'function' && pendenciasOng().length > 0],
    ['config', 'gear', 'Config'],
  ],
  /* o admin tem feed, busca e perfil, mais o painel de moderação (sem chat, avisos de doador ou doação) */
  admin: [
    ['feed', 'home', 'Feed'],
    ['buscar', 'search', 'Buscar'],
    ['admin', 'dash', 'Admin'],
    ['perfil', 'user', 'Perfil'],
    ['config', 'gear', 'Config'],
  ],
};

/* Selo de administrador (laranja). Use selo(ong) onde hoje aparece o selo azul de verificada:
   ele devolve o laranja se for admin, o azul se for ONG verificada, ou vazio. */
const VER_ADMIN = `<span class="ver-adm" title="Operador da Civvo" aria-label="Operador da Civvo (verificado)" tabindex="0" style="display:inline-flex;vertical-align:-3px;margin-left:4px"><svg width="18" height="18" viewBox="0 0 24 24" fill="#f97316" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/></svg></span>`;

/* Ids de perfis de administrador já conhecidos. Fica guardado porque outras telas (ex.: carregarPerfilOng)
   refazem o objeto da ONG e podem perder o campo "admin"; com isso o selo laranja não some. */
const ADMIN_IDS = new Set();

const ehAdminOng = (o) => {
  if (!o) return false;
  if (o.admin) ADMIN_IDS.add(String(o.id));
  return !!o.admin || ADMIN_IDS.has(String(o.id)) || (ROLE == 'admin' && ME_ONG != null && String(o.id) == String(ME_ONG));
};

/* mesmo selo, sem margem (para ficar sozinho dentro de um quadro, como o de transparência) */
const VER_ADMIN_SOLO = VER_ADMIN.replace('margin-left:4px', 'margin-left:0');

const selo = (o) => (ehAdminOng(o) ? VER_ADMIN : o && o.ver ? VER : '');

function setRole(r) {
  ROLE = r;
  if (r == 'admin') {
    location.hash = '#/admin';
  } else if (location.hash == '#/admin') {
    location.hash = '#/feed';
  }
  go();
}

const roleSeg = (close) => {
  if (!MOSTRAR_SELETOR) {
    return '';
  }

  const roles = [
    ['doador', 'Doador'],
    ['ong', 'ONG'],
    ['admin', 'Admin'],
  ];

  const buttonsHtml = roles
    .map(
      (r) =>
        `<button class="${ROLE == r[0] ? 'on' : ''}" onclick="setRole('${r[0]}');${close ? 'closeModal()' : ''}">${r[1]}</button>`
    )
    .join('');

  return `<div class="seg" title="Alternar visão (demonstração)">${buttonsHtml}</div>`;
};

function openMenu() {
  const seletor = MOSTRAR_SELETOR
    ? `<label style="margin-top:0">Visão (demonstração)</label>${roleSeg(1)}`
    : '';
  openModal(
    `<h3>Menu</h3>
     ${seletor}
     <a class="btn light full" style="margin-top:${MOSTRAR_SELETOR ? 22 : 10}px" href="#/config" onclick="closeModal()">Configurações</a>
     <button class="btn ghost full" style="margin-top:10px" onclick="confirmarSair()">Sair</button>`,
    'Menu'
  );
}

/* Pergunta antes de encerrar a sessão (evita sair sem querer).
   A confirmação fica no clique: as saídas automáticas (sessão expirada, 401) continuam indo direto para #/sair. */
function confirmarSair() {
  openModal(
    `<h3>Sair da sua conta?</h3>
     <p style="color:var(--mut);font-size:14px;margin:0 0 18px">Você precisará entrar de novo para voltar a usar a Civvo.</p>
     <button class="btn full" id="sairNao" onclick="closeModal()">Continuar na Civvo</button>
     <button class="btn ghost full" style="margin-top:10px" onclick="sairAgora()">Sim, sair</button>`,
    'Confirmar saída'
  );

  /* o foco começa no botão seguro ("Continuar"), para um Enter distraído não encerrar a sessão */
  $('#sairNao')?.focus();
}

function sairAgora() {
  closeModal();
  location.hash = LOGIN_URL;
}

function shell(inner, on, { rightCol = 1, wide = 0 } = {}) {
  const nav = NAV[ROLE];

  const navLinks = nav
    .map(
      (n) => `
        <a class="nav ${on == n[0] ? 'on' : ''}" href="#/${n[0]}">
          ${ic(n[1])}
          <span>${n[2]}</span>
          ${n[3] && n[3]() ? '<i class="dot"></i>' : ''}
        </a>
      `
    )
    .join('');

  /* ONG cria os 4 tipos; o admin cria só diálogo (e Momentos) */
  const criar = ROLE == 'admin' ? 'abrirDialogoAdmin()' : 'openCreate()';
  const podeCriar = ROLE == 'ong' || ROLE == 'admin';

  const createBtn = podeCriar
    ? `<button class="tb-plus" onclick="${criar}" aria-label="Criar conteúdo">${ic('plus')}</button>` 
    : '';

  /* botão grande "Criar conteúdo" na lateral (ONG e admin); no celular continua o "+" da barra superior */
  const sideCreate = podeCriar
    ? `<button class="nav side-create" onclick="${criar}" aria-label="Criar conteúdo">${ic('plus')}<span>Criar conteúdo</span></button>`
    : '';

  const chatBtn = ROLE == 'admin' ? '' : `<a class="tb-m ${on == 'chats' ? 'on' : ''}" href="#/chats" aria-label="Mensagens">${ic('chat')}${!DEMO && typeof chatNaoLidas == 'function' && chatNaoLidas() > 0 ? '<i class="dot" aria-hidden="true"></i>' : ''}</a>`;

  const rightColHtml = rightCol 
    ? `<aside class="right" aria-label="Sugestões">${sugest()}</aside>` 
    : '';

  const bottomNavItems = BN[ROLE].map((x) => bnItem(x, on)).join('');

  return `
    <div class="app">
      <header class="tbar">
        <button class="tb-m" onclick="openMenu()" aria-label="Abrir menu">${ic('menu')}</button>
        ${logo}
        <div class="tb-r">
          ${createBtn}
          ${chatBtn}
        </div>
      </header>

      <aside class="side ${SIDE_LOCK ? 'trava' : ''}" aria-label="Menu principal">
        ${logo}
        <div style="height:18px"></div>
        ${navLinks}
        ${sideCreate}
        <div style="flex:1"></div>
        <div class="side-roles">${roleSeg()}</div>
        <button class="nav menub" onclick="openMenu()" aria-label="Menu">
          ${ic('menu')}
          <span>Menu</span>
        </button>
        <button class="nav" onclick="confirmarSair()" aria-haspopup="dialog">
          ${ic('out')}
          <span>Sair</span>
        </button>
      </aside>

      <main id="conteudo" class="main ${wide ? 'wide' : ''}">
        ${inner}
      </main>

      ${rightColHtml}
    </div>

    <nav class="bnav n${BN[ROLE].length}" aria-label="Navegação principal">
      ${bottomNavItems}
    </nav>
  `;
}

/* top 5 doadores da ONG logada: null = ainda não carregou, [] = carregou e está vazio */
let TOP_DOADORES = null;
let TOP_DOADORES_PROMISE = null;
const FOLLOW_DOADORES = new Set();

function carregarTopDoadores() {
  if (TOP_DOADORES_PROMISE) return TOP_DOADORES_PROMISE;
  TOP_DOADORES_PROMISE = API.principaisDoadoresOng()
    .then((lista) => {
      TOP_DOADORES = lista;
    })
    .catch(() => {
      TOP_DOADORES = [];
    })
    .finally(() => {
      go();
    });
  return TOP_DOADORES_PROMISE;
}

function topDoadorHtml(d) {
  const isFollowing = FOLLOW_DOADORES.has(d.user_id);
  const nome = d.nome || 'Doador(a)';
  return `
    <div class="sg">
      <a href="#/doador/${d.user_id}" aria-label="Ver perfil de ${esc(nome)}">${av(nome, (d.user_id * 70) % 360, 38, imgOk(d.avatar_url))}</a>
      <div>
        <a href="#/doador/${d.user_id}" style="color:inherit;text-decoration:none">${esc(nome)}</a>
        <small>${d.total_doacoes} ${d.total_doacoes == 1 ? 'doação' : 'doações'}</small>
      </div>
      <button class="btn light sm ${isFollowing ? 'following' : ''}" data-fo="${d.user_id}" aria-pressed="${isFollowing}" onclick="seguirDoadorClick(${d.user_id}, this)">
        ${isFollowing ? 'Seguindo' : 'Seguir'}
      </button>
    </div>
  `;
}

async function seguirDoadorClick(userId, btn) {
  const seguindo = FOLLOW_DOADORES.has(userId);
  const ok = await comEspera(btn, seguindo ? 'Deixando de seguir…' : 'Seguindo…', () =>
    seguindo ? API.deixarDeSeguirDoador(userId) : API.seguirDoador(userId)
  );
  if (!ok) return;
  seguindo ? FOLLOW_DOADORES.delete(userId) : FOLLOW_DOADORES.add(userId);
  /* os números de seguidores/seguindo (do perfil visitado e da minha conta) mudaram: busca de novo */
  delete DOADOR_CONT[userId];
  carregarContagensMinhaConta(true);
  go();
}

function sugest() {
  /* o perfil de operador (admin) não é uma ONG: não entra nas sugestões de ONGs */
  const ongsList = ONGS.filter((o) => o.id != ME_ONG && !ehAdminOng(o)).slice(0, 3)
    .map((o) => {
      const isFollowing = FOLLOW.has(o.id);
      return `
        <div class="sg">
          <a href="#/ong/${o.id}" aria-label="Ver perfil de ${esc(o.name)}">${av(o.name, o.h, 38, o.logo)}</a>
          <div>
            <a href="#/ong/${o.id}" style="color:inherit;text-decoration:none">${esc(o.name)}${selo(o)}</a>
            <small>${esc(o.cat)}</small>
          </div>
          <button class="btn light sm ${isFollowing ? 'following' : ''}" data-fo="${o.id}" aria-pressed="${isFollowing}" onclick="seguirOngClick(${o.id}, this)">
            ${isFollowing ? 'Seguindo' : 'Seguir'}
          </button>
        </div>
      `;
    })
    .join('') || '<p style="color:var(--mut)">Nenhuma sugestão por enquanto.</p>';

  /* ONG não doa e Admin não doa: cada papel vê o bloco de contexto adequado */
  let segundoCard = '';
  if (ROLE == 'ong') {
    if (TOP_DOADORES === null && !DEMO) carregarTopDoadores();
    const lista = TOP_DOADORES || [];
    const corpo = lista.length
      ? lista.map(topDoadorHtml).join('')
      : '<p style="color:var(--mut)">Ainda sem doações. Assim que alguém doar para sua ONG, os maiores doadores aparecem aqui.</p>';
    segundoCard = `<div class="card sug"><h4>Doadores mais influentes</h4>${corpo}</div>`;
  } else if (ROLE == 'admin') {
    segundoCard = `<div class="card sug">
         <h4>Moderação Civvo</h4>
         <p style="color:var(--mut);font-size:13px;margin:6px 0 12px">Acompanhe denúncias, perfis e publique diálogos oficiais.</p>
         <a class="btn light sm full" href="#/admin">Abrir painel admin</a>
       </div>`;
  } else {
    segundoCard = `<div class="card sug">
         <h4>Seu impacto</h4>
         <b style="font-size:26px">${DONATIONS.filter((d) => d.status == 'APROVADO').length}</b>
         <span style="color:var(--mut)">doações aprovadas</span>
       </div>`;
  }

  return `
    <div class="card sug">
      <h4>ONGs para você</h4>
      ${ongsList}
    </div>
    ${segundoCard}
  `;
}

/* Barra inferior do celular */
const BN = {
  doador: [
    ['buscar', 'search', 'Buscar'],
    ['avisos', 'bell', 'Avisos'],
    'feed',
    ['config', 'gear', 'Config'],
    'perfil',
  ],
  ong: [
    ['buscar', 'search', 'Buscar'],
    ['painel', 'dash', 'Painel'],
    'feed',
    ['avisos', 'bell', 'Avisos'],
    'perfil',
  ],
  admin: [
    ['buscar', 'search', 'Buscar'],
    ['admin', 'dash', 'Admin'],
    'feed',
    ['config', 'gear', 'Config'],
    'perfil',
  ],
};

const MY = () => {
  if (ROLE == 'admin') {
    const o = ONGS.find((x) => x.id == ME_ONG);
    return {
      n: o ? o.name : ME_ADMIN?.nome_completo || 'Administração',
      h: o ? o.h : 200,
      s: o && imgOk(o.logo)
    };
  }
  if (ROLE == 'ong') {
    const o = ONGS.find((x) => x.id == ME_ONG) || ONGS[0];
    return { 
      n: o ? o.name : 'Sua ONG', 
      h: o ? o.h : 200, 
      s: o && imgOk(o.logo)
    };
  }
  return { 
    n: nomeDoador(), 
    h: 200, 
    s: imgOk(USER.avatar_url)
  };
};

const bnItem = (x, on) => {
  if (x == 'feed' || x == 'admin') {
    const isFeed = x == 'feed';
    return `
      <a class="bn-home ${on == x ? 'on' : ''}" href="#/${x}" aria-label="${isFeed ? 'Feed' : 'Admin'}">
        ${ic(isFeed ? 'home' : 'dash')}
      </a>
    `;
  }

  if (x == 'perfil') {
    const m = MY();
    return `
      <a class="bn-av ${on == 'perfil' ? 'on' : ''}" href="#/perfil" aria-label="Perfil">
        ${av(m.n, m.h, 34, m.s)}
      </a>
    `;
  }

  return `
    <a class="${on == x[0] ? 'on' : ''}" href="#/${x[0]}" aria-label="${x[2]}">
      ${ic(x[1])}
    </a>
  `;
};

let SIDE_LOCK = false;

document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('.side a');
  if (a && e.detail > 0) {
    SIDE_LOCK = true;
    a.closest('.side').classList.add('trava');
  }
});

document.addEventListener('mouseover', (e) => {
  if (SIDE_LOCK && e.target.closest && !e.target.closest('.side')) {
    SIDE_LOCK = false;
    const s = document.querySelector('.side');
    if (s) s.classList.remove('trava');
  }
});