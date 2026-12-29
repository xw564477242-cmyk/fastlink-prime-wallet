#!/usr/bin/env python3
"""Bind only the fixed Wallet after this batch's real activation; never deploy."""
import datetime,json,os,pathlib,shutil,stat
ROOT=pathlib.Path(__file__).resolve().parent
WALLET=pathlib.Path('/__FASTLINK_LOCAL_ONLY__/.codex/worktrees/fl-launch-b13/fastlink-prime-wallet')
def put(p,data):
 fd=os.open(p,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
 with os.fdopen(fd,'wb') as f:f.write(data)
def main():
 inp=json.loads((ROOT/'INPUTS.json').read_text())
 active=json.loads((ROOT/'ACTIVATE-RESULT.json').read_text())['result']
 if active['status']!='B15W_ACTIVATED':raise RuntimeError('ACTIVATION_NOT_CONFIRMED')
 private=ROOT/'private';p=private/'SERVER-INPUT.secret.json'
 if private.is_symlink() or stat.S_IMODE(private.stat().st_mode)!=0o700 or p.is_symlink() or stat.S_IMODE(p.stat().st_mode)!=0o600:raise RuntimeError('PRIVATE_INPUT_MODE')
 material=json.loads(p.read_text())
 if datetime.datetime.fromisoformat(material['B10_DEADLINE'])<=datetime.datetime.now(datetime.timezone.utc):raise RuntimeError('LEASE_EXPIRED')
 source=json.loads((ROOT/'SOURCE-MANIFEST.json').read_text())['wallet']
 jwks=json.loads((ROOT/'ACCESS-JWKS.json').read_text())
 if not 1<=len(jwks.get('keys',[]))<=8 or any(k.get('kty')!='RSA' or k.get('alg')!='RS256' or k.get('use')!='sig' or any(n in k for n in ['d','p','q','dp','dq','qi']) for k in jwks['keys']):raise RuntimeError('NON_PUBLIC_JWK')
 dest=ROOT/'frontend-wallet'
 if dest.exists():raise RuntimeError('PUBLICATION_ALREADY_PREPARED_NO_OVERWRITE')
 shutil.copytree(WALLET/'.preview-build/publish',dest,symlinks=True)
 config=json.loads((dest/'wrangler.json').read_text())
 config.update(account_id='__LOCAL_VALUE_REMOVED__',name='fastlink-wallet-preview-b13',workers_dev=True,preview_urls=False)
 config['vars'].update(FASTLINK_PREVIEW_STATUS='OWNER_APPROVED',FASTLINK_PREVIEW_SCOPE='WALLET_ONLY',FASTLINK_PREVIEW_ORIGIN='https://endpoint-12586af2.example.invalid',FASTLINK_BACKEND_ORIGIN=inp['cloudBindings']['backendOrigin'],FASTLINK_BUILD_SHA=source['baseHEAD'],FASTLINK_SOURCE_SNAPSHOT=source['sourceSnapshot'],FASTLINK_PREVIEW_EXPIRES_AT=material['B10_DEADLINE'],FASTLINK_PREVIEW_ACCESS_ISSUER='__LOCAL_VALUE_REMOVED__',FASTLINK_PREVIEW_ACCESS_AUDIENCE='__LOCAL_VALUE_REMOVED__',FASTLINK_PREVIEW_ALLOWED_EMAILS_JSON='["operator@example.invalid"]',FASTLINK_PREVIEW_ACCESS_JWKS_JSON=json.dumps(jwks,separators=(',',':')))
 if any(not isinstance(v,str) or 'NOT_BOUND' in v for v in config['vars'].values()):raise RuntimeError('UNBOUND_PUBLIC_CONFIG')
 put(dest/'wrangler.runtime.json',(json.dumps(config,indent=2)+'\n').encode())
 put(private/'cloudflare-wallet.secret.json',(json.dumps({'FASTLINK_PREVIEW_GATEWAY_PROOF':material['FASTLINK_PREVIEW_GATEWAY_PROOF']})+'\n').encode())
 put(ROOT/'PUBLISH-INPUTS-RESULT.json',(json.dumps({'status':'WALLET_ONLY_PREPARED','cloudCalls':0,'secretsEmitted':False})+'\n').encode())
 print(json.dumps({'status':'WALLET_ONLY_PREPARED','cloudCalls':0}))
if __name__=='__main__':main()
