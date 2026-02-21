# 《夜战空艇・白昼汉堡店》Web 像素风 MVP 任务清单（v0.1）

## 0. 项目约束（已锁定）

- 平台：Web 首发
- 美术：像素风
- 输入：首版键鼠（后续支持手柄）
- 目标：先做可玩的昼夜闭环 Vertical Slice，再扩展内容

## 1. 里程碑总览

1. M1 基础框架跑通（1-2 天）
2. M2 夜晚战斗可玩（2-3 天）
3. M3 白天经营可玩（2-3 天）
4. M4 昼夜切换与成长闭环（2 天）
5. M5 打磨与首轮试玩（1-2 天）

## 2. 任务清单（按优先级）

## P0 - 必做（没有就不能玩）

1. 初始化 Web 项目（Phaser 3 + TypeScript + Vite）
- 交付物：可本地启动并显示基础场景
- 验收：`npm run dev` 后浏览器正常渲染首屏

2. 搭建全局状态系统
- 交付物：`GameState`（昼夜状态、资源、天数）
- 验收：可在控制台切换 `night/day/result` 三种状态

3. 夜晚战斗：玩家控制与射击
- 交付物：键盘移动、鼠标朝向、主武器射击
- 验收：玩家可稳定移动并命中敌人

4. 夜晚战斗：敌人生成与掉落
- 交付物：3 类敌人、小波次刷新、掉落物拾取
- 验收：300 秒内敌人按节奏出现并掉落资源

5. 夜晚战斗：结算逻辑
- 交付物：计时结束进入结算，统计金币/食材/能量
- 验收：结算数据可正确传递到白天阶段

6. 白天经营：订单与制作
- 交付物：顾客订单队列、消耗食材出餐、收益到账
- 验收：营业期内至少可完成 3 种菜谱订单

7. 白天经营：营业结束结算
- 交付物：营业收益、口碑变化、库存剩余统计
- 验收：可稳定进入升级界面

8. 升级系统：飞机+店铺
- 交付物：至少 3 条飞机升级线、3 条店铺升级线
- 验收：升级后下一轮数值确实生效

9. 昼夜闭环串联
- 交付物：夜晚 -> 白天 -> 升级 -> 下一夜完整循环
- 验收：可连续玩 5 个循环且无阻断 Bug

10. 本地存档
- 交付物：LocalStorage 存档（资源、升级、天数）
- 验收：刷新页面后进度可恢复

## P1 - 应做（显著提升体验）

1. 像素风资源规范
- 交付物：统一像素比例、相机缩放规则、抗锯齿关闭
- 验收：不同分辨率下画面不糊、不拉伸

2. UI 基础皮肤
- 交付物：夜晚 HUD、白天订单面板、结算面板
- 验收：核心信息 3 秒内可被新玩家理解

3. 基础反馈
- 交付物：受击闪烁、击杀反馈、拾取特效、按钮反馈
- 验收：战斗与经营操作有明确即时反馈

4. 音频最小集
- 交付物：BGM 2 首（昼/夜）、SFX 6-10 个
- 验收：关键动作均有声音反馈且音量可调

5. 新手引导（轻量）
- 交付物：第一夜第一天分步提示
- 验收：新玩家 10 分钟内理解闭环

## P2 - 可后置（MVP 后）

1. 手柄输入支持
2. Boss 战与特殊词缀
3. 更多菜谱与顾客类型
4. 成就与周挑战
5. 商店视觉装修系统

## 3. 建议目录结构（Web）

```txt
src/
  core/
    GameState.ts
    EventBus.ts
    SaveSystem.ts
  scenes/
    BootScene.ts
    NightScene.ts
    DayScene.ts
    UpgradeScene.ts
    ResultScene.ts
  systems/
    CombatSystem.ts
    SpawnSystem.ts
    DropSystem.ts
    OrderSystem.ts
    EconomySystem.ts
  entities/
    Player.ts
    EnemyBase.ts
    Customer.ts
  data/
    enemies.json
    drops.json
    recipes.json
    upgrades.json
  ui/
    NightHud.ts
    DayHud.ts
    UpgradePanel.ts
```

## 4. 数据表先行任务（建议优先完成）

1. `enemies.json`
- 字段：`id`, `hp`, `speed`, `contactDamage`, `dropTableId`, `spawnWeight`

2. `drops.json`
- 字段：`id`, `type`, `weight`, `min`, `max`

3. `recipes.json`
- 字段：`id`, `ingredients`, `cookTime`, `price`, `unlockLevel`

4. `upgrades.json`
- 字段：`id`, `category`, `effectType`, `effectValue`, `costBase`, `costScale`

## 5. 每日执行清单（你可以照这个推进）

1. Day 1：项目初始化 + 场景切换 + 输入系统
2. Day 2：夜晚战斗 MVP（玩家/敌人/掉落）
3. Day 3：白天经营 MVP（订单/制作/收益）
4. Day 4：升级系统 + 数值生效 + 存档
5. Day 5：平衡与 bugfix，准备首轮试玩

## 6. 验收标准（MVP 完成判定）

1. 浏览器中可连续完成 5 个昼夜循环
2. 至少 10 次可感知升级决策
3. 单循环时长 6-9 分钟
4. 刷新后进度可恢复
5. 无卡死、无资源结算丢失、无严重性能问题
