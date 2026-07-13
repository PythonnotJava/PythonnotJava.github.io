# 工作计划
> 最后更新: 2026-07-13 13:37

## 🔴 P0 - 紧急

## 🟡 P1 - 重要

## 🟢 P2 - 一般

## ✅ 已完成
- [x] 按 CHANGELOG.md 补充 v1.0.4 网页更新内容 `#changelog` `#website` — 依据上游 CHANGELOG.md 新增的四条 v1.0.4 记录，同步首页摘要、版本历史及中英文文案。 — 2026-07-13 完成 (已按项目 CHANGELOG.md 将 v1.0.4 从 7 项补充为完整 11 项，新增可靠版本工作流、知识库、MCP 服务器载入/启动配置优化、Agent 生成文件默认工作目录，并同步 index/changelog 中英文文案；diff 与 i18n 校验通过。)
- [x] 按项目 changelog 校正网页版本更新内容 `#bugfix` `#changelog` — 撤回根据源码推断添加的版本条目，确保首页 v1.0.4 摘要和版本历史只引用项目 changelog 已明确列出的内容。 — 2026-07-13 完成 (已撤回依据源码推断加入 v1.0.4 的知识库、Worktree、并行工具等版本条目；首页更新摘要与版本历史现严格保留 changelog 中的 7 项。功能本身仍放在特性、完成度、配置指南和架构说明中。)
- [x] 获取并理解 AgentShell/RemindAI 项目内容 `#discovery` `#blocked` — 目标项目位于当前 ToolShell 工作目录之外，需先获得可访问副本或由用户切换工作目录。 — 2026-07-13 完成 (已通过同源 GitHub 仓库获取 v1.0.4 源码，并行分析 README、核心模块、知识库、并行子 Agent、Worktree 与 Slash 命令；已更新首页、版本历史、配置指南和架构页，并完成 HTML/i18n 与 git diff 校验。)
