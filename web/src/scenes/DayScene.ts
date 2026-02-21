import Phaser from 'phaser';
import { gameState } from '../core/GameState';

type Preference = '实惠' | '大份' | '稀有';

interface Recipe {
  id: string;
  hotkey: string;
  name: string;
  useIngredients: number;
  useRare: number;
  basePrice: number;
  cookMs: number;
  eatMsMin: number;
  eatMsMax: number;
  tags: Preference[];
}

interface Customer {
  id: number;
  preference: Preference;
  baseMood: number;
  arrivedAtMs: number;
  dish: Recipe;
  seatIndex?: number;
}

interface CookingTask {
  customer: Customer;
  leftMs: number;
  totalMs: number;
}

interface DeliveryTask {
  customer: Customer;
  leftMs: number;
  totalMs: number;
}

interface EatingTask {
  customer: Customer;
  seatIndex: number;
  leftMs: number;
  totalMs: number;
  moodAtServe: number;
}

const RECIPES: Recipe[] = [
  {
    id: 'classic',
    hotkey: '1',
    name: '经典汉堡',
    useIngredients: 1,
    useRare: 0,
    basePrice: 18,
    cookMs: 1800,
    eatMsMin: 4200,
    eatMsMax: 6000,
    tags: ['实惠'],
  },
  {
    id: 'double',
    hotkey: '2',
    name: '双层汉堡',
    useIngredients: 2,
    useRare: 0,
    basePrice: 36,
    cookMs: 2600,
    eatMsMin: 5000,
    eatMsMax: 7000,
    tags: ['大份'],
  },
  {
    id: 'meteor',
    hotkey: '3',
    name: '陨星汉堡',
    useIngredients: 1,
    useRare: 1,
    basePrice: 72,
    cookMs: 3200,
    eatMsMin: 5600,
    eatMsMax: 7600,
    tags: ['稀有'],
  },
];

const PREFERENCES: Preference[] = ['实惠', '大份', '稀有'];

export class DayScene extends Phaser.Scene {
  private infoText!: Phaser.GameObjects.Text;
  private pipelineText!: Phaser.GameObjects.Text;
  private menuText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private timerText!: Phaser.GameObjects.Text;
  private operationPanelGraphics!: Phaser.GameObjects.Graphics;
  private operationPanelText!: Phaser.GameObjects.Text;

  private readonly businessDurationMs = 45_000;
  private readonly moodLossPerSec = 3.4;
  private readonly deliveryMs = 1300;

  private elapsedMs = 0;
  private nextArrivalAtMs = 0;
  private closed = false;
  private finished = false;
  private customerSeq = 1;

  private waitingQueue: Customer[] = [];
  private seatedWaiting: Customer[] = [];
  private kitchenQueue: Customer[] = [];
  private cooking: CookingTask[] = [];
  private deliveryQueue: Customer[] = [];
  private delivering: DeliveryTask[] = [];
  private eating: EatingTask[] = [];

  private revenue = 0;
  private costIngredient = 0;
  private costRare = 0;
  private served = 0;
  private left = 0;
  private logLines: string[] = [];

  private menuEnabled = [true, true, true];

  constructor() {
    super('Day');
  }

  create(): void {
    const { width } = this.scale;

    this.elapsedMs = 0;
    this.nextArrivalAtMs = Phaser.Math.Between(800, 1500);
    this.closed = false;
    this.finished = false;
    this.customerSeq = 1;

    this.waitingQueue = [];
    this.seatedWaiting = [];
    this.kitchenQueue = [];
    this.cooking = [];
    this.deliveryQueue = [];
    this.delivering = [];
    this.eating = [];

    this.revenue = 0;
    this.costIngredient = 0;
    this.costRare = 0;
    this.served = 0;
    this.left = 0;
    this.logLines = ['开店准备完成。顾客将自动入店点餐。'];

    this.add.text(16, 12, `白天经营 - 第 ${gameState.snapshot.day} 天`, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#fff6d8',
    });

    this.timerText = this.add.text(width - 240, 14, '', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f8f8f2',
    });

    this.infoText = this.add.text(16, 44, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f8f8f2',
      lineSpacing: 4,
    });

    this.pipelineText = this.add.text(16, 130, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#c9ffcb',
      lineSpacing: 4,
    });

    this.menuText = this.add.text(16, 232, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f8f8f2',
      lineSpacing: 4,
    });

    this.logText = this.add.text(16, 348, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#ffd166',
      lineSpacing: 4,
      wordWrap: { width: 520 },
    });

    this.add.text(560, 44, '岗位与就餐位进度', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#9cc0ff',
    });
    this.operationPanelGraphics = this.add.graphics();
    this.operationPanelText = this.add.text(560, 76, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#e5e7eb',
      lineSpacing: 8,
    });

    this.add.text(16, 504, '[1][2][3] 菜单开关  |  [Enter] 提前打烊', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#9cc0ff',
    });

    this.input.keyboard?.on('keydown-ONE', () => this.toggleMenu(0));
    this.input.keyboard?.on('keydown-TWO', () => this.toggleMenu(1));
    this.input.keyboard?.on('keydown-THREE', () => this.toggleMenu(2));
    this.input.keyboard?.on('keydown-ENTER', () => this.beginClosing(true));

    this.refreshHud();
  }

  update(_time: number, delta: number): void {
    if (this.finished) {
      return;
    }

    this.elapsedMs += delta;

    if (!this.closed && this.elapsedMs >= this.businessDurationMs) {
      this.beginClosing(false);
    }

    if (!this.closed) {
      this.processArrivals();
      this.seatCustomers();
      this.startCooking();
      this.startDelivery();
    }

    this.updateCooking(delta);
    this.updateDelivery(delta);
    this.updateEating(delta);

    if (this.closed && this.eating.length === 0) {
      this.finishDay();
      return;
    }

    this.refreshHud();
  }

  private processArrivals(): void {
    while (this.elapsedMs >= this.nextArrivalAtMs) {
      const burst = Phaser.Math.Between(1, 2);
      for (let i = 0; i < burst; i += 1) {
        const c = this.createCustomer();
        if (!c) {
          this.left += 1;
          this.pushLog('有顾客看菜单后离开（可做菜品不足）。');
          continue;
        }
        this.waitingQueue.push(c);
      }
      this.nextArrivalAtMs += Phaser.Math.Between(1100, 1900);
    }
  }

  private createCustomer(): Customer | null {
    const pref = PREFERENCES[Phaser.Math.Between(0, PREFERENCES.length - 1)];
    const recipe = this.pickRecipeByPreference(pref);
    if (!recipe) {
      return null;
    }

    return {
      id: this.customerSeq++,
      preference: pref,
      baseMood: Phaser.Math.Between(76, 98),
      arrivedAtMs: this.elapsedMs,
      dish: recipe,
    };
  }

  private pickRecipeByPreference(pref: Preference): Recipe | null {
    const state = gameState.snapshot;
    const usedIngredient = this.costIngredient + this.getCookingIngredientUse();
    const usedRare = this.costRare + this.getCookingRareUse();

    const candidates = RECIPES.filter((recipe, idx) => {
      if (!this.menuEnabled[idx]) {
        return false;
      }
      const leftI = state.ingredients - usedIngredient;
      const leftR = state.rareIngredients - usedRare;
      return leftI >= recipe.useIngredients && leftR >= recipe.useRare;
    });

    if (candidates.length === 0) {
      return null;
    }

    const scored = candidates.map((recipe) => ({
      recipe,
      score: recipe.tags.includes(pref) ? 100 + recipe.basePrice : recipe.basePrice,
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0].recipe;
  }

  private seatCustomers(): void {
    const seats = gameState.snapshot.shop.customerSeats;
    while (this.getOccupiedSeatCount() < seats && this.waitingQueue.length > 0) {
      const customer = this.waitingQueue.shift()!;
      const seatIndex = this.findFreeSeatIndex(seats);
      if (seatIndex < 0) {
        this.waitingQueue.unshift(customer);
        break;
      }
      customer.seatIndex = seatIndex;
      this.seatedWaiting.push(customer);
      this.kitchenQueue.push(customer);
    }
  }

  private startCooking(): void {
    const chefStations = gameState.snapshot.shop.chefStations;

    while (this.cooking.length < chefStations && this.kitchenQueue.length > 0) {
      const customer = this.kitchenQueue.shift()!;
      this.cooking.push({
        customer,
        leftMs: customer.dish.cookMs,
        totalMs: customer.dish.cookMs,
      });
    }
  }

  private updateCooking(delta: number): void {
    for (let i = this.cooking.length - 1; i >= 0; i -= 1) {
      const task = this.cooking[i];
      task.leftMs -= delta;
      if (task.leftMs > 0) {
        continue;
      }

      this.cooking.splice(i, 1);
      this.costIngredient += task.customer.dish.useIngredients;
      this.costRare += task.customer.dish.useRare;
      this.deliveryQueue.push(task.customer);
    }
  }

  private startDelivery(): void {
    const waiterCount = gameState.snapshot.shop.waiters;

    while (this.delivering.length < waiterCount && this.deliveryQueue.length > 0) {
      const customer = this.deliveryQueue.shift()!;
      this.delivering.push({
        customer,
        leftMs: this.deliveryMs,
        totalMs: this.deliveryMs,
      });
    }
  }

  private updateDelivery(delta: number): void {
    for (let i = this.delivering.length - 1; i >= 0; i -= 1) {
      const task = this.delivering[i];
      task.leftMs -= delta;
      if (task.leftMs > 0) {
        continue;
      }

      this.delivering.splice(i, 1);
      const seatedIdx = this.seatedWaiting.findIndex((c) => c.id === task.customer.id);
      if (seatedIdx >= 0) {
        this.seatedWaiting.splice(seatedIdx, 1);
      }
      const seatIndex = task.customer.seatIndex;
      if (seatIndex === undefined) {
        continue;
      }

      const waitSec = (this.elapsedMs - task.customer.arrivedAtMs) / 1000;
      const moodAtServe = Phaser.Math.Clamp(task.customer.baseMood - waitSec * this.moodLossPerSec, 25, 100);
      this.eating.push({
        customer: task.customer,
        seatIndex,
        leftMs: Phaser.Math.Between(task.customer.dish.eatMsMin, task.customer.dish.eatMsMax),
        totalMs: 0,
        moodAtServe,
      });
      this.eating[this.eating.length - 1].totalMs = this.eating[this.eating.length - 1].leftMs;
    }
  }

  private updateEating(delta: number): void {
    for (let i = this.eating.length - 1; i >= 0; i -= 1) {
      const task = this.eating[i];
      task.leftMs -= delta;
      if (task.leftMs > 0) {
        continue;
      }

      this.eating.splice(i, 1);
      this.served += 1;
      const factor = 0.55 + task.moodAtServe / 200;
      const earned = Math.max(1, Math.round(task.customer.dish.basePrice * factor));
      this.revenue += earned;
      task.customer.seatIndex = undefined;
    }
  }

  private beginClosing(manual: boolean): void {
    if (this.closed) {
      return;
    }
    this.closed = true;

    const dropped =
      this.waitingQueue.length +
      this.seatedWaiting.length +
      this.kitchenQueue.length +
      this.cooking.length +
      this.deliveryQueue.length +
      this.delivering.length;

    this.left += dropped;
    this.waitingQueue = [];
    this.seatedWaiting = [];
    this.kitchenQueue = [];
    this.cooking = [];
    this.deliveryQueue = [];
    this.delivering = [];

    if (manual) {
      this.pushLog('你选择提前打烊。未出餐顾客已离店，等待在吃顾客吃完后结算。');
    } else {
      this.pushLog('营业时间结束。未出餐顾客已离店，等待在吃顾客吃完后结算。');
    }
  }

  private pushLog(line: string): void {
    this.logLines.push(line);
    if (this.logLines.length > 4) {
      this.logLines.shift();
    }
  }

  private refreshHud(): void {
    const state = gameState.snapshot;
    const leftI = Math.max(0, state.ingredients - this.costIngredient);
    const leftR = Math.max(0, state.rareIngredients - this.costRare);
    const remainMs = Math.max(0, this.businessDurationMs - this.elapsedMs);

    this.timerText.setText(this.closed ? '营业结束，等待就餐完成...' : `营业剩余: ${(remainMs / 1000).toFixed(1)}s`);

    this.infoText.setText([
      `金币: ${state.gold}  |  今日收入: ${this.revenue}`,
      `库存: 普通食材 ${leftI}  稀有食材 ${leftR}`,
      `店铺配置: 顾客座位 ${state.shop.customerSeats} | 厨师工位 ${state.shop.chefStations} | 服务员 ${state.shop.waiters}`,
      `已服务: ${this.served}  |  离店: ${this.left}`,
    ]);

    this.pipelineText.setText([
      `等位区: ${this.waitingQueue.length}`,
      `就餐区(等餐): ${this.seatedWaiting.length}   就餐中: ${this.eating.length}`,
      `后厨队列: ${this.kitchenQueue.length}   制作中: ${this.cooking.length}`,
      `待送餐: ${this.deliveryQueue.length}   送餐中: ${this.delivering.length}`,
    ]);

    this.menuText.setText([
      `菜单（数字键开关）`,
      `[1] ${this.menuEnabled[0] ? 'ON ' : 'OFF'} 经典汉堡  食材1  基础价18`,
      `[2] ${this.menuEnabled[1] ? 'ON ' : 'OFF'} 双层汉堡  食材2  基础价36`,
      `[3] ${this.menuEnabled[2] ? 'ON ' : 'OFF'} 陨星汉堡  食材1+稀有1  基础价72`,
    ]);

    this.logText.setText(this.logLines.join('\n'));
    this.renderOperationProgress();
  }

  private toggleMenu(index: number): void {
    if (this.closed) {
      return;
    }
    this.menuEnabled[index] = !this.menuEnabled[index];
    this.pushLog(`已${this.menuEnabled[index] ? '上架' : '下架'} ${RECIPES[index].name}`);
    this.refreshHud();
  }

  private getCookingIngredientUse(): number {
    return this.cooking.reduce((sum, item) => sum + item.customer.dish.useIngredients, 0);
  }

  private getCookingRareUse(): number {
    return this.cooking.reduce((sum, item) => sum + item.customer.dish.useRare, 0);
  }

  private getOccupiedSeatCount(): number {
    const used = new Set<number>();
    for (const c of this.seatedWaiting) {
      if (c.seatIndex !== undefined) {
        used.add(c.seatIndex);
      }
    }
    for (const e of this.eating) {
      used.add(e.seatIndex);
    }
    return used.size;
  }

  private findFreeSeatIndex(totalSeats: number): number {
    const used = new Set<number>();
    for (const c of this.seatedWaiting) {
      if (c.seatIndex !== undefined) {
        used.add(c.seatIndex);
      }
    }
    for (const e of this.eating) {
      used.add(e.seatIndex);
    }

    for (let i = 0; i < totalSeats; i += 1) {
      if (!used.has(i)) {
        return i;
      }
    }
    return -1;
  }

  private finishDay(): void {
    if (this.finished) {
      return;
    }
    this.finished = true;

    gameState.addDayRevenue({
      gold: this.revenue,
      ingredientsCost: this.costIngredient,
      rareIngredientsCost: this.costRare,
    });
    this.scene.start('Upgrade');
  }

  private renderOperationProgress(): void {
    const x = 560;
    const barW = 150;
    const barH = 10;
    const rowGap = 20;

    this.operationPanelGraphics.clear();
    this.operationPanelGraphics.fillStyle(0x0f1728, 0.8);
    this.operationPanelGraphics.fillRect(548, 62, 396, 428);
    this.operationPanelGraphics.lineStyle(1, 0x2f4160, 1);
    this.operationPanelGraphics.strokeRect(548, 62, 396, 428);

    const shop = gameState.snapshot.shop;
    let y = 76;
    const lines: string[] = [];

    lines.push(`厨师工位 (${shop.chefStations})`);
    y += 18;
    for (let i = 0; i < shop.chefStations; i += 1) {
      const task = this.cooking[i];
      const ratio = task ? Phaser.Math.Clamp(1 - task.leftMs / task.totalMs, 0, 1) : 0;
      const status = task ? `制作中 #${task.customer.id}` : '空闲';
      lines.push(`厨师${i + 1}: ${status}`);
      this.drawBar(x + 132, y + 1, barW, barH, ratio, 0xf59e0b);
      y += rowGap;
    }

    y += 10;
    lines.push(``);
    lines.push(`服务员 (${shop.waiters})`);
    y += 18;
    for (let i = 0; i < shop.waiters; i += 1) {
      const task = this.delivering[i];
      const ratio = task ? Phaser.Math.Clamp(1 - task.leftMs / task.totalMs, 0, 1) : 0;
      const status = task ? `送餐中 #${task.customer.id}` : '空闲';
      lines.push(`服务员${i + 1}: ${status}`);
      this.drawBar(x + 132, y + 1, barW, barH, ratio, 0x60a5fa);
      y += rowGap;
    }

    y += 10;
    lines.push(``);
    lines.push(`就餐位 (${shop.customerSeats})`);
    y += 18;
    for (let i = 0; i < shop.customerSeats; i += 1) {
      const eatTask = this.eating.find((t) => t.seatIndex === i);
      const waitCustomer = this.seatedWaiting.find((c) => c.seatIndex === i);
      const ratio = eatTask ? Phaser.Math.Clamp(1 - eatTask.leftMs / eatTask.totalMs, 0, 1) : 0;
      let status = '空位';
      if (eatTask) {
        status = `就餐中 #${eatTask.customer.id}`;
      } else if (waitCustomer) {
        status = `等餐中 #${waitCustomer.id}`;
      }
      lines.push(`座位${i + 1}: ${status}`);
      this.drawBar(x + 132, y + 1, barW, barH, ratio, 0x34d399);
      y += rowGap;
      if (y > 472) {
        break;
      }
    }

    this.operationPanelText.setText(lines.join('\n'));
  }

  private drawBar(x: number, y: number, width: number, height: number, ratio: number, color: number): void {
    this.operationPanelGraphics.fillStyle(0x233047, 1);
    this.operationPanelGraphics.fillRect(x, y, width, height);
    this.operationPanelGraphics.lineStyle(1, 0x3c4f6f, 1);
    this.operationPanelGraphics.strokeRect(x, y, width, height);
    this.operationPanelGraphics.fillStyle(color, 1);
    this.operationPanelGraphics.fillRect(x + 1, y + 1, Math.max(0, (width - 2) * ratio), height - 2);
  }

}
