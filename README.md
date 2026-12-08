# Noël · Dreamy Magical Christmas Tree

一个可运行的 Three.js / WebGL 粒子圣诞树。深蓝夜幕、暖白树体、香槟金螺旋光带、粒子五角星，以及缓慢飘落的雪花。没有使用图片、树模型或外部音频。

## 运行

需要 Node.js 20.19+（推荐 Node.js 22 或 24）。

```sh
npm install
npm run dev
```

打开终端显示的本地地址。生产构建与预览：

```sh
npm run build
npm run preview
```

## 发布到 GitHub Pages

项目已包含 `.github/workflows/deploy.yml`，推送到仓库的 `main` 分支会自动测试、构建并发布。

首次发布需要在 GitHub 仓库的 **Settings → Pages → Source** 选择 **GitHub Actions**。部署成功后，通过 `https://你的用户名.github.io/仓库名/` 即可访问，手机无需安装任何应用，也无需连接开发电脑所在的 Wi-Fi。

Vite 使用相对资源路径，兼容 GitHub Pages 的仓库子目录地址。公开仓库可使用免费的 GitHub Pages。

## 交互

- 拖动旋转，滚轮或双指缩放；触屏支持单指旋转。
- 画布获得键盘焦点时，可用方向键旋转、加减号缩放、空格暂停或继续。
- **重播这份魔法**：重新播放约 12 秒的粒子聚合。
- **暂停 / 继续**：冻结、继续粒子、雪花和自动镜头；画布获得焦点时也可按空格。
- **飘雪**：开启或关闭雪花。
- **氛围**：调节星光亮度，开关自动环绕。
- 右上角可开启原创合成冬夜音景，或进入全屏。
- 尊重系统“减少动态效果”偏好，初始显示成型树并暂停；可主动重播。

## 参数与结构

主要参数集中于 `src/config.js`，可调整粒子数量、树高/树宽、随机种子、旋转速度、光带速度、镜头、Bloom 与像素比上限。默认共 **12,470** 个点，其中树体 7,400 个。

| 文件 | 职责 |
| --- | --- |
| `tree-shape.js` | 可复现的树体、光带、装饰球、五角星与环境粒子生成 |
| `shaders.js` | GPU 缓动聚合、螺旋、轻微漂浮、闪烁、飘雪及程序化光晕 |
| `scene.js` | PerspectiveCamera、OrbitControls、BufferGeometry、EffectComposer、UnrealBloomPass、生命周期 |
| `timeline.js` | 按时间推进的暂停、重播与聚合进度 |
| `audio.js` | 通过用户点击启用的 Web Audio 原创轻柔音景 |
| `main.js` / `style.css` | 界面、交互和响应式布局 |

粒子通过一套 BufferGeometry + ShaderMaterial 绘制，动画只更新少量 uniform，不逐帧上传粒子坐标。Bloom 的渲染像素比单独限幅；不可见页面停止渲染。自定义 Shader 生成点光斑，底部光晕与星芒也由程序生成。界面字体通过 Google Fonts 渐进加载，离线时自动使用系统字体；场景本身无需外部素材。

```sh
npm test
```

测试检查锥形边界、内外层空间分布、五角星顶点、错峰聚合、暂停与重播。浏览器需要支持 WebGL 2（现代 Chrome、Edge、Firefox、Safari）。
