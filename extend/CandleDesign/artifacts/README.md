# Candle 语言的设计 · 实验附件

第 4 节的新实验与第 5 节的历史数据分开保存。本文未进行大模型评测，未在线发布论文。脚本不需要 API 密钥。

## 第 3 节的依赖检查

在临时目录中并排复制 `svc` 和 `packet`，把 `CANDLE_LIB` 指向该临时目录。在 `svc` 中运行 `candle deps main.candle`，记录解析到的 `packet` 路径。每次修改 `svc/SKILL.md` 前先恢复原文件，再分别执行以下检查。

1. 仅将 `description` 改成 `"Check memory budgets in MiB for a local agent."`。解析到的库路径应与原先相同。
2. 删除 `metadata.dependencies` 及其子项。应报告未声明的依赖 `packet`。
3. 将 `metadata.sdk` 改为 `">=9.0.0"`。使用 Candle 0.1.2 时应报告 SDK 版本不满足要求。

这三项检查只验证 Candle 对清单字段的处理。它们没有测量智能体选择技能的准确率。

## 复算表格与图

在本目录运行 `python analyze.py`，只用 Python 标准库。若要重绘两张原创矢量图，在有 ReportLab 4.5.1 的环境中运行 `python figures.py`。脚本使用 ReportLab 自带的 Bitstream Vera 字体。

- `data/calls.csv` 有 700 个测量值，每次启动 50 对，共 7 次启动。single 表示 16 个串行请求，batch 表示 1 个批量请求。每个计时值都覆盖 16 项结果。
- `data/memory.csv` 是 7 次启动的三个观测点，包含服务和已启动的工作进程，单位为字节。discovery 在工具发现后采样，warm 在两种策略各预热一次后采样，end 在 50 对计时完成后采样。
- `data/growth.csv` 为单独 30,000 次调用实验的 121 个采样点。Windows 私有提交量按 broker 和 worker 分列，转换为 MiB 时除以 1,048,576。
- `data/schema.json` 是 tools/list 返回值中的工具列表，`data/checks.txt` 保留五项反例诊断，机器相关路径已替换。`data/compiler.sha256` 是第 4 节测量使用的开发版编译器指纹。版本号相同的 SDK 可能有不同构建。
- `data/results-5800h.csv` 与 `data/windows-hello.csv` 取自 [Candle 仓库的历史基准目录](https://github.com/Spiritst/Candle/tree/2bbbee9314eaf9bb9907bd465b394de494114e91/benchmarks/native)，按原项目 Apache-2.0 许可证附带副本。该目录提供算法和测量脚本。未重新执行历史窗口或三语言基准。

## 重新执行本地实验

使用 Windows x64、支持项目清单及 MCP 的 Candle SDK、LLVM Clang、MSVC 构建工具和 Windows SDK。本次环境为 Windows 10 19045、Ryzen 7 5800H、Python 3.12.9、psutil 7.2.2。用当前 SDK 复测前，先核对构建版本。每项脚本都在独立临时目录构建服务，关闭其输入并等待正常退出。

```powershell
$env:CANDLE_ROOT = 'D:\SDK\Candle'
python reproduce.py
python longevity.py
```

第一条 Python 命令在新建的 `new-日期时间` 目录输出原始值。第二条在当前目录写 `growth.csv`，再次执行会覆盖这个本地副本，不动论文的 `data/growth.csv`。这两条命令测量的是具体客户端、传输和服务实现的整体开销，不构成对 MCP 协议所有功能的验证。

将上述测量与历史样本分开的原因是第 4 节使用了本地 SDK 开发构建，而第 5 节历史样本并未逐条记录编译器二进制指纹。虚拟化、系统负载、调度器和 CPU 频率都会改变结果。
