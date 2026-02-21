import Phaser from 'phaser';
import { gameState } from '../core/GameState';

export class UpgradeScene extends Phaser.Scene {
  private infoText!: Phaser.GameObjects.Text;

  constructor() {
    super('Upgrade');
  }

  create(): void {
    this.add.text(16, 12, `Upgrade - End of Day ${gameState.snapshot.day}`, {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffd8a8',
    });

    this.infoText = this.add.text(16, 46, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f8f8f2',
      lineSpacing: 4,
    });

    this.add.text(16, 140, '[1] Airship Firepower +1 (100 gold)', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    });
    this.add.text(16, 164, '[2] Kitchen Speed +1 (120 gold)', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    });
    this.add.text(16, 188, '[R] Reset save', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ff9b9b',
    });
    this.add.text(16, 226, '[Enter] Start next night', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c9ffcb',
    });

    this.refreshInfo('Choose upgrades, then press Enter.');

    this.input.keyboard?.on('keydown-ONE', () => this.buy(100, 'Bought Airship Firepower +1'));
    this.input.keyboard?.on('keydown-TWO', () => this.buy(120, 'Bought Kitchen Speed +1'));
    this.input.keyboard?.on('keydown-R', () => {
      gameState.reset();
      this.scene.start('Night');
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      gameState.nextDay();
      this.scene.start('Night');
    });
  }

  private buy(cost: number, successMessage: string): void {
    if (gameState.spendGold(cost)) {
      this.refreshInfo(successMessage);
      return;
    }

    this.refreshInfo('Not enough gold.');
  }

  private refreshInfo(note: string): void {
    const state = gameState.snapshot;
    this.infoText.setText([
      `Gold: ${state.gold}`,
      `Ingredients: ${state.ingredients}`,
      `Rare Ingredients: ${state.rareIngredients}`,
      '',
      note,
    ]);
  }
}
