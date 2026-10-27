# SentenceDock 正式锁定品牌图标 / V0.3.10

用户提供并确认的 PNG 是本目录唯一正式来源。保留原文件 `sd-approved-source.png`（1254×1254），SHA-256 `662022dab69344bf021934a46c3fd0523bef00c9ddd8c461082ebc98c3d1988a`。历史 A/B/C 候选不删除、不改写，也不再作为正式品牌引用。

## 工程处理

`node scripts/build_brand_icons.mjs` 使用已安装的 sharp 0.35.5，不新增依赖。仅将 alpha≤8/255 的低透明度像素置为 RGBA=0，去掉圆角外围白色/杂色噪点；91,660 个非零低透明度像素被清理，1,259,507 个其余像素逐像素完全保留。无裁剪、重绘、换色、材质重生成。原图主体自身 alpha252–253，特意不强制改成不透明。正式缩放用 alpha-aware Lanczos3，不增加圆角或容器裁切。

`sd-cleaned-source.png` 是保真清洁中间源；`processing.json` 记录尺寸、规则与每份导出摘要。正式文件在 `public/brand/`，覆盖1024、512、256、192、180、128、64、48、32、16px。16/32没有另画轮廓，保留同一SD结构，细小材质自然弱化。

`public/favicon.ico` 含16/32/48 PNG帧；`public/apple-touch-icon.png`为180px且展平到锁定米白，避免iOS透明角背景不确定；manifest的192/512PNG用途为any，不冒充maskable。没有新增Service Worker或承诺完整离线安装能力。

## 接入与验收

正式导航、空词卡提示、favicon、Apple Touch和manifest已接入。用户最终决定：#163E42/#D28D70/#F2E9DD仅用于锁定图标。网页保持V0.3.9.2的墨绿＋米白主题与原Token，不扩展为全站配色。品牌CSS仅处理PNG尺寸、透明容器及对齐。manifest的页面启动背景与theme-color遵循既有网页主题；图标文件自身颜色不变。

真实隔离Chrome截图：`docs/screenshots/v0310/brand-sizes-light.png`、`brand-sizes-dark.png`、`brand-reader-{1440,1100,768,390,320}.png`。深浅底与原件对照经过视觉检查，无可见黑边或容器切角；16px以SD剪影为主，不宣称皮革细节可辨。浏览器资源返回200、manifest路径、像素保真测试通过。无头环境未验证macOS Finder/Dock、原生浏览器标签栏或已安装Web App系统界面；不能用网页情境图冒充系统验收。

## 来源与权利

图像由用户提供并明确指定在SentenceDock正式使用；本任务没有从商业图库、其他App或旧候选提取图形，没有重新生成图像。该记录是项目内来源追溯，不是商标或第三方权利的法律认证。不擅自改变全项目代码或词典数据许可证。
