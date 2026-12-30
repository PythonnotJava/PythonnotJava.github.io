# 叠涌 · SwellStack

从《The Circle of Life》渲染器中独立整理的实时海浪模块。用一组长涌、四组方向波、空间噪声和局部泡沫遮罩模拟有间歇的海面。岸边使用近似有符号距离场，控制上冲、回落和浪花覆盖。海平面固定，未模拟潮汐、水体流量和船体受力。

## 运行预览

用支持 WebGPU 的 Chrome 或 Edge 打开 [demo.html](demo.html)。先按「暂停」，分别切换「水平位移」「白沫」「冲岸与回落」，同一时刻的差异最容易看清。示例只展示波形和着色接口，自带正交镜头和简单光照。

直接打开 HTML 时，示例从页面内嵌的发布版着色器读取。要调试 [swellstack.wgsl](swellstack.wgsl)，在本目录执行以下命令，打开 [本机预览](http://127.0.0.1:8765/demo.html)。通过 HTTP 访问时，示例每次刷新都会重新读取本地 WGSL 文件。

```sh
python -m http.server 8765 --bind 127.0.0.1
```

## 接入自己的渲染器

1. 把 swellstack.wgsl 作为库与自己的顶点和片元入口拼成一个 WGSL 模块。库本身不占用任何绑定。编译常量 GRID_WIDTH 和 GRID_HEIGHT 决定初始相位，默认为 416 × 416，两个着色阶段应使用相同的值。
2. 高度轴为 +Z，输入水平位置以世界单位表示，每格 32 个单位。时间以秒计。格点到岸线的近似距离以格计，水下为负，陆地为正。岸线辅助函数放在 [shore.rs](shore.rs)，输入为行主序的布尔数组，输出宽高各增加 1。栅格传给 GPU 时应按顶点插值。
3. 顶点阶段在原坐标上加 water_offset 的返回值。保留未位移的 xy 用于片元采样。覆盖率在 [0,1] 内，深海振幅为 1，深水为 148/255，浅水为 0。海图总览可跳过位移。
4. 片元阶段调用 water_sample，得到近似法线、按距离和振幅衰减的泡沫与破碎量、起伏信号。宿主负责光源、雾、反射与调色。浅水区域可跳过此函数。务必让顶点与片元使用同一时钟。
5. 在可能产生分支之前计算 fwidth(shore)，将结果作为 shore_wash 的最后一个参数。对于可被浪打湿的岸带，使用返回的 wash 在干沙和水色之间混合，用 bubbles × fade 叠入白沫。陡壁和非岸线区域应跳过这一步。示例为便于观察，在片元阶段对整个画面采样岸带，并在混色时衰减。

```wgsl
// 顶点入口中，base 为未变形的世界位置。
let position = base + water_offset(base.xy, time, amplitude, coverage, shore);

// 片元入口中，xy 是从原始位置插值得到的水平坐标。
let width = fwidth(shore);
let water = water_sample(xy, time, amplitude, coverage, camera_range);
let surf = shore_wash(xy, time, shore, width);
```

### 模块边界

| 文件 | 用途 |
| --- | --- |
| swellstack.wgsl | 五组行波、谐波修形、波群调制、近似法线、白沫与岸浪 |
| shore.rs | 双向倒角距离变换和两项测试。可单独编译，无第三方依赖 |
| demo.html | WebGPU 网格示例，内含默认模块副本 |
| verify.py | 仅用 Python 标准库，从 WGSL 抽取各组波数和频率，复算文章参数并检查预览同步 |

从引擎抽取时用编译常量替代了地图纹理尺寸，给相位哈希乘法补了显式括号，保留了波形与噪声参数。将场景中的法线和岸浪计算拆成函数，移除了相机、天空、阴影和雾效依赖。距离场只接收干湿分类，不需要地图系统。更换网格比例时须同步调整坐标、法线缩放和距离衰减。改变密度时应重新检查采样间隔、浪峰折叠和泡沫阈值。

### 验证

```sh
python verify.py
rustc --edition=2021 --test shore.rs -o shore_test
```

Windows 执行 `./shore_test.exe`，其他系统执行 `./shore_test`。预览页加载时还会显示浏览器返回的 WGSL 编译错误。

## 致谢与许可

波形基础可参阅 Mark Finch 的 [Effective Water Simulation from Physical Models](https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models) 和 MIT 的 [Progressive Waves over Constant Depth](https://web.mit.edu/fluids-modules/waves/www/material/chap-3.pdf)。代码沿用项目自身实现。

Copyright 2026 SwellStack contributors. 本目录的波浪代码和配套示例、测试按 [Apache License 2.0](LICENSE) 发布。授权范围不包含文章、截图、游戏资产或引擎其他模块。
