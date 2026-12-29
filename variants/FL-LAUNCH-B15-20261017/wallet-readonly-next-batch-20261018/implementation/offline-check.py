from pathlib import Path
import re,ast,json
r=Path(__file__).resolve().parent
s=(r/"INITIALIZE.sql").read_text()
names=re.findall(r"CREATE FUNCTION public\.(b15w_[a-z_]+)",s)
assert set(names)=={"b15w_user_login_lookup","b15w_user_issue_session","b15w_user_session_event","b15w_user_refresh","b15w_bind_end_user"} and len(names)==5
assert len(re.findall(r"CREATE POLICY ",s))==2
assert "ALTER POLICY" not in s and "bind_admin" not in s and "CREATE TABLE" not in s.replace("CREATE TEMP TABLE","TEMP_TABLE")
assert not re.search(r"GRANT (?:ALL|SELECT ON ALL|INSERT ON ALL)",s)
assert 'ON public."Card"' in s and 'ON public."AuditLog"' in s
assert not any('ON public."'+n+'"' in s for n in ["CardBalance","CardRestriction","CardTransaction","SupportCase","WalletAccount","WalletTransaction"])
assert 'NOBYPASSRLS' in s and 'NOINHERIT' in s and 'NOCREATEROLE' in s
assert s.count('SET search_path=\'\'')==5
for f in ["driver.py","offline-check.py"]:ast.parse((r/f).read_text())
v=json.loads((r/"INPUTS.json").read_text());assert v["scope"]=="WALLET_ONLY" and v["limits"]["oauth"]==1
a=(r/"ACCOUNTS.template.sql").read_text()
assert 'INSERT INTO public."Customer"' not in a and 'changed<>2' in a
assert '"passwordHash"=CASE id' in a and 'runtime' not in a
ret=(r/"RETIRE.template.sql").read_text()
assert 'AdminSession' not in ret and 'DROP ' not in ret
print(json.dumps({"status":"PASS_STATIC_ONLY","functions":5,"policies":2,"runtimeBusinessTables":["Card"],"runtimeAudit":"INSERT_ONLY","databaseExecuted":False,"secretsGenerated":False}))
