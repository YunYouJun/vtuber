# FAQ

## 关于打包

两个应用都通过 Vite 打包 `@mediapipe/tasks-vision` 自带的 WASM 加载器和二进制文件。部署时请完整上传构建目录，让服务器按 `application/wasm` 返回 `.wasm` 文件。

首次捕捉还会下载对应的 `.task` 模型。若模型加载失败，可在浏览器网络面板检查 `storage.googleapis.com` 是否可访问。回放已保存的 JSON 无需加载动作识别模型。
