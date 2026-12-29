# CCIE · 万物归零之前：因果电影实验室 V2.0

实时因果电影系统（TypeScript + Vite + Three.js / WebGL2 + GLSL + Web Audio）。
同一 Seed、同一配置与有序决策序列可重现相同模拟历史。本交付包完全离线运行，
不依赖付费 API、远程图片/视频/字体/音频；未提供公网预览地址。

## 交付目录

| 目录 | 内容 |
|---|---|
| `01_Source_Code/` | 全部源码、测试、配置文件；不含 `node_modules`、`dist`、生成产物与截图。先在此目录执行 `npm install`。 |
| `02_Build/` | `vite build` 生产构建产物（`index.html` + `assets/`，含 sourcemap）。 |
| `03_Documentation/` | 架构、算法注册表、因果规则、导演规则、叙事设计、性能说明、项目状态、README 与快速启动。 |
| `04_Test_Reports/` | 测试报告 `TEST_REPORT.md` 与完整测试日志 `test-output.log`。 |
| `05_Screenshots/` | headless Chromium 冒烟截图（启动屏、影院 Act1、实验室、Act2–Act6、窄屏）。 |
| `06_Experiment_Data/` | 样例实验运行 JSON（三选择结局与指标）、默认配置、静态样例实验数据。 |
| `07_Algorithm_Registry/` | 算法注册表快照（可启用/禁用条目与实验组合）。 |
| `08_Causal_Examples/` | 因果链示例 JSON（链、多因多果、延迟、条件、概率、阈值、反馈、决策因果）。 |
| `09_Quick_Start/` | `QUICK_START.md`：环境要求、安装、运行命令、模式说明、故障排查与已知限制。 |

## 快速开始

见 `09_Quick_Start/QUICK_START.md`。简要命令（在 `01_Source_Code/` 内）：

```bash
npm install
npm run dev        # 开发服务器 http://localhost:5173
npm test           # Vitest：11 文件 / 27 测试，并重新生成 artifacts JSON
npm run build      # 严格类型检查 + 生产构建
npm run preview    # 预览生产构建 http://localhost:4173
```

## 验证状态（如实记录）

- `npm test`：11 个测试文件、27 项测试全部通过，0 失败、0 跳过。
- `npm run build`：`tsc -b --noEmit && vite build` 退出码 0；产物约 532 KB（gzip 约 141 KB）。
- headless Chromium（SwiftShader 软件 GL）冒烟：页面加载、WebGL2 初始化、程序化场景非空渲染、
  HUD 指标填充、实验室滑杆与 Act-5 选择按钮可见；截图见 `05_Screenshots/`。
- 未自动化验证：CDP 控制台错误、Web Audio 运行时行为、真实时间流逝下的幕间转场、
  摄影机轨迹运动质量、FPS 实测、DOM 点击存档/读档端到端。详见 `04_Test_Reports/TEST_REPORT.md`
  第 6 节与 `03_Documentation/PROJECT_STATUS.md`。

## 已知简化

物理为艺术化软化引力近似（非宇宙学 N-body）；生命模块含 Boids、进化变异与粗粒度占用网格，
Gray-Scott PDE 未真解；部分着色器机制与完整相机样条曲线为简化实现；混响为反馈延迟近似；
分支/比较为引擎级快照对比，无专用浏览器 scrubber 面板。完整清单见 `PROJECT_STATUS.md`。
