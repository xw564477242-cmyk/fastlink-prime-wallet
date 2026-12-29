// Historical components -> inert HTML only. No app server, API, auth or browser JS.
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const dependencies = createRequire('/__FASTLINK_LOCAL_ONLY__/Developer/FastLink/fastlink-prime-wallet/package.json');
const ts = dependencies('typescript');
const React = dependencies('react');
const { renderToStaticMarkup } = dependencies('react-dom/server');
const { compile } = dependencies('@tailwindcss/node');
const root = __dirname;
const router = {
  createFileRoute: () => (options) => options,
  useRouterState: ({ select }) => select({ location: { pathname: '/' } }),
  Link: ({ to, children, ...props }) => React.createElement('a', { ...props, 'data-original-route': to, 'aria-disabled': true }, children),
};
let shell;
function load(relative) {
  const file = path.join(root, relative);
  const source = fs.readFileSync(file, 'utf8');
  const result = ts.transpileModule(source, { fileName: file, reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } });
  if (result.diagnostics.some(d => d.category === ts.DiagnosticCategory.Error)) throw Error('HISTORICAL_SOURCE_SYNTAX_REJECTED');
  const mod = { exports: {} };
  const localRequire = name => {
    if (name === '@tanstack/react-router') return router;
    if (name === '@/components/MobileShell') return shell;
    if (!['react', 'react/jsx-runtime', 'lucide-react'].includes(name)) throw Error('UNEXPECTED_STATIC_IMPORT');
    return dependencies(name);
  };
  new Function('require', 'module', 'exports', result.outputText)(localRequire, mod, mod.exports);
  return mod.exports;
}
(async () => {
  shell = load('src/components/MobileShell.tsx');
  const home = load('src/routes/index.tsx');
  const rendered = renderToStaticMarkup(React.createElement(home.Route.component));
  const candidates = [...new Set([...rendered.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1].split(/\s+/)).filter(Boolean))];
  const compiler = await compile(fs.readFileSync(path.join(root, 'src/styles.css'), 'utf8'), {
    base: '/__FASTLINK_LOCAL_ONLY__/Developer/FastLink/fastlink-prime-wallet/src', onDependency() {},
  });
  const css = compiler.build(candidates);
  if (/@import\b|https?:\/\//.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))) throw Error('STATIC_CSS_EXTERNAL_REFERENCE_REFUSED');
  const warning = '<aside style="padding:12px 16px;background:#f4d46a;color:#152019;font:600 13px/1.5 system-ui;text-align:center">历史UI静态对照 · 金额、姓名及交易均为原设计演示数据<br>未连接任何后端 · 非当前线上数据 · 所有操作无效</aside>';
  const doc = '<!doctype html><html lang="zh-CN" class="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'"><title>FastLink 历史UI静态对照</title><style>'+css+'</style></head><body>'+warning+rendered+'</body></html>';
  if (/<script\b|\bhref=|\bsrc="https?:/i.test(doc)) throw Error('ACTIVE_CONTENT_REFUSED');
  fs.writeFileSync(path.join(root, 'index.html'), doc, { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify({ status: 'STATIC_REFERENCE_RENDERED', sourceFiles: 3, clientScripts: 0, backendCalls: 0, authReads: 0, originalSampleValues: true }));
})().catch(() => { console.error('STATIC_REFERENCE_RENDER_FAILED'); process.exitCode = 1; });
