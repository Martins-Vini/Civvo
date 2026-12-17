/* Lightbox de fotos: zoom (roda, pinça, duplo clique), arrastar, deslizar para trocar, miniaturas e teclado.
   Abre ao clicar numa foto dentro do visualizador da publicação (#pv). abrirLightbox(imgs, indice) também pode ser chamado direto. */
const LB = { imgs: [], i: 0, z: 1, x: 0, y: 0, ptrs: new Map(), d0: 0, z0: 1, arrasto: null };

function abrirLightbox(imgs, i = 0) {
  if (!imgs || !imgs.length) return;
  fecharLightbox(true);
  rememberFocus();
  Object.assign(LB, { imgs, i, z: 1, x: 0, y: 0 });

  const el = document.createElement('div');
  el.id = 'lb';
  el.className = 'lb';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Foto ampliada');
  el.innerHTML = `
    <div class="lb-top"><span class="lb-n" aria-live="polite"></span><div>
      <button type="button" class="lb-b" data-a="out" aria-label="Diminuir">−</button>
      <button type="button" class="lb-b" data-a="in" aria-label="Aumentar">+</button>
      <button type="button" class="lb-b" data-a="x" aria-label="Fechar">✕</button></div></div>
    <div class="lb-stage"><img class="lb-img" alt="" draggable="false"></div>
    ${imgs.length > 1 ? `<button type="button" class="lb-nav prev" data-a="prev" aria-label="Foto anterior">‹</button><button type="button" class="lb-nav next" data-a="next" aria-label="Próxima foto">›</button>
    <div class="lb-th">${imgs.map((s, k) => `<button type="button" data-k="${k}" aria-label="Ver foto ${k + 1}"><img src="${esc(s)}" alt="" draggable="false"></button>`).join('')}</div>` : ''}`;
  document.body.appendChild(el);
  syncOverlays();

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a],[data-k]');
    if (b) {
      const a = b.dataset.a;
      if (a == 'x') fecharLightbox();
      else if (a == 'prev') lbIr(-1);
      else if (a == 'next') lbIr(1);
      else if (a == 'in') lbZoom(LB.z * 1.4);
      else if (a == 'out') lbZoom(LB.z / 1.4);
      else lbIr(0, +b.dataset.k);
    } else if (e.target.classList.contains('lb-stage') && LB.z == 1 && !LB.moveu) fecharLightbox();
  });

  const st = el.querySelector('.lb-stage');
  st.addEventListener('wheel', (e) => { e.preventDefault(); lbZoom(LB.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
  st.addEventListener('dblclick', () => lbZoom(LB.z > 1 ? 1 : 2.5));
  st.addEventListener('pointerdown', lbDown);
  st.addEventListener('pointermove', lbMove);
  st.addEventListener('pointerup', lbUp);
  st.addEventListener('pointercancel', lbUp);

  lbPinta();
  el.querySelector('[data-a="x"]').focus();
}

function fecharLightbox(silencioso) {
  const el = document.getElementById('lb');
  if (!el) return;
  el.remove();
  LB.ptrs.clear();
  if (!silencioso) overlayClosed();
}

function lbPinta() {
  const el = document.getElementById('lb');
  if (!el) return;
  const img = el.querySelector('.lb-img');
  if (img.getAttribute('src') != LB.imgs[LB.i]) img.src = LB.imgs[LB.i];
  img.style.transform = `translate(${LB.x}px, ${LB.y}px) scale(${LB.z})`;
  img.classList.toggle('zoom', LB.z > 1);
  el.querySelector('.lb-n').textContent = LB.imgs.length > 1 ? `${LB.i + 1} / ${LB.imgs.length}` : '';
  el.querySelectorAll('.lb-th button').forEach((b, k) => b.classList.toggle('on', k == LB.i));
}

function lbIr(d, para) {
  const n = LB.imgs.length;
  LB.i = para != null ? para : (LB.i + d + n) % n;
  LB.z = 1; LB.x = 0; LB.y = 0;
  lbPinta();
}

function lbZoom(z) {
  LB.z = Math.min(5, Math.max(1, z));
  if (LB.z == 1) { LB.x = 0; LB.y = 0; }
  lbPinta();
}

function lbDown(e) {
  e.currentTarget.setPointerCapture?.(e.pointerId);
  LB.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  LB.moveu = false;
  if (LB.ptrs.size == 2) {
    const [a, b] = [...LB.ptrs.values()];
    LB.d0 = Math.hypot(a.x - b.x, a.y - b.y);
    LB.z0 = LB.z;
  }
  LB.arrasto = { x0: e.clientX, y0: e.clientY, ox: LB.x, oy: LB.y };
}

function lbMove(e) {
  if (!LB.ptrs.has(e.pointerId)) return;
  LB.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (LB.ptrs.size == 2) {
    const [a, b] = [...LB.ptrs.values()];
    lbZoom(LB.z0 * (Math.hypot(a.x - b.x, a.y - b.y) / (LB.d0 || 1)));
    LB.moveu = true;
    return;
  }
  const g = LB.arrasto;
  if (!g) return;
  const dx = e.clientX - g.x0;
  const dy = e.clientY - g.y0;
  if (Math.abs(dx) + Math.abs(dy) > 6) LB.moveu = true;
  if (LB.z > 1) {
    LB.x = g.ox + dx;
    LB.y = g.oy + dy;
    lbPinta();
  }
}

function lbUp(e) {
  const g = LB.arrasto;
  LB.ptrs.delete(e.pointerId);
  if (LB.ptrs.size) return;
  /* sem zoom, deslizar para o lado troca de foto */
  if (g && LB.z == 1 && LB.imgs.length > 1) {
    const dx = e.clientX - g.x0;
    if (Math.abs(dx) > 60 && Math.abs(e.clientY - g.y0) < 80) lbIr(dx < 0 ? 1 : -1);
  }
  LB.arrasto = null;
  setTimeout(() => (LB.moveu = false), 0);
}

/* clique numa foto dentro do visualizador abre o lightbox com todas as fotos da publicação */
document.addEventListener('click', (e) => {
  const img = e.target.closest && e.target.closest('#pv .pvm img');
  if (!img) return;
  const todas = [...img.closest('.pvm').querySelectorAll('img')];
  /* no carrossel, descobre qual foto está visível */
  const car = img.closest('.car');
  const idx = car ? Math.max(0, Math.round(car.scrollLeft / (car.clientWidth || 1))) : 0;
  abrirLightbox(todas.map((x) => x.currentSrc || x.src), car ? idx : 0);
});

/* teclado: setas, + e −, Esc fecha só o lightbox (e não o visualizador por baixo) */
addEventListener('keydown', (e) => {
  if (!document.getElementById('lb')) return;
  if (e.key == 'Escape') { e.stopImmediatePropagation(); fecharLightbox(); }
  else if (e.key == 'ArrowLeft' && LB.imgs.length > 1) lbIr(-1);
  else if (e.key == 'ArrowRight' && LB.imgs.length > 1) lbIr(1);
  else if (e.key == '+' || e.key == '=') lbZoom(LB.z * 1.4);
  else if (e.key == '-') lbZoom(LB.z / 1.4);
}, true);
