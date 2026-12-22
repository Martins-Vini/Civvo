/* Sessão do usuário no front.
   - Sessões reais ficam em localStorage (persistem após fechar o navegador até o token vencer ou o usuário sair).
   - Sessões de demonstração (?demo) ficam isoladas em sessionStorage para nunca sobrescrever um login real. */

export const CHAVE = 'civvo.sessao';
export const CHAVE_DEMO = 'civvo.sessao.demo';
export const PERFIS = { DOADOR: 'doador', ONG: 'ong', ADMIN: 'admin' };

const ehModoDemoUrl = () =>
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('demo');

function lerJson(storage, chave) {
  try {
    const bruto = storage.getItem(chave);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export function lerSessao() {
  if (ehModoDemoUrl()) {
    return lerJson(sessionStorage, CHAVE_DEMO);
  }

  const persistida = lerJson(localStorage, CHAVE);
  if (persistida && !persistida.demo) return persistida;

  /* Migra automaticamente sessões antigas salvas em sessionStorage */
  const antiga = lerJson(sessionStorage, CHAVE);
  if (antiga && !antiga.demo) {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(antiga));
      sessionStorage.removeItem(CHAVE);
    } catch {
      /* ignora falha de cota */
    }
    return antiga;
  }

  return null;
}

export function salvarSessao(sessao) {
  if (!sessao) return;
  if (sessao.demo) {
    sessionStorage.setItem(CHAVE_DEMO, JSON.stringify(sessao));
    return;
  }
  localStorage.setItem(CHAVE, JSON.stringify(sessao));
  sessionStorage.removeItem(CHAVE);
}

export function limparSessao() {
  localStorage.removeItem(CHAVE);
  sessionStorage.removeItem(CHAVE);
  sessionStorage.removeItem(CHAVE_DEMO);
}

/* Primeira tela depois do login: todos (inclusive o admin) começam no feed. O painel fica em #/admin. */
export function rotaInicial() {
  return '#/feed';
}

/* Lê o payload de um JWT (token do back ou credential do Google). Só decodifica: quem valida a assinatura é o back. */
export function decodificarToken(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join('')
    );
    return JSON.parse(json);
  } catch {
    return null;
  }
}

/* Sem token (modo demo) ou sem "exp" no token: não dá para saber, então deixa o back decidir. */
export function tokenExpirado(token) {
  if (!token) return false;
  const payload = decodificarToken(token);
  if (!payload?.exp) return false;
  return payload.exp * 1000 <= Date.now();
}

const semVazios = (obj) =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null));

/* Converte a resposta de login do back (user / ong / admin) no formato da sessão do app.
   - Doador: { user: { id, nome, apelido, avatar } }
   - ONG:    { ong: { id, ongProfileId, razaoSocial, nomeFantasia, cnpj } }
   - Admin:  { admin: { id, email, nome_completo, role_level } }
   `extras` completa o que o back não devolve (ex.: o e-mail digitado no login). */
export function criarSessao(perfil, resposta = {}, extras = {}) {
  const token = resposta.token || null;
  let usuario;

  if (perfil === PERFIS.ONG) {
    const o = resposta.ong || {};
    usuario = {
      id: o.id,
      ong_profile_id: o.ongProfileId,
      nome_fantasia: o.nomeFantasia,
      razao_social: o.razaoSocial,
      cnpj: o.cnpj,
      email: extras.email,
    };
  } else if (perfil === PERFIS.ADMIN) {
    const a = resposta.admin || {};
    usuario = {
      id: a.id,
      /* o back devolve snake_case (nome_completo, role_level) */
      nome: a.nome_completo ?? a.nomeCompleto,
      cargo: a.cargo,
      role_level: a.role_level ?? a.roleLevel,
      email: extras.email,
    };
  } else {
    const u = resposta.user || {};
    usuario = {
      id: u.id,
      nome: u.nome,
      /* o login do back não devolve o sobrenome; '' evita herdar o sobrenome de exemplo do app */
      sobrenome: u.sobrenome ?? '',
      apelido_unico: u.apelido,
      avatar_url: u.avatar,
      email: extras.email,
    };
  }

  return { perfil, usuario: semVazios(usuario), token };
}
