---
id: AUX-20261201-monitoring
agente: AuxiliarCodeAgent
data: 2026-12-01
pr: (ver PR)
branch: agent/docs-monitoring-confirmed
base_sha: 81b5feb
final_sha: (ver PR)
modulo: infrastructure
depende_de: [53]
deploy: não publicado
---

# Monitoramento agendado confirmado depois do #53
- Agente: Claude (AuxiliarCodeAgent)
- Data: 2026-12-01 09:05 (America/Sao_Paulo)
- Branch / commit: agent/docs-monitoring-confirmed / (ver PR)

## O que mudou
- Só documentação: estados de AUX-20261129-1, AUX-20261129-2 e AUX-20261130-5 atualizados para resolvido, com o id de cada execução.

## Erros
- Nenhum.

## Avisos
- Os agendados de 30/11 (crons 12:15Z e 12:45Z) só rodaram às 01:58Z e 03:08Z de 01/12, com cerca de 13–14 h de atraso. O de pré-deploy (cron 03:15Z) rodou às 13:25Z. O GitHub não garante o horário dos `schedule`: um monitoramento que precise de hora certa deve usar outro disparador.
- Produção ainda em `6feb4a9` (conferido às 09:00 BRT de 01/12). O bug do extrato (#58) continua publicado.

## Pendências para o agente principal
- [ ] Deploy de um SHA que inclua o #58.

## Como testar
- `gh api 'repos/pedroluizarmindo1-dev/websystem-demo/actions/runs?event=schedule&per_page=6'`.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261201-1 | INFO | Os agendados do GitHub atrasaram de 10 a 14 h em 29–30/11. Falhas de produção podem ser vistas com até um dia de atraso. | Se a detecção precisar ser rápida: monitor externo (uptime) ou cron no próprio host, apenas para leitura. Decisão do proprietário. | aberto |
