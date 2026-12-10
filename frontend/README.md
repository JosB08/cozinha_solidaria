# Cozinhas Solidárias — Interface Web (Frontend)

Interface web responsiva e acessível desenvolvida com **HTML5, CSS3 e JavaScript puro (ES6+)** para conectar doadores locais às cozinhas solidárias e permitir o controle de validade de alimentos pelos gestores.

---

## Funcionalidades

### Vitrine Pública (`index.html`)
* **Indicadores de Impacto Social:** Exibe em tempo real o total de cozinhas ativas, doações concluídas e alimentos arrecadados.
* **Busca por Localização:** Permite filtrar cozinhas por bairro ou cidade.
* **Alertas de Urgência:** Etiquetas visuais destacando exatamente quais alimentos estão acabando em cada cozinha.
* **Registro Rápido de Doação & WhatsApp:** Formulário para registrar intenção de doação sem necessidade de cadastro prévio e link direto para contato com a cozinha.

### Área do Gestor (`login.html` e `painel.html`)
* **Autenticação Segura:** Login com sessão protegida via Token JWT armazenado localmente.
* **Gestão de Estoque PEPS:** Tabela ordenada automaticamente pela data de validade mais próxima, com alertas visuais de vencimento, entrada direta de insumos e baixa de consumo diário.
* **Triagem de Doações:** Confirmação de recebimento com registro da data de validade do lote entregue.

---

## Estrutura de Arquivos

```text
frontend/
├── css/
│   └── style.css       # Estilização responsiva, variáveis CSS e componentes visuais
├── js/
│   ├── api.js          # Comunicação centralizada (fetch), sessão JWT e formatadores
│   ├── vitrine.js      # Lógica da página inicial, filtros e envio de doações
│   ├── login.js        # Autenticação e cadastro de novas cozinhas
│   └── painel.js       # Controle de estoque PEPS e triagem de doações
├── index.html          # Vitrine pública
├── login.html          # Acesso e cadastro do gestor
└── painel.html         # Painel administrativo da cozinha
```

---

## Como Executar Localmente

1. Certifique-se de que o **Backend** está rodando em `http://localhost:3001`.
2. Abra a pasta `frontend/` no VS Code.
3. Clique com o botão direito no arquivo **`index.html`** e selecione **Open with Live Server** (ou utilize o botão **Go Live** na barra inferior do VS Code).
4. O navegador abrirá a aplicação automaticamente.

### Credenciais de Demonstração (Gestor)
* **E-mail:** `centro@teste.com`
* **Senha:** `123456`
