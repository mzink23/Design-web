# FIELDWORK

使用 Vite、TypeScript、Three.js 和 GSAP 构建的原创创意工作室作品集原型。首页使用 Canvas 绘制点阵双手搭配 Inter 字体，标志行是示意内容。三个案例为虚构概念项目，案例封面由 ImageGen 生成。联系邮箱使用保留域名 `.example`。

## 本地运行

```powershell
pnpm install
pnpm dev
```

`pnpm build` 执行类型检查并生成 `dist/`。使用 `pnpm preview` 查看生产构建。部署到静态主机时，应把应用路由回退到 `index.html`，以便直接访问案例或刷新子页面。

「我的分享」 (`/sharing`) 在统一导航下嵌入 `public/works/a24/` 的静态展厅。「期望」 (`/expectations`) 嵌入 `public/twohalves/` 的 Two Halves 作品集。部署时先提供这两个静态目录，再应用主站的 SPA 回退，并确保 `/twohalves/work/<slug>` 可重定向到对应目录的 `index.html`。

首页首屏后接续 `INDEX` 作品内容。「一些故事」 (`/stories`) 提供原首页的多行文字、花丛和骑士插画。「关于我」 (`/work`) 展示可拖动和翻面的个人吊牌，原作品案例位于 `/work/:slug`。

公开参考记录和原型实现参数见 [技术白皮书](./TECHNICAL-WHITEPAPER.md)。

## 部署（GitHub Pages）

推送到 `main` 后，`.github/workflows/deploy.yml` 会自动构建并部署到
https://mzink23.github.io/Design-web/ 。构建时通过 `BASE_PATH=/Design-web/`
注入子路径前缀（本地开发不设置该变量，仍在根路径运行）；`dist/404.html`
为应用外壳副本，用于子页面深链与刷新。
