/* Confete de comemoração (doação concluída). Não faz nada com "reduzir movimento". */
function confete({ n = 90 } = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('rm')) return;
  const cores = ['#39677e', '#6fc3e8', '#b7e7ff', '#f0c36a', '#6fe0a6', '#ff9a8f'];
  const caixa = document.createDocumentFragment();
  const nos = [];
  for (let i = 0; i < n; i++) {
    const e = document.createElement('i');
    e.className = 'cf-pc';
    e.style.left = Math.random() * 100 + 'vw';
    e.style.background = cores[i % cores.length];
    e.style.setProperty('--x', (Math.random() * 160 - 80).toFixed(0) + 'px');
    e.style.setProperty('--r', (360 + Math.random() * 720).toFixed(0) + 'deg');
    e.style.setProperty('--d', (Math.random() * 0.5).toFixed(2) + 's');
    e.style.setProperty('--t', (1.8 + Math.random() * 1.4).toFixed(2) + 's');
    e.style.width = 6 + Math.random() * 6 + 'px';
    nos.push(e);
    caixa.appendChild(e);
  }
  document.body.appendChild(caixa);
  setTimeout(() => nos.forEach((e) => e.remove()), 4200);
}
