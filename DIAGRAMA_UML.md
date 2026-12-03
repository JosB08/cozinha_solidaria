#  Diagrama de Classes UML — Cozinhas Solidárias

Este documento apresenta o **Diagrama de Classes** do sistema em dois formatos: **Mermaid** (renderizado automaticamente pelo GitHub) e **Texto Estruturado (ASCII)**.

---

## 1. Diagrama de Classes (Formato Mermaid / GitHub)

```mermaid
classDiagram
    class Cozinha {
        +int id
        +string nome
        +string bairro
        +string cidade
        +string telefone_whatsapp
        +string dias_horarios
        +string email_gestor
        -string senha
        +cadastrar()
        +autenticar()
        +calcularUrgencias()
    }

    class Insumo {
        +int id
        +string nome
        +string unidade
        +listarCatalogo()
    }

    class EstoqueLote {
        +int id
        +int cozinha_id
        +int insumo_id
        +decimal quantidade
        +date data_validade
        +registrarEntrada()
        +darBaixa(qtd)
        +ordenarPEPS()
    }

    class Doacao {
        +int id
        +int cozinha_id
        +int insumo_id
        +string doador_nome
        +string doador_telefone
        +decimal quantidade
        +string status
        +datetime criado_em
        +registrarIntencao()
        +confirmarRecebimento(validade)
        +cancelar()
    }

    Cozinha "1" --> "0..*" EstoqueLote : gerencia
    Insumo "1" --> "0..*" EstoqueLote : classifica
    Cozinha "1" --> "0..*" Doacao : recebe
    Insumo "1" --> "0..*" Doacao : especifica
```

---

## 2. Diagrama de Classes (Formato Texto / ASCII)

```text
+-----------------------------------+          +-----------------------------------+

|              COZINHA              |          |               INSUMO              |
+-----------------------------------+          +-----------------------------------+

| + id : int (PK)                   |          | + id : int (PK)                   |
| + nome : string                   |          | + nome : string                   |
| + bairro : string                 |          | + unidade : string                |
| + cidade : string                 |          +-----------------------------------+
| + telefone_whatsapp : string      |          | + listarCatalogo()                |
| + dias_horarios : string          |          +-----------------+-----------------+
| + email_gestor : string           |                            | 1
| - senha : string                  |                            |
+-----------------------------------+                            |

| + cadastrar()                     |          +-----------------+-----------------+
| + autenticar()                    |          |                                   |
| + calcularUrgencias()             |          v 0..*                              v 0..*
+-----------------+-----------------+   +------+------------------+   +------------+--------------+

                  | 1                   |      ESTOQUE_LOTE       |   |          DOACAO           |
                  |                     +-------------------------+   +---------------------------+
                  +-------------------->| + id : int (PK)         |   | + id : int (PK)           |

                  |              0..*   | + cozinha_id : int (FK) |   | + cozinha_id : int (FK)   |
                  |                     | + insumo_id : int (FK)  |   | + insumo_id : int (FK)    |
                  |                     | + quantidade : decimal  |   | + doador_nome : string    |
                  |                     | + data_validade : date  |   | + doador_telefone : str   |
                  |                     +-------------------------+   | + quantidade : decimal    |
                  |                     | + registrarEntrada()    |   | + status : string         |
                  |                     | + darBaixa(qtd)         |   | + criado_em : datetime    |
                  |                     +-------------------------+   +---------------------------+

                  |                                                   | + registrarIntencao()     |
                  +-------------------------------------------------->| + confirmarRecebimento()  |
                                                               0..*   | + cancelar()              |
                                                                      +---------------------------+
```
EOF
