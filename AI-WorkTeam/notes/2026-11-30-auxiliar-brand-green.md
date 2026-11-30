---
id: AUX-20261130-brand-green
agente: AuxiliarCodeAgent
data: 2026-11-30
pr: 59
branch: agent/frontend-brand-green
base_sha: 6feb4a9
final_sha: (ver PR)
modulo: frontend
depende_de: []
deploy: não publicado
---

# Verde do logo no lugar do ciano; tokens centrais; contraste AA

Detalhes e evidência: `AI-WorkTeam/daily/2026-11-30.md`, seção 1.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| AUX-20261130-1 | AVISO | A diretriz anterior do Principal (PRI, azul `#3B82F6`) foi **substituída** pelo proprietário em 30/11: verde do logo e preto. | Implementado neste PR com `#51e992` e as demais paradas do gradiente do logo. | resolvido (este PR) |
| AUX-20261130-2 | ERRO | Botões primários com contraste insuficiente ou texto invisível, por cascata CSS (`.ut-home a`, `.ss-page a`, `.hp-menu-panel a` venciam o componente). Afetava home (CTAs, link de pular, menu do celular), catálogo ("Ver detalhes") e detalhe do serviço ("Solicitar este serviço"). | Corrigido com regras mais específicas. Falhas AA: 22 → 0. | resolvido (este PR) |
| AUX-20261130-3 | INFO | As regras `.X a{color:…}` com especificidade (0,1,1) vencem qualquer classe isolada de botão em `<a>`. | Em componentes novos sobre `<a>`, use seletor `a.classe` ou tokens no próprio componente. | aceito |
| AUX-20261130-4 | INFO | Ainda há HEX literais em CSS e HTML inline (superfícies e tons). Os tons da marca estão centralizados; as superfícies, não. | Centralizar as superfícies numa etapa de UX, sem mudança visual. | aberto |

## Revisão da Área do Cliente

| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261130-10 | ERRO | Em 390 px, a mensagem flutuante de status interceptava o clique em Gerar PIX. Reproduzido com o simulador: `elementFromPoint` retornava `#msg` no centro do botão e a requisição não saía. | Permitir que cliques atravessem o aviso sem controles interativos. A regressão `qa-mazzopay-isolated` percorre o fluxo no celular. | resolvido (#59) |
