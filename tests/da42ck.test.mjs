import test from 'node:test'; import assert from 'node:assert';
import { createRequire } from 'node:module'; import fs from 'node:fs';
const require=createRequire(import.meta.url); globalThis.window=globalThis;
require('../da42procs.js'); const M=require('../da42ck.js'); const CK=globalThis.DA42PROCS.CK;
test('DA42 standard checklist: every auto key has a test, EN/NO texts, unique ids, starts map to lists',()=>{
  const ids=new Set();
  for(const c of M.CK){ assert.ok(!ids.has(c.id),c.id); ids.add(c.id); assert.ok(c.when.en&&c.when.no,c.id); assert.ok(c.it.length>=3,c.id);
    for(const x of c.it){ assert.ok(x[0]&&x[1],c.id); if(x[2]) assert.ok(M.X[x[2]]||CK[x[2]],c.id+':'+x[2]); if(x[3]) assert.ok(x[3].en&&x[3].no,c.id+':'+x[0]); } }
  for(const k in M.START) assert.ok(ids.has(M.START[k]),k);
  const pg=fs.readFileSync(new URL('../da42-3d.html',import.meta.url),'utf8'); assert.ok(pg.includes('da42ck.js?v=')); assert.ok(pg.includes('id="d4ck"'));
});
