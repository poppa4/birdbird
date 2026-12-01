/* Unit tests for the radio trainer's voice, functions/api/voice.js: node --test tests/voice.test.mjs
   D1 mocked on node:sqlite (tests/lib/d1mock.mjs), Workers AI mocked with a stand-in binding. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { makeD1 } from './lib/d1mock.mjs';
import { onRequest, _test as T } from '../functions/api/voice.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://nordap.eu';
function world(o) {
  o = o || {};
  const calls = [];
  const AI = { run: async (model, input) => { calls.push({ model, input }); if (o.fail) throw new Error('boom');
    if (model === T.TTS_MODEL) return new Response(new Uint8Array([0xff, 0xfb, 1, 2, 3])).body;
    return { text: ' Lima November Alfa Echo, runway 36, cleared for take-off. ' }; } };
  const env = Object.assign({}, o.noDb ? {} : { DB: makeD1(join(ROOT, 'migrations')) }, o.noAI ? {} : { AI });
  async function call(method, body, h) {
    const hd = new Headers(Object.assign({ origin: ORIGIN }, h || {})); if (body !== undefined) hd.set('content-type', 'application/json');
    const res = await onRequest({ request: new Request(ORIGIN + '/api/voice', { method, headers: hd, body: body === undefined ? undefined : JSON.stringify(body) }), env, waitUntil: () => {} });
    return res;
  }
  return { env, calls, call };
}
const WAV = 'UklGR' + 'A'.repeat(4000);

test('GET says whether the voice can be used', async () => {
  assert.deepEqual(await (await world().call('GET')).json(), { ok: true });
  assert.deepEqual(await (await world({ noAI: true }).call('GET')).json(), { ok: false });
  assert.deepEqual(await (await world({ noDb: true }).call('GET')).json(), { ok: false });
});
test('tts returns mp3 audio with the chosen voice; an unknown voice becomes the default', async () => {
  const w = world();
  const r = await w.call('POST', { op: 'tts', text: 'LN-NAE, NORDAP Tower, runway 36, cleared to land.', voice: 'zeus' });
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'audio/mpeg');
  assert.equal((await r.arrayBuffer()).byteLength, 5);
  assert.equal(w.calls[0].model, T.TTS_MODEL); assert.equal(w.calls[0].input.speaker, 'zeus'); assert.equal(w.calls[0].input.encoding, 'mp3');
  await w.call('POST', { op: 'tts', text: 'Roger.', voice: 'not-a-voice' });
  assert.equal(w.calls[1].input.speaker, 'orion');
});
test('tts refuses empty and over-long text', async () => {
  const w = world();
  assert.equal((await w.call('POST', { op: 'tts', text: '  ' })).status, 400);
  assert.equal((await w.call('POST', { op: 'tts', text: 'x'.repeat(T.MAX_TEXT + 1) })).status, 400);
  assert.equal(w.calls.length, 0);
});
test('stt sends the audio and the prompt to Whisper in English and returns clean text', async () => {
  const w = world();
  const r = await w.call('POST', { op: 'stt', audio: WAV, prompt: 'NORDAP Tower. Lima November Alfa Echo.' });
  assert.equal(r.status, 200); const j = await r.json();
  assert.deepEqual(j, { ok: true, text: 'Lima November Alfa Echo, runway 36, cleared for take-off.' });
  const i = w.calls[0].input; assert.equal(w.calls[0].model, T.STT_MODEL); assert.equal(i.language, 'en'); assert.equal(i.initial_prompt, 'NORDAP Tower. Lima November Alfa Echo.'); assert.equal(i.audio, WAV);
});
test('stt refuses missing, tiny, oversized or non-base64 audio', async () => {
  const w = world();
  for (const audio of [undefined, 'abc', 'A'.repeat(T.MAX_AUDIO_B64 + 4), 'not base64!'.repeat(400)]) assert.equal((await w.call('POST', { op: 'stt', audio })).status, 400);
  assert.equal(w.calls.length, 0);
});
test('a request from another site is refused', async () => {
  const w = world();
  assert.equal((await w.call('POST', { op: 'tts', text: 'Roger.' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal(w.calls.length, 0);
});
test('the service failing is a clear 502, not a crash', async () => {
  const w = world({ fail: true });
  const r = await w.call('POST', { op: 'tts', text: 'Roger.' }); assert.equal(r.status, 502); assert.equal((await r.json()).error, 'upstream_error');
  const s = await w.call('POST', { op: 'stt', audio: WAV }); assert.equal(s.status, 502);
});
test('per-IP limit per minute', async () => {
  const w = world(); let last;
  for (let i = 0; i < 41; i++) last = await w.call('POST', { op: 'tts', text: 'Roger ' + i + '.' }, { 'cf-connecting-ip': '1.2.3.4' });
  assert.equal(last.status, 429);
});
test('without the AI binding POST is a clear 503', async () => {
  const r = await world({ noAI: true }).call('POST', { op: 'tts', text: 'Roger.' }); assert.equal(r.status, 503);
});
