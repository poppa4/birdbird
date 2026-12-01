/* NORDAP – Cloudflare Pages Function: the radio trainer's voice (Workers AI, binding AI).

   GET  /api/voice                                   -> { ok:true } when speech in and out can be used here
   POST /api/voice { op:'tts', text, voice }         -> audio/mpeg: the controller's words (Deepgram Aura-2)
   POST /api/voice { op:'stt', audio, prompt }       -> { ok:true, text }: the pilot's call (Whisper large-v3 turbo)
        audio: base64 WAV, 16 kHz mono 16-bit, at most 30 s. prompt: the words likely in this call (callsign spelled
        out, station, standard phrases); never numbers, so a wrong number in a readback is still heard as said.

   Why on the server: the browser's own recogniser misses ICAO words and digits ("niner", "QNH one zero one tree"), is
   missing in Firefox and weak on phones, and the browser's voices sound synthetic. The on-device models (whisper.js,
   neural.js) need 80–90 MB each, too much for a phone. Here both answer in well under a second.
   Privacy: the audio and text are sent to Cloudflare Workers AI for this one request and not stored by NORDAP.
   Controller lines are cached at the edge by their text (they repeat), so a repeated line costs nothing.
   Limits: per IP per minute and per day, and for the whole site per day (functions/_lib/api.js LIMITS). */
import { endpoint, json, readJson, limit, fail, ipOf } from '../_lib/api.js';

const TTS_MODEL = '@cf/deepgram/aura-2-en';
const STT_MODEL = '@cf/openai/whisper-large-v3-turbo';
const VOICES = ['orion', 'arcas', 'apollo', 'zeus', 'atlas', 'hermes', 'odysseus', 'orpheus', 'athena', 'thalia', 'helena', 'asteria', 'luna', 'andromeda', 'hera', 'iris'];
const MAX_TEXT = 600;            // characters in one transmission (an ATIS is the longest)
const MAX_AUDIO_B64 = 1400000;   // about 30 s of 16 kHz 16-bit mono WAV, base64
const MAX_PROMPT = 600;

const hasAI = env => !!(env && env.AI && typeof env.AI.run === 'function');

async function voiceGet(c) { return json({ ok: hasAI(c.env) }); }

async function sha(s) {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function guard(c) {
  const ip = ipOf(c.request);
  await limit(c, 'voice', ip);
  await limit(c, 'voiceday', ip);
  try { await limit(c, 'voiceall', '*'); }
  catch (e) { fail(429, 'service_limit', 'The natural voice has reached its limit for today. The browser voice is used until tomorrow.'); }
}

async function tts(c, body) {
  const text = String(body.text || '').replace(/\s+/g, ' ').trim();
  if (!text || text.length > MAX_TEXT) fail(400, 'bad_request', 'Send between 1 and ' + MAX_TEXT + ' characters.');
  const voice = VOICES.includes(body.voice) ? body.voice : 'orion';
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const key = new Request(c.url.origin + '/__voice/tts/' + voice + '/' + await sha(text));
  if (cache) { const hit = await cache.match(key); if (hit) return new Response(hit.body, { headers: hdrs(true) }); }
  await guard(c);
  let out;
  try { out = await c.env.AI.run(TTS_MODEL, { text, speaker: voice, encoding: 'mp3' }); }
  catch (e) { console.error('nordap voice: tts failed', e && e.message); fail(502, 'upstream_error', 'The voice service did not answer. The browser voice is used.'); }
  const buf = out instanceof ArrayBuffer ? out : out && typeof out.getReader === 'function' ? await new Response(out).arrayBuffer()
    : out && out.audio ? Uint8Array.from(atob(out.audio), ch => ch.charCodeAt(0)).buffer : null;
  if (!buf || !buf.byteLength) fail(502, 'upstream_error', 'The voice service gave no audio. The browser voice is used.');
  if (cache) {
    const put = cache.put(key, new Response(buf.slice(0), { headers: { 'content-type': 'audio/mpeg', 'cache-control': 'public, max-age=2592000' } }));
    if (c.waitUntil) c.waitUntil(put); else await put;
  }
  return new Response(buf, { headers: hdrs(false) });
}
const hdrs = hit => ({ 'content-type': 'audio/mpeg', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'x-nordap-cache': hit ? 'hit' : 'miss' });

async function stt(c, body) {
  const audio = String(body.audio || '');
  if (audio.length < 2000 || audio.length > MAX_AUDIO_B64 || !/^[A-Za-z0-9+/=]+$/.test(audio)) fail(400, 'bad_request', 'Send 16 kHz WAV audio, base64, at most 30 seconds.');
  const prompt = String(body.prompt || '').replace(/\s+/g, ' ').trim().slice(0, MAX_PROMPT);
  await guard(c);
  let out;
  try {
    out = await c.env.AI.run(STT_MODEL, {
      audio, task: 'transcribe', language: 'en', vad_filter: true, condition_on_previous_text: false,
      beam_size: 5, initial_prompt: prompt || undefined
    });
  } catch (e) { console.error('nordap voice: stt failed', e && e.message); fail(502, 'upstream_error', 'Speech recognition did not answer. Try again, or type the call.'); }
  return json({ ok: true, text: String(out && out.text || '').replace(/\s+/g, ' ').trim() });
}

async function voicePost(c) {
  if (!hasAI(c.env)) fail(503, 'not_configured', 'The natural voice is not switched on for this site.');
  const body = await readJson(c.request, true, MAX_AUDIO_B64 + 4000);
  if (body.op === 'tts') return tts(c, body);
  if (body.op === 'stt') return stt(c, body);
  fail(400, 'bad_request', 'op must be tts or stt.');
}

const inner = endpoint({ GET: voiceGet, POST: voicePost });
export function onRequest(ctx) {
  // the availability check never fails loudly
  if (ctx.request.method === 'GET' && !(hasAI(ctx.env) && ctx.env.DB)) return json({ ok: false });
  return inner(ctx);
}
export const _test = { VOICES, MAX_TEXT, MAX_AUDIO_B64, TTS_MODEL, STT_MODEL };
