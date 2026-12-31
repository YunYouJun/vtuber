# 小云 Live2D

用摄像头实时驱动小云的头部、眼睛和嘴形，也可以回放 VRM 客户端导出的面部动作。

![同一份面部动作在 VRM 和小云 Live2D 中的慢放对比](../../docs/public/images/motion-replay.webp)

## 本地体验

在仓库根目录运行以下命令，打开终端显示的地址。首次访问需要联网加载 Cubism Core 和小云模型。

```bash
pnpm install --frozen-lockfile
pnpm live2d:dev
```

- **实时面捕**　点击「开启摄像头」并允许访问。点击「停止」关闭摄像头。
- **回放文件**　点击「导入动作 JSON」，选择包含 `faceLandmarks` 的 `motion.json`。无需打开摄像头。
- **调整构图**　拖动角色改变位置，滚动鼠标滚轮调整大小。

需要录制或从视频提取动作时，请使用 [VRM 客户端](https://vtuber.yunyoujun.cn)，参见[录制与回放](../../docs/guide/extensions.md)。

## 模型与渲染

[小云](https://github.com/YunYouJun/yun/tree/main/live2d) 由 floverse 绘制，[鹿翎linger](https://space.bilibili.com/36903705) 制作模型。客户端使用 PixiJS 8、`@jannchie/pixi-live2d-display` 和 Cubism Core 渲染角色。
