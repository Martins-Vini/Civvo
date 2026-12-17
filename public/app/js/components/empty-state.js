/* Estados vazios com ilustração (SVG inline, usa as cores do tema). emptyState('avisos'|'busca'|'generico', texto, titulo?) */
const EMPTY_SVG = {
  avisos: '<path d="M60 22c-14 0-24 10-24 24 0 20-8 26-8 26h64s-8-6-8-26c0-14-10-24-24-24z" fill="var(--soft)" stroke="var(--pri)" stroke-width="3" stroke-linejoin="round"/><path d="M52 82a8 8 0 0016 0" fill="none" stroke="var(--pri)" stroke-width="3" stroke-linecap="round"/><circle cx="92" cy="30" r="7" fill="var(--pri)" opacity=".25"/><circle cx="26" cy="38" r="4" fill="var(--pri)" opacity=".2"/>',
  busca: '<circle cx="54" cy="52" r="26" fill="var(--soft)" stroke="var(--pri)" stroke-width="3"/><path d="M74 72l22 22" stroke="var(--pri)" stroke-width="5" stroke-linecap="round"/><path d="M44 52h20M54 42v20" stroke="var(--pri)" stroke-width="3" stroke-linecap="round" opacity=".35"/><circle cx="100" cy="30" r="5" fill="var(--pri)" opacity=".22"/>',
  chat: '<path d="M24 34a10 10 0 0110-10h44a10 10 0 0110 10v26a10 10 0 01-10 10H50l-16 14V70a10 10 0 01-10-10z" fill="var(--soft)" stroke="var(--pri)" stroke-width="3" stroke-linejoin="round"/><circle cx="42" cy="47" r="3.5" fill="var(--pri)"/><circle cx="56" cy="47" r="3.5" fill="var(--pri)" opacity=".7"/><circle cx="70" cy="47" r="3.5" fill="var(--pri)" opacity=".4"/>',
  generico: '<rect x="28" y="30" width="64" height="52" rx="10" fill="var(--soft)" stroke="var(--pri)" stroke-width="3"/><path d="M28 48h64" stroke="var(--pri)" stroke-width="3" opacity=".4"/><circle cx="42" cy="39" r="3" fill="var(--pri)"/><path d="M44 66h32" stroke="var(--pri)" stroke-width="3" stroke-linecap="round" opacity=".35"/>',
};

function emptyState(tipo, texto, titulo = '') {
  const svg = EMPTY_SVG[tipo] || EMPTY_SVG.generico;
  return `<div class="emp vazio" role="status">
    <svg class="vz-svg" viewBox="0 0 120 100" width="120" height="100" aria-hidden="true" focusable="false">${svg}</svg>
    ${titulo ? `<b class="vz-t">${esc(titulo)}</b>` : ''}
    <p>${texto}</p>
  </div>`;
}
