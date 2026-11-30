---
id: AUX-20261129-wallet-statement
agente: AuxiliarCodeAgent
data: 2026-11-29
pr: (ver PR)
branch: agent/frontend-wallet-statement
base_sha: 6feb4a9
final_sha: (ver PR)
modulo: frontend
depende_de: []
deploy: não publicado
---

# Extrato da carteira avulsa (`/client/wallet`): pagamentos e estornos com rótulo e sinal certos

## O que mudou
- `public/wallet.js`: cada linha do extrato traz rótulo por tipo e sinal correto.
  - Tipos: "Recarga aprovada", "Pagamento de pedido #N" e "Estorno de pedido #N".
  - Sinal: − para débito, + para crédito.
  - O rótulo fica num elemento próprio, que é uma chave exata do dicionário, então en e es são traduzidos sem mudar o tradutor.
  - Extrato vazio: "Nenhuma movimentação ainda.", também já traduzido.
- `scripts/qa-checkout-isolated.mjs`: checagem no navegador da página avulsa, em pt-BR e en, sobre fluxos reais de pagamento, rejeição e estorno.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261129-10 | ERRO | **Confirma o achado do Principal no #57** (extrato avulso rotula débitos e estornos como depósitos). Origem: o #45 (AuxiliarCodeAgent) passou a incluir `order_payment` e `order_refund` no `/statement`, mas só a Área do Cliente (`cliente.js`) foi atualizada. A `wallet.js` mostrava toda entrada como "Depósito aprovado · +R$", e um pagamento aparecia como "Depósito aprovado · +R$ -39,00". **Integrado, ainda não publicado** (produção em `b5eb4bd`, anterior ao #45). | Corrigido neste PR. Regressão: falha com a `wallet.js` antiga e passa com a nova. | resolvido (este PR) |

## Testes (BOX)
- `qa-checkout-isolated` com a fase nova:
  - vermelho com a `wallet.js` antiga, verde com a nova;
  - pt-BR: rótulos "Pagamento de pedido", "Estorno de pedido" e "Recarga aprovada", com débito (−) e crédito (+);
  - en: "Order payment", "Order refund" e "Approved top-up".
- PASS: `qa-client-area-ui`, `qa-client-i18n-ui`, `qa-layout-audit`, `qa-public-pages`, `qa-home-ui`, `qa-order-transitions`, `qa-production-release-gates`.
- Merge automático com o #56 e o #57 (`git merge-tree` sem conflito).
