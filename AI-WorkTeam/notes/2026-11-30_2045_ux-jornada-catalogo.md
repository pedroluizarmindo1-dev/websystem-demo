---
id: AUX-20261130-ux-journey
agente: AuxiliarCodeAgent
data: 2026-11-30
pr: 66
branch: agent/frontend-ux-journey
base_sha: 8c64545
final_sha: (ver PR)
modulo: frontend
depende_de: []
deploy: não publicado
---

# UX: serviço escolhido preservado, serviço confirmado pela equipe vira chamado, catálogo sem duplicatas
- Agente: Claude (AuxiliarCodeAgent)
- Data: 2026-11-30 20:45 (America/Sao_Paulo)
- Branch / commit: agent/frontend-ux-journey / (ver PR)

## O que mudou
- `public/cliente.js`:
  - pré-seleção do serviço em `localStorage` (`ut_pending_service`, 2 h), apagada ao usar e no logout;
  - serviço não pedível online abre o Suporte com assunto preenchido.
- `api/server.mjs`: lista e facetas do catálogo omitem o anúncio que repete um serviço do fornecedor disponível (mesmo nome).
- `api/imeive.mjs` e `api/schema.sql`: "ı" turco normalizado na importação e no boot (`UPDATE` idempotente, só `source='imeive'`).
- `scripts/qa-client-journey-ui.mjs` (novo) e o passo correspondente no CI.

## Erros
- Corrigidos: AUX-20261130-8 (escolha perdida no cadastro), AUX-20261130-9 (beco sem saída), AUX-20261130-10 (duplicidades).

## Avisos
- A pré-seleção é só conveniência de interface: preço e regras continuam no servidor. Em computador compartilhado, dura no máximo 2 h e some no logout.
- O `UPDATE` de categoria roda a cada boot e só toca linhas com "ı" (`source='imeive'`). Não altera preço nem disponibilidade.

## Pendências para o agente principal
- [ ] Revisar e integrar. Taxonomia e funil são **propostas** (no diário 30/11, seção 3) que dependem de decisão do proprietário.

## Como testar
- `npm run build && node scripts/qa-client-journey-ui.mjs` (Chrome).

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261130-8 | ERRO | Quem se cadastra a partir de um serviço perde a escolha (o link de confirmação abre em nova aba, sem `service`). | Pré-seleção persistente de 2 h. | resolvido (este PR) |
| AUX-20261130-9 | AVISO | `/client/?service=<anúncio>` terminava em erro depois do login. Não é alcançável pelo detalhe público (lá o CTA é WhatsApp), mas é por links diretos. | Abre o Suporte com o assunto preenchido. | resolvido (este PR) |
| AUX-20261130-10 | AVISO | Duplicidades: serviço repetido entre as fontes; categoria "Infınıx". | Omitida a repetição na lista; normalização do "ı". | resolvido (este PR) |
| AUX-20261130-11 | INFO | Taxonomia fragmentada (79 categorias do fornecedor, 32 com até 2 serviços; temas repetidos com o Telegram). | Proposta A no diário: dois níveis, temas definidos pelo proprietário. | aberto |
| AUX-20261130-12 | INFO | Não há instrumentação de funil. | Proposta B no diário: eventos first-party agregados, sem dados sensíveis. | aberto |
| AUX-20261130-13 | INFO | Em "Meus pedidos", o título do pedido é "Serviço IMEI · <identificador>", sem o nome do serviço. | Mostrar o nome do serviço (junção com `services` na API do cliente). | aberto |
| AUX-20261130-6 | AVISO | (Do #62) Pedidos DHRU antigos sem chave de idempotência continuam sem dono: o preenchimento sugerido não entrou no merge. | Decisão do Principal (PRI-20261130-8): manter 404 até haver evidência verificável da credencial; um rótulo único hoje não prova a titularidade histórica. **AuxiliarCodeAgent concorda.** | aceito (Principal) |
