# 爱豆同款3D生咖

今天，全场都为你应援。

一份可以改成生日礼物的 3D 网页。寿星进店后可以吹蜡烛、拍一张拍立得、拆特典小卡、刮扭蛋券，再拉开回忆胶卷，读朋友的便签和最后那封信。[在线逛生咖](https://cesiqoo814-png.github.io/birthday-cafe-template/)

## 把这段话发给你的 Agent

> 请用 https://github.com/cesiqoo814-png/birthday-cafe-template 给我的朋友做一间生咖。在本机建一个独立副本，先读 AGENTS.md，再问我想换哪些照片、想写些什么。我还没准备好的地方先用示例。做好后给我本机预览，等我确认再发布。

![生咖全景：薄荷绿的房间，中央是蛋糕桌，四周分布着六个可以继续逛的站点](docs/preview.jpg)

## 定制入口

项目用 Three.js 绘制 3D 房间，是一套可独立运行的静态网页，无需后端服务。

| 要做的事 | 从这里开始 |
| --- | --- |
| 接手项目、收集素材、验收成品 | [给 Agent 的说明](AGENTS.md) |
| 换相框和横幅、配小卡与胶卷、写留言和信 | [逐站定制指南](docs/customization.md)列出了每处的文件名、比例和文案例子 |
| 改昵称、店名、配色、音乐和各站内容 | 编辑 [content.js](content.js)，把图片放进 [photos/](photos/) |
| 改房间布置、镜头或玩法 | [房间](src/room.js)、[道具](src/props.js)、[主场景](src/main.js)、[站点互动](src/stations.js) |

## 本地运行

装有 Node.js 和 npm 的电脑，在仓库根目录运行以下命令即可预览。换照片和文案无需安装项目依赖。

```sh
npm run check
npm start
```

在同一台电脑打开终端显示的网址，默认是 `http://localhost:8000/`。如果修改了 3D 场景源码，先运行 `npm ci` 和 `npm run build`，生成新的 `js/app.js`。

## 发布与隐私

可以把自己的版本部署到 GitHub Pages 等静态网站托管服务。能打开公开网站的人也能读取随站发布的照片、信件和录音，发布前请和素材提供者确认。

访客自己挂上的拍立得和新贴的便签保存在当前浏览器里。同一台设备下次打开时仍可能看到。

## 问题反馈

如果遇到问题，请注明设备、浏览器、在哪一站、做了什么操作。重现问题时可以用仓库里的示例素材。[提交 Issue](https://github.com/cesiqoo814-png/birthday-cafe-template/issues)

## 许可证

原创代码、文案和插画采用 [MIT 许可证](LICENSE)。随附的模型、字体和音乐使用各自的许可证，改编发布时请保留[素材来源与署名](THIRD_PARTY_NOTICES.md)。
