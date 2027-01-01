# 大肥鱼表情包 · Big Fat Fish

蓝发鲸尾女仆的 48 张透明贴纸，分为日常、进展、思考、吐槽、低落和互动六组。可以用 DeepSeek Harness Desktop 按语境挑图，也可以用离线选图页手动复制。

[下载完整 ZIP](https://github.com/sakurameishi/dafeiyu-meme/archive/refs/heads/main.zip) · [下载桌面插件](https://github.com/sakurameishi/dafeiyu-meme/raw/refs/heads/main/installation/dafeiyu-meme-1.0.0.tgz) · [安装与卸载](AI-SETUP.md) · [下载离线选图页](https://github.com/sakurameishi/dafeiyu-meme/raw/refs/heads/main/dafeiyu-meme.html) · [浏览高清 PNG](hd/)

**人物形象来自 zipzippipe。** 图片仅供个人使用，商用或二次发布需另行取得许可。详见[图片使用说明](ARTWORK.md)。

![大肥鱼 48 张贴纸总览，分六组，每行八张](preview.png)

## 在 DeepSeek Harness 中使用

本地插件名为 `dafeiyu-meme`，适配 DeepSeek Harness Desktop 0.3.0-rc.4。插件给助手提供 `send_dafeiyu` 工具。助手判断聊天语境合适时会选图，客户端在本轮回复的末尾显示一张 148 像素的贴纸。模型接收场景和标识符，图片由插件本地提供。

安装并重新打开客户端后，新建对话试试「今天的测试全过啦，发一张大肥鱼庆祝一下！」。也可以指定「请发大肥鱼的喝咖啡表情」。不希望出现贴纸时可以说「本次只回复文字」。插件每轮只显示一张，自动选择取决于模型对语境的判断。

本插件独立安装到 DeepSeek Harness 的 `desktop` 配置中，不改 Codex 的全局规则。首次安装请先查看[备份、安装与验证步骤](AI-SETUP.md)。插件包不需要额外安装 npm 依赖。

## 手动选图

在完整项目里双击 `dafeiyu-meme.html`，也可以只下载这一个文件。浏览器若显示源代码，请先另存为 HTML 再打开。按 `/` 搜索「敬礼」「显存」「working」等关键词，使用左右方向键换图。支持复制和两种尺寸下载。浏览器限制剪贴板时，可右键或长按大图复制。

## 项目文件

| 位置 | 用途 |
| --- | --- |
| [preview.png](preview.png) | 8 列 × 6 行的贴纸总览 |
| [hd/](hd/) | 48 张 320 × 320 透明 PNG |
| [stickers/](stickers/) | 48 张 148 × 148 透明 PNG |
| [sheets/](sheets/) | 每批 4 列 × 2 行，共六张定稿拼图 |
| [baseline/](baseline/) | 敲键盘基准图和两种尺寸的预览 |
| [packs/dafeiyu-meme/](packs/dafeiyu-meme/) | 无损 WebP 和场景检索索引 |
| [plugin/](plugin/) | 宿主工具、客户端渲染和资源构建脚本 |
| [installation/](installation/) | Desktop 安装包和只读校验脚本 |

完整项目可使用 Node.js 24 运行 `node gallery.mjs` 重建选图页，运行 `node plugin/build.mjs` 重建插件内嵌图片，运行 `node --test test/pack.test.mjs test/plugin.test.mjs` 校验。

## 署名与许可

场景、英文文件名和选图工具基于 [Oberitx/hajimi-meme](https://github.com/Oberitx/hajimi-meme) 改编。代码采用 [MIT 许可](LICENSE)。贴纸、基准图、拼图和内嵌图片遵循[图片使用说明](ARTWORK.md)。
