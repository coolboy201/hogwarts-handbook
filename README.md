# 霍格沃茨入学手册 · 3D 新生夜游（《雾里的蓝光》完整支线 & 电影级光照画质升级版）

基于 Three.js `0.160.0` 构建的纯前端静态 3D 魔法学院探索网页，零构建步骤，可直接上传至 GitHub Pages（如 `coolboy201/hogwarts-handbook`）运行。

## 本次核心升级

1. **P0 · 修复 Three.js r160 物理光衰减欠曝（彻底消除大面积纯黑）**
   - 启用 `SRGBColorSpace`、`ACESFilmicToneMapping`（默认曝光 `1.45`）、`PCFSoftShadowMap` 与程序化 `PMREMGenerator` 城堡环境贴图。
   - 走廊、魔药教室与禁林全面升级为 r160 物理强度多层布光（半球光 + 环境底光 + 哥特高窗月光柱 + 2000K 跳动壁炉 + 吊灯主光 + 教授三点布光 Key/Fill/Rim）。
2. **P0/P1 · 写实魔药教授、GLSL 动态魔药与 5 种物理玻璃药瓶**
   - 连续顶点雕塑解剖头型（眉弓、眼窝、颧骨、鼻梁、双唇与自然不对称）+ `512×512` 程序化 PBR 皮肤贴图、径向虹膜眼球、14 缕惯性摆动黑发、8 颗黄铜扣多层高领长袍与五指手部。
   - 首次倒错触发完整拍桌近景 + 普通话口型同步（`professor_wrong_pour.wav`，掌落/拍桌音/镜震三点对齐）；同轮重复失误改为教授原位针对当前步骤提示。
   - 坩埚接入自定义 GLSL 液面着色器，分别呈现银露波纹、灰苔液绿色下沉纹路、月盐蓝色微光与倒错沸腾浊烟；5 种 `MeshPhysicalMaterial` 异形玻璃药瓶摆放于照明托盘。
3. **原创完整支线《雾里的蓝光》与可玩 3D 禁林（`js/three/sceneForest.js`）**
   - **流程**：魔药教室与教授交谈接任务 → 按配方板依次加入 `银露 → 灰苔液 → 月盐` 配制「显影药水」→ 沿城堡外石路或地图进入 3D 禁林 → 经过林缘路牌、空心树、磨损木桥（桥边东侧短岔路可捡可选「脱落的巡林记录」）→ 推开林中小屋木门（碰撞实时同步开关）→ 点亮桌上提灯 → 对受潮巡林簿使用显影药水（纸面浸润 + 逐行浮现笔迹）→ 回程在空心树下蓝光处拾取可选「巡林徽记」→ 回魔药教室交付，教授按收集物品给出 4 种差异化台词并完成任务。
4. **P2 · 实时画质设置、跳跃与手机触控优化**
   - 新增实时曝光、暗部亮度、画质档位（低/中/高/极高）、FOV、灵敏度、拍桌镜头震幅、突脸开关与一键恢复默认。
   - 新增桌面 `Space` 跳跃 + 手机端独立右下角「跳跃」按钮与左下角虚拟摇杆。

## 目录结构

- `index.html` / `styles.css` — 主页面、3D HUD、可折叠配方板、巡林簿显影弹层与设置面板
- `js/data.js` — 原有学院/地图数据 + `MIST_QUEST_DATA`（《雾里的蓝光》完整文本与配方）
- `js/audio.js` — Web Audio 本地合成音效（拔塞、木桥空心脚步、提灯、纸张浸润、灌木晃动、空间声景、拍桌与人声槽位）
- `js/three/engine.js` — Three.js r160 渲染管线、PMREM 环境贴图、四场景调度与键鼠/触控系统
- `js/three/models.js` — 写实教授雕塑模型、GLSL 坩埚、5 种物理玻璃药瓶与家具道具
- `js/three/sceneLake.js` / `sceneCorridor.js` / `scenePotions.js` / `sceneForest.js` — 黑湖、走廊、魔药教室与禁林四套 3D 场景
- `js/app.js` — 状态机（兼容 `hogwarts_handbook_v1` 存档）、支线推进与画质设置联动
- `assets/models/professor.glb` & `scripts/generate_professor.py` — 教授模型资源与生成脚本

## 部署到 GitHub Pages

1. 解压 `hogwarts-3d-release.zip`。
2. 将解压后的全部文件与文件夹（保持 `index.html` 在仓库根目录）上传覆盖至 `coolboy201/hogwarts-handbook` 的 `main` 分支。
3. 等待 1–2 分钟后访问 `https://coolboy201.github.io/hogwarts-handbook/`（建议强制刷新缓存 `Cmd+Shift+R`）。
