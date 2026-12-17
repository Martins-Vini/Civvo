/* Busca rápida (Ctrl+K / ⌘K): telas, ONGs, campanhas e ações. Setas navegam, Enter abre, Esc fecha. */
const CMD = { itens: [], sel: 0 };

const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function cmdFontes() {
  const itens = [];
  (NAV[ROLE] || []).forEach((n) => itens.push({ g: 'Ir para', t: n[2], ic: n[1], href: '#/' + n[0] }));
  if (ROLE == 'ong') itens.push({ g: 'Ir para', t: 'Planos', ic: 'dash', href: '#/planos' });

  itens.push({ g: 'Ações', t: TEMA == 'escuro' ? 'Usar tema claro' : 'Usar tema escuro', ic: 'gear', fn: () => setTema(TEMA == 'escuro' ? 'claro' : 'escuro') });
  itens.push({ g: 'Ações', t: PREFS.compacto ? 'Desligar modo compacto' : 'Ligar modo compacto', ic: 'gear', fn: () => setPref('compacto', !PREFS.compacto) });
  itens.push({ g: 'Ações', t: 'Rever o tour guiado', ic: 'info', fn: () => iniciarTour(true) });
  itens.push({ g: 'Ações', t: 'Sair da conta', ic: 'out', fn: () => confirmarSair() });

  if (ROLE != 'admin') {
    ONGS.forEach((o) => itens.push({ g: 'ONGs', t: o.name, sub: o.cat || '', av: o, href: '#/ong/' + o.id }));
    POSTS.filter((p) => p.camp && p.camp.status != 'ENCERRADA').forEach((p) => {
      const o = ong(p.ong);
      itens.push({ g: 'Campanhas', t: (p.text || 'Campanha').slice(0, 70), sub: o ? o.name : '', ic: 'heart', href: '#/post/' + p.id });
    });
  }
  return itens;
}

function cmdFiltra(q) {
  const todos = cmdFontes();
  const k = semAcento(q).trim();
  if (!k) return todos.filter((i) => i.g != 'Campanhas').slice(0, 9);
  const palavras = k.split(/\s+/);
  return todos
    .map((i) => {
      const alvo = semAcento(i.t + ' ' + (i.sub || ''));
      if (!palavras.every((p) => alvo.includes(p))) return null;
      const t = semAcento(i.t);
      return { i, pts: (t.startsWith(k) ? 0 : t.includes(k) ? 1 : 2) };
    })
    .filter(Boolean)
    .sort((a, b) => a.pts - b.pts)
    .slice(0, 9)
    .map((x) => x.i);
}

function cmdLinha(i, k) {
  const icone = i.av ? av(i.av.name, i.av.h, 28, i.av.logo) : `<span class="cmd-ic">${typeof I != 'undefined' && I[i.ic] ? ic(i.ic) : lc(i.ic || 'search', 20)}</span>`;
  return `<li role="option" id="cmd-o${k}" aria-selected="${k == CMD.sel}" class="${k == CMD.sel ? 'on' : ''}" data-k="${k}">${icone}<span class="cmd-t">${esc(i.t)}${i.sub ? `<small>${esc(i.sub)}</small>` : ''}</span><em>${esc(i.g)}</em></li>`;
}

function cmdPinta() {
  const ul = document.getElementById('cmd-l');
  if (!ul) return;
  ul.innerHTML = CMD.itens.length
    ? CMD.itens.map(cmdLinha).join('')
    : `<li class="cmd-vazio" role="presentation">Nada encontrado. Tente outro nome.</li>`;
  const inp = document.getElementById('cmd-q');
  if (inp) inp.setAttribute('aria-activedescendant', CMD.itens.length ? 'cmd-o' + CMD.sel : '');
  ul.querySelector('.on')?.scrollIntoView({ block: 'nearest' });
}

function abrirPaleta() {
  if (window.__civvoPublico || document.getElementById('cmd')) return;
  rememberFocus();
  const el = document.createElement('div');
  el.id = 'cmd';
  el.className = 'cmd';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', 'Busca rápida');
  el.innerHTML = `
    <div class="cmd-c">
      <div class="cmd-b">${typeof ic == 'function' ? ic('search') : ''}
        <input id="cmd-q" type="text" role="combobox" aria-expanded="true" aria-controls="cmd-l" autocomplete="off" spellcheck="false" placeholder="Buscar telas, ONGs e campanhas…">
        <kbd>Esc</kbd></div>
      <ul id="cmd-l" role="listbox" aria-label="Resultados"></ul>
      <div class="cmd-f"><span><kbd>↑</kbd> <kbd>↓</kbd> navegar</span><span><kbd>Enter</kbd> abrir</span></div>
    </div>`;
  document.body.appendChild(el);
  syncOverlays();

  CMD.sel = 0;
  CMD.itens = cmdFiltra('');
  cmdPinta();

  const inp = el.querySelector('#cmd-q');
  inp.focus();
  inp.addEventListener('input', () => {
    CMD.sel = 0;
    CMD.itens = cmdFiltra(inp.value);
    cmdPinta();
  });
  el.addEventListener('mousedown', (e) => {
    if (e.target == el) fecharPaleta();
  });
  el.querySelector('#cmd-l').addEventListener('click', (e) => {
    const li = e.target.closest('li[data-k]');
    if (li) cmdAbre(+li.dataset.k);
  });
  el.querySelector('#cmd-l').addEventListener('mousemove', (e) => {
    const li = e.target.closest('li[data-k]');
    if (li && +li.dataset.k != CMD.sel) {
      CMD.sel = +li.dataset.k;
      el.querySelectorAll('li[data-k]').forEach((x) => {
        const on = +x.dataset.k == CMD.sel;
        x.classList.toggle('on', on);
        x.setAttribute('aria-selected', on);
      });
    }
  });
}

function fecharPaleta() {
  const el = document.getElementById('cmd');
  if (!el) return;
  el.remove();
  overlayClosed();
}

function cmdAbre(k) {
  const i = CMD.itens[k];
  if (!i) return;
  fecharPaleta();
  if (i.fn) setTimeout(i.fn, 0);
  else if (i.href) location.hash = i.href;
}

addEventListener(
  'keydown',
  (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() == 'k') {
      e.preventDefault();
      document.getElementById('cmd') ? fecharPaleta() : abrirPaleta();
      return;
    }
    if (!document.getElementById('cmd')) return;
    if (e.key == 'Escape') {
      e.stopImmediatePropagation();
      fecharPaleta();
    } else if (e.key == 'ArrowDown' || e.key == 'ArrowUp') {
      e.preventDefault();
      const n = CMD.itens.length;
      if (!n) return;
      CMD.sel = (CMD.sel + (e.key == 'ArrowDown' ? 1 : -1) + n) % n;
      cmdPinta();
    } else if (e.key == 'Enter') {
      e.preventDefault();
      cmdAbre(CMD.sel);
    }
  },
  true
);
