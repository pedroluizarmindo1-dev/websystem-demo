---
id: PRI-20261130-dhru-v61
agente: Principal
data: 2026-11-30
pr: 67
branch: agent/dhru-v61-compat
base_sha: 81b5feb86caace34ebdc0f4c8c95c17b74d519d7
final_sha: ff2780f
modulo: commerce
depende_de: []
deploy: não publicado
---

# Contrato DHRU Fusion v6.1 e integração IMEIve

## Alterações

- `api/commerce.mjs` aceita formulário com `username`, `apiaccesskey` e parâmetros JSON em base64. No painel Fusion, a URL-base termina em `/api/dhru`. O painel acrescenta `/api/index.php`. Os aliases JSON existentes mantêm seu contrato. Os dois formatos usam a mesma titularidade e a mesma chave de idempotência.
- O subconjunto de revenda cobre saldo próprio igual a zero, catálogo IMEI agrupado, registro unitário e consulta com status numérico. Quantidades superiores a um e campos adicionais preenchidos retornam erro. Formulários URL-encoded e multipart de texto são aceitos. XML e ações em lote seguem fora do escopo.
- `api/supplier-orders.mjs` guarda o identificador de idempotência e a ação de consulta em colunas aditivas. O envio usa ações próprias para IMEI e servidor, preserva a referência completa e exige aprovação por pedido. Respostas conflitantes ou referências inválidas seguem para conferência manual.
- `docs/supplier-orders.md`, `scripts/qa-dhru-idempotency.mjs` e `scripts/qa-supplier-orders-isolated.mjs` documentam e exercitam o contrato.
- [DHRU Fusion v6.1](https://github.com/dhru-com/dhru-fusion-api-standards/blob/master/api/index.php) e [IMEIve API](https://imeiveserver.com/api-docs).

## Achados

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261130-18 | ERRO | A API de revenda não lia o formulário Fusion nem emitia seus envelopes. | Adicionar o subconjunto v6.1 com autenticação por IP e credencial. | resolvido (ff2780f) |
| PRI-20261130-19 | ERRO | O envio IMEIve omitia o ID de repetição, usava sempre ação IMEI e truncava referências longas. | Persistir o identificador, escolher a ação por tipo e conservar o ID completo. | resolvido (ff2780f) |
| PRI-20261130-20 | AVISO | O importador ainda prioriza `form_fields`. Ofertas publicadas somente com `Requires.Custom` precisam de mapeamento próprio. | Coordenar a correção com #66, que altera `api/imeive.mjs`. | aberto |

## Testes e impacto

- Build, DHRU/WAL e simulador do fornecedor com Chromium passaram. Casos cobertos: replay entre formatos, credenciais de mesmo rótulo, envelopes Fusion, multipart, envio único, reaprovação com ID estável, consulta de servidor com referência de 80 caracteres, estorno único e aprovação obrigatória.
- O QA usou credenciais e pedidos fictícios. A reversão do código preserva as colunas aditivas e os identificadores gravados. Revisão independente e CI são exigidos para merge.
