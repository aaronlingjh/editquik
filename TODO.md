# EditQuik — Future Production To-Do List（待办事项）

以下事项待核心功能稳定、测试完成后，在正式上线阶段实施：

- [ ] **1. 后端 OAuth `refresh_token` 自动续期（Cloud Functions / Cloudflare Workers + Firestore）**
  - **目标**：彻底解决 Google Drive 纯前端 `access_token` 1 小时过期的问题，实现和大厂（Canva / CapCut Web）一样的 **0 弹窗、长期免重新连接** 体验。
  - **实现方向**：
    - 选项 A：**Firebase Cloud Functions + Firestore**（升级 Blaze 按量计费计划，后端保存 `client_secret` 与加密后的 `refresh_token`，前端无感调用续期接口）。
    - 选项 B：**Cloudflare Workers（免费免绑卡）+ Firestore / KV**，同时供 GitHub Pages、Firebase Staging A 和 Firebase Live 共用。
  - **配套事项**：完成 Google Cloud OAuth 同意屏幕验证（Verification），解除测试模式 7 天过期限制。

- [ ] **2. 云端存储与数据同步（Firebase Storage + Firestore）**
  - **目标**：
    - **Firestore**：跨设备同步项目列表、时间轴工程 JSON、收藏夹（Favorites）、用户偏好设置、回收站记录。
    - **Firebase Storage**：托管公共素材库（预设特效、贴纸、字体、字幕模板、项目缩略图）以及未来 **MusicQuick** 的音频/曲库/封面文件。
    - 用户自己的大视频素材与成片继续直连用户个人 **Google Drive（`EditQuik/Import`、`Reference`、`Output`）**，节省云端存储和带宽成本。
