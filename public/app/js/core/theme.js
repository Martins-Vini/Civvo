const ROTAS_APP = new Set([
  'feed',
  'buscar',
  'chats',
  'avisos',
  'perfil',
  'config',
  'planos',
  'painel',
  'admin',
  'doar',
  'recibo',
  'post',
  'editar-perfil',
  'ong',
  'doador',
]);

let TEMA = 'claro';
try {
  const t = localStorage.getItem('civvo-tema');
  if (t == 'escuro' || t == 'claro') TEMA = t;
} catch (e) {}
const rotaAtual = () => (location.hash.slice(2) || 'feed').split('/')[0];
function aplicarTema(r = rotaAtual()) {
  const app = ROTAS_APP.has(r);
  document.body.classList.toggle('t-claro', app && TEMA == 'claro');
  document.body.classList.toggle('t-escuro', app && TEMA == 'escuro');
}

function setTema(t) {
  TEMA = t;
  try {
    localStorage.setItem('civvo-tema', t);
  } catch (e) {}
  aplicarTema();
  go();
}

const TEMAS = [
  ['claro', 'Claro (principal)', 'Fundo branco e textos pretos'],
  ['escuro', 'Escuro', 'Fundo preto e textos brancos'],
];

const cardTema = () =>
  `<div class="card set"><h4>Aparência</h4><div class="temas" role="radiogroup" aria-label="Tema">${TEMAS.map(([k, n, d]) => `<button class="tema ${TEMA == k ? 'on' : ''}" role="radio" aria-checked="${TEMA == k}" onclick="setTema('${k}')"><span class="prev p-${k}" aria-hidden="true"></span><b>${n}</b><small>${d}</small></button>`).join('')}</div></div>`;
/* ---- Acessibilidade e conforto (Configurações): tamanho do conteúdo, modo compacto, alto contraste, movimento ---- */
const PREFS_KEY = 'civvo-prefs';
const PREFS = { zoom: 100, compacto: false, contraste: false, movimento: 'sistema' };
try {
  Object.assign(PREFS, JSON.parse(localStorage.getItem(PREFS_KEY) || '{}'));
} catch (e) {}

function aplicarPrefs() {
  const h = document.documentElement;
  h.style.setProperty('--zoom', String((+PREFS.zoom || 100) / 100));
  h.classList.toggle('compact', !!PREFS.compacto);
  h.classList.toggle('hc', !!PREFS.contraste);
  h.classList.toggle('rm', PREFS.movimento == 'reduzir');
}

function setPref(k, v) {
  PREFS[k] = v;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(PREFS));
  } catch (e) {}
  aplicarPrefs();
  go();
}

aplicarPrefs();

const tg = (k, rot, desc) =>
  `<div class="srow"><div><b>${rot}</b><small style="display:block;color:var(--mut)">${desc}</small></div>
    <button type="button" class="tg ${PREFS[k] ? 'on' : ''}" role="switch" aria-checked="${!!PREFS[k]}" aria-label="${rot}" onclick="setPref('${k}', ${!PREFS[k]})"><i></i></button></div>`;

const cardAcessibilidade = () => {
  const zooms = [[90, 'Pequeno'], [100, 'Padrão'], [115, 'Grande'], [130, 'Maior']];
  const movs = [['sistema', 'Do sistema'], ['reduzir', 'Reduzir']];
  const seg = (lista, atual, chave, rotulo) =>
    `<div class="seg" role="radiogroup" aria-label="${rotulo}">${lista.map(([v, n]) => `<button type="button" role="radio" aria-checked="${atual == v}" class="${atual == v ? 'on' : ''}" onclick="setPref('${chave}', ${typeof v == 'string' ? `'${v}'` : v})">${n}</button>`).join('')}</div>`;

  return `<div class="card set">
    <h4>Acessibilidade e conforto</h4>
    <div class="srow"><div><b>Tamanho do conteúdo</b><small style="display:block;color:var(--mut)">Aumenta ou diminui textos e cartões da tela.</small></div>${seg(zooms, PREFS.zoom, 'zoom', 'Tamanho do conteúdo')}</div>
    ${tg('compacto', 'Modo compacto', 'Menos espaço entre os itens: cabe mais coisa na tela.')}
    ${tg('contraste', 'Alto contraste', 'Bordas e textos mais fortes e foco bem visível.')}
    <div class="srow"><div><b>Movimento</b><small style="display:block;color:var(--mut)">“Reduzir” desliga animações e confete.</small></div>${seg(movs, PREFS.movimento, 'movimento', 'Movimento')}</div>
    <div class="srow"><div><b>Atalhos e ajuda</b><small style="display:block;color:var(--mut)"><kbd>Ctrl</kbd> + <kbd>K</kbd> abre a busca rápida em qualquer tela.</small></div>
      <button type="button" class="btn light sm" onclick="iniciarTour(true)">Rever o tour</button></div>
  </div>`;
};
