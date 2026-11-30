---
id: AUX-20261129-round3
agente: AuxiliarCodeAgent
data: 2026-11-29
pr: 46
branch: agent/orders-supplier-supervised
base_sha: 5d72f5c
final_sha: (ver PR #46)
modulo: infrastructure
depende_de: [43, 45, 46, 52]
deploy: não publicado
---

# Rodada 3: revisão do #52, CI agendado da produção e pilha atualizada com o #51

## O que foi feito
- **#52 (Principal) aprovado** em `72bf6d7`, depois de reproduzir no BOX:
  - o job de release (`agents-orchestrator` seguido de `qa-client-i18n-ui`), que não roda em PR;
  - um ensaio de upgrade do `auth.sqlite` com rollback;
  - o teste do cookie `Secure` atrás de proxy.
  - O gate Firebreak, declarado pelo próprio PR, continua pendente.
- **Pilha atualizada** com a integração `5d72f5c` (#51), por merge normal e sem conflitos:
  - #43 `2392be0`, #45 `c0d2207`, #46 `800c25b` + esta nota;
  - árvore final `764ae2f`, idêntica no BOX;
  - a pilha também combina sem conflito com o #52.
- Testes no candidato final:
  - build ok; audit 0;
  - 17 regressões PASS;
  - regressão da carteira 11/11;
  - **ensaio de migração e rollback** (base de `b5eb4bd` → pilha → `b5eb4bd`) PASS.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261129-1 | AVISO | **Web Inspector agendado falha todo dia desde 23/11**: "API privada / Fornecedor / Diagnóstico protegidos sem login" esperam 401. A produção responde **404**, o bloqueio por IP do admin (#11), que é mais restritivo e está correto. Os workflows agendados rodam a partir da `main` (`2a67de5`, de 22/11, 59 commits atrás). A integração já tem o script corrigido (`isAdminIpGateStatus`). | Principal ou dono: atualizar a `main` na promoção do release, ou apontar os agendados para a integração. Não é falha de segurança: o revisor conferiu do BOX que todas as rotas privadas dão 404 e `/api/client/wallet` dá 401. | aberto (correção do #53 integrada na `main` em 19ff471; confirmar na execução agendada de 30/11 12:15Z) |
| AUX-20261129-2 | AVISO | **Auditoria pós-deploy de 29/11 20:53Z falhou por timeout** (curl 28, 15 s) na primeira rota. A de 28/11 passou. O revisor repetiu as 11 checagens do BOX às ~00:20Z: todas OK, health em ~0,5 s, `commit b5eb4bd`. | Provável instabilidade de rede; acompanhar a próxima execução agendada. Se repetir, investigar Nginx ou VPS. | aberto (correção do #53 integrada na `main` em 19ff471; confirmar na execução agendada de 30/11 12:45Z) |
| AUX-20261129-3 | INFO | O `node:sqlite` (Node 24) abre bases com `foreign_keys=1` por padrão. A FK de `sessions` já era aplicada em produção. O `PRAGMA` do #52 é defesa explícita, sem mudança de comportamento. | Nenhuma. Ao abrir conexões com `enableForeignKeyConstraints:false`, documentar o motivo. | aceito |
| AUX-20261129-4 | INFO | `qa-client-isolated` dentro do `agents-orchestrator` falhou uma vez com "API failed to start" e passou em duas repetições. Causa provável: porta aleatória em 36000–36999 e janela de cerca de 11 s para subir o servidor, apertada com testes em paralelo. | Tarefa futura: porta livre via `listen(0)` ou retry de porta, e janela maior. Não bloqueia. | resolvido (#54 integrado em 71b9eef) |
| AUX-20261128-34 | INFO | PRs com código do AuxiliarCodeAgent (#43, #45, #46) continuam aguardando aprovação do dono ou do Principal. | Ordem #43 → #45 → #46. | resolvido (1dcc5fe) |
