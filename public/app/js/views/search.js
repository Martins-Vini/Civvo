/* Tela: busca de ONGs e doadores. */

let BUSCA_TIPO = 'ONG';
const BUSCA_CACHE = {}; /* "DOADOR:consulta" -> resultados, para não repetir a mesma busca no back */

const ongCards = (v) => {
  if (!ONGS.length) {
    return emptyState('busca', 'Nenhuma ONG cadastrada ainda.');
  }

  const query = (v || '').toLowerCase();
  /* operadores da Civvo (admins) têm a própria aba: não aparecem entre as ONGs */
  const l = ONGS.filter((o) =>
    !ehAdminOng(o) && (o.name + o.cat + o.city).toLowerCase().includes(query)
  );

  if (!l.length) {
    return emptyState('busca', `Nenhuma ONG encontrada para “${esc(v)}”. Tente outro nome ou causa.`);
  }

  return l
    .map((o) => {
      const seg = `${o.followers} ${o.followers === 1 ? 'seguidor' : 'seguidores'}`;
      const sub = [o.cat, seg].filter(Boolean).join(' · ');
      return `
      <a href="#/ong/${o.id}" class="gi" style="color:inherit">
        ${av(o.name, o.h, 56, o.logo)}
        <b>${esc(o.name)}</b>
        ${o.ver ? VER : ''}
        <br>
        <small style="color:var(--mut)">${esc(sub)}</small>
      </a>
    `;
    })
    .join('');
};

/* operadores da Civvo (admins): perfis com o selo laranja */
const operadorCards = (v) => {
  const query = (v || '').toLowerCase().trim();
  const l = ONGS.filter((o) => ehAdminOng(o) && String(o.name || '').toLowerCase().includes(query));

  if (!l.length) {
    return emptyState('busca', query ? `Nenhum operador encontrado para “${esc(v)}”.` : 'Nenhum operador da Civvo por aqui ainda.');
  }

  return l
    .map((o) => `
      <a href="#/ong/${o.id}" class="gi" style="color:inherit">
        ${av(o.name, o.h, 56, o.logo)}
        <b>${esc(o.name)}</b>${VER_ADMIN}
        <br>
        <small style="color:var(--mut)">Operador da Civvo</small>
      </a>
    `)
    .join('');
};

/* um resultado de doador da busca unificada -> card.
   Os nomes de campo aceitam algumas variações porque não há confirmação de 100% do formato
   exato que o back devolve; se algo vier diferente do esperado, ajuste aqui (não quebra a tela). */
function doadorCardHtml(r) {
  const id = r.user_id ?? r.id;
  const nome = r.nome_completo || r.nome || [r.nome_proprio, r.sobrenome].filter(Boolean).join(' ').trim() || r.apelido_unico || 'Doador(a)';
  const foto = imgOk(r.avatar_url || r.foto || r.avatar);

  return `
    <a href="#/doador/${id}" class="gi" style="color:inherit">
      ${av(nome, (Number(id) * 70) % 360, 56, foto)}
      <b>${esc(nome)}</b>
      <br>
      <small style="color:var(--mut)">Doador(a)</small>
    </a>
  `;
}

async function buscarDoadores(v) {
  const q = (v || '').trim();
  const chave = 'DOADOR:' + q;
  if (BUSCA_CACHE[chave]) return BUSCA_CACHE[chave];
  if (DEMO) return [];

  try {
    const r = await API.buscarPerfis(q, 'DOADOR');
    const lista = Array.isArray(r) ? r : r.resultados || r.doadores || [];
    BUSCA_CACHE[chave] = lista;
    return lista;
  } catch {
    return [];
  }
}

async function renderizarDoadores(v) {
  const el = $('#rs');
  if (!el) return;
  el.innerHTML = '<p class="emp">Buscando…</p>';

  const lista = await buscarDoadores(v);
  if (!$('#rs')) return; /* a pessoa já saiu da tela de busca enquanto a resposta chegava */

  if (!lista.length) {
    el.innerHTML = v
      ? emptyState('busca', `Nenhum doador encontrado para “${esc(v)}”.`)
      : emptyState('busca', 'Digite um nome para buscar doadores.');
    return;
  }

  el.innerHTML = lista.map(doadorCardHtml).join('');
}

function setBuscaTipo(tipo) {
  if (BUSCA_TIPO == tipo) return;
  BUSCA_TIPO = tipo;
  go();
}

V.buscar = () => {
  const valorAtual = $('#bq')?.value || '';

  const abas = `
    <div class="seg" role="tablist" aria-label="Tipo de perfil" style="margin-bottom:14px">
      <button type="button" role="tab" aria-selected="${BUSCA_TIPO == 'ONG'}" class="${BUSCA_TIPO == 'ONG' ? 'on' : ''}" onclick="setBuscaTipo('ONG')">ONGs</button>
      <button type="button" role="tab" aria-selected="${BUSCA_TIPO == 'DOADOR'}" class="${BUSCA_TIPO == 'DOADOR' ? 'on' : ''}" onclick="setBuscaTipo('DOADOR')">Doadores</button>
      <button type="button" role="tab" aria-selected="${BUSCA_TIPO == 'OPERADOR'}" class="${BUSCA_TIPO == 'OPERADOR' ? 'on' : ''}" onclick="setBuscaTipo('OPERADOR')">Operadores</button>
    </div>`;

  const oninput = BUSCA_TIPO == 'ONG'
    ? `$('#rs').innerHTML=ongCards(this.value)`
    : BUSCA_TIPO == 'OPERADOR'
    ? `$('#rs').innerHTML=operadorCards(this.value)`
    : `renderizarDoadores(this.value)`;
  const placeholder = BUSCA_TIPO == 'ONG' ? 'Buscar por nome, causa ou cidade' : BUSCA_TIPO == 'OPERADOR' ? 'Buscar operador por nome' : 'Buscar doador por nome';
  const inicial = BUSCA_TIPO == 'ONG'
    ? ongCards(valorAtual)
    : BUSCA_TIPO == 'OPERADOR'
    ? operadorCards(valorAtual)
    : emptyState('busca', 'Digite um nome para buscar doadores.');

  const content = `
    <div class="top"><h1>Explorar</h1></div>
    ${abas}
    <input
      id="bq"
      class="in"
      aria-label="Buscar"
      placeholder="${placeholder}"
      value="${esc(valorAtual)}"
      oninput="${oninput}"
      style="margin-bottom:18px"
    >
    <div
      id="rs"
      class="grid3"
      style="grid-template-columns:repeat(auto-fill, minmax(200px, 1fr)); margin-top:0"
    >
      ${inicial}
    </div>
  `;

  return shell(content, 'buscar');
};