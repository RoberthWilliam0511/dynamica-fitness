/* Servidor de voz do DYNAMICA FITNESS (Cloudflare Worker, grátis).
   Guarda a chave do Fish Audio em segredo e devolve o áudio (mp3) para o app.
   O navegador não consegue chamar o Fish Audio direto (bloqueio de CORS), por isso este intermediário existe.

   Segredos/variáveis no painel do Worker (Settings → Variables and Secrets):
     FISH_API_KEY   (secreto, obrigatório)  chave criada em https://fish.audio/app/api-keys
     APP_TOKEN      (secreto, recomendado)  uma senha qualquer; a mesma vai no app, para ninguém mais usar seu crédito
     FISH_VOICE_ID  (opcional)              voz padrão, se o app não mandar uma
     FISH_MODEL     (opcional)              modelo do Fish Audio; padrão s2.1-pro
     ALLOWED_ORIGIN (opcional)              endereço do seu app (ex.: https://meuapp.com); padrão: qualquer origem
*/
export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-App-Token',
      'Access-Control-Max-Age': '86400'
    };
    const erro = (status, msg) => new Response(JSON.stringify({erro: msg}), {status, headers: {...cors, 'Content-Type': 'application/json'}});

    if (req.method === 'OPTIONS') return new Response(null, {headers: cors});
    if (req.method !== 'POST') return erro(405, 'Use POST');
    if (!env.FISH_API_KEY) return erro(500, 'FISH_API_KEY não configurada no Worker');
    if (env.APP_TOKEN && req.headers.get('X-App-Token') !== env.APP_TOKEN) return erro(401, 'Senha do app incorreta');

    let body;
    try { body = await req.json(); } catch (e) { return erro(400, 'JSON inválido'); }
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const voice = typeof body.voice === 'string' && /^[a-f0-9]{32}$/i.test(body.voice) ? body.voice : env.FISH_VOICE_ID;
    if (!text) return erro(400, 'Texto vazio');
    if (text.length > 2000) return erro(400, 'Texto longo demais (máx. 2.000 caracteres)');
    if (!voice) return erro(400, 'Nenhuma voz escolhida');
    const speed = Math.min(1.3, Math.max(0.7, +body.speed || 1));

    const r = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + env.FISH_API_KEY,
        'Content-Type': 'application/json',
        'model': env.FISH_MODEL || 's2.1-pro'
      },
      body: JSON.stringify({
        text, reference_id: voice, format: 'mp3', mp3_bitrate: 64,
        latency: 'balanced', normalize: true, language: 'pt-BR',
        prosody: {speed, volume: 0, normalize_loudness: true}
      })
    });
    if (!r.ok) {
      const t = await r.text().catch(() => '');
      return erro(r.status, 'Fish Audio respondeu ' + r.status + (t ? ': ' + t.slice(0, 200) : ''));
    }
    return new Response(r.body, {headers: {...cors, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store'}});
  }
};
