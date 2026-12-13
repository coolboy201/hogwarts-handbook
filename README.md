# 霍格沃茨入学手册 · 3D 新生夜游（含魔药教授 NPC 与配药玩法）

原创 3D 霍格沃茨新生夜游互动网页，纯静态部署，直接支持 GitHub Pages（`https://coolboy201.github.io/hogwarts-handbook/`）。

## 本次新增内容

1. **原创 3D 魔药教授 NPC（`assets/models/professor.glb`）**
   - 黑色长袍、竖立高领、神情严肃，近景五官清晰可辨且高领与面部分离无穿模。
   - 内置三段标准 glTF 2.0 动画：`Idle`（待机）、`TurnHead`（转头）、`LeanIn`（俯身训话）。
   - 提供可运行的 Blender Python 生成脚本 `scripts/generate_professor.py`，可在 Blender 3.6 / 4.x 中一键重新生成或二次雕刻并导出 `professor.glb`。
   - 集中配置文件 `js/three/professorConfig.js`：统一管理模型路径、教授名称、三句核心字幕台词、近景镜头偏移和可选配音路径，方便后续替换为自有素材。
   - 零依赖 `js/three/glbLoader.js` 加载 `.glb`（兼容桌面端与移动端 Safari/Chrome），离线或 `file://` 打开时自动无缝回退至程序化教授模型。

2. **魔药教室空间与两步配药小游戏**
   - 教室补全南墙敞开门洞、讲台、墙面实时勾选配方板与 AABB 碰撞（门洞贯通、讲台与操作台不阻挡通行）。
   - 靠近教授时自动转头看向玩家并弹出字幕：「先看配方，再碰药瓶。」
   - 配方板始终可查看并实时勾选已完成步骤；药瓶同时用颜色圆点与名称区分。
   - **先选瓶，再倒入**：拿错瓶子可随时改选，仅在执行「倒入坩埚（E）」倒错时触发约 1 秒近景俯身突脸演出。
   - 倒错时使用独立近景镜头（`near: 0.08`，距面部安全间距 > 0.5m，无穿模、不移动玩家实体、不推墙、无频闪与突兀高音量），说出「你刚才倒了什么？」；演出期间屏蔽重复点击，结束后恢复视角与控制并清空本轮进度。
   - 全部三步倒对后，教授说出「至少这次，你看了配方。」，可观察锅底秘文并支持「再次挑战」。
   - 支持系统「减少动态效果」（教授留在原处训话）以及切后台、转屏、暂停、退出教室时的安全清理。

## 本地运行

```bash
ruby -run -e httpd . -p 8000
```

浏览器访问 `http://localhost:8000/` 即可体验。

## 使用 Blender 重新生成 `professor.glb`

```bash
blender --background --python scripts/generate_professor.py -- --output assets/models/professor.glb
```

## 上传到 GitHub Pages

将 `hogwarts-3d-release/` 目录下的全部文件（或直接上传当前项目根目录的 `index.html`、`styles.css`、`README.md`、`js/`、`assets/`、`scripts/`）上传到你的 GitHub 仓库根目录（`main` 分支）即可自动生效。
