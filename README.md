# vtuber

[![CI](https://github.com/YunYouJun/vtuber/actions/workflows/ci.yml/badge.svg)](https://github.com/YunYouJun/vtuber/actions/workflows/ci.yml)

在浏览器里用摄像头或本地视频驱动虚拟角色。录制一次，导出 `motion.json`，就能在 VRM 和 Live2D 中反复回放。

[试用 VRM](https://vtuber.yunyoujun.cn) · [录制与回放指南](https://docs.vtuber.yunyoujun.cn/guide/extensions) · [项目文档](https://docs.vtuber.yunyoujun.cn)

![同一段面部动作同步驱动左侧的 VRM 和右侧的 Live2D，中央显示面部关键点](./docs/public/images/motion-replay.webp)

*Alicia Solid（左）和小云（右）慢放同一段真人面捕。中间显示面部关键点，左右两端的画面为演示合成。*

## 本地运行

推荐使用 Node.js 26 LTS 和 pnpm 12.31.0。在仓库根目录安装依赖，选择需要的客户端启动。

```bash
pnpm install --frozen-lockfile
pnpm dev           # 工作室，包含 VRM 和 Live2D
pnpm live2d:dev    # Live2D，若要同时运行请另开终端
```

## 录制与回放动作

通过顶栏切换 VRM 和 Live2D。右侧工具栏可调整视角、切换绿幕或透明背景。点击「隐藏界面」后，按 Esc 或轻点右上角恢复。

- **摄像头**　点击「捕捉身体」→「录制动作」→「结束并导出动作」。点击「停止」会结束捕捉并关闭摄像头。
- **本地视频**　点击「从视频提取动作」，选择浏览器能解码、可定位时间的视频。按每秒 15 帧依次识别，完成后下载 `motion.json`。中途停止会取消导出。
- **回放**　加载角色后点击「导入动作 JSON」。无需打开摄像头。在顶栏切换到 Live2D 后可以导入同一文件，Live2D 只使用面部数据。

识别在浏览器本地执行。文件不含原始音视频，但包含面部和身体特征，请谨慎分享。录制数据保存在内存中，建议先用短片测试。

### 接入其他识别器

[动作格式和播放器](https://github.com/YunYouJun/vtuber/blob/main/packages/vtuber/src/motion.ts) 使用项目自定义的 MediaPipe 关键点序列。顶层字段为 `format`（固定为 `vtuber/landmarks@1`）、原视频像素尺寸 `width`、`height` 和数组 `frames`。每帧的 `timeMs` 是从开始算起的非负毫秒数，须严格递增。未识别到的通道省略，整段至少包含一个有效通道。

| 通道 | 点数 | 坐标 |
| --- | ---: | --- |
| `faceLandmarks` | 468 或 478 | MediaPipe 归一化图像坐标 |
| `leftHandLandmarks`、`rightHandLandmarks` | 每手 21 | 同上，保留原始左右手顺序 |
| `poseLandmarks` | 33 | 同上，需同时提供身体世界坐标 |
| `poseWorldLandmarks` | 33 | 以髋部中心为原点，单位为米 |

点按 MediaPipe 顺序排列，每点含数值 `x`、`y`、`z`，可选 `visibility`。其他识别器可在导出时转换到上述约定。若需要在 VRM 工具间交换已解算的骨骼、表情和视线动画，可参考 [VRM Animation](https://vrm.dev/en/vrma/)，当前播放器只读取上述 JSON。

## 开发与验证

```bash
pnpm test          # 动作格式与回放时序
pnpm typecheck     # VRM 客户端、Live2D、核心库
pnpm build:client
pnpm build:live2d
```

手动验收时，选择一段包含转头和说话动作的真人短片，导出后确认 `frames` 中的时间递增、面部和身体关键点随动作变化。在 VRM 客户端和 Live2D 页面分别导入同一份文件，确认头部和嘴型跟随，并检查停止、再次导入和自然结束。模型和部分推理资源首次加载需要联网。

### 云乐坊 iOS 接入

建议以 **Vtuber Studio**（标识 `vtuber`）作为一个应用，主站的 `/` 和 `/2d` 分别打开 VRM 和 Live2D，两种模式可以在同一个 WebView 内切换。主站支持免登录访问，独立 Live2D 站只提供 2D 模式。

- 一句话简介：用摄像头或本地动作驱动 VRM 和 Live2D 角色。
- 图标 [favicon.svg](https://vtuber.yunyoujun.cn/favicon.svg)，主题色 `#7253eb`。
- [隐私说明](https://vtuber.yunyoujun.cn/privacy/) · [支持与反馈](https://github.com/YunYouJun/vtuber/issues)
- 云乐坊公开投稿需使用已绑定的 `yunle.fun` 子域名。个人或工坊预览可直接使用 [主站](https://vtuber.yunyoujun.cn/)。

iOS 容器开启内联视频播放，允许 WebGL。工作室读取 `window.ylf.getEnv()` 提供的安全区及胶囊位置；普通浏览器使用 CSS 安全区。首次使用实时捕捉时需要摄像头权限，动作文件回放无需摄像头。

### 主站部署

[Cloudflare Pages](https://yunyoujun-vtuber.pages.dev) 通过 Git 集成自动构建 `main` 分支，生产域名为 [vtuber.yunyoujun.cn](https://vtuber.yunyoujun.cn)。GitHub Actions 独立运行测试、类型检查和构建，无需配置 Cloudflare 密钥。

Pages 项目 `yunyoujun-vtuber` 使用仓库根目录，设置 `NODE_VERSION=26` 和 `SKIP_DEPENDENCY_INSTALL=true`，输出目录为 `packages/client/dist`。

```sh
PM=$(node -p 'require("./package.json").packageManager')
npx --yes "$PM" install --frozen-lockfile && npx --yes "$PM" build:client
```

### 构建文档

```bash
# 构建文档
pnpm docs:build
# docs/.vitepress/dist
```

## 技术栈

VRM 客户端使用 Three.js 和 three-vrm 的标准化骨骼与表情接口。Live2D 客户端使用 PixiJS 8 和 `@jannchie/pixi-live2d-display`，需要支持 WebGL 的浏览器。两端沿用 `vtuber/landmarks@1`，旧录制无需转换。

- [google/mediapipe](https://github.com/google-ai-edge/mediapipe)
  - [Tasks Vision](https://www.npmjs.com/package/@mediapipe/tasks-vision) 提供 Holistic Landmarker 和 Face Landmarker。
- [kalidokit](https://github.com/yeemachine/kalidokit)

## 致谢

- 演示动作提取自 [Xiph 测试素材库](https://media.xiph.org/video/derf/) 的 Foreman 片段。
- [小云 Live2D](https://www.npmjs.com/package/@yunyoujun/live2d) 由 floverse 绘制，[鹿翎linger](https://space.bilibili.com/36903705) 制作模型。
- [Alicia Solid | VRoid Hub](https://hub.vroid.com/characters/515144657245174640/models/6438391937465666012)
  - 利用条件: アバターOK/暴力表現OK/性的表現OK/法人OK/個人商用OK - 同人OK/改変OK/再配布OK/クレジット表記不要
- [Kizuna AI official website](https://kizunaai.com/): 非商业模型免费使用
