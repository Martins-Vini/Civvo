/* Gráficos pequenos em SVG puro (sem biblioteca): sparkline(valores) e barras (ver dashboard.js). */
function sparkline(vals, { w = 120, h = 36, cor = 'var(--pri)' } = {}) {
  const v = (vals || []).map((x) => +x || 0);
  if (v.length < 2) return `<svg class="spk" width="${w}" height="${h}" aria-hidden="true"></svg>`;
  const max = Math.max(...v), min = Math.min(...v);
  const faixa = max - min || 1;
  const pad = 3;
  const pts = v.map((x, i) => [pad + (i * (w - pad * 2)) / (v.length - 1), h - pad - ((x - min) / faixa) * (h - pad * 2)]);
  const linha = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  const area = `${linha} L${pts[pts.length - 1][0].toFixed(1)} ${h} L${pts[0][0].toFixed(1)} ${h} Z`;
  const ult = pts[pts.length - 1];
  return `<svg class="spk" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false" style="color:${cor}">
    <path class="a" d="${area}" fill="currentColor" opacity=".13"/>
    <path class="l" d="${linha}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
    <circle class="p" cx="${ult[0].toFixed(1)}" cy="${ult[1].toFixed(1)}" r="3" fill="currentColor"/></svg>`;
}
