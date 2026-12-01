/* Servidor do DYNAMICA FITNESS (Cloudflare Worker, grátis)
   - /sync/<id>  guarda e devolve os dados de cada perfil. Os dados chegam CRIPTOGRAFADOS pelo app
                 (a chave de recuperação nunca sai do celular), então nem o servidor consegue lê-los.
   - /ia         mentor e funções de IA do app usando o Google Gemini (plano grátis), com a chave escondida aqui.
   Configuração (wrangler.toml + segredo): KV "DADOS" e o segredo GEMINI_API_KEY. Opcional: GEMINI_MODEL. */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Sync-Id',
  'Access-Control-Max-Age': '86400'
};
const json = (obj, status = 200) => new Response(JSON.stringify(obj), {status, headers: {...CORS, 'Content-Type': 'application/json'}});
const ID_OK = /^[a-f0-9]{64}$/;

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, {headers: CORS});
    const url = new URL(req.url);

    // ---------- sincronização ----------
    const m = url.pathname.match(/^\/sync\/([a-f0-9]{64})$/);
    if (m) {
      const id = m[1];
      if (req.method === 'GET') {
        const v = await env.DADOS.get('perfil:' + id);
        return v ? new Response(v, {headers: {...CORS, 'Content-Type': 'application/json'}}) : json({vazio: true}, 404);
      }
      if (req.method === 'PUT') {
        const txt = await req.text();
        if (txt.length > 20 * 1024 * 1024) return json({erro: 'Dados grandes demais'}, 413);
        let b; try { b = JSON.parse(txt); } catch (e) { return json({erro: 'JSON inválido'}, 400); }
        if (typeof b.blob !== 'string' || typeof b.salvoEm !== 'number') return json({erro: 'Formato inválido'}, 400);
        await env.DADOS.put('perfil:' + id, JSON.stringify({salvoEm: b.salvoEm, blob: b.blob}));
        return json({ok: true, salvoEm: b.salvoEm});
      }
      return json({erro: 'Método não permitido'}, 405);
    }

    // ---------- dupla: espaço compartilhado (criptografado) entre dois perfis ----------
    const d = url.pathname.match(/^\/duo\/([a-f0-9]{64})(?:\/([a-z0-9]{1,16}))?$/);
    if (d) {
      const k = 'duo:' + d[1];
      if (req.method === 'GET' && !d[2]) {
        const v = await env.DADOS.get(k);
        return new Response(v || '{}', {headers: {...CORS, 'Content-Type': 'application/json'}});
      }
      if (req.method === 'PUT' && d[2]) {
        const id = req.headers.get('X-Sync-Id') || '';
        if (!ID_OK.test(id) || !(await env.DADOS.get('perfil:' + id))) return json({erro: 'Ative a sincronização no app.'}, 401);
        const txt = await req.text();
        if (txt.length > 400 * 1024) return json({erro: 'Dados grandes demais'}, 413);
        let b; try { b = JSON.parse(txt); } catch (e) { return json({erro: 'JSON inválido'}, 400); }
        if (typeof b.blob !== 'string') return json({erro: 'Formato inválido'}, 400);
        let tudo = {}; try { tudo = JSON.parse((await env.DADOS.get(k)) || '{}'); } catch (e) {}
        if (!tudo[d[2]] && Object.keys(tudo).length >= 2) return json({erro: 'Essa dupla já tem dois membros.'}, 409);
        tudo[d[2]] = {em: Date.now(), blob: b.blob};
        await env.DADOS.put(k, JSON.stringify(tudo));
        return json({ok: true});
      }
      return json({erro: 'Método não permitido'}, 405);
    }

    // ---------- IA (Gemini) ----------
    if (url.pathname === '/ia' && req.method === 'POST') {
      const id = req.headers.get('X-Sync-Id') || '';
      if (!ID_OK.test(id) || !(await env.DADOS.get('perfil:' + id))) return json({erro: 'Ative a sincronização no app para usar o mentor.'}, 401);
      if (!env.GEMINI_API_KEY) return json({erro: 'GEMINI_API_KEY não configurada no servidor'}, 500);
      let b; try { b = await req.json(); } catch (e) { return json({erro: 'JSON inválido'}, 400); }
      const turns = Array.isArray(b.turns) ? b.turns.slice(-30) : [];
      if (!turns.length) return json({erro: 'Mensagem vazia'}, 400);
      const contents = turns.map(t => ({role: t.role === 'assistant' ? 'model' : 'user', parts: [{text: String(t.content || '').slice(0, 60000)}]}));
      const imgs = Array.isArray(b.images) ? b.images.slice(0, 4) : [];
      for (const im of imgs) if (im && typeof im.data === 'string' && /^image\//.test(im.mime || '')) contents[contents.length - 1].parts.push({inline_data: {mime_type: im.mime, data: im.data}});
      // tenta vários modelos grátis: se um estiver lotado, sem cota ou fora do ar, passa para o próximo
      const modelos = [env.GEMINI_MODEL, 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-3.8-flash-lite', 'gemini-flash-lite-latest'].filter((x, i, a) => x && a.indexOf(x) === i);
      let r, j = {};
      for (const model of modelos) {
        r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY},
          body: JSON.stringify({contents, generationConfig: {temperature: 0.7, maxOutputTokens: 2048, ...(b.json ? {responseMimeType: 'application/json'} : {})}})
        });
        j = await r.json().catch(() => ({}));
        if (r.ok || ![404, 429, 500, 502, 503, 504, 524].includes(r.status)) break;
      }
      if (!r.ok) return json({erro: r.status === 429 ? 'Limite grátis do Gemini atingido por agora. Tente mais tarde.' : (j.error && j.error.message) || ('Gemini respondeu ' + r.status)}, r.status === 429 ? 429 : 502);
      const text = ((j.candidates || [])[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
      return json({text: text || 'Sem resposta.'});
    }

    if (url.pathname === '/') return json({ok: true, app: 'DYNAMICA FITNESS'});
    return json({erro: 'Não encontrado'}, 404);
  }
};
