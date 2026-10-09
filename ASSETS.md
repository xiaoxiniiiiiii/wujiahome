# 图片生成说明

使用 **imagegen 技能的内置 image_gen 工具**。没有用 Python 绘图。项目引用本地 WebP，不使用远程图片热链接。

- 横幅：`public/assets/hero.webp`
- 80 张商品图：`public/assets/products/{category}-{1..16}.webp`
- 商品名称和图片映射：`src/catalog.js`

## 共用提示词

Photorealistic studio product photography, soft daylight, plain warm off-white backdrop. Complete object centered in its own cell with generous blank margin. No logos, brands, labels, lettering, watermark or visible grid. Exactly four columns by four rows in the specified row-major product order. Each sheet is cropped to individual ecommerce photos and converted to WebP with Sharp.

已查看原图确认商品顺序。收纳组最后一行更高，`scripts/prepare-images.mjs` 按实际原图调整行边界以避免相邻商品串入。照片是演示图，不构成真实商品数量、材质或安全认证的证据。

## 商品提示词顺序

- bedding：cream four-piece bedding, sage four-piece bedding, white bath towels, terracotta hand towels, clear lidded box, woven basket, cream tufted mat, charcoal mat, ivory quilt, sage quilt, pillow pair, bolster pillow, cream fitted sheet, terracotta fitted sheet, beige slippers, gray slippers。
- organization：white waffle towel, sage towel, cream robe, gray robe, woven laundry basket, fabric hamper, oak box, divided organizer, zipped bag, vacuum bags, wood hangers, black hangers, clear garment cover, fabric garment cover, oak tissue box, ceramic tissue box。
- decor：ceramic vase, amber vase, wood ornament, ceramic arch, reed diffuser, aroma burner, table lamp, floor lamp, wall light, clock, oval mirror, candlestick, sculpture, wind chime, blue decorative bowl, glass vessel。
- kitchen：cream dinnerware, blue dinnerware, cup and saucer, glass cups, woven placemats, linen placemats, cream tablecloth, sage tablecloth, cork trivets, silicone pads, wood fruit bowl, ceramic fruit bowl, glass spice jars, ceramic jars, wood kitchen rack, metal kitchen rack。
- bathroom：white shower curtain, sage curtain, beige mat, gray mat, brass towel rail, black rail, bamboo towel stand, wall shelf, bamboo three-tier shelf, corner shelf, toothbrush holder, divided organizer, amber soap dispenser, soap dish, wood tray, clear organizer。

四件套补充图提示词：two square product photographs side by side, cream on left and sage on right; each bed has exactly two pillows, one duvet cover and one flat sheet; full framing, neutral oak bed, blank off-white background, no text, logo, tag or watermark。

## 横幅提示词

Photorealistic wide 2:1 editorial home furnishings photograph. Warm ivory wall and light oak floor; cream sofa, sage cushion, cream throw, oval oak coffee table and ceramic vase with green branches on the right half. Left half is empty wall and floor with generous negative space for website text. Soft natural daylight, cozy modern room, tactile materials. No people, logos, brands, lettering, watermark, gradient or graphic overlays.
