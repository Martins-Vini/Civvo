/* Esqueletos de carregamento. */

const sk = (h, w = '100%', x = '') =>
  `<div class="sk" style="height:${h}px;width:${w};${x}"></div>`;

const skCard = () =>
  `<div class="card" style="padding:16px;margin-bottom:14px">
    ${sk(16, '40%', 'margin-bottom:12px')}
    ${sk(12, '90%', 'margin-bottom:8px')}
    ${sk(12, '70%')}
  </div>`;

/* cartão de publicação: cabeçalho com avatar, imagem e linhas de texto */
const skPost = () =>
  `<div class="card" style="overflow:hidden;margin-bottom:18px">
    <div style="display:flex;gap:12px;align-items:center;padding:14px 16px">
      ${sk(44, '44px', 'border-radius:50%;flex:none')}
      <div style="flex:1">${sk(14, '46%', 'margin-bottom:8px')}${sk(11, '28%')}</div>
    </div>
    ${sk(210, '100%', 'border-radius:0')}
    <div style="padding:14px 16px">${sk(12, '92%', 'margin-bottom:8px')}${sk(12, '64%')}</div>
  </div>`;

const SKELS = {
  lista: () =>
    sk(26, '180px', 'margin-bottom:18px') +
    sk(44, '100%', 'margin-bottom:16px') +
    skPost() +
    skPost(),
  perfil: () =>
    `<div class="card" style="overflow:hidden">
      ${sk(190, '100%', 'border-radius:0')}
      <div style="padding:0 24px 24px">
        ${sk(104, '104px', 'border-radius:50%;margin-top:-52px')}
        ${sk(24, '220px', 'margin:14px 0 10px')}
        ${sk(14, '60%', 'margin-bottom:20px')}
        ${sk(14, '40%')}
      </div>
    </div>`,
};

const SK_TIPO = { 
  buscar: 'lista', 
  post: 'lista', 
  perfil: 'perfil', 
  ong: 'perfil' 
};

const SK_ON = { 
  ong: 'buscar', 
  post: 'feed' 
};

const VISTAS = new Set();

function carregando(r, a) {
  const k = r + '/' + (a || '');
  if (!DEMO || LATENCIA.max <= 0 || !SK_TIPO[r] || VISTAS.has(k)) return false;

  VISTAS.add(k);
  const root = document.getElementById('root');

  root.innerHTML = shell(
    `<div role="status" aria-busy="true"><span class="sr">Carregando…</span>${SKELS[SK_TIPO[r]]()}</div>`,
    SK_ON[r] || r,
    { rightCol: 0, wide: 1 },
  );

  setTitle(r, a);
  aplicarTema(r);
  a11yHeadings(r, a);

  setTimeout(
    () => {
      if (rotaAtual() == r) {
        go();
        focusTop();
      }
    },
    LATENCIA.min + Math.random() * (LATENCIA.max - LATENCIA.min),
  );

  return true;
}

const CMT_OK = new Set();

function cmtsInicial(pid) {
  // Já carregamos os comentários reais deste post nesta sessão: só desenha o que já está em memória.
  if (CMT_OK.has(pid)) {
    return nest(pid) || semComentarios();
  }

  if (DEMO) {
    if (LATENCIA.max <= 0) {
      CMT_OK.add(pid);
      return nest(pid) || semComentarios();
    }

    chamar().then(() => {
      CMT_OK.add(pid);
      drawComments(pid);
    });
  } else {
    // Sessão real: busca os comentários salvos no MySQL antes de desenhar.
    // Sem isso, o post-viewer (modal rápido) nunca ia buscar no banco e sempre
    // mostrava "Seja o primeiro a comentar", mesmo havendo comentários salvos.
    carregarComentariosReais(pid).then(() => CMT_OK.add(pid));
  }

  const skeletons = [0, 1, 2]
    .map(() => `
      <div style="display:flex;gap:10px;padding:10px 0">
        ${sk(30, '30px', 'border-radius:50%;flex:none')}
        <div style="flex:1">
          ${sk(12, '35%', 'margin-bottom:8px')}
          ${sk(12, '85%')}
        </div>
      </div>
    `)
    .join('');

  return `
    <div role="status" aria-busy="true">
      <span class="sr">Carregando comentários…</span>
      ${skeletons}
    </div>
  `;
}