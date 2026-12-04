# 图片生成说明

使用 **imagegen 技能的内置 image_gen 工具**。没有用 Python 绘图。项目引用本地 WebP，不使用远程图片热链接。

- 横幅：`public/assets/hero.webp`
- 100 张商品图：`public/assets/products/*.webp`，包括 9 张替换图和 20 张家具新品图。
- 商品名称和图片映射：`src/catalog.js`

## 共用提示词

Photorealistic studio product photography, soft daylight, plain warm off-white backdrop. Complete object centered in its own cell with generous blank margin. No logos, brands, labels, lettering, watermark or visible grid. Exactly four columns by four rows in the specified row-major product order. Each sheet is cropped to individual ecommerce photos and converted to WebP with Sharp.

已查看原图确认商品顺序。收纳组最后一行更高，`scripts/prepare-images.mjs` 按实际原图调整行边界以避免相邻商品串入。照片是演示图，不构成真实商品数量、材质或安全认证的证据。

## 商品提示词顺序

- bedding：cream four-piece bedding, sage four-piece bedding, oak bedside table, round storage ottoman, clear lidded box, woven basket, cream tufted mat, charcoal mat, ivory quilt, sage quilt, pillow pair, bolster pillow, cream fitted sheet, terracotta fitted sheet, beige slippers, gray slippers。
- organization：bamboo five-tier shoe rack, white three-tier rolling utility cart, oak entryway storage bench, black metal coat tree, woven laundry basket, fabric hamper, oak box, divided organizer, zipped bag, vacuum bags, wood hangers, black hangers, clear garment cover, fabric garment cover, oak tissue box, ceramic tissue box。
- decor：ceramic vase, amber vase, wood ornament, ceramic arch, reed diffuser, aroma burner, table lamp, floor lamp, wall light, clock, oval mirror, candlestick, sculpture, wind chime, blue decorative bowl, glass vessel。
- kitchen：cream dinnerware, blue dinnerware, cup and saucer, glass cups, woven placemats, linen placemats, cream tablecloth, sage tablecloth, cork trivets, silicone pads, wood fruit bowl, ceramic fruit bowl, glass spice jars, ceramic jars, wood kitchen rack, metal kitchen rack。
- bathroom：white shower curtain, sage curtain, beige mat, gray mat, brass shower caddy, black pedal waste bin, bamboo bathtub tray, wall shelf, bamboo three-tier shelf, corner shelf, toothbrush holder, divided organizer, amber soap dispenser, soap dish, wood tray, clear organizer。

## 2026-12-04 替换图

9 款新商品各自使用内置 image_gen 单独生成，保存为 `public/assets/products/{新商品编号}.webp`。编号映射见 `src/catalog.js` 的 `replacedProductIds`。原来的 9 张图片已删除；旧图裁切脚本会跳过这些编号。

共用提示词：Use case: product-mockup. Single ecommerce product photograph: [product specification below]. Complete product centered with generous blank margins, three-quarter front view. Plain solid warm off-white studio backdrop, soft natural daylight, realistic materials and proportions. Only this single product, empty shelves and surfaces. No people, textiles, other products, text, labels, logos, watermark or graphic gradients. Square composition.

商品规格提示词：oak bedside table with one drawer and open lower shelf (18 × 14 × 22 in); round cream upholstered storage ottoman (16 in diameter × 17 in); bamboo five-tier shoe rack (28 × 10 × 35 in); white steel three-tier utility cart with caster wheels (17 × 12 × 30 in); oak shoe bench with cream seat and lower shelf (32 × 12 × 18 in); black metal coat tree with six hooks (67 in); brass rectangular shower caddy (12 × 5 × 3 in); black pedal waste bin with closed lid (5 L, 8 × 8 × 12 in); bamboo bathtub bridge tray (28 × 8 in).

四件套补充图提示词：two square product photographs side by side, cream on left and sage on right; each bed has exactly two pillows, one duvet cover and one flat sheet; full framing, neutral oak bed, blank off-white background, no text, logo, tag or watermark。

## 横幅提示词

Photorealistic wide 2:1 editorial home furnishings photograph. Warm ivory wall and light oak floor; cream sofa, sage cushion, cream throw, oval oak coffee table and ceramic vase with green branches on the right half. Left half is empty wall and floor with generous negative space for website text. Soft natural daylight, cozy modern room, tactile materials. No people, logos, brands, lettering, watermark, gradient or graphic overlays.

## 20 款家具新品

每件家具使用内置 imagegen 单独生成，最终文件为 `public/assets/products/furniture-*.webp`。商品信息和对应的具体生成描述保存在 `src/furniture.js`。

共用提示词：Use case: product-mockup. One standalone ecommerce furniture photograph of [subject]. Complete furniture centered and fully visible with 15 percent blank margins, three-quarter front view. Plain warm off-white solid studio backdrop and floor, soft realistic daylight, accurate construction and tactile materials. Square composition. Only the specified furniture, with empty surfaces and shelves. No room scene, other products, props, people, decorative throws, towels, brands, lettering, labels, logos, watermarks or graphic gradients.

具体主题分别为：灰色软包大床架（不含床垫）、五抽斗柜、奶油色休闲椅、双抽书桌、双门储物柜、六格书柜、玄关长条桌、翻盖储物箱、圆形茶几、双件套嵌套边桌、电视柜、五层展示架、四人餐桌（仅桌）、双把软包餐椅、厨房岛台推车、餐边柜、浴室洗手柜柜体（不含台盆台面）、浴室高柜、竹制浴室凳和壁挂浴室柜。

新增商品初始价格为 $129–$449，均在要求的 $100–$500 内。所有图片需要保持独立、无文字、无品牌；图片用于展示，不是实物规格认证。

## 高价位花瓶升级

原有两款 $49/$39 花瓶替换为 $219 的大型褶纹陶瓷落地花瓶和 $249 的烟熏琥珀艺术玻璃花瓶。使用新编号和独立生成图，避免浏览器仍显示旧图，也避免旧购物车直接变成更高价商品。

使用内置 imagegen 单独生成两张图片，最终路径：`public/assets/products/sculptural-fluted-floor-vase.webp`、`public/assets/products/smoked-amber-art-glass-vase.webp`。

提示词一：A single large sculptural ceramic floor vase, warm ivory matte finish, 24 inches tall, elongated oval silhouette with deeply folded organic vertical pleats twisting gently around the body, subtly asymmetrical narrow opening. A substantial contemporary architectural statement piece. Empty, no flowers.

提示词二：A single large smoked amber art glass vase, 16 inches tall, thick translucent amber-brown glass, asymmetric rounded body, flowing wave-shaped flared rim, broad vertical fluting with realistic light refraction and a substantial solid glass base. Empty, no flowers.

共用条件：one complete centered product, generous margins, plain solid warm off-white studio backdrop, photorealistic materials, soft natural side lighting, three-quarter front view, square image. No other objects, people, plinths, room setting, text, labels, logos, brands, watermarks or graphic gradients.
