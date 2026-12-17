# 中文旁白 · Agent Skill

把长稿一次性送给语音模型，遇到错误就要整段重做。这个工具按段落和句末标点分块合成，给段落留出更长停顿，再统一为单声道 24 kHz。FFmpeg 滤镜链处理均衡、压缩和响度，目标为 −16 LUFS。

在视频制作中，这套工作流曾用于 42 段旁白。这里提供 [合成脚本](scripts/speak.py)、[Skill 说明](SKILL.md) 和 [6 组预设参数](resources/voice_profiles.json)，不含当时的音色录音、转写、成片或字幕工程。各预设不自带声音，实际音色取决于授权参考录音。

### 先试分段 · Python 3.11+

```sh
python scripts/speak.py --voice V1 --text "窗外下雨了。灯还亮着。" --max-chars 7 --out demo.wav --dry-run
python -m unittest test_voice
```

`--dry-run` 只预览参数、文本与停顿，不读录音，也不生成文件。长度是合句目标，超长的无标点句子不会被硬切。

### 本地合成

安装 FFmpeg（含 ffprobe）、SoX 和适配环境的 PyTorch，再执行以下命令。请自行录制 `my.wav`，把示例转写替换成与录音完全一致的文字。首次运行需下载 Qwen3-TTS 模型；CPU 推理较慢。

```sh
python -m pip install numpy soundfile qwen-tts
python scripts/speak.py --engine local --ref my.wav --ref-text "这是我自己录制的样音。" --text "窗外下雨了。" --out demo.wav
```

默认本地推理。只有另装 `gradio_client`、选择远程引擎并明确传入 `--allow-upload` 时才允许提交录音、转写和稿件到第三方 Hugging Face Spaces。`auto` 按 VoxCPM、Qwen 云端、Qwen 本地的顺序回退；VoxCPM 最多尝试三次。远程演示接口可能限流或更改，不能保证可用。
