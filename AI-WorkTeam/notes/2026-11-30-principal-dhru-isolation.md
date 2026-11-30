---
id: PRI-20261130-dhru-isolation
agente: Principal
data: 2026-11-30
pr: 'ver PR da branch'
branch: agent/commerce-dhru-isolation
base_sha: 15b7d129a187120ef17274e28fc0db17fd714e86
final_sha: 780a97e
modulo: commerce
depende_de: [61]
deploy: não publicado
---

# Isolamento de pedidos e repetição de requisições DHRU

## O que mudou

- `api/commerce.mjs` usa o ID da credencial autenticada na consulta de pedidos e grava o vínculo na mesma transação SQLite que inclui o pedido, a chave de repetição, o histórico e a auditoria.
- `api/schema.sql` adiciona `reseller_order_owners` e recupera vínculos existentes quando os registros de idempotência identificam uma única credencial.
- `scripts/qa-dhru-idempotency.mjs` valida saldo isolado em duas credenciais de mesmo rótulo, migração do esquema, consultas autorizadas, repetição concorrente, colisão do conteúdo, isolamento da chave por credencial e integridade WAL.

## Achados

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261130-7 | ERRO | A consulta de status usava o rótulo da revenda, que pode se repetir entre credenciais ou coincidir com um nome de cliente. | Vincular o pedido à credencial e consultar pelo ID. | resolvido (780a97e) |
| PRI-20261130-8 | AVISO | Pedidos legados criados sem chave de idempotência não têm vínculo verificável. | Preservar os registros e devolver 404 no DHRU. Qualquer reconciliação exige evidência independente da titularidade. | aberto |
| PRI-20261130-9 | INFO | O saldo DHRU permanece zero enquanto não há carteira própria de revenda. A carteira da plataforma fica restrita à administração. | Preservar o contrato e a separação entre as carteiras. | aceito (contrato existente) |

## Testes

- `node scripts/qa-dhru-idempotency.mjs` — PASS em três execuções locais, com SQLite temporário e credenciais fictícias. Verifica `integrity_check`, `foreign_key_check` e modo WAL.
- `node --check api/commerce.mjs` e `git diff --check` — PASS.

## Para o próximo agente

- A migração é aditiva e não modifica pedidos existentes. Se for preciso reverter, a versão anterior ignora a tabela nova e volta a consultar pelo rótulo.
- O PR depende de revisão independente e CI verde. Nenhum fluxo de teste cria pedido de fornecedor.
