/* Contador animado: countUp(el, valorFinal, { fmt, ms }). Sem movimento, escreve o valor final direto. */
function countUp(el, to, { fmt = (v) => String(Math.round(v)), ms = 1100 } = {}) {
  const alvo = +to || 0;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('rm');
  if (reduz || !alvo) {
    el.textContent = fmt(alvo);
    return;
  }
  const t0 = performance.now();
  const passo = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3); /* easeOutCubic */
    el.textContent = fmt(alvo * e);
    if (k < 1 && el.isConnected) requestAnimationFrame(passo);
    else el.textContent = fmt(alvo);
  };
  requestAnimationFrame(passo);
}
