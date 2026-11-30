---
id: PRI-20261130-private-catalog
agente: Principal
data: 2026-11-30
pr: 'ver PR da branch'
branch: agent/storefront-private-prices
base_sha: 800d307
final_sha: 30bd64b
modulo: storefront
depende_de: [56]
deploy: não publicado
---

# Preços comerciais na área autenticada

## O que mudou

- `api/server.mjs` preserva os filtros e as respostas públicas de descrição, retira moeda e preço das rotas anônimas e reutiliza as consultas nas rotas autenticadas `/api/client/catalog` e `/api/client/services/:id`. As respostas autenticadas têm `Cache-Control: no-store`.
- `public/cliente.js` consulta o catálogo autenticado inclusive quando o usuário chega pelo link de um serviço. `public/public-catalog.js` e `public/service-detail.js` exibem descrição e encaminham o visitante à Área do Cliente.
- `scripts/qa-client-area-ui.mjs` usa serviço e cotação fictícios para validar a listagem e o detalhe públicos com e sem cookie, a recusa de acesso anônimo às rotas privadas e o preço BRL após login.

## Achados

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261130-11 | ERRO | Catálogo e detalhe públicos devolviam preço convertido de serviços IMEIve quando havia cotação. | Manter a descrição pública e exigir sessão para preços comerciais. | resolvido (30bd64b) |
| PRI-20261130-12 | AVISO | A hierarquia atual deriva tipo e grupo dos dados do fornecedor. O nível chamado subcategoria ainda é preenchido como `Geral`. | Definir a origem da taxonomia antes de popular subcategorias reais. | aberto |

## Testes

- Build e `qa-client-area-ui` — PASS em SQLite temporário com Chromium. A regressão existente também cobre filtros de tipo e categoria, rascunhos, carteira e navegação móvel.
- `node --check api/server.mjs` e `git diff --check` — PASS.

## Para o próximo agente

- Rotas públicas de catálogo e detalhe preservam seus caminhos. A Área do Cliente depende da publicação conjunta do backend e do bundle público.
- A alteração não exige migração. Reverter o código reexporia preços públicos para serviços com cotação.
