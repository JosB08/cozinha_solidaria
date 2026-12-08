/* =========================================================
   login.js — login do gestor (login.html)
   Rota: POST /login  { email, senha } -> { token, cozinha }
   ========================================================= */

if (getToken()) {
  window.location.replace('painel.html');
}

const formLogin = document.getElementById('form-login');
const campoEmail = document.getElementById('login-email');
const campoSenha = document.getElementById('login-senha');
const alertaLogin = document.getElementById('login-alerta');
const btnEntrar = document.getElementById('btn-entrar');

const parametros = new URLSearchParams(window.location.search);
if (parametros.get('sessao') === 'expirada') {
  definirAlerta(alertaLogin, 'Sua sessão expirou. Faça login novamente para continuar.', 'info');
  history.replaceState(null, '', 'login.html');
}

[campoEmail, campoSenha].forEach((campo) => {
  campo.addEventListener('input', () => marcarErroCampo(campo, ''));
});

formLogin.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  definirAlerta(alertaLogin, '');

  const email = campoEmail.value.trim();
  const senha = campoSenha.value;

  const erroEmail = !email ? 'Informe seu e-mail.' : !campoEmail.checkValidity() ? 'Informe um e-mail válido.' : '';
  const erroSenha = !senha ? 'Informe sua senha.' : '';
  marcarErroCampo(campoEmail, erroEmail);
  marcarErroCampo(campoSenha, erroSenha);

  if (erroEmail || erroSenha) {
    (erroEmail ? campoEmail : campoSenha).focus();
    return;
  }

  definirCarregando(btnEntrar, true);
  try {
    const resposta = await apiRequest('/login', { method: 'POST', body: { email, senha } });
    if (!resposta || !resposta.token) {
      throw new Error('Resposta inesperada do servidor. Tente novamente.');
    }
    salvarSessao(resposta.token, resposta.cozinha);
    window.location.href = 'painel.html';
  } catch (erro) {
    definirAlerta(alertaLogin, erro.message, 'erro');
    campoSenha.value = '';
    campoSenha.focus();
    definirCarregando(btnEntrar, false);
  }
});