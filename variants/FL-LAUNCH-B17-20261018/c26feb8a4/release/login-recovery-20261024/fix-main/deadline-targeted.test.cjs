const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const base = path.resolve(__dirname, '../../../../../offline-recovery-20261021');
const dependencies = path.join(base, 'packages/wallet/backend/runtime/client-export');
require(path.join(dependencies, 'reflect-metadata'));
const { ConfigService } = require(path.join(dependencies, '@nestjs/config'));
const fenceExports = {};
Function('exports', fs.readFileSync(path.join(base, 'packages/wallet/backend/dist-preview/src/launch/preparation-fence.js'), 'utf8'))(fenceExports);
const { preparationFence } = fenceExports;
const original = fs.readFileSync(path.join(base, 'packages/wallet/backend/dist-preview/src/launch/main.js'), 'utf8');
const corrected = fs.readFileSync(path.join(__dirname, 'main.js'), 'utf8');
const actualUntil = Date.parse('2026-11-23T12:34:22.235Z');
const startupCap = Date.parse('2026-11-23T13:04:23.235Z');
const now = Date.parse('2026-10-24T14:10:00Z');
const loginAt = Date.parse('2026-10-24T13:17:33.769Z');
const role = 'fl_preview_runtime_b17mw_20261019';
const results = [];
function test(name, work) { work(); results.push({ name, status: 'PASS' }); }
function fixture(source = corrected) {
  const config = new ConfigService({ _PROCESS_ENV_VALIDATED: { B10_DEADLINE: new Date(startupCap).toISOString() } });
  const env = { B10_DEADLINE: new Date(startupCap).toISOString(), FASTLINK_PREVIEW_RUNTIME_ROLE: role,
    B17_PREPARATION_DEADLINE_UTC: new Date(now + 1800000).toISOString(),
    B17_MINIMUM_MONTH_END_UTC: new Date(actualUntil).toISOString(),
    B17_MAXIMUM_MONTH_END_UTC: new Date(startupCap - 1000).toISOString() };
  let cancelled = false;
  const fence = preparationFence(env, { now: () => now, schedule: () => 1, cancel: () => { cancelled = true; } }, () => { throw Error('UNEXPECTED_EXPIRY'); });
  const prefix = 'const applyLease = (identity) => {';
  const start = source.indexOf(prefix); assert(start >= 0);
  const end = source.indexOf('\n    };', start); assert(end > start);
  const expression = source.slice(start + 'const applyLease = '.length, end + '\n    }'.length);
  const apply = Function('app', 'config_1', 'process', 'prepareFence', 'initialLeaseCap', `return (${expression});`)(
    { get: kind => { assert.equal(kind, ConfigService); return config; } }, { ConfigService },
    { env, stdout: { write: () => {} } }, fence, startupCap);
  const identity = { role, database: 'postgres', schema: 'public', superuser: false, bypass: false, createRole: false,
    validUntil: new Date(actualUntil).toISOString() };
  return { config, env, fence, apply, identity, cancelled: () => cancelled };
}
test('original real Nest validated snapshot reproduces overlong session', () => {
  const f = fixture(original); f.apply(f.identity);
  assert.equal(Date.parse(f.env.B10_DEADLINE), actualUntil);
  assert.equal(Date.parse(f.config.getOrThrow('B10_DEADLINE')), startupCap);
  assert(Math.min(startupCap, loginAt + 2592000000) > actualUntil);
});
test('corrected actual applyLease synchronizes real Nest and process lease', () => {
  const f = fixture(); f.apply(f.identity);
  assert.equal(Date.parse(f.config.getOrThrow('B10_DEADLINE')), actualUntil);
  assert.equal(Date.parse(f.env.B10_DEADLINE), actualUntil);
  assert.equal(f.fence.monthBound(), true); assert.equal(f.cancelled(), true);
});
test('30-day sessions never exceed protected role lease', () => {
  const f = fixture(); f.apply(f.identity);
  for (const at of [loginAt, now, Date.parse('2026-11-01T00:00:00Z')]) {
    const expiry = Math.min(Date.parse(f.config.getOrThrow('B10_DEADLINE')), at + 2592000000);
    assert(expiry <= actualUntil); assert(expiry > at);
  }
});
test('wrong identity and privileged identities fail before config update', () => {
  for (const difference of [{ role: 'other' }, { database: 'other' }, { schema: 'other' }, { superuser: true }, { bypass: true }, { createRole: true }]) {
    const f = fixture(); assert.throws(() => f.apply({ ...f.identity, ...difference }));
    assert.equal(Date.parse(f.config.getOrThrow('B10_DEADLINE')), startupCap);
  }
});
test('missing invalid expired and excessive lease fail closed', () => {
  for (const validUntil of [undefined, 'INVALID', '2026-10-01T00:00:00Z', new Date(startupCap + 1).toISOString()]) {
    const f = fixture(); assert.throws(() => f.apply({ ...f.identity, validUntil }));
    assert.equal(Date.parse(f.config.getOrThrow('B10_DEADLINE')), startupCap);
  }
});
test('existing fence remains strict and new startup insurance is not a viewing lease', () => {
  const f = fixture(); assert.equal(f.fence.monthBound(), false);
  const clock = { now: () => now, schedule: () => 1, cancel: () => {} };
  assert.throws(() => preparationFence({ ...f.env, B10_DEADLINE: new Date(actualUntil).toISOString() }, clock, () => {}));
  assert.throws(() => preparationFence({ ...f.env, B17_PREPARATION_DEADLINE_UTC: '2026-10-23T13:04:22.235Z' }, clock, () => {}));
  f.apply(f.identity); assert.equal(f.fence.monthBound(), true);
  assert.equal(f.identity.validUntil, '2026-11-23T12:34:22.235Z');
});
test('only one ConfigService import and one protected-lease synchronization added', () => {
  const stripped = corrected.replace('const config_1 = require("@nestjs/config");\n', '')
    .replace("        app.get(config_1.ConfigService).set('B10_DEADLINE', process.env.B10_DEADLINE);\n", '');
  assert.equal(stripped, original);
});
test('TypeScript candidate compiles and its emitted lease closure passes real Nest synchronization', () => {
  const ts = require(path.resolve(__dirname, '../../../app/node_modules/typescript'));
  const compiled = ts.transpileModule(fs.readFileSync(path.join(__dirname, 'main.ts'), 'utf8'), {
    fileName: 'main.ts', reportDiagnostics: true,
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }
  });
  assert.equal((compiled.diagnostics || []).filter(x => x.category === ts.DiagnosticCategory.Error).length, 0);
  const f = fixture(compiled.outputText); f.apply(f.identity);
  assert.equal(Date.parse(f.config.getOrThrow('B10_DEADLINE')), actualUntil);
});
const result = { status: 'PASS', passed: results.length, scope: 'offline real Nest ConfigService and existing protected-lease/fence functions; no database or application server', harnessHistory: [{ status: 'FAIL', reason: 'Initial direct require inherited enclosing workspace ESM package type; corrected harness evaluates the unchanged pure CommonJS fence with explicit exports. No application or database started.' }], typecheckBoundary: 'Single-file TypeScript transpilation and actual emitted lease closure execution; not full backend typecheck', results };
fs.writeFileSync(path.join(__dirname, 'TEST-RESULT.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
console.log(JSON.stringify(result));
