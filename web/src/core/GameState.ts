export type Phase = 'night' | 'day' | 'upgrade';

export type AirshipUpgradeType = 'firepowerLv' | 'rateLv' | 'hullLv';
export type ShopUpgradeType =
  | 'customerSeats'
  | 'chefStations'
  | 'waiters'
  | 'expansionLevel'
  | 'waitingDecorLevel'
  | 'diningDecorLevel'
  | 'kitchenEquipmentLevel'
  | 'waiterTrainingLevel';

export interface AirshipState {
  firepowerLv: number;
  rateLv: number;
  hullLv: number;
}

export interface ShopState {
  customerSeats: number;
  chefStations: number;
  waiters: number;
  reputation: number;
  stars: number;
  expansionLevel: number;
  waitingDecorLevel: number;
  diningDecorLevel: number;
  kitchenEquipmentLevel: number;
  waiterTrainingLevel: number;
}

export interface ShopCaps {
  customerSeats: number;
  chefStations: number;
  waiters: number;
  expansionLevel: number;
  waitingDecorLevel: number;
  diningDecorLevel: number;
  kitchenEquipmentLevel: number;
  waiterTrainingLevel: number;
}

export interface PersistentState {
  day: number;
  gold: number;
  ingredients: number;
  rareIngredients: number;
  energy: number;
  phase: Phase;
  airship: AirshipState;
  shop: ShopState;
}

const STORAGE_KEY = 'airship-burger-save-v1';

const defaultState: PersistentState = {
  day: 1,
  gold: 0,
  ingredients: 0,
  rareIngredients: 0,
  energy: 0,
  phase: 'night',
  airship: {
    firepowerLv: 0,
    rateLv: 0,
    hullLv: 0,
  },
  shop: {
    customerSeats: 2,
    chefStations: 1,
    waiters: 1,
    reputation: 15,
    stars: 1,
    expansionLevel: 0,
    waitingDecorLevel: 0,
    diningDecorLevel: 0,
    kitchenEquipmentLevel: 0,
    waiterTrainingLevel: 0,
  },
};

class GameState {
  private state: PersistentState = { ...defaultState };

  constructor() {
    this.load();
  }

  get snapshot(): PersistentState {
    return { ...this.state };
  }

  reset(): void {
    this.state = { ...defaultState };
    this.save();
  }

  addNightLoot(values: { gold: number; ingredients: number; rareIngredients: number; energy: number }): void {
    this.state.gold += values.gold;
    this.state.ingredients += values.ingredients;
    this.state.rareIngredients += values.rareIngredients;
    this.state.energy += values.energy;
    this.state.phase = 'day';
    this.save();
  }

  addDayRevenue(values: { gold: number; ingredientsCost: number; rareIngredientsCost: number }): void {
    this.state.gold += values.gold;
    this.state.ingredients = Math.max(0, this.state.ingredients - values.ingredientsCost);
    this.state.rareIngredients = Math.max(0, this.state.rareIngredients - values.rareIngredientsCost);
    this.state.phase = 'upgrade';
    this.save();
  }

  spendGold(amount: number): boolean {
    if (this.state.gold < amount) {
      return false;
    }
    this.state.gold -= amount;
    this.save();
    return true;
  }

  nextDay(): void {
    this.state.day += 1;
    this.state.energy = 0;
    this.state.phase = 'night';
    this.save();
  }

  upgradeAirship(type: AirshipUpgradeType, cost: number): boolean {
    if (this.state.gold < cost) {
      return false;
    }
    this.state.gold -= cost;
    this.state.airship[type] += 1;
    this.save();
    return true;
  }

  upgradeShop(type: ShopUpgradeType, cost: number): boolean {
    if (this.state.gold < cost) {
      return false;
    }
    this.state.gold -= cost;
    this.state.shop[type] += 1;
    this.save();
    return true;
  }

  getShopCapsForStar(star: number): ShopCaps {
    const s = Math.max(1, Math.min(3, star));
    return {
      customerSeats: 1 + s, // 2,3,4
      chefStations: Math.min(3, s), // 1,2,3
      waiters: Math.min(3, s), // 1,2,3
      expansionLevel: s - 1, // 0,1,2
      waitingDecorLevel: s - 1, // 0,1,2
      diningDecorLevel: s - 1, // 0,1,2
      kitchenEquipmentLevel: s - 1, // 0,1,2
      waiterTrainingLevel: s - 1, // 0,1,2
    };
  }

  canStarUp(): { ok: boolean; reason?: string } {
    const currentStar = this.state.shop.stars;
    if (currentStar >= 3) {
      return { ok: false, reason: '已达到最高星级' };
    }

    const caps = this.getShopCapsForStar(currentStar);
    const shop = this.state.shop;
    const notDone = (Object.keys(caps) as Array<keyof ShopCaps>).find((key) => shop[key] < caps[key]);
    if (notDone) {
      return { ok: false, reason: '当前星级可建造项未完成' };
    }

    return { ok: true };
  }

  starUp(cost: number): { ok: boolean; reason?: string } {
    if (this.state.gold < cost) {
      return { ok: false, reason: '金币不足' };
    }
    const check = this.canStarUp();
    if (!check.ok) {
      return check;
    }
    this.state.gold -= cost;
    this.state.shop.stars += 1;
    this.save();
    return { ok: true };
  }

  updateShopPerformance(values: { served: number; left: number; revenue: number }): void {
    const total = values.served + values.left;
    const satisfaction = total > 0 ? values.served / total : 0.6;
    const serviceScore = (satisfaction - 0.5) * 22;
    const revenueScore = Math.min(10, values.revenue / 140);
    const delta = Math.round(serviceScore + revenueScore);

    const nextReputation = Math.max(0, Math.min(100, this.state.shop.reputation + delta));
    this.state.shop.reputation = nextReputation;
    this.save();
  }

  private load(): void {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      this.save();
      return;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<PersistentState>;
      const parsedAirship = (parsed.airship ?? {}) as Partial<AirshipState>;
      const parsedShop = (parsed.shop ?? {}) as Partial<ShopState>;
      this.state = {
        ...defaultState,
        ...parsed,
        airship: {
          ...defaultState.airship,
          ...parsedAirship,
        },
        shop: {
          ...defaultState.shop,
          ...parsedShop,
        },
      };
    } catch {
      this.state = { ...defaultState };
    }
  }

  private save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }
}

export const gameState = new GameState();
