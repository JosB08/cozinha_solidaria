import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import publicRoutes from './routes/publicRoutes.js';
import doacoesRoutes from './routes/doacoesRoutes.js';
import estoqueRoutes from './routes/estoqueRoutes.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'API Funcionando!' }));

app.use('/api', publicRoutes);
app.use('/api', doacoesRoutes);
app.use('/api', estoqueRoutes);

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend rodando em http://localhost:${PORT}`);
});
