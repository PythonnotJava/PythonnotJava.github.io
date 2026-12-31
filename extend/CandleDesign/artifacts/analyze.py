"""Recalculate the reported medians using the raw CSV samples. Standard library only."""
import csv
from pathlib import Path
from statistics import median
from itertools import product
ROOT=Path(__file__).resolve().parent/'data'

def read(name):
    with (ROOT/name).open(encoding="utf-8-sig",newline="") as f:
        return list(csv.DictReader(f))

def cpu():
    records=read("results-5800h.csv")
    assert len(records)==196
    groups={}
    expected={"recurrence":750001063395,"prime":78497,"orbit":38484916,
              "text":1095530496,"team":5861914705920}
    for row in records:
        k,w,l=row["kernel"],int(row["workers"]),row["language"]
        assert int(row['checksum'])==expected[k]
        groups.setdefault((k,w,l),{})[int(row['round'])]=float(row["ms"])
    assert len(groups)==28 and all(len(g)==7 for g in groups.values())
    m={key:median(v.values()) for key,v in groups.items()}
    for k,w in product(("recurrence","prime","orbit"),(1,8)):
        a,b,c=[m[k,w,l] for l in ("candle","cpp","rust")]
        print(k,w,f"{a:.3f} {b:.3f} {c:.3f} ratio-fastest={a/min(b,c):.3f} speedup={m[k,1,'candle']/a:.3f}",
              "range", [round(fn(groups[k,w,'candle'].values()),3) for fn in [min,max]])
    for k,w in [("team",8),("text",1)]:
        a,b=m[k,w,"baseline"],m[k,w,"candle"]
        print(k,w,f"{a:.3f} {b:.3f} {a/b:.2f}x")

def mcp():
    times=read("calls.csv")
    mem=read("memory.csv")
    assert len(times)==700 and len(mem)==21
    pairs=[]
    for i in range(1,8):
        a=[]
        for mode in ("single","batch"):
            x=[int(t['ns'])/1e6 for t in times if t['variant']==mode and int(t['run'])==i]
            assert len(x)==50
            a.append(median(x))
        pairs.append(a)
    print("ms by launch",pairs)
    a,b=[median(z) for z in zip(*pairs)]
    print("two-stage medians (ms)",a,b,"ratio",a/b)
    for stage in ("discovery","warm","end"):
        print(stage,median(int(r["private_bytes"]) for r in mem if r["stage"]==stage)/2**20)
    series=read("growth.csv")
    assert len(series)==121
    total=[(int(s["broker_private_bytes"])+int(s["worker_private_bytes"]))/2**20 for s in series]
    print("growth",total[0],max(total),series[total.index(max(total))]["requests"],total[-1])

def windows():
    data=read("windows-hello.csv")
    assert len(data)==15
    for mode in ["before","default","dx12"]:
        print(mode,[round(median(float(r[k]) for r in data if r['mode']==mode),3)
                    for k in ["private_ws_mib","ws_mib","commit_mib","peak_ws_mib"]])

if __name__=="__main__":
    cpu()
    mcp()
    windows()
