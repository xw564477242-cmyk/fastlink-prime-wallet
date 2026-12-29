from pathlib import Path
import subprocess,os,json,re,time
root=Path('/__FASTLINK_LOCAL_ONLY__/Documents/Codex/2026-10-30/task/wallet')
out=root/'docs/completion/evidence/browser/final-regression';out.mkdir(parents=True,exist_ok=True)
env=os.environ.copy()
for k in list(env):
 if k.startswith('VITE_FASTLINK_') or k=='FASTLINK_PREVIEW_BUILD':env.pop(k)
env.update(VITE_FASTLINK_API_URL='/api',VITE_FASTLINK_ENVIRONMENT='SANDBOX',VITE_FASTLINK_BUILD_SHA='f180271c84fd58aff4631c7e81d871cd7813b6b8')
files=sorted(p for sub in ['src','scripts','tests'] for p in (root/sub).rglob('*') if p.is_file() and re.search(r'\.(test|spec)\.(js|jsx|ts|tsx|mjs|cjs)$',p.name))
results=[]
for i,p in enumerate(files):
 rel=str(p.relative_to(root));cmd=['bun','test','--preload','/tmp/wallet-offline-guard.ts','./'+rel]
 try:r=subprocess.run(cmd,cwd=root,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=45);text=r.stdout;code=r.returncode
 except subprocess.TimeoutExpired as e:text=str(e);code=124
 name=f'{i:03d}-'+p.name+'.log';(out/name).write_text(text)
 item={'file':rel,'exitCode':code,'pass':sum(map(int,re.findall(r'^\s*(\d+) pass$',text,re.M))),'fail':sum(map(int,re.findall(r'^\s*(\d+) fail$',text,re.M))),'skip':sum(map(int,re.findall(r'^\s*(\d+) skip$',text,re.M))),'log':name}
 results.append(item)
 if code:print('FAIL',rel,flush=True)
 if i%20==0:print('PROGRESS',i+1,len(files),flush=True)
(out/'per-file-summary.json').write_text(json.dumps({'mode':'CI-per-file-process-isolation','environment':'SANDBOX /api; new WALLET_ONLY fixture declares TEST locally','defaultNetwork':'fetch deny preload','results':results,'files':len(files),'failedFiles':sum(r['exitCode']!=0 for r in results),'pass':sum(r['pass'] for r in results),'fail':sum(r['fail'] for r in results),'skip':sum(r['skip'] for r in results)},indent=2)+'\n')
print('DONE',len(files),'FAILED',sum(r['exitCode']!=0 for r in results),'PASS',sum(r['pass'] for r in results),'FAIL',sum(r['fail'] for r in results),flush=True)
