# zyxooo Lab

AI PM & Builder. 持续学习，持续构建。分享过程中的思考与作品。

站点目标地址：[zyxooo.com](https://zyxooo.com/)。

这是个人主页的独立维护仓库。Learn 收录论文与工程导读，Build 展示项目与 Plugin；内容项目继续在各自仓库维护。

## 维护

- 页面入口：`index.html`，无构建步骤或运行时依赖。
- 新增或改版阅读页前，先对照[阅读页约定](docs/reading-pages.md)核对导航、排版、插图及手机验收。
- 图解素材：`assets/ai-native-pm-architecture.svg`，来源与许可见 `NOTICE.md`。
- GitHub Pages 发布源：`main` 分支根目录，自定义域名由 `CNAME` 声明。
- 不提交私人调研、原型比较稿、审查日志或本机配置；新增内容前核对公开范围、链接与素材许可。

个人主页与经典论文阅读站独立部署，修改本仓库不会修改论文内容或论文站设置。

## learn-SDE 七讲

[网站课程](https://zyxooo.com/learn-sde/)使用独立静态讲次页面，内容由 learn-SDE 仓库维护，不直接修改生成的 HTML。用包含已验收提交的本地课程仓库重新生成：

```powershell
./scripts/build-learn-sde.ps1 /path/to/learn-SDE
```

脚本从指定 Git 对象读取正文和 `course/figures/*.svg`，不使用来源仓库当前工作树。讲次、工单案例和专题均保留独立地址；专题的返回链接指向原讲的 `#reading`。更换来源版本时，核对正文插图、证据展开、手机对照表，以及“第六讲 → 幂等专题 → 延伸阅读 → 第七讲”的路径。
