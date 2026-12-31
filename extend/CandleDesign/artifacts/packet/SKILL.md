---
name: packet
description: "Check remaining memory for observations expressed in MiB."
metadata:
  format: "1"
  package: "packet"
  sdk: ">=0.1.2"
---
# Memory checks

Use `remaining` to check a single process. Supply whole MiB, with both inputs in the range 0 to 1,000,000. Keep the sign of the result. For a series of observations use `remaining_many` to preserve order. This function performs arithmetic and reads no process information.
