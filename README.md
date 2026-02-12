# Chess Opening Trainer - 国际象棋开局训练器

基于 Electron + React + TypeScript + Vite 开发的国际象棋开局训练应用，支持 PGN 导入、可视化棋盘和基于遗忘曲线的间隔重复训练。

## 当前功能

### ✅ 已完成功能

1. **可视化棋盘**
   - 基于 `react-chessboard` 的交互式棋盘
   - 支持拖拽下棋
   - 实时走法验证
   - 局面导航（前进/后退/重置）
   - 合法走法高亮显示

2. **开局库管理**
   - 创建、查看、删除开局库
   - 支持白方/黑方视角
   - 自定义开局库名称和描述

3. **训练系统**
   - 基于 SM-2 算法的间隔重复训练
   - 5 级质量评分系统
   - 自动计算下次复习时间
   - 训练会话管理

4. **数据库**
   - SQLite 数据库存储
   - 开局库 (repertoires)
   - 变例 (lines)
   - 局面 (positions)
   - 走法 (moves)
   - 训练项目 (training_items) - SM-2 算法数据

## 技术栈

| 技术             | 版本   | 用途                     |
| ---------------- | ------ | ------------------------ |
| Electron         | 40.1.0 | 桌面应用框架             |
| React            | 19.2.4 | UI 框架                  |
| TypeScript       | 5.9.3  | 类型安全                 |
| Vite             | -      | 构建工具（替代 Webpack） |
| chess.js         | 1.4.0  | 国际象棋逻辑             |
| react-chessboard | 5.8.6  | 棋盘可视化               |
| better-sqlite3   | 12.6.2 | SQLite 数据库            |
| Tailwind CSS     | 4.1.18 | UI 样式                  |

## 启动方案

### 开发环境启动

```bash
# 启动开发服务器
npm start

# 应用将在以下地址运行：
# - Vite Dev Server: http://localhost:3000/
# - Electron 窗口自动打开
```

### 构建生产版本

```bash
# 构建 DMG 安装包（Mac M1 ARM64）
npm run make

# 构建产物位置：
# - out/chess-opening-1.0.0-arm64.dmg
# - out/chess-opening-1.0.0-arm64.zip
```

### 仅打包应用

```bash
# 打包应用（不创建安装包）
npm run package

# 产物位置：
# - out/Chess Opening Trainer.app
```

## 常用命令

```bash
# 开发相关
npm start          # 启动开发服务器
npm run make       # 构建 DMG 安装包
npm run package    # 打包应用

# 数据库相关
npm run rebuild    # 重新编译 better-sqlite3 原生模块

# Git 相关
git status         # 查看文件状态
git add .          # 添加所有文件
git commit -m "message"  # 提交更改
```

### 开发时快捷操作

在运行 `npm start` 的终端中：

- 输入 `rs` + Enter → 重启主进程
- Ctrl+C → 停止开发服务器

## 项目结构

```
chess-opening/
├── src/
│   ├── main/                    # 主进程
│   │   ├── db/
│   │   │   ├── schema.sql       # 数据库表结构
│   │   │   └── database.service.ts  # 数据库服务
│   │   ├── ipc/
│   │   │   └── handlers.ts      # IPC 处理器
│   │   ├── index.ts             # 主进程入口
│   │   └── preload.ts           # 预加载脚本
│   ├── renderer/                # 渲染进程
│   │   ├── components/
│   │   │   ├── chessboard/      # 棋盘组件
│   │   │   ├── repertoire/      # 开局库组件
│   │   │   └── training/        # 训练组件
│   │   ├── services/
│   │   │   ├── chess.service.ts      # 棋类逻辑
│   │   │   └── training.service.ts   # 训练服务（SM-2）
│   │   ├── App.tsx              # 主应用组件
│   │   └── index.tsx            # 渲染进程入口
│   └── shared/                  # 共享代码
│       ├── ipc-channels.ts      # IPC 通道定义
│       └── types.ts             # 类型定义
├── vite.main.config.ts          # 主进程 Vite 配置
├── vite.renderer.config.ts      # 渲染进程 Vite 配置
├── vite.preload.config.ts       # 预加载 Vite 配置
├── forge.config.js              # Electron Forge 配置
├── tsconfig.json                # TypeScript 配置
├── tailwind.config.js           # Tailwind CSS 配置
└── package.json                 # 项目依赖
```

## SM-2 间隔重复算法

训练系统使用 SM-2 算法计算复习时间：

### 质量评分（0-5）

| 评分 | 含义             |
| ---- | ---------------- |
| 5    | 完美回忆         |
| 4    | 正确但有犹豫     |
| 3    | 正确但困难       |
| 2    | 错误但有印象     |
| 1    | 错误，几乎不记得 |
| 0    | 完全忘记         |

### 算法实现

```typescript
// 更新难度系数
easinessFactor = Math.max(
  1.3,
  easinessFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)),
);

// 更新间隔和重复次数
if (quality < 3) {
  repetitions = 0;
  interval = 1;
} else {
  repetitions += 1;
  if (repetitions === 1) interval = 1;
  else if (repetitions === 2) interval = 6;
  else interval = Math.round(interval * easinessFactor);
}
```

## Mac M1 ARM64 构建注意事项

### 原生模块编译

```bash
# 重新编译 better-sqlite3
npm rebuild better-sqlite3

# 或使用 electron-rebuild
npx @electron/rebuild -f -w better-sqlite3
```

### Forge 配置要点

- ✅ Vite 插件配置正确
- ✅ `target: 'main'` 用于主进程
- ✅ `renderer` 数组用于渲染进程
- ✅ `preload` 配置独立
- ✅ better-sqlite3 标记为外部依赖

## 后续规划

### 🔄 待实现功能

#### 阶段 4: PGN 导入/导出

- [x] 实现 PGNService
- [x] 创建 PGN 导入界面
- [x] 解析 PGN 并存入数据库
- [x] 实现 PGN 导出功能
- [x] 支持 PGN 文件批量导入

#### 阶段 5: 开局库管理完善

- [ ] 变例浏览器
- [ ] 根据局面查找对应 PGN
- [ ] 添加局面注释系统
- [ ] ECO 代码自动识别
- [x] 变例树形结构展示

#### 阶段 6: 训练系统增强

- [ ] 训练统计仪表板
- [ ] 今日训练计划视图
- [ ] 训练历史记录
- [ ] 成绩趋势图表
- [ ] 自定义训练设置

#### 阶段 7: UI/UX 优化

- [ ] 键盘快捷键支持
- [ ] 深色/浅色主题切换
- [ ] 棋盘主题自定义
- [ ] 加载状态优化
- [ ] 错误提示优化

#### 阶段 8: 测试与发布

- [ ] 单元测试
- [ ] macOS 代码签名
- [ ] 创建 DMG 安装包
- [ ] 编写用户文档

### 🚀 未来功能规划

- [ ] 训练模式扩展（盲下练习、残局训练）
- [ ] 性能分析图表
- [ ] 导出训练报告（PDF/CSV）

## 故障排查

### TypeScript 编译错误

如果遇到 TypeScript 错误：

```bash
# 清理构建缓存
rm -rf .vite out

# 重新安装依赖
rm -rf node_modules
npm install

# 重启开发服务器
npm start
```

### better-sqlite3 原生模块问题

如果遇到原生模块错误：

```bash
# 重新编译原生模块
npm rebuild better-sqlite3

# 或使用 electron-rebuild
npx @electron/rebuild -f -w better-sqlite3
```

### Vite 开发服务器问题

如果 Vite 服务器无法启动：

```bash
# 检查端口 3000 是否被占用
lsof -i :3000

# 终止占用端口的进程
kill -9 <PID>

# 重启开发服务器
npm start
```

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！

---

**开发状态**: ✅ 核心功能已完成，开发服务器运行正常

**最后更新**: 2026-02-03
