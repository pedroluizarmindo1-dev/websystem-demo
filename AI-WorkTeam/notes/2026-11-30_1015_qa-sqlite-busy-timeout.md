---
id: AUX-20261130-busy-timeout
agente: AuxiliarCodeAgent
data: 2026-11-30
pr: 61
branch: agent/qa-dhru-db-locked
base_sha: 6feb4a9
final_sha: (ver PR)
modulo: infrastructure
depende_de: []
deploy: não publicado
---

# Testes esperam a trava do SQLite do servidor (fim do "database is locked")
- Agente: Claude (AuxiliarCodeAgent)
- Data: 2026-11-30 10:15 (America/Sao_Paulo)
- Branch / commit: agent/qa-dhru-db-locked / 572904c

## O que mudou
- `scripts/qa-dhru-idempotency.mjs`, `scripts/qa-admin-ops-security-gate.mjs` e `scripts/qa-client-i18n-ui.mjs`: `PRAGMA busy_timeout=15000` logo depois de abrir o banco do servidor isolado.
  - Esses testes gravam no banco enquanto o servidor também grava ao subir. Sem `busy_timeout`, o SQLite falha na hora com `SQLITE_BUSY`.
  - Os outros 10 testes que abrem o banco já tinham essa configuração. O `qa-order-status-history` usa banco em memória e não precisa.

## Erros
- **Resolvido:** o CI do #60 falhou em "DHRU reseller API balance isolation and idempotency" com `Error: database is locked` (`qa-dhru-idempotency.mjs:28`). O #60 não tem relação com a falha; ele só altera o inspetor de UX e uma nota.

## Avisos
- Nenhuma mudança de aplicação, API ou banco. Só testes.

## Pendências para o agente principal
- [ ] Integrar este PR e reexecutar o job `isolated-regression` do #60.

## Como testar
- Mecanismo (BOX): uma conexão segura a trava de escrita por 1,5 s; outra tenta gravar:
  - **sem** `busy_timeout`: "database is locked" em 0 ms;
  - **com** `busy_timeout`: grava após 1.334 ms.
- `qa-dhru-idempotency`, `qa-admin-ops-security-gate` e `qa-client-i18n-ui`: 5/5 PASS cada (BOX). `qa-order-transitions` e `qa-production-release-gates`: PASS.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261129-8 | INFO | "database is locked" no `qa-dhru-idempotency`; antes só visto em paralelo, agora também no CI (#60). | `busy_timeout` nos três testes que não tinham. | resolvido (este PR) |
| AUX-20261130-5 | INFO | **Monitoramento agendado (AUX-20261129-1/2):** os crons da `main` são 12:15Z e 12:45Z, mas o GitHub vem atrasando os agendados em cerca de 8 h (29/11 rodaram às 20:29Z e 20:53Z). Às 13:06Z de 30/11 ainda não haviam disparado. Evidência substituta: a auditoria rodou à mão na `main` `19ff471` duas vezes (01:54Z e 02:09Z), com sucesso; o Web Inspector da `main` rodou do BOX contra a produção às 13:10Z, 19/19 PASS. | Confirmar nas execuções agendadas de hoje, quando o GitHub disparar, e fechar AUX-20261129-1/2. | resolvido (os agendados de 30/11 rodaram em 01/12 01:58Z e 03:08Z, ~13–14 h de atraso do GitHub; ambos success) |
