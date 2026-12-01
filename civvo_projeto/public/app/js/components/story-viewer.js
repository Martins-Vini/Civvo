/* Visualizador de Momentos. */

const STLIKE = new Set();
let STPAUSE = false;
let STSTART = 0;
let STREM = 5000;

function pruneStories() {
  for (let i = STORIES.length - 1; i >= 0; i--) {
    const s = STORIES[i];
    s.imgs = s.imgs.filter((m) => typeof m == 'string' || !m.exp || m.exp > Date.now());
    if (!s.imgs.length) STORIES.splice(i, 1);
  }
}

function openStory(i) {
  SIDX = i;
  IIDX = 0;
  renderStory();
}

function renderStory() {
  clearTimeout(TM);
  const s = STORIES[SIDX];
  if (!s) return closeStory();
  
  const o = ong(s.o);
  let el = $('#sv');
  
  if (!el) {
    rememberFocus();
    el = document.createElement('div');
    el.id = 'sv';
    el.className = 'sv';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', 'Momentos');
    document.body.appendChild(el);
    syncOverlays();
  }

  const m = s.imgs[IIDX];
  const it = typeof m == 'string' ? { caption: m } : m;
  const lk = STLIKE.has(SIDX + '-' + IIDX);
  const bgStyle = it.src ? `#14232c url('${esc(it.src)}') center/cover` : '#39677e';

  const progressHtml = s.imgs
    .map((_, k) => `<i class="${k < IIDX ? 'd' : k == IIDX ? 'a' : ''}"><b></b></i>`)
    .join('');

  el.innerHTML = `
    <div class="sc" style="background:${bgStyle}">
      <div>
        <div class="pg">${progressHtml}</div>
        <div class="ph" style="padding:12px 0">
          ${av(o.name, o.h, 36)}
          <b>${esc(o.name)}</b>
          <button class="sp" style="margin-left:auto" aria-label="Pausar momento" onclick="pauseStory()">${ic('pause')}</button>
          <button style="color:#fff;font-size:22px;margin-left:6px" aria-label="Fechar" onclick="closeStory()">✕</button>
        </div>
      </div>
      <div style="text-align:center;font-size:24px;font-weight:700;text-shadow:0 2px 10px rgba(0,0,0,.45)">
        ${esc(it.caption || '')}
      </div>
      <div class="rx" role="group" aria-label="Reações rápidas">
        ${['❤️', '🙏', '👏', '😮'].map((x) => `<button type="button" aria-label="Reagir com ${x}" onclick="reagirMomento('${x}')">${x}</button>`).join('')}
      </div>
      <div class="rp">
        <input aria-label="Responder" placeholder="Responder…" onkeydown="if(event.key=='Enter'){responderMomento(this)}">
        <button class="sh" aria-label="Compartilhar momento" onclick="compartilharMomento()">${ic('share')}</button>
        <button class="sh ${lk ? 'liked' : ''}" aria-label="Curtir" aria-pressed="${lk}" onclick="likeStory(this)">${ic('heart')}</button>
      </div>
      <div class="tz">
        <div onclick="stepStory(-1)"></div>
        <div onclick="stepStory(1)"></div>
      </div>
    </div>
  `;

  STPAUSE = false;
  STREM = 5000;
  STSTART = Date.now();
  TM = setTimeout(() => stepStory(1), STREM);
}

/* reação rápida: o emoji sobe na tela e vai como resposta para a ONG (mesmo caminho do campo "Responder") */
function reagirMomento(emoji) {
  const sc = document.querySelector('.sc');
  if (!sc) return;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches && !document.documentElement.classList.contains('rm')) {
    for (let i = 0; i < 5; i++) {
      const f = document.createElement('span');
      f.className = 'rx-f';
      f.textContent = emoji;
      f.style.setProperty('--dx', Math.round(Math.random() * 120 - 60) + 'px');
      f.style.animationDelay = i * 90 + 'ms';
      sc.appendChild(f);
      setTimeout(() => f.remove(), 1700);
    }
  }
  const inp = sc.querySelector('.rp input');
  if (inp) {
    inp.value = emoji;
    responderMomento(inp);
  }
}

function pauseStory() {
  const sc = document.querySelector('.sc');
  if (!sc) return;
  
  STPAUSE = !STPAUSE;
  
  if (STPAUSE) {
    clearTimeout(TM);
    STREM -= Date.now() - STSTART;
  } else {
    STSTART = Date.now();
    TM = setTimeout(() => stepStory(1), STREM);
  }
  
  sc.classList.toggle('paused', STPAUSE);
  
  const b = sc.querySelector('.sp');
  b.classList.toggle('on', STPAUSE);
  b.innerHTML = ic(STPAUSE ? 'play' : 'pause');
  b.setAttribute('aria-label', STPAUSE ? 'Retomar momento' : 'Pausar momento');
}

function likeStory(b) {
  if (!DEMO) return emBreve('Curtir momentos estará disponível em breve.');
  const k = SIDX + '-' + IIDX;
  STLIKE.has(k) ? STLIKE.delete(k) : STLIKE.add(k);
  b.classList.toggle('liked');
  b.setAttribute('aria-pressed', STLIKE.has(k));
}

/* envia a resposta pro chat da ONG que postou o Momento (o back já cria a conversa, se não existir) */
async function responderMomento(input) {
  const texto = input.value.trim();
  if (!texto) return;

  const s = STORIES[SIDX];
  const m = s && s.imgs[IIDX];
  const it = typeof m == 'string' ? { caption: m } : m;

  if (DEMO) {
    toast('Resposta enviada.');
    input.value = '';
    return;
  }

  if (!it || !it.id) {
    toast('Não foi possível identificar este Momento.');
    return;
  }

  input.disabled = true;
  try {
    const userId = await usuarioDaOng(s.o);
    if (!userId) throw new Error('Não foi possível identificar a ONG.');
    await ChatBackend.enviar(String(userId), { tipo: 'MOMENT_REPLY', texto, momentId: it.id });
    toast('Resposta enviada para a ONG.');
    input.value = '';
  } catch (e) {
    toast(e.message || 'Não foi possível enviar a resposta.');
  } finally {
    input.disabled = false;
  }
}

/* mesma telinha de escolha usada em sharePost() (components/post.js): chat da Civvo ou fora */
function compartilharMomento() {
  const s = STORIES[SIDX];
  const m = s && s.imgs[IIDX];
  const it = typeof m == 'string' ? { caption: m } : m;

  if (DEMO) return emBreve('Compartilhar Momentos estará disponível em breve.');
  if (!it || !it.id) return toast('Não foi possível identificar este Momento.');

  pauseStory();
  openModal(
    `<h3>Compartilhar Momento</h3>
     <button type="button" class="btn light full" onclick="closeModal();abrirCompartilharNaCivvo({tipo:'MOMENT_SHARE', momentId:${it.id}})">Compartilhar no chat da Civvo</button>
     <button type="button" class="btn ghost full" style="margin-top:8px" onclick="closeModal();compartilharMomentoFora()">Compartilhar fora (WhatsApp, Instagram…)</button>`,
    'Compartilhar'
  );
}

/* Momentos expiram, então não dá pra linkar direto pra um deles como se faz com um post;
   leva pro feed geral, convidando a pessoa a conhecer a Civvo */
async function compartilharMomentoFora() {
  const url = location.href.split('#')[0] + '#/feed';
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Civvo', text: 'Veja este Momento na Civvo', url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast('Link copiado.');
  } catch (e) {
    if (e.name != 'AbortError') prompt('Copie o link:', url);
  }
}

function stepStory(d) {
  IIDX += d;
  if (IIDX < 0) {
    SIDX = Math.max(0, SIDX - 1);
    IIDX = 0;
  } else if (IIDX >= STORIES[SIDX].imgs.length) {
    SIDX++;
    IIDX = 0;
  }
  renderStory();
}

function closeStory() {
  clearTimeout(TM);
  const v = document.getElementById('sv');
  if (v) {
    v.remove();
    overlayClosed();
  }
}

addEventListener('keydown', (e) => {
  if (e.key == ' ' && $('#sv') && !['INPUT', 'TEXTAREA'].includes(e.target.tagName)) {
    e.preventDefault();
    pauseStory();
  }
});