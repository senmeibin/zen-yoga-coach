# 静练 · 3D 体感瑜伽教练

用手机摄像头识别瑜伽姿势：3D 教练先做示范，你跟着练，应用实时打分，并给出语音提示和呼吸节奏。

## 运行

需要 Node 22。浏览器只允许 https 页面（或 localhost）使用摄像头。

```
npm install
npm run dev        # 本机开发，打开终端里显示的 localhost 地址
npm test           # 评分交叉矩阵
npm run build      # 静态产物在 dist/
npm run preview    # 本机预览 dist/
```

## 部署到 GitHub Pages

推送到 GitHub 仓库的 `main` 分支，`.github/workflows/pages.yml` 会自动测试、构建并发布。
仓库的 Settings → Pages 里 Source 要选 GitHub Actions。

## 真机调阈值

1. 手机打开 `网址?debug`（或在首页设置里勾选"调试面板"），选一个体式开始练习。
2. 面板逐条显示当前值、目标、容差和子分，点 −/＋ 立即生效，并保存在这台手机上（改过的显示为黄色）。
3. 勾选"锁定体式"可以一直停在当前体式。
4. 站在远处看不清也没关系：跟练时的测量值会自动记录，练完点"导出调试数据"，得到每条规则的 p10 / 中位数 / p90 和改过的阈值。
5. 确定后把新阈值写回 `src/poses.js`，再跑 `npm test`。

开发说明见 [CLAUDE.md](CLAUDE.md)。
