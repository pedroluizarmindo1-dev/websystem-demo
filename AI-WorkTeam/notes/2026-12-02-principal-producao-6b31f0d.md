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

## Auditoria complementar — 02/12/2026, 08:17 BRT

### Git e branches
- HEAD da release confirmado como `6b31f0d681319e390f2fd117cfdff111ef26e50f`; compare de `6b31f0d` com a referência retornou `identical`.
- Em relação ao último SHA implantado conhecido (`6feb4a98667d88c3705612867ff9940c7022c962)): release está 80 commits à frente, 0 atrás; 67 arquivos, +1.724/-398.
- Foram encontradas 12 branches `agent/auxiliar-*`: 11 sem commits exclusivos; `agent/auxiliar-evidence-client-ip-docker` está divergente (1 à frente/220 atrás). O código de confiança de proxy já existe na release com validação mais estrita via `node:net/isIP`; o workflow de staging da release já executa `qa-proxy-trust-docker.sh`. Não fazer merge da branch antiga.
- PR #70 foi integrada e aprovada; #58, #66 e #67 também estão integradas. PR #68 permanece aberta e aprovada; #69 e #72 são documentais; #71 permanece aberta, 3 commits/7 arquivos, CI e coordenação SUCCESS, sem review humana.

### CI e preflight
- [Release QA #46773591375](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46773591375): SUCCESS; `npm audit --omit=dev --audit-level=high` encontrou 0 vulnerabilidades; build, RBAC, CSRF/Origin, isolamento de cliente, DHRU/Fusion, rollback e release gates passaram.
- [Docker staging #46773591301](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46773591301): SUCCESS; `PROXY_TRUST_DOCKER_PASS`, imagem e health de staging aprovados.
- [Preflight #46778892181](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46778892181): SUCCESS; backup `20261202T002635Z`, integridade de `websystem.sqlite` e `auth.sqlite`, restauração isolada dos dois bancos e health público confirmados. O health retornou SHA antigo `6feb4a9`.
- [Production audit #46779339970](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46779339970): SUCCESS; rotas públicas, cabeçalhos, APP_ORIGIN, COOKIE_SECURE, integridade SQLite/WAL e health interno passaram.
- [Release dispatch #46779013814](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/46779013814): quality SUCCESS; job `deploy` continua `waiting` em `production`. Não houve publicação.

### Segurança e regressões
- RBAC isolado: usuário não-admin recebe 403; Admin IP Gate externo retorna 404; teste de CSRF/Origin aceita same-origin e rejeita cross-origin com 403 sem gravação.
- SQLite: `auth.sqlite` usa foreign keys, busy timeout e WAL; os dois bancos passaram integrity_check e restore isolado no preflight. O restore ainda é de snapshot isolado, não recuperação integral do artefato real em disaster recovery.
- Cookies no código: HttpOnly, SameSite=Lax, Max-Age=8h e Secure condicionado a COOKIE_SECURE/req.secure; auditoria live confirmou COOKIE_SECURE_ENABLED.
- Rate limit na release: 240/min por IP global, 10/15 min no login admin e bloqueio persistente de autenticação. `limit_req` do Nginx não foi inspecionado. PR #71 acrescenta 120/min por cliente no catálogo com preços, mas ainda não está integrada.
- CSP: baseline presente, ainda com `style-src 'unsafe-inline'`. HSTS `max-age=31536000`; duplicidade na raiz continua registrada e requer inspeção sanitizada de Nginx.
- DHRU: endpoint fixado em HTTPS; submissão supervisionada exige `SUPPLIER_ORDERS_ENABLED=true` e credenciais completas; o default do Compose é false. Não foram exibidos segredos nem executadas chamadas de pedido. A flag efetiva de produção não foi exposta pelo audit.
- A release candidata remove campos comerciais do catálogo/detalhe público e mantém preços apenas em rotas autenticadas. A versão em produção ainda é a antiga, portanto o achado PRI-20261202-1 permanece aberto até a publicação e revalidação.
- `public/remote-area.html` existe na release candidata; o 404 registrado é da versão de produção antiga. Confirmar depois do deploy.
- PR #58 está integrada à release; a correção do extrato da carteira ainda não está em produção enquanto o SHA for `6feb4a9`.

### Firebreak e bloqueios
- O relatório `/home/user/agents/firebreak-security-auditor/reports/20261109-security-review.md` não foi localizado na Library (busca sem resultado) e BOX main não está acessível nesta execução. O Game4 disponível identifica `srv2144007`/ `webagent`, não BOX main, e seu workspace expõe apenas `server.py` e `http_server.py`.
- Firebreak não foi executado; não atribuir aprovação ao SHA candidato.
- A execução #46779013814 continua aguardando aprovação de `production`; a nota original registra resposta HTTP 403 ao tentar aprovar via API. Não houve tentativa de contornar a proteção.
- O endpoint público não pôde ser consultado diretamente pelo executor desta rodada (falha DNS); a última evidência pública é o preflight às 00:26 UTC, que retornou `6feb4a9`.

## Decisão desta execução

- NO-GO: nenhum merge, deploy, SSH direto ou alteração na VPS.
- Prioridades: recuperar BOX main e executar Firebreak; obter aprovação legítima do environment; resolver duplicidade HSTS e verificar Nginx rate limiting; validar restore do artefato real; só então publicar e revalidar SHA, catálogo público, Remote Area, logs e rollback.
- Nenhum pedido real, pagamento PIX ou formulário dinâmico de fornecedor foi executado.
