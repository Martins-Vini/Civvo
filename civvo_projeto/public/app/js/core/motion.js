/* Animações de tela, curtida e barras de campanha. Chamado pelo router depois de cada render. */
const motion = (() => {
  const reduz = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('rm');
  const vistas = new Set(); /* ids de campanhas que já animaram: re-render não repete a animação */
  let io = null;
  let mo = null;
  let agendado = false;

  const revelar = (el) => {
    el.classList.add('cheio');
    el.querySelectorAll('[data-count]').forEach((c) => {
      if (c.dataset.done) return;
      c.dataset.done = '1';
      if (typeof countUp == 'function') countUp(c, c.dataset.count, { fmt: money });
    });
    const k = el.closest('[data-p]')?.dataset.p;
    if (k) vistas.add(k);
  };

  function reveal(root = document) {
    root.querySelectorAll('.bar.anim:not([data-rv])').forEach((el) => {
      el.dataset.rv = '1';
      const k = el.closest('[data-p]')?.dataset.p;
      if (reduz() || !('IntersectionObserver' in window)) {
        el.classList.add('cheio', 'now');
        return;
      }
      if (k && vistas.has(k)) {
        el.classList.add('cheio', 'now');
        el.querySelectorAll('[data-count]').forEach((c) => {
          c.dataset.done = '1';
          c.textContent = money(c.dataset.count);
        });
        return;
      }
      io ??= new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            io.unobserve(e.target);
            revelar(e.target);
          }),
        { threshold: 0.3 }
      );
      io.observe(el);
    });
  }

  /* transição de rota: filhos diretos do conteúdo sobem em cascata */
  function pageIn(main) {
    if (!main || reduz()) return;
    [...main.children].slice(0, 12).forEach((c, i) => c.style.setProperty('--i', i));
    main.classList.remove('pg-in');
    void main.offsetWidth; /* reinicia a animação */
    main.classList.add('pg-in');
    setTimeout(() => main.classList.remove('pg-in'), 900);
  }

  /* coração da curtida: partículas em leque */
  function burst(btn) {
    if (!btn || reduz()) return;
    btn.classList.remove('pop');
    void btn.offsetWidth;
    btn.classList.add('pop');
    for (let i = 0; i < 7; i++) {
      const a = (Math.PI * 2 * i) / 7 + Math.random() * 0.5;
      const d = 18 + Math.random() * 14;
      const s = document.createElement('i');
      s.className = 'bs';
      s.style.setProperty('--dx', Math.cos(a) * d + 'px');
      s.style.setProperty('--dy', Math.sin(a) * d + 'px');
      btn.appendChild(s);
      setTimeout(() => s.remove(), 750);
    }
  }

  /* conteúdo carregado depois (mais posts, troca de aba): observa o conteúdo e revela o que for novo */
  function vigiar(main) {
    if (!main || !('MutationObserver' in window)) return;
    mo?.disconnect();
    mo = new MutationObserver(() => {
      if (agendado) return;
      agendado = true;
      requestAnimationFrame(() => {
        agendado = false;
        reveal(main);
        contadores(main);
      });
    });
    mo.observe(main, { childList: true, subtree: true });
  }

  /* números dos cartões do perfil: contam uma vez por valor (re-render não repete) */
  const contados = new Set();
  function contadores(root) {
    root.querySelectorAll('[data-cnt]:not([data-done])').forEach((el) => {
      el.dataset.done = '1';
      const k = el.dataset.cl + '|' + el.dataset.cnt;
      if (contados.has(k) || reduz() || typeof countUp != 'function') return;
      contados.add(k);
      countUp(el, el.dataset.cnt, { ms: 900 });
    });
  }

  function depoisDoRender(nav) {
    const main = document.getElementById('conteudo');
    if (!main) return;
    if (nav) pageIn(main);
    reveal(main);
    contadores(main);
    vigiar(main);
  }

  return { reveal, pageIn, burst, depoisDoRender };
})();
