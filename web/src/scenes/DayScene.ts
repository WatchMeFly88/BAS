import Phaser from 'phaser';
import { gameState } from '../core/GameState';

type Preference = '实惠' | '大份' | '稀有';
type SeatState = 'free' | 'waiting_food' | 'eating' | 'dirty';
type WaiterTaskType = 'delivery' | 'cleaning';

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
}

interface Seat {
  index: number;
  state: SeatState;
  customer?: Customer;
  eatingLeftMs: number;
  eatingTotalMs: number;
  moodAtServe: number;
}

interface CookingTask {
  customer: Customer;
  seatIndex: number;
  leftMs: number;
  totalMs: number;
}

interface WaiterTask {
  type: WaiterTaskType;
  seatIndex: number;
  customerId?: number;
  leftMs: number;
  totalMs: number;
}

interface WorkerSlot<T> {
  index: number;
  task?: T;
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
  private timerText!: Phaser.GameObjects.Text;
  private headlineText!: Phaser.GameObjects.Text;
  private uiGraphics!: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.Text[] = [];
  private pauseOverlay!: Phaser.GameObjects.Container;
  private pauseInfoText!: Phaser.GameObjects.Text;

  private readonly businessDurationMs = 45_000;
  private readonly moodLossPerSecBase = 3.4;
  private readonly deliveryMsBase = 1300;
  private readonly cleaningMsBase = 1600;

  private elapsedMs = 0;
  private nextArrivalAtMs = 0;
  private closed = false;
  private finished = false;
  private isPaused = false;
  private customerSeq = 1;

  private waitingQueue: Customer[] = [];
  private kitchenQueue: Array<{ customer: Customer; seatIndex: number }> = [];
  private readyForDelivery: Array<{ customer: Customer; seatIndex: number }> = [];
  private cleaningQueue: number[] = [];

  private chefSlots: WorkerSlot<CookingTask>[] = [];
  private waiterSlots: WorkerSlot<WaiterTask>[] = [];
  private seats: Seat[] = [];

  private revenue = 0;
  private costIngredient = 0;
  private costRare = 0;
  private served = 0;
  private left = 0;
  private menuEnabled = [true, true, true];
  private logLines: string[] = [];

  constructor() {
    super('Day');
  }

  create(): void {
    this.resetRunState();
    this.setupUi();
    this.bindInput();
    this.refreshUi();
  }

  update(_time: number, delta: number): void {
    if (this.finished || this.isPaused) {
      return;
    }

    this.elapsedMs += delta;
    if (!this.closed && this.elapsedMs >= this.businessDurationMs) {
      this.beginClosing(false);
    }

    if (!this.closed) {
      this.processArrivals();
      this.assignWaitingToSeats();
      this.assignChefTasks();
    }

    this.assignWaiterTasks();
    this.updateChefs(delta);
    this.assignWaiterTasks();
    this.updateWaiters(delta);
    this.updateSeatsEating(delta);
    this.assignWaiterTasks();

    if (this.closed && this.hasNoActiveDining()) {
      this.finishDay();
      return;
    }

    this.refreshUi();
  }

  private resetRunState(): void {
    this.elapsedMs = 0;
    this.nextArrivalAtMs = this.computeNextArrivalDeltaMs();
    this.closed = false;
    this.finished = false;
    this.isPaused = false;
    this.customerSeq = 1;

    this.waitingQueue = [];
    this.kitchenQueue = [];
    this.readyForDelivery = [];
    this.cleaningQueue = [];
    this.revenue = 0;
    this.costIngredient = 0;
    this.costRare = 0;
    this.served = 0;
    this.left = 0;
    this.logLines = ['营业开始。顾客将自动入店点餐。'];

    this.rebuildStations();
    this.spawnInitialCustomers();
  }

  private rebuildStations(): void {
    const shop = gameState.snapshot.shop;
    this.seats = Array.from({ length: shop.customerSeats }, (_, idx) => ({
      index: idx,
      state: 'free',
      eatingLeftMs: 0,
      eatingTotalMs: 0,
      moodAtServe: 0,
    }));
    this.chefSlots = Array.from({ length: shop.chefStations }, (_, idx) => ({ index: idx }));
    this.waiterSlots = Array.from({ length: shop.waiters }, (_, idx) => ({ index: idx }));
  }

  private setupUi(): void {
    const { width } = this.scale;
    this.add.text(16, 12, `白天经营 - 第 ${gameState.snapshot.day} 天`, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#fff6d8',
    });
    this.timerText = this.add.text(width - 260, 14, '', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f8f8f2',
    });
    this.headlineText = this.add.text(16, 38, 'Esc/P 暂停（查看经营信息与菜单管理）', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#9cc0ff',
    });

    this.uiGraphics = this.add.graphics();
    this.pauseOverlay = this.createPauseOverlay();
  }

  private bindInput(): void {
    this.input.keyboard?.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard?.on('keydown-P', () => this.togglePause());
    this.input.keyboard?.on('keydown-ENTER', () => this.beginClosing(true));
    this.input.keyboard?.on('keydown-ONE', () => this.toggleMenuFromPause(0));
    this.input.keyboard?.on('keydown-TWO', () => this.toggleMenuFromPause(1));
    this.input.keyboard?.on('keydown-THREE', () => this.toggleMenuFromPause(2));
  }

  private processArrivals(): void {
    while (this.elapsedMs >= this.nextArrivalAtMs) {
      const burst = this.computeArrivalBurst();
      for (let i = 0; i < burst; i += 1) {
        const customer = this.createCustomer();
        if (!customer) {
          this.left += 1;
          this.pushLog('有顾客看菜单后离开（当前菜单无法满足）。');
          continue;
        }
        this.waitingQueue.push(customer);
      }
      this.nextArrivalAtMs += this.computeNextArrivalDeltaMs();
    }
  }

  private spawnInitialCustomers(): void {
    const initial = Phaser.Math.Between(1, 2);
    for (let i = 0; i < initial; i += 1) {
      const customer = this.createCustomer();
      if (!customer) {
        continue;
      }
      this.waitingQueue.push(customer);
    }
    if (this.waitingQueue.length > 0) {
      this.pushLog(`开店即有 ${this.waitingQueue.length} 位顾客到店。`);
    }
  }

  private computeTrafficFactor(): number {
    const shop = gameState.snapshot.shop;
    const reputationFactor = 0.6 + shop.reputation / 100;
    const starFactor = 1 + (shop.stars - 1) * 0.12;
    const expansionFactor = 1 + shop.expansionLevel * 0.15;
    return Math.max(0.45, reputationFactor * starFactor * expansionFactor);
  }

  private computeNextArrivalDeltaMs(): number {
    const factor = this.computeTrafficFactor();
    const base = Phaser.Math.Between(3200, 5200);
    return Math.max(900, Math.floor(base / factor));
  }

  private computeArrivalBurst(): number {
    const factor = this.computeTrafficFactor();
    const chanceTwo = Phaser.Math.Clamp((factor - 0.95) * 0.3, 0, 0.4);
    return Math.random() < chanceTwo ? 2 : 1;
  }

  private createCustomer(): Customer | null {
    const preference = PREFERENCES[Phaser.Math.Between(0, PREFERENCES.length - 1)];
    const dish = this.pickRecipeByPreference(preference);
    if (!dish) {
      return null;
    }
    return {
      id: this.customerSeq++,
      preference,
      baseMood: Phaser.Math.Between(76, 98),
      arrivedAtMs: this.elapsedMs,
      dish,
    };
  }

  private pickRecipeByPreference(pref: Preference): Recipe | null {
    const state = gameState.snapshot;
    const usedIngredient = this.costIngredient + this.chefSlots.reduce((sum, slot) => sum + (slot.task?.customer.dish.useIngredients ?? 0), 0);
    const usedRare = this.costRare + this.chefSlots.reduce((sum, slot) => sum + (slot.task?.customer.dish.useRare ?? 0), 0);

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
      score: (recipe.tags.includes(pref) ? 100 : 0) + recipe.basePrice,
    }));
    scored.sort((a, b) => b.score - a.score);
    return scored[0].recipe;
  }

  private assignWaitingToSeats(): void {
    for (const seat of this.seats) {
      if (seat.state !== 'free') {
        continue;
      }
      const customer = this.waitingQueue.shift();
      if (!customer) {
        break;
      }
      seat.state = 'waiting_food';
      seat.customer = customer;
      this.kitchenQueue.push({ customer, seatIndex: seat.index });
    }
  }

  private assignChefTasks(): void {
    for (const slot of this.chefSlots) {
      if (slot.task || this.kitchenQueue.length === 0) {
        continue;
      }
      const next = this.kitchenQueue.shift()!;
      slot.task = {
        customer: next.customer,
        seatIndex: next.seatIndex,
        leftMs: this.getCookMs(next.customer.dish.cookMs),
        totalMs: this.getCookMs(next.customer.dish.cookMs),
      };
    }
  }

  private assignWaiterTasks(): void {
    for (const slot of this.waiterSlots) {
      if (slot.task) {
        continue;
      }
      if (this.readyForDelivery.length > 0) {
        const next = this.readyForDelivery.shift()!;
        slot.task = {
          type: 'delivery',
          seatIndex: next.seatIndex,
          customerId: next.customer.id,
          leftMs: this.getDeliveryMs(),
          totalMs: this.getDeliveryMs(),
        };
        continue;
      }
      if (this.cleaningQueue.length > 0) {
        const seatIndex = this.cleaningQueue.shift()!;
        slot.task = {
          type: 'cleaning',
          seatIndex,
          leftMs: this.getCleaningMs(),
          totalMs: this.getCleaningMs(),
        };
      }
    }
  }

  private updateChefs(delta: number): void {
    for (const slot of this.chefSlots) {
      if (!slot.task) {
        continue;
      }
      slot.task.leftMs -= delta;
      if (slot.task.leftMs > 0) {
        continue;
      }
      this.costIngredient += slot.task.customer.dish.useIngredients;
      this.costRare += slot.task.customer.dish.useRare;
      this.readyForDelivery.push({
        customer: slot.task.customer,
        seatIndex: slot.task.seatIndex,
      });
      slot.task = undefined;
    }
  }

  private updateWaiters(delta: number): void {
    for (const slot of this.waiterSlots) {
      if (!slot.task) {
        continue;
      }
      slot.task.leftMs -= delta;
      if (slot.task.leftMs > 0) {
        continue;
      }

      if (slot.task.type === 'delivery') {
        const seat = this.seats[slot.task.seatIndex];
        const customer = seat.customer;
        if (seat && seat.state === 'waiting_food' && customer && customer.id === slot.task.customerId) {
          seat.state = 'eating';
          seat.eatingTotalMs = Phaser.Math.Between(customer.dish.eatMsMin, customer.dish.eatMsMax);
          seat.eatingLeftMs = seat.eatingTotalMs;
          const waitSec = (this.elapsedMs - customer.arrivedAtMs) / 1000;
          seat.moodAtServe = Phaser.Math.Clamp(customer.baseMood - waitSec * this.getMoodLossPerSec(), 25, 100);
        }
      } else {
        const seat = this.seats[slot.task.seatIndex];
        if (seat && seat.state === 'dirty') {
          seat.state = 'free';
          seat.customer = undefined;
          seat.eatingLeftMs = 0;
          seat.eatingTotalMs = 0;
          seat.moodAtServe = 0;
        }
      }
      slot.task = undefined;
    }
  }

  private updateSeatsEating(delta: number): void {
    for (const seat of this.seats) {
      if (seat.state !== 'eating' || !seat.customer) {
        continue;
      }
      seat.eatingLeftMs -= delta;
      if (seat.eatingLeftMs > 0) {
        continue;
      }

      const factor = 0.55 + seat.moodAtServe / 200;
      const earned = Math.max(1, Math.round(seat.customer.dish.basePrice * factor));
      this.revenue += earned;
      this.served += 1;
      seat.state = 'dirty';
      seat.eatingLeftMs = 0;
      seat.eatingTotalMs = 0;
      this.cleaningQueue.push(seat.index);
    }
  }

  private beginClosing(manual: boolean): void {
    if (this.closed) {
      return;
    }
    this.closed = true;

    let dropped = this.waitingQueue.length + this.kitchenQueue.length + this.readyForDelivery.length;
    this.waitingQueue = [];
    this.kitchenQueue = [];
    this.readyForDelivery = [];

    for (const slot of this.chefSlots) {
      if (slot.task) {
        dropped += 1;
      }
      slot.task = undefined;
    }
    for (const slot of this.waiterSlots) {
      if (slot.task && slot.task.type === 'delivery') {
        dropped += 1;
        slot.task = undefined;
      }
    }

    for (const seat of this.seats) {
      if (seat.state === 'waiting_food') {
        dropped += 1;
        seat.state = 'free';
        seat.customer = undefined;
      }
    }

    this.left += dropped;
    this.pushLog(
      manual
        ? '你选择提前打烊。未出餐顾客离店，等待就餐与清桌完成后结算。'
        : '营业时间结束。未出餐顾客离店，等待就餐与清桌完成后结算。',
    );
  }

  private hasNoActiveDining(): boolean {
    const seatsBusy = this.seats.some((seat) => seat.state !== 'free');
    const waiterBusy = this.waiterSlots.some((slot) => Boolean(slot.task));
    const cleanersQueued = this.cleaningQueue.length > 0;
    return !seatsBusy && !waiterBusy && !cleanersQueued;
  }

  private togglePause(): void {
    if (this.finished) {
      return;
    }
    this.isPaused = !this.isPaused;
    this.pauseOverlay.setVisible(this.isPaused);
    if (this.isPaused) {
      this.refreshPauseInfo();
    }
  }

  private toggleMenuFromPause(index: number): void {
    if (!this.isPaused || this.closed) {
      return;
    }
    this.menuEnabled[index] = !this.menuEnabled[index];
    this.pushLog(`已${this.menuEnabled[index] ? '上架' : '下架'} ${RECIPES[index].name}`);
    this.refreshPauseInfo();
  }

  private refreshPauseInfo(): void {
    const state = gameState.snapshot;
    const leftI = Math.max(0, state.ingredients - this.costIngredient);
    const leftR = Math.max(0, state.rareIngredients - this.costRare);
    this.pauseInfoText.setText([
      '经营信息',
      `收入: ${this.revenue}  已服务: ${this.served}  离店: ${this.left}`,
      `库存: 普通食材 ${leftI}  稀有食材 ${leftR}`,
      `店铺: 口碑 ${state.shop.reputation}  星级 ${state.shop.stars}  扩建 ${state.shop.expansionLevel}`,
      `队列: 等位 ${this.waitingQueue.length}  后厨 ${this.kitchenQueue.length}  待送 ${this.readyForDelivery.length}`,
      `加成: 心情衰减 ${this.getMoodLossPerSec().toFixed(2)}/s  出餐x${(this.getCookMs(1000) / 1000).toFixed(2)}  送餐x${(this.getDeliveryMs() / this.deliveryMsBase).toFixed(2)}`,
      '',
      '菜单上下架（仅暂停时可操作）',
      `[1] ${this.menuEnabled[0] ? 'ON ' : 'OFF'} 经典汉堡`,
      `[2] ${this.menuEnabled[1] ? 'ON ' : 'OFF'} 双层汉堡`,
      `[3] ${this.menuEnabled[2] ? 'ON ' : 'OFF'} 陨星汉堡`,
      '',
      'Esc/P 继续  |  Enter 提前打烊',
    ]);
  }

  private refreshUi(): void {
    const remainMs = Math.max(0, this.businessDurationMs - this.elapsedMs);
    this.timerText.setText(this.closed ? '营业结束，清盘中...' : `营业剩余: ${(remainMs / 1000).toFixed(1)}s`);
    this.headlineText.setText(`收入 ${this.revenue} | 已服务 ${this.served} | 离店 ${this.left}`);
    this.renderOperationBoard();
    if (this.isPaused) {
      this.refreshPauseInfo();
    }
  }

  private renderOperationBoard(): void {
    this.uiGraphics.clear();
    this.hideAllLabels();

    const zones = [
      { title: '后厨区', x: 16, w: 220 },
      { title: '传菜区', x: 252, w: 220 },
      { title: '就餐区', x: 488, w: 220 },
      { title: '等位区', x: 724, w: 220 },
    ];
    for (const zone of zones) {
      this.uiGraphics.fillStyle(0x0f1728, 0.85);
      this.uiGraphics.fillRect(zone.x, 64, zone.w, 430);
      this.uiGraphics.lineStyle(1, 0x2f4160, 1);
      this.uiGraphics.strokeRect(zone.x, 64, zone.w, 430);
      this.useLabel(zone.x + 8, 72, zone.title, '#93c5fd', 13);
    }

    this.renderChefCards(16, 96, 220);
    this.renderWaiterCards(252, 96, 220);
    this.renderDiningCards(488, 96, 220);
    this.renderWaitingCards(724, 96, 220);
  }

  private renderChefCards(x: number, y: number, _w: number): void {
    for (const slot of this.chefSlots) {
      this.drawCard(x + 8, y, 204, 58);
      const status = slot.task ? `制作中 #${slot.task.customer.id}` : '空闲';
      const ratio = slot.task ? Phaser.Math.Clamp(1 - slot.task.leftMs / slot.task.totalMs, 0, 1) : 0;
      this.useLabel(x + 14, y + 8, `厨师${slot.index + 1}  ${status}`, '#e5e7eb', 12);
      this.drawBar(x + 14, y + 34, 188, 10, ratio, 0xf59e0b);
      y += 66;
    }
  }

  private renderWaiterCards(x: number, y: number, _w: number): void {
    for (const slot of this.waiterSlots) {
      this.drawCard(x + 8, y, 204, 58);
      let status = '空闲';
      let ratio = 0;
      if (slot.task) {
        status = slot.task.type === 'delivery' ? `送餐中 座位${slot.task.seatIndex + 1}` : `清桌中 座位${slot.task.seatIndex + 1}`;
        ratio = Phaser.Math.Clamp(1 - slot.task.leftMs / slot.task.totalMs, 0, 1);
      }
      this.useLabel(x + 14, y + 8, `服务员${slot.index + 1}  ${status}`, '#e5e7eb', 12);
      this.drawBar(x + 14, y + 34, 188, 10, ratio, 0x60a5fa);
      y += 66;
    }
  }

  private renderDiningCards(x: number, y: number, _w: number): void {
    for (const seat of this.seats) {
      this.drawCard(x + 8, y, 204, 72);
      const title = `座位${seat.index + 1}`;
      this.useLabel(x + 14, y + 8, title, '#e5e7eb', 12);

      if (seat.state === 'free') {
        this.useLabel(x + 14, y + 24, '空位', '#94a3b8', 12);
        this.drawBar(x + 14, y + 40, 188, 8, 0, 0x34d399);
        this.drawBar(x + 14, y + 52, 188, 8, 0, 0xeab308);
      } else if (seat.state === 'dirty') {
        this.useLabel(x + 14, y + 24, '待清理', '#fca5a5', 12);
        this.drawBar(x + 14, y + 40, 188, 8, 0, 0x34d399);
        this.drawBar(x + 14, y + 52, 188, 8, 0, 0xeab308);
      } else if (seat.customer) {
        const customer = seat.customer;
        const status = seat.state === 'waiting_food' ? `等餐中 #${customer.id}` : `就餐中 #${customer.id}`;
        this.useLabel(x + 14, y + 24, `${status} ${customer.preference}`, '#cbd5e1', 11);
        const eatRatio =
          seat.state === 'eating' && seat.eatingTotalMs > 0
            ? Phaser.Math.Clamp(1 - seat.eatingLeftMs / seat.eatingTotalMs, 0, 1)
            : 0;
        const mood = seat.state === 'eating' ? seat.moodAtServe : this.currentMoodFor(customer);
        const moodRatio = Phaser.Math.Clamp(mood / 100, 0, 1);
        this.drawBar(x + 14, y + 40, 188, 8, eatRatio, 0x34d399);
        this.drawBar(x + 14, y + 52, 188, 8, moodRatio, 0xeab308);
      }
      y += 80;
    }
  }

  private renderWaitingCards(x: number, y: number, _w: number): void {
    const preview = this.waitingQueue.slice(0, 7);
    this.useLabel(x + 14, y, `当前等位: ${this.waitingQueue.length}`, '#e5e7eb', 12);
    y += 24;
    for (const c of preview) {
      this.drawCard(x + 8, y, 204, 44);
      this.useLabel(x + 14, y + 8, `#${c.id} ${c.preference}`, '#cbd5e1', 12);
      this.useLabel(x + 14, y + 24, `${c.dish.name}`, '#94a3b8', 11);
      y += 52;
    }
  }

  private currentMoodFor(customer: Customer): number {
    const waitSec = (this.elapsedMs - customer.arrivedAtMs) / 1000;
    return Phaser.Math.Clamp(customer.baseMood - waitSec * this.getMoodLossPerSec(), 25, 100);
  }

  private getMoodLossPerSec(): number {
    const shop = gameState.snapshot.shop;
    const reduction = (shop.waitingDecorLevel + shop.diningDecorLevel) * 0.08;
    return this.moodLossPerSecBase * Math.max(0.55, 1 - reduction);
  }

  private getCookMs(base: number): number {
    const shop = gameState.snapshot.shop;
    const factor = Math.max(0.5, 1 - shop.kitchenEquipmentLevel * 0.12);
    return Math.floor(base * factor);
  }

  private getDeliveryMs(): number {
    const shop = gameState.snapshot.shop;
    const factor = Math.max(0.55, 1 - shop.waiterTrainingLevel * 0.12);
    return Math.floor(this.deliveryMsBase * factor);
  }

  private getCleaningMs(): number {
    const shop = gameState.snapshot.shop;
    const factor = Math.max(0.5, 1 - shop.waiterTrainingLevel * 0.14);
    return Math.floor(this.cleaningMsBase * factor);
  }

  private pushLog(line: string): void {
    this.logLines.push(line);
    if (this.logLines.length > 3) {
      this.logLines.shift();
    }
  }

  private drawCard(x: number, y: number, w: number, h: number): void {
    this.uiGraphics.fillStyle(0x18243a, 0.95);
    this.uiGraphics.fillRect(x, y, w, h);
    this.uiGraphics.lineStyle(1, 0x365173, 1);
    this.uiGraphics.strokeRect(x, y, w, h);
  }

  private drawBar(x: number, y: number, w: number, h: number, ratio: number, color: number): void {
    this.uiGraphics.fillStyle(0x223047, 1);
    this.uiGraphics.fillRect(x, y, w, h);
    this.uiGraphics.lineStyle(1, 0x3c4f6f, 1);
    this.uiGraphics.strokeRect(x, y, w, h);
    this.uiGraphics.fillStyle(color, 1);
    this.uiGraphics.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * ratio), h - 2);
  }

  private useLabel(x: number, y: number, text: string, color: string, size: number): void {
    const idx = this.nextLabelIdx++;
    if (!this.labels[idx]) {
      this.labels[idx] = this.add.text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: `${size}px`,
        color,
      });
    } else {
      this.labels[idx].setPosition(x, y).setText(text).setColor(color).setFontSize(size);
      this.labels[idx].setVisible(true);
    }
  }

  private nextLabelIdx = 0;

  private hideAllLabels(): void {
    this.nextLabelIdx = 0;
    for (const label of this.labels) {
      label.setVisible(false);
    }
  }

  private createPauseOverlay(): Phaser.GameObjects.Container {
    const { width, height } = this.scale;
    const bg = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);
    const panel = this.add.rectangle(width / 2, height / 2, 760, 420, 0x111a2b, 0.95).setStrokeStyle(2, 0x6dd3ff);
    const title = this.add.text(width / 2, 96, '白天经营 - 暂停', {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: '#f8f8f2',
    }).setOrigin(0.5);
    this.pauseInfoText = this.add.text(width / 2 - 340, 130, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#dbeafe',
      lineSpacing: 8,
      wordWrap: { width: 680 },
    });
    const c = this.add.container(0, 0, [bg, panel, title, this.pauseInfoText]);
    c.setDepth(30);
    c.setVisible(false);
    return c;
  }

  private finishDay(): void {
    if (this.finished) {
      return;
    }
    this.finished = true;
    gameState.updateShopPerformance({
      served: this.served,
      left: this.left,
      revenue: this.revenue,
    });
    gameState.addDayRevenue({
      gold: this.revenue,
      ingredientsCost: this.costIngredient,
      rareIngredientsCost: this.costRare,
    });
    this.scene.start('DayResult', {
      day: gameState.snapshot.day,
      earnedGold: this.revenue,
      served: this.served,
      left: this.left,
      ingredientCost: this.costIngredient,
      rareCost: this.costRare,
    });
  }
}
