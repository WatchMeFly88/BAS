export type Phase = 'night' | 'day' | 'upgrade';

export interface PersistentState {
  day: number;
  gold: number;
  ingredients: number;
  rareIngredients: number;
  energy: number;
  phase: Phase;
}

const STORAGE_KEY = 'airship-burger-save-v1';

const defaultState: PersistentState = {
  day: 1,
  gold: 0,
  ingredients: 0,
  rareIngredients: 0,
  energy: 0,
  phase: 'night',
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

  private load(): void {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      this.save();
      return;
    }

    try {
      const parsed = JSON.parse(raw) as Partial<PersistentState>;
      this.state = {
        ...defaultState,
        ...parsed,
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
