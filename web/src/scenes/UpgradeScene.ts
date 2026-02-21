import Phaser from 'phaser';
import { AIRSHIP_ITEMS, AirshipRegion, AirshipShopOffer, ShopUpgradeType, gameState } from '../core/GameState';

type Tab = 'airship' | 'shop';
type AirshipPanelMode = 'main' | 'slot' | 'equip';
type AirshipMainFocus = 'ship' | 'shop';

interface ShopOption {
  key: string;
  label: string;
  action: () => string;
}

interface ShopNavNode {
  key: string;
  col: number;
  row: number;
}

interface ShopLayout {
  margin: number;
  gap: number;
  zoneW: number;
  zoneH: number;
  zoneY: number;
}

const AIRSHIP_REGION_ORDER: AirshipRegion[] = ['cabin', 'leftWing', 'rightWing', 'body'];

export class UpgradeScene extends Phaser.Scene {
  private infoText!: Phaser.GameObjects.Text;
  private tabText!: Phaser.GameObjects.Text;
  private noteText!: Phaser.GameObjects.Text;
  private pageHintText!: Phaser.GameObjects.Text;

  private airshipGraphics!: Phaser.GameObjects.Graphics;
  private airshipRegionTexts!: Record<AirshipRegion, Phaser.GameObjects.Text>;
  private airshipShopTitle!: Phaser.GameObjects.Text;
  private airshipShopText!: Phaser.GameObjects.Text;
  private airshipWarehouseTitle!: Phaser.GameObjects.Text;
  private airshipWarehouseText!: Phaser.GameObjects.Text;
  private popupContainer!: Phaser.GameObjects.Container;
  private popupBg!: Phaser.GameObjects.Rectangle;
  private popupTitle!: Phaser.GameObjects.Text;
  private popupList!: Phaser.GameObjects.Text;

  private shopGraphics!: Phaser.GameObjects.Graphics;
  private shopStarText!: Phaser.GameObjects.Text;
  private shopSectionTexts!: Phaser.GameObjects.Text[];
  private shopZoneTitles!: Phaser.GameObjects.Text[];

  private tab: Tab = 'airship';
  private mainFocus: AirshipMainFocus = 'ship';
  private panelMode: AirshipPanelMode = 'main';
  private selectedRegion: AirshipRegion = 'cabin';
  private selectedOfferIndex = 0;
  private selectedSlotIndex = 0;
  private selectedEquipIndex = 0;
  private warehousePage = 0;
  private selectedShopKey = 'S';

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
    this.noteText = this.add.text(16, 502, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#ffd166',
      lineSpacing: 4,
    });
    this.pageHintText = this.add.text(16, 156, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#9cc0ff',
      lineSpacing: 3,
    });

    this.airshipGraphics = this.add.graphics().setVisible(false);
    this.airshipRegionTexts = {
      cabin: this.add.text(86, 190, '', { fontFamily: 'monospace', fontSize: '12px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
      leftWing: this.add.text(24, 284, '', { fontFamily: 'monospace', fontSize: '12px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
      rightWing: this.add.text(234, 284, '', { fontFamily: 'monospace', fontSize: '12px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
      body: this.add.text(86, 390, '', { fontFamily: 'monospace', fontSize: '12px', color: '#c3f0ca', lineSpacing: 4 }).setVisible(false),
    };
    this.airshipShopTitle = this.add.text(432, 170, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#93c5fd',
    }).setVisible(false);
    this.airshipShopText = this.add.text(432, 196, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#c3f0ca',
      lineSpacing: 5,
    }).setVisible(false);
    this.airshipWarehouseTitle = this.add.text(432, 436, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#93c5fd',
    }).setVisible(false);
    this.airshipWarehouseText = this.add.text(432, 458, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#c3f0ca',
      lineSpacing: 4,
    }).setVisible(false);

    this.popupBg = this.add.rectangle(512, 300, 440, 280, 0x0e1523, 0.97).setStrokeStyle(2, 0x69d2e7);
    this.popupTitle = this.add.text(316, 182, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#93c5fd',
    });
    this.popupList = this.add.text(316, 212, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f8f8f2',
      lineSpacing: 5,
    });
    this.popupContainer = this.add.container(0, 0, [this.popupBg, this.popupTitle, this.popupList]).setDepth(15).setVisible(false);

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

    this.add.text(16, 538, '[A/D] 切换分页  |  [方向键] 选择  |  [Space] 操作  |  [R] 重置存档  |  [Enter] 开始下一夜', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#9cc0ff',
    });
    this.add.text(16, 558, '[Q/E] 仓库翻页（战机页）', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#87b4ff',
    });

    this.bindInput();
    this.refreshView('选择升级项。');
  }

  private bindInput(): void {
    this.input.keyboard?.on('keydown-A', () => {
      this.tab = 'airship';
      this.panelMode = 'main';
      this.popupContainer.setVisible(false);
      this.refreshView('切换到战机升级。');
    });
    this.input.keyboard?.on('keydown-D', () => {
      this.tab = 'shop';
      this.panelMode = 'main';
      this.popupContainer.setVisible(false);
      this.selectedShopKey = 'S';
      this.refreshView('切换到店铺升级。');
    });

    this.input.keyboard?.on('keydown-UP', () => this.handleArrow('up'));
    this.input.keyboard?.on('keydown-DOWN', () => this.handleArrow('down'));
    this.input.keyboard?.on('keydown-LEFT', () => this.handleArrow('left'));
    this.input.keyboard?.on('keydown-RIGHT', () => this.handleArrow('right'));

    this.input.keyboard?.on('keydown-SPACE', () => this.handleSpace());
    this.input.keyboard?.on('keydown-ESC', () => this.handleBack());
    this.input.keyboard?.on('keydown-Q', () => this.changeWarehousePage(-1));
    this.input.keyboard?.on('keydown-E', () => this.changeWarehousePage(1));

    this.input.keyboard?.on('keydown-R', () => {
      gameState.reset();
      this.scene.start('Night');
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      gameState.nextDay();
      this.scene.start('Night');
    });
  }

  private handleArrow(direction: 'up' | 'down' | 'left' | 'right'): void {
    if (this.tab === 'shop') {
      this.handleShopArrow(direction);
      return;
    }
    if (this.tab !== 'airship') {
      return;
    }

    if (this.panelMode === 'slot') {
      const slots = gameState.snapshot.airship.slots[this.selectedRegion];
      if (direction === 'up') {
        this.selectedSlotIndex = Math.max(0, this.selectedSlotIndex - 1);
      } else if (direction === 'down') {
        this.selectedSlotIndex = Math.min(slots.length - 1, this.selectedSlotIndex + 1);
      }
      this.renderAirshipPanel();
      return;
    }

    if (this.panelMode === 'equip') {
      const options = this.getEquipOptions();
      if (direction === 'up') {
        this.selectedEquipIndex = Math.max(0, this.selectedEquipIndex - 1);
      } else if (direction === 'down') {
        this.selectedEquipIndex = Math.min(options.length - 1, this.selectedEquipIndex + 1);
      }
      this.renderAirshipPanel();
      return;
    }

    if (direction === 'left' || direction === 'right') {
      if (this.mainFocus === 'shop') {
        if (direction === 'left') {
          this.mainFocus = 'ship';
          this.selectedRegion = 'rightWing';
        }
      } else if (direction === 'right' && this.selectedRegion === 'rightWing') {
        this.mainFocus = 'shop';
      } else if (direction === 'right') {
        if (this.selectedRegion === 'leftWing') {
          this.selectedRegion = 'cabin';
        } else if (this.selectedRegion === 'cabin') {
          this.selectedRegion = 'rightWing';
        } else if (this.selectedRegion === 'body') {
          this.selectedRegion = 'rightWing';
        }
      } else {
        if (this.selectedRegion === 'rightWing') {
          this.selectedRegion = 'cabin';
        } else if (this.selectedRegion === 'cabin') {
          this.selectedRegion = 'leftWing';
        } else if (this.selectedRegion === 'body') {
          this.selectedRegion = 'leftWing';
        }
      }
      this.renderAirshipPanel();
      return;
    }

    if (this.mainFocus === 'ship') {
      if (direction === 'up') {
        if (this.selectedRegion === 'body') {
          this.selectedRegion = 'cabin';
        } else {
          this.selectedRegion = 'cabin';
        }
      } else if (direction === 'down') {
        if (this.selectedRegion === 'cabin') {
          this.selectedRegion = 'body';
        } else if (this.selectedRegion === 'leftWing' || this.selectedRegion === 'rightWing') {
          this.selectedRegion = 'body';
        }
      }
    } else {
      const offers = gameState.snapshot.airship.offers;
      if (offers.length > 0) {
        if (direction === 'up') {
          this.selectedOfferIndex = Math.max(0, this.selectedOfferIndex - 1);
        } else {
          this.selectedOfferIndex = Math.min(offers.length - 1, this.selectedOfferIndex + 1);
        }
      }
    }

    this.renderAirshipPanel();
  }

  private handleSpace(): void {
    if (this.tab === 'shop') {
      this.executeShopOption(this.selectedShopKey);
      return;
    }
    if (this.tab !== 'airship') {
      return;
    }

    if (this.panelMode === 'main') {
      if (this.mainFocus === 'shop') {
        const offers = gameState.snapshot.airship.offers;
        if (offers.length <= 0) {
          this.refreshView('今日战机商店已售罄。');
          return;
        }
        this.selectedOfferIndex = Phaser.Math.Clamp(this.selectedOfferIndex, 0, offers.length - 1);
        const selected = offers[this.selectedOfferIndex];
        const result = gameState.buyAirshipOffer(selected.offerId);
        this.selectedOfferIndex = Phaser.Math.Clamp(this.selectedOfferIndex, 0, Math.max(0, gameState.snapshot.airship.offers.length - 1));
        this.refreshView(result.reason);
        return;
      }

      const slots = gameState.snapshot.airship.slots[this.selectedRegion];
      this.selectedSlotIndex = Phaser.Math.Clamp(this.selectedSlotIndex, 0, slots.length - 1);
      this.panelMode = 'slot';
      this.refreshView(`${this.getRegionLabel(this.selectedRegion)}：选择槽位。`);
      return;
    }

    if (this.panelMode === 'slot') {
      const slots = gameState.snapshot.airship.slots[this.selectedRegion];
      const slot = slots[this.selectedSlotIndex];
      if (!slot || !slot.unlocked) {
        this.refreshView('该槽位尚未解锁。');
        return;
      }
      this.panelMode = 'equip';
      this.selectedEquipIndex = 0;
      this.refreshView('选择装备并按 Space 安装。');
      return;
    }

    const options = this.getEquipOptions();
    if (options.length <= 0) {
      this.refreshView('没有可安装装备。');
      return;
    }
    const selected = options[Phaser.Math.Clamp(this.selectedEquipIndex, 0, options.length - 1)];
    const result = gameState.equipAirshipSlot(this.selectedRegion, this.selectedSlotIndex, selected.itemId);
    this.panelMode = 'slot';
    this.refreshView(result.reason);
  }

  private handleBack(): void {
    if (this.tab === 'shop') {
      this.selectedShopKey = 'S';
      this.refreshView('返回升星。');
      return;
    }
    if (this.tab !== 'airship') {
      return;
    }
    if (this.panelMode === 'equip') {
      this.panelMode = 'slot';
      this.refreshView('返回槽位选择。');
      return;
    }
    if (this.panelMode === 'slot') {
      this.panelMode = 'main';
      this.popupContainer.setVisible(false);
      this.refreshView('返回战机主视图。');
    }
  }

  private changeWarehousePage(delta: number): void {
    if (this.tab !== 'airship') {
      return;
    }
    this.warehousePage = Math.max(0, this.warehousePage + delta);
    this.renderAirshipPanel();
  }

  private getShopOptions(): ShopOption[] {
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
        label: `店铺升星 ${shop.stars}★ -> ${Math.min(3, shop.stars + 1)}★（${starCost} 金币）`,
        action: () => {
          const result = gameState.starUp(starCost);
          return result.ok ? '升星成功，解锁新建造上限。' : result.reason ?? '升星失败。';
        },
      },
      { key: '1', label: `扩建 Lv${shop.expansionLevel}/${caps.expansionLevel}（120 金币）`, action: () => upgradeMsg('expansionLevel', 120, '扩建') },
      { key: '2', label: `等位区装修 Lv${shop.waitingDecorLevel}/${caps.waitingDecorLevel}（140 金币）`, action: () => upgradeMsg('waitingDecorLevel', 140, '等位区装修') },
      { key: '3', label: `就餐区装修 Lv${shop.diningDecorLevel}/${caps.diningDecorLevel}（150 金币）`, action: () => upgradeMsg('diningDecorLevel', 150, '就餐区装修') },
      { key: '4', label: `厨具升级 Lv${shop.kitchenEquipmentLevel}/${caps.kitchenEquipmentLevel}（160 金币）`, action: () => upgradeMsg('kitchenEquipmentLevel', 160, '厨具升级') },
      { key: '5', label: `厨师人数 ${shop.chefStations}/${caps.chefStations}（180 金币）`, action: () => upgradeMsg('chefStations', 180, '厨师人数') },
      { key: '6', label: `服务培训 Lv${shop.waiterTrainingLevel}/${caps.waiterTrainingLevel}（150 金币）`, action: () => upgradeMsg('waiterTrainingLevel', 150, '服务培训') },
      { key: '7', label: `服务员人数 ${shop.waiters}/${caps.waiters}（170 金币）`, action: () => upgradeMsg('waiters', 170, '服务员人数') },
      { key: '8', label: `就餐座位 ${shop.customerSeats}/${caps.customerSeats}（165 金币）`, action: () => upgradeMsg('customerSeats', 165, '就餐座位') },
    ];
  }

  private executeShopOption(key: string): void {
    const option = this.getShopOptions().find((x) => x.key === key);
    if (!option) {
      return;
    }
    this.selectedShopKey = key;
    const message = option.action();
    this.refreshView(message);
  }

  private getShopNavNodes(): ShopNavNode[] {
    return [
      { key: 'S', col: 0, row: 0 },
      { key: '4', col: 0, row: 1 },
      { key: '5', col: 0, row: 2 },
      { key: '6', col: 1, row: 1 },
      { key: '7', col: 1, row: 2 },
      { key: '1', col: 2, row: 1 },
      { key: '3', col: 2, row: 2 },
      { key: '8', col: 2, row: 3 },
      { key: '2', col: 3, row: 1 },
    ];
  }

  private handleShopArrow(direction: 'up' | 'down' | 'left' | 'right'): void {
    const nodes = this.getShopNavNodes();
    const current = nodes.find((x) => x.key === this.selectedShopKey) ?? nodes[0];
    const candidates = nodes.filter((node) => {
      if (direction === 'up') {
        return node.row < current.row;
      }
      if (direction === 'down') {
        return node.row > current.row;
      }
      if (direction === 'left') {
        return node.col < current.col;
      }
      return node.col > current.col;
    });
    if (candidates.length <= 0) {
      return;
    }

    const score = (node: ShopNavNode): number => {
      if (direction === 'up' || direction === 'down') {
        return Math.abs(node.col - current.col) * 10 + Math.abs(node.row - current.row);
      }
      return Math.abs(node.row - current.row) * 10 + Math.abs(node.col - current.col);
    };

    candidates.sort((a, b) => score(a) - score(b));
    this.selectedShopKey = candidates[0].key;
    this.renderShopPanel();
  }

  private getEquipOptions(): Array<{ label: string; itemId: string | null }> {
    const slots = gameState.snapshot.airship.slots[this.selectedRegion];
    const slot = slots[this.selectedSlotIndex];
    if (!slot || !slot.unlocked) {
      return [];
    }

    const options: Array<{ label: string; itemId: string | null }> = [{ label: '卸下当前装备', itemId: null }];
    const ids = gameState.getCompatibleInventory(this.selectedRegion, this.selectedSlotIndex);
    for (const itemId of ids) {
      const item = AIRSHIP_ITEMS[itemId];
      const count = gameState.snapshot.airship.inventory[itemId] ?? 0;
      if (!item || count <= 0) {
        continue;
      }
      options.push({ label: `${item.name}  x${count}`, itemId });
    }

    return options;
  }

  private refreshView(note: string): void {
    const state = gameState.snapshot;
    const airshipStats = gameState.getAirshipCombatStats();

    this.infoText.setText([
      `金币: ${state.gold}`,
      `普通食材: ${state.ingredients}  稀有食材: ${state.rareIngredients}`,
      `战机: 商店Lv${state.airship.shopLevel}  护盾 ${Math.floor(airshipStats.shieldMax)}  机体加成 ${Math.floor(airshipStats.hpBonus)}`,
      `店铺: 星级 ${state.shop.stars}★  口碑 ${state.shop.reputation}`,
    ]);

    if (this.tab === 'airship') {
      this.tabText.setText('当前页面：战机拼装与采购（A/D 可切换）');
      this.renderAirshipPanel();
      this.hideShopPanel();
      this.noteText.setText(note);
      return;
    }

    this.tabText.setText('当前页面：店铺升级（A/D 可切换）');
    this.hideAirshipPanel();
    this.renderShopPanel();
    this.noteText.setText(note);
  }

  private hideAirshipPanel(): void {
    this.airshipGraphics.setVisible(false);
    this.airshipShopTitle.setVisible(false);
    this.airshipShopText.setVisible(false);
    this.airshipWarehouseTitle.setVisible(false);
    this.airshipWarehouseText.setVisible(false);
    this.popupContainer.setVisible(false);
    for (const region of AIRSHIP_REGION_ORDER) {
      this.airshipRegionTexts[region].setVisible(false);
    }
  }

  private hideShopPanel(): void {
    this.shopGraphics.setVisible(false);
    this.shopStarText.setVisible(false);
    for (const text of this.shopSectionTexts) {
      text.setVisible(false);
    }
    for (const title of this.shopZoneTitles) {
      title.setVisible(false);
    }
  }

  private renderAirshipPanel(): void {
    const state = gameState.snapshot;
    const slots = state.airship.slots;
    const { width } = this.scale;
    const leftX = 16;
    const leftW = Math.min(470, Math.floor(width * 0.42));
    const rightX = leftX + leftW + 14;
    const rightW = Math.max(260, width - rightX - 16);

    this.airshipGraphics.clear();
    this.airshipGraphics.setVisible(true);
    this.airshipShopTitle.setVisible(true);
    this.airshipShopText.setVisible(true);
    for (const region of AIRSHIP_REGION_ORDER) {
      this.airshipRegionTexts[region].setVisible(true);
    }

    const nodeW = Math.floor(leftW * 0.44);
    const nodeH = 96;
    const gapX = leftW - nodeW * 2;
    const wingY = 270;
    const regionBoxes: Record<AirshipRegion, { x: number; y: number; w: number; h: number }> = {
      cabin: { x: leftX + Math.floor((leftW - nodeW) / 2), y: 176, w: nodeW, h: 86 },
      leftWing: { x: leftX, y: wingY, w: nodeW, h: nodeH },
      rightWing: { x: leftX + nodeW + gapX, y: wingY, w: nodeW, h: nodeH },
      body: { x: leftX + Math.floor((leftW - nodeW) / 2), y: 376, w: nodeW, h: nodeH },
    };

    for (const region of AIRSHIP_REGION_ORDER) {
      const box = regionBoxes[region];
      const isRegionSelected = this.mainFocus === 'ship' && this.panelMode === 'main' && this.selectedRegion === region;
      this.airshipGraphics.fillStyle(0x0f1728, 0.9);
      this.airshipGraphics.fillRect(box.x, box.y, box.w, box.h);
      this.airshipGraphics.lineStyle(isRegionSelected ? 2 : 1, isRegionSelected ? 0x67e8f9 : 0x2f4160, 1);
      this.airshipGraphics.strokeRect(box.x, box.y, box.w, box.h);

      const regionSlots = slots[region];
      const unlocked = regionSlots.filter((slot) => slot.unlocked).length;
      const equipped = regionSlots.filter((slot) => slot.unlocked && slot.itemId).length;
      this.airshipRegionTexts[region].setPosition(box.x + 8, box.y + 8).setText([
        `${this.getRegionLabel(region)}`,
        `槽位 ${equipped}/${unlocked}`,
        this.getRegionEquipSummary(region),
      ]);
    }

    const shopX = rightX;
    const shopY = 160;
    const shopW = rightW;
    const shopH = 274;
    this.airshipGraphics.fillStyle(0x0f1728, 0.9);
    this.airshipGraphics.fillRect(shopX, shopY, shopW, shopH);
    this.airshipGraphics.lineStyle(this.mainFocus === 'shop' && this.panelMode === 'main' ? 2 : 1, this.mainFocus === 'shop' && this.panelMode === 'main' ? 0x67e8f9 : 0x2f4160, 1);
    this.airshipGraphics.strokeRect(shopX, shopY, shopW, shopH);

    const offers = state.airship.offers;
    this.selectedOfferIndex = Phaser.Math.Clamp(this.selectedOfferIndex, 0, Math.max(0, offers.length - 1));
    this.airshipShopTitle.setPosition(shopX + 10, shopY + 10).setText(`战机商店 Lv${state.airship.shopLevel}（每日刷新）`);
    this.airshipShopText.setPosition(shopX + 10, shopY + 36);
    this.pageHintText
      .setPosition(shopX + 10, 126)
      .setText('操作：方向键选择 | Space购买/进入 | ESC返回上级');

    if (offers.length <= 0) {
      this.airshipShopText.setText('今日暂无商品');
    } else {
      const lines = offers.map((offer, index) => {
        const selected = this.mainFocus === 'shop' && this.panelMode === 'main' && this.selectedOfferIndex === index;
        return `${selected ? '> ' : '  '}${this.getOfferText(offer)}`;
      });
      this.airshipShopText.setText(lines.slice(0, 8).join('\n'));
    }

    const warehouseY = shopY + shopH + 10;
    const warehouseH = 138;
    this.airshipGraphics.fillStyle(0x0f1728, 0.9);
    this.airshipGraphics.fillRect(shopX, warehouseY, shopW, warehouseH);
    this.airshipGraphics.lineStyle(1, 0x2f4160, 1);
    this.airshipGraphics.strokeRect(shopX, warehouseY, shopW, warehouseH);
    const visibleLines = Math.max(3, Math.floor((warehouseH - 44) / 22));
    const warehouse = this.getWarehouseLines(visibleLines);
    this.airshipWarehouseTitle
      .setVisible(true)
      .setPosition(shopX + 10, warehouseY + 8)
      .setText(`仓库（持有装备） ${warehouse.page + 1}/${warehouse.pageCount}`);
    this.airshipWarehouseText
      .setVisible(true)
      .setPosition(shopX + 10, warehouseY + 30)
      .setText(warehouse.text);

    this.renderPopup();
  }

  private renderPopup(): void {
    if (this.panelMode === 'main') {
      this.popupContainer.setVisible(false);
      return;
    }

    const slots = gameState.snapshot.airship.slots[this.selectedRegion];
    this.popupContainer.setVisible(true);
    const { width, height } = this.scale;
    const popupW = Math.min(440, Math.floor(width * 0.44));
    const popupH = Math.min(300, Math.floor(height * 0.52));
    const popupX = width - popupW / 2 - 16;
    const popupY = 160 + popupH / 2 + 20;
    this.popupBg.setPosition(popupX, popupY).setSize(popupW, popupH);
    this.popupTitle.setPosition(popupX - popupW / 2 + 14, popupY - popupH / 2 + 14);
    this.popupList.setPosition(popupX - popupW / 2 + 14, popupY - popupH / 2 + 44);

    if (this.panelMode === 'slot') {
      this.popupTitle.setText(`${this.getRegionLabel(this.selectedRegion)} - 选择槽位`);
      const lines = slots.map((slot, index) => {
        const selected = index === this.selectedSlotIndex;
        const name = slot.itemId ? AIRSHIP_ITEMS[slot.itemId]?.name ?? slot.itemId : '空';
        const lockLabel = slot.unlocked ? '' : '（未解锁）';
        return `${selected ? '> ' : '  '}槽${index + 1} ${name}${lockLabel}`;
      });
      this.popupList.setText(lines.join('\n'));
      return;
    }

    this.popupTitle.setText(`${this.getRegionLabel(this.selectedRegion)} - 选择装备`);
    const options = this.getEquipOptions();
    if (options.length <= 0) {
      this.popupList.setText('没有可用装备\n[Esc] 返回');
      return;
    }

    this.selectedEquipIndex = Phaser.Math.Clamp(this.selectedEquipIndex, 0, options.length - 1);
    const lines = options.map((option, index) => `${this.selectedEquipIndex === index ? '> ' : '  '}${option.label}`);
    this.popupList.setText(lines.join('\n'));
  }

  private getRegionLabel(region: AirshipRegion): string {
    if (region === 'cabin') {
      return '机舱';
    }
    if (region === 'leftWing') {
      return '左机翼';
    }
    if (region === 'rightWing') {
      return '右机翼';
    }
    return '机体';
  }

  private getRegionEquipSummary(region: AirshipRegion): string {
    const slots = gameState.snapshot.airship.slots[region];
    const equipped = slots
      .filter((slot) => slot.unlocked && slot.itemId)
      .map((slot) => AIRSHIP_ITEMS[slot.itemId ?? '']?.name ?? '')
      .filter((name) => name.length > 0);
    if (equipped.length <= 0) {
      return '无装备';
    }
    return equipped.slice(0, 2).join('/');
  }

  private getOfferText(offer: AirshipShopOffer): string {
    const rarity = '★'.repeat(offer.rarity);
    return `${offer.label} ${rarity}（${offer.cost} 金币）`;
  }

  private getWarehouseLines(visibleLines: number): { text: string; page: number; pageCount: number } {
    const snapshot = gameState.snapshot;
    const counts: Record<string, number> = { ...snapshot.airship.inventory };
    for (const region of AIRSHIP_REGION_ORDER) {
      for (const slot of snapshot.airship.slots[region]) {
        if (!slot.itemId) {
          continue;
        }
        counts[slot.itemId] = (counts[slot.itemId] ?? 0) + 1;
      }
    }

    const lines = Object.entries(counts)
      .map(([itemId, count]) => ({ item: AIRSHIP_ITEMS[itemId], count }))
      .filter((x) => Boolean(x.item))
      .sort((a, b) => (b.item?.rarity ?? 0) - (a.item?.rarity ?? 0))
      .map((x) => `${x.item?.name} x${x.count}`);
    if (lines.length <= 0) {
      this.warehousePage = 0;
      return { text: '暂无装备', page: 0, pageCount: 1 };
    }

    const pageCount = Math.max(1, Math.ceil(lines.length / visibleLines));
    this.warehousePage = Phaser.Math.Clamp(this.warehousePage, 0, pageCount - 1);
    const start = this.warehousePage * visibleLines;
    const pageLines = lines.slice(start, start + visibleLines);
    return { text: pageLines.join('\n'), page: this.warehousePage, pageCount };
  }

  private renderShopPanel(): void {
    const { width } = this.scale;

    this.shopGraphics.clear();
    this.shopGraphics.setVisible(true);
    for (const text of this.shopSectionTexts) {
      text.setVisible(true);
    }
    for (const title of this.shopZoneTitles) {
      title.setVisible(true);
    }
    this.shopStarText.setVisible(true);
    this.pageHintText
      .setPosition(Math.floor(width * 0.52), 126)
      .setText('操作：方向键选择升级内容 | Space确认升级 | ESC返回升星');

    const layout = this.getShopLayout(width);
    const { margin, gap, zoneW, zoneH, zoneY } = layout;
    const columns = 4;

    for (let i = 0; i < columns; i += 1) {
      const x = margin + i * (zoneW + gap);
      this.shopGraphics.fillStyle(0x0f1728, 0.88);
      this.shopGraphics.fillRect(x, zoneY, zoneW, zoneH);
      this.shopGraphics.lineStyle(1, 0x2f4160, 1);
      this.shopGraphics.strokeRect(x, zoneY, zoneW, zoneH);
      this.shopZoneTitles[i].setPosition(x + 12, 194);
      this.shopSectionTexts[i].setPosition(x + 12, 206);
      this.shopSectionTexts[i].setWordWrapWidth(Math.max(120, zoneW - 20));
    }

    const optionByKey = new Map(this.getShopOptions().map((x) => [x.key, x]));
    const textByKey = (key: string): string => {
      const option = optionByKey.get(key);
      if (!option) {
        return '';
      }
      return `${this.selectedShopKey === key ? '> ' : '  '}${option.label}`;
    };

    this.shopStarText
      .setColor(this.selectedShopKey === 'S' ? '#fef08a' : '#ffd166')
      .setText(textByKey('S'));

    this.shopSectionTexts[0].setText([textByKey('4'), textByKey('5')].join('\n'));
    this.shopSectionTexts[1].setText([textByKey('6'), textByKey('7')].join('\n'));
    this.shopSectionTexts[2].setText([textByKey('1'), textByKey('3'), textByKey('8')].join('\n'));
    this.shopSectionTexts[3].setText(textByKey('2'));
    this.drawShopSelectionBorder(layout);
  }

  private getShopLayout(width: number): ShopLayout {
    const margin = 12;
    const gap = 10;
    const columns = 4;
    const zoneW = Math.floor((width - margin * 2 - gap * (columns - 1)) / columns);
    return {
      margin,
      gap,
      zoneW,
      zoneH: 260,
      zoneY: 188,
    };
  }

  private drawShopSelectionBorder(layout: ShopLayout): void {
    if (this.selectedShopKey === 'S') {
      const x = this.shopStarText.x - 6;
      const y = this.shopStarText.y - 3;
      const w = Math.min(this.scale.width - 24, this.shopStarText.width + 12);
      const h = this.shopStarText.height + 6;
      this.shopGraphics.lineStyle(2, 0x67e8f9, 1);
      this.shopGraphics.strokeRect(x, y, w, h);
      return;
    }

    const colMap: Record<string, number> = {
      '4': 0,
      '5': 0,
      '6': 1,
      '7': 1,
      '1': 2,
      '3': 2,
      '8': 2,
      '2': 3,
    };
    const selectedCol = colMap[this.selectedShopKey];
    if (selectedCol === undefined) {
      return;
    }

    const colX = layout.margin + selectedCol * (layout.zoneW + layout.gap);
    this.shopGraphics.lineStyle(2, 0x67e8f9, 1);
    this.shopGraphics.strokeRect(colX - 2, layout.zoneY - 2, layout.zoneW + 4, layout.zoneH + 4);
  }
}
