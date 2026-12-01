# Plano de melhorias — DYNAMICA FITNESS (combinado em 01/12/2026)

## Etapa 1 — Perfis por senha (sem custo, sem conta)
- Cada código de acesso abre um perfil separado: 0511 → Roberth, outro código → namorada.
- Cada perfil tem seus próprios treinos, XP, dieta, fotos e mentor. Mesmo celular ou celulares diferentes.
- Dados atuais vão para o perfil de quem já usa o app.

## Etapa 2 — Missões diárias personalizadas
- Botão "Nova missão": você escreve o hábito (ex.: ler 10 páginas). Vale +2 XP fixo, como as outras.
- Dá para remover e reordenar. Bônus de "todas feitas" continua.

## Etapa 3 — Lembretes + relatório semanal
- Lembretes no horário escolhido (creatina, protetor, dentes, treino). Android: funciona bem. iPhone: só com o app instalado na tela inicial.
- Relatório todo domingo na janela do Sistema: XP, recordes, volume por músculo, peso, dieta, metas da semana.

## Etapa 4 — Vozes
- Remover o Fish Audio.
- Seletor com TODAS as vozes instaladas no celular (variam por aparelho) + ajustes de tom e velocidade, com botão de ouvir cada uma.

## Etapa 5 — Código de barras
- Botão "Escanear" na dieta: câmera lê o código, busca no Open Food Facts e preenche o alimento.

## Etapa 6 — Mentor IA grátis, sem depender do Claude
- Usar a API do Google Gemini (plano grátis, com limite diário) por um servidor Cloudflare grátis que esconde a chave.
- Aceita fotos: também serve para reconhecer prato por foto (estimativa, não exata).
- Você cria: conta Google AI Studio (chave grátis) + conta Cloudflare. Eu faço todo o resto.

## Etapa 7 — Backup/sincronização na nuvem
- Servidor grátis (Cloudflare Worker + armazenamento KV, mesmo servidor da etapa 6).
- Cada perfil sincroniza sozinho; ao trocar de celular, entra com a senha e os dados voltam.
- Segurança: a senha de 4 dígitos sozinha é fraca para nuvem. Cada perfil terá também uma "chave de recuperação" longa, gerada uma vez e guardada por você.
- Você cria a conta Cloudflare; eu configuro e publico.

Ordem sugerida: 1 → 2 → 3 → 4 → 5 (só código, sem contas) → 6 → 7 (precisam das contas).
