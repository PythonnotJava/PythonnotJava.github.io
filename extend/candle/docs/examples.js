// Console samples use the Candle SDK. Interactive pages run the Web build of the displayed source.
const examples = {
  hello: {
    "group": "入门",
    "title": "第一个程序",
    "desc": "从 main 开始，向终端打印一行文字。",
    "note": "把代码保存成 hello.candle，在同一目录下执行运行命令。print 会输出一行，main 返回的 0 表示正常结束。",
    "files": {
      "hello.candle": "int main() {\n    print(\"Hello, Candle!\");\n    return 0;\n}"
    },
    "out": "Hello, Candle!"
  },
  variables: {
    "group": "入门",
    "title": "常量与变量",
    "desc": "把天数换算成小时，区分三种绑定。",
    "note": "hours 是编译期常量。days 的类型由 2 推断，可以继续累加。total 在运行时算出，使用 final 后只能赋值一次。",
    "files": {
      "variables.candle": "int main() {\n    const int hours = 24;\n    alias days = 2;\n    days += 1;\n    final int total = hours * days;\n    print(total);\n    return 0;\n}"
    },
    "out": "72"
  },
  logic: {
    "group": "入门",
    "title": "布尔值与分支",
    "desc": "判断任务是否可以开始。",
    "note": "&& 要求两个条件都满足。!paused 会将 false 取反，因此程序走进第一个分支。把 paused 改成 true 就会输出 wait。",
    "files": {
      "logic.candle": "int main() {\n    bool ready = true;\n    bool paused = false;\n    if (ready && !paused) {\n        print(\"go\");\n    } else {\n        print(\"wait\");\n    }\n    return 0;\n}"
    },
    "out": "go"
  },
  nullable: {
    "group": "入门",
    "title": "空值与默认值",
    "desc": "用 ?? 处理暂时缺失的昵称。",
    "note": "String? 允许 null。只有左边为空时才计算 ?? 右侧的表达式。空字符串仍是一个值，不会触发默认值。",
    "files": {
      "nullable.candle": "int main() {\n    String? nickname = null;\n    print(nickname ?? \"guest\");\n    nickname = \"Candle\";\n    print(nickname ?? \"guest\");\n    return 0;\n}"
    },
    "out": "guest\nCandle"
  },
  cast: {
    "group": "入门",
    "title": "从 Object 取出具体类型",
    "desc": "把同一行里的数字和文字恢复为不同类型。",
    "note": "用 assert 声明预期类型。取到的值实际是字符串时，改写为 assert int 不会将文字解析成数字。",
    "files": {
      "cast.candle": "int main() {\n    List<Object> row = [21, \"Candle\"];\n    int count = row[0] assert int;\n    String name = row[1] assert String;\n    print(count * 2);\n    print(name);\n    return 0;\n}"
    },
    "out": "42\nCandle"
  },
  operators: {
    "group": "入门",
    "title": "幂、整除与余数",
    "desc": "试一试右结合的幂运算和负数整除。",
    "note": "2 ** 3 ** 2 先算 3 的平方。~/ 的结果向下取整，所以 -7 ~/ 2 等于 -4。% 可以用来检测一个数能否被整除。",
    "files": {
      "operators.candle": "int main() {\n    print(2 ** 3 ** 2);\n    print(7 ~/ 2);\n    print(-7 ~/ 2);\n    print(7 % 2);\n    return 0;\n}"
    },
    "out": "512\n3\n-4\n1"
  },
  loops: {
    "group": "流程控制",
    "title": "提前退出循环",
    "desc": "遇到 6 停止，跳过前面的偶数。",
    "note": "break 会结束当前循环。continue 会跳过本轮余下代码，转入更新表达式。本例只累加了 1、3 和 5。",
    "files": {
      "loops.candle": "int main() {\n    int total = 0;\n    for (int i = 1; i <= 10; i++) {\n        if (i == 6) { break; }\n        if (i % 2 == 0) { continue; }\n        total += i;\n    }\n    print(total);\n    return 0;\n}"
    },
    "out": "9"
  },
  iterate: {
    "group": "流程控制",
    "title": "逐项访问列表",
    "desc": "在不手写下标的情况下遍历列表。",
    "note": "in 左侧声明每次迭代使用的变量，右侧给出可迭代的数据。列表没有元素时循环体不会执行。",
    "files": {
      "iterate.candle": "int main() {\n    List<int> scores = [9, 12, 21];\n    int total = 0;\n    for (int score in scores) {\n        total += score;\n    }\n    print(total);\n    return 0;\n}"
    },
    "out": "42"
  },
  countdown: {
    "group": "流程控制",
    "title": "按条件倒计时",
    "desc": "只要剩余次数大于零就重复执行。",
    "note": "when 在进入每一轮之前求值。循环体必须让条件有机会变为 false，也可以用 break 主动退出。",
    "files": {
      "countdown.candle": "int main() {\n    int left = 3;\n    when (left > 0) {\n        print(left);\n        left--;\n    }\n    print(\"Go!\");\n    return 0;\n}"
    },
    "out": "3\n2\n1\nGo!"
  },
  errors: {
    "group": "流程控制",
    "title": "抛出错误与清理",
    "desc": "捕获负数输入，结束时执行清理。",
    "note": "check 在输入非法时抛出字符串。catch 接收被抛出的值，final 块在离开 try 结构时执行，适合释放资源。",
    "files": {
      "errors.candle": "int check(int n) {\n    if (n < 0) { throw \"negative\"; }\n    return n;\n}\n\nint main() {\n    try {\n        print(check(-1));\n    } catch (error) {\n        print(error);\n    } final {\n        print(\"done\");\n    }\n    return 0;\n}"
    },
    "out": "negative\ndone"
  },
  named: {
    "group": "函数与模块",
    "title": "必填参数和默认值",
    "desc": "通过参数名传入数量，也可以指定单价。",
    "note": "花括号内声明命名参数。第一个调用省略 unit，使用默认值 5。第二个调用传入 7。省略 count 会在检查阶段报错。",
    "files": {
      "named.candle": "int price({required int count, int unit = 5}) {\n    return count * unit;\n}\n\nint main() {\n    print(price(count: 3));\n    print(price(count: 3, unit: 7));\n    return 0;\n}"
    },
    "out": "15\n21"
  },
  callbacks: {
    "group": "函数与模块",
    "title": "把函数作为参数",
    "desc": "声明函数类型，传入一个匿名函数。",
    "note": "int Function(int) 从左到右分别说明返回类型和参数类型。Transform 是这个类型的别名。lambda 表达式把参数乘以 3。",
    "files": {
      "callbacks.candle": "typedef Transform = int Function(int);\n\nint apply(Transform transform, int value) {\n    return transform(value);\n}\n\nint main() {\n    Transform triple = lambda (int n) => n * 3;\n    print(apply(triple, 14));\n    return 0;\n}"
    },
    "out": "42"
  },
  modules: {
    "group": "函数与模块",
    "title": "导出与排除名称",
    "desc": "用两个文件定义模块的公开接口。",
    "note": "将两个文件放在同一目录。numbers 导出两个函数，入口通过 except 排除 cube，所以可以直接调用 square。本版本的别名导入与名称筛选需分开使用。",
    "files": {
      "modules.candle": "import numbers except cube;\n\nint main() {\n    print(square(6));\n    return 0;\n}",
      "numbers.candle": "export {square, cube};\n\nint square(int n) => n * n;\nint cube(int n) => n * n * n;"
    },
    "out": "36"
  },
  namespace: {
    "group": "函数与模块",
    "title": "给模块起别名",
    "desc": "通过 math.square 明确函数来自哪个模块。",
    "note": "把两个文件放在同一目录。使用 alias 后，以别名限定模块中的名称。别名导入不能与 export 或 except 写在同一条语句中。",
    "files": {
      "namespace.candle": "import numbers alias math;\n\nint main() {\n    print(math.square(6));\n    return 0;\n}",
      "numbers.candle": "export {square, cube};\n\nint square(int n) => n * n;\nint cube(int n) => n * n * n;"
    },
    "out": "36"
  },
  docs: {
    "group": "函数与模块",
    "title": "读取文档注释",
    "desc": "用 docOf 读取紧贴函数的三斜线注释。",
    "note": "在声明前用连续的 /// 写说明。docOf(add) 读取声明上的文档，传入的是符号 add，写成 add(20, 22) 则会调用函数。",
    "files": {
      "docs.candle": "/// 计算两个整数的和。\nint add(int a, int b) => a + b;\n\nint main() {\n    print(docOf(add));\n    print(add(20, 22));\n    return 0;\n}"
    },
    "out": "计算两个整数的和。\n42"
  },
  counter: {
    "group": "类型与对象",
    "title": "构造对象与封装",
    "desc": "在类内部保存计数，通过公开方法修改。",
    "note": "构造函数 Counter(this.value) 把实参写入实例字段。private 字段由类内部维护，调用方通过 next() 获取递增结果。",
    "files": {
      "counter.candle": "class Counter {\n    private int value;\n    public Counter(this.value);\n\n    public int next() {\n        this.value++;\n        return this.value;\n    }\n}\n\nint main() {\n    Counter counter = Counter(40);\n    print(counter.next());\n    print(counter.next());\n    return 0;\n}"
    },
    "out": "41\n42"
  },
  shared: {
    "group": "类型与对象",
    "title": "共享类成员",
    "desc": "在同一个类上维护连续的票号。",
    "note": "直接用类名访问静态字段和方法。此例顺序执行，多个并行任务同时更新同一计数器时需要同步。",
    "files": {
      "shared.candle": "class Ticket {\n    static int issued = 0;\n\n    static int issue() {\n        Ticket.issued++;\n        return Ticket.issued;\n    }\n}\n\nint main() {\n    print(Ticket.issue());\n    print(Ticket.issue());\n    return 0;\n}"
    },
    "out": "1\n2"
  },
  inheritance: {
    "group": "类型与对象",
    "title": "继承与接口",
    "desc": "继承父类行为，并通过接口调用。",
    "note": "Dog 只继承一个父类 Animal，并实现 Speaker 接口。@override 标记对父类方法的重写。super.speak() 先取得父类的问候语。",
    "files": {
      "inheritance.candle": "ellipsis class Speaker {\n    String speak();\n}\n\nclass Animal {\n    String speak() => \"Hello\";\n}\n\nclass Dog inherit Animal implement Speaker {\n    @override\n    String speak() => super.speak() + \" Woof!\";\n}\n\nint main() {\n    Speaker speaker = Dog();\n    print(speaker.speak());\n    return 0;\n}"
    },
    "out": "Hello Woof!"
  },
  extension: {
    "group": "类型与对象",
    "title": "给已有类型添加方法",
    "desc": "在 int 上添加计算平方的方法。",
    "note": "reflect 允许添加方法和计算属性，不改变对象的字段布局。已有成员优先，不能用这种写法替换原方法。",
    "files": {
      "extension.candle": "reflect int {\n    int square() => this * this;\n}\n\nint main() {\n    int side = 7;\n    print(side.square());\n    return 0;\n}"
    },
    "out": "49"
  },
  generic: {
    "group": "类型与对象",
    "title": "泛型容器",
    "desc": "用类型参数保存一个具体类型的值。",
    "note": "Box<T> 中 T 代表实例化时传入的类型。Box<int> 的 value 就是 int，也可以把两个 int 都改为 String 并传入一个字符串。",
    "files": {
      "generic.candle": "class Box<T> {\n    final T value;\n    Box(this.value);\n}\n\nint main() {\n    Box<int> number = Box<int>(42);\n    print(number.value);\n    return 0;\n}"
    },
    "out": "42"
  },
  generator: {
    "group": "异步与并行",
    "title": "同步生成器",
    "desc": "按需产生小于上限的奇数。",
    "note": "sync* 声明同步生成器，返回 Iterable<int>。每次 yield 交出一个值，下一次迭代时从暂停处继续。",
    "files": {
      "generator.candle": "Iterable<int> odds(int limit) sync* {\n    for (int i = 1; i < limit; i += 2) {\n        yield i;\n    }\n}\n\nint main() {\n    for (int value in odds(6)) {\n        print(value);\n    }\n    return 0;\n}"
    },
    "out": "1\n3\n5"
  },
  future: {
    "group": "异步与并行",
    "title": "等待异步结果",
    "desc": "用 Future 表示稍后完成的计算。",
    "note": "调用 answer() 得到 Future<int>。await 暂停当前异步函数，完成后取得 int。等待计时器不需要自己编写轮询循环。",
    "files": {
      "future.candle": "Future<int> answer() async {\n    await Future.delayed(\n        Duration(milliseconds: 20)\n    );\n    return 42;\n}\n\nFuture<int> main() async {\n    int value = await answer();\n    print(value);\n    return 0;\n}"
    },
    "out": "42"
  },
  stream: {
    "group": "异步与并行",
    "title": "逐条消费异步流",
    "desc": "两次推送之间有等待，接收端按顺序求和。",
    "note": "async* 返回 Stream<int>，每次 yield 发出一个事件。await for 会等到有事件时才执行循环体，流结束后才打印总和。",
    "files": {
      "stream.candle": "Stream<int> samples() async* {\n    yield 20;\n    await Future.delayed(Duration(milliseconds: 5));\n    yield 22;\n}\n\nFuture<int> main() async {\n    int total = 0;\n    await for (int n in samples()) {\n        total += n;\n    }\n    print(total);\n    return 0;\n}"
    },
    "out": "42"
  },
  sections: {
    "group": "异步与并行",
    "title": "独立任务并行执行",
    "desc": "启动两个互不依赖的任务，等它们完成。",
    "note": "section 表示一个任务。A 与 B 的先后顺序不固定，joined 总在两者之后。要观察多核执行，请使用原生 Release 模式。",
    "files": {
      "sections.candle": "int main() {\n    parallel {\n        section { print(\"A\"); }\n        section { print(\"B\"); }\n    }\n    print(\"joined\");\n    return 0;\n}"
    },
    "out": "A\nB\njoined"
  },
  signals: {
    "group": "异步与并行",
    "title": "用信号协调任务",
    "desc": "准备好数据后立即放行消费者。",
    "note": "signal(ready) 的块成功结束后，等待 ready 的 section 就可执行。ready 一定最先输出，producer 和 consumer 的相对顺序未指定。",
    "files": {
      "signals.candle": "int main() {\n    parallel {\n        section {\n            signal(ready) { print(\"ready\"); }\n            print(\"producer\");\n        }\n        delay(ready) section {\n            print(\"consumer\");\n        }\n    }\n    return 0;\n}"
    },
    "out": "ready\nproducer\nconsumer"
  },
  reduction: {
    "group": "异步与并行",
    "title": "并行求和",
    "desc": "用 parallel for 计算 1 到 100 的整数和，再对数组中的浮点数加权求和。",
    "note": "归约支持 int 和 double。第二个循环只读捕获 a 和 scale，合并时只加一次初值 0.25。浮点分组可能影响末位。只求整个数组的和可以直接用 a.sum()。",
    "files": {
      "reduction.candle": "int main() {\n    int sum = 0;\n    parallel for (int i = 1; i <= 100; i++) {\n        sum += i;\n    }\n    print(sum);\n\n    Array<double> a = Array<double>.arange(1.0, 5.0, 1.0);\n    double scale = 0.5;\n    double total = 0.25;\n    parallel for (int i = 0; i < 4; i++) {\n        total += a._get_flat(i) * scale;\n    }\n    print(total);\n    return 0;\n}"
    },
    "out": "5050\n5.25"
  },
  matrix: {
    "group": "标准库与工具",
    "title": "Panum 矩阵乘法",
    "desc": "把一维数据变为矩阵，再与转置相乘。",
    "note": "两行分别为 [1, 2, 3] 和 [4, 5, 6]。第 1 行与第 2 行的点积是 4 + 10 + 18 = 32。get 的下标从 0 开始。",
    "files": {
      "matrix.candle": "import panum;\n\nint main() {\n    Array<double> x = Array<double>.arange(\n        1.0, 7.0, 1.0\n    );\n    Array<double> a = x.reshape([2, 3]);\n    Array<double> g = LinAlg.matmul(\n        a, a.transpose()\n    );\n    print(g.get([0, 1]));\n    return 0;\n}"
    },
    "out": "32"
  },
  "html-fragment": {
    "group": "标准库与工具",
    "title": "解析 HTML 片段",
    "desc": "从一段 HTML 中提取链接地址和解码后的文字。",
    "note": "html 随 Candle SDK 提供。Html.parse 创建一个文档树。elements 按标签名查找节点。attr 读取属性，textContent 解码实体并拼接文本。解析过程不会打开链接或执行脚本。",
    "files": {
      "html-fragment.candle": "import html;\n\nint main() {\n    HtmlNode doc = Html.parse(\n        \"<p><a href='/guide'>Candle &amp; Web</a></p>\"\n    );\n    HtmlNode link = doc.elements(\"a\")[0];\n    print(link.attr(\"href\"));\n    print(link.textContent());\n    return 0;\n}"
    },
    "out": "/guide\nCandle & Web"
  },
  "web-counter": {
    "group": "Web 与 Grandeur",
    "title": "表达式布局与计数器",
    "desc": "在浏览器中点击加减按钮，观察同一个文本控件如何更新。",
    "note": "用 | 将三个控件横排。两个回调都保留对 label 的引用，点击时只更新数字。表达式布局由 Grandeur 的 grandeur_llm 子模块提供。",
    "live": true,
    "files": {
      "web-counter.candle": "import grandeur.grandeur_llm;\nimport grandeur.widget.text;\n\n/// A small stateful leaf. Each closure captures the same control.\nint main() {\n    Text label = Text(\"0\");\n    label.role(28.0);\n    View minus = button(\"-\", onClick:lambda() {\n        label.content = (label.content.toIntOr(0) - 1).toString();\n    });\n    View count = view(label).center();\n    View plus = button(\"+\", onClick:lambda() {\n        label.content = (label.content.toIntOr(0) + 1).toString();\n    });\n    View row = (minus | count.width(80.0) | plus).gap(8.0).center();\n    show(row, title:\"Counter\", width:460.0, height:190.0);\n    return 0;\n}"
    }
  },
  "dashboard": {
    "group": "Web 与 Grandeur",
    "title": "双序列交互折线图",
    "desc": "用 Grandeur 图表绘制 24 小时模拟数据，隐藏一条曲线或恢复视图。",
    "note": "图表来自 grandeur.chart。用 view(chart) 把图表嵌入表达式布局。斜杠表示纵向排列，grow() 让图表使用剩余高度。移动指针查看采样值，用滚轮缩放，点击复位恢复视图。",
    "live": true,
    "files": {
      "dashboard.candle": "import grandeur.grandeur_llm;\nimport grandeur.chart;\nimport grandeur.widget.text;\n\n/// Reuse the actual chart and text controls across interactions.\nint main() {\n    Chart chart = Chart(ChartData(\"curve\"));\n    chart.height = 0.0;\n    chart.title = \"每小时处理量\";\n    ChartSeries gateway = chart.data.add(\"Gateway\");\n    ChartSeries worker = chart.data.add(\"Worker\");\n    for (int i = 0; i < 24; i++) {\n        gateway.add(i.toDouble(), 72.0 + 14.0 * (i * 0.36).sin() + i);\n        worker.add(i.toDouble(), 54.0 + 11.0 * (i * 0.52).cos() + i);\n    }\n\n    Text status = Text(\"两组模拟数据\");\n    View header = text(\"服务流量\", size:26.0, bold:true);\n    View first = button(\"复位\", onClick:lambda() {\n        chart.resetView();\n        status.content = \"已复位\";\n    });\n    View second = button(\"切换序列\", onClick:lambda() {\n        chart.toggle(1);\n        status.content = \"已切换 Worker\";\n    });\n    View third = view(status).center();\n    View actions = (first.width(62.0) | second.width(94.0) | third.grow()).gap(8.0).height(44.0);\n    show((header / view(chart).grow() / actions).gap(16.0).padding(10.0), title:\"Candle · Grandeur\");\n    return 0;\n}"
    }
  },
  "mcp": {
    "group": "MCP 工具",
    "title": "函数注册为 MCP 工具",
    "desc": "模型上下文协议（MCP）让 AI 客户端可以发现工具、查看参数并请求执行。给 Candle 顶层函数写好文档并加上 @register()，就可以用同一份源码启动工具服务。",
    "note": "客户端用 tools/list 发现 add。函数的两个 int 参数对应必填整数 a 和 b，返回类型 int 对应整数输出。tools/call 传入 20 和 22 后，result.structuredContent 是数字 42。",
    "intro": "把代码保存为 mcp.candle。这个工具无需导入库或编写 main()。不指定 name 时沿用函数名，timeout 以毫秒为单位。",
    "files": {
      "mcp.candle": "/// 计算两个整数的和。\n/// @param a 第一个整数\n/// @param b 第二个整数\n/// @return 两数之和\n@register(timeout: 1000)\nint add(int a, int b) => a + b;"
    },
    "out": "{\"id\":2,\"jsonrpc\":\"2.0\",\"result\":{\"content\":[{\"text\":\"42\",\"type\":\"text\"}],\"isError\":false,\"resultType\":\"complete\",\"structuredContent\":42}}",
    "request": "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}},\"name\":\"add\",\"arguments\":{\"a\":20,\"b\":22}}}",
    "discovery": "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}}}}",
    "tool": {
      "description": "计算两个整数的和。",
      "inputSchema": {
        "additionalProperties": false,
        "properties": {
          "a": {
            "description": "第一个整数",
            "type": "integer"
          },
          "b": {
            "description": "第二个整数",
            "type": "integer"
          }
        },
        "required": [
          "a",
          "b"
        ],
        "type": "object"
      },
      "name": "add",
      "outputSchema": {
        "description": "两数之和",
        "type": "integer"
      }
    },
    "invalid": "{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}},\"name\":\"add\",\"arguments\":{}}}",
    "error": "Missing arguments.a"
  },
  "mcp-wrapper": {
    "group": "MCP 工具",
    "title": "包装已有的订单函数",
    "desc": "已有业务函数可以继续供本地程序调用。用 @registerWrapper 注册一个转发函数，就能继承原函数的说明、参数文档和返回值文档。",
    "note": "每件商品 250 分，3 件合计 750 分。本地 main 调用 subtotal，MCP 客户端调用 order_total。工具清单只列出 order_total，不会把 subtotal 和 main 一起公开。",
    "intro": "把代码保存为 mcp-wrapper.candle。包装函数按原顺序转发全部参数，参数名、类型和返回类型都要匹配。若还要换算单位或添加逻辑，改用 @register 并写明新的行为。",
    "files": {
      "mcp-wrapper.candle": "/// 计算订单小计，金额以分为单位。\n/// @param price 单价，单位为分\n/// @param count 购买数量\n/// @return 小计，单位为分\nint subtotal(int price, int count) => price * count;\n\n@registerWrapper(name: \"order_total\", timeout: 2000)\nint orderTotal(int price, int count) => subtotal(price, count);\n\nint main() {\n    print(subtotal(250, 3));\n    return 0;\n}"
    },
    "out": "{\"id\":2,\"jsonrpc\":\"2.0\",\"result\":{\"content\":[{\"text\":\"750\",\"type\":\"text\"}],\"isError\":false,\"resultType\":\"complete\",\"structuredContent\":750}}",
    "request": "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}},\"name\":\"order_total\",\"arguments\":{\"price\":250,\"count\":3}}}",
    "discovery": "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}}}}",
    "tool": {
      "description": "计算订单小计，金额以分为单位。",
      "inputSchema": {
        "additionalProperties": false,
        "properties": {
          "count": {
            "description": "购买数量",
            "type": "integer"
          },
          "price": {
            "description": "单价，单位为分",
            "type": "integer"
          }
        },
        "required": [
          "price",
          "count"
        ],
        "type": "object"
      },
      "name": "order_total",
      "outputSchema": {
        "description": "小计，单位为分",
        "type": "integer"
      }
    },
    "invalid": "{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}},\"name\":\"order_total\",\"arguments\":{}}}",
    "error": "Missing arguments.price"
  },
  "mcp-parallel": {
    "group": "MCP 工具",
    "title": "并行统计与结构化返回",
    "desc": "一个工具也能调用并行标准库。客户端传入一组整数，工具返回带有 count 和 sumSquares 两个字段的对象。",
    "note": "3、4、12 的平方和是 9 + 16 + 144 = 169。返回值 Summary 的两个公开字段会出现在 outputSchema 里。客户端直接读取 result.structuredContent.sumSquares 即可，不用从文字里提取数字。",
    "intro": "把代码保存为 mcp-parallel.candle。这里用局部函数 square 读取列表，再由 Parallel.sumInt 对下标区间 [0, count) 求和。实际并行度由运行时决定。",
    "files": {
      "mcp-parallel.candle": "final class Summary {\n    /// 读数个数\n    final int count;\n    /// 所有读数的平方和\n    final int sumSquares;\n    Summary(this.count, this.sumSquares);\n}\n\n/// 统计整数读数的个数和平方和。\n/// @param values 要分析的整数列表\n/// @return 读数个数和平方和\n@register(name: \"summarize\", timeout: 5000)\nSummary summarize(List<int> values) {\n    int count = values.length;\n    int square(int i) {\n        int value = values[i];\n        return value * value;\n    }\n    int total = Parallel.sumInt(0, count, square);\n    return Summary(count, total);\n}"
    },
    "out": "{\"id\":2,\"jsonrpc\":\"2.0\",\"result\":{\"content\":[{\"text\":\"{\\\"count\\\":3,\\\"sumSquares\\\":169}\",\"type\":\"text\"}],\"isError\":false,\"resultType\":\"complete\",\"structuredContent\":{\"count\":3,\"sumSquares\":169}}}",
    "request": "{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}},\"name\":\"summarize\",\"arguments\":{\"values\":[3,4,12]}}}",
    "discovery": "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}}}}",
    "tool": {
      "description": "统计整数读数的个数和平方和。",
      "inputSchema": {
        "additionalProperties": false,
        "properties": {
          "values": {
            "description": "要分析的整数列表",
            "items": {
              "type": "integer"
            },
            "type": "array"
          }
        },
        "required": [
          "values"
        ],
        "type": "object"
      },
      "name": "summarize",
      "outputSchema": {
        "additionalProperties": false,
        "description": "读数个数和平方和",
        "properties": {
          "count": {
            "description": "读数个数",
            "type": "integer"
          },
          "sumSquares": {
            "description": "所有读数的平方和",
            "type": "integer"
          }
        },
        "required": [
          "count",
          "sumSquares"
        ],
        "type": "object"
      }
    },
    "invalid": "{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"_meta\":{\"io.modelcontextprotocol/protocolVersion\":\"2026-07-28\",\"io.modelcontextprotocol/clientCapabilities\":{}},\"name\":\"summarize\",\"arguments\":{}}}",
    "error": "Missing arguments.values"
  },
};

// [example, meaning, syntax, usage, ...additional examples]
const keywords = {
  "alias": ["variables","推断变量类型或给模块取别名","alias days = 2;","根据初始值推断类型，后续赋值仍须符合该类型。放在 import 后可以为模块取别名。","namespace"],
  "assert": ["cast","断言表达式的类型","int count = row[0] assert int;","把静态类型较宽的值作为指定类型使用。实际类型不兼容时会报错。它不用于检查布尔条件。"],
  "async": ["future","声明异步函数或异步生成器","Future<int> answer() async { … }","放在参数列表之后。普通 async 函数用 Future 交付单个结果，async* 通过 Stream 连续发出事件。","stream"],
  "await": ["future","等待异步结果","int value = await answer();","在异步函数中等待 Future 完成，错误可以在等待处用 try 和 catch 处理。用 await for 逐项消费异步流。","stream"],
  "break": ["loops","结束当前循环","if (i == 6) { break; }","跳到最内层循环之后。如果只想跳过当前一次迭代，用 continue。"],
  "catch": ["errors","捕获异常","catch (error) { print(error); }","紧跟 try 代码块，括号内的变量接收异常。也可以用 catch (类型 变量名) 匹配具体异常类型。"],
  "class": ["counter","声明类","class Counter { … }","把字段、构造函数和方法组织到一种类型中。使用类名和圆括号创建实例。类名后还可加类型参数。","generic"],
  "const": ["variables","声明编译期常量","const int hours = 24;","初始化表达式必须能在编译时确定。只有运行时才能得到的值，可以使用 final。"],
  "continue": ["loops","跳到下一次迭代","if (i % 2 == 0) { continue; }","跳过本轮余下代码。普通 for 会先执行更新表达式，when 则重新判断条件。","countdown"],
  "delay": ["signals","等待信号再执行任务","delay(ready) section { … }","放在 section 之前，括号里写要等待的信号名。这里等待的是依赖条件，与计时器的延时不同。"],
  "ellipsis": ["inheritance","声明只给出签名的接口","ellipsis class Speaker { String speak(); }","接口描述调用方可以使用的方法。具体类通过 implement 提供方法体，再把实例作为接口类型传递。"],
  "else": ["logic","指定条件不满足时的分支","if (ready) { … } else { … }","前面的 if 条件为 false 时才执行。多个条件可以用 else if 串联。"],
  "except": ["modules","排除模块中的名称","import numbers except cube;","导入模块的其他公开名称，排除 cube。也可用 export {} except 名称; 从导出列表中排除成员。"],
  "export": ["modules","声明模块公开的名称","export {square, cube};","写在模块顶层，列出外部可以导入的名称。import numbers export square; 则只引入 square。"],
  "false": ["logic","布尔假值","bool paused = false;","用于条件、标志和逻辑表达式。!false 的结果为 true。"],
  "final": ["variables","只赋值一次或执行收尾代码","final int total = hours * days;","修饰变量时，只能赋值一次。final class 限制继承。跟在 try 或 catch 之后的 final 块用于清理。","errors"],
  "for": ["iterate","执行计数循环或遍历集合","for (int score in scores) { … }","使用 in 顺序访问元素。需要控制下标时写 for (初始化; 条件; 更新)。适合拆分的循环可使用 parallel for。","loops","reduction"],
  "Function": ["callbacks","表示函数类型","int Function(int)","第一个 int 表示返回类型，括号中是参数类型。Function 区分大小写，可以用来声明参数、字段或类型别名。"],
  "if": ["logic","按条件执行代码","if (ready && !paused) { … }","圆括号内填写布尔条件，条件为 true 时执行紧随其后的代码块。"],
  "implement": ["inheritance","实现接口","class Dog inherit Animal implement Speaker { … }","在类名或父类之后写出接口。一个类可以实现多个接口，多个接口名之间用逗号隔开。"],
  "import": ["modules","导入其他模块","import numbers;","在文件顶层写模块路径，省略 .candle 后缀。可导入同目录模块，也可通过点分路径使用标准库。","namespace","matrix"],
  "in": ["iterate","指定遍历的数据源","for (int score in scores) { … }","位于循环变量和可迭代表达式之间。也可用在 await for 中逐条接收异步事件。","stream"],
  "inherit": ["inheritance","指定一个父类","class Dog inherit Animal { … }","类只能直接继承一个父类。派生类可以通过 super 调用父类实现，并用 @override 标记重写的方法。"],
  "lambda": ["callbacks","创建匿名函数","lambda (int n) => n * 3","适合把一段计算作为值传递。只有一个表达式时用 =>，也可写带 return 的语句块。"],
  "null": ["nullable","表示没有值","String? nickname = null;","类型后加 ? 表示允许空值。用 ?? 提供默认值，避免在空值上直接访问成员。"],
  "parallel": ["sections","并行执行任务或循环","parallel { section { … } section { … } }","用 section 划分工作，离开 parallel 块前会等待所有任务完成。规则的迭代计算可以使用 parallel for。","signals","reduction"],
  "private": ["counter","限制类成员的可见性","private int value;","将字段或方法留给类内使用，外部通过公开方法操作对象。也可以限制构造函数的可见性。"],
  "public": ["counter","公开类成员","public int next() { … }","显式允许外部访问成员。在当前版本中，未标为 private 的普通类成员默认公开。"],
  "reflect": ["extension","给已有类型扩展方法","reflect int { int square() => this * this; }","可以添加方法和计算属性，不能添加存储字段。this 指向接收调用的具体值。"],
  "required": ["named","标记必填参数","int price({required int count, int unit = 5})","调用方必须为 count 提供值。调用时写 price(count: 3)，无需重复 required。"],
  "return": ["named","结束函数并返回结果","return count * unit;","执行到这里就离开函数，表达式需匹配返回类型。void 函数可用 return; 提前返回。","hello"],
  "section": ["sections","声明一个并行任务","section { print(\"A\"); }","放在 parallel 块中。独立任务的相对完成顺序不固定，有依赖关系时使用 signal 和 delay。","signals"],
  "signal": ["signals","在任务中发布信号","signal(ready) { print(\"ready\"); }","信号块成功执行完毕才放行等待同名信号的任务，生产者不必先结束整个 section。"],
  "static": ["shared","声明类级别的字段或方法","static int issued = 0;","通过类名访问，不需要创建对象。静态方法不持有当前实例，不能直接使用 this。"],
  "super": ["inheritance","访问父类实现","super.speak()","方法被重写后，仍可在子类中调用父类版本。在构造函数初始化列表里可用 : super(参数) 调用父类构造函数。"],
  "sync": ["generator","声明同步生成器","Iterable<int> odds(int limit) sync* { … }","与星号一起使用。生成器通过 yield 逐个提供元素，调用方可以用 for … in 消费。"],
  "this": ["counter","引用当前实例","Counter(this.value);","在实例方法里用 this.value 访问当前对象的字段。在构造参数中，this.value 会将参数直接写入同名字段。"],
  "throw": ["errors","抛出异常","throw \"negative\";","立即中断当前执行路径，转入匹配的异常处理器。可以抛出字符串，也可以抛出错误对象。"],
  "true": ["logic","布尔真值","bool ready = true;","与 false 一起构成 bool 类型的两个值。if 和 when 在条件为 true 时进入代码块。","countdown"],
  "try": ["errors","为可能失败的代码设置处理范围","try { … } catch (error) { … } final { … }","把可能抛出异常的操作放进 try。catch 处理异常，final 负责离开该结构时的清理。"],
  "typedef": ["callbacks","为类型声明别名","typedef Transform = int Function(int);","为复杂类型取一个可复用的名称。右侧可以是函数类型，也可以是 List<int> 等普通类型。"],
  "when": ["countdown","在条件保持为真时循环","when (left > 0) { left--; }","先判断再执行，每次迭代前都会重新判断。如果第一次就不成立，循环体不会执行。"],
  "yield": ["generator","交出一个生成器元素","yield i;","在 sync* 或 async* 中发出当前元素，并保留继续生成的能力。需要结束整个函数时使用 return。","stream"],
};

// Keep source files and runnable requests shared between the two manuals.
if (document.documentElement.lang === "en") {
  const groups = {
    "入门":"Getting started", "流程控制":"Control flow", "函数与模块":"Functions and modules",
    "类型与对象":"Types and objects", "异步与并行":"Async and parallel code",
    "标准库与工具":"Standard library", "Web 与 Grandeur":"Web and Grandeur", "MCP 工具":"MCP tools"
  };
  const lessons = {
    hello: ["Your first program", "Print one line from main.", "Save the code as hello.candle and run it from the same directory. print writes a line of text. Returning 0 signals success."],
    variables: ["Constants and variables", "Convert days to hours using three kinds of bindings.", "hours is a compile-time constant. Candle infers the type of days from 2 and lets you update it. The final variable total is assigned once at runtime."],
    logic: ["Boolean conditions", "Check whether a task can start.", "Both sides of && must be true. Since paused is false, !paused is true. Change paused to true to see the other branch print wait."],
    nullable: ["Null and default values", "Provide a fallback for a missing nickname.", "String? accepts null. The right side of ?? runs only when the left side is null. An empty string is still a value."],
    cast: ["Narrow an Object", "Read a number and a string from the same row.", "Use assert to specify the type you expect. Applying assert int to a string does not parse it as a number."],
    operators: ["Powers, division and remainders", "Try a chain of powers and divide a negative integer.", "Powers associate to the right, so 2 ** 3 ** 2 raises 2 to the ninth power. Floor division rounds down, giving -4 for -7 ~/ 2. Use % for the remainder."],
    loops: ["Exit a loop early", "Skip even numbers and stop at 6.", "break ends the loop. continue moves to the update expression without executing the rest of the body. Only 1, 3 and 5 contribute to the sum."],
    iterate: ["Iterate over a list", "Visit each element without managing an index.", "The variable before in receives each element of the iterable after it. An empty list skips the body entirely."],
    countdown: ["Count down with when", "Repeat while the count is positive.", "Candle tests the condition before every iteration. Change the count inside the loop so the condition eventually becomes false, or exit with break."],
    errors: ["Errors and cleanup", "Catch a negative input and run cleanup code.", "check throws a string for invalid input. catch receives the thrown value. The final block runs as control leaves the try statement."],
    named: ["Named arguments", "Require a quantity and give the unit price a default.", "Declare named parameters in braces. The first call uses the default unit price of 5. The second supplies 7. Omitting the required count is a compile-time error."],
    callbacks: ["Pass a function", "Define a callback type and pass a lambda.", "In int Function(int), the first int is the return type and the second is the parameter type. Transform gives that signature a reusable name."],
    modules: ["Export and exclude names", "Define the public interface of a two-file program.", "Save both files together. The numbers module exports two functions. The entry file excludes cube with except, leaving square available."],
    namespace: ["Alias an import", "Show where square comes from with math.square.", "Keep both files together. Qualify members with the alias after import. An alias import cannot be combined with export."],
    docs: ["Read documentation", "Read a function’s /// comment with docOf.", "Place consecutive /// lines immediately above a declaration. Pass the symbol add to docOf. Adding parentheses to add would call the function."],
    counter: ["Construct an object", "Keep a counter in a private field and update it through a public method.", "Counter(this.value) initializes the instance field from the argument. The private field belongs to the class, and each instance has its own value."],
    shared: ["Class members", "Issue consecutive ticket numbers using a shared field.", "Access static members through the class name. The calls here run in sequence. Concurrent updates to the same counter require synchronization."],
    inheritance: ["Inheritance and interfaces", "Reuse a parent method and call it through an interface.", "Dog inherits from Animal and implements Speaker. @override marks the method that replaces the parent implementation. super gives access to the original method."],
    extension: ["Extend a type", "Add a square method to int.", "reflect adds methods and computed properties without changing the layout of an object. Existing members take precedence."],
    generic: ["Generic containers", "Use a type parameter to store a value.", "The T in Box<T> stands for the type you choose when creating a box. The value stored in a Box<int> is an int."],
    generator: ["Synchronous generators", "Produce odd numbers below a limit on demand.", "A sync* function returns an Iterable<int> in this example. Each yield supplies one value. Iteration resumes from that point when the caller asks for another."],
    future: ["Await a result", "Represent work that finishes later with a Future.", "answer() returns a Future<int>. The await expression suspends the current async function until the result is available, then evaluates to an int."],
    stream: ["Consume a stream", "Add events in order, with a pause between them.", "An async* generator returns a Stream<int>. Each yield sends a new event. The await for loop waits for events until the stream closes."],
    sections: ["Run independent tasks", "Start two tasks and wait for both.", "Each section describes one task. A and B can appear in either order. The program prints joined after both finish. Test multicore execution with the native SDK."],
    signals: ["Coordinate tasks", "Let other sections start as soon as their input is ready.", "When the signal(ready) block finishes successfully, sections waiting for ready can start. The producer can continue working at the same time."],
    reduction: ["Parallel sums", "Add the integers from 1 to 100 and compute a weighted sum of floating-point values.", "Reductions work with int and double. The second loop reads a and scale without changing them. The initial 0.25 is added only once when partial sums are combined."],
    matrix: ["Matrix multiplication", "Reshape a vector and multiply the matrix by its transpose with Panum.", "The rows are [1, 2, 3] and [4, 5, 6]. Their dot product is 4 + 10 + 18 = 32, which appears in both off-diagonal positions."],
    "html-fragment": ["Parse HTML", "Read a link and its decoded text from an HTML fragment.", "The SDK includes html. Html.parse builds a document tree. Use elements to find matching tags and read the link’s attributes and text."],
    "web-counter": ["An interactive counter", "Click the buttons to update one text widget.", "Use | to arrange the three widgets horizontally. Both callbacks retain a reference to label and update its text. The expression syntax comes from the Grandeur library."],
    dashboard: ["An interactive line chart", "Plot two series of sample values. Toggle a series or reset the view.", "The chart comes from grandeur.chart. Embed it with view(chart). A slash stacks views vertically. The controls reuse the same chart between interactions."],
    mcp: ["Register an MCP tool", "The Model Context Protocol lets AI clients discover and call tools. Document a top-level Candle function and add @register() to serve it.", "The client discovers add with tools/list. The two int parameters become required integers a and b. A tools/call request with 20 and 22 yields the number 42 in result.structuredContent.", "Save this as mcp.candle. No imports or main function are required. The default tool name is the function name. timeout is measured in milliseconds."],
    "mcp-wrapper": ["Wrap an existing function", "Keep a function available to local callers. Use @registerWrapper on a forwarding function to reuse the original documentation.", "Three items at 250 cents each cost 750 cents. Local code calls subtotal. The client only sees order_total in the tool list.", "Save this as mcp-wrapper.candle. Forward every parameter in order with matching names, types and return type. For changes such as a unit conversion, use @register and document the new behavior."],
    "mcp-parallel": ["Return structured data", "Call the parallel library from a tool that returns a count and a sum of squares.", "For 3, 4 and 12, the sum of squares is 9 + 16 + 144 = 169. Both public fields of Summary appear in outputSchema. Read the answer from result.structuredContent.sumSquares.", "Save this as mcp-parallel.candle. The local square function reads the list. Parallel.sumInt sums the results over [0, count). The runtime chooses the degree of parallelism."]
  };
  for (const [id, item] of Object.entries(examples)) {
    item.group = groups[item.group];
    const [title, desc, note, intro] = lessons[id];
    Object.assign(item, {title, desc, note});
    if (intro) item.intro = intro;
  }

  // The displayed doc comments, schema fields and expected output must agree.
  const text = {
    "计算两个整数的和。":"Add two integers.", "第一个整数":"First integer", "第二个整数":"Second integer", "两数之和":"Sum of the two integers",
    "计算订单小计，金额以分为单位。":"Calculate the subtotal in cents.", "单价，单位为分":"Unit price in cents", "购买数量":"Quantity", "小计，单位为分":"Subtotal in cents",
    "统计整数读数的个数和平方和。":"Count the values and sum their squares.", "要分析的整数列表":"List of integers", "读数个数和平方和":"Count and sum of squares", "读数个数":"Number of values", "所有读数的平方和":"Sum of squares",
    "每小时处理量":"Hourly volume", "两组模拟数据":"Two sample series", "服务流量":"Traffic", "已复位":"View reset", "复位":"Reset", "切换序列":"Toggle series", "已切换 Worker":"Worker toggled"
  };
  const translate = value => typeof value === "string"
    ? Object.entries(text).reduce((s,[original,en]) => s.replaceAll(original,en),value)
    : value;
  for (const id of ["docs","dashboard","mcp","mcp-wrapper","mcp-parallel"]) {
    const item=examples[id];
    for (const name of Object.keys(item.files)) item.files[name]=translate(item.files[name]);
    if (item.out) item.out=translate(item.out);
    if (item.tool) item.tool=JSON.parse(JSON.stringify(item.tool), (_,value)=>translate(value));
  }
}
