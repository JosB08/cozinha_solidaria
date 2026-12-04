import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/db.js';
import { verificarLogin } from '../middlewares/auth.js';

const router = Router();

// 1. Login do Gestor
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    const { rows } = await pool.query('SELECT * FROM cozinhas WHERE email_gestor = $1', [email]);
    const cozinha = rows[0];

    if (!cozinha || cozinha.senha !== senha) {
      return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    const token = jwt.sign({ cozinha_id: cozinha.id }, process.env.JWT_SECRET, { expiresIn: '24h' });

    res.json({
      token,
      cozinha: { id: cozinha.id, nome: cozinha.nome, bairro: cozinha.bairro }
    });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao realizar login', detalhe: err.message });
  }
});

// 2. Listar estoque ordenado pela validade mais próxima (PEPS)
router.get('/meu-estoque', verificarLogin, async (req, res) => {
  try {
    const sql = `
      SELECT 
        el.id AS lote_id,
        el.quantidade,
        el.data_validade,
        (el.data_validade - CURRENT_DATE) AS dias_para_vencer,
        i.nome AS insumo_nome,
        i.unidade
      FROM estoque_lotes el
      JOIN insumos i ON i.id = el.insumo_id
      WHERE el.cozinha_id = $1 AND el.quantidade > 0
      ORDER BY el.data_validade ASC
    `;
    const { rows } = await pool.query(sql, [req.cozinhaIdLogada]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao carregar estoque' });
  }
});

// 3. Dar baixa no consumo diário
router.post('/estoque/baixa', verificarLogin, async (req, res) => {
  try {
    const { lote_id, quantidade_usada } = req.body;

    if (!lote_id || Number(quantidade_usada) <= 0) {
      return res.status(400).json({ erro: 'Informe uma quantidade válida para baixa.' });
    }

    const sql = `
      UPDATE estoque_lotes
      SET quantidade = quantidade - $1
      WHERE id = $2 AND cozinha_id = $3
      RETURNING *
    `;
    const { rows, rowCount } = await pool.query(sql, [
      Number(quantidade_usada),
      lote_id,
      req.cozinhaIdLogada
    ]);

    if (rowCount === 0) {
      return res.status(404).json({ erro: 'Lote não encontrado.' });
    }

    res.json({ mensagem: 'Baixa registrada com sucesso!', lote: rows[0] });
  } catch (err) {
    // Dispara se a trava CHECK (quantidade >= 0) do banco impedir o saldo negativo
    res.status(400).json({ erro: 'Quantidade insuficiente neste lote!' });
  }
});

export default router;
