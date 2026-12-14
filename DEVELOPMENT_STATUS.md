# Glass Storage Box 3.0 — 开发进度追踪（DEVELOPMENT_STATUS）

> 最后更新：2026-12-15  
> 当前阶段：**P2 统一对象注册与数据模型（已完成，等待用户验收）**  
> 仓库地址：`https://github.com/anian66/Glass-Storage-Box-3.0`

---

## 阶段总览

| 阶段 | 名称 | 状态 | 说明 |
| --- | --- | --- | --- |
| **P0** | 项目审计与基线 | **已验收** | 已完成全仓库代码审计并产出 `ARCHITECTURE.md` |
| **P1** | 核心架构重构 | **已验收** | 已建立 `src/core/` 与 `src/services/dockService.js`，彻底消除循环依赖 |
| **P2** | 统一对象注册系统 | **已完成（待验收）** | 已实现四类对象模型、稳定 ID、纯引用关系存储、改名/消失/重现/来源变更处理及索引移除与原资源删除隔离 |
| P3 | 资源管理系统 | 未开始 | 等待 P2 验收后进入 |
| P4 | 第三方扩展适配器 | 未开始 | — |
| P5 | 统一管理 UI | 未开始 | — |
| P6 | 快捷操作与安全机制 | 未开始 | — |
| P7 | 测试、优化与发布 | 未开始 | — |

---

## P2 任务核对清单

- [x] 定义扩展对象模型（`createExtensionObject`）
- [x] 定义悬浮 UI 对象模型（`createFloatingUiObject`）
- [x] 定义资源对象模型（`createResourceObject`：世界书/预设/正则/酒馆助手脚本/前端脚本）
- [x] 定义用户自定义入口模型（`createCustomEntryObject`）
- [x] 设计稳定且不依赖显示名称的唯一 ID（`src/core/idGenerator.js`）
- [x] 支持同一对象出现在多个分类或视图中（`src/core/relations.js` 多对多映射）
- [x] 分类、标签、收藏只保存 ID 引用关系，不复制原始对象
- [x] 处理对象改名、消失、重新出现和来源变化（`src/core/registry.js` 别名解析与状态跃迁事件）
- [x] 严格区分「从收纳盒移除索引（`removeFromIndex`）」与「删除原始资源（`requestOriginalDelete`）」
- [x] 升级数据迁移至 `schemaVersion: 3` 并通过 P1 + P2 全部 14 项自动化测试
