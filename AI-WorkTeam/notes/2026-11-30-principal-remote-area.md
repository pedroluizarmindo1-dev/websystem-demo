---
id: PRI-20261130-remote-area
agente: Principal
data: 2026-11-30
pr: 'ver PR da branch'
branch: agent/client-remote-area
base_sha: 3e1c4de
final_sha: 0f4372a
modulo: frontend
depende_de: [59]
deploy: não publicado
---

# Preparação da Remote Area

## O que mudou

- `public/remote-area.html` reúne o link oficial do AnyDesk, configuração para acesso interativo e o guia para acompanhar uma sessão marcada pelo suporte.
- `public/cliente.html` liga o painel Suporte à Remote Area. `public/cliente.js` seleciona o painel correspondente ao abrir `/client/support` ou `/client/orders`.

## Achados

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261130-13 | ERRO | As rotas existentes de pedidos e suporte sempre abriam o painel inicial. | Selecionar o painel correspondente ao caminho solicitado. | resolvido (0f4372a) |
| PRI-20261130-14 | INFO | Sessões e mensagens remotas existentes estão protegidas pelas rotas administrativas. | O guia usa o suporte existente para agendar atendimentos. | aceito (escopo de preparação) |

## Testes

- Build e `git diff --check` — PASS.
- Chromium em 390, 768 e 1440 px contra servidor local — HTTP 200, três seções presentes, link de fornecedor verificado, navegação para o painel Suporte e nenhum erro de JavaScript. SQLite descartável, sem download ou conexão remota durante QA.

## Para o próximo agente

- Publicar página e links em conjunto. A alteração é reversível com revert e não muda o esquema ou as permissões.
