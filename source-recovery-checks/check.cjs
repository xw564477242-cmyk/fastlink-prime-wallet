const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const cp = require('node:child_process');
const root = process.cwd();
const accepted = path.resolve(root, '../../wallet-ui-restore-20261023/full-wallet-ui-v1/app');
const ts = require(path.join(accepted, 'node_modules/typescript'));
const files = ['src/components/WalletPreviewViews.tsx','src/routes/index.tsx','src/hooks/use-preview-wallet-balances.ts','src/launch/preview-readonly-policy.ts','src/routes/assets.digital.tsx','src/routes/assets.fiat.tsx','src/routes/history.tsx'];
const digest = (value) => crypto.createHash('sha256').update(value).digest('hex');
const read = (name, at=root) => fs.readFileSync(path.join(at, name),'utf8');
const original = (name) => cp.execFileSync('/usr/bin/git',['show',`HEAD:${name}`],{cwd:root,encoding:'utf8',env:{PATH:'/usr/bin:/bin',GIT_OPTIONAL_LOCKS:'0'}});
const parse = (text,name='source.tsx') => ts.createSourceFile(name,text,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
const printer = ts.createPrinter({removeComments:true});
const functionBody = (text,name) => {
  const source=parse(text);const node=source.statements.find((n)=>ts.isFunctionDeclaration(n)&&n.name?.text===name);
  if (!node) throw Error(`Missing function ${name}`);
  return printer.printNode(ts.EmitHint.Unspecified,node.body,source);
};
const assertions=[];
function check(name,condition){assertions.push({name,status:condition?'PASS':'FAIL'});if(!condition)throw Error(name);}
const view=read(files[0]);const home=read(files[1]);const acceptedView=read(files[0],accepted);
check('Only accepted asset/history exports recovered',!view.includes('PreviewKycPage')&&!view.includes('PreviewDepositPage')&&!view.includes('AmountField')&&!view.includes('DisabledAction')&&!view.includes('useCardListPages'));
for(const name of ['PreviewHistoryPage','transactionTypeLabel','transactionStatusLabel']) check(`Accepted ${name} body preserved`,functionBody(view,name)===functionBody(acceptedView,name));
check('Accepted balances helper byte-exact',read(files[2])===read(files[2],accepted));
check('Accepted policy semantics preserved',printer.printFile(parse(read(files[3])))===printer.printFile(parse(read(files[3],accepted))));
for(const [file,name] of [['assets.digital.tsx','DigitalAssetsPage'],['assets.fiat.tsx','WalletAccountsPage'],['history.tsx','HistoryPage']]){
  const relative='src/routes/'+file;const source=read(relative);
  check(`${file}: non-preview original body preserved`,functionBody(source,'Existing'+name)===functionBody(original(relative),name));
  const dispatch=functionBody(source,name);
  check(`${file}: preview-only dispatcher`,dispatch.includes('isWalletOnlyPreview()')&&dispatch.includes('Existing'+name)&&!dispatch.includes('useBackendSession'));
}
check('Home prevents preview card request before listCards',home.indexOf('if (walletOnly)')>=0&&home.indexOf('if (walletOnly)')<home.indexOf('backendApi.listCards()'));
check('Home original layout classes retained',home.includes('className="mx-6 mt-6 overflow-hidden rounded-3xl bg-gradient-card p-6 shadow-card"')&&!home.includes('asset-tile-grid')&&!home.includes('fl-page'));
check('Home has real history link instead of preview empty-card assertion',home.includes('{walletOnly && (')&&home.includes('查看真实钱包交易记录')&&home.includes('!walletOnly && !loading && !error'));
check('No monetary floating conversion or direct backend writes',!/(?:Number\(|parseFloat\(|parseInt\(|\.toFixed\(|backendApi\.(?:create|update|delete|transfer|walletOperations))/.test(view+read(files[2])));
for(const file of ['src/styles.css','src/routes/auth.tsx','src/lib/backend-session.tsx','src/routes/profile.tsx','src/lib/backend-api.ts','src/hooks/use-home-wallet-balances.ts','src/hooks/use-wallet-account-history.ts','src/hooks/use-wallet-transaction-detail.ts'])check(`Original ${file} unchanged`,read(file)===original(file));
const raw=ts.parseConfigFileTextToJson('tsconfig.json',read('tsconfig.json')).config;
const parsed=ts.parseJsonConfigFileContent(raw,ts.sys,root);
const options={...parsed.options,noEmit:true,types:[],skipLibCheck:true};
const host=ts.createCompilerHost(options);
host.resolveModuleNames=(names,containing)=>names.map(name=>{
 const local=ts.resolveModuleName(name,containing,options,ts.sys).resolvedModule;
 if(local||name.startsWith('.')||name.startsWith('@/'))return local;
 return ts.resolveModuleName(name,path.join(accepted,'toolchain-resolution.tsx'),{...options,paths:undefined},ts.sys).resolvedModule;
});
const inputs=files.map(f=>path.join(root,f));inputs.push(path.join(root,'src/routeTree.gen.ts'),path.join(accepted,'node_modules/vite/client.d.ts'));
const program=ts.createProgram(inputs,options,host);const diagnostics=ts.getPreEmitDiagnostics(program);
const errors=diagnostics.filter(d=>d.category===ts.DiagnosticCategory.Error);
const report={status:errors.length?'FAIL':'PASS',scope:'This batch function source increment only; not complete recovery of deployed B17 UI',files:files.map(f=>({path:f,sha256:digest(read(f))})),assertions,typescript:{status:errors.length?'FAIL':'PASS',errors:errors.map(d=>ts.flattenDiagnosticMessageText(d.messageText,'\n'))},reusedEvidence:'Existing approved 5 mounted Mock cases / 18 assertions; not rerun',notRun:['build','network','database','deployment','existing full test suites']};
fs.writeFileSync('source-recovery-checks/RESULT.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:report.status,assertions:assertions.length,typescript:report.typescript},null,2));
process.exitCode=errors.length?1:0;
