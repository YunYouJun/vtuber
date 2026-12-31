# Why Web Vtuber?

[![GitHub Repo stars](https://img.shields.io/github/stars/YunYouJun/vtuber?style=social)](https://github.com/YunYouJun/vtuber)

[![CI](https://github.com/YunYouJun/vtuber/actions/workflows/ci.yml/badge.svg)](https://github.com/YunYouJun/vtuber/actions/workflows/ci.yml)

[![GitHub deployments](https://img.shields.io/github/deployments/YunYouJun/vtuber/production?label=vercel&logo=vercel&logoColor=white)](https://vercel.com/yunyoujun/vtuber)

想先试试效果？打开 [VRM 在线示例](https://vtuber.yunyoujun.cn)，选择「从视频提取动作」，再把下载的 `motion.json` 导回页面。详细步骤见[录制与回放](./extensions.md)。

![同一段面部动作分别驱动 VRM 和 Live2D，中央显示关键点](/images/motion-replay.webp)

*左侧为 Alicia Solid，右侧为小云。为便于比较，两个客户端的渲染结果在这里并排慢放。*

## 前言

因为经济拮据，家道中落，我打算出道成为 Vtuber。（~~好，很有精神！~~）

那么当 Vtuber 直播些什么好呢？一不会唱歌跳舞，二不会引导气氛。嗯，那就干脆写代码吧。（~~等等，真的会有人想看这种东西吗？~~）

### 设备

不少虚拟主播使用的是 FaceRig + Live2D 的解决方案。而我的直播内容暂定是写代码（~~所以真会有人想看这个吗？别骂了，别骂了。~~），且我的开发环境大部分位于我的小 Macbook 上，但是 FaceRig 是不支持 Mac 平台的。

所以需要另寻他路。前前后后找了几个软件，也大部分不支持 Mac 端。

倒是有个 [Live2DViewerEX](https://store.steampowered.com/app/616720/Live2DViewerEX/) 看起来不错，想着等打折再买（~~因为我是因为拮据所以准备出道的嘛~~）。

此后发现了一个 Vtuber 教程：[RimoChan/Vtuber_Tutorial](https://github.com/RimoChan/Vtuber_Tutorial)（~~可惜作者是个变态~~），使用 Python 构建，我也就理所当然地当作跨平台了。并打算照猫画虎。学习（~~抄袭~~）中途发现需要使用 OpenGL，但是目中无人的苹果早在 2018 WWDC 便宣布弃用 OpenGL 了（~~又不是不能用~~），而 OpenGL 自身也的确停止更新了。

所以为了面向未来，同时节约资金，加之自身对此类工具精度与效率并没有过高追求，本着学习（~~造轮子与白嫖自己~~）的态度，决定自给自足。

首先造轮子，得确认它当前尽可能是是独一无二的，才是有意义的，我打算将其定位至浏览器端，以实现真正意义上的跨平台。
理想情况为部署后，任意机器打开浏览器页面即可尝试粗略的效果，而无须配置安装各类环境。

## 现在如何实现

浏览器通过摄像头或本地视频读取画面。MediaPipe Tasks Vision 找出关键点，Kalidokit 把关键点转换成头部转角、嘴形和骨骼姿态。VRM 由 Three.js 和 three-vrm 渲染，Live2D 由 PixiJS 8 和 Cubism 渲染。

导出时保存的是关键点和时间戳。这样，同一份文件就可以交给不同的角色重新解算。想了解最初如何用 68 个点算出头部角度，可以继续读[早期实验](./start.md)。
