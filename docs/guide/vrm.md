# VRM 模型映射

在 VRM 页面拖入本地 `.vrm` 文件，等待新角色出现，再点击「导入动作 JSON」。同一个动作换到另一个角色上，嘴形、眼睛和手指的表现可能会有差异，取决于模型提供的表情和骨骼。

## 骨骼

Kalidokit 将关键点解算成关节旋转。客户端通过 three-vrm 的 `getNormalizedBoneNode` 更新标准化骨骼，再由模型把姿态映射到实际骨架。缺少的骨骼会跳过。

如果只有脸在动，先检查录制时身体是否入镜，再检查同一帧内是否同时有 `poseLandmarks` 和 `poseWorldLandmarks`。只有面部数据的文件仍然可以驱动头部和表情。

## 嘴形和眨眼

面捕会根据嘴部关键点计算五组嘴形权重。客户端通过 `expressionManager` 写入对应的 VRM 表情。

| Kalidokit 嘴形 | A | I | U | E | O |
| --- | --- | --- | --- | --- | --- |
| VRM 表情 | `aa` | `ih` | `ou` | `ee` | `oh` |

眨眼使用 `blink`。如果角色能转头却没有嘴部变化，可以先用默认角色播放同一份文件，检查自定义模型是否提供了这些表情。

核心库还可以把 [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) 的嘴形提示转换成动画轨道。该工具生成的 `mouthCues` 与[动作回放](./extensions.md)使用的关键点 JSON 格式不同。
