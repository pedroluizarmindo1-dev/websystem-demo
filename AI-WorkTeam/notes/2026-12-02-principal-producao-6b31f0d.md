---
id: PRI-20261202-producao-6b31f0d
agente: Principal
data: 2026-12-02
pr: 'ver PR da branch'
branch: agent/release-audit-20261202
base_sha: 6b31f0d681319e390f2fd117cfdff111ef26e50f
final_sha: 'ver PR da branch'
modulo: infrastructure
depende_de: [66, 67, 70]
deploy: não publicado
---

# Deploy e auditoria de produção da release 6b31f0d

## Antes da publicação

- `/api/health` informava a versão `3.0.0-rc1` no commit `6feb4a9`. A release candidata é `6b31f0d`. [Preflight da release](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46778892181)
- O preflight confirmou backup SQLite, integridade e restauração isolada. O QA de release e o Docker staging passaram no SHA candidato. [QA de release](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46773591375) · [Docker staging](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46773591301)
- A auditoria do ambiente atual passou em rotas públicas, controle de acesso, cabeçalhos de segurança, configuração de cookies, saúde interna e integridade de `auth.sqlite` e `websystem.sqlite`. Ambos operam em WAL. A carteira de produção estava desabilitada para solicitações. [Auditoria da versão anterior](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46779339970)
- Chromium validou 22 combinações de página e largura sem overflow ou erros JavaScript.
- A execução protegida passou no QA e entrou em espera pela aprovação do ambiente `production`. A API recusou a aprovação da integração com HTTP 403. [Execução de deploy](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46779013814)

## Achados

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261202-1 | ERRO | Em `6feb4a9`, 60 de 60 itens amostrados no catálogo público retornavam campos comerciais. | Confirmar exclusão dos campos do catálogo e do detalhe depois da publicação. | aberto |
| PRI-20261202-2 | AVISO | A raiz respondia com duas entradas HSTS. | Registrar recorrência de PRI-20261130-4 e verificar depois da publicação. | aberto |
| PRI-20261202-3 | INFO | `/remote-area.html` retornava 404 na versão anterior. | Confirmar disponibilidade depois da publicação. | aberto |
