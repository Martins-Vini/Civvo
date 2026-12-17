/* Tour guiado de primeiro acesso: destaca partes do menu com um "holofote". Aparece uma vez por perfil
   (guarda em localStorage); "Rever o tour" em Configurações chama iniciarTour(true). */
const TOUR_KEY = (r) => 'civvo-tour:' + r;
let TOUR = null;

const tourVisivel = (sel) => [...document.querySelectorAll(sel)].find((e) => e.offsetParent !== null || e.getClientRects().length);

function tourPassos() {
  const nav = (rota) => `.side a[href="#/${rota}"], .bnav a[href="#/${rota}"]`;
  const base = [{ t: 'Bem-vindo(a) à Civvo!', d: 'Um passeio rápido de menos de um minuto pelo que você encontra aqui.' }];

  if (ROLE == 'admin') {
    return [...base, { sel: nav('admin'), t: 'Painel de denúncias', d: 'Analise as denúncias de publicações e comentários.' }, { sel: nav('config'), t: 'Configurações', d: 'Tema, acessibilidade e conta.' }];
  }

  const passos = [
    ...base,
    { sel: nav('feed'), t: 'Feed', d: 'Campanhas, vagas de voluntariado e novidades das ONGs que você acompanha.' },
    { sel: nav('buscar'), t: 'Buscar', d: 'Encontre ONGs e pessoas por nome ou causa.' },
    { sel: nav('chats'), t: 'Conversas', d: 'Fale direto com ONGs e doadores, com envio de fotos, áudios e arquivos.' },
  ];
  if (ROLE == 'ong') passos.push({ sel: nav('painel'), t: 'Painel', d: 'Acompanhe campanhas e o engajamento das suas publicações.' });
  passos.push(
    { sel: nav('perfil'), t: 'Seu perfil', d: ROLE == 'ong' ? 'Complete as informações da ONG para ganhar a confiança dos doadores.' : 'Suas causas, doações e quem você segue.' },
    { sel: nav('config'), t: 'Configurações', d: 'Tema escuro, tamanho do texto, modo compacto e alto contraste.' },
    { t: 'Atalho útil', d: 'Aperte <kbd>Ctrl</kbd> + <kbd>K</kbd> em qualquer tela para buscar ONGs, campanhas e ações rapidamente.' }
  );
  return passos;
}

function iniciarTour(forcar) {
  if (document.getElementById('tour') || window.__civvoPublico) return;
  if (!forcar) {
    try {
      if (localStorage.getItem(TOUR_KEY(ROLE))) return;
    } catch (e) {}
  }
  if (location.hash.startsWith('#/config') && !forcar) return;
  closeModal?.();
  TOUR = { i: 0, passos: tourPassos(), raf: 0 };

  const el = document.createElement('div');
  el.id = 'tour';
  el.className = 'tour';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Tour guiado');
  el.innerHTML = `<div class="tr-spot" aria-hidden="true"></div>
    <div class="tr-card" tabindex="-1">
      <div class="tr-dots" aria-hidden="true"></div>
      <h3 class="tr-t"></h3><p class="tr-d"></p>
      <div class="tr-a"><button type="button" class="btn ghost sm" data-a="pular">Pular</button><span style="flex:1"></span>
        <button type="button" class="btn light sm" data-a="ant">Voltar</button><button type="button" class="btn sm" data-a="prox">Próximo</button></div>
    </div>`;
  document.body.appendChild(el);

  el.addEventListener('click', (e) => {
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (a == 'pular') fimTour();
    else if (a == 'ant') tourIr(-1);
    else if (a == 'prox') (TOUR.i == TOUR.passos.length - 1 ? fimTour() : tourIr(1));
  });
  tourPinta();
  const laco = () => {
    if (!document.getElementById('tour')) return;
    tourPosiciona();
    TOUR.raf = requestAnimationFrame(laco);
  };
  laco();
}

function tourIr(d) {
  TOUR.i = Math.max(0, Math.min(TOUR.passos.length - 1, TOUR.i + d));
  tourPinta();
}

function tourPinta() {
  const el = document.getElementById('tour');
  if (!el) return;
  const p = TOUR.passos[TOUR.i];
  const ultimo = TOUR.i == TOUR.passos.length - 1;
  el.querySelector('.tr-t').textContent = p.t;
  el.querySelector('.tr-d').innerHTML = p.d;
  el.querySelector('.tr-dots').innerHTML = TOUR.passos.map((_, k) => `<i class="${k == TOUR.i ? 'on' : ''}"></i>`).join('');
  el.querySelector('[data-a="ant"]').hidden = TOUR.i == 0;
  el.querySelector('[data-a="pular"]').hidden = ultimo;
  const prox = el.querySelector('[data-a="prox"]');
  prox.textContent = ultimo ? 'Concluir' : TOUR.i == 0 ? 'Começar' : 'Próximo';
  prox.focus({ preventScroll: true });
}

/* acompanha o alvo (o menu é redesenhado a cada troca de tela) */
function tourPosiciona() {
  const el = document.getElementById('tour');
  if (!el) return;
  const p = TOUR.passos[TOUR.i];
  const alvo = p.sel ? tourVisivel(p.sel) : null;
  const spot = el.querySelector('.tr-spot');
  const card = el.querySelector('.tr-card');
  const vw = innerWidth, vh = innerHeight;

  if (!alvo) {
    spot.style.cssText = `left:${vw / 2}px;top:${vh / 2}px;width:0;height:0`;
    card.style.cssText = `left:50%;top:50%;transform:translate(-50%,-50%)`;
    return;
  }
  const r = alvo.getBoundingClientRect();
  const m = 8;
  spot.style.cssText = `left:${r.left - m}px;top:${r.top - m}px;width:${r.width + m * 2}px;height:${r.height + m * 2}px`;

  const cw = Math.min(320, vw - 24);
  const ch = card.offsetHeight || 170;
  let x, y;
  if (r.top > vh * 0.6) { /* alvo embaixo (barra inferior no celular): cartão acima */
    x = Math.min(vw - cw - 12, Math.max(12, r.left + r.width / 2 - cw / 2));
    y = r.top - ch - 18;
  } else if (r.left < vw * 0.35 && vw > 700) { /* menu lateral: cartão à direita */
    x = r.right + 18;
    y = Math.min(vh - ch - 12, Math.max(12, r.top + r.height / 2 - ch / 2));
  } else {
    x = Math.min(vw - cw - 12, Math.max(12, r.left));
    y = r.bottom + 18;
  }
  card.style.cssText = `left:${x}px;top:${Math.max(12, y)}px;width:${cw}px;transform:none`;
}

function fimTour() {
  document.getElementById('tour')?.remove();
  if (TOUR) cancelAnimationFrame(TOUR.raf);
  TOUR = null;
  try {
    localStorage.setItem(TOUR_KEY(ROLE), '1');
  } catch (e) {}
}

/* chamado pelo router depois do primeiro desenho: só mostra no primeiro acesso do perfil */
function tourAuto() {
  setTimeout(() => {
    if (window.__civvoPublico || DEMO) return; /* demonstração não precisa de tour */
    const r = location.hash.slice(2).split('/')[0];
    if (['feed', 'painel', 'admin', ''].includes(r)) iniciarTour(false);
  }, 1400);
}

addEventListener('keydown', (e) => {
  if (e.key == 'Escape' && document.getElementById('tour')) {
    e.stopImmediatePropagation();
    fimTour();
  } else if (document.getElementById('tour') && e.key == 'ArrowRight') {
    TOUR.i == TOUR.passos.length - 1 ? fimTour() : tourIr(1);
  } else if (document.getElementById('tour') && e.key == 'ArrowLeft') {
    tourIr(-1);
  }
}, true);
