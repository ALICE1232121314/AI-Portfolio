# AI Portfolio · AI 应用与创意编程

![《月纱》三维角色、《夕凪》实时场景与《摇尾巴日记》动画画面](showcase.jpg)

**AI 应用开发 · Python / JavaScript / WebGL 2**

我用 Hermes Agent、Antigravity 和 Gemini 辅助开发。这里整理了 6 个项目，从把 42 段视频旁白做成可重复调用的语音工作流，到为三维角色编写 27 个视角的眼部遮挡测试。

[语音合成与重试](voice-skill/scripts/speak.py)　·　[资讯去重测试](daily-intel/test_fetch.py)　·　[动画分镜](tail-diary/storyboard.jpg)　·　[River Note 界面](river-note/preview.jpg)

## 项目索引

| 项目 | 解决的问题 | 可核对的结果 |
| :-- | :-- | :-- |
| [中文旁白 Agent Skill](voice-skill/) | 长稿分段、模型切换、语音拼接与响度统一 | 6 组预设参数；[离线测试](voice-skill/test_voice.py) |
| [Daily Intel](daily-intel/) | 聚合 11 个来源，同一天反复运行不重复入库 | [解析与去重](daily-intel/fetch_intel.py) · 一次运行收录 68 条不同链接 |
| [月纱 / 夕凪](interactive-3d/) | 控制角色遮挡，让室内场景支持漫游与天气切换 | [27 个视角的遮挡记录](interactive-3d/moonveil/evidence/eye-masks.json) · [碰撞测试](interactive-3d/evening-lake/walk.test.mjs) |
| [摇尾巴日记](tail-diary/) | 按帧调度角色、道具和机位，缩短重渲染范围 | [39 个镜头](tail-diary/cuts.json) · 首集从 88 秒剪到 64 秒 |
| [金融时间序列实验](finance-lab/) | 分开检验同期归因和下一时段预测，防止混淆 | [五种模型的五折评估](finance-lab/results/ant_ml_cv_benchmark.csv) |
| [River Note](river-note/) | 让悬浮速记在需要输入时才获取键盘焦点 | [Android 原生服务](river-note/native/main/java/com/rivernote/app/FloatingWindowService.java) · [Web 界面](river-note/www/) |

## 快速试用

下载仓库后，直接用浏览器打开 `river-note/www/index.html`。点击右下角的加号，写一条笔记，保存后刷新，检查内容是否仍在。系统悬浮窗需要 Android 真机授权。

只装了 Python 也能试旁白分段，不需要录音、模型或联网：

```sh
python voice-skill/scripts/speak.py --voice V6 --text "天暗下来了。窗边的灯亮了。" --max-chars 8 --out demo.wav --dry-run
```

各目录的 README 写明依赖、复现方式和未提供的素材。仓库不含私人录音、个人笔记、原始行情、课程提交件、模型权重或签名文件。
