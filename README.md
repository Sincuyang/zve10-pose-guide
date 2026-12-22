# 姿势线稿 · ZVE10（手机网页版）

一个**离线可用**的手机网页 App（PWA）：在手机上浏览 ZV-E10 人像姿势线稿，不再依赖相机里又卡又难点的浮层。

## 它有什么

- **286 张**人像姿势线稿（480×640，透明背景琥珀色线条，深色主题）
- 分类：特写 3 · 双人 2 · 半身 5 · 坐姿 3 · 全身 109 · 自定义 164
- **搜索**：支持名称 / 角度 / 编号（如 `2000`）
- **收藏**（存本地浏览器 localStorage）
- **全屏查看**：左右滑动 / 按钮切换，镜像翻转，屏幕常亮（Wake Lock）
- **PWA**：可“添加到主屏幕”，离线缓存，打开后无需网络
- 无账号、无追踪、纯静态（HTML/CSS/JS）

## 手机上怎么用

1. 浏览器打开：`https://sincuyang.github.io/zve10-pose-guide/`
2. Android Chrome：右上角 ⋮ → **添加到主屏幕**（或「安装应用」）
   iOS Safari：分享 ‣ → **添加到主屏幕**
3. 首次打开联网后会缓存全部图片；之后离线可用。

## 数据来源

线稿来自 [ZVP-Share](https://nolan2628.github.io/ZVP-Share/) 的「全部精选姿势合集」+「糖水片美姿3」包：

- 作者：`nolan2628`、`bigcat-Pixel`
- 许可：**CC0-1.0**

本网页为其非官方查看器，仅作个人拍摄参考。原项目：[nolan2628/ZVE10-Plugin](https://github.com/nolan2628/ZVE10-Plugin)

## 开发

纯静态站点，无构建步骤：

```
index.html   页面结构
style.css    深色主题样式（手机优先）
app.js       搜索/筛选/查看器/收藏/滑动/Wake Lock
data.js      286 条姿势元数据（window.POSES）
img/         p000.png … p285.png 线稿
sw.js        Service Worker（离线缓存全部资源）
manifest.webmanifest  PWA 清单
```
