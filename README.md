# Collections Plus — 集锦增强器

[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Manifest](https://img.shields.io/badge/manifest-v3-green)](manifest.json)

给 Edge/Chrome 浏览器集锦功能加上**智能标签、内联批注、全文搜索、链接监测**和**多格式导出**。

---

## 功能

| 功能 | 说明 |
|------|------|
| 🏷️ 智能标签 | 给每条收藏打标签（#待读 #论文 #购物），点击标签筛选 |
| ✍️ 内联批注 | 每条收藏支持直接编辑批注，Enter 保存，Esc 取消 |
| ⚡ 一键收藏 | 右键网页收藏，或点侧边栏按钮收藏当前页 |
| 🔄 实时刷新 | 收藏后侧边栏自动更新，无需手动刷新 |
| 🔗 链接监测 | 自动检测失效链接，及时提醒清理 |
| 🔍 全文搜索 | 搜索标题、URL、标签和批注内容 |
| 📤 多格式导出 | Markdown / JSON / CSV，保留标签和批注 |
| 📂 多集锦管理 | 创建多个集锦，颜色标记 |
| ✅ 批量操作 | Ctrl+点击多选，Delete 批量删除 |
| 🌙 深色主题 | 护眼暗色界面 |

## 安装

### 方法 1: 开发者模式（推荐）

1. 下载 `collections-plus.zip` 并解压
2. 打开 `edge://extensions` 或 `chrome://extensions`
3. 开启"开发人员模式"
4. 点击"加载解压缩的扩展"→ 选择解压后的文件夹

### 方法 2: Edge 外接程序商店 / Chrome Web Store

（待上架）

## 快捷键

| 快捷键 | 功能 |
|------|------|
| `Ctrl+Shift+S` | 打开侧边栏 |
| `Delete` | 删除选中条目 |
| `Esc` | 取消多选/取消批注编辑 |
| `Enter` | 保存批注 |

## 截图

> 以下截图展示核心功能界面。请将你的截图放在 `screenshots/` 文件夹中。

| 功能 | 截图位置 |
|------|------|
| 主界面 - 收藏列表 + 标签 | `screenshots/01-main.png` |
| 右键菜单 | `screenshots/02-contextmenu.png` |
| 搜索功能 | `screenshots/03-search.png` |
| 批注编辑 | `screenshots/04-note.png` |
| 导出功能 | `screenshots/05-export.png` |

### 需要截的图

1. **主界面**：打开侧边栏，收藏几条网页、打上标签的状态
2. **右键菜单**：在任意网页右键，展示"添加到集锦增强器"和"打开集锦增强器"
3. **搜索**：在搜索栏输入关键词，展示搜索结果
4. **批注**：点击"批注"后正在编辑的状态（textarea 高亮）
5. **导出**：导出页的界面

截图尺寸建议 **1280×800**，保存到 `screenshots/` 文件夹。

## 权限说明

| 权限 | 用途 |
|------|------|
| `storage` | 本地存储收藏数据 |
| `contextMenus` | 右键菜单"添加到集锦" |
| `sidePanel` | 侧边栏界面 |
| `tabs` | 获取当前标签页信息 |
| `alarms` | 定时检测链接健康 |

## 技术栈

- Manifest V3
- Vanilla JavaScript（零依赖框架）
- Chrome Extension APIs（sidePanel / contextMenus / storage / alarms）

## License

MIT
