# Servidor de voz do DYNAMICA FITNESS (Fish Audio)

O Fish Audio não aceita pedidos de voz vindos direto do navegador ou do celular. Por isso o app fala com um
servidor pequeno e gratuito (Cloudflare Worker). Ele guarda a sua chave do Fish Audio em segredo e devolve o
áudio para o app. A chave **nunca** fica no celular.

Tempo: uns 10 minutos. Custo do Worker: grátis (100 mil pedidos por dia). O Fish Audio cobra pelo uso da voz.

## 1. Criar a chave do Fish Audio
1. Entre em https://fish.audio e faça login.
2. Abra https://fish.audio/app/api-keys e crie uma chave (API key).
3. Copie a chave e guarde. Não mande para ninguém.

## 2. Criar o Worker no Cloudflare
1. Crie uma conta grátis em https://dash.cloudflare.com
2. No menu, vá em **Workers & Pages** → **Create** → **Create Worker** (o modelo "Hello World").
3. Dê um nome, por exemplo `voz-dynamica`, e clique em **Deploy**.
4. Clique em **Edit code**, apague tudo e cole o conteúdo do arquivo `worker.js` desta pasta.
5. Clique em **Deploy**.

## 3. Colocar os segredos
No Worker, vá em **Settings** → **Variables and Secrets** → **Add**:

| Nome | Tipo | Valor |
|---|---|---|
| `FISH_API_KEY` | Secret | a chave do passo 1 |
| `APP_TOKEN` | Secret | uma senha que você inventa (ex.: 20 letras e números) |

Opcional: `ALLOWED_ORIGIN` com o endereço do seu app (ex.: `https://seuapp.com`), para só ele poder usar.

## 4. Ligar no app
1. Copie o endereço do Worker (algo como `https://voz-dynamica.SEU-NOME.workers.dev`).
2. No app: **Mais → IA · Mentor**, desça até **VOZ FISH AUDIO**.
3. Cole o endereço e a mesma senha do `APP_TOKEN`.
4. Em **Buscar voz**, procure por "grave", "narrador" ou "épico", ouça as amostras (▶) e toque em **Usar**.
5. Toque em **🔊 Testar voz** no topo da tela do mentor.

Se der erro, a linha embaixo do personagem mostra o motivo, e o mentor continua falando com a voz do Claude
ou do celular.

## Observações
- O app só mostra vozes originais: clones de personagens e de pessoas famosas ficam de fora da busca.
- Cada resposta do mentor lida em voz alta consome crédito do Fish Audio. Desligue "Falar as respostas em voz alta"
  se quiser economizar e use o 🔊 só quando quiser ouvir.
