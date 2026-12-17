# 摇尾巴日记 · 全部借给你

![大黄担心主人，跑去找东西，再把暖意送回来](storyboard.jpg)

第一集从 88 秒重剪为 64 秒。用 [镜头表](cuts.json) 管理 39 个镜头和 6 个机位，把角色动作、道具和转场拆开。预览按秒抽帧；正式渲染以帧为单位，缓存分段视频后再拼接。

### 快速看画面

```sh
npm ci
node film.js proof 13 10 37 59
```

使用 Node.js 20+。四张预览帧输出到 `build/V2/proof/`，帧号按 60 fps 计算。角色绘制在 [`dahuang.js`](dahuang.js)，调度和镜头衔接见 [`story.js`](story.js) 与 [`edit.js`](edit.js)。

### 生成无声版 · Python 3.11+ / FFmpeg / ffprobe

```sh
python -m pip install -r requirements.txt
python -m unittest test_fix test_v2
python build.py video
```

前两种预览与无声渲染都不需要原声。无声成片写入 `build/V2/silent.mp4`，为 1080 × 1920、60 fps；完整渲染会占用较多时间和磁盘空间。

[`sound.py`](sound.py) 保留音效、混音和重剪逻辑供阅读。`audio`、`mux`、`check` 和全量构建依赖原工程的 88 秒立体声音乐、授权对白等文件，仓库未分发这些音轨。
