# 霍格沃茨入学手册 · 3D 新生夜游（UW Suzzallo & Allen 图书馆集成离线版）

基于零构建静态 Web 技术栈（原生 HTML/CSS/JS + 内置本地 Three.js `0.160.0`），将 **UW Seattle Suzzallo and Allen Libraries**（`assets/models/UW_Libraries_Web.glb`）完整接入为可进入、探索、互动并安全返回的正式 3D 图书馆场景，同时完整保留原有黑湖渡船、城堡外景、主走廊、魔药教室（教授近景与配药）、禁林（《雾里的蓝光》）及 `hogwarts_handbook_v1` 存档兼容。

## 本次集成亮点：UW Suzzallo & Allen Libraries

1. **双入口无缝接入**
   - **城堡主走廊实体门**：推开城堡正大门步入主走廊后，东墙新增带铭牌与壁灯的橡木拱门（`图书馆 · Suzzallo & Allen`），靠近按 `E` 或点击交互按钮即可进入。
   - **羊皮纸地图导航**：打开顶部「地图」→「城堡」→ 点击「图书馆」（已标记 `3D`），点击「快速步入 3D 图书馆（Suzzallo & Allen）」直接进入。
   - **安全落地与防重复触发**：进入时落地于 Red Square 红砖广场平整地面（`x = -11.5, y = 0, z = 0`），正对 Suzzallo 哥特西立面与拱门；离开时返回主走廊中轴安全点（距图书馆门 `2.85m > 2.5m` 触发半径），面向走廊西侧，不会落地即再次触发进门。

2. **完整保留三大核心建筑空间与可步行路线**
   - **Suzzallo 正立面与 Red Square**：十级入口大台阶平滑爬坡（`y: 0.0 → 1.60`），可经正门进入宏伟楼梯厅，或绕行南北外围广场直达 Allen 采光拱廊。
   - **宏伟楼梯厅与三楼阅览室**：一楼至中平台至三楼折返大楼梯（`1.60 → 5.40 → 9.20`）全程可步行上下，配备挑空防坠边界；三楼阅览室（`y = 9.20`）完整保留 28 张橡木长桌、吊灯与书架碰撞体，并将原图书馆核心任务道具《1987年旧巡查日志》迁移至东侧首张长桌（`x = 11.15, z = 2.40`），阅读并揭示页边暗记后自动记录线索 `state.clues.library`。
   - **Allen 采光拱廊与 Allen North 一层公共大厅**：南侧双开玻璃门靠近自动推开；大厅内（`y = 0.12`）包含圆形咨询台、3 座玻璃展柜、雪松木「知识之桌」、北墙检索电脑桌、结构圆柱碰撞体及 40 只渡鸦装置导览交互。

3. **模型加载与材质表现优化**
   - 升级零依赖 `js/three/glbLoader.js`，支持按 `meshIndex` 缓存复用 `BufferGeometry`（降低 instanced 桌椅/窗户内存占用）、读取 `node.extras`、支持 `KHR_materials_emissive_strength` 与半透明混合（`alphaMode: 'BLEND'`）。
   - 在 `js/three/sceneLibrary.js` 中对 Blender 导出时缺失 `baseColorFactor` 的 8 种程序化材质补充本地 Canvas 纹理与色相/粗糙度校正，配合室外自然天光与室内分层补光。
   - 按 `F3` 打开开发诊断面板，可切换碰撞体线框并一键检视 4 个图书馆机位（正立面外景 / 阅览室长轴 / 桌边近景 / Allen 大厅）。

## 100% 离线启动方式

本 ZIP 已内置 `js/three/three.min.js`（Three.js r160）与 `assets/models/UW_Libraries_Web.glb`，**无任何外部 CDN 请求**。由于浏览器安全策略限制 `file://` 直接 `fetch` 本地 `.glb` 模型，请解压后在项目根目录启动任意本地静态服务：

```bash
# 方式一：Python 3（macOS / Linux / Windows 通用）
python3 -m http.server 8080

# 方式二：Node.js
npx serve -l 8080 .
```

启动后在浏览器访问 `http://localhost:8080/` 即可离线畅玩（支持桌面指针锁定 + `Esc` 拖拽回退，以及移动端左下虚拟摇杆 + 右侧滑屏转向 + 跳跃/互动键）。

## 验证状态说明

- **已完成自动化验证**（解压最终 ZIP 后在独立目录执行）：
  - 全量静态检查：零外部 `http(s)://` CDN/脚本依赖，所有脚本、样式、模型相对路径存在。
  - JS 语法与运行时模拟验证（JXA）：所有修改及核心 JS 文件语法通过；`GLBLoader.parse` 实测完整解析 `assets/models/UW_Libraries_Web.glb`（358 节点、51 网格、22 材质）；`SceneLibrary` 落地高度、大台阶、折返楼梯、三楼阅览室长桌碰撞、Allen 圆形咨询台与展柜碰撞、各门切换、双次进出重置均通过；`SceneCorridor` 安全返回点距离校验与 `ScenePotions` 回归校验通过。
- **尚未在当前无头环境验证的项目**：
  - 真实桌面浏览器（Chrome / Safari）WebGL 画面目视、帧率与指针锁定手感；
  - 真实手机触屏设备上的虚拟摇杆、右侧滑屏转向与竖/横屏 UI 适配。

## 魔药课

从「开始自由探索」沿石桥前进，按 E 开城门，进主走廊左转到地窖门，再按 E。靠近操作台按 E，或选择「靠近操作台配药」。数字键 1–5 或点击选瓶，E 或按钮倒入。右上角可开启声音。正确次序是银露、灰苔液、月盐。倒错会清空当前配方，瓶子归位即可继续倒药。重复错误按次排队。按移动键或点击「环顾教室」可以在演出期间离开操作台。「清空重来」取消整队。

   角色由 `js/three/models.js` 和 `js/three/portrait.js` 创建。用户提供的 122.jpg 原图作为脸部 UV 纹理，另两张参考图用于发型和袍服。65×74 顶点网格包含相对形态键。眼睛使用局部变形，嘴部通过上下唇边与暗色口腔面连接，侧面和近景细节仍受图片分辨率与单视角限制。原版 professor.glb 仅供诊断探测，另附的 16 MB 静态 GLB 未打包。

   `js/three/professorConfig.js` 定义两条台词的时间轴。order.wav 和 recipe.wav 为本机 macOS Reed 普通话离线合成，播放速率 0.88。拍桌、瓶响由原有 Web Audio 生成。公开分发前请确认图片和系统合成语音的授权。Three.js r160 为原 CDN 同版本本地副本，许可见 js/three/THREE-LICENSE.txt。

   替换角色时保留 spine、head、rightShoulder、rightForearm、rightHand 节点，重新量取上臂、前臂长度与掌底偏移。建议另备 Jaw、左右眼球骨骼和闭眼、皱眉、闭唇、展唇、圆唇形态键。通过 applyFace 和 setRightArm 适配。当前角色面向 +Z，桌面高 0.99，触点 (-0.58, 0.99, -0.99)。

## 目录结构与运行方式

- 入口文件：`index.html`（全部脚本、样式与资源均使用相对路径，零构建工具依赖）。
- 本地预览：在项目根目录运行任意静态 HTTP 服务后访问 `index.html` 即可。
