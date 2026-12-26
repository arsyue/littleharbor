# Wordbound · 词境奇旅

[进入游戏](https://arsyue.github.io/littleharbor/wordbound/)　·　[在手机上扫码打开](https://arsyue.github.io/littleharbor/wordbound/phone.svg)　·　[Wordbound-Blender.zip](./studio/Wordbound-Blender.zip)

一款以听读推理、场景探索和英语拼写为核心的单人 3D 解谜游戏。三条路线各有六章、十八个主线词和六个隐藏词。每一章都能单独回访。

## 选择剧情

| 路线 | 建议起点 | 章节顺序 |
| --- | --- | --- |
| [雾港来信](https://arsyue.github.io/littleharbor/wordbound/?route=harbor) | 初中，A1–A2 | 午夜邮局、风车溪谷、潮汐码头、海鸥夜市、潮声岩洞、守灯人的夜晚 |
| [雪岭观星台](https://arsyue.github.io/littleharbor/wordbound/?route=ridge) | 高中，B1–B2 | 消失的星图、雪线温室、悬空索道、极光风台、失准的钟楼、星轨穹顶 |
| [深海回声](https://arsyue.github.io/littleharbor/wordbound/?route=ocean) | 大学与雅思备考，B2–C1 | 深潜气闸、应急动力舱、回声峡谷、荧光珊瑚林、热泉裂谷、蓝鲸档案库 |

难度是按内容设计的教学建议。不同学生对物理、天文和海洋主题词的熟悉程度会有差异。

## 三篇可以直接进入的特别篇

| 路线 | 可往返的地点 | 目标 |
| --- | --- | --- |
| [河灯邮差](https://arsyue.github.io/littleharbor/wordbound/?route=harbor&mode=voyage) | 星桥渡口、折纸铺、钟表铺 | 为岛上的孩子送信，让小船亮起河灯 |
| [追风计划](https://arsyue.github.io/littleharbor/wordbound/?route=ridge&mode=voyage) | 雪脊放飞场、山腰工坊、云海气象屋 | 装配气象球，根据风力和方向确定放飞时机 |
| [洄游之约](https://arsyue.github.io/littleharbor/wordbound/?route=ocean&mode=voyage) | 静湾救护站、海草调查区、水声实验舱 | 比对两条追踪记录，决定海龟的放归路线 |

每篇有八个新词和三名角色。点击角色，听完问题后选择一句合适的回应。读过手记，再去调查场景物件。点下方地名可以自由往返，两地各有一件对方需要的材料。交付后完成制作，把两件成品带回起点。最后一题可随时翻查三份手记。特别篇词册里有重拼、听写和易错词复习。可在同一浏览器里保留特别篇和主线进度。

## 开始玩

- 手机横放。点地面行走，点物件自动走近，拖动旋转，双指缩放。点击右上方全屏图标可向浏览器请求全屏和锁定横屏。
- 电脑可用鼠标，或者用 WASD 和方向键走动、E 调查、B 开背包、M 看地图、R 听电台、Esc 关闭面板。拼写支持实体键盘和游戏内键盘。
- 每章先探索两个带放大镜的物件。听英文或阅读描述，拼出道具名称。点齿轮，读懂先后顺序，使用两件道具，再拼出动作。电台和信件各给一部分线索，最后要根据二者操作机关。
- 拼写时可以查看线索、首字母和完整拼写。听力支持重播、0.75 倍速、英文原文与中文提示。音频由 Kokoro 合成，使用三种英语声音。音频文件由游戏站点直接提供。
- 找到场景中的金色星光信封，解出隐藏词。在本章收集四词后，可从背包进入「伙伴寻词」，在全新语境中找到四块英文词牌。每条路线分别有海鸥、机械猫头鹰或小鳐鱼同行，完成 1、3、6 个不同章节的挑战会改变伙伴造型。
- 词册支持重拼、错词巩固和听写。主界面左上角的指南针可以切换三个档案。每个档案有独立的三线进度。存档使用当前浏览器的 localStorage。不同设备不会互相同步，清除站点数据会清除进度。
- 课堂使用时，点击首页右上角的二维码，选择难度。学生扫描后进入选定路线。可请学生先复述电台中的限制条件，再用信件里的细节排除干扰项。一个小组可以分工调查、听记、拼写、说明理由。

## 画面与构建

实时游戏使用 Three.js 0.180.0，在不支持 WebGL 2 时有软件绘制模式。封面和入场图用同一份几何数据在 Blender 4.3.0 Cycles 渲染。工程压缩包内有三座主题岛、十八个主线章节和九个特别篇地点的 .blend 文件。网页不会请求这些工程文件。

- 游戏目录为 site。quests.js 保存可扩展的剧情、目标词、释义、可接受变体和机关逻辑。state.js 保存路线、背包和解锁规则。trail.js 保存扩展语境，world.js 构造三维场景。voyages.js 保存特别篇故事，places.js 构建场景，travel.js 管理任务条件与存档。path.js 处理障碍，engine.js 负责游玩时的交互与渲染。
- 云端工作分支为 wordbound-studio。wordbound-studio.yml 生成 Blender 工程、图片和音频。修改场景时先标记 [studio] 提交以等待素材收集完成。只补充语音可同时标记 [voice]，已有文本和参数均未变的录音会重用。
- wordbound-qa.yml 自动测试场景、寻路、词汇、线索门槛、触屏输入、伙伴寻词、存档、横竖屏切换、二维码和 Blender 压缩包。测试点在 qa，截图和最近一次全程测试报告放在 review。
- 发布时，仓库的 Pages 流程先构建原先的 Little Harbor，再用 tools/build.mjs 把本游戏独立写进 public/wordbound。原游戏的入口、加载清单和存档键保持独立。qa/live.mjs 在部署后访问主线和特别篇的六个公开入口。qa/classroom.mjs 独立复测公开站点的三条主线首章和三篇特别篇。
- 补充章节时沿用已有的章节 ID，在各条路线末尾添加记录。同步更新 SPECIAL、transitions、trails、场景布局、物件模型和行走限制，完成云端录音、渲染和全程测试后再发布。

[Three.js](https://github.com/mrdoob/three.js) 使用 MIT 许可，发布包内保留许可文本。[Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) 的预生成语音在云端生成。语音模型、Blender、开发工具与测试截图均不打包进网页。
