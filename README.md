# FIELDWORK

使用 Vite、TypeScript、Three.js 和 GSAP 构建的原创创意工作室作品集原型。首页使用 Canvas 绘制点阵双手搭配 Inter 字体，标志行是示意内容。三个案例为虚构概念项目，案例封面由 ImageGen 生成。联系邮箱使用保留域名 `.example`。

## 本地运行

```powershell
pnpm install
pnpm dev
```

`pnpm build` 执行类型检查并生成 `dist/`。使用 `pnpm preview` 查看生产构建。部署到静态主机时，应把应用路由回退到 `index.html`，以便直接访问案例或刷新子页面。

公开参考记录和原型实现参数见 [技术白皮书](./TECHNICAL-WHITEPAPER.md)。
