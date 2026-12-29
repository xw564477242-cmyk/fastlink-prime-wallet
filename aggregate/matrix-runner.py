from pathlib import Path
import subprocess,os,json,re,shlex
root=Path('/__FASTLINK_LOCAL_ONLY__/Documents/Codex/2026-10-30/task/wallet');out=root/'docs/completion/evidence/aggregate';pkg=json.loads((root/'package.json').read_text())
wf=(root/'.github/workflows/prime-wallet-pr.yml').read_text();scripts=list(dict.fromkeys(re.findall(r'run: bun run (test:[\w:-]+)',wf)))
base=os.environ.copy()
for key in list(base):
 if key.startswith('VITE_FASTLINK_') or key=='FASTLINK_PREVIEW_BUILD':base.pop(key)
base.update(VITE_FASTLINK_API_URL='/api',VITE_FASTLINK_ENVIRONMENT='SANDBOX',VITE_FASTLINK_BUILD_SHA='d00e650b455f8e1c0f306b41d29afacc1bc56eb3')
commands=[('adversarial-matrix',re.search(r'run: (bun test src/lib/card-read-adversarial[^\n]+)',wf).group(1))]+[(name,pkg['scripts'][name])for name in scripts]
results=[]
for index,(name,command)in enumerate(commands):
 parts=command.split(' && ');logs=[];code=0
 for part in parts:
  env=base.copy();tokens=shlex.split(part)
  while tokens and '=' in tokens[0] and not tokens[0].startswith('-'):
   k,v=tokens.pop(0).split('=',1);env[k]=v
  if tokens[:2]==['bun','test']:tokens[2:2]=['--preload','/tmp/wallet-offline-guard.ts']
  elif tokens and tokens[0]=='node':tokens[1:1]=['--require','/tmp/wallet-node-offline-guard.cjs']
  else:raise RuntimeError('Unexpected command '+part)
  r=subprocess.run(tokens,cwd=root,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,timeout=45);logs.append(r.stdout);code=r.returncode
  if code:break
 text='\n'.join(logs);filename='matrix-'+name.replace(':','-')+'.log';(out/filename).write_text(text)
 results.append({'name':name,'command':command,'exitCode':code,'pass':sum(map(int,re.findall(r'^\s*(\d+) pass$',text,re.M))),'fail':sum(map(int,re.findall(r'^\s*(\d+) fail$',text,re.M))),'log':filename})
 if code:print('FAIL',name,flush=True)
 if index%10==0:print('PROGRESS',index+1,len(commands),flush=True)
(out/'matrix-summary.json').write_text(json.dumps({'commands':len(commands),'results':results,'failedCommands':sum(r['exitCode']!=0 for r in results)},indent=2)+'\n');print('DONE',len(commands),'FAILED',sum(r['exitCode']!=0 for r in results),flush=True)
