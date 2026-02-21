import Phaser from 'phaser';
import { gameState } from '../core/GameState';

interface Recipe {
  name: string;
  useIngredients: number;
  useRare: number;
  reward: number;
}

const recipes: Recipe[] = [
  { name: 'Classic Burger', useIngredients: 1, useRare: 0, reward: 20 },
  { name: 'Double Burger', useIngredients: 2, useRare: 0, reward: 38 },
  { name: 'Meteor Burger', useIngredients: 1, useRare: 1, reward: 72 },
];

export class DayScene extends Phaser.Scene {
  private infoText!: Phaser.GameObjects.Text;
  private resultText!: Phaser.GameObjects.Text;
  private revenue = 0;
  private costIngredient = 0;
  private costRare = 0;

  constructor() {
    super('Day');
  }

  create(): void {
    this.add.text(16, 12, `Day ${gameState.snapshot.day} - Burger Shop`, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#fff6d8',
    });

    this.infoText = this.add.text(16, 44, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c9ffcb',
      lineSpacing: 4,
    });

    this.resultText = this.add.text(16, 130, 'Click recipe keys: [1] [2] [3] then [Enter] to close day', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    });

    this.refreshInfo();

    this.input.keyboard?.on('keydown-ONE', () => this.tryCook(0));
    this.input.keyboard?.on('keydown-TWO', () => this.tryCook(1));
    this.input.keyboard?.on('keydown-THREE', () => this.tryCook(2));
    this.input.keyboard?.on('keydown-ENTER', () => this.finishDay());

    this.add.text(16, 190, '[1] Classic  -1 ingredients  +20 gold', { fontFamily: 'monospace', fontSize: '13px', color: '#f8f8f2' });
    this.add.text(16, 210, '[2] Double   -2 ingredients  +38 gold', { fontFamily: 'monospace', fontSize: '13px', color: '#f8f8f2' });
    this.add.text(16, 230, '[3] Meteor   -1 ingredients -1 rare +72 gold', { fontFamily: 'monospace', fontSize: '13px', color: '#f8f8f2' });
  }

  private tryCook(index: number): void {
    const recipe = recipes[index];
    const state = gameState.snapshot;
    const availableIngredients = state.ingredients - this.costIngredient;
    const availableRare = state.rareIngredients - this.costRare;

    if (availableIngredients < recipe.useIngredients || availableRare < recipe.useRare) {
      this.resultText.setText(`Not enough materials for ${recipe.name}`);
      return;
    }

    this.costIngredient += recipe.useIngredients;
    this.costRare += recipe.useRare;
    this.revenue += recipe.reward;
    this.resultText.setText(`Cooked ${recipe.name}. Revenue +${recipe.reward}`);
    this.refreshInfo();
  }

  private refreshInfo(): void {
    const state = gameState.snapshot;
    const ingredientsLeft = state.ingredients - this.costIngredient;
    const rareLeft = state.rareIngredients - this.costRare;

    this.infoText.setText([
      `Gold: ${state.gold}`,
      `Ingredients: ${ingredientsLeft}`,
      `Rare Ingredients: ${rareLeft}`,
      `Current Revenue: ${this.revenue}`,
    ]);
  }

  private finishDay(): void {
    gameState.addDayRevenue({
      gold: this.revenue,
      ingredientsCost: this.costIngredient,
      rareIngredientsCost: this.costRare,
    });

    this.scene.start('Upgrade');
  }
}
