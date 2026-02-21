import Phaser from 'phaser';

interface NightResultPayload {
  wonByTime: boolean;
  day: number;
  kills: number;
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

    this.add.text(width / 2, 130, data.wonByTime ? `第 ${data.day} 夜 - 生还` : `第 ${data.day} 夜 - 击坠`, {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: data.wonByTime ? '#c9ffcb' : '#ff9b9b',
    }).setOrigin(0.5);

    this.add.text(width / 2, 178, `击杀 ${data.kills}   剩余生命 ${data.hpLeft}`, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f8f8f2',
    }).setOrigin(0.5);

    this.add.text(width / 2, 220, `夜间掉落  普通食材 ${data.loot.ingredients} | 稀有食材 ${data.loot.rareIngredients} | 能量 ${data.loot.energy}`, {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#ffd166',
      align: 'center',
      wordWrap: { width: 500 },
    }).setOrigin(0.5);

    if (!data.wonByTime) {
      this.add.text(width / 2, 250, `失败收益折损：x${data.failScale.toFixed(2)}`, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#ffb3b3',
      }).setOrigin(0.5);
    }

    this.add.text(width / 2, 300, '按 Enter / Space / 点击 进入白天经营', {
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
