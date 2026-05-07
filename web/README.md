# AI 作业助手（小学数学）

基于扣子（Coze）智能体的 Web 演示页，串联 3 个核心功能：

- 📘 **分层出题**（Bot①）：根据学情一键生成基础 / 提升 / 拓展三档作业
- ✍️ **智能批改 + 错题溯源**（Workflow②）：客观题秒批 + 主观题 AI 批改 + 错题本 + 薄弱点雷达图
- 💬 **个性化评语**（Bot③）：温和 / 鼓励 / 针对性三种风格评语

## 技术栈

- Vite + React 19 + TypeScript
- Ant Design 5（UI）
- ECharts（薄弱点雷达图）
- Axios（HTTP）
- Coze API v3（chat） / v1（workflow run）

## 本地运行

```bash
cd web
npm install
npm run dev
# 浏览器打开 http://localhost:5173
```

## 环境变量

复制 `.env.example` 为 `.env.local`，填入：

| 变量 | 含义 | 当前值 |
| --- | --- | --- |
| `VITE_COZE_TOKEN` | 扣子 PAT Token | （演示用） |
| `VITE_BOT_HOMEWORK_ID` | Bot① ID | 7636661074170757161 |
| `VITE_WORKFLOW_GRADING_ID` | Workflow② ID | 7636676144616177714 |
| `VITE_BOT_COMMENT_ID` | Bot③ ID | 7636698410913579062 |

`.env.local` 已被 `.gitignore` 自动排除，不会提交。

## 跨域

通过 Vite dev server 的 `/coze-api` 反向代理调用 `https://api.coze.cn`，避免浏览器 CORS。
