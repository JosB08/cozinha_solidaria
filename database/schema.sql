-- BANCO DE DADOS - COZINHAS SOLIDÁRIAS


-- 2. CRIAÇÃO DAS 4 TABELAS

-- Tabela 1: Guarda os dados das cozinhas e o login do gestor
CREATE TABLE cozinhas (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(120) NOT NULL,
    bairro VARCHAR(80) NOT NULL,
    cidade VARCHAR(80) NOT NULL,
    telefone_whatsapp VARCHAR(20) NOT NULL,
    dias_horarios VARCHAR(150) NOT NULL,
    email_gestor VARCHAR(120) NOT NULL UNIQUE,
    senha VARCHAR(255) NOT NULL
);

-- Tabela 2: Lista de alimentos padronizados (Ex: Arroz, Feijão, Óleo)
CREATE TABLE insumos (
    id SERIAL PRIMARY KEY,
    nome VARCHAR(80) NOT NULL,
    unidade VARCHAR(10) NOT NULL -- Ex: 'kg', 'L', 'un'
);

-- Tabela 3: O que tem na despensa de cada cozinha (com data de validade)
CREATE TABLE estoque_lotes (
    id SERIAL PRIMARY KEY,
    cozinha_id INTEGER NOT NULL REFERENCES cozinhas(id),
    insumo_id INTEGER NOT NULL REFERENCES insumos(id),
    quantidade NUMERIC(10, 2) NOT NULL CHECK (quantidade >= 0), -- Impede estoque negativo
    data_validade DATE NOT NULL
);

-- Tabela 4: Doações registradas pelo site público
CREATE TABLE doacoes (
    id SERIAL PRIMARY KEY,
    cozinha_id INTEGER NOT NULL REFERENCES cozinhas(id),
    insumo_id INTEGER NOT NULL REFERENCES insumos(id),
    doador_nome VARCHAR(100) NOT NULL,
    doador_telefone VARCHAR(20) NOT NULL,
    quantidade NUMERIC(10, 2) NOT NULL CHECK (quantidade > 0), -- Impede doação zero ou negativa
    status VARCHAR(20) NOT NULL DEFAULT 'PENDENTE', -- Pode ser: 'PENDENTE', 'RECEBIDA' ou 'CANCELADA'
    criado_em TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. DADOS INICIAIS PARA TESTE

-- Criando 2 Cozinhas de exemplo
INSERT INTO cozinhas (nome, bairro, cidade, telefone_whatsapp, dias_horarios, email_gestor, senha) VALUES
('Cozinha Mãos Unidas', 'Centro', 'Canoas', '5551999990001', 'Seg a Sex, 11h às 14h', 'centro@teste.com', '123456'),
('Cozinha Esperança Viva', 'Mathias Velho', 'Canoas', '5551999990002', 'Ter e Qui, 12h às 14h', 'mathias@teste.com', '123456');

-- Criando 4 Alimentos básicos
INSERT INTO insumos (nome, unidade) VALUES
('Arroz Branco', 'kg'),
('Feijão Preto', 'kg'),
('Óleo de Soja', 'L'),
('Carne / Proteína', 'kg');

-- Colocando alguns alimentos no estoque
INSERT INTO estoque_lotes (cozinha_id, insumo_id, quantidade, data_validade) VALUES
(1, 1, 5.00, '2026-12-20'),  -- Cozinha 1 tem 5kg de Arroz (menos de 10kg = Urgente!)
(1, 2, 20.00, '2027-01-15'), -- Cozinha 1 tem 20kg de Feijão
(1, 4, 3.00, '2026-12-02'),  -- Cozinha 1 tem 3kg de Carne vencendo logo
(2, 1, 30.00, '2027-02-10'); -- Cozinha 2 tem 30kg de Arroz

-- Criando 2 Doações de teste (uma esperando aprovação e outra já recebida)
INSERT INTO doacoes (cozinha_id, insumo_id, doador_nome, doador_telefone, quantidade, status) VALUES
(1, 1, 'Mariana Costa', '5551988881111', 15.00, 'PENDENTE'),
(1, 2, 'João Silva', '5551988882222', 25.00, 'RECEBIDA');
