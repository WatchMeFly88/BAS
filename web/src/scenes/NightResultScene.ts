import Phaser from 'phaser';

interface NightResultPayload {
  wonByTime: boolean;
  day: number;
  kills: number;
  score: number;
  hpLeft: number;
  loot: {
    gold: number;
    ingredients: number;
    rareIngredients: number;
    energy: number;
  };
  failScale: number;
}

export class NightResultScene extends Phaser.Scene {
  private continueLocked = false;

  constructor() {
    super('NightResult');
  }

  create(data: NightResultPayload): void {
    const { width, height } = this.scale;

    this.add.rectangle(width / 2, height / 2, width, height, 0x020611, 0.8);
    this.add.rectangle(width / 2, height / 2, 540, 340, 0x111a2b, 0.95).setStrokeStyle(2, 0x6dd3ff);

    this.add.text(width / 2, 130, data.wonByTime ? `Night ${data.day} Cleared` : `Night ${data.day} Failed`, {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: data.wonByTime ? '#c9ffcb' : '#ff9b9b',
    }).setOrigin(0.5);

    this.add.text(width / 2, 178, `Kills ${data.kills}   Score ${data.score}   HP Left ${data.hpLeft}`, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f8f8f2',
    }).setOrigin(0.5);

    this.add.text(width / 2, 220, `Loot  Gold ${data.loot.gold} | Ingredients ${data.loot.ingredients} | Rare ${data.loot.rareIngredients} | Energy ${data.loot.energy}`, {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#ffd166',
      align: 'center',
      wordWrap: { width: 500 },
    }).setOrigin(0.5);

    if (!data.wonByTime) {
      this.add.text(width / 2, 250, `Defeat penalty applied: x${data.failScale.toFixed(2)} loot`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#ffb3b3',
      }).setOrigin(0.5);
    }

    this.add.text(width / 2, 300, 'Press Enter / Space / Click to open shop', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    }).setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.goNext());
    this.input.keyboard?.on('keydown-SPACE', () => this.goNext());
    this.input.once('pointerdown', () => this.goNext());
  }

  private goNext(): void {
    if (this.continueLocked) {
      return;
    }
    this.continueLocked = true;
    this.scene.start('Day');
  }
}
