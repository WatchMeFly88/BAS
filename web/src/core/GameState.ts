export type Phase = 'night' | 'day' | 'upgrade';

export type AirshipRegion = 'cabin' | 'leftWing' | 'rightWing' | 'body';
export type ModuleCategory = 'weapon' | 'shield' | 'super' | 'armor' | 'engine' | 'jump';
export type AirshipOfferType = 'item' | 'unlock_slot' | 'shop_level';

export interface AirshipItemDefinition {
  id: string;
  name: string;
  category: ModuleCategory;
  rarity: 1 | 2 | 3;
  price: number;
  damageBonus?: number;
  fireRateBonus?: number;
  hpBonus?: number;
  moveSpeedBonus?: number;
  shieldBonus?: number;
  shieldRegenBonus?: number;
  ultimatePowerBonus?: number;
  jumpDistance?: number;
  jumpCooldownMs?: number;
  jumpIFrameMs?: number;
}

export interface AirshipSlot {
  slotId: string;
  allowed: ModuleCategory[];
  unlocked: boolean;
  itemId: string | null;
}

export interface AirshipShopOffer {
  offerId: string;
  type: AirshipOfferType;
  label: string;
  cost: number;
  rarity: 1 | 2 | 3;
  itemId?: string;
  region?: AirshipRegion;
}

export interface AirshipState {
  shopLevel: number;
  lastOfferDay: number;
  offers: AirshipShopOffer[];
  inventory: Record<string, number>;
  slots: Record<AirshipRegion, AirshipSlot[]>;
}

export type ShopUpgradeType =
  | 'customerSeats'
  | 'chefStations'
  | 'waiters'
  | 'expansionLevel'
  | 'waitingDecorLevel'
  | 'diningDecorLevel'
  | 'kitchenEquipmentLevel'
  | 'waiterTrainingLevel';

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

export interface AirshipCombatStats {
  hasSuperWeapon: boolean;
  bulletDamageBonus: number;
  fireRateBonus: number;
  hpBonus: number;
  moveSpeedBonus: number;
  shieldMax: number;
  shieldRegenPerSec: number;
  ultimatePowerBonus: number;
  jumpDistance: number;
  jumpCooldownMs: number;
  jumpIFrameMs: number;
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

const STORAGE_KEY = 'airship-burger-save-v2';

export const AIRSHIP_ITEMS: Record<string, AirshipItemDefinition> = {
  starter_cannon: {
    id: 'starter_cannon',
    name: '基础机炮',
    category: 'weapon',
    rarity: 1,
    price: 0,
    damageBonus: 0,
    fireRateBonus: 0,
  },
  rapid_cannon: {
    id: 'rapid_cannon',
    name: '速射机炮',
    category: 'weapon',
    rarity: 1,
    price: 120,
    damageBonus: 0.15,
    fireRateBonus: 0.08,
  },
  heavy_cannon: {
    id: 'heavy_cannon',
    name: '重型机炮',
    category: 'weapon',
    rarity: 2,
    price: 190,
    damageBonus: 0.35,
    fireRateBonus: -0.05,
  },
  prism_lance: {
    id: 'prism_lance',
    name: '棱镜炮',
    category: 'weapon',
    rarity: 3,
    price: 280,
    damageBonus: 0.55,
    fireRateBonus: 0.03,
  },
  basic_super: {
    id: 'basic_super',
    name: '脉冲超武',
    category: 'super',
    rarity: 1,
    price: 130,
    ultimatePowerBonus: 0,
  },
  nova_super: {
    id: 'nova_super',
    name: '新星超武',
    category: 'super',
    rarity: 2,
    price: 220,
    ultimatePowerBonus: 0.35,
  },
  singular_super: {
    id: 'singular_super',
    name: '奇点超武',
    category: 'super',
    rarity: 3,
    price: 320,
    ultimatePowerBonus: 0.7,
  },
  shield_mk1: {
    id: 'shield_mk1',
    name: '护盾发生器 I',
    category: 'shield',
    rarity: 1,
    price: 130,
    shieldBonus: 26,
    shieldRegenBonus: 3,
  },
  shield_mk2: {
    id: 'shield_mk2',
    name: '护盾发生器 II',
    category: 'shield',
    rarity: 2,
    price: 210,
    shieldBonus: 40,
    shieldRegenBonus: 4,
  },
  shield_mk3: {
    id: 'shield_mk3',
    name: '护盾发生器 III',
    category: 'shield',
    rarity: 3,
    price: 300,
    shieldBonus: 58,
    shieldRegenBonus: 5,
  },
  armor_plate: {
    id: 'armor_plate',
    name: '装甲板',
    category: 'armor',
    rarity: 1,
    price: 140,
    hpBonus: 16,
  },
  reactive_armor: {
    id: 'reactive_armor',
    name: '反应装甲',
    category: 'armor',
    rarity: 2,
    price: 220,
    hpBonus: 30,
  },
  nano_armor: {
    id: 'nano_armor',
    name: '纳米护甲',
    category: 'armor',
    rarity: 3,
    price: 320,
    hpBonus: 46,
  },
  starter_engine: {
    id: 'starter_engine',
    name: '基础引擎',
    category: 'engine',
    rarity: 1,
    price: 0,
    moveSpeedBonus: 0,
  },
  boost_engine: {
    id: 'boost_engine',
    name: '增压引擎',
    category: 'engine',
    rarity: 2,
    price: 210,
    moveSpeedBonus: 26,
  },
  ion_engine: {
    id: 'ion_engine',
    name: '离子引擎',
    category: 'engine',
    rarity: 3,
    price: 310,
    moveSpeedBonus: 44,
  },
  micro_jump: {
    id: 'micro_jump',
    name: '微型跃迁器',
    category: 'jump',
    rarity: 2,
    price: 230,
    jumpDistance: 120,
    jumpCooldownMs: 2500,
    jumpIFrameMs: 340,
  },
  phase_jump: {
    id: 'phase_jump',
    name: '相位跃迁器',
    category: 'jump',
    rarity: 3,
    price: 330,
    jumpDistance: 170,
    jumpCooldownMs: 2100,
    jumpIFrameMs: 420,
  },
};

const ALL_AIRSHIP_ITEM_IDS = Object.keys(AIRSHIP_ITEMS);
const STARTER_ITEM_IDS = new Set(['starter_cannon', 'starter_engine', 'basic_super']);
const MAX_AIRSHIP_SHOP_LEVEL = 5;

const createDefaultAirshipSlots = (): Record<AirshipRegion, AirshipSlot[]> => ({
  cabin: [
    { slotId: 'cabin-1', allowed: ['shield', 'super'], unlocked: true, itemId: 'basic_super' },
    { slotId: 'cabin-2', allowed: ['shield', 'super'], unlocked: false, itemId: null },
    { slotId: 'cabin-3', allowed: ['shield', 'super'], unlocked: false, itemId: null },
  ],
  leftWing: [
    { slotId: 'left-1', allowed: ['weapon'], unlocked: true, itemId: 'starter_cannon' },
    { slotId: 'left-2', allowed: ['weapon'], unlocked: false, itemId: null },
    { slotId: 'left-3', allowed: ['weapon'], unlocked: false, itemId: null },
  ],
  rightWing: [
    { slotId: 'right-1', allowed: ['weapon'], unlocked: true, itemId: null },
    { slotId: 'right-2', allowed: ['weapon'], unlocked: false, itemId: null },
    { slotId: 'right-3', allowed: ['weapon'], unlocked: false, itemId: null },
  ],
  body: [
    { slotId: 'body-1', allowed: ['engine'], unlocked: true, itemId: 'starter_engine' },
    { slotId: 'body-2', allowed: ['armor', 'engine', 'jump'], unlocked: false, itemId: null },
    { slotId: 'body-3', allowed: ['armor', 'engine', 'jump'], unlocked: false, itemId: null },
  ],
});

const defaultState: PersistentState = {
  day: 1,
  gold: 0,
  ingredients: 0,
  rareIngredients: 0,
  energy: 0,
  phase: 'night',
  airship: {
    shopLevel: 1,
    lastOfferDay: 0,
    offers: [],
    inventory: {},
    slots: createDefaultAirshipSlots(),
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

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cloneSlots(slots: Record<AirshipRegion, AirshipSlot[]>): Record<AirshipRegion, AirshipSlot[]> {
  return {
    cabin: slots.cabin.map((slot) => ({ ...slot, allowed: [...slot.allowed] })),
    leftWing: slots.leftWing.map((slot) => ({ ...slot, allowed: [...slot.allowed] })),
    rightWing: slots.rightWing.map((slot) => ({ ...slot, allowed: [...slot.allowed] })),
    body: slots.body.map((slot) => ({ ...slot, allowed: [...slot.allowed] })),
  };
}

class GameState {
  private state: PersistentState = { ...defaultState, airship: { ...defaultState.airship, slots: createDefaultAirshipSlots() } };

  constructor() {
    this.load();
    this.ensureAirshipOffers();
  }

  get snapshot(): PersistentState {
    return {
      ...this.state,
      airship: {
        ...this.state.airship,
        inventory: { ...this.state.airship.inventory },
        offers: this.state.airship.offers.map((offer) => ({ ...offer })),
        slots: cloneSlots(this.state.airship.slots),
      },
      shop: { ...this.state.shop },
    };
  }

  reset(): void {
    this.state = {
      ...defaultState,
      airship: {
        ...defaultState.airship,
        offers: [],
        inventory: {},
        slots: createDefaultAirshipSlots(),
      },
      shop: { ...defaultState.shop },
    };
    this.ensureAirshipOffers(true);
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
    this.ensureAirshipOffers();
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
    this.ensureAirshipOffers();
    this.save();
  }

  refreshAirshipShop(): void {
    this.ensureAirshipOffers(true);
    this.save();
  }

  buyAirshipOffer(offerId: string): { ok: boolean; reason: string } {
    const offer = this.state.airship.offers.find((x) => x.offerId === offerId);
    if (!offer) {
      return { ok: false, reason: '该商品不存在。' };
    }
    if (this.state.gold < offer.cost) {
      return { ok: false, reason: '金币不足。' };
    }

    this.state.gold -= offer.cost;

    if (offer.type === 'item') {
      if (!offer.itemId) {
        return { ok: false, reason: '商品数据错误。' };
      }
      this.state.airship.inventory[offer.itemId] = (this.state.airship.inventory[offer.itemId] ?? 0) + 1;
      this.state.airship.offers = this.state.airship.offers.filter((x) => x.offerId !== offerId);
      this.save();
      return { ok: true, reason: `已购买：${offer.label}` };
    }

    if (offer.type === 'unlock_slot') {
      if (!offer.region) {
        return { ok: false, reason: '商品数据错误。' };
      }
      const unlocked = this.unlockNextSlot(offer.region);
      if (!unlocked) {
        this.state.gold += offer.cost;
        return { ok: false, reason: '该区域已无可解锁槽位。' };
      }
      this.state.airship.offers = this.state.airship.offers.filter((x) => x.offerId !== offerId);
      this.save();
      return { ok: true, reason: `已解锁：${regionLabel(offer.region)} 槽位` };
    }

    if (this.state.airship.shopLevel >= MAX_AIRSHIP_SHOP_LEVEL) {
      this.state.gold += offer.cost;
      return { ok: false, reason: '商店等级已满。' };
    }

    this.state.airship.shopLevel += 1;
    this.ensureAirshipOffers(true);
    this.save();
    return { ok: true, reason: `战机商店升级到 Lv${this.state.airship.shopLevel}，商品已刷新。` };
  }

  equipAirshipSlot(region: AirshipRegion, slotIndex: number, itemId: string | null): { ok: boolean; reason: string } {
    const regionSlots = this.state.airship.slots[region];
    const slot = regionSlots[slotIndex];
    if (!slot || !slot.unlocked) {
      return { ok: false, reason: '该槽位尚未解锁。' };
    }

    if (itemId === null) {
      if (!slot.itemId) {
        return { ok: false, reason: '该槽位没有装备。' };
      }
      this.state.airship.inventory[slot.itemId] = (this.state.airship.inventory[slot.itemId] ?? 0) + 1;
      slot.itemId = null;
      this.save();
      return { ok: true, reason: '已卸下装备。' };
    }

    const item = AIRSHIP_ITEMS[itemId];
    if (!item) {
      return { ok: false, reason: '未知装备。' };
    }
    if (!slot.allowed.includes(item.category)) {
      return { ok: false, reason: '该装备无法安装到此槽位。' };
    }
    if ((this.state.airship.inventory[itemId] ?? 0) <= 0) {
      return { ok: false, reason: '背包中没有该装备。' };
    }

    const previous = slot.itemId;
    this.state.airship.inventory[itemId] -= 1;
    if (this.state.airship.inventory[itemId] <= 0) {
      delete this.state.airship.inventory[itemId];
    }

    slot.itemId = itemId;
    if (previous) {
      this.state.airship.inventory[previous] = (this.state.airship.inventory[previous] ?? 0) + 1;
    }

    this.save();
    return { ok: true, reason: `已安装：${item.name}` };
  }

  getCompatibleInventory(region: AirshipRegion, slotIndex: number): string[] {
    const regionSlots = this.state.airship.slots[region];
    const slot = regionSlots[slotIndex];
    if (!slot || !slot.unlocked) {
      return [];
    }

    return ALL_AIRSHIP_ITEM_IDS.filter((itemId) => {
      const item = AIRSHIP_ITEMS[itemId];
      if (!item) {
        return false;
      }
      if (!slot.allowed.includes(item.category)) {
        return false;
      }
      return (this.state.airship.inventory[itemId] ?? 0) > 0;
    });
  }

  getAirshipCombatStats(): AirshipCombatStats {
    const stats: AirshipCombatStats = {
      hasSuperWeapon: false,
      bulletDamageBonus: 0,
      fireRateBonus: 0,
      hpBonus: 0,
      moveSpeedBonus: 0,
      shieldMax: 0,
      shieldRegenPerSec: 0,
      ultimatePowerBonus: 0,
      jumpDistance: 0,
      jumpCooldownMs: 0,
      jumpIFrameMs: 0,
    };

    const slots = this.state.airship.slots;
    const allSlots = [...slots.cabin, ...slots.leftWing, ...slots.rightWing, ...slots.body];
    for (const slot of allSlots) {
      if (!slot.itemId) {
        continue;
      }
      const item = AIRSHIP_ITEMS[slot.itemId];
      if (!item) {
        continue;
      }
      if (item.category === 'super') {
        stats.hasSuperWeapon = true;
      }
      stats.bulletDamageBonus += item.damageBonus ?? 0;
      stats.fireRateBonus += item.fireRateBonus ?? 0;
      stats.hpBonus += item.hpBonus ?? 0;
      stats.moveSpeedBonus += item.moveSpeedBonus ?? 0;
      stats.shieldMax += item.shieldBonus ?? 0;
      stats.shieldRegenPerSec += item.shieldRegenBonus ?? 0;
      stats.ultimatePowerBonus += item.ultimatePowerBonus ?? 0;
      if ((item.jumpDistance ?? 0) > 0) {
        stats.jumpDistance = Math.max(stats.jumpDistance, item.jumpDistance ?? 0);
        const cooldown = item.jumpCooldownMs ?? 0;
        if (stats.jumpCooldownMs <= 0) {
          stats.jumpCooldownMs = cooldown;
        } else {
          stats.jumpCooldownMs = Math.min(stats.jumpCooldownMs, cooldown);
        }
        stats.jumpIFrameMs = Math.max(stats.jumpIFrameMs, item.jumpIFrameMs ?? 0);
      }
    }

    return stats;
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
      customerSeats: 1 + s,
      chefStations: Math.min(3, s),
      waiters: Math.min(3, s),
      expansionLevel: s - 1,
      waitingDecorLevel: s - 1,
      diningDecorLevel: s - 1,
      kitchenEquipmentLevel: s - 1,
      waiterTrainingLevel: s - 1,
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

  private ensureAirshipOffers(force = false): void {
    if (!force && this.state.airship.lastOfferDay === this.state.day && this.state.airship.offers.length > 0) {
      return;
    }

    const rng = createSeededRandom(this.state.day * 1009 + this.state.airship.shopLevel * 97);
    const maxRarity = Math.min(3, Math.max(1, Math.ceil(this.state.airship.shopLevel / 2) + 1));
    const availableItems = Object.values(AIRSHIP_ITEMS).filter((item) => !STARTER_ITEM_IDS.has(item.id) && item.rarity <= maxRarity);

    const itemOffers: AirshipShopOffer[] = [];
    const itemPool = [...availableItems];
    const itemCount = Math.min(6, itemPool.length);
    for (let i = 0; i < itemCount; i += 1) {
      const index = Math.floor(rng() * itemPool.length);
      const item = itemPool.splice(index, 1)[0];
      const premium = 1 + Math.max(0, this.state.airship.shopLevel - item.rarity) * 0.05;
      itemOffers.push({
        offerId: `item-${i}-${item.id}`,
        type: 'item',
        label: item.name,
        cost: Math.floor(item.price * premium),
        rarity: item.rarity,
        itemId: item.id,
      });
    }

    const candidateRegions: AirshipRegion[] = ['cabin', 'leftWing', 'rightWing', 'body'];
    const unlockableRegions = candidateRegions.filter((region) => this.state.airship.slots[region].some((slot) => !slot.unlocked));
    const unlockOffers: AirshipShopOffer[] = [];
    if (unlockableRegions.length > 0) {
      const region = unlockableRegions[Math.floor(rng() * unlockableRegions.length)];
      const unlockCost = 130 + this.getUnlockedSlotCount(region) * 70;
      unlockOffers.push({
        offerId: `unlock-${region}`,
        type: 'unlock_slot',
        label: `${regionLabel(region)} 槽位扩展`,
        cost: unlockCost,
        rarity: 1,
        region,
      });
    }

    const shopLevelOffer: AirshipShopOffer[] = this.state.airship.shopLevel < MAX_AIRSHIP_SHOP_LEVEL
      ? [{
          offerId: 'shop-level-up',
          type: 'shop_level',
          label: `战机商店升级 Lv${this.state.airship.shopLevel} -> Lv${this.state.airship.shopLevel + 1}`,
          cost: 240 + this.state.airship.shopLevel * 150,
          rarity: Math.min(3, Math.max(1, this.state.airship.shopLevel)) as 1 | 2 | 3,
        }]
      : [];

    this.state.airship.offers = [...shopLevelOffer, ...unlockOffers, ...itemOffers];
    this.state.airship.lastOfferDay = this.state.day;
  }

  private unlockNextSlot(region: AirshipRegion): boolean {
    const regionSlots = this.state.airship.slots[region];
    const nextLockedIndex = regionSlots.findIndex((slot) => !slot.unlocked);
    if (nextLockedIndex < 0) {
      return false;
    }
    regionSlots[nextLockedIndex].unlocked = true;
    return true;
  }

  private getUnlockedSlotCount(region: AirshipRegion): number {
    return this.state.airship.slots[region].filter((slot) => slot.unlocked).length;
  }

  private load(): void {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const rawV1 = localStorage.getItem('airship-burger-save-v1');
      if (!rawV1) {
        this.save();
        return;
      }
      try {
        const parsedV1 = JSON.parse(rawV1) as Partial<PersistentState>;
        this.state = {
          ...defaultState,
          ...parsedV1,
          airship: {
            ...defaultState.airship,
            slots: createDefaultAirshipSlots(),
            inventory: {},
            offers: [],
            shopLevel: 1,
            lastOfferDay: 0,
          },
          shop: {
            ...defaultState.shop,
            ...(parsedV1.shop ?? {}),
          },
        };
        this.save();
        return;
      } catch {
        this.state = {
          ...defaultState,
          airship: { ...defaultState.airship, slots: createDefaultAirshipSlots() },
          shop: { ...defaultState.shop },
        };
        this.save();
        return;
      }
    }

    try {
      const parsed = JSON.parse(raw) as Partial<PersistentState>;
      const parsedShop = (parsed.shop ?? {}) as Partial<ShopState>;
      const parsedAirship = (parsed.airship ?? {}) as Partial<AirshipState>;

      const mergedSlots = createDefaultAirshipSlots();
      if (parsedAirship.slots) {
        for (const region of ['cabin', 'leftWing', 'rightWing', 'body'] as AirshipRegion[]) {
          const sourceSlots = parsedAirship.slots[region];
          if (!sourceSlots) {
            continue;
          }
          for (let i = 0; i < Math.min(mergedSlots[region].length, sourceSlots.length); i += 1) {
            const source = sourceSlots[i];
            const target = mergedSlots[region][i];
            target.unlocked = Boolean(source.unlocked);
            target.itemId = source.itemId ?? null;
            if (source.allowed && source.allowed.length > 0) {
              target.allowed = [...source.allowed];
            }
          }
        }
      }

      this.state = {
        ...defaultState,
        ...parsed,
        airship: {
          ...defaultState.airship,
          ...parsedAirship,
          shopLevel: Math.max(1, Math.min(MAX_AIRSHIP_SHOP_LEVEL, parsedAirship.shopLevel ?? defaultState.airship.shopLevel)),
          lastOfferDay: parsedAirship.lastOfferDay ?? 0,
          offers: (parsedAirship.offers ?? []).filter((offer): offer is AirshipShopOffer => Boolean(offer && offer.offerId && offer.type && offer.label)),
          inventory: { ...(parsedAirship.inventory ?? {}) },
          slots: mergedSlots,
        },
        shop: {
          ...defaultState.shop,
          ...parsedShop,
        },
      };
    } catch {
      this.state = {
        ...defaultState,
        airship: { ...defaultState.airship, slots: createDefaultAirshipSlots() },
        shop: { ...defaultState.shop },
      };
    }
  }

  private save(): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
  }
}

function regionLabel(region: AirshipRegion): string {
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

export const gameState = new GameState();
