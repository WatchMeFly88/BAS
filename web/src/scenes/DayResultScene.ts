import Phaser from 'phaser';

interface DayResultPayload {
  day: number;
  earnedGold: number;
  served: number;
  left: number;
  ingredientCost: number;
  rareCost: number;
}

export class DayResultScene extends Phaser.Scene {
  private locked = false;

  constructor() {
    super('DayResult');
  }

  create(data: DayResultPayload): void {
    const { width, height } = this.scale;
    this.add.rectangle(width / 2, height / 2, width, height, 0x050811, 0.84);
    this.add.rectangle(width / 2, height / 2, 620, 360, 0x111a2b, 0.96).setStrokeStyle(2, 0xf6bd60);

    this.add.text(width / 2, 118, `第 ${data.day} 天营业结算`, {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: '#fff1c6',
    }).setOrigin(0.5);

    this.add.text(width / 2, 170, `今日收入 +${data.earnedGold} 金币`, {
      fontFamily: 'monospace',
      fontSize: '30px',
      color: '#ffd166',
    }).setOrigin(0.5);

    this.add.text(width / 2, 220, `服务顾客 ${data.served}  |  流失顾客 ${data.left}`, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#dbeafe',
    }).setOrigin(0.5);

    this.add.text(width / 2, 248, `食材消耗 普通 ${data.ingredientCost}  稀有 ${data.rareCost}`, {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#c3f0ca',
    }).setOrigin(0.5);

    this.add.text(width / 2, 302, '按 Enter / Space / 点击 进入升级页面', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    }).setOrigin(0.5);

    this.input.keyboard?.on('keydown-ENTER', () => this.goNext());
    this.input.keyboard?.on('keydown-SPACE', () => this.goNext());
    this.input.once('pointerdown', () => this.goNext());
  }

  private goNext(): void {
    if (this.locked) {
      return;
    }
    this.locked = true;
    this.scene.start('Upgrade');
  }
}
