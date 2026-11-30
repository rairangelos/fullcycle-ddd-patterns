# Desafio Full Cycle: DDD, implementação do OrderRepository

Implementação completa do `OrderRepository` (camada de infraestrutura, Sequelize + SQLite) sobre o repositório base [devfullcycle/fc-ddd-patterns](https://github.com/devfullcycle/fc-ddd-patterns), cumprindo o contrato de `OrderRepositoryInterface`:

| Método | O que faz |
|---|---|
| `create(order)` | Grava o pedido e seus itens. |
| `update(order)` | Em uma transação, atualiza o pedido (cliente e total) e substitui seus itens pelos itens atuais da entidade. |
| `find(id)` | Retorna o pedido com seus itens como entidade `Order`; lança `Order not found` se não existir. |
| `findAll()` | Retorna todos os pedidos com seus itens como entidades `Order`. |

Para permitir alterar um pedido existente, a entidade `Order` ganhou o método `addItem(item)`, que valida a quantidade e recalcula o total.

## Pré-requisitos

- Node.js 16 ou 18 e npm

## Instalação

```bash
npm install
```

## Rodando os testes

```bash
npm test
```

O comando faz a checagem de tipos (`tsc --noEmit`) e executa todos os testes com Jest. O banco é um SQLite em memória, então não é preciso configurar nada.

### Sem Node instalado (via Docker)

```bash
docker run --rm -v "$PWD":/app -w /app node:18 sh -c "npm install && npm test"
```

## Onde está o código

- Repositório: `src/infrastructure/order/repository/sequilize/order.repository.ts`
- Testes do repositório: `src/infrastructure/order/repository/sequilize/order.repository.spec.ts`
- Entidade `Order` (`addItem`): `src/domain/checkout/entity/order.ts`
- Testes da entidade: `src/domain/checkout/entity/order.spec.ts`
