# 水印相机 App

基于 **Uni-app + Vue 3** 开发的跨平台（iOS/Android）水印相机应用。

---

## 🚀 快速启动

### 方式一：HBuilderX（推荐）

1. 打开 [HBuilderX](https://www.dcloud.io/hbuilderx.html)
2. 菜单 → 文件 → 导入 → 从本地目录导入
3. 选择此项目根目录
4. 运行 → 运行到手机或模拟器

### 方式二：CLI

```bash
# 安装依赖
npm install

# 运行到 H5（调试用）
npm run dev:h5

# 打包 App
npm run build:app
```

---

## 📁 项目结构

```
├── pages/
│   ├── camera/         # 相机主页（核心功能）
│   ├── album/          # 相册页
│   ├── watermarks/     # 水印模板库
│   ├── settings/       # 设置页
│   ├── location/       # 位置搜索页
│   ├── preview/        # 图片预览与编辑
│   └── login/          # 登录页
├── components/
│   ├── common/
│   │   ├── NavBar.vue   # 自定义导航栏
│   │   └── TabBar.vue   # 底部 Tab 栏
│   ├── WatermarkEditor.vue  # 水印编辑面板
│   └── FilterBar.vue        # 滤镜选择栏
├── store/
│   ├── settings.js     # 设置状态
│   ├── watermarks.js   # 水印模板状态
│   └── photos.js       # 照片列表状态
├── utils/
│   ├── canvas.js       # Canvas 绘制工具
│   ├── location.js     # 位置服务封装
│   └── storage.js      # 本地存储工具
├── static/             # 静态资源（图标、Logo）
├── uni.scss            # 全局 SCSS 变量
├── pages.json          # 页面路由配置
└── manifest.json       # 应用配置
```

---

## 🔑 配置说明

### 1. 腾讯地图 Key

打开 `utils/location.js`，将第 8 行替换为你的 Key：

```js
const TENCENT_MAP_KEY = 'YOUR_TENCENT_MAP_KEY'
```

申请地址：https://lbs.qq.com/

在 `manifest.json` 中同步配置：

```json
"sdkConfigs": {
  "maps": {
    "qqmap": { "key": "YOUR_TENCENT_MAP_KEY" }
  }
}
```

### 2. 相机权限

已在 `manifest.json` 中配置了 Android/iOS 必要权限，打包时会自动申请。

### 3. 添加 Logo 水印

将 Logo 图片（PNG透明背景，200x60px）放置到 `static/logo.png`，
并在 `utils/canvas.js` 的 `drawWatermark` 函数中启用 Logo 绘制逻辑。

---

## 📦 预置水印模板

| 模板名称 | 适用场景 | 字段 |
|--------|--------|------|
| 经典时间地点 | 通用 | 地点、时间、备注 |
| 考勤打卡 | 工作打卡 | 姓名、公司、打卡类型、地点、时间 |
| 工程记录 | 施工现场 | 项目名称、施工内容、地点、时间、天气、记录人 |
| 物业巡查 | 物业管理 | 巡查区域、内容、结果、巡查人、地点、时间 |
| 简约水印 | 日常使用 | 地点、时间 |
| 快递签收 | 生活场景 | 快递单号、公司、签收结果、地点、时间 |

---

## 🎨 设计规范

| 变量 | 值 |
|-----|---|
| 主色调 | `#2A6DFF` |
| 辅色 | `#FFA726` |
| 背景色 | `#F5F7FA` |
| 卡片背景 | `#FFFFFF` |
| 主文字 | `#1F2937` |
| 次文字 | `#6B7280` |

---

## ⚠️ 注意事项

1. **地图 API Key**：未配置真实 Key 时，位置搜索会返回模拟数据
2. **相机权限**：需在真机上测试，模拟器可能无法调用相机
3. **Canvas 合成**：图片合成在低端设备上可能较慢，已做防抖优化
4. **兼容性**：已处理 iOS/Android 安全区域（刘海屏/全面屏）

---

## 🧩 技术依赖

- `uni-app` 3.x
- `vue` 3.x
- `pinia` 2.x
- `sass` (SCSS 样式)
