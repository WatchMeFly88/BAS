import Phaser from 'phaser';
import { gameState, ShopUpgradeType } from '../core/GameState';

type Tab = 'airship' | 'shop';

interface UpgradeOption {
  key: string;
  label: string;
  cost: number;
  action: () => string;
}

export class UpgradeScene extends Phaser.Scene {
  private infoText!: Phaser.GameObjects.Text;
  private tabText!: Phaser.GameObjects.Text;
  private optionsText!: Phaser.GameObjects.Text;
  private noteText!: Phaser.GameObjects.Text;
  private shopGraphics!: Phaser.GameObjects.Graphics;
  private shopStarText!: Phaser.GameObjects.Text;
  private shopSectionTexts!: Phaser.GameObjects.Text[];
  private shopZoneTitles!: Phaser.GameObjects.Text[];
  private tab: Tab = 'airship';

  constructor() {
    super('Upgrade');
  }

  create(): void {
    this.add.text(16, 12, `升级阶段 - 第 ${gameState.snapshot.day} 天`, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffd8a8',
    });

    this.infoText = this.add.text(16, 42, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f8f8f2',
      lineSpacing: 4,
    });
    this.tabText = this.add.text(16, 126, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    });
    this.optionsText = this.add.text(16, 156, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c3f0ca',
      lineSpacing: 6,
    });
    this.noteText = this.add.text(16, 392, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#ffd166',
      lineSpacing: 4,
    });
    this.shopGraphics = this.add.graphics().setVisible(false);
    this.shopStarText = this.add.text(16, 156, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ffd166',
    }).setVisible(false);
    this.shopSectionTexts = [
      this.add.text(28, 206, '', { fontFamily: 'monospace', fontSize: '13px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
      this.add.text(262, 206, '', { fontFamily: 'monospace', fontSize: '13px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
      this.add.text(496, 206, '', { fontFamily: 'monospace', fontSize: '13px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
      this.add.text(730, 206, '', { fontFamily: 'monospace', fontSize: '13px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
    ];
    this.shopZoneTitles = [
      this.add.text(28, 194, '后厨区', { fontFamily: 'monospace', fontSize: '12px', color: '#93c5fd' }).setVisible(false),
      this.add.text(262, 194, '送餐区', { fontFamily: 'monospace', fontSize: '12px', color: '#93c5fd' }).setVisible(false),
      this.add.text(496, 194, '就餐区', { fontFamily: 'monospace', fontSize: '12px', color: '#93c5fd' }).setVisible(false),
      this.add.text(730, 194, '等位区', { fontFamily: 'monospace', fontSize: '12px', color: '#93c5fd' }).setVisible(false),
    ];

    this.add.text(16, 506, '[A/D] 切换分页  |  [R] 重置存档  |  [Enter] 开始下一夜', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#9cc0ff',
    });

    this.bindInput();
    this.refreshView('请选择升级。');
  }

  private bindInput(): void {
    this.input.keyboard?.on('keydown-A', () => {
      this.tab = 'airship';
      this.refreshView('切换到战机升级。');
    });
    this.input.keyboard?.on('keydown-D', () => {
      this.tab = 'shop';
      this.refreshView('切换到店铺升级。');
    });

    this.input.keyboard?.on('keydown-ONE', () => this.handleOption('1'));
    this.input.keyboard?.on('keydown-TWO', () => this.handleOption('2'));
    this.input.keyboard?.on('keydown-THREE', () => this.handleOption('3'));
    this.input.keyboard?.on('keydown-FOUR', () => this.handleOption('4'));
    this.input.keyboard?.on('keydown-FIVE', () => this.handleOption('5'));
    this.input.keyboard?.on('keydown-SIX', () => this.handleOption('6'));
    this.input.keyboard?.on('keydown-SEVEN', () => this.handleOption('7'));
    this.input.keyboard?.on('keydown-EIGHT', () => this.handleOption('8'));
    this.input.keyboard?.on('keydown-S', () => this.handleOption('S'));

    this.input.keyboard?.on('keydown-R', () => {
      gameState.reset();
      this.scene.start('Night');
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      gameState.nextDay();
      this.scene.start('Night');
    });
  }

  private handleOption(key: string): void {
    const options = this.getOptions();
    const option = options.find((x) => x.key === key);
    if (!option) {
      return;
    }
    const msg = option.action();
    this.refreshView(msg);
  }

  private getOptions(): UpgradeOption[] {
    if (this.tab === 'airship') {
      return this.getAirshipOptions();
    }
    return this.getShopOptions();
  }

  private getAirshipOptions(): UpgradeOption[] {
    const state = gameState.snapshot;
    const air = state.airship;
    const fireCost = Math.floor(100 * Math.pow(1.25, air.firepowerLv));
    const rateCost = Math.floor(110 * Math.pow(1.25, air.rateLv));
    const hullCost = Math.floor(120 * Math.pow(1.25, air.hullLv));

    return [
      {
        key: '1',
        label: `[1] 火力强化 Lv${air.firepowerLv} -> Lv${air.firepowerLv + 1} (${fireCost} 金币)`,
        cost: fireCost,
        action: () => (gameState.upgradeAirship('firepowerLv', fireCost) ? '已升级：火力强化' : '金币不足。'),
      },
      {
        key: '2',
        label: `[2] 射速强化 Lv${air.rateLv} -> Lv${air.rateLv + 1} (${rateCost} 金币)`,
        cost: rateCost,
        action: () => (gameState.upgradeAirship('rateLv', rateCost) ? '已升级：射速强化' : '金币不足。'),
      },
      {
        key: '3',
        label: `[3] 机体强化 Lv${air.hullLv} -> Lv${air.hullLv + 1} (${hullCost} 金币)`,
        cost: hullCost,
        action: () => (gameState.upgradeAirship('hullLv', hullCost) ? '已升级：机体强化' : '金币不足。'),
      },
    ];
  }

  private getShopOptions(): UpgradeOption[] {
    const state = gameState.snapshot;
    const shop = state.shop;
    const caps = gameState.getShopCapsForStar(shop.stars);
    const upgradeMsg = (type: ShopUpgradeType, cost: number, name: string): string => {
      if (shop[type] >= caps[type]) {
        return `当前星级上限：${name}`;
      }
      return gameState.upgradeShop(type, cost) ? `已升级：${name}` : '金币不足。';
    };

    const starCost = 260 + shop.stars * 120;
    return [
      {
        key: 'S',
        label: `[S] 升星 ${shop.stars}★ -> ${Math.min(3, shop.stars + 1)}★ (${starCost} 金币)`,
        cost: starCost,
        action: () => {
          const result = gameState.starUp(starCost);
          return result.ok ? '升星成功，解锁新建造上限。' : result.reason ?? '升星失败。';
        },
      },
      {
        key: '1',
        label: `[1] 扩建 Lv${shop.expansionLevel}/${caps.expansionLevel}（120 金币）`,
        cost: 120,
        action: () => upgradeMsg('expansionLevel', 120, '扩建'),
      },
      {
        key: '2',
        label: `[2] 等位区装修 Lv${shop.waitingDecorLevel}/${caps.waitingDecorLevel}（140 金币）`,
        cost: 140,
        action: () => upgradeMsg('waitingDecorLevel', 140, '等位区装修'),
      },
      {
        key: '3',
        label: `[3] 就餐区装修 Lv${shop.diningDecorLevel}/${caps.diningDecorLevel}（150 金币）`,
        cost: 150,
        action: () => upgradeMsg('diningDecorLevel', 150, '就餐区装修'),
      },
      {
        key: '4',
        label: `[4] 厨具升级 Lv${shop.kitchenEquipmentLevel}/${caps.kitchenEquipmentLevel}（160 金币）`,
        cost: 160,
        action: () => upgradeMsg('kitchenEquipmentLevel', 160, '厨具升级'),
      },
      {
        key: '5',
        label: `[5] 厨师人数 ${shop.chefStations}/${caps.chefStations}（180 金币）`,
        cost: 180,
        action: () => upgradeMsg('chefStations', 180, '厨师人数'),
      },
      {
        key: '6',
        label: `[6] 服务培训 Lv${shop.waiterTrainingLevel}/${caps.waiterTrainingLevel}（150 金币）`,
        cost: 150,
        action: () => upgradeMsg('waiterTrainingLevel', 150, '服务培训'),
      },
      {
        key: '7',
        label: `[7] 服务员人数 ${shop.waiters}/${caps.waiters}（170 金币）`,
        cost: 170,
        action: () => upgradeMsg('waiters', 170, '服务员人数'),
      },
      {
        key: '8',
        label: `[8] 就餐座位 ${shop.customerSeats}/${caps.customerSeats}（165 金币）`,
        cost: 165,
        action: () => upgradeMsg('customerSeats', 165, '就餐座位'),
      },
    ];
  }

  private refreshView(note: string): void {
    const state = gameState.snapshot;
    const options = this.getOptions();

    if (this.tab === 'airship') {
      this.shopGraphics.setVisible(false);
      this.shopStarText.setVisible(false);
      for (const text of this.shopSectionTexts) {
        text.setVisible(false);
      }
      for (const title of this.shopZoneTitles) {
        title.setVisible(false);
      }

      this.infoText.setText([
        `金币: ${state.gold}`,
        `普通食材: ${state.ingredients}  稀有食材: ${state.rareIngredients}`,
        `战机: 火力Lv${state.airship.firepowerLv} 射速Lv${state.airship.rateLv} 机体Lv${state.airship.hullLv}`,
        `店铺: 星级 ${state.shop.stars}★ 口碑 ${state.shop.reputation}`,
        `      座位 ${state.shop.customerSeats} 工位 ${state.shop.chefStations} 服务员 ${state.shop.waiters}`,
      ]);
      this.tabText.setText('当前页面：战机升级（A/D 可切换）');
      this.optionsText.setVisible(true);
      this.optionsText.setText(options.map((x) => x.label).join('\n'));
      this.noteText.setText(note);
      return;
    }

    this.infoText.setText([
      `金币: ${state.gold}`,
      `普通食材: ${state.ingredients}  稀有食材: ${state.rareIngredients}`,
      `店铺状态: 星级 ${state.shop.stars}★  口碑 ${state.shop.reputation}`,
      `座位 ${state.shop.customerSeats}  工位 ${state.shop.chefStations}  服务员 ${state.shop.waiters}`,
    ]);
    this.tabText.setText('当前页面：店铺升级（A/D 可切换）');
    this.optionsText.setVisible(false);

    this.renderShopLayout();
    this.noteText.setText(note);
  }

  private renderShopLayout(): void {
    const state = gameState.snapshot;
    const shop = state.shop;
    const caps = gameState.getShopCapsForStar(shop.stars);
    const starCost = 260 + shop.stars * 120;

    this.shopGraphics.clear();
    this.shopGraphics.setVisible(true);
    const zones = [
      { x: 16 },
      { x: 250 },
      { x: 484 },
      { x: 718 },
    ];
    for (const zone of zones) {
      this.shopGraphics.fillStyle(0x0f1728, 0.88);
      this.shopGraphics.fillRect(zone.x, 188, 226, 260);
      this.shopGraphics.lineStyle(1, 0x2f4160, 1);
      this.shopGraphics.strokeRect(zone.x, 188, 226, 260);
      this.shopGraphics.fillStyle(0x93c5fd, 1);
      this.shopGraphics.fillRect(zone.x + 8, 196, 80, 16);
      this.shopGraphics.fillStyle(0x111a2b, 1);
      this.shopGraphics.fillRect(zone.x + 8, 196, 80, 16);
      this.shopSectionTexts[zones.indexOf(zone)].setVisible(true);
      this.shopSectionTexts[zones.indexOf(zone)].setText('');
      this.shopSectionTexts[zones.indexOf(zone)].setPosition(zone.x + 12, 206);
      this.shopSectionTexts[zones.indexOf(zone)].setColor('#c3f0ca');
      this.shopZoneTitles[zones.indexOf(zone)].setVisible(true);
    }

    this.shopStarText.setVisible(true);
    this.shopStarText.setText(`[S] 店铺升星 ${shop.stars}★ -> ${Math.min(3, shop.stars + 1)}★（${starCost} 金币）`);

    this.shopSectionTexts[0].setText(
      `[4] 厨具升级 Lv${shop.kitchenEquipmentLevel}/${caps.kitchenEquipmentLevel}（160 金币）\n` +
      `[5] 厨师人数 ${shop.chefStations}/${caps.chefStations}（180 金币）`,
    );
    this.shopSectionTexts[1].setText(
      `[6] 服务培训 Lv${shop.waiterTrainingLevel}/${caps.waiterTrainingLevel}（150 金币）\n` +
      `[7] 服务员人数 ${shop.waiters}/${caps.waiters}（170 金币）`,
    );
    this.shopSectionTexts[2].setText(
      `[1] 扩建 Lv${shop.expansionLevel}/${caps.expansionLevel}（120 金币）\n` +
      `[3] 就餐区装修 Lv${shop.diningDecorLevel}/${caps.diningDecorLevel}（150 金币）\n` +
      `[8] 就餐座位 ${shop.customerSeats}/${caps.customerSeats}（165 金币）`,
    );
    this.shopSectionTexts[3].setText(
      `[2] 等位区装修 Lv${shop.waitingDecorLevel}/${caps.waitingDecorLevel}（140 金币）`,
    );
  }
}
