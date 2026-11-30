---
id: PRI-20261129-qa-palette
agente: Principal
data: 2026-11-29
pr: 57
branch: docs/qa-viridian-palette-20261129
base_sha: 6feb4a98667d88c3705612867ff9940c7022c962
final_sha: pendente (ver commit do PR)
modulo: frontend
depende_de: []
deploy: não publicado
---
# QA visual — substituição do verde viridiano

## O que mudou
- Relatório de recomendação, sem alteração de CSS. A proposta inicial foi azul elétrico #3B82F6 para substituir o destaque verde atual (incluindo #2DD4BF), mantendo o fundo escuro.
- **Atualização de direção em 30/11:** a diretriz atual passou a ser verde extraído do logo + preto, sem ciano/viridiano; a implementação correspondente está na PR #59. O azul permanece como proposta histórica, não como decisão vigente.
- Reservar verde para sucesso, créditos e confirmações; vermelho para erros e débitos, âmbar para pendências. Não depender exclusivamente de cor.
- Proposta histórica de tokens: accent #3B82F6, hover #2563EB, focus #93C5FD. Validar contraste antes de escolher texto sobre cada fundo; branco sobre #3B82F6 não atende AA para texto normal.

## Achados
| ID | Severidade | Descrição | Ação / responsável | Estado |
|---|---|---|---|---|
| PRI-20261129-3 | INFO | Destaque viridiano compartilhado por ações e estados financeiros | QA: comparar a proposta histórica com o tema vigente, preservar semântica financeira | supersedido pela diretriz do logo em #59 |
| PRI-20261129-4 | AVISO | Extrato independente rotula débitos e estornos como depósitos | QA/frontend: validar e corrigir sinal, tipo, saldo e mensagens | correção proposta em #58; aguardando merge e publicação |
| PRI-20261129-5 | AVISO | Reveal limitado a telas a partir de 720px | QA: testar mobile, movimento reduzido, foco e ausência de conteúdo invisível | aberto |

## Testes
- Revisão estática de wallet.js, wallet.html, site-shell.css, unlocker-premium.css e site-experience.js; sem teste visual autenticado nesta rodada.
- QA deve acessar o site em desktop e mobile (390, 768, 1440 px), capturar antes/depois de home, catálogo, login, área do cliente, carteira e checkout; verificar contraste WCAG AA, foco, hover, disabled, loading, erros e reduced motion.
- Usar dados simulados, sem PIX real nem envio ao fornecedor. Validar saldo, créditos, débitos, estornos e prevenção de cobrança duplicada.
- A PR #58 adiciona regressão de navegador para o extrato avulso em pt-BR/en; o estado permanece pendente até merge e publicação.

## Para o próximo agente
- Quality Assurance: produzir evidência visual e recomendar aprovação ou ajustes antes de implementar mudanças adicionais de paleta. Centralizar tokens CSS e evitar substituição global indiscriminada.
- A revisão estética é posterior e não bloqueia o deploy funcional autorizado; os gates técnicos e financeiros permanecem obrigatórios.
