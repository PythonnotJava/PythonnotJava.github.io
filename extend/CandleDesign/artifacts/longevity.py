"""Optional single-run memory follow-up. Uses the same SDK as reproduce.py."""
import subprocess, tempfile, csv, psutil, json, shutil, os
from pathlib import Path
from reproduce import CLI, HERE, META
with tempfile.TemporaryDirectory(dir=HERE) as d:
    for package in ["packet","svc"]:
        shutil.copytree(HERE/package,Path(d)/package,ignore=shutil.ignore_patterns("build","*.exe"))
    project=Path(d)/"svc"
    env=dict(os.environ,CANDLE_LIB=d)
    subprocess.run([CLI,"build","main.candle","--mcp","--release","-o","service.exe"],
                   cwd=project,env=env,check=True)
    with subprocess.Popen([project/"service.exe","--transport","stdio"],cwd=project,env=env,
                          stdin=subprocess.PIPE,stdout=subprocess.PIPE) as p, (HERE/"growth.csv").open("w",newline="") as f:
        server=psutil.Process(p.pid)
        w=csv.writer(f)
        w.writerow(["requests","broker_private_bytes","worker_private_bytes"])
        for i in range(1,30001):
            req={"jsonrpc":"2.0","id":i,"method":"tools/call","params":{"_meta":META,
                 "name":"headroom","arguments":{"budget":64,"used":i%16+56}}}
            p.stdin.write(json.dumps(req,separators=(",",":")).encode()+b"\n")
            p.stdin.flush()
            rep=json.loads(p.stdout.readline())
            assert rep["id"]==i and rep["result"]["structuredContent"]==8-i%16
            if i==1 or i%250==0:
                worker,=[c for c in server.children() if c.name()=="service.exe"]
                w.writerow([i,server.memory_info().private,worker.memory_info().private])
        p.stdin.close()
        assert p.wait(timeout=10)==0

