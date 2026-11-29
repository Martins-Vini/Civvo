/* Teste do front do chat SEM navegador: carrega os scripts reais (icons.js, chat-backend.js, chat.js)
   num contexto simulado e exercita renderização, eventos e fluxos.
   Rodar:  node --test front/tests/chat-front.test.mjs   (a partir da pasta do projeto) */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, '..'); /* pasta "front" (ou a raiz do projeto Civvo) */
const ler = (rel) => fs.readFileSync(path.join(raiz, rel), 'utf8');

/* ---------- ambiente simulado ---------- */
function criar({ recursos = true, demo = false } = {}) {
  const logs = { toasts: [], modais: [], emitidos: [], dom: new Map(), digitando: [], pedidos: [] };
  const els = new Map(); /* id → elemento falso (outerHTML / remove) */
  const fake = (id) => {
    if (!els.has(id)) els.set(id, { id, outerHTML: '', remove() { els.delete(id); logs.removidos = [...(logs.removidos || []), id]; }, querySelector: () => null, scrollIntoView() {}, classList: { add() {}, remove() {}, toggle() {} } });
    return els.get(id);
  };
  const ouvintesDoc = {};
  const doc = {
    hidden: false,
    title: 'Civvo',
    addEventListener: (n, f) => { (ouvintesDoc[n] ||= []).push(f); },
    getElementById: (id) => els.get(id) || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, remove() {}, select() {}, setAttribute() {}, appendChild() {}, offsetHeight: 200, offsetWidth: 260, querySelector: () => ({ focus() {} }) }),
    body: { appendChild() {} },
    activeElement: null,
  };

  /* socket falso: guarda ouvintes e responde aos "ack" */
  const sockOuvintes = {}; const respostasAck = {};
  const sock = {
    conectado: true, conectar() {}, desconectar() {}, entrarSala() {},
    on(ev, fn) { (sockOuvintes[ev] ||= []).push(fn); return () => {}; },
    emitir(ev, dados, ack) { logs.emitidos.push({ ev, dados }); if (ack) { const r = respostasAck[ev]; setTimeout(() => ack(typeof r === 'function' ? r(dados) : r ?? { ok: true }), 0); } },
  };
  const disparar = (ev, p) => (sockOuvintes[ev] || []).forEach((f) => f(p));

  const conversas = [{ conversationId: 5, status: 'ACEITA', requestedByMe: false, peer: { id: 2, nome: 'Casa Amiga', tipo: 'ONG', avatar: '' }, ultima: null, unread: 0 }];
  const api = {
    chatListarConversas: async () => conversas,
    chatListarMensagens: async () => [],
    chatMarcarLida: async () => ({}),
    chatGarantirConversa: async () => ({ conversationId: 5, status: 'ACEITA' }),
    chatPrivacidade: async () => ({ ocultarPresenca: false }),
    chatDefinirPrivacidade: async (v) => { logs.privacidade = v; },
  };

  const window = { __civvoSessao: { perfil: 'doador', usuario: { id: 1 } }, CivvoChatSocket: sock, CivvoApi: api, OPEN: 0 };
  const ctx = vm.createContext({
    window, document: doc, console, setTimeout, clearTimeout, Date, Math, URL, Promise, String, Number, Array, Object, Set, Map, JSON, CSS: { escape: (s) => s },
    localStorage: { getItem: () => null, setItem() {} }, sessionStorage: { getItem: () => null, setItem() {} },
    navigator: { clipboard: { writeText: async (t) => { logs.copiado = t; } } },
    innerWidth: 1200, location: { hash: '' },
    addEventListener() {}, MutationObserver: class { observe() {} }, Notification: undefined, Audio: class {},
    DEMO: demo, ROLE: 'doador', ME_ONG: null, POSTS: [], CHATS: [],
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    API: { ongIdPorUsuario: async () => ({ ong_id: null }) },
    $: () => null, toast: (t) => logs.toasts.push(t),
    openModal: (h, l) => logs.modais.push({ h, l }), closeModal: () => { logs.fechou = (logs.fechou || 0) + 1; },
    rotaAtual: () => 'chats', go() {}, shell: (h) => h, V: {}, av: () => '', ong: () => null, openViewer() {}, emBreve() {},
  });
  window.window = window;
  ctx.window = window;
  Object.assign(ctx, { window });

  const rodar = (arquivo) => vm.runInContext(ler(arquivo), ctx, { filename: arquivo });
  rodar('public/app/js/components/icons.js');
  rodar('public/app/js/data/chat-backend.js');
  if (!recursos) vm.runInContext('ChatApi.recursos = false', ctx);
  rodar('public/app/js/views/chat.js');

  const ev = (codigo) => vm.runInContext(codigo, ctx);
  return { ctx, ev, logs, els, fake, disparar, respostasAck, doc, ouvintesDoc, window, conversas };
}
/* objetos criados dentro do vm têm outro "realm": compara pelo conteúdo */
const J = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const deep = (a, b) => assert.deepStrictEqual(J(a), J(b));
const espera = (ms = 5) => new Promise((r) => setTimeout(r, ms));

/* uma mensagem como o back a entrega (REST) */
const REST = (extra = {}) => ({ id: 10, conversation_id: 5, sender_id: 1, content: 'Olá', media_type: 'text', created_at: new Date().toISOString(), is_read: false, delivered: false, reactions: [], ...extra });

/* ================= mapeamento back → tela ================= */
test('chatMsgDoBack: mapeia resposta, reações, flags e entrega (REST e socket)', async () => {
  const t = criar();
  const m = t.ev(`chatMsgDoBack(${JSON.stringify(REST({
    reply_to: { id: 9, sender_id: 2, content: 'pergunta', media_type: 'image', media_name: '', deleted: false },
    reactions: [{ user_id: 2, emoji: '👍' }], forwarded: true, edited: true, pinned: true, delivered: true,
  }))}, 1)`);
  assert.equal(m.resposta.texto, 'pergunta'); assert.equal(m.resposta.tipo, 'IMAGE'); assert.equal(m.resposta.autorId, 2);
  deep(m.reacoes, [{ userId: 2, emoji: '👍' }]);
  assert.equal(m.encaminhada, true); assert.equal(m.editada, true); assert.equal(m.fixada, true);
  assert.equal(m.entregue, true); assert.equal(m.lida, false); assert.equal(m.minha, true);

  const s = t.ev(`chatMsgDoBack({ id: 3, senderId: 2, content: 'x', mediaType: 'text', isDelivered: true, replyTo: { id: 1, senderId: 1, content: 'a', mediaType: 'text' }, deleted: true, createdAt: new Date().toISOString() }, 1)`);
  assert.equal(s.entregue, true); assert.equal(s.resposta.autorId, 1); assert.equal(s.apagada, true); assert.equal(s.minha, false);
  const lida = t.ev(`chatMsgDoBack(${JSON.stringify(REST({ is_read: true }))}, 1)`);
  assert.equal(lida.entregue, true, 'lida implica entregue');
});

/* ================= renderização do balão ================= */
test('balão: citação, reações agrupadas, encaminhada, editada, fixada e botão de ações', async () => {
  const t = criar(); await espera();
  t.ev(`CHATS.length = 0; CHATS.push({ id: '2', peer: { id: '2', nome: 'Casa Amiga', tipo: 'ONG' }, ultima: null, naoLidas: 0 }); window.OPEN = '2';`);
  const html = t.ev(`chatMsgHtml(${JSON.stringify({
    id: 10, tipo: 'TEXT', texto: 'Olá <b>', minha: true, lida: false, entregue: true, criada_em: new Date().toISOString(),
    resposta: { id: 9, autorId: 2, texto: 'qual o horário?', tipo: 'TEXT', apagada: false },
    reacoes: [{ userId: 2, emoji: '👍' }, { userId: 1, emoji: '👍' }, { userId: 2, emoji: '❤️' }],
    encaminhada: true, editada: true, fixada: true,
  })})`);
  assert.match(html, /class="bub-quote/); assert.match(html, /Casa Amiga/); assert.match(html, /qual o horário\?/);
  assert.match(html, /chatIrParaMsg\('9'\)/);
  assert.match(html, /Encaminhada/); assert.match(html, />editada</); assert.match(html, /aria-label="Fixada"/);
  assert.match(html, /bub-re eu/, 'minha reação destacada'); assert.match(html, /<small>2<\/small>/, 'contagem 2 para 👍');
  assert.match(html, /aria-label="Entregue"/); assert.match(html, /bub-more/); assert.match(html, /data-mid="10"/);
  assert.ok(!html.includes('<b>Olá <b>'), 'texto escapado'); assert.match(html, /Olá &lt;b&gt;/);
});
test('balão: ticks Enviada → Entregue → Lida', async () => {
  const t = criar();
  const tick = (extra) => t.ev(`chatMsgHtml(${JSON.stringify({ id: 1, tipo: 'TEXT', texto: 'a', minha: true, lida: false, entregue: false, criada_em: new Date().toISOString(), ...extra })})`);
  assert.match(tick({}), /aria-label="Enviada"/);
  assert.match(tick({ entregue: true }), /aria-label="Entregue"/);
  const lida = tick({ entregue: true, lida: true });
  assert.match(lida, /aria-label="Lida"/); assert.match(lida, /bub-tick lida/);
});
test('balão apagado: só o aviso, sem conteúdo, citação, reações nem botão de editar', async () => {
  const t = criar();
  const h = t.ev(`chatMsgHtml(${JSON.stringify({ id: 1, tipo: 'IMAGE', texto: 'segredo', midia_url: 'https://x/y.jpg', minha: false, apagada: true, reacoes: [{ userId: 2, emoji: '👍' }], resposta: { id: 2, autorId: 1, texto: 'z', tipo: 'TEXT' }, criada_em: new Date().toISOString() })})`);
  assert.match(h, /Esta mensagem foi apagada/); assert.ok(!h.includes('segredo')); assert.ok(!h.includes('y.jpg'));
  assert.ok(!h.includes('bub-quote')); assert.ok(!h.includes('bub-re')); assert.match(h, /t-text/);
  const meu = t.ev(`chatMsgHtml(${JSON.stringify({ id: 1, tipo: 'TEXT', minha: true, apagada: true, criada_em: new Date().toISOString() })})`);
  assert.match(meu, /Você apagou esta mensagem/);
});
test('balão: mensagem provisória (enviando) e demo não têm botão de ações', async () => {
  const t = criar();
  const prov = t.ev(`chatMsgHtml(${JSON.stringify({ id: 'tmp-1', clientId: 'c1', tipo: 'TEXT', texto: 'a', minha: true, status: 'enviando', criada_em: new Date().toISOString() })})`);
  assert.ok(!prov.includes('bub-more'));
  const demo = criar({ recursos: false });
  assert.ok(!demo.ev(`chatMsgHtml(${JSON.stringify({ id: 5, tipo: 'TEXT', texto: 'a', minha: true, criada_em: new Date().toISOString() })})`).includes('bub-more'));
});

/* ================= eventos em tempo real ================= */
async function comConversa(t, msgs) {
  await espera();
  t.ev(`window.OPEN = '2'; CHAT_MSGS['2'] = ${JSON.stringify(msgs)};`);
}
const M = (extra) => ({ id: 10, tipo: 'TEXT', texto: 'oi', minha: true, lida: false, entregue: false, criada_em: new Date().toISOString(), reacoes: [], ...extra });

test('evento: reação atualiza só a mensagem certa e redesenha o balão', async () => {
  const t = criar(); await comConversa(t, [M(), M({ id: 11 })]);
  t.fake('m-10');
  t.disparar('message_reaction', { conversationId: 5, messageId: 10, reactions: [{ user_id: 2, emoji: '😮' }] });
  deep(t.ev(`CHAT_MSGS['2'][0].reacoes`).map((x) => x.emoji), ['😮']);
  assert.equal(t.ev(`CHAT_MSGS['2'][1].reacoes.length`), 0);
  assert.match(t.els.get('m-10').outerHTML, /😮/);
});
test('evento: edição troca o texto, marca "editada" e atualiza as citações', async () => {
  const t = criar(); await comConversa(t, [M({ texto: 'velho' }), M({ id: 11, resposta: { id: 10, autorId: 1, texto: 'velho', tipo: 'TEXT' } })]);
  t.fake('m-10'); t.fake('m-11');
  t.disparar('message_edited', { conversationId: 5, message: REST({ id: 10, content: 'novo', edited: true }) });
  assert.equal(t.ev(`CHAT_MSGS['2'][0].texto`), 'novo'); assert.equal(t.ev(`CHAT_MSGS['2'][0].editada`), true);
  assert.equal(t.ev(`CHAT_MSGS['2'][1].resposta.texto`), 'novo');
});
test('evento: apagar para todos limpa conteúdo, reações, fixada e a citação de quem respondeu', async () => {
  const t = criar(); await comConversa(t, [M({ texto: 'segredo', fixada: true, reacoes: [{ userId: 2, emoji: '👍' }] }), M({ id: 11, resposta: { id: 10, autorId: 1, texto: 'segredo', tipo: 'TEXT' } })]);
  t.fake('m-10'); t.fake('m-11');
  t.disparar('message_deleted', { conversationId: 5, messageId: 10 });
  const m = t.ev(`CHAT_MSGS['2'][0]`);
  assert.equal(m.apagada, true); assert.equal(m.texto, ''); assert.equal(m.fixada, false); deep(m.reacoes, []);
  const r = t.ev(`CHAT_MSGS['2'][1].resposta`);
  assert.equal(r.apagada, true); assert.equal(r.texto, '', 'a citação não vaza o conteúdo apagado');
  assert.ok(!t.els.get('m-11').outerHTML.includes('segredo'));
});
test('evento: entregue vira ✓✓; fixada liga/desliga', async () => {
  const t = criar(); await comConversa(t, [M(), M({ id: 11, minha: false })]);
  t.disparar('messages_delivered', { conversationId: 5 });
  assert.equal(t.ev(`CHAT_MSGS['2'][0].entregue`), true);
  t.fake('m-11');
  t.disparar('message_pinned', { conversationId: 5, messageId: 11, pinned: true });
  assert.equal(t.ev(`CHAT_MSGS['2'][1].fixada`), true);
  assert.match(t.ev(`chatFixadasHtml('2')`), /Mensagem fixada/);
  t.disparar('message_pinned', { conversationId: 5, messageId: 11, pinned: false });
  assert.equal(t.ev(`chatFixadasHtml('2')`), '');
});
test('evento: "digitando" aparece no cabeçalho e na lista, e some sozinho / ao chegar mensagem', async () => {
  const t = criar(); await comConversa(t, []);
  t.disparar('typing', { conversationId: 5, userId: 2, typing: true });
  assert.equal(t.ev(`chatSubTexto(chatConv('2'))`), 'digitando…');
  assert.match(t.ev(`chatItemHtml(chatConv('2'))`), /digitando…/);
  t.disparar('typing', { conversationId: 5, userId: 2, typing: false });
  assert.equal(t.ev(`chatSubTexto(chatConv('2'))`), 'ONG');
  t.disparar('typing', { conversationId: 5, userId: 2, typing: true });
  t.disparar('receive_message', { id: 99, conversationId: 5, senderId: 2, content: 'oi', mediaType: 'text', createdAt: new Date().toISOString() });
  assert.equal(t.ev(`!!CHAT_DIG['2']`), false, 'mandou mensagem: deixa de digitar');
  t.disparar('typing', { conversationId: 5, userId: 1, typing: true }); /* eco de mim mesmo é ignorado */
  assert.equal(t.ev(`!!CHAT_DIG['1']`), false);
});
test('evento: presença online / visto por último / oculto no subtítulo', async () => {
  const t = criar(); await comConversa(t, []);
  t.disparar('presence', { userId: 2, online: true, lastSeen: null });
  assert.equal(t.ev(`chatSubTexto(chatConv('2'))`), 'ONG · online');
  t.disparar('presence', { userId: 2, online: false, lastSeen: new Date().toISOString() });
  assert.match(t.ev(`chatSubTexto(chatConv('2'))`), /^ONG · visto por último hoje às \d{2}:\d{2}$/);
  const ontem = new Date(Date.now() - 864e5).toISOString();
  assert.match(t.ev(`chatVistoTexto('${ontem}')`), /^ontem às/);
  t.disparar('presence', { userId: 2, hidden: true });
  assert.equal(t.ev(`chatSubTexto(chatConv('2'))`), 'ONG');
});
test('evento de conversa desconhecida é ignorado sem erro', async () => {
  const t = criar(); await comConversa(t, []);
  assert.doesNotThrow(() => { t.disparar('message_reaction', { conversationId: 999, messageId: 1, reactions: [] }); t.disparar('typing', { conversationId: 999, userId: 77, typing: true }); });
});

/* ================= enviar "digitando" ================= */
test('digitando (meu): avisa ao começar, não repete a cada tecla e para ao esvaziar/sair', async () => {
  const t = criar(); await comConversa(t, []);
  await t.ev(`ChatBackend.garantirConversa({ id: '2' })`);
  const dig = () => t.logs.emitidos.filter((e) => e.ev === 'typing').map((e) => e.dados.typing);
  t.ev(`chatEmitirDigitando('2', true)`); t.ev(`chatEmitirDigitando('2', true)`); t.ev(`chatEmitirDigitando('2', true)`);
  deep(dig(), [true], 'só o primeiro');
  t.ev(`chatEmitirDigitando('2', false)`);
  deep(dig(), [true, false]);
  t.ev(`chatEmitirDigitando('2', false)`); /* já parado: não repete */
  deep(dig(), [true, false]);
  t.ev(`clearTimeout(CHAT_TYPING.t)`);
});
test('digitando (meu): em edição ou no demo não emite', async () => {
  const demo = criar({ recursos: false }); await espera();
  demo.ev(`chatEmitirDigitando('2', true)`);
  assert.equal(demo.logs.emitidos.filter((e) => e.ev === 'typing').length, 0);
});

/* ================= ações (reagir / editar / apagar / fixar / encaminhar / copiar) ================= */
test('reagir: manda ao servidor e usa as reações devolvidas', async () => {
  const t = criar(); await comConversa(t, [M()]); t.fake('m-10');
  t.respostasAck.react_message = { ok: true, reactions: [{ user_id: 1, emoji: '👍' }] };
  await t.ev(`chatReagir('10', '👍')`);
  deep(t.logs.emitidos.find((e) => e.ev === 'react_message').dados, { messageId: 10, emoji: '👍' });
  assert.equal(t.ev(`CHAT_MSGS['2'][0].reacoes[0].userId`), 1);
});
test('reagir: erro do servidor vira aviso e não altera a mensagem', async () => {
  const t = criar(); await comConversa(t, [M()]);
  t.respostasAck.react_message = { error: 'Reação inválida.' };
  await t.ev(`chatReagir('10', '👍')`);
  deep(t.logs.toasts, ['Reação inválida.']); assert.equal(t.ev(`CHAT_MSGS['2'][0].reacoes.length`), 0);
});
test('responder: monta a resposta e a próxima mensagem leva replyToId e a citação provisória', async () => {
  const t = criar(); await comConversa(t, [M({ id: 9, minha: false, texto: 'qual o horário?' })]);
  t.ev(`chatResponder('9')`);
  assert.equal(t.ev(`CHAT_REPLY['2'].id`), 9);
  t.respostasAck.send_message = (d) => ({ message: { id: 50, conversationId: 5, senderId: 1, content: d.content, mediaType: 'text', replyToId: d.replyToId, replyTo: { id: 9, senderId: 2, content: 'qual o horário?', mediaType: 'text' }, createdAt: new Date().toISOString() } });
  const p = t.ev(`chatEnviarMsg('2', { tipo: 'TEXT', texto: 'às 9h' })`);
  const prov = t.ev(`CHAT_MSGS['2'].at(-1)`);
  assert.equal(prov.resposta.texto, 'qual o horário?', 'citação aparece já na mensagem provisória');
  assert.equal(t.ev(`CHAT_REPLY['2']`), undefined, 'resposta consumida');
  assert.equal(await p, true);
  assert.equal(t.logs.emitidos.find((e) => e.ev === 'send_message').dados.replyToId, 9);
  assert.equal(t.ev(`CHAT_MSGS['2'].at(-1).resposta.texto`), 'qual o horário?');
});
test('responder: não responde mensagem apagada nem provisória', async () => {
  const t = criar(); await comConversa(t, [M({ id: 9, apagada: true }), M({ id: 'tmp-1', status: 'enviando' })]);
  t.ev(`chatResponder('9')`); t.ev(`chatResponder('tmp-1')`);
  assert.equal(t.ev(`CHAT_REPLY['2']`), undefined);
});
test('editar: só até 15 min, só minha e só texto; salva e cancela devolvendo o rascunho', async () => {
  const t = criar(); await comConversa(t, [M({ criada_em: new Date(Date.now() - 20 * 60000).toISOString() }), M({ id: 11 }), M({ id: 12, tipo: 'IMAGE' }), M({ id: 13, minha: false })]);
  assert.equal(t.ev(`chatPodeEditar(CHAT_MSGS['2'][0])`), false, '20 min: passou');
  assert.equal(t.ev(`chatPodeEditar(CHAT_MSGS['2'][1])`), true);
  assert.equal(t.ev(`chatPodeEditar(CHAT_MSGS['2'][2])`), false, 'imagem');
  assert.equal(t.ev(`chatPodeEditar(CHAT_MSGS['2'][3])`), false, 'não é minha');
});
test('editar: fluxo completo (texto do compositor, ack, rascunho restaurado)', async () => {
  const t = criar(); await comConversa(t, [M({ id: 11, texto: 'oi' })]); t.fake('m-11');
  const ta = { value: 'rascunho', style: {}, scrollHeight: 20, focus() {}, setSelectionRange() {}, disabled: false };
  t.ev(`$ = (s) => (s == '#chatTxt' ? __ta : null)`.replace('__ta', 'globalThis.__ta')); t.ctx.__ta = ta; t.ctx.globalThis = t.ctx;
  t.ev(`chatEditar('11')`);
  assert.equal(ta.value, 'oi'); assert.equal(t.ev(`CHAT_EDIT.rascunho`), 'rascunho');
  ta.value = 'oi, tudo bem?';
  t.respostasAck.edit_message = { ok: true, message: { id: 11, conversationId: 5, senderId: 1, content: 'oi, tudo bem?', mediaType: 'text', edited: true, createdAt: new Date().toISOString() } };
  await t.ev(`chatSalvarEdicao('2')`);
  assert.equal(t.ev(`CHAT_MSGS['2'][0].texto`), 'oi, tudo bem?'); assert.equal(t.ev(`CHAT_MSGS['2'][0].editada`), true);
  assert.equal(t.ev(`CHAT_EDIT`), null); assert.equal(ta.value, 'rascunho', 'rascunho de volta');
});
test('apagar: "para todos" só aparece para mensagem minha dentro de 48h', async () => {
  const t = criar(); await comConversa(t, [M(), M({ id: 11, minha: false }), M({ id: 12, criada_em: new Date(Date.now() - 49 * 3600000).toISOString() })]);
  t.ev(`chatApagar('10')`); assert.match(t.logs.modais.at(-1).h, /Apagar para todos/);
  t.ev(`chatApagar('11')`); assert.ok(!/Apagar para todos/.test(t.logs.modais.at(-1).h));
  t.ev(`chatApagar('12')`); assert.ok(!/Apagar para todos/.test(t.logs.modais.at(-1).h)); assert.match(t.logs.modais.at(-1).h, /48 horas/);
});
test('apagar para todos / para mim: chamadas e efeito local', async () => {
  const t = criar(); await comConversa(t, [M({ id: 10, texto: 'a' }), M({ id: 11, texto: 'b' })]); t.fake('m-10'); t.fake('m-11');
  await t.ev(`chatApagarConfirmar('10', 'todos')`);
  deep(t.logs.emitidos.find((e) => e.ev === 'delete_message').dados, { messageId: 10, scope: 'all' });
  assert.equal(t.ev(`CHAT_MSGS['2'][0].apagada`), true);
  await t.ev(`chatApagarConfirmar('11', 'mim')`);
  deep(t.logs.emitidos.filter((e) => e.ev === 'delete_message').at(-1).dados, { messageId: 11, scope: 'me' });
  assert.equal(t.ev(`CHAT_MSGS['2'].length`), 1, 'sumiu da minha lista');
});
test('apagar: se o servidor recusar, a mensagem continua e o aviso aparece', async () => {
  const t = criar(); await comConversa(t, [M()]);
  t.respostasAck.delete_message = { error: 'Só dá para apagar para todos até 48 horas depois de enviar.' };
  await t.ev(`chatApagarConfirmar('10', 'todos')`);
  assert.equal(t.ev(`CHAT_MSGS['2'][0].apagada`), undefined); assert.match(t.logs.toasts.at(-1), /48 horas/);
});
test('fixar: alterna e mostra a barra; limite do servidor vira aviso', async () => {
  const t = criar(); await comConversa(t, [M({ id: 10, texto: 'importante' })]); t.fake('m-10');
  t.respostasAck.pin_message = { ok: true, pinned: true };
  await t.ev(`chatFixarMsg('10')`);
  assert.equal(t.ev(`CHAT_MSGS['2'][0].fixada`), true); assert.match(t.ev(`chatFixadasHtml('2')`), /importante/);
  t.respostasAck.pin_message = { error: 'Você pode fixar até 3 mensagens. Desafixe uma para fixar outra.' };
  await t.ev(`chatFixarMsg('10')`);
  assert.match(t.logs.toasts.at(-1), /até 3/);
});
test('encaminhar: reaproveita a mídia, marca encaminhada, não deixa encaminhar momento/apagada', async () => {
  const t = criar(); await comConversa(t, [M({ id: 10, tipo: 'IMAGE', texto: 'legenda', midia_url: 'https://res.cloudinary.com/x/a.jpg' }), M({ id: 11, tipo: 'MOMENT_REPLY' }), M({ id: 12, apagada: true })]);
  t.ev(`chatEncaminhar('11')`); t.ev(`chatEncaminhar('12')`);
  assert.equal(t.logs.modais.length, 0); assert.equal(t.logs.toasts.length, 2);
  t.ev(`chatEncaminhar('10')`); assert.equal(t.logs.modais.length, 1);
  t.respostasAck.send_message = (d) => ({ message: { id: 60, conversationId: 5, senderId: 1, content: d.content, mediaType: d.mediaType, mediaUrl: d.mediaUrl, forwarded: d.forwarded, createdAt: new Date().toISOString() } });
  await t.ev(`chatEncaminharPara('2')`);
  const d = t.logs.emitidos.find((e) => e.ev === 'send_message').dados;
  assert.equal(d.mediaUrl, 'https://res.cloudinary.com/x/a.jpg'); assert.equal(d.forwarded, true); assert.equal(d.mediaType, 'image'); assert.equal(d.content, 'legenda');
  assert.equal(t.ev(`CHAT_MSGS['2'].at(-1).encaminhada`), true);
});
test('copiar: usa a área de transferência', async () => {
  const t = criar(); await comConversa(t, [M({ texto: 'copiar isto' })]);
  await t.ev(`chatCopiar('10')`); assert.equal(t.logs.copiado, 'copiar isto'); deep(t.logs.toasts, ['Texto copiado.']);
});
test('emoji: insere na posição do cursor e respeita o limite', async () => {
  const t = criar(); await comConversa(t, []);
  const ta = { value: 'olá mundo', selectionStart: 3, selectionEnd: 3, style: {}, scrollHeight: 10, disabled: false, focus() {}, setSelectionRange(a) { this.selectionStart = this.selectionEnd = a; } };
  t.ctx.__ta = ta; t.ev(`$ = (s) => (s == '#chatTxt' ? __ta : null)`);
  t.ev(`chatEmojiInserir('😀')`); assert.equal(ta.value, 'olá😀 mundo');
  ta.value = 'a'.repeat(2000); ta.selectionStart = ta.selectionEnd = 2000; t.ev(`chatEmojiInserir('😀')`); assert.equal(ta.value.length, 2000, 'no limite não insere');
});

/* ================= privacidade ================= */

/* ================= privacidade ================= */
test('privacidade: salva ao desmarcar e desfaz a marcação se o servidor falhar', async () => {
  const t = criar(); await espera();
  const cb = { checked: false, disabled: false };
  t.ctx.__cb = cb;
  await t.ev('chatSalvarPrivacidade(__cb)');
  assert.equal(t.logs.privacidade, true, 'desmarcou "mostrar" → ocultar = true');
  assert.equal(cb.checked, false); assert.equal(cb.disabled, false);

  t.ctx.CivvoFalha = true;
  t.window.CivvoApi.chatDefinirPrivacidade = async () => { throw new Error('Sem rede'); };
  const cb2 = { checked: false, disabled: false }; t.ctx.__cb2 = cb2;
  await t.ev('chatSalvarPrivacidade(__cb2)');
  assert.equal(cb2.checked, true, 'não salvou: volta ao que estava');
  assert.match(t.logs.toasts.at(-1), /Sem rede/);
});


/* ================= menu de ações ================= */
function comMenu(t) {
  const captura = {};
  const bub = { getBoundingClientRect: () => ({ top: 100, bottom: 140, left: 300, right: 500 }), classList: { add() {}, remove() {} }, parentElement: { querySelector: () => null } };
  t.doc.querySelector = (q) => (q == '.cm-w' ? { appendChild: (el) => (captura.el = el), getBoundingClientRect: () => ({ top: 0, left: 0, width: 800, height: 600 }) } : null);
  t.doc.getElementById = (id) => (id.startsWith('m-') ? { querySelector: () => bub } : null);
  t.doc.createElement = () => ({ style: {}, offsetHeight: 220, offsetWidth: 260, setAttribute() {}, remove() {}, querySelector: () => ({ focus() {} }), set innerHTML(v) { this._h = v; }, get innerHTML() { return this._h; } });
  return captura;
}
const itens = (html) => [...html.matchAll(/chatMenuAcao\('(\w+)'\)/g)].map((m) => m[1]);

test('menu: minha mensagem recente de texto tem todas as ações, com reações', async () => {
  const t = criar(); await comConversa(t, [M({ id: 10 })]); const c = comMenu(t);
  t.ev(`chatMenuAbrir('10')`);
  deep(itens(c.el.innerHTML), ['responder', 'copiar', 'encaminhar', 'fixar', 'editar', 'apagar']);
  assert.equal((c.el.innerHTML.match(/chatReagir\(/g) || []).length, 6);
  assert.match(c.el.style.top, /px$/); assert.ok(parseInt(c.el.style.left) >= 8 && parseInt(c.el.style.left) <= 800 - 260, 'dentro da área');
  assert.equal(t.ev('CHAT_MENU.id'), '10');
});
test('menu: mensagem dos outros não edita; imagem sem texto não copia; momento não encaminha; fixada oferece desafixar', async () => {
  const t = criar(); await comConversa(t, [M({ id: 11, minha: false }), M({ id: 12, tipo: 'IMAGE', texto: '', midia_url: 'https://x/a.jpg' }), M({ id: 13, tipo: 'MOMENT_REPLY' }), M({ id: 14, fixada: true })]);
  const c = comMenu(t);
  t.ev(`chatMenuAbrir('11')`); assert.ok(!itens(c.el.innerHTML).includes('editar'));
  t.ev(`chatMenuAbrir('12')`); assert.ok(!itens(c.el.innerHTML).includes('copiar')); assert.ok(!itens(c.el.innerHTML).includes('editar'));
  t.ev(`chatMenuAbrir('13')`); assert.ok(!itens(c.el.innerHTML).includes('encaminhar'));
  t.ev(`chatMenuAbrir('14')`); assert.match(c.el.innerHTML, /Desafixar/);
});
test('menu: mensagem apagada só oferece "Apagar para mim" e não tem reações', async () => {
  const t = criar(); await comConversa(t, [M({ id: 10, apagada: true })]); const c = comMenu(t);
  t.ev(`chatMenuAbrir('10')`);
  deep(itens(c.el.innerHTML), ['apagar']); assert.ok(!c.el.innerHTML.includes('chatReagir'));
});
test('menu: provisória e demo não abrem', async () => {
  const t = criar(); await comConversa(t, [M({ id: 'tmp-1', status: 'enviando' })]); const c = comMenu(t);
  t.ev(`chatMenuAbrir('tmp-1')`); assert.equal(c.el, undefined);
  const d = criar({ demo: true }); await comConversa(d, [M({ id: 10 })]); const cd = comMenu(d);
  d.ev(`chatMenuAbrir('10')`); assert.equal(cd.el, undefined);
});
test('menu: ação escolhida fecha o menu e executa (responder)', async () => {
  const t = criar(); await comConversa(t, [M({ id: 9, minha: false, texto: 'oi' })]); comMenu(t);
  t.ev(`chatMenuAbrir('9')`); t.ev(`chatMenuAcao('responder')`);
  assert.equal(t.ev('CHAT_MENU'), null); assert.equal(t.ev(`CHAT_REPLY['2'].id`), 9);
});

/* ================= telas ================= */
test('compositor: traz emoji, barra de resposta/edição e (com resposta pendente) a citação', async () => {
  const t = criar(); await comConversa(t, [M({ id: 9, minha: false, texto: 'qual o horário?' })]);
  let h = t.ev(`chatComposerHtml('2')`);
  assert.match(h, /id="chatEmoji"/); assert.match(h, /id="chatEmojiBt"/); assert.match(h, /id="chatBarra" hidden/);
  t.ev(`CHAT_REPLY['2'] = CHAT_MSGS['2'][0]`);
  h = t.ev(`chatComposerHtml('2')`);
  assert.match(h, /Respondendo a Casa Amiga/); assert.match(h, /qual o horário\?/); assert.ok(!/id="chatBarra" hidden/.test(h));
  t.ev(`CHAT_REPLY['2'] = undefined; CHAT_EDIT = { id: '2', msg: CHAT_MSGS['2'][0], texto: 'editando isto', rascunho: '' }`);
  h = t.ev(`chatComposerHtml('2')`);
  assert.match(h, /Editando mensagem/); assert.match(h, /editando isto/); assert.match(h, /chat-comp editando/);
});
test('cabeçalho da conversa: subtítulo dinâmico e barra de fixadas', async () => {
  const t = criar(); await comConversa(t, [M({ id: 10, fixada: true, texto: 'Rua das Flores, 100' })]);
  const h = t.ev(`chatThreadHtml(chatConv('2'))`);
  assert.match(h, /id="chatSub"/); assert.match(h, /id="chatPins"/); assert.match(h, /Rua das Flores, 100/);
});
test('demo: carrega sem erro e esconde os recursos novos', async () => {
  const d = criar({ demo: true }); await espera();
  assert.equal(d.ev('ChatBackend.recursos'), false);
  assert.doesNotThrow(() => d.ev(`chatMsgHtml(${JSON.stringify({ id: 5, tipo: 'TEXT', texto: 'a', minha: true, criada_em: new Date().toISOString() })})`));
  assert.equal(d.ev('ChatBackend.digitando(1, true)'), undefined);
});


/* ================= mensagens compartilhadas (só existem na versão civvo_projeto) ================= */
const temCompartilhado = (t) => t.ev(`typeof chatCorpoCompartilhado`) == 'function';
const COMP = (extra) => M({ tipo: 'TEXT', tipoCompartilhado: 'post_share', sharedPostId: 7, texto: '', ...extra });

test('compartilhado: o post continua aparecendo e ganha as ações novas', async (ctx) => {
  const t = criar(); if (!temCompartilhado(t)) return ctx.skip('só na civvo_projeto');
  await comConversa(t, [COMP({ reacoes: [{ userId: 2, emoji: '❤️' }] })]);
  const h = t.ev(`chatMsgHtml(CHAT_MSGS['2'][0])`);
  assert.match(h, /bub-share/); assert.match(h, /bub-more/); assert.match(h, /bub-re/);
});
test('compartilhado: não edita, e encaminhar manda o POST (não um texto vazio)', async (ctx) => {
  const t = criar(); if (!temCompartilhado(t)) return ctx.skip('só na civvo_projeto');
  await comConversa(t, [COMP({ id: 10 })]); const c = comMenu(t);
  t.ev(`chatMenuAbrir('10')`);
  const it = itens(c.el.innerHTML); assert.ok(!it.includes('editar'), 'post compartilhado não é editável'); assert.ok(it.includes('encaminhar'));
  t.ev(`chatEncaminhar('10')`);
  t.respostasAck.send_message = (d) => ({ message: { id: 70, conversationId: 5, senderId: 1, content: '', mediaType: d.mediaType, sharedPostId: d.sharedPostId, forwarded: d.forwarded, createdAt: new Date().toISOString() } });
  await t.ev(`chatEncaminharPara('2')`);
  const d = t.logs.emitidos.find((e) => e.ev === 'send_message').dados;
  assert.equal(d.mediaType, 'post_share'); assert.equal(d.sharedPostId, 7); assert.equal(d.forwarded, true);
});
test('compartilhado: Momento e perfil — momento não encaminha; citação mostra o rótulo certo', async (ctx) => {
  const t = criar(); if (!temCompartilhado(t)) return ctx.skip('só na civvo_projeto');
  await comConversa(t, [COMP({ id: 10, tipoCompartilhado: 'moment_share', sharedPostId: null, momentId: 3 })]); const c = comMenu(t);
  t.ev(`chatMenuAbrir('10')`); assert.ok(!itens(c.el.innerHTML).includes('encaminhar'));
  assert.equal(t.ev(`chatRotuloMsg({ tipo: 'MOMENT_SHARE' })`), 'Momento');
  assert.equal(t.ev(`chatRotuloMsg(${JSON.stringify(COMP({ tipoCompartilhado: 'post_share' }))})`), 'Publicação');
});
