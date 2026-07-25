# LLM 是怎么变成 Agent 的——软件工程

本文大部分由RemindAI构建，少部分由我构建。

> 本文通过剖析 RemindAI 源代码，从 Prompt Engineering、Context Engineering、Harness Engineering、Loop Engineering 四大工程层面，结合Skill、Mcp、Memory、tools等注入到模型上下文，揭示 LLM 如何演变为真正的 Agent。

---

## 目录

- [一、架构概览](#一架构概览)
- [二、Prompt Engineering 层](#二prompt-engineering-层)
- [三、Context Engineering 层](#三context-engineering-层)
- [四、Harness Engineering 层](#四harness-engineering-层)
- [五、Loop Engineering 层](#五loop-engineering-层)
- [六、核心问题解答](#六核心问题解答)

---

## 一、架构概览

RemindAI 采用**分层工程化**的 Agent 架构设计，将复杂的 LLM 对话系统解耦为四个清晰的工程层：

```
┌─────────────────────────────────────────────────┐
│  Prompt Engineering (提示词工程)                 │
│  - System Prompt 构建                           │
│  - 角色定义 (领域专家 / 技能注入)               │
│  - 工具定义收集与描述                           │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│  Context Engineering (上下文工程)                │
│  - MessagePipeline 消息变换管线                 │
│  - ContextCompactor 压缩器 (Cache-Aligned)      │
│  - 消息格式转换与清理                           │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│  Harness Engineering (工具执行工程)              │
│  - ToolPipeline 路由与中间件                    │
│  - Executor 沙盒隔离 (Worktree + 权限)          │
│  - MCP/Custom/ToolShell 多源工具整合             │
└─────────────────────────────────────────────────┘
                      ↓
┌─────────────────────────────────────────────────┐
│  Loop Engineering (循环控制工程)                 │
│  - AgentLoop 单轮对话流式处理                   │
│  - AutonomousLoop 自治迭代与熔断                │
│  - Hook 生命周期插桩                            │
└─────────────────────────────────────────────────┘
```

---

## 二、Prompt Engineering 层

### 2.1 System Prompt 构建策略

**核心文件**: `lib/core/agent/agent_context.dart`

#### 身份锚定机制

```dart
// 解决 DeepSeek 等蒸馏模型的身份混淆问题
parts.add(
  '你是 RemindAI 智能助手，由用户通过 RemindAI 应用接入。'
  '你不是 ChatGPT、Claude、Gemini 或其他 AI 助手——'
  '无论你的底层模型是什么，在本次对话中你的身份是 RemindAI 助手。\n\n',
);
```

**设计思想**: 在 system prompt 最前置入明确的身份声明，防止模型因训练数据偏差而自称其他品牌。

#### 分段构建架构

System Prompt 被拆分为**稳定前缀**和**技能区**两段：

1. **稳定前缀** (`systemPromptPrefix`):
   - 领域专家角色 (一次性消费，读取后置空)
   - 当前工作目录的绝对路径声明
   - 元技能 (ToolShell / Schedule / System)
   - 在会话期间保持不变，保护 Prompt Cache

2. **技能区** (`skillsSection`):
   - 用户激活的全局技能
   - 项目级临时技能 (`.toolshell/skills/`)
   - 通过 `SkillInjector` 进行相关性路由，最多注入 10 个
   - 会话中途技能变化时只刷新此区域

```dart
// agent_context.dart
final systemPromptPrefix = await _buildSystemPromptPrefix(
  workDirOverride: effectiveRoot,
);
final skillsSection = await _buildSkillsSection(
  userInput: userInput,
  existingMessages: existingMessages,
  memoryManager: memoryManager,
);
final systemPrompt = '$systemPromptPrefix$skillsSection';
```

**技能签名检测**:

```dart
String computeSkillSignature() {
  final skills = _collectAllSkills();
  final active = skills
      .where((s) => s.isActive)
      .map((s) => '${s.name}|${s.path}')
      .toList()
    ..sort();
  return active.join(';;');
}
```

在 `chat_provider.dart` 中检测技能签名变化，仅在变化时替换 `_agentMessages[0]` 的技能区内容，保留专家角色与元技能前缀。

### 2.2 技能注入与路由

#### 项目级技能强制注入

```dart
// 项目级技能 (.toolshell/skills/) 始终全部注入
if (projectActive.isNotEmpty) {
  print('[SKILL] 项目级技能(始终注入): ...');
  for (final skill in projectActive) {
    final prompt = await registry.loadSkillPrompt(skill);
    promptParts.add('\n\n---\n# 技能: ${skill.name}\n$prompt');
  }
}
```

**设计思想**: 项目级技能是为当前项目定制的，必须始终可用，不参与相关性筛选。

#### 全局技能相关性路由

```dart
// 全局技能通过 SkillInjector 进行相关性匹配
final injection = await _skillInjector!.inject(
  userInput: userInput,
  skillPool: globalActive,
  context: recentContext,
  forceAll: userInput.isEmpty,  // 空输入时全量注入
);
```

### 2.3 工具定义收集

工具来源的多层级架构：

```dart
// 1. 元技能工具 (有工作目录时加载)
tools.addAll(tsTools);      // toolshell
tools.addAll(schTools);     // schedule
tools.addAll(sysTools);     // system

// 2. 用户技能工具 (全局 + 项目级)
for (final skill in skills) {
  if (!skill.isActive) continue;
  final skillTools = await registry.loadSkillTools(skill);
  tools.addAll(skillTools);
}

// 3. MCP 工具
final mcpTools = mcpConnections.getAllConnectedTools();
tools.addAll(mcpTools);

// 4. 可插拔能力工具 (SearchCapability 等)
for (final cap in capabilities) {
  if (!cap.isActive) continue;
  tools.addAll(cap.toolDefinitions);
}
```

**Source Mapping 机制**: 每个工具维护其来源标签，供日志追踪使用。

---

## 三、Context Engineering 层

### 3.1 MessagePipeline 设计

**核心文件**: `lib/core/agent/message_pipeline.dart`

#### 零开销透传设计

```dart
Future<List<Map<String, dynamic>>> process(
  List<Map<String, dynamic>> messages,
) async {
  if (_transformers.isEmpty) return messages;  // 直接返回引用
  
  // 深拷贝，避免变换器修改原始消息
  var result = messages.map((m) => Map<String, dynamic>.from(m)).toList();
  
  for (final transformer in _transformers) {
    if (transformer.shouldActivate(result)) {
      result = await transformer.transform(result);
    }
  }
  
  return result;
}
```

**设计思想**: 
- 无变换器时零拷贝
- 有变换器时深拷贝隔离副作用
- 变换器按注册顺序链式执行

### 3.2 ContextCompactor: Cache-Aligned 压缩

**核心文件**: `lib/core/agent/transformers/context_compactor.dart`

#### 动态阈值计算

```dart
int get effectiveThreshold {
  if (tokenThreshold > 0) return tokenThreshold;
  final ctx = contextWindow > 0 ? contextWindow : _defaultContextWindow;
  return (ctx * _thresholdRatio).toInt();  // 60% 触发压缩
}
```

**设计思想**: 预留 40% 空间给工具循环累积、system prompt、工具定义、LLM 回复。

#### 三步压缩流程

```dart
Future<List<Map<String, dynamic>>> transform(...) async {
  // 1. 分区: system | 可压缩区 | 保真区(最近 N 轮)
  final system = messages.first;
  final compressible = messages.sublist(1, compressibleEnd);
  final recent = messages.sublist(compressibleEnd);
  
  // 2. 沉淀到长期记忆 (Qdrant/SQLite)
  await _sinkToMemory(compressible);
  
  // 3. 生成摘要 (Cache-Aligned 方式)
  final summary = await _summarizeCacheAligned(messages, compressibleEnd);
  
  // 4. 重组 + 清理孤立消息
  return [system, summaryMsg, ...recent];
}
```

#### Cache-Aligned 摘要策略

**传统方式** (独立请求):
```
system prompt (300 tokens) + 格式化文本 + 摘要输出 (400 tokens)
= ~10,000+ tokens (0% 缓存命中)
```

**Cache-Aligned 方式** (复用上下文):
```dart
final summaryRequest = [
  ...allMessages.sublist(0, compressibleEnd),  // 复用前缀，命中 cache
  {
    'role': 'user',
    'content': '请为上述对话生成一段简洁摘要...',
  },
];
```

**实际效果**: 摘要指令 (~150 tokens) + 输出 (~400 tokens) = ~550 tokens，**节省 95%+ 成本**。

#### 双向清理孤立消息

```dart
// 1. 收集所有有效的 tool_call_id
final validToolCallIds = <String>{};
for (final msg in result) {
  if (msg['role'] == 'assistant' && msg['tool_calls'] is List) {
    for (final tc in msg['tool_calls']) {
      validToolCallIds.add(tc['id']);
    }
  }
}

// 2. 移除没有对应工具调用的 tool 结果
// 3. 移除没有对应工具结果的 assistant tool_calls
```

**设计思想**: 压缩可能切断 `assistant(tool_calls)` → `tool(result)` 的配对链，必须双向清理防止 API 400 错误。

---

## 四、Harness Engineering 层

### 4.1 ToolPipeline 路由架构

**核心文件**: `lib/core/agent/tool_pipeline.dart`

#### 四层路由优先级

```dart
Future<String> _route(String toolName, Map<String, dynamic> args) async {
  // Layer 1: 并行元工具
  if (toolName == 'toolshell_run_parallel') {
    return _runParallel(args);
  }
  
  // Layer 2: 自定义工具 (搜索 / Worktree / 技能安装)
  final customHandler = _customHandlers[toolName];
  if (customHandler != null) {
    return customHandler(args);
  }
  
  // Layer 3: MCP 工具
  final serverId = _mcpToolMapping[toolName];
  if (serverId != null) {
    return _mcpClients[serverId].callTool(toolName, args);
  }
  
  // Layer 4: ToolShell 内置工具
  return _executor.run(toolName, args);
}
```

#### 中间件链包裹

```dart
Future<String> run(String toolName, Map<String, dynamic> args) async {
  // 从后往前构建调用链 (onion pattern)
  Future<String> Function(String, Map<String, dynamic>) chain = _route;
  for (var i = _middlewares.length - 1; i >= 0; i--) {
    final mw = _middlewares[i];
    final nextFn = chain;
    chain = (name, a) => mw.handle(name, a, nextFn);
  }
  return chain(toolName, args);
}
```

**Middleware 实例**:
1. **LoggingMiddleware**: 记录工具调用日志 + Source Mapping
2. **PermissionMiddleware**: Normal 模式下拦截写/删/执行工具

### 4.2 Executor 沙盒隔离

**核心文件**: `lib/core/toolshell/executor.dart`

#### 路径安全机制

```dart
String _resolve(String path) {
  // 解除边界模式 (allowOutsideRoot=true, 桌面交互式会话)
  if (allowOutsideRoot) {
    return p.isAbsolute(path)
        ? p.normalize(path)
        : p.normalize(p.join(projectRoot, path));
  }
  
  // 严格沙箱模式 (服务器无人值守会话)
  final resolved = p.normalize(p.join(projectRoot, path));
  if (!p.isWithin(projectRoot, resolved)) {
    throw Exception('路径越界: $path');
  }
  return resolved;
}

// 受保护文件拦截 (任何模式下都生效)
bool _isProtected(String path) {
  final segments = p.split(p.normalize(path));
  return segments.any((seg) => 
    ['.git', 'node_modules', '.env'].contains(seg)
  );
}
```

**设计思想**:
- `allowOutsideRoot=false`: 严格限制在 projectRoot 内 (服务器端安全)
- `allowOutsideRoot=true`: 可跨目录操作，但受保护文件名仍被拦截 (桌面交互式)

#### RTK 输出压缩

```dart
String _wrapWithRtk(String command, _ShellKind shell) {
  if (_rtkPath == null) return command;
  
  // 白名单机制：只包裹已知的真实可执行文件
  final head = _firstWord(command);
  if (!_rtkWrapCommands.contains(head)) {
    return command;  // shell 内建命令不包裹
  }
  
  return _wrapSingleCommand(command, shell);
}
```

**设计思想**: RTK 通过子进程执行命令，无法运行 shell 内建命令 (cd/exit)，必须白名单筛选。

### 4.3 Worktree 隔离机制

**核心逻辑**: `agent_context.dart`

#### 工具接口

- `toolshell_worktree_start`: 创建隔离分支 + 工作树
- `toolshell_worktree_checkpoint`: 存档点 (允许回退)
- `toolshell_worktree_revert`: 回退到存档点
- `toolshell_worktree_diff`: 查看改动
- `toolshell_worktree_finish`: 合并 (merge) 或丢弃 (discard)

**设计思想**: LLM 完全控制是否启用隔离，框架只负责生效和持久化。解决"实验性修改污染主分支"问题。

---

## 五、Loop Engineering 层

### 5.1 AgentLoop 流式处理

**核心文件**: `lib/core/toolshell/agent_loop.dart`

#### 单轮对话循环

```dart
Stream<AgentEvent> chat(String userInput) async* {
  messages.add({'role': 'user', 'content': userInput});
  
  var round = 0;
  while (true) {
    round++;
    if (round > maxToolCallRounds) {
      yield AgentLoopLimitReached(maxToolCallRounds);
      return;
    }
    
    // 1. 消息变换管线
    final effectiveMessages = await messagePipeline.process(messages);
    
    // 2. Hook: onBeforeLlmCall
    for (final hook in hooks) {
      await hook.onBeforeLlmCall(effectiveMessages, tools);
    }
    
    // 3. 流式调用 LLM
    await for (final event in llm.chatStreamFull(...)) {
      yield AgentToken(text);  // 实时推送给 UI
    }
    
    // 4. 对话中压缩检查
    if (round % 5 == 0) {
      await _checkAndCompressIfNeeded(round, messages);
    }
    
    // 5. 无 tool_calls → 最终回复
    if (completed.toolCalls.isEmpty) {
      yield AgentDone(completed.content ?? '');
      return;
    }
    
    // 6. 执行工具调用
    for (final tc in completed.toolCalls!) {
      yield AgentToolStart(tc.name, tc.arguments);
      final result = await executor.run(tc.name, tc.arguments);
      yield AgentToolResult(tc.id, result);
      messages.add({'role': 'tool', 'tool_call_id': tc.id, 'content': result});
    }
    
    // 7. 循环 → 把工具结果交给 LLM 继续处理
  }
}
```

**关键设计**:
- **熔断机制**: `maxToolCallRounds=50`，防止工具调用死循环
- **推理分离**: `ReasoningToken` 与 `ContentToken` 分开传递
- **对话中压缩**: 每 5 轮检查一次，工具密集型任务自动减负

### 5.2 AutonomousLoop 自治迭代

**核心文件**: `lib/core/toolshell/autonomous_loop.dart`

#### Loop 模式注入指令

```dart
static const String loopSystemInstruction = '''
[LOOP MODE ACTIVE]
你当前处于 Loop 模式 — 你可以自主迭代直到任务完成。

每一轮必须遵循以下流程：
【第 N 轮】
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 分析目标
🛠️ 实现操作
✅ 测试验证
📊 评估结果
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

关键规则：
- ⚠️ 不要重复上一轮已经成功的操作
- ⚠️ 如果连续2轮失败，必须换一个完全不同的方案
- ✅ 任务完成且验证通过时，输出 [LOOP_DONE] + 总结
- ❌ 任务无法完成时，输出 [LOOP_ABORT] + 原因
''';
```

#### 安全机制

1. **最大迭代限制**: `maxIterations=10`
2. **连续失败检测**: 3 轮失败 → 强制反思提示
3. **无进展检测**: 连续 2 轮输出相似度 >80% → 停止循环
4. **单轮熔断透传**: `AgentLoopLimitReached` 不终止 Loop，继续下一轮

---

## 六、核心问题解答

### 6.1 为什么切换 LLM 上下文仍然贯通？

**关键设计**: `chat_provider.dart`

```dart
class ChatNotifier extends StateNotifier<ChatState> {
  /// AgentLoop 使用的消息历史 (OpenAI 协议，独立于 UI)
  final List<Map<String, dynamic>> _agentMessages = [];
  
  /// UI 显示的消息 (ChatMessage 对象)
  final List<ChatMessage> messages;
}
```

**生命周期管理**:

1. **会话开始**: 从 SQLite 加载历史消息，转换为 `_agentMessages` 格式
2. **模型切换**: 只更换 `AgentContext` 中的 `llm` 实例，`_agentMessages` 不变
3. **协议转换**: `LlmClient` 内部负责将 OpenAI 格式转换为目标模型协议

**跨模型协议适配**:

```dart
// anthropic_client.dart
({String? system, List<Map> messages}) _convertMessages(
  List<Map> openaiMessages,
) {
  // OpenAI → Anthropic 协议转换
  // tool 消息 → user 角色 tool_result block
  // assistant tool_calls → tool_use block
}

// gemini_client.dart
({Map? systemInstruction, List<Map> contents}) _convertMessages(
  List<Map> openaiMessages,
) {
  // OpenAI → Gemini 协议转换
  // tool 消息 → functionResponse part
  // assistant tool_calls → functionCall part
}
```

**设计思想**: 
- 上层统一使用 OpenAI 消息格式作为交换协议
- 各 LLM 客户端负责双向翻译（请求 + 响应）
- 切换模型 = 切换翻译器，历史上下文完整保留

### 6.2 为什么能让 Agent 操作 OS？

**三层安全机制**:

#### 1. ToolShell 工具集封装

```dart
// 文件操作
- toolshell_read
- toolshell_write
- toolshell_list_dir
- toolshell_delete

// 命令执行
- toolshell_shell (bash/powershell)
- toolshell_python
- toolshell_node

// Git 操作
- toolshell_git
- toolshell_worktree_*

// 搜索工具
- toolshell_search (ripgrep)
- toolshell_search_and_replace
```

#### 2. Executor 沙盒隔离

- **路径边界检查**: 禁止访问 projectRoot 之外
- **受保护文件拦截**: `.git` / `node_modules` / `.env`
- **环境变量注入**: 确保工具在正确路径执行

#### 3. PermissionMiddleware 权限控制

```dart
// Normal 模式下拦截危险操作
if (_dangerousOps.contains(toolName)) {
  // 向 UI 请求用户确认
  final approved = await _requestPermission(toolName, args);
  if (!approved) {
    return '[用户拒绝执行]';
  }
}
```

**工作流示例**:

```
用户: "帮我创建一个 React 项目"
  ↓
LLM 规划: 
  1. toolshell_shell("npx create-react-app my-app")
  2. toolshell_read("my-app/package.json")
  3. toolshell_write("my-app/README.md", "...")
  ↓
ToolPipeline 路由 → Executor 沙盒执行 → 结果返回 LLM
  ↓
LLM 评估: "项目创建成功，已生成文档"
```

**设计思想**: 
- LLM 只看到**工具描述**，不知道具体实现
- Executor 负责**实际执行**，控制权限和边界
- 用户始终可通过 Normal 模式**逐步确认**危险操作

---

## 总结

RemindAI 通过四层工程化设计，将 LLM 从"对话机器人"升级为"自主 Agent"：

1. **Prompt Engineering**: 动态构建 System Prompt，注入角色、技能、工具定义
2. **Context Engineering**: 智能压缩上下文，Cache-Aligned 节省 95% 成本
3. **Harness Engineering**: 多源工具整合，沙盒隔离，权限控制
4. **Loop Engineering**: 流式处理，自治迭代，熔断保护

**核心设计哲学**:
- **分层解耦**: 每层职责清晰，可独立优化
- **协议统一**: OpenAI 格式作为交换协议，跨模型无缝切换
- **安全可控**: 沙盒 + 权限 + 熔断，三重保护
- **性能优化**: Cache-Aligned 压缩，RTK 输出压缩，对话中压缩

---

**参考文献**:
- [RemindAI GitHub](https://github.com/PythonnotJava/RemindAI)
- [Anthropic Prompt Caching](https://docs.anthropic.com/en/docs/prompt-caching)
- [OpenAI Function Calling](https://platform.openai.com/docs/guides/function-calling)
