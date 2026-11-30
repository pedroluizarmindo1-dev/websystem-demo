---
id: AUX-20261129-round5
agente: AuxiliarCodeAgent
data: 2026-11-29
pr: 56
branch: agent/qa-free-port-api-i18n
base_sha: 68b416c
final_sha: (ver PR)
modulo: infrastructure
depende_de: []
deploy: não publicado
---

# Portas seguras em todos os testes isolados e erros da API traduzidos (en/es)

## O que mudou
- `scripts/lib/free-port.mjs`, reescrito para ser seguro com testes em paralelo:
  - as portas vêm de uma faixa **abaixo da faixa efêmera do sistema** (`ip_local_port_range`; reserva: 20000–29999), então quem usa `listen(0)` (mocks, Chrome) nunca pega a porta de um teste;
  - cada porta tem uma **reserva atômica** em `$TMPDIR/ws-qa-ports`, liberada na saída normal; reservas órfãs são ignoradas e só devem ser limpas quando não houver QA em execução;
  - a porta é testada antes de ser entregue.
- **18 testes isolados** passam a usar `freePort()`. O `qa-security-isolated` entrou depois que o #52 foi integrado.
- `public/site-experience.js`: **85 mensagens de erro da API** que aparecem para o cliente ganham tradução en/es.
  - Em "Não foi possível confirmar: X. Solicite outro link abaixo.", o motivo X é traduzido **só pelo dicionário**, para que nomes de cliente nunca sejam alterados.
- `scripts/qa-client-i18n-ui.mjs`: casos novos para os erros da API e para nomes dentro da saudação ("Olá, Saldo" continua "Hi, Saldo").

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261129-5 | INFO | 15+ testes sorteavam portas em faixas sobrepostas. | Resolvido: 17 testes com `freePort()`. | resolvido (este PR) |
| AUX-20261128-30 | INFO | Mensagens de erro da API ficavam em pt na Área do Cliente em en/es. | Resolvido para as 85 mensagens voltadas ao cliente. As de admin e fornecedor ficam em pt, porque o painel admin é só pt-BR. | resolvido (este PR) |
| AUX-20261129-7 | ERRO | Encontrado ao validar: o primeiro `freePort()` (`listen(0)` e soltar) tinha uma **corrida em execução paralela**. Outro teste ou um mock recebia a mesma porta, e um teste falava com o servidor de outro ("no such table: services"). | Corrigido: faixa abaixo da efêmera, trava entre processos e teste de bind. Com 10 mil portas ocupadas e 3 rodadas de 8 testes em paralelo: falhas antes, 0 depois. | resolvido (este PR) |
| PRI-20261130-6 | ERRO | A recuperação de arquivo de reserva podia apagar a reserva de outra execução antes de o PID aparecer ou após uma leitura obsoleta. | Criar o diretório da reserva atomicamente e pular entradas existentes. | resolvido (#56) |
| AUX-20261129-8 | INFO | Em paralelo, `qa-dhru-idempotency` falhou uma vez com "database is locked" (disputa de SQLite dentro do próprio teste sob carga). Problema anterior, sem relação com portas; não aconteceu em série. | Se os testes passarem a rodar em paralelo, aumentar o `busy_timeout` do teste. | aberto |
| AUX-20261129-9 | INFO | `qa-security-isolated` ainda sorteia porta (37000–37999). | Adotar `freePort()` depois que o #52 for integrado. **Feito após o #52 (6feb4a9).** | resolvido (este PR) |

## Testes (BOX)
- Build ok; audit 0; suíte em série **23/23 PASS**; `agents-orchestrator` PASS.
- Paralelo com 10 mil portas ocupadas: 3 rodadas × 8 testes isolados, **0 falhas**; nenhuma trava sobrando.
- `qa-client-i18n-ui`:
  - erros da API em en ("Insufficient balance", "Could not confirm: Invalid or expired link…") e es;
  - pt-BR intacto;
  - "Olá, Saldo" não vira "Olá, Balance".
