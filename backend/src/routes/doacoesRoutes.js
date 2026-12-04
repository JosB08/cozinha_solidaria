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

// 3. Confirmar recebimento da doação e criar lote no estoque (Transação segura)
router.patch('/doacoes/:id/receber', verificarLogin, async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { data_validade } = req.body;

    if (!data_validade) {
      return res.status(400).json({ erro: 'Informe a data de validade do alimento recebido.' });
    }

    await client.query('BEGIN');

    const updateRes = await client.query(
      `UPDATE doacoes SET status = 'RECEBIDA' 
       WHERE id = $1 AND cozinha_id = $2 AND status = 'PENDENTE' 
       RETURNING *`,
      [id, req.cozinhaIdLogada]
    );

    if (updateRes.rowCount === 0) {
      throw new Error('Doação não encontrada ou já processada.');
    }

    const doacao = updateRes.rows[0];

    await client.query(
      `INSERT INTO estoque_lotes (cozinha_id, insumo_id, quantidade, data_validade)
       VALUES ($1, $2, $3, $4)`,
      [doacao.cozinha_id, doacao.insumo_id, doacao.quantidade, data_validade]
    );

    await client.query('COMMIT');
    res.json({ mensagem: 'Doação recebida e adicionada ao estoque!' });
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
