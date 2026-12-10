# Cozinhas Solidárias — Backend & Banco de Dados

API REST e modelagem relacional desenvolvidas para a plataforma **Cozinhas Solidárias**, responsável por conectar doadores às necessidades urgentes das cozinhas comunitárias e gerenciar estoques perecíveis pelo método **PEPS (Primeiro que Entra, Primeiro que Sai)**.

---

##  Tecnologias Utilizadas

* **Runtime:** Node.js (ES Modules)
* **Framework Web:** Express
* **Banco de Dados:** PostgreSQL (hospedado no Supabase)
* **Driver SQL:** `pg` (node-postgres) com queries parametrizadas e transações ACID
* **Autenticação:** JSON Web Token (`jsonwebtoken`)
* **Segurança & Config:** `cors` e `dotenv`

---

## Estrutura do Banco de Dados (PostgreSQL / Supabase)

O banco possui **4 tabelas relacionais** com regras de integridade aplicadas diretamente no SGBD:

1. **`cozinhas`:** Dados cadastrais, localização, horários de atendimento e credenciais de acesso do gestor (`email_gestor` único).
2. **`insumos`:** Catálogo padronizado de alimentos e unidades de medida (`kg`, `L`, `un`).
3. **`estoque_lotes`:** Lotes em despensa vinculados à cozinha e ao insumo, com trava `CHECK (quantidade >= 0)` que impede saldo negativo.
4. **`doacoes`:** Intenções de doação registradas na vitrine pública (`status`: `'PENDENTE'`, `'RECEBIDA'` ou `'CANCELADA'`), com trava `CHECK (quantidade > 0)`.

### Regras de Negócio Implementadas
* **Ordenação PEPS (`ORDER BY data_validade ASC`):** Prioriza o consumo dos lotes mais próximos do vencimento, calculando os dias restantes (`data_validade - CURRENT_DATE`).
* **Cálculo Automático de Urgência (`HAVING SUM(quantidade) < 10`):** Identifica dinamicamente quais insumos estão abaixo do estoque mínimo em cada cozinha.
* **Transações Atômicas (`BEGIN / COMMIT / ROLLBACK`):** Ao confirmar o recebimento de uma doação, o sistema atualiza o status para `RECEBIDA` e cria o lote no estoque simultaneamente.

---

# Como Executar Localmente

### 1. Instalar dependências
```bash
cd backend
npm install
```

### 2. Configurar variáveis de ambiente
Crie um arquivo `.env` na raiz da pasta `backend/` baseado no `.env.example`:
```env
PORT=3001
DATABASE_URL=postgresql://usuario:senha@host:6543/postgres
JWT_SECRET=sua_chave_secreta
```

### 3. Iniciar o servidor
```bash
npm start
```
O servidor ficará ativo em `http://localhost:3001`.

---

## Endpoints da API

| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Público | Verifica se a API está online |
| `GET` | `/api/cozinhas` | Público | Lista cozinhas (aceita filtro `?busca=bairro`) |
| `POST` | `/api/cozinhas` | Público | Cadastra nova cozinha solidária |
| `GET` | `/api/insumos` | Público | Lista catálogo de alimentos |
| `GET` | `/api/necessidades` | Público | Retorna itens com estoque urgente (`< 10`) |
| `GET` | `/api/impacto` | Público | Retorna totais de cozinhas, doações e alimentos |
| `POST` | `/api/doacoes` | Público | Registra intenção de doação (`PENDENTE`) |
| `POST` | `/api/login` | Público | Autentica gestor e gera token JWT |
| `GET` | `/api/meu-estoque` | Privado | Lista lotes da cozinha logada em ordem PEPS |
| `POST` | `/api/estoque/entrada` | Privado | Registra entrada direta de lote no estoque |
| `POST` | `/api/estoque/baixa` | Privado | Registra consumo diário de um lote |
| `GET` | `/api/minhas-doacoes` | Privado | Lista doações pendentes da cozinha logada |
| `PATCH` | `/api/doacoes/:id/receber` | Privado | Confirma entrega e cria lote no estoque |
| `PATCH` | `/api/doacoes/:id/cancelar` | Privado | Cancela doação pendente |