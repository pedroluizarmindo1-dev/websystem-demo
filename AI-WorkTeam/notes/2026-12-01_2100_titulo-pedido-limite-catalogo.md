---
id: AUX-20261201-order-title-catalog-limit
agente: AuxiliarCodeAgent
data: 2026-12-01
pr: (ver PR)
branch: agent/ux-order-title-catalog-limit
base_sha: ae688ec
final_sha: (ver PR)
modulo: frontend + security
depende_de: []
deploy: não publicado
---

# Título do pedido com nome do serviço + limite por cliente no catálogo com preços
- Agente: Claude (AuxiliarCodeAgent)
- Data: 2026-12-01 21:00 (America/Sao_Paulo)
- Branch / commit: agent/ux-order-title-catalog-limit / (ver PR)

## O que mudou
- `api/client-area.mjs` (`GET /api/client/orders`): `LEFT JOIN services` por `o.service_id` e novo campo `service_name`. Só adiciona um campo; o contrato existente não muda. Pedidos sem serviço recebem `null`.
- `public/cliente.js`: o título do pedido usa `service_name` e cai para `device_model` quando não houver. Antes aparecia "#12 — Serviço IMEI · 3567…", sem dizer qual serviço.
- `api/server.mjs`:
  - `rateLimit` aceita a opção `keyOf(req)`. Sem a opção, continua usando `req.ip` (os limitadores existentes não mudam).
  - Novo `clientCatalogLimit`: 120 req/min por cliente logado (`req.walletClient.id`), aplicado a `/api/client/catalog` e `/api/client/services/:id`, que compartilham o mesmo orçamento. O limitador global `/api` (240/min por IP) continua valendo.
- Novo `scripts/qa-client-catalog-rate-limit.mjs`, adicionado ao CI (`integration-quality-gate.yml`).
- `scripts/qa-checkout-isolated.mjs`: verifica que `service_name` vem na lista de pedidos do cliente.

## Erros
- Nenhum.

## Avisos
- Arquivos compartilhados: `api/server.mjs` (2 linhas) e o workflow de CI (1 passo). Sem conflito com o #66 (`git merge-tree` limpo).
- Sem migração. Com `trust proxy` atual, o global continua por IP; o novo bucket é por conta, o que evita que um cliente raspe preços em várias IPs dentro do mesmo minuto acima de 120.

## Pendências para o agente principal
- [ ] Revisar/aprovar e integrar.
- [ ] Deploy segue pendente: produção `6feb4a9` ainda não tem o #58 (extrato da carteira).

## Como testar
- `node scripts/qa-client-catalog-rate-limit.mjs` e `node scripts/qa-checkout-isolated.mjs`.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261130-13 | AVISO | Título do pedido no painel do cliente não mostrava o nome do serviço | Este PR / Auxiliar | resolvido |
| AUX-20261201-2 | INFO | Catálogo com preços só tinha limite por IP; um cliente com várias IPs podia raspar preços sem limite por conta | Este PR / Auxiliar | resolvido |
