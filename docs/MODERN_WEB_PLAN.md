# 现代网页表现力升级方案（2026-12）

目标：让兔兔漫游记看起来像一本“会动的绘本”，而不是一堆网页按钮；同时守住两条底线——4 岁孩子不识字也能玩，2019 年左右的手机/平板也能流畅跑。

## 一句话结论

**不做全站重写，也不做全站 3D。** 保留现在的 Vite + TypeScript + DOM/CSS + Canvas 2D 地图，按“表现层逐步增强”的路线升级：先用纸张颗粒、弹簧动效和直接操作把“网页感”降到最低；再在 1–2 个小游戏里试点 PixiJS/Three.js，验证性能和儿童操作性后才扩大。

## 现状盘点

| 层 | 现在 | 问题 |
| --- | --- | --- |
| 地图 | 2D SVG + Canvas，固定视角 | 符合 4 岁空间感，保留 |
| 房间导航 | 57 张照片级房间图 + Canvas 热区 | 与水彩风格割裂，最大视觉短板 |
| 小游戏 | DOM + CSS + 少量 Canvas/WebAudio | 5 类模板已支持拖/搓/倒/拉/描线，但部分游戏仍是点选 |
| 动画 | CSS transition/keyframes | 缺少统一的“弹簧/纸张”手感 |
| 角色 | 静态图卡 + CSS 呼吸 | 没有表情状态机 |
| 音效 | WebAudio 合成 + 旁白 MP3 | 够用，缺空间感 |

## 调研：可选工具与适用边界

| 工具 | 最适合 | 对本项目 | 成本/风险 |
| --- | --- | --- | --- |
| CSS `linear()` + WAAPI | 卡片弹入、按钮回弹、转场 | **现在就用**，零依赖 | 低；注意 `prefers-reduced-motion` |
| View Transitions API | 房间/地点切换的共享元素过渡 | 下一步，需渐进增强 | 低；Chrome/Edge 支持，Safari 需回退 |
| Motion（原 Framer Motion）/ GSAP | 时间轴、编排、滚动叙事 | 只在“绘本翻页/庆祝”用 | 中；增加 30–70KB，别用来替代 CSS |
| PixiJS v8 | 大量精灵、粒子、水面/沙子 | 泡泡、沙堡、喷泉等 2–3 个游戏试点 | 中；WebGL 上下文数量要控制 |
| Phaser 4 | 物理、关卡、碰撞 | 一个“搭积木/物理”小游戏 | 中高；等于引入第二套游戏循环 |
| Three.js WebGPURenderer + TSL | 固定视角 2.5D/3D、着色器 | 一个“玩具店/蛋糕店”展示切片 | 高；必须固定镜头、懒加载、低端机回退 |
| Rive | 角色表情状态机、交互动画 | 兔兔表情/眨眼/开心 | 中；需要美术在 Rive 里做状态机 |
| Lottie | UI 庆祝、图标动画 | 可选，文件体积需压缩 | 中；不要承载主 gameplay |
| 水彩/纸张 shader | 全屏后处理 | **暂不做全屏**；先用 CSS 纸张颗粒 | 高；低端 GPU 掉帧 |

参考：Motion 官方对 GSAP 的对比（motion.dev/docs/gsap-vs-motion）、Chrome View Transitions 文档（developer.chrome.com/docs/web-platform/view-transitions）、PixiJS 8 渲染器文档（pixijs.com/8.x）、Phaser 4 变更日志、Three.js WebGPURenderer 手册（threejs.org/manual/pages/webgpurenderer）、Rive 与 Lottie 对比（rive.app/blog/rive-as-a-lottie-alternative）。

## 分层路线

### L0 已落地（本轮）

- 全局纸张颗粒与暗角：`src/storybook-polish.css`，纯 CSS，`pointer-events:none`。
- 房间导航照片加暖色 wash + 纸张颗粒，先统一到绘本色调。
- 弹簧微交互：卡片/图卡 hover 抬起、按下回弹、对话框弹入。
- 直接操作：小鸭子拖到泡泡、休息准备游戏拖拽、书包拖拽、分装袋拖拽、娃娃拖给朋友。

### L1 下一步（1–2 天）

1. **View Transitions**：地点切换用 `document.startViewTransition` 包住状态更新；不支持时直接切换。只做同文档，不做跨文档。
2. **绘本翻页**：用 WAAPI/Motion 做 12 本书的页角卷曲 + 视差，替换现在的 CSS 淡入。
3. **角色眨眼**：CSS 随机眨眼 + 兔兔跟随视线（不引入 Rive 也能做）。
4. **音效空间感**：给 Foley 加极轻的 stereo pan（左右拖动时声像跟随）。

### L2 单游戏试点（3–5 天）

- 选 3 个最适合粒子的游戏：泡泡浴、沙堡、喷泉音乐。
- 用 PixiJS v8 只渲染“粒子层”，DOM 仍然承载可点击对象；WebGL 上下文 ≤1，页面隐藏时暂停。
- 验收：中端安卓 30fps 以上、首屏 JS 增量 ≤80KB gzip、无 WebGL 时回退到 CSS 粒子。

### L3 2.5D 展示切片（1 周）

- 选“胖兔来了·玩具店”做固定视角 2.5D：Three.js WebGPURenderer，正交/窄透视相机，不能旋转/缩放。
- 只做“货柜 + 玩具 + 兔兔”三层，实例化网格，三角形 ≤5 万，贴图 1024。
- 交互仍然是“点货架 → 玩具跳出来”，不做 3D 拾取复杂操作。
- 验收：2019 iPad 30fps、加载 ≤1.5MB、WebGL 不可用时显示静态水彩货架。

### L4 角色与叙事（按需）

- Rive 状态机：兔兔“开心/疑惑/困/惊喜”四态，用于对话和奖励。
- Lottie 只用于“金币入袋/星星庆祝”等 1 秒以内的 UI 动画。

## 性能与儿童可用性预算

- 首屏：JS ≤500KB gzip，图片 ≤2.5MB；3D/粒子代码全部懒加载。
- 帧率：中端手机 60fps 目标、30fps 下限；页面隐藏、对话框关闭即暂停 rAF。
- 交互：热区 ≥48×48px；所有拖拽都有点击兜底；无失败惩罚、无倒计时压迫。
- 动效：尊重 `prefers-reduced-motion`；不做闪烁 >3Hz 的效果。
- 可访问性：所有图标按钮有 `aria-label`；语音可重听；文字只给家长看。

## 明确不做

- 不把整站改成 React/Vue 重写：现有 4 万行 TS 的状态与存档逻辑稳定，重写收益低。
- 不把地图改成 3D：4 岁孩子空间感不足，固定 2D 地图 + 2.5D 小游戏是最优解。
- 不做全屏 WebGL 水彩后处理：低端机掉帧，CSS 纸张颗粒已能统一质感。
- 不用 emoji 做主视觉：本轮已把游戏物件换成水彩图卡，剩余 emoji 只保留在文字标签里。

## 验收清单

| 项 | 通过标准 |
| --- | --- |
| 视觉 | 所有游戏物件为水彩图卡，无 emoji 主视觉；房间照片有统一暖色处理 |
| 操作 | 每个游戏至少有一种“直接操作”（拖/搓/倒/拉/描），点击仍可用 |
| 性能 | Lighthouse 移动端 Performance ≥80；3D 切片不阻塞首屏 |
| 儿童 | 4 岁child 5 分钟内无需识字完成 3 个游戏；家长设置可一键关闭动效 |
