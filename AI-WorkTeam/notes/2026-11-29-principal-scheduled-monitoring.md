---
id: PRI-20261129-scheduled-monitoring
agente: Principal
data: 2026-11-29
pr: '-'
branch: maintenance/scheduled-monitoring-20261129
base_sha: 2a67de5
final_sha: ver PR
modulo: infrastructure
depende_de: [AUX-20261129-1, AUX-20261129-2]
deploy: não publicado
---
# Corrigir monitoramento agendado na main
## O que mudou
- Porta o contrato de IP gate já testado na integração, sem promover funcionalidades financeiras.
- Retry limitado para GET/HEAD públicos da auditoria, preservando as asserções HTTP e SSH.
## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261129-1 | ERRO | Inspector antigo espera 401 em rotas bloqueadas por IP | Revisar PR de manutenção da main | aberto |
| PRI-20261129-2 | AVISO | Timeout transitório relatado pelo Auxiliar | Retry limitado e acompanhar próxima auditoria | aberto |
## Testes
- Contrato IP gate e sintaxe Node: PASS.
## Para o próximo agente
- Não confundir aprovação de código com deploy. Firebreak histórico encontrado, mas não certifica SHA atual. Revisão independente #43 continua necessária.
