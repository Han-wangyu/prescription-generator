<div align="center">

# 💊 Prescription Generator

**在浏览器里几秒钟「开」出一张像模像样的演示处方笺**  
纯前端 · 零后端 · 实时预览 · 高清 JPEG 导出 · 内置浏览器端侧小模型自动填表

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://prescription-generator-two.vercel.app)
[![Vue 3.5](https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vue.js&logoColor=white)](https://vuejs.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Transformers.js](https://img.shields.io/badge/Transformers.js-Qwen2.5--0.5B-FFD21E?style=flat-square&logo=huggingface&logoColor=black)](https://huggingface.co/docs/transformers.js)
[![Runtime](https://img.shields.io/badge/Inference-WebGPU_%2F_WASM-0078D4?style=flat-square)](#-端侧模型与隐私)
[![Node](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=node.js&logoColor=white)](#-本地开发)

[🚀 在线体验](https://prescription-generator-two.vercel.app) · [✨ 亮点特性](#-亮点特性) · [🎮 三种玩法](#-三种玩法) · [🏗️ 工作原理](#️-工作原理) · [📋 JSON 协议](#-json-速填协议) · [🛠️ 本地开发](#️-本地开发)

</div>

---

> [!IMPORTANT]
> **仅供演示与前端技术实验** — 预览与导出的 JPEG 图片均自带「仅供演示」标识。本项目不提供医疗建议，生成的图片不具备任何医疗或法律效力。

## 💡 这是什么？

**Prescription Generator** 是一个轻量、有趣的纯前端演示处方笺生成器。  
你可以手动填表、点一下「填入示例」秒看效果、复用常用药品收藏夹，或者直接丢一段自然语言进去——让运行在浏览器 **Web Worker** 里的 `Qwen2.5-0.5B` 端侧模型帮你提取字段、通过原文核对（Grounding）防幻觉，再一键渲染并导出高清 JPEG 处方笺。

全程**无需后端服务、无需 API Key、数据不离开你的浏览器**。

```text
  “姓名是示例甲，男，2001年出生，2026-01-15 开方，
   口服，每日 3 次，每次 1/2 片，共 2 盒”
                        │
                        ▼  WebGPU / WASM 本地提取 + 原文防幻觉核对
          ┌─────────────────────────────┐
          │          处  方  笺          │
          │          (仅供演示)          │
          │  编号：P83920147521          │
          │  姓名：示例甲    性别：男     │
          │  年龄：25岁      日期：...   │
          │ ─────────────────────────── │
          │  Rp                         │
          │  示例药品              ×2盒  │
          │  用法：口服 每次1/2片 每日3次 │
          └─────────────────────────────┘
                        │
                        ▼  2× 高清导出 prescription-P*.jpeg
```

---

## ✨ 亮点特性

- 🖨️ **所见即所得处方笺 & 2× 高清 JPEG 导出**  
  桌面端左右分栏实时预览，自动生成随机处方编号 `P...`、根据出生年份与开方日期自动推算年龄，支持填写科别、地址、备注、金额以及医师/审方/调配/发药人落款（支持文字或本地上传透明底签名图片），使用 `html-to-image` 高清晰度导出 JPEG，下载后保留表单便于继续微调。
- 🧠 **浏览器里直接跑 Qwen2.5-0.5B（零 API Key）**  
  基于 [Transformers.js](https://huggingface.co/docs/transformers.js/index) 与量化 ONNX 版 [Qwen2.5-0.5B-Instruct](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct)，在 Web Worker 中本地推理：支持 **WebGPU** 硬件加速，不支持时自动无缝回退 **WebAssembly (CPU)**，随时可取消生成。
- 🛡️ **反幻觉原文核对（Grounding）**  
  小模型乱编怎么办？内置规则核对引擎会逐条校验模型输出的每个字段是否在原文中有唯一依据，自动过滤「禁用 / 停用 / 曾用 / 待定」等非当前用药描述；模型漏提但原文标签明确的字段也能自动补全。写入前展示**字段级 Diff**，人工确认后才覆盖表单。
- 📋 **外部 AI JSON 速填**  
  不想下载端侧模型？一键复制内置 Prompt 丢给任意你顺手的 AI，把返回的 JSON 粘贴回来即可自动校验并填入表单。
- 💊 **常用药品本地收藏夹**  
  把常用的药品规格与用法用量保存在浏览器 `localStorage` 中，支持跨标签页实时同步，下次一键回填。

---

## 🎮 三种玩法

### 1. 手动填写 / 一键示例，30 秒出图
直接点 **「填入示例」** 或手动填写表单，右侧处方笺实时同步排版，点击 **「导出 JPEG」** 即可下载图片。

### 2. 丢一段话，端侧小模型自动填表
1. 在「智能填表助手」输入一段演示资料，例如：
   > `姓名是示例甲，男，出生年份是 2001 年，日期是 2026-01-15，临床诊断：演示记录，药品：示例片，数量 2 盒，口服，每日 3 次，每次 2 片。`
2. 点击 **「生成待审核草稿」**（首次运行会从 Hugging Face 缓存约 500 MB 量化权重，后续直接复用）。
3. 在审核区核对待填入字段与将被替换的旧值，确认无误后点击 **「确认填入表单」**。

### 3. 外部 AI 整理 + JSON 导入
展开 **「从外部 AI 导入 JSON」**：
1. 点 **「复制 Prompt 指令」**，连同你的演示文本一起发给任意外部 AI。
2. 将返回的 JSON 粘贴回输入框，点 **「检查草稿」** → 核对后 **「确认填入表单」**。

---

## 🏗️ 工作原理

```mermaid
flowchart LR
    A[自然语言文本] --> B[Web Worker<br/>Qwen2.5-0.5B-Instruct q8]
    B --> C[原文核对 Grounding<br/>防幻觉 & 否定语境过滤]
    D[外部 AI JSON] --> E[Schema 严格校验]
    C --> F[待审核 Diff 确认]
    E --> F
    G[常用药品收藏夹<br/>localStorage] --> H[Vue 3.5 表单状态]
    F --> H
    H --> I[处方笺实时预览]
    I --> J[html-to-image<br/>2× 高清 JPEG 导出]
```

---

## 🧰 技术栈

| 模块 | 选型 | 说明 |
| :--- | :--- | :--- |
| 前端框架 | **Vue 3.5** (`<script setup>`) | 轻量响应式表单与实时处方笺渲染 |
| 构建工具 | **Vite 6** | 极速 HMR 与原生 ESM Worker 打包 |
| 样式方案 | **Tailwind CSS v4** (`@tailwindcss/vite`) | 零配置文件、CSS-first 原生编译 |
| 图标库 | **@lucide/vue** | 极简线性图标，按需 Tree-shaking |
| 图片导出 | **html-to-image** | 现代 DOM → 高清 JPEG 导出 |
| 端侧推理 | **Transformers.js** + `Qwen2.5-0.5B-Instruct` | 浏览器 WebGPU / WASM 本地运行 |
| 单元测试 | **Node.js `node --test`** | 零第三方测试依赖，直接验证原文核对引擎 |

---

## 📋 JSON 速填协议

JSON 须为扁平对象，固定包含 `"version": 1` 以及至少一个处方字段（支持自动剥离 Markdown 代码块围栏）：

```json
{
  "version": 1,
  "name": "示例甲",
  "sex": "男",
  "bornYear": 2001,
  "date": "2026-01-15",
  "sick": "演示诊断",
  "medicine": "示例药品 10mg",
  "count": 2,
  "method": "口服",
  "times": "3",
  "pills": "1/2"
}
```

<details>
<summary>查看全部 10 个字段定义与校验规则</summary>

| 字段 | 含义 | 类型 | 说明 |
| :--- | :--- | :--- | :--- |
| `name` | 姓名 | `string` | 非空文本（≤ 300 字符） |
| `sex` | 性别 | `string` | 非空文本 |
| `bornYear` | 出生年份 | `number` | 四位整数，用于自动计算年龄 |
| `date` | 开方日期 | `string` | 有效 `YYYY-MM-DD` 日期 |
| `sick` | 临床诊断 | `string` | 非空文本 |
| `medicine` | 药品种类/规格 | `string` | 非空文本 |
| `count` | 数量（盒） | `number` | 非负数字 |
| `method` | 使用方式 | `string` | 如 `口服`、`外用` 等 |
| `times` | 每日服用次数 | `string` | 仅数字/分数/范围，如 `"3"`、`"1-2"`，不带「次」 |
| `pills` | 每次服用片数 | `string` | 仅数字/分数/范围，如 `"1/2"`，不带「片」 |

</details>

---

## 🔐 端侧模型与隐私

- **完全本地运行**：网页仅向 Hugging Face 请求公开的模型权重与 ONNX 运行时，文本输入、模型推理、原文核对和图片渲染全部在本地浏览器内完成。
- **存储边界**：已填表单仅保留在当前页面内存中；主动保存的「常用药品」存在浏览器 `localStorage` 中，清除站点数据即可一并移除。
- **推荐环境**：最新版 Chrome / Edge（HTTPS 或 `localhost`）。支持 WebGPU 的设备推理更快，其他设备会自动回退至 WASM CPU 模式。

---

## 🛠️ 本地开发

推荐使用 **Node.js 22**（与 Vercel 部署环境保持一致）：

```bash
# 安装依赖
npm ci

# 启动开发服务器
npm run dev

# 运行原文核对（Grounding）单元测试
npm test

# 生产构建 & 本地预览
npm run build
npm run preview
```

---

<div align="center">

Made with Vue 3.5, Vite 6, Tailwind CSS v4 & a tiny LLM living in your browser 💊

</div>
