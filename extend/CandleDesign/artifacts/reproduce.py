"""Rebuild the two-tool packet example and record end-to-end MCP timings.
Requires Python 3.10+, psutil, Windows x64, and a native Candle SDK.
Set CANDLE_ROOT to its root. All writes go to a temporary or a new output directory.
"""
from pathlib import Path
import csv, hashlib, json, os, random, shutil, statistics, subprocess, tempfile, time
import psutil
HERE = Path(__file__).resolve().parent
SDK = Path(os.environ["CANDLE_ROOT"]).resolve()
CLI = SDK / "bin" / "candle.exe"
META = {"io.modelcontextprotocol/protocolVersion":"2026-07-28",
        "io.modelcontextprotocol/clientCapabilities":{},
        "io.modelcontextprotocol/clientInfo":{"name":"paper","version":"1"}}
VALUES = list(range(56,72))
EXPECTED = [64-i for i in VALUES]

def run():
    output = HERE / ("new-" + time.strftime("%Y%m%d-%H%M%S"))
    output.mkdir()
    digest = hashlib.sha256((SDK / "bin/candlec.exe").read_bytes()).hexdigest()
    print("Compiler SHA-256", digest)
    (output/"compiler.sha256").write_text(digest+"  candlec.exe\n",encoding="utf-8")
    with tempfile.TemporaryDirectory(dir=output) as d:
        project = Path(d)/"svc"
        for name in ("packet","svc"):
            shutil.copytree(HERE/name,Path(d)/name,ignore=shutil.ignore_patterns("build","*.exe"))
        env = dict(os.environ, CANDLE_LIB=d, CANDLE_ROOT=str(SDK))
        def command(*args, ok=True):
            p = subprocess.run([CLI,*args], cwd=project, env=env, capture_output=True, timeout=120)
            if (p.returncode==0)!=ok:
                raise RuntimeError((args,p.returncode,p.stdout,p.stderr))
            return (p.stdout+p.stderr).decode("utf8","replace").strip()
        code, skill = project/"main.candle",project/"SKILL.md"
        initial, original = code.read_text("utf-8"),skill.read_text("utf-8")
        checks = []
        for name,change in [("swapped",initial.replace("=> remaining(budget, used)","=> remaining(used, budget)")),
                            ("undocumented",initial.replace("/// Compute","// Compute")),
                            ("duplicate",initial.replace('name: "remaining_many"','name: "headroom"'))]:
            code.write_text(change,"utf-8")
            msg = command("check","main.candle","--mcp",ok=False)
            checks.append((name,msg))
        code.write_text(initial,"utf-8")
        for name,change in [("undeclared",original.split("  dependencies:")[0]+"---\n"),
                            ("sdk",original.replace(">=0.1.2",">=9.0.0"))]:
            skill.write_text(change,"utf-8")
            msg = command("deps","main.candle",ok=False)
            checks.append((name,msg))
        skill.write_text(original,"utf-8")
        (output/"checks.txt").write_text("\n".join(name+" "+msg.replace(d,"WORK").replace(str(SDK),"SDK")
                                                   for name,msg in checks),encoding="utf8")
        command("build","main.candle","--mcp","--release","-o","service.exe")
        with (output/"calls.csv").open("w",newline="") as tf, (output/"memory.csv").open("w",newline="") as mf:
            tw,mw = csv.writer(tf),csv.writer(mf)
            tw.writerow(["run","trial","variant","ns"])
            mw.writerow(["run","stage","processes","private_bytes"])
            rng = random.Random(1729)
            for r in range(1,8):
                cmd = [project/"service.exe","--transport","stdio"]
                with subprocess.Popen(cmd,cwd=project,env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as proc:
                    server=psutil.Process(proc.pid)
                    def sample(stage):
                        procs=[server]+[p for p in server.children(recursive=True) if p.name()=="service.exe"]
                        mw.writerow([r,stage,len(procs),sum(p.memory_info().private for p in procs)])
                    ident=0
                    def rpc(method,**params):
                        nonlocal ident
                        ident+=1
                        req={"jsonrpc":"2.0","id":ident,"method":method,"params":{"_meta":META,**params}}
                        proc.stdin.write(json.dumps(req,separators=(",",":")).encode("utf8")+b"\n")
                        proc.stdin.flush()
                        rep=json.loads(proc.stdout.readline())
                        assert rep["id"]==ident
                        return rep
                    def call(name,used):
                        return rpc("tools/call",name=name,arguments={"budget":64,"used":used})["result"]
                    def collect(mode):
                        if mode=="single":
                            return [call("headroom",x)["structuredContent"] for x in VALUES]
                        return call("remaining_many",VALUES)["structuredContent"]
                    tools=rpc("tools/list")["result"]["tools"]
                    assert {x["name"] for x in tools}=={"headroom","remaining_many"}
                    tool=next(t for t in tools if t["name"]=="headroom")
                    assert "negative result" in tool["description"]
                    assert set(tool["inputSchema"]["required"])=={"budget","used"}
                    assert tool["outputSchema"]["type"]=="integer"
                    if r==1:
                        (output/"schema.json").write_text(json.dumps(tools,indent=2), encoding="utf8")
                    sample("discovery")
                    assert call("headroom","56")["isError"]
                    assert rpc("tools/call",name="remaining",arguments={})["error"]["code"]==-32602
                    for mode in ["single","batch"]:
                        assert collect(mode)==EXPECTED
                    sample("warm")
                    rows={"single":[],"batch":[]}
                    for t in range(1,51):
                        order=["single","batch"]
                        rng.shuffle(order)
                        for mode in order:
                            start=time.perf_counter_ns()
                            result=collect(mode)
                            elapsed=time.perf_counter_ns()-start
                            assert result==EXPECTED
                            tw.writerow([r,t,mode,elapsed])
                            rows[mode].append(elapsed)
                    sample("end")
                    print(r,{k:statistics.median(v)/1e6 for k,v in rows.items()})
                    proc.stdin.close()
                    assert proc.wait(timeout=10)==0
if __name__=="__main__":
    run()
