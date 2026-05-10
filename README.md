# FRP STCP 配置生成器

纯前端静态工具，通过可视化表单自动生成 frp STCP 模式的多端 TOML 配置文件。零依赖，浏览器直接打开 `index.html` 即可使用。

## 功能特性

- **多 frpc 实例管理** — 支持多个 frpc 客户端连接同一个 frps，每个实例独立配置服务和高级选项
- **实时 TOML 生成** — 表单填写后自动生成 `frps.toml`、各实例 `frpc-server-*.toml`、`frpc-visitor.toml`
- **语法高亮** — TOML 输出带有颜色高亮，区分键名、字符串、数字、布尔值、注释和段标题
- **预置服务** — 开启 frpc Web 管理面板时自动创建 `frpc-web-config` STCP 代理，支持通过 visitor 远程热加载
- **数据持久化** — 配置自动保存到 localStorage，刷新页面不丢失
- **一键复制** — 每个输出面板提供复制按钮，快速粘贴到配置文件
- **高级选项折叠** — TLS、代理、日志等高级配置默认折叠，保持界面简洁

## 使用方式

直接在浏览器中打开 `index.html`，无需任何构建工具或服务器。

### 配置流程

1. **frps 服务器配置** — 填写绑定地址、端口和认证令牌
2. **连接配置** — 填写 frps 服务器地址（客户端连接用）
3. **frpc 客户端** — 添加多个 frpc 实例，切换标签页配置各自的参数
4. **STCP 服务** — 在当前 frpc 实例下添加服务，填写本地 IP、端口和密钥
5. **复制输出** — 右侧面板实时显示各端 TOML 配置，点击复制

### 生成的文件

| 文件 | 说明 |
|------|------|
| `frps.toml` | frps 服务器配置 |
| `frpc-server-{user}.toml` | 每个 frpc 实例的服务端配置（暴露服务） |
| `frpc-visitor.toml` | 访问端配置（合并所有实例的 visitor，用于远程访问） |

## 技术栈

- 纯 HTML + CSS + JavaScript，零依赖
- CSS 变量主题 + Grid 两栏布局
- 全局 `state` 对象作为唯一数据源，单向数据流
- 正则表达式实现 TOML 语法高亮
- localStorage 持久化，支持旧版数据自动迁移

## 项目结构

```
index.html  — 页面结构
style.css   — 样式（CSS 变量主题，响应式布局）
app.js      — 全部逻辑（状态管理、TOML 生成、DOM 交互）
```
