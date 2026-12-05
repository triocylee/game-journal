# PLAY TRACE · 游戏拆解手记

一个无需构建工具的静态网页，用来记录个人游戏拆解。支持：

- 搜索、类型筛选、状态筛选与排序
- 收藏、结构化游戏拆解详情
- 独立手游体验栏，按优先级跟踪体验、流程、等级、礼包与系统设计
- 在浏览器内新建、编辑和删除记录
- 导入 / 导出 JSON 备份
- 深色模式与移动端响应式布局
- 数据保存在浏览器 `localStorage`，无需后端

## 本地预览

直接双击 `index.html` 即可使用。更接近线上环境的方式是在本目录启动任意静态服务器：

```bash
python -m http.server 8080
```

然后访问 `http://localhost:8080`。

## 发布到 GitHub Pages

### 方式一：仓库子目录（推荐）

1. 将整个仓库推送到 GitHub。
2. 打开仓库的 `Settings → Pages`。
3. 在 `Build and deployment` 中选择 `GitHub Actions`。
4. 仓库已包含 `.github/workflows/deploy-game-journal.yml`，推送到 `main` 后会自动发布 `game-journal/` 目录。

### 方式二：独立网页仓库

1. 将 `game-journal/` 内的所有文件上传到新仓库根目录。
2. 在 `Settings → Pages` 中选择 `Deploy from a branch`。
3. 选择 `main` 分支和 `/ (root)` 目录。

## 数据说明

首次访问会载入 `assets/data.js` 中的示例记录。之后的新增、编辑和收藏保存在当前浏览器。GitHub Pages 只有静态文件，无法把网页内的修改自动写回仓库，因此建议：

1. 定期点击页面里的“导出备份”。
2. 将 JSON 文件妥善保存，或同步到网盘。
3. 换设备时点击“导入 JSON”恢复记录。

如果需要让所有访客看到同一份公开记录，可以把导出的 `records` 数组替换进 `assets/data.js`，然后重新提交到 GitHub。

手游体验栏的优先队列位于 `assets/data.js` 的
`PLAY_TRACE_MOBILE_QUEUE` 中。每款游戏按体验、流程、等级、礼包、系统五个维度
记录待验证问题。完整手游拆解内容位于 `assets/mobile-details.js`，页面会标注公开
资料、设计推测与待实测内容。

拆解方法和写作标准见：

- `docs/TEARDOWN_STANDARD.md`
- `docs/MOBILE_GAME_TEMPLATE.md`

## 文件结构

```text
game-journal/
├── index.html
├── README.md
└── assets/
    ├── app.js
    ├── data.js
    ├── mobile-details.js
    ├── favicon.svg
    └── styles.css
```
