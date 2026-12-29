import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import {createRequire} from "node:module";
import crypto from "node:crypto";
import {fileURLToPath} from "node:url";
const root=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(import.meta.url);
const ts=require("/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/fl-launch-b13/fastlink-prime-wallet/node_modules/typescript");
const old="/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/bcae/SaaS金融平台/deliveries/FL-LAUNCH-B15-20261017/line4-rerun-candidate-20261018/runtime-execution/frontend-wallet";
const sha=x=>crypto.createHash("sha256").update(x).digest("hex");
const cases=[
["src/preview-gateway.ts","preview-gateway.js",'from "./launch/preview-readonly-policy"','from "./launch/preview-readonly-policy.js"'],
["src/launch/preview-readonly-policy.ts","launch/preview-readonly-policy.js",'from "./b10-policy"','from "./b10-policy.js"']
];
const lock=path.join(root,"offline-esm.ONCE.lock");
fs.writeFileSync(lock,"ONE_NEW_ESM_ASSEMBLY_VERIFICATION\n",{flag:"wx",mode:0o600});
const opts={noEmit:true,module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,target:ts.ScriptTarget.ES2022,lib:["lib.es2022.d.ts","lib.dom.d.ts","lib.dom.iterable.d.ts"],skipLibCheck:true};
const program=ts.createProgram(cases.map(x=>path.join(root,"source",x[0])),opts);
const diagnostics=ts.getPreEmitDiagnostics(program);
if(diagnostics.length)throw Error("NEW_SOURCE_RESOLUTION_DIAGNOSTICS:"+diagnostics.map(d=>d.code).join(","));
const outputs=cases.map(([src,dest,a,b])=>{
 const source=fs.readFileSync(path.join(root,"source",src),"utf8");
 const generated=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022},reportDiagnostics:true});
 if(generated.diagnostics?.length)throw Error("NEW_EMIT_DIAGNOSTIC");
 const before=fs.readFileSync(path.join(old,dest),"utf8");
 if(before.split(a).length!==2||generated.outputText!==before.replace(a,b))throw Error("EMIT_EXCEEDS_SINGLE_IMPORT_SUFFIX");
 return {src,dest,before,code:generated.outputText};
});
for(const x of outputs)fs.writeFileSync(path.join(root,"publication",x.dest),x.code,{mode:0o600});
const ctx=vm.createContext({});const modules=new Map();const links=[];
function load(file){
 if(modules.has(file))return modules.get(file);
 const rel=path.relative(path.join(root,"publication"),file);
 if(rel.startsWith("..")||path.isAbsolute(rel)||path.extname(file)!==".js"||fs.lstatSync(file).isSymbolicLink())throw Error("UNSAFE_ESM_PATH");
 const mod=new vm.SourceTextModule(fs.readFileSync(file,"utf8"),{context:ctx,identifier:file});
 modules.set(file,mod);return mod;
}
const gateway=load(path.join(root,"publication/preview-gateway.js"));
await gateway.link((specifier,ref)=>{
 if(!specifier.startsWith("./")||!specifier.endsWith(".js"))throw Error("EXTENSIONLESS_OR_EXTERNAL_IMPORT");
 const file=path.resolve(path.dirname(ref.identifier),specifier);
 links.push({from:path.relative(root,ref.identifier),specifier,to:path.relative(root,file)});
 return load(file);
});
if(gateway.status!=="linked"||modules.size!==3||links.length!==2)throw Error("UNEXPECTED_ESM_ASSEMBLY");
const cfg=JSON.parse(fs.readFileSync(path.join(root,"publication/wrangler.candidate.json"),"utf8"));
if(cfg.no_bundle!==true||cfg.name!=="fastlink-wallet-preview-b13"||cfg.preview_urls!==false||cfg.workers_dev!==false)throw Error("PUBLICATION_SCOPE_CHANGED");
const result={status:"PASS_NEW_TWO_IMPORT_ESM_ASSEMBLY_ONLY",node:process.versions.node,typescript:ts.version,sourceResolution:"PASS_NO_DIAGNOSTICS",deterministicEmit:"PASS_EXACT_TWO_SUFFIX_DELTA",esmParserAndLinker:"PASS_THREE_MODULES_TWO_EXACT_IMPORTS",policyEvaluation:false,backendOrBrowserTests:false,network:false,config:{no_bundle:cfg.no_bundle,name:cfg.name,preview_urls:cfg.preview_urls,workers_dev:cfg.workers_dev},links,artifacts:outputs.map(x=>({source:x.src,artifact:x.dest,sourceSHA256:sha(fs.readFileSync(path.join(root,"source",x.src))),previousArtifactSHA256:sha(x.before),artifactSHA256:sha(x.code)}))};
fs.writeFileSync(path.join(root,"OFFLINE-ESM-RESULT.json"),JSON.stringify(result,null,2)+"\n",{mode:0o600,flag:"wx"});
console.log(JSON.stringify(result));

