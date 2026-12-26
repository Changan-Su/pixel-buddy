# 像素小人 Pixel Buddy

**给一张角色图或一句话，Agent 就画出一个会动的像素小人。** 它站在输入框、卡片或网页的边上，循环演一小段有头有尾的剧情。

| 胖橘猫煎荷包蛋 | 小青蛙种向日葵 | 行香子堆雪人 |
|:---:|:---:|:---:|
| ![胖橘猫磕蛋、煎蛋、颠锅，再抛进嘴里](https://raw.githubusercontent.com/Changan-Su/pixel-buddy/main/examples/chef-cat.gif) | ![穿青蛙雨衣的小孩浇水，向日葵长高开花](https://raw.githubusercontent.com/Changan-Su/pixel-buddy/main/examples/frog.gif) | ![行香子用折扇施法堆雪人，再把扇子插上去当鼻子](https://raw.githubusercontent.com/Changan-Su/pixel-buddy/main/examples/xyra-snowman.gif) |

行香子堆雪人就在 Forsion 桌面版新对话的输入框上，这个技能是从做它的过程里整理出来的。胖橘猫是用这个技能做的，当时只给了一句话：「一只戴厨师帽的胖橘猫，在我网页输入框的上沿煎荷包蛋」。

## 能拿它做什么

- 给自己的网页、应用或博客加一个小吉祥物
- 把原创角色、宠物、游戏人物做成像素动画
- 做一张透明底的循环 GIF，放进文档、聊天或签名里

## 怎么用

装好后直接跟 Agent 说，有角色图就一起发过去：

> 照这张图做一个像素小人，让他坐在我网页输入框上钓鱼。

> 把我家的猫做成像素小人，追毛线球，最后把自己缠住。

Agent 会先跟你确认四件事：站在哪条边上、长什么样、演什么、什么时候出现。然后画出来，给你一个能打开看的网页。看完想改哪里就说哪里。

## 你会拿到

| 文件 | 用途 |
|---|---|
| `index.html` | 预览页：播放、暂停、逐帧拖动、1 到 3 倍大小、深浅两色 |
| `buddy.gif` | 透明底的循环动图 |
| `still.png` | 一张静止图 |
| `engine.js`、`buddy.js` | 接进自己的网页用，两个文件，不依赖别的库 |

接进网页后，用户打字时小人可以停在休息动作里；系统设了「减少动态效果」时只显示静止图；页面切到后台时自动暂停。

## 它怎么做到的

全程用代码画，不调用生图模型，也不需要 API Key。角色是一格一格的字符图，每一帧都由代码算出来，所以能反复修改，也能精确地首尾相接。技能里带了一个完整示例、绘制和动作要领，还有检查脚本：核对循环有没有接上、颜色有没有写错，并把很多帧拼成一张图，让 Agent 自己看着改。

## 使用条件

- Agent 要能读写文件、运行命令。Forsion 桌面版、Claude Code、Codex 都可以。
- 脚本需要 Node 18 或更高版本。电脑上没有 Node 时，可以借 Forsion 桌面版自带的运行环境，技能里写了用法。
- 模型最好能看图，它要靠看拼图来修改。画得好不好和所用的模型有关。
- 适合 30 像素左右高的小角色，不适合高清插画、3D 或静态头像。

## 安装

**Forsion**：在商店里搜「像素小人」安装。

**其他 Agent**：

```bash
npx skills add Changan-Su/pixel-buddy
```

## English

Give your agent a character picture or one sentence, and it draws a small animated pixel character that stands on the edge of an input box, a card or a page and plays a short looping story. Everything is drawn in code: no image model, no API key, no packages. You get a preview page, a transparent GIF, a still image and two JS files for your own site. The scripts need Node 18+; the agent needs file access and a shell, and works best with a model that can view images.

## 许可

代码和文档使用 [MIT 许可](./LICENSE)。行香子（Arioso）是 Forsion 的角色，她的形象和动图不在 MIT 许可范围内。
