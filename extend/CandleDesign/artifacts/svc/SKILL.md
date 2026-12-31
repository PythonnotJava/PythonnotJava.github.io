---
name: svc
description: "Expose a memory check to a local client."
metadata:
  format: "1"
  package: "svc"
  sdk: ">=0.1.2"
  dependencies:
    packet: "../packet"
---
# Local service

Run `candle build main.candle --mcp --release -o svc.exe` and launch `svc.exe --transport stdio`.
