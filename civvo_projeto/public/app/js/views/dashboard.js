/* Painel de gestão da ONG: Demandas, Recursos e Finanças. */

let PAINEL_ABA = 'geral';

function setPainelAba(aba) {
  if (PAINEL_ABA == aba) return;
  if (PAINEL_ABA == 'financas' && typeof destruirGraficosFinancas == 'function') destruirGraficosFinancas();
  PAINEL_ABA = aba;
  go();
}

/* ============================================================
   DEMANDAS (Kanban)
   ============================================================ */

let DEMANDAS = null;
let DEMANDAS_PROMISE = null;
let DEMANDAS_ERRO = '';
let DRAG_DEMANDA_ID = null;

const COLUNAS_DEMANDA = [
  ['A FAZER', 'A Fazer'],
  ['EM ARRECADAÇÃO', 'Em Arrecadação'],
  ['CONCLUIDO', 'Concluído'],
];

const CORES_PRIORIDADE = { BAIXA: '#3b9c6d', MEDIA: '#d4a017', ALTA: '#d9534f' };
const LABELS_PRIORIDADE = { BAIXA: 'Baixa', MEDIA: 'Média', ALTA: 'Alta' };

function carregarDemandas() {
  if (DEMANDAS_PROMISE) return DEMANDAS_PROMISE;
  DEMANDAS_PROMISE = API.listarDemandas()
    .then((lista) => {
      DEMANDAS = lista;
      DEMANDAS_ERRO = '';
    })
    .catch((e) => {
      DEMANDAS_ERRO = (e.name == 'ApiError' && e.message) || 'Não foi possível carregar as demandas.';
    })
    .finally(() => {
      DEMANDAS_PROMISE = null;
      go();
    });
  return DEMANDAS_PROMISE;
}

function demandaCardHtml(d) {
  const vencendo = d.prazo && d.status != 'CONCLUIDO' && new Date(d.prazo) < new Date(Date.now() + 3 * 86400000);
  return `
    <div class="dcard" draggable="true" data-did="${d.id}"
         ondragstart="demandaDragStart(event, ${d.id})"
         onclick="abrirDemanda(${d.id})">
      <div class="dcard-top">
        <span class="tag" style="background:${CORES_PRIORIDADE[d.prioridade]}22;color:${CORES_PRIORIDADE[d.prioridade]}">${LABELS_PRIORIDADE[d.prioridade] || d.prioridade}</span>
        ${d.prazo ? `<small class="${vencendo ? 'dprazo-venc' : ''}">até ${dia(d.prazo)}</small>` : ''}
      </div>
      <b>${esc(d.titulo)}</b>
      ${d.descricao ? `<p class="dcard-desc">${esc(d.descricao.slice(0, 100))}${d.descricao.length > 100 ? '…' : ''}</p>` : ''}
      ${d.responsavel ? `<small class="dcard-resp">${esc(d.responsavel)}</small>` : ''}
    </div>
  `;
}

function colunaDemandaHtml([status, label]) {
  const itens = (DEMANDAS || []).filter((d) => d.status == status);
  return `
    <div class="dcol">
      <div class="dcol-head"><b>${label}</b><span class="dcol-count">${itens.length}</span></div>
      <div class="dcol-body" ondragover="event.preventDefault()" ondrop="demandaDrop(event, '${status}')">
        ${itens.map(demandaCardHtml).join('') || '<p class="emp" style="padding:16px 10px">Nenhuma demanda aqui.</p>'}
      </div>
    </div>
  `;
}

function demandaDragStart(ev, id) {
  DRAG_DEMANDA_ID = id;
  try {
    ev.dataTransfer.effectAllowed = 'move';
    ev.dataTransfer.setData('text/plain', String(id));
  } catch {
    /* alguns navegadores exigem setData; se falhar, DRAG_DEMANDA_ID ainda cobre o caso comum */
  }
}

async function demandaDrop(ev, novoStatus) {
  ev.preventDefault();
  const id = DRAG_DEMANDA_ID;
  DRAG_DEMANDA_ID = null;
  if (id == null || !DEMANDAS) return;

  const d = DEMANDAS.find((x) => x.id == id);
  if (!d) return;

  /* posição de destino: compara a posição do mouse com os cards já visíveis naquela coluna */
  const cards = [...ev.currentTarget.querySelectorAll('[data-did]')].filter((c) => c.dataset.did != id);
  let novaOrdem = cards.length;
  for (let i = 0; i < cards.length; i++) {
    const r = cards[i].getBoundingClientRect();
    if (ev.clientY < r.top + r.height / 2) {
      novaOrdem = i;
      break;
    }
  }

  const statusAntigo = d.status;
  d.status = novoStatus; // atualização otimista: já mostra na coluna nova enquanto espera o back
  go();

  try {
    await API.moverDemanda(id, novoStatus, novaOrdem);
    DEMANDAS = null; // recarrega do zero: o back recalculou a ordem de todos os vizinhos também
    carregarDemandas();
  } catch (e) {
    d.status = statusAntigo;
    toast((e.name == 'ApiError' && e.message) || 'Não foi possível mover a demanda.');
    go();
  }
}

function abrirDemanda(did) {
  const d = did ? DEMANDAS.find((x) => x.id == did) : null;

  openModal(
    `<h3>${d ? 'Editar demanda' : 'Nova demanda'}</h3>
     <label for="dTit" style="margin-top:0">Título</label>
     <input id="dTit" class="in" maxlength="255" value="${esc(d?.titulo || '')}">
     <label for="dDesc">Descrição</label>
     <textarea id="dDesc" class="in" rows="3">${esc(d?.descricao || '')}</textarea>
     <div class="row2">
       <div>
         <label for="dPrio">Prioridade</label>
         <select id="dPrio" class="in">
           ${['BAIXA', 'MEDIA', 'ALTA'].map((p) => `<option value="${p}" ${d?.prioridade == p ? 'selected' : ''}>${LABELS_PRIORIDADE[p]}</option>`).join('')}
         </select>
       </div>
       <div>
         <label for="dPrazo">Prazo</label>
         <input id="dPrazo" class="in" type="date" value="${d?.prazo ? String(d.prazo).slice(0, 10) : ''}">
       </div>
     </div>
     <label for="dResp">Responsável</label>
     <input id="dResp" class="in" placeholder="Nome de quem vai cuidar disso" value="${esc(d?.responsavel || '')}">
     <p class="dn-err" id="dErr" role="alert"></p>
     <button class="btn full" onclick="salvarDemanda(${d ? d.id : 'null'}, this)">Salvar</button>
     ${d ? `<button class="btn ghost full" style="margin-top:8px;color:var(--bad);border-color:var(--bad)" onclick="confirmarExcluirDemanda(${d.id})">Excluir demanda</button>` : ''}`,
    d ? 'Editar demanda' : 'Nova demanda'
  );
}

async function salvarDemanda(did, btn) {
  const titulo = $('#dTit').value.trim();
  const e = $('#dErr');
  if (!titulo) {
    e.textContent = 'Informe um título.';
    return;
  }

  const payload = {
    titulo,
    descricao: $('#dDesc').value.trim(),
    prioridade: $('#dPrio').value,
    prazo: $('#dPrazo').value || null,
    responsavel: $('#dResp').value.trim(),
  };

  const ok = await comEspera(btn, 'Salvando…', async () => {
    if (did) {
      const atualizado = await API.atualizarDemanda(did, payload);
      Object.assign(DEMANDAS.find((x) => x.id == did), atualizado);
    } else {
      DEMANDAS.push(await API.criarDemanda(payload));
    }
  });

  if (!ok) return;
  closeModal();
  toast(did ? 'Demanda atualizada.' : 'Demanda criada.');
  go();
}

function confirmarExcluirDemanda(did) {
  openModal(
    `<h3>Excluir demanda?</h3>
     <p style="margin:8px 0 16px">Esta ação não pode ser desfeita.</p>
     <button class="btn full" style="background:var(--bad)" onclick="excluirDemandaConfirmado(${did}, this)">Excluir definitivamente</button>`,
    'Excluir demanda'
  );
}

async function excluirDemandaConfirmado(did, btn) {
  const ok = await comEspera(btn, 'Excluindo…', async () => {
    await API.excluirDemanda(did);
    DEMANDAS = DEMANDAS.filter((x) => x.id != did);
  });
  if (!ok) return;
  closeModal();
  toast('Demanda excluída.');
  go();
}

function painelDemandasHtml() {
  if (DEMANDAS === null) {
    if (!DEMANDAS_PROMISE) carregarDemandas();
    return '<p class="emp">Carregando demandas…</p>';
  }
  if (DEMANDAS_ERRO) {
    return `<div class="card emp">${esc(DEMANDAS_ERRO)}
      <button class="btn sm light" style="margin-left:8px" onclick="DEMANDAS_ERRO='';carregarDemandas();go()">Tentar de novo</button>
    </div>`;
  }

  return `
    <div class="dtop">
      <button class="btn sm" onclick="abrirDemanda()">+ Nova demanda</button>
    </div>
    <div class="dboard">${COLUNAS_DEMANDA.map(colunaDemandaHtml).join('')}</div>
  `;
}

/* ============================================================
   RECURSOS (estoque)
   ============================================================ */

let RECURSOS = null;
let RECURSOS_PROMISE = null;
let RECURSOS_ERRO = '';
let RECURSO_FILTRO = '';

const STATUS_RECURSO_LABEL = { 'DISPONÍVEL': 'Disponível', EM_USO: 'Em uso', ESGOTADO: 'Esgotado' };
const STATUS_RECURSO_COR = { 'DISPONÍVEL': '#3b9c6d', EM_USO: '#3b82c4', ESGOTADO: '#d9534f' };

function carregarRecursos() {
  if (RECURSOS_PROMISE) return RECURSOS_PROMISE;
  RECURSOS_PROMISE = API.listarRecursos()
    .then((lista) => {
      RECURSOS = lista;
      RECURSOS_ERRO = '';
    })
    .catch((e) => {
      RECURSOS_ERRO = (e.name == 'ApiError' && e.message) || 'Não foi possível carregar o estoque.';
    })
    .finally(() => {
      RECURSOS_PROMISE = null;
      go();
    });
  return RECURSOS_PROMISE;
}

function filtrarRecursos(v) {
  RECURSO_FILTRO = v;
  go();
}

function recursoRowHtml(r) {
  const baixo = r.status != 'ESGOTADO' && Number(r.quantidade) <= Number(r.quantidade_minima);
  return `
    <div class="rrow">
      <div class="rinfo">
        <b>${esc(r.nome_item)}</b>
        <small>${esc(r.categoria)}${r.local_armazenamento ? ' · ' + esc(r.local_armazenamento) : ''}</small>
      </div>
      <div class="rqtd">
        <button class="btn light sm" aria-label="Registrar saída" onclick="abrirMovimento(${r.id}, 'SAIDA')" ${r.quantidade <= 0 ? 'disabled' : ''}>−</button>
        <b>${r.quantidade} <small>${esc(r.unidade_medida)}</small></b>
        <button class="btn light sm" aria-label="Registrar entrada" onclick="abrirMovimento(${r.id}, 'ENTRADA')">+</button>
      </div>
      <div class="rtags">
        <span class="tag" style="background:${STATUS_RECURSO_COR[r.status]}22;color:${STATUS_RECURSO_COR[r.status]}">${STATUS_RECURSO_LABEL[r.status] || r.status}</span>
        ${baixo ? '<span class="tag" style="background:#d4a01722;color:#d4a017">Estoque baixo</span>' : ''}
      </div>
      <div class="racts">
        <button class="lk" onclick="abrirHistoricoRecurso(${r.id})">Histórico</button>
        <button class="lk" onclick="abrirEditarRecurso(${r.id})">Editar</button>
      </div>
    </div>
  `;
}

function abrirNovoRecurso() {
  openModal(
    `<h3>Novo item</h3>
     <label for="rNome" style="margin-top:0">Nome do item</label>
     <input id="rNome" class="in" maxlength="255" placeholder="Ex: Cesta básica">
     <label for="rCat">Categoria</label>
     <input id="rCat" class="in" maxlength="100" placeholder="Ex: Alimentos">
     <div class="row2">
       <div>
         <label for="rQtd">Quantidade inicial</label>
         <input id="rQtd" class="in" type="number" min="0" value="0">
       </div>
       <div>
         <label for="rUn">Unidade</label>
         <input id="rUn" class="in" placeholder="unidades, kg, L…" value="unidades">
       </div>
     </div>
     <div class="row2">
       <div>
         <label for="rMin">Estoque mínimo</label>
         <input id="rMin" class="in" type="number" min="0" value="0">
       </div>
       <div>
         <label for="rLocal">Local (opcional)</label>
         <input id="rLocal" class="in" placeholder="Ex: Depósito 1">
       </div>
     </div>
     <p class="dn-err" id="rErr" role="alert"></p>
     <button class="btn full" onclick="salvarNovoRecurso(this)">Criar item</button>`,
    'Novo item'
  );
}

async function salvarNovoRecurso(btn) {
  const nome_item = $('#rNome').value.trim();
  const categoria = $('#rCat').value.trim();
  const e = $('#rErr');
  if (!nome_item || !categoria) {
    e.textContent = 'Preencha nome e categoria.';
    return;
  }

  const payload = {
    nome_item,
    categoria,
    quantidade: +$('#rQtd').value || 0,
    unidade_medida: $('#rUn').value.trim() || 'unidades',
    quantidade_minima: +$('#rMin').value || 0,
    local_armazenamento: $('#rLocal').value.trim(),
  };

  const ok = await comEspera(btn, 'Criando…', async () => {
    RECURSOS.push(await API.criarRecurso(payload));
  });
  if (!ok) return;
  closeModal();
  toast('Item criado.');
  go();
}

function abrirEditarRecurso(rid) {
  const r = RECURSOS.find((x) => x.id == rid);
  if (!r) return;

  openModal(
    `<h3>Editar item</h3>
     <label for="rNome" style="margin-top:0">Nome do item</label>
     <input id="rNome" class="in" maxlength="255" value="${esc(r.nome_item)}">
     <label for="rCat">Categoria</label>
     <input id="rCat" class="in" maxlength="100" value="${esc(r.categoria)}">
     <div class="row2">
       <div>
         <label for="rUn">Unidade</label>
         <input id="rUn" class="in" value="${esc(r.unidade_medida)}">
       </div>
       <div>
         <label for="rMin">Estoque mínimo</label>
         <input id="rMin" class="in" type="number" min="0" value="${r.quantidade_minima}">
       </div>
     </div>
     <label for="rLocal">Local (opcional)</label>
     <input id="rLocal" class="in" value="${esc(r.local_armazenamento || '')}">
     <label style="display:flex;align-items:center;gap:8px;margin-top:14px;cursor:pointer">
       <input id="rStatusManual" type="checkbox" ${r.status == 'EM_USO' ? 'checked' : ''}> Marcar como "em uso" (reservado para uma campanha)
     </label>
     <p class="dn-err" id="rErr" role="alert"></p>
     <button class="btn full" onclick="salvarEdicaoRecurso(${rid}, this)">Salvar</button>
     <button class="btn ghost full" style="margin-top:8px;color:var(--bad);border-color:var(--bad)" onclick="confirmarExcluirRecurso(${rid})">Excluir item</button>`,
    'Editar item'
  );
}

async function salvarEdicaoRecurso(rid, btn) {
  const nome_item = $('#rNome').value.trim();
  const categoria = $('#rCat').value.trim();
  const e = $('#rErr');
  if (!nome_item || !categoria) {
    e.textContent = 'Preencha nome e categoria.';
    return;
  }

  const payload = {
    nome_item,
    categoria,
    unidade_medida: $('#rUn').value.trim() || 'unidades',
    quantidade_minima: +$('#rMin').value || 0,
    local_armazenamento: $('#rLocal').value.trim(),
    status: $('#rStatusManual').checked ? 'EM_USO' : 'DISPONÍVEL',
  };

  const ok = await comEspera(btn, 'Salvando…', async () => {
    const atualizado = await API.atualizarRecurso(rid, payload);
    Object.assign(RECURSOS.find((x) => x.id == rid), atualizado);
  });
  if (!ok) return;
  closeModal();
  toast('Item atualizado.');
  go();
}

function confirmarExcluirRecurso(rid) {
  openModal(
    `<h3>Excluir item?</h3>
     <p style="margin:8px 0 16px">O histórico de movimentações dele também será apagado. Esta ação não pode ser desfeita.</p>
     <button class="btn full" style="background:var(--bad)" onclick="excluirRecursoConfirmado(${rid}, this)">Excluir definitivamente</button>`,
    'Excluir item'
  );
}

async function excluirRecursoConfirmado(rid, btn) {
  const ok = await comEspera(btn, 'Excluindo…', async () => {
    await API.excluirRecurso(rid);
    RECURSOS = RECURSOS.filter((x) => x.id != rid);
  });
  if (!ok) return;
  closeModal();
  toast('Item excluído.');
  go();
}

function abrirMovimento(rid, tipoSugerido) {
  const r = RECURSOS.find((x) => x.id == rid);
  if (!r) return;

  const tipos = [
    ['ENTRADA', 'Entrada'],
    ['SAIDA', 'Saída'],
    ['AJUSTE', 'Ajustar saldo'],
  ];

  openModal(
    `<h3>Movimentar estoque</h3>
     <p style="margin:0 0 10px;color:var(--mut)">${esc(r.nome_item)} · saldo atual: <b>${r.quantidade} ${esc(r.unidade_medida)}</b></p>
     <div class="seg">
       ${tipos.map(([t, label]) => `<button type="button" class="${tipoSugerido == t ? 'on' : ''}" onclick="setTipoMov('${t}', this)">${label}</button>`).join('')}
     </div>
     <input type="hidden" id="movTipo" value="${tipoSugerido}">
     <label for="movQtd" style="margin-top:14px" id="movQtdLabel">${tipoSugerido == 'AJUSTE' ? 'Novo saldo' : 'Quantidade'}</label>
     <input id="movQtd" class="in" type="number" min="0" placeholder="0">
     <label for="movMotivo">Motivo (opcional)</label>
     <input id="movMotivo" class="in" placeholder="Ex: doação recebida, usado na campanha X">
     <p class="dn-err" id="movErr" role="alert"></p>
     <button class="btn full" onclick="confirmarMovimento(${rid}, this)">Confirmar</button>`,
    'Movimentar estoque'
  );
}

function setTipoMov(tipo, btn) {
  $('#movTipo').value = tipo;
  btn.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b == btn));
  $('#movQtdLabel').textContent = tipo == 'AJUSTE' ? 'Novo saldo' : 'Quantidade';
}

async function confirmarMovimento(rid, btn) {
  const tipo = $('#movTipo').value;
  const quantidade = +$('#movQtd').value;
  const e = $('#movErr');

  if (tipo == 'AJUSTE' ? !(quantidade >= 0) : !(quantidade > 0)) {
    e.textContent = 'Informe uma quantidade válida.';
    return;
  }

  const ok = await comEspera(btn, 'Registrando…', async () => {
    const atualizado = await API.movimentarRecurso(rid, { tipo, quantidade, motivo: $('#movMotivo').value.trim() });
    Object.assign(RECURSOS.find((x) => x.id == rid), atualizado);
  });
  if (!ok) return;
  closeModal();
  toast('Estoque atualizado.');
  go();
}

async function abrirHistoricoRecurso(rid) {
  const r = RECURSOS.find((x) => x.id == rid);
  const titulo = `Histórico · ${esc(r?.nome_item || '')}`;
  openModal(`<h3>${titulo}</h3><p class="emp">Carregando…</p>`, 'Histórico');

  try {
    const movimentos = await API.historicoRecurso(rid);
    const linhas =
      movimentos
        .map(
          (m) => `
        <div class="mhist-row">
          <span class="tag ${m.tipo == 'ENTRADA' ? '' : m.tipo == 'SAIDA' ? 'bad' : 'warn'}">${m.tipo}</span>
          <b>${m.quantidade}</b>
          <small style="color:var(--mut);flex:1">${esc(m.motivo || '')}</small>
          <small style="color:var(--mut)">${new Date(m.created_at).toLocaleDateString('pt-BR')}</small>
        </div>`
        )
        .join('') || '<p class="emp">Nenhuma movimentação ainda.</p>';
    openModal(`<h3>${titulo}</h3>${linhas}`, 'Histórico');
  } catch {
    openModal(`<h3>${titulo}</h3><p class="emp">Não foi possível carregar o histórico.</p>`, 'Histórico');
  }
}

function painelRecursosHtml() {
  if (RECURSOS === null) {
    if (!RECURSOS_PROMISE) carregarRecursos();
    return '<p class="emp">Carregando estoque…</p>';
  }
  if (RECURSOS_ERRO) {
    return `<div class="card emp">${esc(RECURSOS_ERRO)}
      <button class="btn sm light" style="margin-left:8px" onclick="RECURSOS_ERRO='';carregarRecursos();go()">Tentar de novo</button>
    </div>`;
  }

  const q = RECURSO_FILTRO.toLowerCase();
  const lista = RECURSOS.filter((r) => (r.nome_item + r.categoria).toLowerCase().includes(q));
  const baixos = RECURSOS.filter((r) => r.status != 'ESGOTADO' && Number(r.quantidade) <= Number(r.quantidade_minima)).length;
  const esgotados = RECURSOS.filter((r) => r.status == 'ESGOTADO').length;

  return `
    <div class="dtop">
      <input class="in" placeholder="Buscar item ou categoria" value="${esc(RECURSO_FILTRO)}" oninput="filtrarRecursos(this.value)" style="max-width:280px">
      <button class="btn sm" onclick="abrirNovoRecurso()">+ Novo item</button>
    </div>
    ${
      baixos || esgotados
        ? `<p class="emp" style="color:#d4a017;background:#d4a01715;border-radius:10px;padding:10px 14px;margin:0 0 14px">
             ${[baixos ? `${baixos} ${baixos > 1 ? 'itens com' : 'item com'} estoque baixo` : '', esgotados ? `${esgotados} ${esgotados > 1 ? 'esgotados' : 'esgotado'}` : ''].filter(Boolean).join(' · ')}
           </p>`
        : ''
    }
    <div class="rlist">${lista.map(recursoRowHtml).join('') || '<p class="emp">Nenhum item encontrado.</p>'}</div>
  `;
}

/* ============================================================
   FINANÇAS
   ============================================================ */

let FIN_PERIODO = periodoDoMes();
let FIN_RESUMO = null;
let FIN_SERIE = null;
let FIN_CATEGORIAS = null;
let FIN_ORIGENS = null;
let FIN_LANCAMENTOS = null;
let FIN_PROMISE = null;
let FIN_ERRO = '';
let FIN_CHARTS = {}; // guarda as instâncias do Chart.js, para destruir antes de redesenhar

function periodoDoMes(offsetMeses = 0) {
  const hoje = new Date();
  const base = new Date(hoje.getFullYear(), hoje.getMonth() + offsetMeses, 1);
  return {
    inicio: new Date(base.getFullYear(), base.getMonth(), 1).toISOString().slice(0, 10),
    fim: new Date(base.getFullYear(), base.getMonth() + 1, 0).toISOString().slice(0, 10),
  };
}

function carregarFinancas() {
  if (FIN_PROMISE) return FIN_PROMISE;
  const { inicio, fim } = FIN_PERIODO;

  FIN_PROMISE = Promise.all([
    API.financasResumo(inicio, fim),
    API.financasSerie(inicio, fim),
    API.financasSaidasPorCategoria(inicio, fim),
    API.financasEntradasPorOrigem(inicio, fim),
    API.financasLancamentos(inicio, fim),
  ])
    .then(([resumo, serie, categorias, origens, lancamentos]) => {
      FIN_RESUMO = resumo;
      FIN_SERIE = serie;
      FIN_CATEGORIAS = categorias;
      FIN_ORIGENS = origens;
      FIN_LANCAMENTOS = lancamentos;
      FIN_ERRO = '';
    })
    .catch((e) => {
      FIN_ERRO = (e.name == 'ApiError' && e.message) || 'Não foi possível carregar os dados financeiros.';
    })
    .finally(() => {
      FIN_PROMISE = null;
      go();
    });

  return FIN_PROMISE;
}

function recarregarFinancas() {
  FIN_RESUMO = FIN_SERIE = FIN_CATEGORIAS = FIN_ORIGENS = FIN_LANCAMENTOS = null;
  carregarFinancas();
}

function setPeriodoFinancas(tipo) {
  if (tipo == 'mes') FIN_PERIODO = periodoDoMes(0);
  else if (tipo == 'trimestre') FIN_PERIODO = { inicio: periodoDoMes(-2).inicio, fim: periodoDoMes(0).fim };
  else FIN_PERIODO = { inicio: `${new Date().getFullYear()}-01-01`, fim: `${new Date().getFullYear()}-12-31` };
  recarregarFinancas();
}

function abrirNovoLancamento(tipoSugerido) {
  openModal(
    `<h3>Novo lançamento</h3>
     <div class="seg">
       <button type="button" class="${tipoSugerido == 'RECEITA' ? 'on' : ''}" onclick="setTipoLanc('RECEITA', this)">Receita</button>
       <button type="button" class="${tipoSugerido == 'DESPESA' ? 'on' : ''}" onclick="setTipoLanc('DESPESA', this)">Despesa</button>
     </div>
     <input type="hidden" id="lTipo" value="${tipoSugerido}">
     <label for="lCat" style="margin-top:14px">Categoria</label>
     <input id="lCat" class="in" maxlength="100" placeholder="Ex: Aluguel, Doação em espécie, Transporte…">
     <label for="lValor">Valor (R$)</label>
     <input id="lValor" class="in" type="number" min="0.01" step="0.01" placeholder="0,00">
     <label for="lData">Data</label>
     <input id="lData" class="in" type="date" value="${new Date().toISOString().slice(0, 10)}">
     <label for="lDesc">Descrição (opcional)</label>
     <textarea id="lDesc" class="in" rows="2"></textarea>
     <p class="dn-err" id="lErr" role="alert"></p>
     <button class="btn full" onclick="salvarLancamento(this)">Salvar</button>`,
    'Novo lançamento'
  );
}

function setTipoLanc(tipo, btn) {
  $('#lTipo').value = tipo;
  btn.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b == btn));
}

async function salvarLancamento(btn) {
  const categoria = $('#lCat').value.trim();
  const valor = +$('#lValor').value;
  const e = $('#lErr');
  if (!categoria) {
    e.textContent = 'Informe a categoria.';
    return;
  }
  if (!(valor > 0)) {
    e.textContent = 'Informe um valor maior que zero.';
    return;
  }

  const payload = {
    tipo: $('#lTipo').value,
    categoria,
    valor,
    data_transacao: $('#lData').value,
    descricao: $('#lDesc').value.trim(),
  };

  const ok = await comEspera(btn, 'Salvando…', () => API.criarLancamentoFinanceiro(payload));
  if (!ok) return;
  closeModal();
  toast('Lançamento registrado.');
  recarregarFinancas();
}

function confirmarExcluirLancamento(lid) {
  openModal(
    `<h3>Excluir lançamento?</h3>
     <p style="margin:8px 0 16px">Esta ação não pode ser desfeita.</p>
     <button class="btn full" style="background:var(--bad)" onclick="excluirLancamentoConfirmado(${lid}, this)">Excluir definitivamente</button>`,
    'Excluir lançamento'
  );
}

async function excluirLancamentoConfirmado(lid, btn) {
  const ok = await comEspera(btn, 'Excluindo…', () => API.excluirLancamentoFinanceiro(lid));
  if (!ok) return;
  closeModal();
  toast('Lançamento excluído.');
  recarregarFinancas();
}

function lancamentoRowHtml(l) {
  const despesa = l.tipo == 'DESPESA';
  return `
    <div class="frow">
      <span class="tag ${despesa ? 'bad' : ''}">${despesa ? 'Despesa' : 'Receita'}</span>
      <div class="finfo">
        <b>${esc(l.categoria)}</b>
        ${l.descricao ? `<small>${esc(l.descricao)}</small>` : ''}
      </div>
      <b style="color:${despesa ? '#d9534f' : '#3b9c6d'}">${despesa ? '−' : '+'} ${money(l.valor)}</b>
      <small style="color:var(--mut)">${dia(l.data_transacao)}</small>
      <button class="lk" style="color:var(--bad)" onclick="confirmarExcluirLancamento(${l.id})">Excluir</button>
    </div>
  `;
}

function destruirGraficosFinancas() {
  Object.values(FIN_CHARTS).forEach((c) => c && c.destroy());
  FIN_CHARTS = {};
}

/* roda depois que o HTML já está no DOM (setTimeout dentro de painelFinancasHtml garante isso) */
function desenharGraficosFinancas() {
  if (typeof Chart === 'undefined') return; // Chart.js ainda carregando (script "defer"): tenta de novo no próximo render
  destruirGraficosFinancas();

  const serieEl = $('#graf-serie');
  if (serieEl && FIN_SERIE) {
    FIN_CHARTS.serie = new Chart(serieEl, {
      type: 'line',
      data: {
        labels: FIN_SERIE.map((d) => dia(d.dia)),
        datasets: [
          { label: 'Entradas', data: FIN_SERIE.map((d) => d.entradas), borderColor: '#3b9c6d', backgroundColor: '#3b9c6d33', tension: 0.3 },
          { label: 'Saídas', data: FIN_SERIE.map((d) => d.saidas), borderColor: '#d9534f', backgroundColor: '#d9534f33', tension: 0.3 },
        ],
      },
      options: { responsive: true, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } },
    });
  }

  const catEl = $('#graf-categorias');
  if (catEl && FIN_CATEGORIAS) {
    FIN_CHARTS.categorias = FIN_CATEGORIAS.length
      ? new Chart(catEl, {
          type: 'doughnut',
          data: {
            labels: FIN_CATEGORIAS.map((c) => c.categoria),
            datasets: [{ data: FIN_CATEGORIAS.map((c) => c.total), backgroundColor: ['#39677e', '#6fc3e8', '#d4a017', '#d9534f', '#3b9c6d', '#8a63d2', '#e07a5f'] }],
          },
          options: { responsive: true, plugins: { legend: { position: 'bottom' } } },
        })
      : null;
  }

  const origEl = $('#graf-origens');
  if (origEl && FIN_ORIGENS) {
    FIN_CHARTS.origens = new Chart(origEl, {
      type: 'bar',
      data: {
        labels: FIN_ORIGENS.map((o) => o.origem),
        datasets: [{ label: 'Total', data: FIN_ORIGENS.map((o) => o.total), backgroundColor: '#39677e' }],
      },
      options: { responsive: true, plugins: { legend: { display: false } }, scales: { y: { beginAtZero: true } } },
    });
  }
}

function painelFinancasHtml() {
  if (FIN_RESUMO === null) {
    if (!FIN_PROMISE) carregarFinancas();
    return '<p class="emp">Carregando dados financeiros…</p>';
  }
  if (FIN_ERRO) {
    return `<div class="card emp">${esc(FIN_ERRO)}
      <button class="btn sm light" style="margin-left:8px" onclick="FIN_ERRO='';carregarFinancas();go()">Tentar de novo</button>
    </div>`;
  }

  const r = FIN_RESUMO;
  const variacaoHtml =
    r.variacao_percentual == null
      ? ''
      : `<small style="color:${r.variacao_percentual >= 0 ? '#3b9c6d' : '#d9534f'}">${r.variacao_percentual >= 0 ? '▲' : '▼'} ${Math.abs(r.variacao_percentual).toFixed(1)}% vs período anterior</small>`;

  /* o <canvas> só existe no DOM depois que esta string virar innerHTML; setTimeout(.., 0) adia
     a criação dos gráficos para o próximo tick, quando o navegador já aplicou o HTML */
  setTimeout(desenharGraficosFinancas, 0);

  return `
    <div class="dtop">
      <div class="seg">
        <button type="button" onclick="setPeriodoFinancas('mes')">Este mês</button>
        <button type="button" onclick="setPeriodoFinancas('trimestre')">Últimos 3 meses</button>
        <button type="button" onclick="setPeriodoFinancas('ano')">Este ano</button>
      </div>
      <div>
        <button class="btn light sm" onclick="abrirNovoLancamento('RECEITA')">+ Receita</button>
        <button class="btn light sm" onclick="abrirNovoLancamento('DESPESA')">+ Despesa</button>
      </div>
    </div>

    <div class="fcards">
      <div class="fcard"><small>Saldo total</small><b>${money(r.saldo_geral)}</b></div>
      <div class="fcard"><small>Entradas no período</small><b style="color:#3b9c6d">${money(r.entradas)}</b>${variacaoHtml}</div>
      <div class="fcard"><small>Saídas no período</small><b style="color:#d9534f">${money(r.saidas)}</b></div>
      <div class="fcard"><small>Doações aprovadas</small><b>${money(r.doacoes)}</b></div>
    </div>

    <div class="fgrid">
      <div class="card" style="padding:16px"><h4>Entradas × Saídas</h4><canvas id="graf-serie" height="220"></canvas></div>
      <div class="card" style="padding:16px"><h4>Saídas por categoria</h4><canvas id="graf-categorias" height="220"></canvas></div>
      <div class="card" style="padding:16px"><h4>Entradas por origem</h4><canvas id="graf-origens" height="220"></canvas></div>
    </div>

    <div class="card" style="padding:16px;margin-top:16px">
      <h4>Lançamentos do período</h4>
      <div class="flist">${FIN_LANCAMENTOS.map(lancamentoRowHtml).join('') || '<p class="emp">Nenhum lançamento manual neste período.</p>'}</div>
    </div>
  `;
}

/* ============================================================
   TELA PRINCIPAL
   ============================================================ */

/* ============================================================
   VISÃO GERAL (indicadores e gráficos calculados com as publicações da própria ONG que já estão no feed:
   curtidas, comentários e metas das campanhas). Ainda não há rota no back com série histórica de doações.
   ============================================================ */

const curto = (t, n = 38) => (String(t || '').length > n ? String(t).slice(0, n - 1) + '…' : String(t || ''));

function painelGeralHtml() {
  if (!ME_ONG) return emptyState('generico', 'Não encontramos a sua ONG. Entre de novo para ver o resumo.', 'Sem dados');

  const o = ong(ME_ONG);
  /* do mais antigo para o mais novo (o feed vem do mais novo para o mais antigo) */
  const meus = POSTS.filter((p) => p.ong == ME_ONG).slice().reverse();
  const camps = meus.filter((p) => p.camp);
  const ativas = camps.filter((p) => p.camp.status != 'ENCERRADA' && p.camp.status != 'ALCANÇADA');

  const arrecadado = camps.reduce((t, p) => t + (+p.camp.atual || 0), 0);
  const metaTotal = camps.reduce((t, p) => t + (+p.camp.meta || 0), 0);
  const curtidas = meus.reduce((t, p) => t + (+p.likes || 0), 0);
  const comentarios = meus.reduce((t, p) => t + (+p.comments || 0), 0);
  const seguidores = (ONG_CONT[ME_ONG] && ONG_CONT[ME_ONG].seguidores) ?? (o && o.followers) ?? 0;

  const ultimas = meus.slice(-10);
  const kpi = (rotulo, valor, serie, extra = '') =>
    `<div class="card kpi"><small>${rotulo}</small><b>${valor}</b>${extra}${serie.length > 1 ? sparkline(serie, { w: 160, h: 36 }) : ''}</div>`;

  const kpis = `<div class="kpis">
    ${kpi('Arrecadado nas campanhas', money(arrecadado), camps.map((p) => p.camp.atual), metaTotal ? `<small>${Math.round((arrecadado / metaTotal) * 100)}% da meta somada</small>` : '')}
    ${kpi('Campanhas ativas', ativas.length, camps.map((p) => pctOf(p.camp)), `<small>${camps.length} no total</small>`)}
    ${kpi('Curtidas', curtidas.toLocaleString('pt-BR'), ultimas.map((p) => p.likes), `<small>nas últimas ${ultimas.length} publicações</small>`)}
    ${kpi('Comentários', comentarios.toLocaleString('pt-BR'), ultimas.map((p) => p.comments))}
    <div class="card kpi"><small>Seguidores</small><b>${(+seguidores || 0).toLocaleString('pt-BR')}</b></div>
  </div>`;

  const barras = camps.length
    ? camps
        .slice(-6)
        .reverse()
        .map((p) => {
          const pc = Math.round(pctOf(p.camp));
          return `<div class="pcamp"><div class="pcamp-t"><span>${esc(curto(p.text, 46))}</span><span>${money(p.camp.atual)} · ${pc}%</span></div>
            <div class="bar anim" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pc}"><b style="--w:${pc}%"></b></div></div>`;
        })
        .join('')
    : emptyState('generico', 'Quando você publicar uma campanha, o progresso dela aparece aqui.', 'Nenhuma campanha ainda');

  const maxEng = Math.max(1, ...ultimas.map((p) => (+p.likes || 0) + (+p.comments || 0)));
  const colunas = ultimas.length
    ? `<div class="cols" role="img" aria-label="Curtidas mais comentários das últimas ${ultimas.length} publicações">${ultimas
        .map((p, i) => {
          const eng = (+p.likes || 0) + (+p.comments || 0);
          return `<div class="col" title="${esc(curto(p.text, 60))}: ${eng} interações"><div class="cb2" style="--h:${Math.max(4, Math.round((eng / maxEng) * 100))}%;--i:${i}"></div><small>${eng}</small></div>`;
        })
        .join('')}</div><p class="nota">Interações (curtidas + comentários) por publicação, da mais antiga para a mais recente.</p>`
    : emptyState('generico', 'Publique algo para acompanhar o engajamento.', 'Sem publicações');

  const top = meus
    .slice()
    .sort((a, b) => (+b.likes || 0) + (+b.comments || 0) - ((+a.likes || 0) + (+a.comments || 0)))
    .slice(0, 3)
    .filter((p) => (+p.likes || 0) + (+p.comments || 0) > 0);
  const topHtml = top.length
    ? `<ol class="top3">${top.map((p, i) => `<li><span class="rk">${i + 1}</span><a href="#/post/${p.id}">${esc(curto(p.text, 54))}</a><span class="n">${p.likes} ♥ · ${p.comments} 💬</span></li>`).join('')}</ol>`
    : '<p class="nota" style="margin:0">Ainda sem interações para ranquear.</p>';

  return `${kpis}
    <div class="painel-g">
      <div class="card"><h4>Progresso das campanhas</h4>${barras}</div>
      <div class="card"><h4>Engajamento por publicação</h4>${colunas}</div>
      <div class="card" style="grid-column:1/-1"><h4>Publicações que mais engajaram</h4>${topHtml}</div>
    </div>`;
}

V.painel = () => {
  if (DEMO) return emDev('Painel de gestão', 'painel');
  if (ROLE != 'ong') return shell('<div class="card emp">Esta área é exclusiva de ONGs.</div>', 'feed', { rightCol: 0 });

  const abas = [
    ['geral', 'Visão geral'],
    ['demandas', 'Demandas'],
    ['recursos', 'Recursos'],
    ['financas', 'Finanças'],
  ];

  const tabsHtml = abas
    .map(([k, label]) => `<button type="button" role="tab" aria-selected="${PAINEL_ABA == k}" class="${PAINEL_ABA == k ? 'on' : ''}" onclick="setPainelAba('${k}')">${label}</button>`)
    .join('');

  let corpo;
  if (PAINEL_ABA == 'geral') corpo = painelGeralHtml();
  else if (PAINEL_ABA == 'demandas') corpo = painelDemandasHtml();
  else if (PAINEL_ABA == 'recursos') corpo = painelRecursosHtml();
  else corpo = painelFinancasHtml();

  const content = `
    <div class="top"><h1>Painel de gestão</h1></div>
    <div class="seg" role="tablist" aria-label="Seção do painel" style="margin-bottom:16px">${tabsHtml}</div>
    ${corpo}
  `;

  return shell(content, 'painel', { rightCol: 0, wide: 1 });
};

/* ---- estilo do painel (funciona nos temas claro e escuro) ---- */
(() => {
  if (document.getElementById('civvo-painel-css')) return;
  const st = document.createElement('style');
  st.id = 'civvo-painel-css';
  st.textContent = `
    .dtop{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px;flex-wrap:wrap}

    .dboard{display:grid;grid-template-columns:repeat(3, minmax(260px, 1fr));gap:16px;overflow-x:auto}
    .dcol{background:rgba(127,127,127,.06);border:1px solid rgba(127,127,127,.18);border-radius:14px;min-width:260px;display:flex;flex-direction:column;max-height:calc(100vh - 220px)}
    .dcol-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid rgba(127,127,127,.18)}
    .dcol-count{background:rgba(127,127,127,.18);border-radius:999px;padding:1px 9px;font-size:12px;font-weight:700}
    .dcol-body{flex:1;overflow-y:auto;padding:10px}

    .dcard{background:var(--bg,transparent);border:1px solid rgba(127,127,127,.22);border-radius:10px;padding:12px;margin-bottom:10px;cursor:grab}
    .dcard:hover{border-color:rgba(127,127,127,.4)}
    .dcard-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
    .dcard-top small{color:var(--mut);font-size:12px}
    .dcard-top small.dprazo-venc{color:#d9534f;font-weight:700}
    .dcard-desc{margin:6px 0 0;font-size:13px;color:var(--mut)}
    .dcard-resp{display:block;margin-top:8px;color:var(--mut)}

    .rlist{display:flex;flex-direction:column;gap:8px}
    .rrow{display:flex;align-items:center;gap:14px;padding:12px 14px;border:1px solid rgba(127,127,127,.2);border-radius:12px;flex-wrap:wrap}
    .rinfo{flex:1;min-width:160px}
    .rinfo small{display:block;color:var(--mut)}
    .rqtd{display:flex;align-items:center;gap:8px}
    .rqtd b{min-width:70px;text-align:center}
    .rqtd small{color:var(--mut);font-weight:400}
    .rtags{display:flex;gap:6px;flex-wrap:wrap}
    .racts{display:flex;gap:10px;margin-left:auto}

    .mhist-row{display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid rgba(127,127,127,.14)}
    .mhist-row:last-child{border-bottom:0}

    .fcards{display:grid;grid-template-columns:repeat(auto-fit, minmax(180px, 1fr));gap:14px;margin-bottom:18px}
    .fcard{border:1px solid rgba(127,127,127,.2);border-radius:12px;padding:16px}
    .fcard small{display:block;color:var(--mut);margin-bottom:4px}
    .fcard b{font-size:22px;display:block}
    .fcard small:last-child{margin-top:4px;font-weight:600}

    .fgrid{display:grid;grid-template-columns:repeat(auto-fit, minmax(280px, 1fr));gap:16px}
    .fgrid h4{margin:0 0 12px}

    .flist{display:flex;flex-direction:column;gap:2px}
    .frow{display:flex;align-items:center;gap:14px;padding:10px 0;border-bottom:1px solid rgba(127,127,127,.14);flex-wrap:wrap}
    .frow:last-child{border-bottom:0}
    .finfo{flex:1;min-width:140px}
    .finfo small{display:block;color:var(--mut)}
  `;
  document.head.appendChild(st);
})();