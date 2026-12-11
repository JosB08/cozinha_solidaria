/* =========================================================
   api.js — comunicação com o backend e utilitários comuns
   Carregado antes de vitrine.js, login.js e painel.js.
   ========================================================= */

const API_URL = 'https://cozinha-solidaria.onrender.com/api';

const CHAVE_TOKEN = 'cozinha_token';
const CHAVE_COZINHA = 'cozinha_dados';

class ApiError extends Error {
  constructor(mensagem, status) {
    super(mensagem);
    this.status = status;
  }
}

/* ---------- Sessão ---------- */

function getToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

function getCozinhaLogada() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_COZINHA));
  } catch {
    return null;
  }
}

function salvarSessao(token, cozinha) {
  localStorage.setItem(CHAVE_TOKEN, token);
  localStorage.setItem(CHAVE_COZINHA, JSON.stringify(cozinha));
}

function limparSessao() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_COZINHA);
}

function encerrarSessaoExpirada() {
  limparSessao();
  window.location.href = 'login.html?sessao=expirada';
}

/* ---------- Requisições ---------- */

async function apiRequest(caminho, { method = 'GET', body, auth = false } = {}) {
  const headers = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = getToken();
    if (!token) {
      encerrarSessaoExpirada();
      throw new ApiError('Sessão expirada. Faça login novamente.', 401);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente em instantes.',
      0
    );
  }

  let dados = null;
  try {
    dados = await resposta.json();
  } catch {
    dados = null;
  }

  if (!resposta.ok) {
    if (auth && resposta.status === 401) {
      encerrarSessaoExpirada();
    }
    const mensagem = dados && dados.erro ? dados.erro : `Ocorreu um erro inesperado (código ${resposta.status}).`;
    throw new ApiError(mensagem, resposta.status);
  }

  return dados;
}

/* ---------- Formatação ---------- */

function escapeHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function somenteDigitos(valor) {
  return String(valor ?? '').replace(/\D/g, '');
}

function formatarTelefone(valor) {
  const d = somenteDigitos(valor).replace(/^55(?=\d{10,11}$)/, '');
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor || '';
}

function linkWhatsApp(telefone, mensagem = '') {
  let d = somenteDigitos(telefone);
  if (!d) return null;
  if (d.length === 10 || d.length === 11) d = `55${d}`;
  const texto = mensagem ? `?text=${encodeURIComponent(mensagem)}` : '';
  return `https://wa.me/${d}${texto}`;
}

function formatarQuantidade(valor) {
  const n = Number(valor);
  if (Number.isNaN(n)) return String(valor ?? '');
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function formatarDataHora(valor) {
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return '—';
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* Usa dias_para_vencer (calculado pelo banco) para evitar deslocamentos de fuso
   na conversão da coluna DATE para JSON. */
function dataPorDiasRestantes(dias) {
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  hoje.setDate(hoje.getDate() + Number(dias));
  return hoje.toLocaleDateString('pt-BR');
}

function hojeISO() {
  const d = new Date();
  const mes = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mes}-${dia}`;
}

/* ---------- Ícones (SVG simples, inline) ---------- */

const ICONES = {
  coracao: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.050 3 5.5l7 7Z"/>',
  local: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  relogio: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  whatsapp: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.5 9.5c0 2.5 2.5 5 5 5l1-1.5-2-1-1 .8a4 4 0 0 1-2.3-2.3l.8-1-1-2Z"/>',
  casa: '<path d="M12 2.5 1.5 11.2l1.3 1.6L4 11.8V21h6v-6h4v6h6v-9.2l1.2 1 1.3-1.6Z"/>',
  alerta: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  atualizar: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
};

function icone(nome, extraClasse = '') {
  return `<svg class="icone ${extraClasse}" viewBox="0 0 24 24" aria-hidden="true">${ICONES[nome] || ''}</svg>`;
}

/* ---------- Interface ---------- */

function mostrarToast(mensagem, tipo = 'info') {
  let area = document.querySelector('.toast-area');
  if (!area) {
    area = document.createElement('div');
    area.className = 'toast-area';
    area.setAttribute('role', 'status');
    area.setAttribute('aria-live', 'polite');
    document.body.appendChild(area);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${tipo}`;
  toast.textContent = mensagem;
  area.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('saindo');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
    setTimeout(() => toast.remove(), 400);
  }, 4200);
}

function definirCarregando(botao, carregando) {
  if (!botao) return;
  botao.disabled = carregando;
  botao.classList.toggle('carregando', carregando);
  botao.setAttribute('aria-busy', carregando ? 'true' : 'false');
}

function definirAlerta(elemento, mensagem, tipo = 'erro') {
  if (!elemento) return;
  elemento.className = `alerta-form ${tipo}`;
  elemento.textContent = mensagem || '';
}

function marcarErroCampo(input, mensagem) {
  const erro = document.getElementById(`${input.id}-erro`);
  if (mensagem) {
    input.setAttribute('aria-invalid', 'true');
    if (erro) erro.textContent = mensagem;
  } else {
    input.removeAttribute('aria-invalid');
    if (erro) erro.textContent = '';
  }
}

function renderEstado(container, { tipo = 'vazio', mensagem, aoTentarNovamente } = {}) {
  const classe = tipo === 'erro' ? 'estado estado-erro' : 'estado';
  container.innerHTML = `
    <div class="${classe}" ${tipo === 'erro' ? 'role="alert"' : ''}>
      <p>${escapeHtml(mensagem)}</p>
      ${aoTentarNovamente ? '<button type="button" class="btn btn-fantasma btn-pequeno" data-tentar>Tentar novamente</button>' : ''}
    </div>`;
  if (aoTentarNovamente) {
    container.querySelector('[data-tentar]').addEventListener('click', aoTentarNovamente);
  }
}

function renderEsqueletos(container, quantidade = 3) {
  container.innerHTML = Array.from({ length: quantidade }, () => '<div class="esqueleto" aria-hidden="true"></div>').join('');
  container.setAttribute('aria-busy', 'true');
}