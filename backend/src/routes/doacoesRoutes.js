import { Router } from 'express';
import { pool } from '../config/db.js';
import { verificarLogin } from '../middlewares/auth.js';

const router = Router();

// 1. Registrar intenção de doação (Público)
router.post('/doacoes', async (req, res) => {
  try {
    const { cozinha_id, insumo_id, doador_nome, doador_telefone, quantidade } = req.body;

    if (!cozinha_id || !insumo_id || !doador_nome || !doador_telefone || Number(quantidade) <= 0) {
      return res.status(400).json({ erro: 'Preencha todos os campos com uma quantidade válida.' });
    }

    const sql = `
      INSERT INTO doacoes (cozinha_id, insumo_id, doador_nome, doador_telefone, quantidade)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    const { rows } = await pool.query(sql, [
      cozinha_id,
      insumo_id,
      doador_nome.trim(),
      doador_telefone.trim(),
      Number(quantidade)
    ]);

    res.status(201).json({ mensagem: 'Doação registrada com sucesso!', doacao: rows[0] });
  } catch (err) {
    res.status(400).json({ erro: 'Erro ao registrar doação', detalhe: err.message });
  }
});

// 2. Listar doações pendentes da cozinha logada (Gestor)
router.get('/minhas-doacoes', verificarLogin, async (req, res) => {
  try {
    const sql = `
      SELECT d.*, i.nome AS insumo_nome, i.unidade
      FROM doacoes d
      JOIN insumos i ON i.id = d.insumo_id
      WHERE d.cozinha_id = $1 AND d.status = 'PENDENTE'
      ORDER BY d.criado_em ASC
    `;
    const { rows } = await pool.query(sql, [req.cozinhaIdLogada]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao listar doações pendentes' });
  }
});

// 3. Confirmar recebimento da doação (aceita 1 ou vários lotes com validades diferentes)
router.patch('/doacoes/:id/receber', verificarLogin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { data_validade, lotes } = req.body;

    await client.query('BEGIN');

    // Busca a doação pendente da cozinha logada
    const doacaoRes = await client.query(
      `SELECT * FROM doacoes 
       WHERE id = $1 AND cozinha_id = $2 AND status = 'PENDENTE'`,
      [id, req.cozinhaIdLogada]
    );

    if (doacaoRes.rowCount === 0) {
      throw new Error('Doação não encontrada ou já processada.');
    }

    const doacao = doacaoRes.rows[0];
    const totalDoado = Number(doacao.quantidade);

    // Monta a lista de lotes (se vier array 'lotes', usa ele; senão, usa a data única)
    let listaLotes = [];
    if (Array.isArray(lotes) && lotes.length > 0) {
      listaLotes = lotes;
    } else if (data_validade) {
      listaLotes = [{ quantidade: totalDoado, data_validade }];
    } else {
      throw new Error('Informe ao menos uma data de validade.');
    }

    // Valida se todos os lotes têm quantidade > 0 e data, e se a soma bate com a doação
    let somaLotes = 0;
    for (const item of listaLotes) {
      const qtd = Number(item.quantidade);
      if (!item.data_validade || qtd <= 0) {
        throw new Error('Todos os lotes precisam de quantidade positiva e data de validade.');
      }
      somaLotes += qtd;
    }

    if (Math.abs(somaLotes - totalDoado) > 0.01) {
      throw new Error(`A soma dos lotes (${somaLotes}) deve ser igual ao total doado (${totalDoado}).`);
    }

    // Atualiza o status da doação para RECEBIDA
    await client.query(
      `UPDATE doacoes SET status = 'RECEBIDA' WHERE id = $1`,
      [id]
    );

    // Insere cada lote com sua respectiva validade no estoque
    for (const item of listaLotes) {
      await client.query(
        `INSERT INTO estoque_lotes (cozinha_id, insumo_id, quantidade, data_validade)
         VALUES ($1, $2, $3, $4)`,
        [doacao.cozinha_id, doacao.insumo_id, Number(item.quantidade), item.data_validade]
      );
    }

    await client.query('COMMIT');
    res.json({ mensagem: `Doação recebida e dividida em ${listaLotes.length} lote(s) no estoque!` });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(400).json({ erro: err.message });
  } finally {
    client.release();
  }
});

// 4. Cancelar doação pendente (Gestor)
router.patch('/doacoes/:id/cancelar', verificarLogin, async (req, res) => {
  try {
    const { id } = req.params;
    const { rowCount } = await pool.query(
      `UPDATE doacoes SET status = 'CANCELADA' 
       WHERE id = $1 AND cozinha_id = $2 AND status = 'PENDENTE'`,
      [id, req.cozinhaIdLogada]
    );

    if (rowCount === 0) {
      return res.status(404).json({ erro: 'Doação não encontrada.' });
    }

    res.json({ mensagem: 'Doação cancelada.' });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao cancelar doação' });
  }
});

export default router;
