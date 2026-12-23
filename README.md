# 建筑作品集 · 2027 网页版

**Jiakang Zhang — Architectural Design Portfolio 2027** 的离线翻页查看器。

## 在线版

**https://yy3323805-a11y.github.io/portfolio-2027/**

> 如果 GitHub 页面还在构建，通常等待 1–3 分钟即可。

## 界面预览

桌面端：

![桌面端预览](preview/desktop.png)

手机端：

![手机端预览](preview/mobile.png)

## 直接打开

双击 **`index.html`**，或把它拖进 Chrome / Edge。不需要安装软件，也不需要联网。

如果电脑上有 Python，也可以在本文件夹中运行：

```bash
python serve.py
```

然后打开 **http://127.0.0.1:8787/**。按 `Ctrl+C` 停止。`--port` 可以换端口，`--host 0.0.0.0` 可让同一局域网内的设备访问（需要放行防火墙）。

打开后可以：

- 点击左右箭头，或按 **← / →**、**PageUp / PageDown** 翻页
- 按 **Home / End** 跳到第一页 / 最后一页
- 按 **T** 收起或展开左侧目录
- 按 **F** 进入 / 退出全屏
- 点击当前页面放大查看，放大后可用 **Esc** 或 **Close** 关闭
- 在左侧目录中点击任意缩略图跳转；手机端左右滑动翻页、点击页面放大
- 右上角 **PDF** 打开原始 PDF 文件

在地址后加上 `#page=7` 可以直接打开第 7 页，例如：

```text
index.html#page=7
```

## 文件结构

```text
portfolio-2027/
├─ index.html          网页入口
├─ portfolio.pdf       原始 PDF（供对照或下载）
├─ assets/
│  ├─ style.css        界面样式
│  └─ viewer.js        翻页 / 缩放 / 目录 / 键盘 / 触屏逻辑
├─ pages/              22 张整页图片（1530 × 1980，WebP）
├─ thumbs/             22 张目录缩略图（WebP）
├─ preview/            桌面端 / 手机端界面预览图（可删除）
├─ serve.py            可选的本地预览服务器
└─ README.md
```

整个文件夹应一起移动或复制；只复制 `index.html` 会导致图片和样式无法加载。

## 放到网上

这是纯静态网页，不需要后端。把 **整个 `portfolio-2027` 文件夹** 上传到以下任意服务即可获得公开网址：

- Netlify Drop（最简单：把文件夹拖进网页）
- GitHub Pages、Cloudflare Pages、Vercel

## 之后如何更新内容

- 替换 `pages/page-01.webp` ~ `pages/page-22.webp` 即可更新整页图片；同名替换后刷新浏览器。
- 同步替换 `thumbs/` 中对应缩略图。
- 页面统一为 1530 × 1980 像素、WebP 格式；如果页数变化，需要同时更新：
  - `assets/viewer.js` 顶部的 `TOTAL_PAGES`
  - `index.html` 中出现的页码总数（如 `22 pages`、`/ 22`、`Page 1 of 22`）
- 如果只是查看，不需要修改任何代码。

## 说明

- 作品页图片由原始 PDF 渲染，页序与原 PDF 一致。
- 网页使用系统自带字体，不含第三方脚本或在线字体，离线也能完整显示。
- 界面文字使用英文，方便直接对外展示；原始作品集内容不受影响。
