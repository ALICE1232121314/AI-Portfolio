# 月纱 / 夕凪 · 浏览器中的三维作品

![月纱与夕凪，右侧为同一作品集中的动画](../showcase.jpg)

两份独立工程。构建后用支持 WebGL 2 的 Chrome 或 Edge 打开生成的 HTML；`viewer.html` 与 `view.html` 是模板，不能直接预览。下面从本目录开始，每个代码块独立执行。

### 月纱 · 角色转台

Python 参数化生成角色网格，着色器处理发影、描边和眼部细节。拖动旋转，滚轮缩放，双击切换全身与面部。静态模型不包含动画绑定。

```sh
cd moonveil
python -m pip install numpy pillow
python src/pack.py
python -m unittest discover -s tests
npm ci --prefix qa
node tests/test_qa.cjs
node qa/geometry.cjs
node qa/masks.cjs
```

打开 `dist/Moonveil-360-V2.html`。前两条 Python 命令即可生成网页；额外检查需要 Node.js 及 Chrome，非默认安装位置请设置 `CHROME`。若需在 Blender 5.3 中重建，可先 `node qa/bake.cjs`，再 `blender -b --factory-startup --python-exit-code 1 -P src/blender_source.py`。

[抽样记录](moonveil/evidence/eye-masks.json) 比较是否启用头发与描边时的瞳孔、虹膜与眼角像素。27 个视角覆盖水平 ±20°、俯仰 −10° / 0° / +10°。该结果只适用于指定静态姿态与采样范围。

### 夕凪 · 湖畔房间

```sh
cd evening-lake
npm ci
node walk.test.mjs
node bundle.mjs
```

打开 `夕凪-实时漫游.html`，在房间里移动并切换时间、天气和灯光。远处湖山为程序化景片，不是可进入的地图。时间和天气均为模拟值。

[`walk.mjs`](evening-lake/walk.mjs) 管理碰撞与太阳位置；[`cel.mjs`](evening-lake/cel.mjs) 管理着色；[`weather.mjs`](evening-lake/weather.mjs) 负责雨雪和水滴。打包使用导出的 `flat.gz` 网格和 `coast.webp` 远景，不需要 Blender 源文件。可用 Python、NumPy 和 Pillow 运行 `python check_geo.py`、`python shore_test.py`。
