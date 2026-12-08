/* =========================================================
   painel.js — painel do gestor (painel.html)
   Rotas privadas (Authorization: Bearer <token>):
     GET   /minhas-doacoes
     PATCH /doacoes/:id/receber   { data_validade }
     PATCH /doacoes/:id/cancelar
     GET   /meu-estoque
     POST  /estoque/baixa         { lote_id, quantidade_usada }
   ========================================================= */

if (!getToken()) {
  window.location.replace('login.html');
}

const cozinhaLogada = getCozinhaLogada();

const p = {
  topoCozinha: document.getElementById('topo-cozinha'),
  titulo: document.getElementById('painel-titulo'),
  subtitulo: document.getElementById('painel-subtitulo'),
  doacoes: document.getElementById('doacoes-conteudo'),
  estoque: document.getElementById('estoque-conteudo'),
  contadorDoacoes: document.getElementById('contador-doacoes'),
  contadorEstoque: document.getElementById('contador-estoque'),

  modalReceber: document.getElementById('modal-receber'),
  formReceber: document.getElementById('form-receber'),
  receberResumo: document.getElementById('receber-resumo'),
  receberValidade: document.getElementById('receber-validade'),
  receberAlerta: document.getElementById('receber-alerta'),
  btnReceber: document.getElementById('btn-confirmar-receber'),

  modalCancelar: document.getElementById('modal-cancelar'),
  cancelarResumo: document.getElementById('cancelar-resumo'),
  cancelarAlerta: document.getElementById('cancelar-alerta'),
  btnCancelar: document.getElementById('btn-confirmar-cancelar'),

  modalBaixa: document.getElementById('modal-baixa'),
  formBaixa: document.getElementById('form-baixa'),
  baixaResumo: document.getElementById('baixa-resumo'),
  baixaQuantidade: document.getElementById('baixa-quantidade'),
  baixaUnidade: document.getElementById('baixa-unidade'),
  baixaAlerta: document.getElementById('baixa-alerta'),
  btnBaixa: document.getElementById('btn-confirmar-baixa'),
};

let doacoesCache = [];
let estoqueCache = [];
let doacaoSelecionada = null;
let loteSelecionado = null;

/* ---------- Cabeçalho ---------- */

if (cozinhaLogada) {
  p.titulo.textContent = cozinhaLogada.nome || 'Painel do Gestor';
  p.topoCozinha.textContent = cozinhaLogada.bairro ? `Bairro ${cozinhaLogada.bairro}` : '';
}

document.getElementById('btn-sair').addEventListener('click', () => {
  limparSessao();
  window.location.href = 'login.html';
});

/* ---------- Abas ---------- */

const abas = Array.from(document.querySelectorAll('[role="tab"]'));

function ativarAba(aba, focar = false) {
  abas.forEach((item) => {
    const ativa = item === aba;
    item.setAttribute('aria-selected', String(ativa));
    item.tabIndex = ativa ? 0 : -1;
    document.getElementById(item.getAttribute('aria-controls')).hidden = !ativa;
  });
  if (focar) aba.focus();
}

abas.forEach((aba, indice) => {
  aba.addEventListener('click', () => ativarAba(aba));
  aba.addEventListener('keydown', (evento) => {
    if (evento.key !== 'ArrowRight' && evento.key !== 'ArrowLeft') return;
    evento.preventDefault();
    const passo = evento.key === 'ArrowRight' ? 1 : -1;
    ativarAba(abas[(indice + passo + abas.length) % abas.length], true);
  });
});

/* ---------- Doações ---------- */

function cartaoDoacao(d, indice) {
  const link = linkWhatsApp(d.doador_telefone, `Olá, ${d.doador_nome}! Aqui é da ${cozinhaLogada?.nome || 'cozinha solidária'}, sobre a sua doação de ${d.insumo_nome}.`);
  const telefone = escapeHtml(formatarTelefone(d.doador_telefone));
  const status = String(d.status || '').toUpperCase();

  return `
    <li class="cartao-doacao" style="animation-delay:${Math.min(indice, 8) * 50}ms">
      <div class="cartao-doacao-topo">
        <div>
          <h3>${escapeHtml(d.insumo_nome)}</h3>
          <p class="quantidade-destaque">${formatarQuantidade(d.quantidade)}<small>${escapeHtml(d.unidade || '')}</small></p>
        </div>
        <span class="selo ${status === 'PENDENTE' ? 'selo-pendente' : 'selo-ok'}">${escapeHtml(d.status)}</span>
      </div>
      <dl class="dados-doacao">
        <dt>Doador</dt>
        <dd>${escapeHtml(d.doador_nome)}</dd>
        <dt>Telefone</dt>
        <dd>${link ? `<a href="${link}" target="_blank" rel="noopener noreferrer">${telefone}</a>` : telefone}</dd>
        <dt>Registrada em</dt>
        <dd>${escapeHtml(formatarDataHora(d.criado_em))}</dd>
      </dl>
      <div class="cartao-doacao-acoes">
        <button type="button" class="btn btn-primario btn-pequeno" data-receber="${d.id}">Confirmar Recebimento</button>
        <button type="button" class="btn btn-perigo btn-pequeno" data-cancelar="${d.id}">Cancelar</button>
      </div>
    </li>`;
}

async function carregarDoacoes() {
  renderEsqueletos(p.doacoes, 2);
  try {
    doacoesCache = (await apiRequest('/minhas-doacoes', { auth: true })) || [];
    p.doacoes.removeAttribute('aria-busy');
    p.contadorDoacoes.textContent = doacoesCache.length;

    if (doacoesCache.length === 0) {
      renderEstado(p.doacoes, { mensagem: 'Nenhuma doação pendente no momento.' });
      return;
    }
    p.doacoes.innerHTML = `<ul class="lista-doacoes">${doacoesCache.map(cartaoDoacao).join('')}</ul>`;
  } catch (erro) {
    if (erro.status === 401) return;
    p.doacoes.removeAttribute('aria-busy');
    renderEstado(p.doacoes, { tipo: 'erro', mensagem: erro.message, aoTentarNovamente: carregarDoacoes });
  }
}

function resumoDoacao(d) {
  return `<strong>${formatarQuantidade(d.quantidade)} ${escapeHtml(d.unidade || '')} de ${escapeHtml(d.insumo_nome)}</strong>Doado por ${escapeHtml(d.doador_nome)}`;
}

p.doacoes.addEventListener('click', (evento) => {
  const btnReceber = evento.target.closest('[data-receber]');
  const btnCancelar = evento.target.closest('[data-cancelar]');

  if (btnReceber) {
    doacaoSelecionada = doacoesCache.find((d) => String(d.id) === btnReceber.dataset.receber);
    if (!doacaoSelecionada) return;
    p.receberResumo.innerHTML = resumoDoacao(doacaoSelecionada);
    p.receberValidade.value = '';
    p.receberValidade.min = hojeISO();
    marcarErroCampo(p.receberValidade, '');
    definirAlerta(p.receberAlerta, '');
    p.modalReceber.showModal();
    p.receberValidade.focus();
  }

  if (btnCancelar) {
    doacaoSelecionada = doacoesCache.find((d) => String(d.id) === btnCancelar.dataset.cancelar);
    if (!doacaoSelecionada) return;
    p.cancelarResumo.innerHTML = resumoDoacao(doacaoSelecionada);
    definirAlerta(p.cancelarAlerta, '');
    p.modalCancelar.showModal();
  }
});

p.receberValidade.addEventListener('input', () => marcarErroCampo(p.receberValidade, ''));

p.formReceber.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  definirAlerta(p.receberAlerta, '');

  const data = p.receberValidade.value;
  if (!data || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    marcarErroCampo(p.receberValidade, 'Informe a data de validade do alimento.');
    p.receberValidade.focus();
    return;
  }
  if (data < hojeISO()) {
    marcarErroCampo(p.receberValidade, 'Esta data já passou. Alimentos vencidos não devem entrar no estoque.');
    p.receberValidade.focus();
    return;
  }

  definirCarregando(p.btnReceber, true);
  try {
    const resposta = await apiRequest(`/doacoes/${doacaoSelecionada.id}/receber`, {
      method: 'PATCH',
      body: { data_validade: data },
      auth: true,
    });
    p.modalReceber.close();
    mostrarToast((resposta && resposta.mensagem) || 'Recebimento confirmado e estoque atualizado.', 'sucesso');
    carregarDoacoes();
    carregarEstoque();
  } catch (erro) {
    if (erro.status !== 401) definirAlerta(p.receberAlerta, erro.message, 'erro');
  } finally {
    definirCarregando(p.btnReceber, false);
  }
});

p.btnCancelar.addEventListener('click', async () => {
  if (!doacaoSelecionada) return;
  definirAlerta(p.cancelarAlerta, '');
  definirCarregando(p.btnCancelar, true);
  try {
    const resposta = await apiRequest(`/doacoes/${doacaoSelecionada.id}/cancelar`, { method: 'PATCH', auth: true });
    p.modalCancelar.close();
    mostrarToast((resposta && resposta.mensagem) || 'Doação cancelada.', 'sucesso');
    carregarDoacoes();
  } catch (erro) {
    if (erro.status !== 401) definirAlerta(p.cancelarAlerta, erro.message, 'erro');
  } finally {
    definirCarregando(p.btnCancelar, false);
  }
});

/* ---------- Estoque ---------- */

function situacaoValidade(dias) {
  const n = Number(dias);
  if (n < 0) return { classe: 'selo-vencido', linha: 'linha-urgente', texto: `Vencido há ${Math.abs(n)} ${Math.abs(n) === 1 ? 'dia' : 'dias'}` };
  if (n === 0) return { classe: 'selo-urgente', linha: 'linha-urgente', texto: 'Vence hoje' };
  if (n <= 3) return { classe: 'selo-urgente', linha: 'linha-urgente', texto: `${n} ${n === 1 ? 'dia' : 'dias'}` };
  if (n <= 7) return { classe: 'selo-atencao', linha: 'linha-atencao', texto: `${n} dias` };
  return { classe: 'selo-ok', linha: '', texto: `${n} dias` };
}

function linhaEstoque(lote) {
  const s = situacaoValidade(lote.dias_para_vencer);
  return `
    <tr class="${s.linha}">
      <td class="celula-insumo"><span class="insumo-nome">${escapeHtml(lote.insumo_nome)}</span></td>
      <td data-label="Quantidade" class="num">${formatarQuantidade(lote.quantidade)}</td>
      <td data-label="Unidade">${escapeHtml(lote.unidade || '—')}</td>
      <td data-label="Validade">${dataPorDiasRestantes(lote.dias_para_vencer)}</td>
      <td data-label="Para vencer"><span class="selo ${s.classe}">${s.texto}</span></td>
      <td class="celula-acao"><button type="button" class="btn btn-secundario btn-pequeno" data-baixa="${lote.lote_id}">Dar Baixa</button></td>
    </tr>`;
}

async function carregarEstoque() {
  renderEsqueletos(p.estoque, 3);
  try {
    const lotes = (await apiRequest('/meu-estoque', { auth: true })) || [];
    estoqueCache = [...lotes].sort((a, b) => Number(a.dias_para_vencer) - Number(b.dias_para_vencer));
    p.estoque.removeAttribute('aria-busy');
    p.contadorEstoque.textContent = estoqueCache.length;

    if (estoqueCache.length === 0) {
      renderEstado(p.estoque, { mensagem: 'O estoque está vazio. Os lotes aparecem aqui após confirmar o recebimento de doações.' });
      return;
    }

    p.estoque.innerHTML = `
      <div class="tabela-wrap">
        <table class="tabela-estoque">
          <caption class="sr-only">Lotes em estoque, ordenados pela data de validade</caption>
          <thead>
            <tr>
              <th scope="col">Insumo</th>
              <th scope="col">Quantidade</th>
              <th scope="col">Unidade</th>
              <th scope="col">Validade</th>
              <th scope="col">Dias para vencer</th>
              <th scope="col"><span class="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>${estoqueCache.map(linhaEstoque).join('')}</tbody>
        </table>
      </div>`;
  } catch (erro) {
    if (erro.status === 401) return;
    p.estoque.removeAttribute('aria-busy');
    renderEstado(p.estoque, { tipo: 'erro', mensagem: erro.message, aoTentarNovamente: carregarEstoque });
  }
}

p.estoque.addEventListener('click', (evento) => {
  const botao = evento.target.closest('[data-baixa]');
  if (!botao) return;
  loteSelecionado = estoqueCache.find((l) => String(l.lote_id) === botao.dataset.baixa);
  if (!loteSelecionado) return;

  const disponivel = Number(loteSelecionado.quantidade);
  p.baixaResumo.innerHTML = `<strong>${escapeHtml(loteSelecionado.insumo_nome)}</strong>Disponível neste lote: ${formatarQuantidade(disponivel)} ${escapeHtml(loteSelecionado.unidade || '')} · validade ${dataPorDiasRestantes(loteSelecionado.dias_para_vencer)}`;
  p.baixaUnidade.textContent = loteSelecionado.unidade ? `(em ${loteSelecionado.unidade})` : '';
  p.baixaQuantidade.value = '';
  p.baixaQuantidade.max = String(disponivel);
  marcarErroCampo(p.baixaQuantidade, '');
  definirAlerta(p.baixaAlerta, '');
  p.modalBaixa.showModal();
  p.baixaQuantidade.focus();
});

p.baixaQuantidade.addEventListener('input', () => marcarErroCampo(p.baixaQuantidade, ''));

p.formBaixa.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  definirAlerta(p.baixaAlerta, '');

  const quantidade = Number(p.baixaQuantidade.value);
  const disponivel = Number(loteSelecionado.quantidade);

  let erro = '';
  if (!p.baixaQuantidade.value || Number.isNaN(quantidade) || quantidade <= 0) {
    erro = 'Informe uma quantidade maior que zero.';
  } else if (quantidade > disponivel) {
    erro = `A quantidade não pode ser maior que a disponível (${formatarQuantidade(disponivel)}).`;
  }
  if (erro) {
    marcarErroCampo(p.baixaQuantidade, erro);
    p.baixaQuantidade.focus();
    return;
  }

  definirCarregando(p.btnBaixa, true);
  try {
    const resposta = await apiRequest('/estoque/baixa', {
      method: 'POST',
      body: { lote_id: Number(loteSelecionado.lote_id), quantidade_usada: quantidade },
      auth: true,
    });
    p.modalBaixa.close();
    mostrarToast((resposta && resposta.mensagem) || 'Baixa registrada com sucesso.', 'sucesso');
    carregarEstoque();
  } catch (falha) {
    if (falha.status !== 401) definirAlerta(p.baixaAlerta, falha.message, 'erro');
  } finally {
    definirCarregando(p.btnBaixa, false);
  }
});

/* ---------- Modais: fechar ---------- */

[p.modalReceber, p.modalCancelar, p.modalBaixa].forEach((modal) => {
  modal.addEventListener('click', (evento) => {
    if (evento.target === modal || evento.target.closest('[data-fechar]')) modal.close();
  });
});

/* ---------- Início ---------- */

document.getElementById('btn-atualizar-doacoes').addEventListener('click', carregarDoacoes);
document.getElementById('btn-atualizar-estoque').addEventListener('click', carregarEstoque);

carregarDoacoes();
carregarEstoque();