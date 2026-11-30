---
id: AUX-20261129-qa-port
agente: AuxiliarCodeAgent
data: 2026-11-29
pr: (ver PR)
branch: agent/qa-client-isolated-port
base_sha: 870c2d0
final_sha: (ver PR)
modulo: infrastructure
depende_de: []
deploy: não publicado
---

# qa-client-isolated: porta livre do sistema e diagnóstico quando o servidor não sobe

## O que mudou
- `scripts/lib/free-port.mjs` (novo): `freePort()` pede ao sistema uma porta TCP livre (`listen(0)`).
- `scripts/qa-client-isolated.mjs`:
  - usa `freePort()` no lugar da porta sorteada em 36000–36999;
  - consome stdout e stderr do servidor;
  - para de esperar se o servidor sair;
  - a janela de espera vai de 45 para 120 tentativas;
  - a mensagem de erro diz se o servidor saiu (e com qual código) e inclui as 5 últimas linhas do log.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261129-4 | INFO | `qa-client-isolated` falhava às vezes com "API failed to start", sem causa. **Causa reproduzida:** com a porta sorteada ocupada, o servidor sai com `EADDRINUSE` e o teste espera até estourar o tempo. Com as 1.000 portas 36000–36999 ocupadas por um bloqueador, a versão antiga falha sempre e a nova passa. | Corrigido neste PR. | resolvido (este PR) |
| AUX-20261129-5 | INFO | Outros 15 testes isolados ainda sorteiam portas em faixas que se sobrepõem (ex.: `qa-admin-ops-isolated` 36000–36899; `qa-home-ui`, `qa-layout-audit` e `qa-client-i18n-ui` 37500–37799). O orquestrador roda em série, então o risco vem de processos que sobram, não de choque entre testes. | Adotar `freePort()` aos poucos, quando cada teste for tocado. Não mudados aqui para não conflitar com PRs abertos. | aberto |

## Testes (BOX, integração `870c2d0` + este PR)
- Bloqueador ocupando 36000–36999: antes **FAIL** ("API failed to start"), depois **PASS**.
- `qa-client-isolated` 5/5 PASS; `agents-orchestrator` PASS; `qa-order-transitions` e `qa-production-release-gates` PASS.
