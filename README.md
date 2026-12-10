# Cozinhas Solidárias — Rede de Apoio e Combate ao Desperdício

Plataforma web FullStack desenvolvida como Projeto de Conclusão da **Residência FullStack**, voltada para o fortalecimento de cozinhas comunitárias e bancos de alimentos por meio da transparência de demandas e do controle inteligente de validade (**PEPS**).

---

## Problema e Propósito Socioambiental

Cozinhas solidárias desempenham um papel vital no combate à insegurança alimentar, mas enfrentam dois gargalos frequentes:
1. **Falta de visibilidade para doadores:** Moradores e comércios locais muitas vezes não sabem onde ficam as cozinhas nem quais insumos estão realmente em falta no momento.
2. **Desperdício na despensa:** O controle manual em papel dificulta o acompanhamento de prazos de validade, fazendo com que alimentos perecíveis vençam antes de serem utilizados.

A plataforma **Cozinhas Solidárias** resolve ambos os problemas criando uma **Vitrine Pública transparente** (onde qualquer pessoa vê o que está acabando e registra doações sem burocracia) conectada a um **Painel Administrativo** que prioriza o uso dos alimentos que vencem primeiro.

---

## Arquitetura e Organização do Repositório

O projeto segue uma arquitetura desacoplada em 3 camadas:

```text
cozinha_solidaria/
├── backend/                # API REST em Node.js + Express + driver pg (PostgreSQL)
│   └── README.md           # Documentação técnica da API e regras de negócio
├── frontend/               # Interface Web responsiva em HTML5, CSS3 e JavaScript puro
│   └── README.md           # Documentação das telas e estrutura de interface
├── database/               # Scripts SQL (DDL e dados iniciais de teste)
├── DIAGRAMA_UML.md         # Diagrama de Classes UML (Mermaid e ASCII)
└── README.md               # Visão geral do projeto (este arquivo)
```

---

## Stack Tecnológica

* **Frontend:** HTML5, CSS3 (Design System responsivo) e JavaScript ES6+ (`fetch` nativo)
* **Backend:** Node.js, Express, `pg` (node-postgres), `jsonwebtoken` (JWT), `cors` e `dotenv`
* **Banco de Dados:** PostgreSQL hospedado em nuvem no **Supabase**

---

##  Como Executar o Projeto Completo

### 1. Clonar o repositório
```bash
git clone <URL-DO-REPOSITORIO>
cd cozinha_solidaria
```

### 2. Iniciar o Backend (Porta 3001)
```bash
cd backend
npm install
# Configure o arquivo .env com a DATABASE_URL do Supabase e JWT_SECRET
npm start
```
> Consulte detalhes em [`backend/README.md`](./backend/README.md).

### 3. Iniciar o Frontend
1. Abra o arquivo `frontend/index.html` no VS Code.
2. Clique em **Go Live** (extensão *Live Server*) na barra inferior do editor para abrir a aplicação no navegador.
> Consulte detalhes em [`frontend/README.md`](./frontend/README.md).

---

## Credenciais de Teste (Área do Gestor)

* **Cozinha Centro:** `centro@teste.com` | Senha: `123456`
* **Cozinha Mathias Velho:** `mathias@teste.com` | Senha: `123456`

---

##  Equipe de Desenvolvimento

Projeto desenvolvido de forma colaborativa por uma equipe de **2 integrantes** operando em frentes paralelas (Banco de Dados, Backend/API e Frontend/UI).
