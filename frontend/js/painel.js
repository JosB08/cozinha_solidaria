// Painel do Gestor

if (!getToken()) {
  window.location.replace('login.html');
}

const cozinhaLogada = getCozinhaLogada();

const el = {
  topoCozinha: document.getElementById('topo-cozinha'),
  titulo: document.getElementById('painel-titulo'),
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

let listaDoacoes = [];
let listaEstoque = [];
let doacaoAtual = null;
let loteAtual = null;

if (cozinhaLogada) {
  if (el.titulo) el.titulo.textContent = cozinhaLogada.nome || 'Painel do Gestor';
  if (el.topoCozinha) el.topoCozinha.textContent = cozinhaLogada.bairro ? `Bairro ${cozinhaLogada.bairro}` : '';
}

const btnSair = document.getElementById('btn-sair');
if (btnSair) {
  btnSair.addEventListener('click', () => {
    limparSessao();
    window.location.href = 'login.html';
  });
}

const abas = Array.from(document.querySelectorAll('[role="tab"]'));

function ativarAba(abaSelecionada) {
  abas.forEach((aba) => {
    const ativa = aba === abaSelecionada;
    aba.setAttribute('aria-selected', String(ativa));
    aba.tabIndex = ativa ? 0 : -1;
    const painelId = aba.getAttribute('aria-controls');
    const painel = document.getElementById(painelId);
    if (painel) painel.hidden = !ativa;
  });
}

abas.forEach((aba) => {
  aba.addEventListener('click', () => ativarAba(aba));
});

function montarCardDoacao(d) {
  const linkWpp = linkWhatsApp(
    d.doador_telefone,
    `Olá, ${d.doador_nome}! Aqui é da ${cozinhaLogada?.nome || 'cozinha solidária'}, sobre sua doação de ${d.insumo_nome}.`
  );
  const telFormatado = escapeHtml(formatarTelefone(d.doador_telefone));

  return `
    <li class="cartao-doacao">
      <div class="cartao-doacao-topo">
        <div>
          <h3>${escapeHtml(d.insumo_nome)}</h3>
          <p class="quantidade-destaque">${formatarQuantidade(d.quantidade)} <small>${escapeHtml(d.unidade || '')}</small></p>
        </div>
        <span class="selo selo-pendente">PENDENTE</span>
      </div>
      <dl class="dados-doacao">
        <dt>Doador</dt>
        <dd>${escapeHtml(d.doador_nome)}</dd>
        <dt>Telefone</dt>
        <dd>${linkWpp ? `<a href="${linkWpp}" target="_blank" rel="noopener noreferrer">${telFormatado}</a>` : telFormatado}</dd>
        <dt>Registrada em</dt>
        <dd>${escapeHtml(formatarDataHora(d.criado_em))}</dd>
      </dl>
      <div class="cartao-doacao-acoes">
        <button type="button" class="btn btn-primario btn-pequeno" data-receber="${d.id}">Confirmar Recebimento</button>
        <button type="button" class="btn btn-perigo btn-pequeno" data-cancelar="${d.id}">Cancelar</button>
      </div>
    </li>
  `;
}

async function carregarDoacoes() {
  if (!el.doacoes) return;
  renderEsqueletos(el.doacoes, 2);

  try {
    listaDoacoes = (await apiRequest('/minhas-doacoes', { auth: true })) || [];
    el.doacoes.removeAttribute('aria-busy');
    if (el.contadorDoacoes) el.contadorDoacoes.textContent = listaDoacoes.length;

    if (listaDoacoes.length === 0) {
      renderEstado(el.doacoes, { mensagem: 'Nenhuma doação pendente no momento.' });
      return;
    }

    el.doacoes.innerHTML = `<ul class="lista-doacoes">${listaDoacoes.map(montarCardDoacao).join('')}</ul>`;
  } catch (erro) {
    if (erro.status === 401) return;
    el.doacoes.removeAttribute('aria-busy');
    renderEstado(el.doacoes, { tipo: 'erro', mensagem: erro.message, aoTentarNovamente: carregarDoacoes });
  }
}
if (el.doacoes) {
  el.doacoes.addEventListener('click', (evento) => {
    const btnReceber = evento.target.closest('[data-receber]');
    const btnCancelar = evento.target.closest('[data-cancelar]');

    if (btnReceber) {
      doacaoAtual = listaDoacoes.find((d) => String(d.id) === btnReceber.dataset.receber);
      if (!doacaoAtual) return;

      el.receberResumo.innerHTML = `<strong>${formatarQuantidade(doacaoAtual.quantidade)} ${escapeHtml(doacaoAtual.unidade || '')} de ${escapeHtml(doacaoAtual.insumo_nome)}</strong> — Doador: ${escapeHtml(doacaoAtual.doador_nome)}`;
      el.receberValidade.value = '';
      el.receberValidade.min = hojeISO();
      marcarErroCampo(el.receberValidade, '');
      definirAlerta(el.receberAlerta, '');

      let boxExtra = document.getElementById('lotes-extras-box');
      if (!boxExtra) {
        boxExtra = document.createElement('div');
        boxExtra.id = 'lotes-extras-box';
        boxExtra.style.marginTop = '12px';
        el.receberValidade.parentElement.appendChild(boxExtra);
      }

      boxExtra.innerHTML = `
        <div id="lista-lotes-extras" style="display:grid; gap:8px; margin-bottom:8px;"></div>
        <button type="button" id="btn-add-lote-extra" class="btn btn-fantasma btn-pequeno">+ Dividir em outra validade</button>
      `;

      document.getElementById('btn-add-lote-extra').onclick = () => {
        const lista = document.getElementById('lista-lotes-extras');
        const linha = document.createElement('div');
        linha.className = 'lote-extra-item';
        linha.style.cssText = 'display:flex; gap:8px; align-items:center; background:#f8fafc; padding:8px; border-radius:8px; border:1px solid #cbd5e1;';
        linha.innerHTML = `
          <input type="number" step="0.01" min="0.01" class="extra-qtd" placeholder="Qtd (${escapeHtml(doacaoAtual.unidade || '')})" style="width:110px; padding:6px;" required />
          <input type="date" class="extra-data" min="${hojeISO()}" style="padding:6px;" required />
          <button type="button" class="btn btn-perigo btn-pequeno" onclick="this.parentElement.remove()">✕</button>
        `;
        lista.appendChild(linha);
      };

      el.modalReceber.showModal();
    }

    if (btnCancelar) {
      doacaoAtual = listaDoacoes.find((d) => String(d.id) === btnCancelar.dataset.cancelar);
      if (!doacaoAtual) return;
      el.cancelarResumo.innerHTML = `<strong>${formatarQuantidade(doacaoAtual.quantidade)} ${escapeHtml(doacaoAtual.unidade || '')} de ${escapeHtml(doacaoAtual.insumo_nome)}</strong> — Doador: ${escapeHtml(doacaoAtual.doador_nome)}`;
      definirAlerta(el.cancelarAlerta, '');
      el.modalCancelar.showModal();
    }
  });
}

if (el.formReceber) {
  el.formReceber.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    definirAlerta(el.receberAlerta, '');

    const dataPrincipal = el.receberValidade.value;
    if (!dataPrincipal) {
      marcarErroCampo(el.receberValidade, 'Informe a data de validade.');
      return;
    }

    const extras = Array.from(document.querySelectorAll('.lote-extra-item'));
    const totalDoado = Number(doacaoAtual.quantidade);
    let payload = { data_validade: dataPrincipal };

    if (extras.length > 0) {
      let somaExtras = 0;
      const lotesDivididos = [];

      for (const item of extras) {
        const q = Number(item.querySelector('.extra-qtd').value);
        const d = item.querySelector('.extra-data').value;
        if (!d || q <= 0) {
          definirAlerta(el.receberAlerta, 'Preencha quantidade e data válidas em todos os lotes.', 'erro');
          return;
        }
        somaExtras += q;
        lotesDivididos.push({ quantidade: q, data_validade: d });
      }

      const qtdRestante = Number((totalDoado - somaExtras).toFixed(2));
      if (qtdRestante <= 0) {
        definirAlerta(el.receberAlerta, `A soma dos lotes extras (${somaExtras}) deve ser menor que o total (${totalDoado}).`, 'erro');
        return;
      }

      payload = {
        lotes: [{ quantidade: qtdRestante, data_validade: dataPrincipal }, ...lotesDivididos],
      };
    }

    definirCarregando(el.btnReceber, true);
    try {
      const resp = await apiRequest(`/doacoes/${doacaoAtual.id}/receber`, {
        method: 'PATCH',
        body: payload,
        auth: true,
      });
      el.modalReceber.close();
      mostrarToast(resp?.mensagem || 'Estoque atualizado com sucesso!', 'sucesso');
      carregarDoacoes();
      carregarEstoque();
    } catch (erro) {
      if (erro.status !== 401) definirAlerta(el.receberAlerta, erro.message, 'erro');
    } finally {
      definirCarregando(el.btnReceber, false);
    }
  });
}

if (el.btnCancelar) {
  el.btnCancelar.addEventListener('click', async () => {
    if (!doacaoAtual) return;
    definirCarregando(el.btnCancelar, true);
    try {
      const resp = await apiRequest(`/doacoes/${doacaoAtual.id}/cancelar`, { method: 'PATCH', auth: true });
      el.modalCancelar.close();
      mostrarToast(resp?.mensagem || 'Doação cancelada.', 'sucesso');
      carregarDoacoes();
    } catch (erro) {
      if (erro.status !== 401) definirAlerta(el.cancelarAlerta, erro.message, 'erro');
    } finally {
      definirCarregando(el.btnCancelar, false);
    }
  });
}

function badgeValidade(dias) {
  const n = Number(dias);
  if (n < 0) return '<span class="selo selo-vencido">Vencido</span>';
  if (n === 0) return '<span class="selo selo-vencido">Vence hoje</span>';
  if (n <= 5) return `<span class="selo selo-urgente">Vence em ${n} dia(s)</span>`;
  return `<span class="selo selo-ok">Em ${n} dias</span>`;
}

function montarLinhaEstoque(lote) {
  const validade = dataPorDiasRestantes(lote.dias_para_vencer);
  const qtd = `${formatarQuantidade(lote.quantidade)} ${escapeHtml(lote.unidade || '')}`;
  const urgente = Number(lote.dias_para_vencer) <= 5;

  return `
    <tr class="${urgente ? 'linha-urgente' : ''}">
      <td><strong>${escapeHtml(lote.insumo_nome)}</strong></td>
      <td>${qtd}</td>
      <td>${escapeHtml(validade)}</td>
      <td>${badgeValidade(lote.dias_para_vencer)}</td>
      <td class="coluna-acao">
        <button type="button" class="btn btn-fantasma btn-pequeno" data-baixa="${lote.lote_id}">Dar Baixa</button>
      </td>
    </tr>
  `;
}

async function carregarEstoque() {
  if (!el.estoque) return;
  renderEsqueletos(el.estoque, 3);

  try {
    listaEstoque = (await apiRequest('/meu-estoque', { auth: true })) || [];
    el.estoque.removeAttribute('aria-busy');
    if (el.contadorEstoque) el.contadorEstoque.textContent = listaEstoque.length;

    if (listaEstoque.length === 0) {
      renderEstado(el.estoque, { mensagem: 'Nenhum lote ativo em estoque no momento.' });
      return;
    }

    el.estoque.innerHTML = `
      <div class="tabela-container">
        <table class="tabela-estoque">
          <thead>
            <tr>
              <th>Insumo</th>
              <th>Quantidade</th>
              <th>Validade</th>
              <th>Situação</th>
              <th class="coluna-acao">Ação</th>
            </tr>
          </thead>
          <tbody>${listaEstoque.map(montarLinhaEstoque).join('')}</tbody>
        </table>
      </div>
    `;
  } catch (erro) {
    if (erro.status === 401) return;
    el.estoque.removeAttribute('aria-busy');
    renderEstado(el.estoque, { tipo: 'erro', mensagem: erro.message, aoTentarNovamente: carregarEstoque });
  }
}

if (el.estoque) {
  el.estoque.addEventListener('click', (evento) => {
    const btnBaixa = evento.target.closest('[data-baixa]');
    if (!btnBaixa) return;

    loteAtual = listaEstoque.find((l) => String(l.lote_id) === btnBaixa.dataset.baixa);
    if (!loteAtual) return;

    el.baixaResumo.innerHTML = `<strong>${escapeHtml(loteAtual.insumo_nome)}</strong> — Saldo disponível: ${formatarQuantidade(loteAtual.quantidade)} ${escapeHtml(loteAtual.unidade || '')}`;
    el.baixaQuantidade.value = '';
    el.baixaQuantidade.max = loteAtual.quantidade;
    if (el.baixaUnidade) el.baixaUnidade.textContent = loteAtual.unidade || '';
    marcarErroCampo(el.baixaQuantidade, '');
    definirAlerta(el.baixaAlerta, '');
    el.modalBaixa.showModal();
  });
}

if (el.formBaixa) {
  el.formBaixa.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    definirAlerta(el.baixaAlerta, '');

    const qtd = Number(el.baixaQuantidade.value);
    const saldo = Number(loteAtual.quantidade);

    if (!qtd || qtd <= 0) {
      marcarErroCampo(el.baixaQuantidade, 'Informe uma quantidade maior que zero.');
      return;
    }
    if (qtd > saldo) {
      marcarErroCampo(el.baixaQuantidade, `Máximo disponível: ${formatarQuantidade(saldo)}.`);
      return;
    }

    definirCarregando(el.btnBaixa, true);
    try {
      const resp = await apiRequest('/estoque/baixa', {
        method: 'POST',
        body: { lote_id: Number(loteAtual.lote_id), quantidade_usada: qtd },
        auth: true,
      });
      el.modalBaixa.close();
      mostrarToast(resp?.mensagem || 'Baixa registrada!', 'sucesso');
      carregarEstoque();
    } catch (erro) {
      if (erro.status !== 401) definirAlerta(el.baixaAlerta, erro.message, 'erro');
    } finally {
      definirCarregando(el.btnBaixa, false);
    }
  });
}

carregarDoacoes();
carregarEstoque();