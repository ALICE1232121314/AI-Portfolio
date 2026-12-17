# River Note · 不离开当前应用就能记笔记

<img src="preview.jpg" alt="River Note 启动画面与笔记列表，内容为演示笔记" width="620">

普通网页能实现页面内浮球，但不能跨应用。这里用 Capacitor 接入 Android 原生服务。手动开启悬浮窗后，侧边浮球不占用输入焦点。展开面板时，正文输入框会自动获取焦点并唤起软键盘，保存后把操作交回原应用。

### 直接体验界面

浏览器打开 `www/index.html`，点击右下角浮球新建笔记，保存后刷新，试试主题切换、分类和搜索。也可以在本目录执行 `python -m http.server 8000 --bind 127.0.0.1 --directory www` 后访问 `http://127.0.0.1:8000/`。Web 端使用浏览器本地存储，不能在其他应用上方显示。

### Android 源码

- [悬浮窗与输入焦点](native/main/java/com/rivernote/app/FloatingWindowService.java)
- [Capacitor 桥接](native/main/java/com/rivernote/app/NoteBridgePlugin.java)
- [本地存储](native/main/java/com/rivernote/app/NoteStorageHelper.java)

这里保留前端和原生改动，不附带 APK、签名、个人笔记或生成的 Gradle 工程。在新副本中安装 Node.js、JDK 17、Android Studio 和对应 SDK 后，按下面顺序生成 Capacitor 6 工程并合入原生文件。最后一步的 `python` 使用 Python 3.11+。

```sh
npm ci
npx cap add android
python -c "import shutil; shutil.copytree('native/main', 'android/app/src/main', dirs_exist_ok=True)"
npx cap sync android
npx cap open android
```

在 Android Studio 中选择测试设备构建。跨应用浮球需本人在系统设置中授予“显示在其他应用上层”权限，不授权仍可使用应用内笔记。笔记没有额外加密，不适合存放密码、令牌或高敏感数据。
