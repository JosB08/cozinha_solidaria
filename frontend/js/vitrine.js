/* =========================================================
   vitrine.js — página pública (index.html)
   Rotas: GET /cozinhas?busca=  GET /insumos  GET /necessidades  POST /doacoes
   ========================================================= */

const LIMITE_CHIPS = 10;

const el = {
  necessidades: document.getElementById('necessidades-conteudo'),
  cozinhas: document.getElementById('cozinhas-conteudo'),
  busca: document.getElementById('campo-busca'),
  form: document.getElementById('form-doacao'),
  nome: document.getElementById('doador-nome'),
  telefone: document.getElementById('doador-telefone'),
  cozinha: document.getElementById('doacao-cozinha'),
  insumo: document.getElementById('doacao-insumo'),
  quantidade: document.getElementById('doacao-quantidade'),
  unidade: document.getElementById('doacao-unidade'),
  alerta: document.getElementById('doacao-alerta'),
  btnRegistrar: document.getElementById('btn-registrar-doacao'),
  btnCadastrar: document.getElementById('btn-cadastrar-cozinha'),
  modalCadastro: document.getElementById('modal-cadastro'),
  cartaoDoar: document.getElementById('doar'),
};

let insumosCache = [];
let ultimaBusca = 0;

/* ---------- Cozinhas ---------- */

function cartaoCozinha(cozinha, indice) {
  const link = linkWhatsApp(
    cozinha.telefone_whatsapp,
    `Olá, ${cozinha.nome}! Vi a cozinha no site Cozinha Solidária e gostaria de ajudar.`
  );
  const local = [cozinha.bairro, cozinha.cidade].filter(Boolean).join(', ');

  const botao = link
    ? `<a class="btn btn-primario btn-whatsapp" href="${link}" target="_blank" rel="noopener noreferrer"
          aria-label="Falar no WhatsApp com ${escapeHtml(cozinha.nome)} (abre em nova aba)">
         ${icone('whatsapp')} Falar no WhatsApp
       </a>`
    : '<span class="mensagem-suave">WhatsApp não informado</span>';

  return `
    <li class="cartao-cozinha" style="animation-delay:${Math.min(indice, 8) * 50}ms">
      <div class="cartao-cozinha-info">
        <div class="avatar-cozinha">${icone('casa')}</div>
        <div>
          <h3>${escapeHtml(cozinha.nome)}</h3>
          ${local ? `<p class="meta">${icone('local')}<span>${escapeHtml(local)}</span></p>` : ''}
          ${cozinha.dias_horarios ? `<p class="meta">${icone('relogio')}<span>${escapeHtml(cozinha.dias_horarios)}</span></p>` : ''}
        </div>
      </div>
      <div class="cartao-cozinha-acao">${botao}</div>
    </li>`;
}

async function carregarCozinhas(busca = '') {
  const idBusca = ++ultimaBusca;
  renderEsqueletos(el.cozinhas, 3);

  try {
    const query = busca ? `?busca=${encodeURIComponent(busca)}` : '';
    const cozinhas = await apiRequest(`/cozinhas${query}`);
    if (idBusca !== ultimaBusca) return;

    el.cozinhas.removeAttribute('aria-busy');

    if (!cozinhas || cozinhas.length === 0) {
      renderEstado(el.cozinhas, {
        mensagem: busca
          ? `Nenhuma cozinha encontrada para "${busca}". Tente outro bairro ou cidade.`
          : 'Ainda não há cozinhas cadastradas.',
      });
      return;
    }

    el.cozinhas.innerHTML = `<ul class="lista-cozinhas">${cozinhas.map(cartaoCozinha).join('')}</ul>`;
  } catch (erro) {
    if (idBusca !== ultimaBusca) return;
    el.cozinhas.removeAttribute('aria-busy');
    renderEstado(el.cozinhas, {
      tipo: 'erro',
      mensagem: erro.message,
      aoTentarNovamente: () => carregarCozinhas(el.busca.value.trim()),
    });
  }
}

let temporizadorBusca;
el.busca.addEventListener('input', () => {
  clearTimeout(temporizadorBusca);
  temporizadorBusca = setTimeout(() => carregarCozinhas(el.busca.value.trim()), 350);
});

/* ---------- Opções do formulário ---------- */

async function carregarOpcoesCozinhas() {
  try {
    const cozinhas = await apiRequest('/cozinhas');
    if (!cozinhas || cozinhas.length === 0) {
      el.cozinha.innerHTML = '<option value="">Nenhuma cozinha disponível</option>';
      return;
    }
    el.cozinha.innerHTML =
      '<option value="">Selecione uma cozinha</option>' +
      cozinhas
        .map((c) => {
          const local = [c.bairro, c.cidade].filter(Boolean).join(', ');
          return `<option value="${c.id}">${escapeHtml(c.nome)}${local ? ` — ${escapeHtml(local)}` : ''}</option>`;
        })
        .join('');
  } catch {
    el.cozinha.innerHTML = '<option value="">Não foi possível carregar as cozinhas</option>';
  }
}

async function carregarInsumos() {
  try {
    insumosCache = (await apiRequest('/insumos')) || [];
    if (insumosCache.length === 0) {
      el.insumo.innerHTML = '<option value="">Nenhum item disponível</option>';
      return;
    }
    el.insumo.innerHTML =
      '<option value="">Selecione um item</option>' +
      insumosCache
        .map((i) => `<option value="${i.id}">${escapeHtml(i.nome)}${i.unidade ? ` (${escapeHtml(i.unidade)})` : ''}</option>`)
        .join('');
  } catch {
    el.insumo.innerHTML = '<option value="">Não foi possível carregar os itens</option>';
  }
}

function atualizarUnidade() {
  const insumo = insumosCache.find((i) => String(i.id) === el.insumo.value);
  el.unidade.textContent = insumo && insumo.unidade ? `(em ${insumo.unidade})` : '';
}

el.insumo.addEventListener('change', atualizarUnidade);

/* ---------- Necessidades urgentes ---------- */

function chipNecessidade(n) {
  const saldo = Number(n.saldo_atual);
  const classe = saldo <= 0 ? 'chip-zerado' : 'chip-baixo';
  const situacao = saldo <= 0 ? 'sem estoque' : `restam ${formatarQuantidade(saldo)} ${n.unidade || ''}`.trim();
  return `
    <li>
      <button type="button" class="chip ${classe}" data-cozinha="${n.cozinha_id}" data-insumo="${n.insumo_id}"
              aria-label="Doar ${escapeHtml(n.insumo_nome)} para ${escapeHtml(n.cozinha_nome)}, ${escapeHtml(situacao)}">
        ${escapeHtml(n.insumo_nome)}
        <small>· ${escapeHtml(n.cozinha_nome)} (${escapeHtml(situacao)})</small>
      </button>
    </li>`;
}

function renderNecessidades(lista, expandido = false) {
  const visiveis = expandido ? lista : lista.slice(0, LIMITE_CHIPS);
  const restante = lista.length - visiveis.length;

  el.necessidades.innerHTML = `
    <ul class="chips">${visiveis.map(chipNecessidade).join('')}</ul>
    ${restante > 0 ? `<button type="button" class="link-botao" data-ver-todas style="margin-top:12px">Ver todas (${lista.length})</button>` : ''}`;

  const verTodas = el.necessidades.querySelector('[data-ver-todas]');
  if (verTodas) verTodas.addEventListener('click', () => renderNecessidades(lista, true));
}

async function carregarNecessidades() {
  try {
    const lista = (await apiRequest('/necessidades')) || [];
    if (lista.length === 0) {
      el.necessidades.innerHTML = '<p class="mensagem-suave">No momento, nenhuma cozinha está com estoque baixo. Obrigado a todos que doaram!</p>';
      return;
    }
    renderNecessidades(lista);
  } catch (erro) {
    el.necessidades.innerHTML = `<p class="mensagem-suave">${escapeHtml(erro.message)}</p>`;
  }
}

el.necessidades.addEventListener('click', (evento) => {
  const chip = evento.target.closest('.chip');
  if (!chip) return;
  el.cozinha.value = chip.dataset.cozinha;
  el.insumo.value = chip.dataset.insumo;
  atualizarUnidade();
  marcarErroCampo(el.cozinha, '');
  marcarErroCampo(el.insumo, '');
  irParaFormulario(el.quantidade);
});

/* ---------- Formulário de doação ---------- */

function irParaFormulario(focar = el.nome) {
  el.cartaoDoar.scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(() => focar.focus({ preventScroll: true }), 400);
}

document.getElementById('btn-quero-doar').addEventListener('click', (evento) => {
  evento.preventDefault();
  irParaFormulario();
});

function validarFormulario() {
  const nome = el.nome.value.trim();
  const telefone = somenteDigitos(el.telefone.value);
  const quantidade = Number(el.quantidade.value);
  let primeiroInvalido = null;

  const regras = [
    [el.nome, nome.length < 2 ? 'Informe seu nome.' : ''],
    [el.telefone, telefone.length < 10 || telefone.length > 13 ? 'Informe um telefone válido com DDD.' : ''],
    [el.cozinha, !el.cozinha.value ? 'Selecione a cozinha que receberá a doação.' : ''],
    [el.insumo, !el.insumo.value ? 'Selecione o item que você vai doar.' : ''],
    [
      el.quantidade,
      !el.quantidade.value || Number.isNaN(quantidade) || quantidade <= 0 ? 'Informe uma quantidade maior que zero.' : '',
    ],
  ];

  regras.forEach(([campo, mensagem]) => {
    marcarErroCampo(campo, mensagem);
    if (mensagem && !primeiroInvalido) primeiroInvalido = campo;
  });

  return primeiroInvalido;
}

[el.nome, el.telefone, el.cozinha, el.insumo, el.quantidade].forEach((campo) => {
  campo.addEventListener('input', () => marcarErroCampo(campo, ''));
  campo.addEventListener('change', () => marcarErroCampo(campo, ''));
});

el.form.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  definirAlerta(el.alerta, '');

  const invalido = validarFormulario();
  if (invalido) {
    invalido.focus();
    return;
  }

  const corpo = {
    cozinha_id: Number(el.cozinha.value),
    insumo_id: Number(el.insumo.value),
    doador_nome: el.nome.value.trim(),
    doador_telefone: somenteDigitos(el.telefone.value),
    quantidade: Number(el.quantidade.value),
  };

  definirCarregando(el.btnRegistrar, true);
  try {
    const resposta = await apiRequest('/doacoes', { method: 'POST', body: corpo });
    const mensagem = (resposta && resposta.mensagem) || 'Doação registrada com sucesso!';
    definirAlerta(el.alerta, `${mensagem} A cozinha entrará em contato para combinar a entrega.`, 'sucesso');
    mostrarToast(mensagem, 'sucesso');
    el.insumo.value = '';
    el.quantidade.value = '';
    atualizarUnidade();
  } catch (erro) {
    definirAlerta(el.alerta, erro.message, 'erro');
  } finally {
    definirCarregando(el.btnRegistrar, false);
  }
});

/* ---------- Cadastrar Cozinha (rota ainda inexistente no backend) ---------- */

el.btnCadastrar.addEventListener('click', () => el.modalCadastro.showModal());

el.modalCadastro.addEventListener('click', (evento) => {
  if (evento.target === el.modalCadastro || evento.target.closest('[data-fechar]')) {
    el.modalCadastro.close();
  }
});

/* ---------- Início ---------- */

carregarNecessidades();
carregarCozinhas();
carregarOpcoesCozinhas();
carregarInsumos();