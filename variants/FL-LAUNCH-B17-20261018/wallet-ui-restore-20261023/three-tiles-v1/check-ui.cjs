// New candidate checks only: inert render, existing policy, scope and layout math.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const dep=createRequire('/__FASTLINK_LOCAL_ONLY__/Developer/FastLink/fastlink-prime-wallet/package.json');
const React=dep('react'),{renderToStaticMarkup}=dep('react-dom/server'),ts=dep('typescript');
const root=__dirname,app=path.join(root,'app'),checks=[];
function compile(file,requireFn){const m={exports:{}};const result=ts.transpileModule(fs.readFileSync(file,'utf8'),{fileName:file,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022,esModuleInterop:true}});assert.equal(result.diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error).length,0);new Function('require','exports','module',result.outputText)(requireFn,m.exports,m);return m.exports;}
const b10=compile(path.join(app,'src/launch/b10-policy.ts'),()=>{throw Error('unexpected policy import');});
const policy=compile(path.join(app,'src/launch/preview-readonly-policy.ts'),id=>{assert.match(id,/b10-policy/);return b10;});
assert.equal(policy.previewBrowserRequestAllowed('/v1/wallet/balances','GET','WALLET_ONLY'),false);
assert.equal(policy.previewBrowserRequestAllowed('/v1/cards/preview/transactions?limit=4','GET','WALLET_ONLY'),false);
assert.equal(policy.previewBrowserRequestAllowed('/v1/cards','GET','WALLET_ONLY'),true);
checks.push('original preview policy still denies balances/transactions and allows cards');
const states=[false,[],false,null];let index=0,reads=0;
const home=compile(path.join(app,'src/routes/index.tsx'),id=>{
 if(id==='react')return {...React,useState:()=>[states[index++],()=>{}],useEffect:()=>{}};
 if(id==='@tanstack/react-router')return {createFileRoute:()=>x=>x,Link:({to,children,...p})=>React.createElement('a',{...p,href:to},children)};
 if(id==='@/components/MobileShell')return {MobileShell:({children})=>React.createElement('main',{},children),StatusBar:()=>null};
 if(id==='@/lib/i18n')return {useLang:()=>({t:k=>({'home.welcome':'欢迎回来','home.totalBalance':'总资产','nav.assets':'资产','page.history':'交易记录','page.kyc':'身份认证','home.cards':'卡片','home.recent':'最近交易','home.seeAll':'查看全部'})[k]??k})};
 if(id==='@/lib/backend-session')return {useBackendSession:()=>({session:{actorId:'synthetic-ui-view'},invalidate:()=>{}})};
 if(id==='@/hooks/use-home-wallet-balances')return {useHomeWalletBalances:session=>{assert.equal(session,null);return {accounts:[],loading:false,refresh:()=>{},canRefresh:false};}};
 if(id==='@/lib/launch-readonly-policy')return {clientRequestAllowed:p=>policy.previewBrowserRequestAllowed(p,'GET','WALLET_ONLY')};
 if(id==='@/lib/backend-api')return {backendApi:new Proxy({},{get:()=>()=>{reads++;throw Error('inert render must not request data');}})};
 if(['react/jsx-runtime','lucide-react'].includes(id))return dep(id);
 throw Error('unexpected UI import');
});
const html=renderToStaticMarkup(React.createElement(home.Route.component));
assert.equal(reads,0);checks.push('inert component render performs zero API or credential access');
assert.deepEqual([...html.matchAll(/class="asset-tile-label">([^<]+)</g)].map(m=>m[1]),['数字资产','法币钱包','卡片余额']);checks.push('all three owner labels render in the same asset navigation group');
assert.equal((html.match(/class="asset-tile group"/g)||[]).length,3);
assert.match(html,/尚未接通余额/);assert.match(html,/尚未接通交易记录/);assert.doesNotMatch(html,/Unavailable|Wallet balances are|request failed|\$[0-9]|>0(?:\.00)?</);checks.push('honest Chinese unavailable states; no fabricated balance or English raw failure');
const links=[...html.matchAll(/href="([^"]+)"/g)].map(m=>m[1]);assert(links.includes('/cards'));assert(!links.some(x=>['/deposit','/withdraw','/convert','/transfer','/pay'].includes(x)));checks.push('existing read-only navigation retained; no finance/provider entry restored');
const css=fs.readFileSync(path.join(app,'src/styles.css'),'utf8');
assert.match(css,/grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);assert.match(css,/aspect-ratio:\s*1/);
assert.match(css,/\.asset-tile-label\s*\{[^}]*white-space:\s*nowrap/s);
const layout=[390,440].map(width=>{const inner=width-40-32;const tile=(inner-16)/3;assert(tile>=100);assert(4*11+8<tile);return {cssViewport:width,columns:3,tileWidth:tile,tileHeight:tile,nowrapLabelFits:true};});checks.push('390/440 CSS layout model fits three square columns and four-character labels');
const base='/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/fl-launch-b13/fastlink-prime-wallet';const changed=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,e.name);if(e.isDirectory())walk(file);else{const rel=path.relative(app,file);assert(fs.existsSync(path.join(base,rel)));if(!fs.readFileSync(file).equals(fs.readFileSync(path.join(base,rel))))changed.push(rel);}}}
walk(path.join(app,'src'));assert.deepEqual(changed.sort(),['src/components/MobileShell.tsx','src/routes/index.tsx','src/styles.css']);checks.push('exactly three visual source files differ; auth/session/proxy/policy/cards unchanged');
const result={status:'PASS',checks,layout,limits:['static mock render and CSS geometry model, not browser screenshots','no live login, API, cross-tenant or deployment acceptance performed']};
fs.writeFileSync(path.join(root,'UI-CHECKS.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(result));
