import { Router } from 'express';
import { pool } from '../config/db.js';

const router = Router();

// 1. Listar cozinhas (com filtro opcional por bairro ou cidade)
router.get('/cozinhas', async (req, res) => {
  try {
    const { busca } = req.query;
    let sql = 'SELECT id, nome, bairro, cidade, telefone_whatsapp, dias_horarios FROM cozinhas';
    const valores = [];

    if (busca && busca.trim() !== '') {
      sql += ' WHERE bairro ILIKE $1 OR cidade ILIKE $1';
      valores.push(`%${busca.trim()}%`);
    }

    sql += ' ORDER BY nome ASC';
    const { rows } = await pool.query(sql, valores);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao listar cozinhas', detalhe: err.message });
  }
});

// 2. Listar insumos para o formulário de doação
router.get('/insumos', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT id, nome, unidade FROM insumos ORDER BY nome ASC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao listar insumos', detalhe: err.message });
  }
});

// 3. Calcular necessidades urgentes por cozinha (saldo < 10)
router.get('/necessidades', async (req, res) => {
  try {
    const sql = `
      SELECT 
        c.id AS cozinha_id,
        c.nome AS cozinha_nome,
        i.id AS insumo_id,
        i.nome AS insumo_nome,
        i.unidade,
        COALESCE(SUM(el.quantidade), 0) AS saldo_atual
      FROM cozinhas c
      CROSS JOIN insumos i
      LEFT JOIN estoque_lotes el 
        ON el.cozinha_id = c.id AND el.insumo_id = i.id AND el.quantidade > 0
      GROUP BY c.id, c.nome, i.id, i.nome, i.unidade
      HAVING COALESCE(SUM(el.quantidade), 0) < 10
      ORDER BY c.id ASC, saldo_atual ASC
    `;
    const { rows } = await pool.query(sql);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao calcular necessidades', detalhe: err.message });
  }
});

// 4. Indicadores de impacto social para o topo da Home
router.get('/impacto', async (req, res) => {
  try {
    const cozinhasRes = await pool.query('SELECT COUNT(*) AS total FROM cozinhas');
    const doacoesRes = await pool.query(
      `SELECT COUNT(*) AS qtd_doacoes, COALESCE(SUM(quantidade), 0) AS total_alimentos 
       FROM doacoes WHERE status = 'RECEBIDA'`
    );

    res.json({
      total_cozinhas: Number(cozinhasRes.rows[0].total),
      total_doacoes: Number(doacoesRes.rows[0].qtd_doacoes),
      total_alimentos: Number(doacoesRes.rows[0].total_alimentos)
    });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao buscar impacto social', detalhe: err.message });
  }
});

export default router;
