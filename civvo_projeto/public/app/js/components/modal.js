
function openModal(html, label) {
  closeModal();
  rememberFocus();

  const m = document.createElement('div');
  m.id = 'md';
  m.className = 'md';
  m.setAttribute('role', 'dialog');
  m.setAttribute('aria-modal', 'true');
  m.setAttribute('aria-label', label || 'Janela');
  
  m.innerHTML = `
    <div class="mc">
      <button class="mx" aria-label="Fechar" onclick="closeModal()">✕</button>
      ${html}
    </div>
  `;

  m.onclick = (e) => {
    if (e.target == m) closeModal();
  };

  document.body.appendChild(m);
  syncOverlays();
  
  m.querySelector('input, textarea')?.focus();
}

function closeModal() {
  const m = document.getElementById('md');
  if (m) {
    m.remove();
    overlayClosed();
  }
}

/* Aviso rápido empilhável. tipo: 'ok' | 'erro' | 'info' (se omitido, deduz pelo texto). Clique para fechar. */
function toast(t, tipo) {
  let box = document.getElementById('toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    box.className = 'toasts';
    document.body.appendChild(box);
  }

  const txt = String(t ?? '');
  const tp =
    tipo ||
    (/n[ãa]o foi poss[ií]vel|erro|falha|inv[áa]lid|expirou|incorret|indispon[ií]vel/i.test(txt)
      ? 'erro'
      : /copiad|enviad|salv|exclu[ií]d|impulsionad|agora segue|conclu[ií]d|obrigado|aprovad|registrad/i.test(txt)
        ? 'ok'
        : 'info');
  const icone = { ok: 'check', erro: 'circle-alert', info: 'info' }[tp];

  const e = document.createElement('div');
  e.className = 'toast ' + tp;
  e.setAttribute('role', tp == 'erro' ? 'alert' : 'status');
  e.innerHTML = `<span class="tt-i" aria-hidden="true">${typeof lc == 'function' ? lc(icone, 18) : ''}</span><span class="tt-t"></span>`;
  e.querySelector('.tt-t').textContent = txt;

  const fecha = () => {
    if (!e.isConnected) return;
    e.classList.add('saindo');
    setTimeout(() => e.remove(), 220);
  };
  e.onclick = fecha;
  box.appendChild(e);
  while (box.children.length > 3) box.firstElementChild.remove();
  setTimeout(fecha, 3200);
}

addEventListener('keydown', (e) => {
  if (e.key == 'Escape') {
    if (document.getElementById('md')) {
      closeModal();
    } else if (document.getElementById('pv')) {
      closeViewer();
    } else {
      closeStory();
    }
  }
});