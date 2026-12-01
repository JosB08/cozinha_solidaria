# Cozinha Solidária

Aplicação fullstack para gestão de cozinhas, controle de estoque PEPS, triagem de doações e exibição de necessidades urgentes.

## Estrutura do Repositório

- `backend/` — API REST, regras de negócio e conexão com o PostgreSQL.
- `frontend/` — Interface do usuário (Vitrine Pública, Login e Painel do Gestor).
- `database/` — Scripts SQL de modelagem, views e seed de dados.

## Como Rodar Localmente

1. Suba o PostgreSQL (via Docker local ou instância no Supabase/Neon).
2. Copie `.env.example` para `.env` e preencha `DATABASE_URL`.
3. Execute os scripts SQL em `database/` e inicie os serviços de `backend` e `frontend`.