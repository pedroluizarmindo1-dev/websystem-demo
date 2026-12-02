---
id: PRI-20261201-fusion-custom
agente: Principal
data: 2026-12-01
pr: 'ver PR da branch'
branch: agent/supplier-custom-fields
base_sha: 9e1328ffc4636b535003b69d9fccd19aa4f88c7b
final_sha: 0257b27
modulo: commerce
depende_de: [66, 67]
deploy: não publicado
---

# Campos personalizados do catálogo DHRU Fusion

- `api/imeive.mjs` preserva `Requires.Custom` junto de `form_fields`, usa o tipo declarado pelo grupo quando o serviço omite o tipo e grava metadados como JSON completo.
- `api/supplier-fields.mjs` mantém os identificadores exatos dos campos, elimina duplicatas, conserva a obrigatoriedade e converte listas de opções do DHRU em opções individuais.
- `api/client-area.mjs` usa o mesmo formato para exibir requisitos e validar rascunhos. Metadados inválidos ou grandes demais exigem confirmação técnica.
- `scripts/qa-client-isolated.mjs` cobre importação de catálogo fictício, opções em CSV, metadados maiores que 8 KiB, união dos formatos, autenticação, rejeição de valores inválidos e gravação de rascunho sem cobrança.
- O #67 foi integrado em `ae688ec` e o #66 em `9e1328f`. A alteração de importação foi aplicada sobre o #66 para preservar a normalização dos grupos da jornada.
- [Contrato oficial DHRU Fusion](https://github.com/dhru-com/dhru-fusion-api-standards/blob/master/api/index.php) · [Guia IMEIve](https://imeiveserver.com/api-docs)

## Achados

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261130-20 | AVISO | O importador descartava `Requires.Custom` quando faltava `form_fields`. | Preservar os campos e usar a próxima sincronização regular para atualizar os itens existentes. | resolvido (0257b27) |
| PRI-20261201-1 | ERRO | O corte de 8 KiB podia armazenar JSON incompleto. | Conservar JSON válido e exigir revisão em caso de excesso. | resolvido (0257b27) |
| PRI-20261201-2 | AVISO | O fornecedor pode deduplicar recusas sob o mesmo identificador. | Preservar o identificador e conferir a recusa com o fornecedor se ela persistir. Validação com o fornecedor exige autorização. | aberto |

## Testes e implantação

- Redução reproduzida no HEAD anterior e corrigida na regressão `qa-client-isolated`.
- `qa-client-isolated`, `qa-dhru-idempotency`, `qa-supplier-response` e `qa-production-release-gates` passaram em ambiente isolado.
- O SQLite preserva o esquema existente. A sincronização do catálogo reaplica os metadados nos registros do fornecedor após publicação autorizada. QA com dados fictícios e sem envio ao fornecedor.
