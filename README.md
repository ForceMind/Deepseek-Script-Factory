# 🎬 Deepseek 剧本工场 (Script Factory)

专为编剧打造的 AI 辅助工具，基于 Deepseek 网页版 (`chat.deepseek.com`) 开发，通过书签脚本 (Bookmarklet) 实现自动化的剧本分场、续写和导出功能。

## ✨ 核心功能

*   **⚡ 自动化工作流**：只需输入大纲，脚本自动接管对话，持续生成直到完稿。
*   **🧠 DeepThink 智能控制**：自动管理深度思考功能的开启与关闭。
*   **✋ 智能防沉迷/防卡死**：
    *   **SVG 指纹识别**：通过图标路径 (`8.3125`) 精准识别发送按钮，绝不误点侧边栏。
    *   **槽位检测**：锁定输入框旁的操作区域，确保操作准确性。
    *   **状态机监控**：实时监控 `Idle` (空闲) 与 `Busy` (生成中) 状态，自动点击“继续生成”。
*   **📂 一键导出**：自动抓取生成的 Markdown 内容，合并为完整文档下载。
*   **🎨 沉浸式 UI**：暗色/亮色适配的控制面板，不干扰正常写作。

## 📁 项目结构

```
Deepseek-Script-Factory/
├── builder.py            # 🛠️ 构建脚本：将源码打包成 index.html 安装页
├── src/                  # 📝 源代码目录
│   ├── script.js         # 核心逻辑 (Bookmarklet Payload)
│   └── deepseek_selectors.txt # 元素选择器特征库
├── dist/                 # 🚀 发布目录
│   └── index.html        # 生成的安装页面 (直接双击打开)
├── references/           # 📚 参考资料与抓取的页面快照
└── docs/                 # 📖 文档说明
```

## 🚀 快速开始

### 1. 生成安装页
如果你修改了源码，需要重新生成 `index.html`：
```bash
python builder.py
```

### 2. 安装脚本
1.  打开 `dist/index.html`。
2.  将页面中的绿色 **"🎬 剧本工厂"** 按钮拖拽到浏览器的书签栏。

### 3. 使用方法
1.  登录 [Deepseek 官网](https://chat.deepseek.com/)。
2.  点击书签栏的 **"🎬 剧本工厂"**。
3.  在屏幕右侧弹出的面板中输入你的剧本大纲。
4.  点击 **"开始创作"**，脚本将自动运行。

## ⚙️ 二次开发指南

### 修改核心逻辑 (`src/script.js`)
*   **`CONFIG` 对象**：修改系统提示词 (`prompts.system`) 或指纹特征。
*   **`detectButtons()`**：按钮检测的核心算法，依赖 SVG 路径指纹。
*   **`startFlow()`**：主循环逻辑 (发送 -> 等待 -> 捕获 -> 循环)。

### 修改安装页样式 (`builder.py`)
*   `html_template` 变量中包含了安装页的 HTML/CSS。
*   修改 `.bookmarklet-btn` 的 CSS 可以自定义按钮样式（如锯齿效果）。

## 🛡️ 技术原理
本工具不注入任何 API Key，完全模拟用户在浏览器中的点击和输入行为 (RPA)。
*   **React Input Hack**：使用 `_valueTracker` 绕过 React 的受控组件限制，实现文本框赋值。
*   **DOM Observer**：通过轮询监测 DOM 变化，判断 AI 是否完成输出。

---
*License: MIT*
