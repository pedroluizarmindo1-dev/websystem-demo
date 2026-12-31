# Auditoria diária principal — 2026-12-31

**Data:** 2026-12-31 08:48 BRT  
**Repositório:** `pedroluizarmindo1-dev/websystem-demo`  
**PR documental:** [#76](https://github.com/pedroluizarmindo1-dev/websystem-demo/pull/76)  
**Branch documental:** `audit/daily-20261206`  
**HEAD documental antes desta nota:** `b83bab83452de1a8ef8e19fda25bd64293eb59ba`  
**Base da PR documental:** `release/client-build-2026-11-10`  
**Módulo:** docs / infrastructure / security / QA  
**Deploy:** não publicado

## Resumo executivo

- A branch `audit/daily-20261206` estava em `b83bab83452de1a8ef8e19fda25bd64293eb59ba`; PR #76 permanece aberta, Draft e mergeable. A nota de 31/12 é incremental e não sobrescreve o histórico.
- O Box foi acordado com sucesso nesta execução. DNS resolveu `unlockertools.tech` para `187.53.98.21`; consultas HTTPS para homepage, `/api/health` e `www` expiraram em 20 s. A extração do certificado também não recebeu certificado.
- O workflow agendado de pre-deploy no GitHub, run [#52949766448](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/52949766448), falhou em 31/12 às 10:40 UTC (07:40 BRT). O log completo do job `preflight` confirma timeout TCP/SSH na porta 22 após 12 s; identidade e formato da chave passaram, mas o host não aceitou a conexão a tempo. Backup remoto falhou e restore/HTTPS health foram skipped.
- Branches: `main` está marcada protected, porém enforcement de status checks está `off` e contexts está vazio; `release/client-build-2026-11-10` está protected com checks obrigatórios `coordination` e `isolated-regression`; a branch documental está desprotegida. O endpoint de rulesets retornou `[]`.
- O asset SVG confirma verde primário `#51E992`; tokens confirmam preto `#070D08`. Não foi introduzido azul. A varredura de cores computadas nos componentes renderizados não pôde ser feita porque a página pública não carregou.
- Não foi possível validar desktop/mobile, animações, acessibilidade renderizada, links internos, Nginx, logs do host, backup/restore ou SQLite/WAL real. Nenhuma alteração funcional, merge, deploy, pagamento, chamada a fornecedor ou mutação de dados de produção foi realizada.

## Evidências de produção / rede

### Box e DNS

- Box `main` acordado nesta execução; estado retornado `running`.
- `getent ahosts unlockertools.tech` resolveu `187.53.98.21`.
- `getent ahosts www.unlockertools.tech` retornou o mesmo endereço resolvido.
- Shell executado no Box em 31/12 às 11:49:10 UTC.

### HTTP/TLS

Comandos executados no Box:

```bash
curl -sSIL --max-time 20 https://unlockertools.tech/
curl -sS -D /tmp/ut-health.headers --max-time 20 https://unlockertools.tech/api/health -o /tmp/ut-health.body
curl -sSIL --max-time 20 https://www.unlockertools.tech/
timeout 15 openssl s_client -connect unlockertools.tech:443 -servername unlockertools.tech
```

Resultados:
- Homepage HTTPS: `curl: (28) Connection timed out after 20002 milliseconds`.
- `/api/health`: `curl: (28) Connection timed out after 20002 milliseconds`; não houve corpo nem headers HTTP.
- `www`: timeout após ~20 s.
- TLS: nenhum certificado foi recebido pelo pipeline OpenSSL; não foi possível confirmar validade, emissor ou datas.
- Browser fetch: ficou em `about:blank`, ainda carregando após 15 s.
- Portanto, sem status HTTP, sem SHA de produção e sem renderização real desktop/mobile. Timeout confirma falha de conectividade observada deste executor, não identifica sozinho a causa nem prova indisponibilidade global.

## Workflow de produção — falha P0 confirmada

- [Run #52949766448 — WebSystem Hostinger pre-deployment verification](https://github.com/pedroluizarmindo1-dev/websystem-demo/actions/runs/52949766448)
- HEAD do workflow: `main` / `19ff4719a104df68ae87c63c42f4ecf268a73717`.
- Job: `preflight`, ID `163936246587`, conclusão `failure`.
- Etapas: validação da identidade SSH passou; `Check production and run verified SQLite backup` falhou; restore isolado e HTTPS health foram skipped.
- Trecho do log:
  ```text
  ssh -o BatchMode=yes -o StrictHostKeyChecking=yes -o ConnectTimeout=12 ...
  ssh: connect to host [redacted] port 22: Connection timed out
  Process completed with exit code 255.
  ```
- As credenciais e host foram redigidos pelo GitHub; nenhum segredo foi exposto. Não foi alterada host key, autenticação, firewall ou allowlist.

## GitHub, SHAs e governança

| Referência | SHA / estado | Evidência |
|---|---|---|
| `main` | `19ff4719a104df68ae87c63c42f4ecf268a73717` | protected=true; required status checks enforcement=off; contexts=[] |
| `release/client-build-2026-11-10` | `6b31f0d681319e390f2fd117cfdff111ef26e50f` | protected=true; required checks `coordination`, `isolated-regression`, enforcement=non_admins |
| `audit/daily-20261206` antes da nota | `b83bab83452de1a8ef8e19fda25bd64293eb59ba` | protected=false; protection.enabled=false |
| Rulesets | `[]` | GET /repos/.../rulesets |
| PR #76 | aberta, Draft, mergeable | branch documental; sem merge |
| PR #71 | aberta; HEAD `a6e7a1d3e408cbff5233e3a55d8445a13eeab1ef` | Auxiliar Code Agent; não duplicar alterações |

A proteção clássica foi consultada diretamente para `main` e `release`; isso é mais informativo que inferir estado por 403. O achado principal é que `main` tem proteção habilitada, mas sem checks obrigatórios efetivos. Rulesets não foram encontrados. A branch documental não tem proteção.

## PRs e coordenação

- [PR #71](https://github.com/pedroluizarmindo1-dev/websystem-demo/pull/71) continua aberta. O Auxiliar Code Agent já implementou `service_name`, rate limit por cliente no catálogo e testes associados. Não duplicar essas mudanças nem modificar o workflow compartilhado sem acordo de ownership.
- [PR #76](https://github.com/pedroluizarmindo1-dev/websystem-demo/pull/76) é a PR documental existente; usar esta PR, sem abrir outra.
- [PR #72](https://github.com/pedroluizarmindo1-dev/websystem-demo/pull/72) é a discussão de coordenação principal; registrar nela o link desta nota.
- O CI de aplicação do HEAD documental anterior `8c3183c` foi registrado como SUCCESS na nota de 30/12. Não atribuir esses resultados ao novo commit documental de 31/12.
- O run agendado #52949766448 falhou em produção por timeout SSH. Não confundir esse workflow operacional com o Quality Gate isolado.

## Dependências e testes funcionais

O workflow `.github/workflows/integration-quality-gate.yml` previamente consultado contém:

```yaml
- name: Install dependencies
  run: npm ci --no-audit --no-fund
```

Não há etapa explícita de `npm audit` nesse workflow. A descrição da PR #71 menciona uma execução manual com zero findings; isso não equivale a gate automatizado. Não alterei o workflow compartilhado por risco de conflito com PR #71 e ausência de ownership novo confirmado.

A nota anterior registrou checkout, carteira, PIX MazzoPay e DHRU simulados aprovados no CI isolado do HEAD `8c3183c`. Nesta execução não foi disparada nova transação de teste nem foi executado teste de estorno. Testes explícitos de refund permanecem pendentes.

## Identidade visual

Arquivos lidos diretamente do branch:
- [SVG oficial](https://github.com/pedroluizarmindo1-dev/websystem-demo/blob/audit/daily-20261206/public/unlocker-tools-mark.svg)
- [Tokens CSS](https://github.com/pedroluizarmindo1-dev/websystem-demo/blob/audit/daily-20261206/public/brand-tokens.css)

Cores:
- Verde primário: **`#51E992`**
- Verde secundário: `#19A85B`
- Verde profundo: `#0B7C3E`
- Verde claro: `#B6FFD1`
- Preto de fundo: **`#070D08`**
- Texto sobre verde: `#04130A`

A extração foi confirmada no SVG (gradiente emerald) e no CSS tokens. Não foi introduzido azul. Não foi possível inspecionar cor computada dos botões/estados/animações no site público, porque o carregamento expirou; a remoção de ciano/viridiano permanece não verificada.

## Achados e ações

| ID | Severidade | Achado | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261231-1 | P0 | SSH de produção expira na porta 22; backup remoto falha, restore e health são skipped | Infra: revisar reachability, firewall/allowlist/rota e serviço SSH por canal autorizado; preservar StrictHostKeyChecking | confirmado / bloqueado |
| PRI-20261231-2 | P0 | Homepage, health e www expiram do Box; sem certificado TLS obtido | Infra: diagnosticar rede/ingress; depois medir TLS, HTTP e health de múltiplas origens | confirmado / bloqueado |
| PRI-20261231-3 | P1 | Branch main protected mas checks enforcement=off e contexts=[]; rulesets=[] | Repo Admin: exigir checks CI relevantes, revisar force-push/deletion e regras de merge | confirmado / aberto |
| PRI-20261231-4 | P1 | Branch documental desprotegida | Repo Admin: avaliar proteção da branch de auditoria; não alterar sem autorização/compatibilidade com fluxo de escrita | confirmado / aberto |
| PRI-20261231-5 | P1 | Workflow de integração não automatiza npm audit | Security/DevOps + Auxiliar (#71): acordar ownership antes de tocar arquivo compartilhado | aberto |
| PRI-20261231-6 | P1 | Sem teste explícito de estorno no Quality Gate consultado | Backend/QA: mocks + SQLite temporário; parcial/total, ledger, saldo, idempotência, replay, concorrência | aberto |
| PRI-20261231-7 | P1 | Cor computada, desktop/mobile, animações e WCAG não observáveis enquanto site expira | Frontend/QA: reexecutar após recuperação; viewports 360/390/768/1440, teclado/foco, AA, reduced-motion | bloqueado |
| PRI-20261231-8 | P1 | Backup/restore e SQLite/WAL de produção não executados por falha SSH | Infra: restaurar conectividade e executar backup com checksum; restore somente em cópia isolada | bloqueado |

## Instruções acionáveis para QA / próximo agente

1. Infra: verificar reachability TCP/22 a partir do runner autorizado e do Box; identificar firewall, allowlist, rota e daemon SSH. Não desabilitar host-key checking nem alterar credenciais.
2. Infra: depois de recuperar SSH, executar preflight existente; confirmar backup por checksum/retention e restore em diretório/DB isolado. Não escrever no banco ativo.
3. Infra: executar checks de DNS, TLS, homepage, `/api/health`, headers e SHA servido; registrar UTC, origem e status. Não incluir segredos nos artefatos.
4. Repo Admin: configurar checks obrigatórios efetivos em `main`; revisar protection de `release` e branch documental. Manter checks `coordination` e `isolated-regression` na release.
5. Security/DevOps/Auxiliar: confirmar ownership antes de alterar `.github/workflows/integration-quality-gate.yml`; automatizar audit de dependências sem duplicar PR #71.
6. Backend/QA: implementar testes de refund exclusivamente com mocks e banco temporário, cobrindo parcial/total, replay de webhook, concorrência, idempotência, ledger e saldo.
7. Frontend/QA: após o site carregar, medir cores computadas, links, animações, reduced-motion, teclado, foco e contraste WCAG AA; preservar `#51E992` e preto `#070D08`; remover ciano/viridiano se encontrados.
8. QA: registrar links dos workflows e SHAs testados; separar claramente CI isolado de evidência de produção.

## Decisão

**NO-GO para produção.** Falha operacional P0 confirmada: timeout SSH no pre-deploy e timeouts HTTPS a partir do Box. O relatório documenta evidência real, mas não corrige conectividade, não altera firewall e não faz deploy. Nenhum merge, pagamento real, chamada a fornecedor ou mutação de dados de produção foi realizado.
