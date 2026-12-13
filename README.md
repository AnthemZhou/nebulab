# NEBULAB

[**Free Blender files & tutorials / 下载工程，观看教程**](https://anthemzhou.github.io/nebulab/)

## Sabzeruz Festival · 花神诞祭

![Blender scene with a cluster of white flowers on a green background](assets/cover.jpg)

A four-part Blender study by Anthem Zhou (一周不剩). Explore procedural modeling,
petal patterns, animation and compositing in EEVEE. The lessons are in Mandarin.
Both the project page and the download notes are available in English and Chinese.

The four-second loop starts on frame 160 of `Original.blend`. It uses EEVEE
renders of frames 100–249 at 30 fps with the original camera, materials,
lighting and compositor. A one-second overlap matches the flowers’ motion
while the particles keep drifting forward.
The site serves the 2560 × 1440 render on larger displays and a 1920 × 1080
encode of the same frames on small screens.

[Download all four projects](https://github.com/AnthemZhou/nebulab/releases/download/sabzeruz-v1.0.0/Sabzeruz-Festival.zip) · [Individual downloads](https://anthemzhou.github.io/nebulab/#files) · [Tutorials](https://anthemzhou.github.io/nebulab/#tutorials)

Extract the entire archive and leave the shared `Textures` folder beside the four
`.blend` files. Open `Study.blend` for a cleaner node layout, or `Original.blend` to
see the scene in the preview. Tested with Blender 5.1.2. The optional
[Node Console](https://github.com/AnthemZhou/Node_Console) add-on speeds up searches.

请完整解压，保留与工程同级的 `Textures` 文件夹。学习节点推荐先看
`Study.blend`，对照成片请打开 `Original.blend`。本系列共四集中文教程，
涵盖几何节点建模、程序化材质、动画与合成。

首页这段动画是我用 `Original.blend` 里的 EEVEE 场景渲的。
首页每 4 秒循环一次。想对照第一帧看，可以把工程的时间轴拖到第 160 帧。

## Node Console · 节点搜索插件

[Try the six-language demo](https://anthemzhou.github.io/nebulab/#node-console) · [试试多语言搜索](https://anthemzhou.github.io/nebulab/?lang=zh#node-console) · [Latest release / 最新版](https://github.com/AnthemZhou/Node_Console/releases/latest)

Press Shift + A in a Blender node editor. Search in English alone or alongside
Chinese, Japanese, Korean, Russian or Spanish. The interactive web demo uses
127 node names from the Shader and Geometry Nodes editors in Blender 5.1.2. Search for `ins` or `color`
to compare category colors. Right-click or tap Color Ramp and choose Add
Favorite to see it move up. Choose Add Shortcut and clear the search to see
your shortcuts. Demo changes last until the page reloads. The add-on has its own [GPL license](https://github.com/AnthemZhou/Node_Console/blob/main/LICENSE).

我在教程里用的是自己做的 Node Console。装好后，在节点编辑器里按 Shift + A 就能搜。
英文可以单独用，也可以搭配中文、日语、韩语、俄语或西班牙语。网页里选了 127 个节点，
搜 `ins` 或 `color` 就能看到不同的分类颜色。右键点「颜色渐变」，选「添加收藏」，看看顺序怎么变。
手机上点一下就能打开菜单。选「添加快捷节点」后，清空搜索框就能找到它。
网页里的操作刷新后会重置，不影响 Blender。不装插件也能跟着教程做。

[Watch Snippet Nodes](https://anthemzhou.github.io/nebulab/#snippet-nodes) · [看组合点演示](https://anthemzhou.github.io/nebulab/?lang=zh#snippet-nodes)

The Beads example shows how to save four geometry nodes and reuse their three links in another project. Select the nodes, press Ctrl + Shift + G (Cmd + Shift + G on Mac), then name the snippet and choose a category. In the new project, press Shift + A and then the backtick key above Tab. Search for Beads and press Enter.

我把这 4 个几何节点存成了一个叫 Beads 的组合点。框选节点后，按 Ctrl + Shift + G（Mac 上按 Cmd + Shift + G），起个名字，选好类目。换个工程后，在几何节点编辑器里按 Shift + A，再按 Tab 上方的反引号键，搜 Beads，按回车就能把节点和里面的 3 条连线一起调出来。

## NEBULAB Soft Key 01 · 6K HDR

[Download the light, source and MIT license / 单独下载环境光、生成器和许可](https://github.com/AnthemZhou/nebulab/releases/download/sabzeruz-v1.0.0/NEBULAB-Soft-Key-01.zip)

Three scenes use one procedural 6000 × 3000 Radiance HDR. It is in the full
ZIP's `Textures` folder and packed into each standalone scene. You can reuse
the light or [generate a new one](lighting/soft_key.py) at another angle.

三份场景使用同一张程序化生成的 6K 棚拍环境光。完整包中的贴图位于
`Textures`，三个单独下载的场景均已内嵌贴图。节点组工程无需外部贴图。

## Usage · 使用范围

The [MIT License](LICENSE-MIT.txt) applies to the author's original node groups
and technical implementation, Soft Key 01 and its generator. Other textures, game-related art,
third-party assets, videos and branding are outside that grant. See
[usage and credits](USAGE.txt) before sharing or using the files commercially.

MIT 许可适用于原创节点、工程技术实现、Soft Key 01 及其生成器。其他贴图、游戏相关美术、第三方素材、
视频与品牌标识不在该授权范围内。商用或分发前请阅读[使用说明](USAGE.txt)。

Unofficial fan project. No affiliation with or endorsement by HoYoverse.

[Instagram](https://www.instagram.com/anthemzhou/) · [X](https://x.com/Anthem_Zhou)
