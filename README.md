# PixPress

> 纯浏览器本地在线图片压缩工作台 · 零上传 · 支持 JPG / PNG / WebP 批量压缩、指定体积压缩与分屏画质对比

[![License: MIT](https://img.shields.io/badge/License-MIT-c85a32.svg)](./LICENSE)
[![Built with Vite](https://img.shields.io/badge/Vite-6-e2a43b.svg)](https://vite.dev/)
[![React 19](https://img.shields.io/badge/React-19-58755b.svg)](https://react.dev/)

## 特性一览

- **100% 浏览器本地处理**：所有解码、缩放、量化与重新编码均在本地设备完成，图片永不上传服务器，断网亦可使用。
- **专业 PNG 调色板量化**：内置 [`upng-js`](https://github.com/photopea/UPNG.js) 对 PNG 执行调色板量化与重新压缩，大幅降低透明 PNG 体积，告别普通 Canvas 压完反而变大的问题。
- **双模式压缩**：
  - **智能批量压缩**：提供「轻度 / 普通 / 强力 / 极限」四档预设，支持展开高级选项自定义质量、转换输出格式（JPG / PNG / WebP）及限制最大边长。
  - **指定体积压缩**：支持设定 `50 KB` / `100 KB` / `200 KB` / `500 KB` / `1 MB` 或任意自定义上限，通过二分查找自动匹配最高清晰度参数，并可按需自动微调尺寸以达标。
- **高效批量工作流**：
  - 支持拖拽导入、文件选择、全页面 `Ctrl + V` / `⌘ + V` 直接粘贴剪贴板图片（单次最多 50 张、单张最大 30 MB）。
  - 实时统计压缩前后体积与节省比例，支持单张保存与 [`JSZip`](https://stuk.github.io/jszip/) 一键打包下载，支持保持原文件名。
  - 内置「试试示例图片」，开箱即可体验真实摄影图、透明 PNG 与 WebP 的压缩效果。
- **暗房分屏画质对比**：点击任意已完成图片的缩略图或「对比画质」，支持中轴拖拽分屏与「适配 / 100% / 200%」像素级放大检视。
- **暖纸手绘工作台 UI**：支持浅色暖纸与深色暗房双主题切换、中/英双语切换，图标精选自 [`wuxian-outline-icons`](https://github.com/wuxian-icons)。

## 技术栈

- **框架与构建**：React 19 + TypeScript + Vite 6 + Tailwind CSS v4
- **压缩与打包**：Canvas 2D + `upng-js` + `jszip`
- **图标体系**：内嵌自 `wuxian-outline-icons` 的轻量线性 SVG

## 本地开发

环境要求：Node.js >= 20、pnpm >= 10

```bash
# 安装依赖
pnpm install

# 启动本地开发服务器（默认 http://127.0.0.1:5178）
pnpm run dev

# 类型检查并构建生产静态产物（输出到 dist/）
pnpm run build

# 本地预览构建产物
pnpm run preview
```

## 部署到 GitHub Pages

本项目已针对 GitHub Pages 做好相对路径（`base: './'`）与自动化工作流配置（[.github/workflows/deploy.yml](.github/workflows/deploy.yml)），无论是部署在子路径（`https://<username>.github.io/<repo>/`）还是自定义根域名均可直接访问。

1. 将代码推送到你的 GitHub 仓库的 `main` 分支：
   ```bash
   git init
   git add .
   git commit -m "feat: initial PixPress release"
   git branch -M main
   git remote add origin https://github.com/<你的用户名>/<仓库名>.git
   git push -u origin main
   ```
2. 打开仓库的 **Settings → Pages → Build and deployment**。
3. 将 **Source** 切换为 **GitHub Actions**。
4. 推送完成后，Actions 会自动执行构建并发布到你的 GitHub Pages 链接。

## 项目结构

```text
pixpress/
├── .github/workflows/deploy.yml  # GitHub Pages 自动构建与部署工作流
├── public/
│   ├── art/                      # 首屏暗房与上传区手绘插画
│   ├── samples/                  # 示例实拍图片
│   ├── apple-touch-icon.png      # 180×180 桌面快捷图标
│   ├── favicon.ico               # 多尺寸站点图标（16/32/48/64）
│   └── favicon.svg               # 矢量站点图标
└── src/
    ├── assets/
    │   ├── fonts/                # 手写展示字体
    │   └── wuxian-icons/         # 精选 SVG 线性图标
    ├── components/               # 顶栏、上传区、参数栏、列表、对比弹窗、特性卡
    ├── engine/                   # 压缩引擎（标准/指定体积二分）与示例加载器
    └── utils/                    # 体积格式化、命名与 ZIP 打包工具
```

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源。
