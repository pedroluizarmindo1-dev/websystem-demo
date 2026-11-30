---
id: PRI-20261130-dhru-v61
agente: Principal
data: 2026-11-30
pr: 'ver PR da branch'
branch: agent/dhru-v61-compat
base_sha: 81b5feb86caace34ebdc0f4c8c95c17b74d519d7
final_sha: ff2780f
modulo: commerce
depende_de: []
deploy: não publicado
---

# Contrato DHRU Fusion v6.1 e integração IMEIve

## Alterações

-  aceita o POST de formulário com ,  e parâmetros JSON em base64. Em um painel Fusion, a URL-base termina em , e o painel acrescenta . Os aliases JSON existentes mantêm seu contrato. Os dois formatos usam a mesma titularidade e a mesma chave de idempotência.
- O subconjunto de revenda cobre saldo próprio igual a zero, catálogo IMEI agrupado, registro de uma solicitação por chamada e consulta com status numérico. Quantidade maior que um e campos adicionais preenchidos são recusados explicitamente. XML, multipart e ações em lote seguem fora do escopo.
-  guarda o identificador de idempotência e a ação de consulta em colunas aditivas. O envio é distinto para IMEI e servidor, preserva a referência completa e mantém aprovação manual por pedido. Respostas conflitantes ou referências inválidas seguem para conferência manual.
- ,  e  registram e exercitam o novo contrato.
- Fontes: [DHRU Fusion v6.1](https://github.com/dhru-com/dhru-fusion-api-standards/blob/master/api/index.php) e [IMEIve API](https://imeiveserver.com/api-docs).

## Achados

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261130-18 | ERRO | A API de revenda não lia o formulário Fusion nem emitia seus envelopes. | Adicionar o subconjunto v6.1 com autenticação por IP e credencial. | resolvido (ff2780f) |
| PRI-20261130-19 | ERRO | O envio IMEIve omitia o ID de repetição, usava sempre ação IMEI e truncava referências longas. | Persistir o identificador, escolher a ação por tipo e conservar o ID completo. | resolvido (ff2780f) |
| PRI-20261130-20 | AVISO | O importador ainda prioriza . Ofertas publicadas somente com  precisam de mapeamento próprio. | Coordenar a correção do importador com #66, que também altera . | aberto |

## Testes e impacto

- Build, DHRU/WAL e simulador do fornecedor com Chromium passaram. Casos cobertos: replay entre os formatos, credenciais de mesmo rótulo, envelope e status do Fusion, envio único, reaprovação com ID estável, consulta de servidor com referência de 80 caracteres, estorno único e aprovação obrigatória.
- Nenhuma credencial real, solicitação real ou alteração no banco de produção. Rollback reverte o código e mantém as colunas aditivas e os identificadores gravados. Revisão independente e CI são exigidos para merge.
