const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { createRequire } = require('node:module');
const app = path.join(__dirname, 'app'), dep = createRequire(path.join(app, 'package.json'));
const React = dep('react'), { renderToStaticMarkup } = dep('react-dom/server'), ts = dep('typescript');
const environment = { VITE_FASTLINK_API_URL: '/api', VITE_FASTLINK_ENVIRONMENT: 'TEST', VITE_FASTLINK_PRODUCT_MODE: 'READ_ONLY_PREVIEW', VITE_FASTLINK_PREVIEW_MODE: 'READ_ONLY', VITE_FASTLINK_CANDIDATE_ID: 'FL-LAUNCH-B13-20261017', VITE_FASTLINK_PREVIEW_SCOPE: 'WALLET_ONLY', FASTLINK_PREVIEW_BUILD: true };
const checks = [], cache = new Map(); let calls = 0, routePath = '/', hookCalls = [];
const actor = { actorId: 'synthetic-ui-account', customerId: 'synthetic-ui-customer', tenantId: 'synthetic-ui-tenant', environment: 'TEST', expiresAt: '2026-11-23T12:34:22.235Z' };
const card = { cardId: 'synthetic-ui-card', alias: '合成卡片', last4: '0000', status: 'pending', type: 'virtual', currency: 'USD', expiry: 'Unavailable' };
const policyCache = new Map();
function compile(file, resolver) {
  const input = fs.readFileSync(file, 'utf8').replace(/import\.meta\.env\.([A-Z0-9_]+)/g, (_, key) => JSON.stringify(environment[key]) ?? 'undefined');
  const out = ts.transpileModule(input, { fileName: file, reportDiagnostics: true, compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022, esModuleInterop: true } });
  assert.equal(out.diagnostics.filter(x => x.category === ts.DiagnosticCategory.Error).length, 0);
  const module = { exports: {} }; Function('require', 'exports', 'module', out.outputText)(resolver, module.exports, module); return module.exports;
}
function policyFile(name) {
  if (policyCache.has(name)) return policyCache.get(name);
  const file = path.join(app, 'src', name);
  const result = compile(file, id => {
    if (id === '../launch/b10-policy') return policyFile('launch/b10-policy.ts');
    if (id === '../launch/preview-readonly-policy') return policyFile('launch/preview-readonly-policy.ts');
    if (id === './b10-policy' || id === './b10-policy.js') return policyFile('launch/b10-policy.ts');
    if (id === './frontend-runtime') return policyFile('lib/frontend-runtime.ts');
    throw Error('Unexpected policy dependency ' + id);
  }); policyCache.set(name, result); return result;
}
const policy = policyFile('lib/launch-readonly-policy.ts');
assert.equal(policy.resolveClientMode({ apiUrl: '/api', environment: 'TEST', productMode: 'READ_ONLY_PREVIEW', previewMode: 'READ_ONLY', candidateId: environment.VITE_FASTLINK_CANDIDATE_ID, previewBuild: true }), 'READ_ONLY_PREVIEW');
for (const p of ['/v1/wallet/assets', '/v1/wallet/balances', '/v1/kyc/status', '/v1/cards/x/limits', '/v1/cards/x/timeline']) assert.equal(policy.clientRequestAllowed(p), false);
for (const p of ['/v1/cards/virtual', '/v1/cards/x/activate', '/v1/wallet/transfers']) assert.equal(policy.clientRequestAllowed(p, 'POST'), false);
assert.equal(policy.clientRequestAllowed('/v1/cards'), true); assert.equal(policy.clientRequestAllowed('/v1/cards/synthetic-ui-card'), true);
checks.push('actual compiled preview mode uses correct candidate key; original data/write policy remains closed');
const passive = { loading: false, busy: false, error: null, refreshing: false, allowed: false, canSubmit: false, canRefresh: false, accounts: [], balance: null, limits: null, events: [], nextCursor: null, replaceCurrentLimits: () => {} };
function load(rel) {
  if (cache.has(rel)) return cache.get(rel);
  const result = compile(path.join(app, 'src', rel), id => {
    if (id === 'react' || id === 'react/jsx-runtime' || id === 'lucide-react') return dep(id);
    if (id === '@tanstack/react-router') return {
      createFileRoute: () => options => ({ ...options, useSearch: () => ({}) }),
      Link: ({ to, children, search, ...props }) => React.createElement('a', { ...props, href: to }, children),
      useNavigate: () => () => {}, useRouterState: () => routePath,
    };
    if (id === '@/components/MobileShell' || id === './MobileShell') return load('components/MobileShell.tsx');
    if (id === '@/components/WalletPreviewViews') return load('components/WalletPreviewViews.tsx');
    if (id === '@/lib/launch-readonly-policy') return policy;
    if (id === '@/lib/backend-session') return { useBackendSession: () => ({ session: actor, checking: false, invalidate: () => {}, disconnect: () => {} }) };
    if (id === '@/lib/i18n') return { useLang: () => ({ lang: 'zh', setLang: () => {}, t: key => ({ 'nav.home': '首页', 'nav.assets': '资产', 'nav.pay': '支付', 'nav.cards': '卡片', 'nav.profile': '我的', 'cards.myCards': '我的卡片', 'page.cards': '卡片中心' })[key] ?? key }), LANG_OPTIONS: [{ code: 'zh', native: '简体中文', label: '简体中文' }] };
    if (id === '@/lib/backend-api') return { backendRuntime: { apiUrl: '/api', environment: 'TEST', error: null, buildSha: 'static-ui-check' }, CARD_LIMIT_FIELDS: [], backendApi: new Proxy({}, { get: () => () => { calls++; throw Error('No transport call permitted during inert render'); } }) };
    if (id === '@/lib/card-action-state') return { cardSessionScopeKey: () => 'scope', cardActionScopeKey: () => 'scope-card', createCardActionGate: () => ({}), syncCardActionScope: () => {}, visibleCardActionState: state => state, cardActionAllowed: () => false };
    if (id === '@/components/LaunchReadOnlyCards') return { LaunchReadOnlyCards: () => { throw Error('Preview must use the preserved full CardsPage'); } };
    if (id === '@/components/UnavailableFeature') return { UnavailableFeature: () => { throw Error('Preview route must not fall back to the validation placeholder'); } };
    if (id === '@/hooks/use-card-list-pages') return { useCardListPages: session => { hookCalls.push({ hook: 'cards', enabled: !!session }); return { cards: session ? [card] : [], activeId: card.cardId, nextCursor: null, loading: false, loadingMore: false, scopeReady: true, error: null }; } };
    if (id === '@/hooks/use-home-wallet-balances') return { useHomeWalletBalances: session => { assert.equal(session, null); return { ...passive, refresh: () => {} }; } };
    if (id.startsWith('@/hooks/')) return new Proxy({}, { get: (_, hook) => (...args) => { hookCalls.push({ hook: String(hook), enabled: args[0] !== null }); assert.equal(args[0], null, 'Unsupported rich-card hook must receive no session'); return passive; } });
    if (id.startsWith('@/lib/')) return new Proxy({}, { get: () => () => undefined });
    throw Error('Unexpected module ' + id);
  }); cache.set(rel, result); return result;
}
const routes = ['index', 'auth', 'cards', 'assets.digital', 'assets.fiat', 'assets.cards', 'history', 'kyc', 'deposit', 'withdraw', 'transfer', 'convert', 'pay', 'card-pay', 'merchant-pay', 'connect', 'profile'];
const rendered = [];
for (const route of routes) {
  routePath = route === 'index' ? '/' : '/' + route.replaceAll('.', '/');
  const module = load('routes/' + route + '.tsx');
  const html = renderToStaticMarkup(React.createElement(module.Route.component));
  assert(html.includes('<nav'), route + ': original product navigation missing');
  assert(!html.includes('Digital assets are unavailable') && !html.includes('No verified KYC status loaded'), route);
  assert(!html.includes('data-source') && !/\$[0-9]+|>[0-9]+\.[0-9]{2}</.test(html), route + ': invented monetary data');
  if (['deposit', 'withdraw', 'transfer', 'convert', 'card-pay', 'merchant-pay', 'connect', 'kyc', 'pay'].includes(route)) assert.match(html, /disabled=""/);
  if (route === 'cards') { assert.match(html, /合成卡片/); assert.match(html, /0000/); assert.match(html, /未提供/); assert.match(html, /卡片动态/); }
  rendered.push(route);
}
assert.equal(calls, 0); checks.push('17 route presentations render without validation placeholders or transport calls');
assert(hookCalls.some(x => x.hook === 'cards' && x.enabled));
for (const x of hookCalls.filter(x => x.hook !== 'cards')) assert.equal(x.enabled, false);
checks.push('full CardsPage uses actual card directory input; unsupported balance/limits/timeline/mutation hooks receive null sessions');
const views = fs.readFileSync(path.join(app, 'src/components/WalletPreviewViews.tsx'), 'utf8');
assert(!/fetch\s*\(|backendApi|data-source|walletData|setTimeout|clipboard|localStorage/.test(views));
checks.push('restored finance/KYC presentation has no HTTP, fake completion, address-copy or credential path');
const sourceBase = path.resolve(__dirname, '../three-tiles-v1/app/src');
for (const rel of ['lib/backend-api.ts', 'lib/backend-session.tsx', 'lib/backend-session-policy.ts', 'lib/launch-readonly-policy.ts', 'launch/b10-policy.ts', 'launch/preview-readonly-policy.ts']) assert(fs.readFileSync(path.join(app, 'src', rel)).equals(fs.readFileSync(path.join(sourceBase, rel))), rel);
checks.push('all original authentication/session transport and HTTP policy files remain byte-identical');
const root = fs.readFileSync(path.join(app, 'src/routes/__root.tsx'), 'utf8');
assert(root.includes('if (!session)')); assert(root.includes('isWalletOnlyPreview() && walletPreviewPages.has(pathname)'));
const css = fs.readFileSync(path.join(app, 'src/styles.css'), 'utf8');
assert.match(css, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/); assert.match(css, /aspect-ratio:\s*1/);
checks.push('presentation routes remain behind the existing session boundary; owner three-square layout retained');
const result = { status: 'PASS', checks, renderedRoutes: rendered, routeChecks: rendered.length, transportCallsDuringInertRender: calls, unsupportedHooks: hookCalls.filter(x => x.hook !== 'cards'), limits: ['inert real-React server rendering with synthetic inputs; no browser/network/real backend acceptance', 'real mobile/browser checks follow only after the single reviewed preview publication'] };
fs.writeFileSync(path.join(__dirname, 'UI-TARGETED-CHECKS.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify(result));
