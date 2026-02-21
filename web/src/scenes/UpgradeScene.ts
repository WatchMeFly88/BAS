import Phaser from 'phaser';
import { gameState } from '../core/GameState';

export class UpgradeScene extends Phaser.Scene {
  private infoText!: Phaser.GameObjects.Text;
  private noteText!: Phaser.GameObjects.Text;

  constructor() {
    super('Upgrade');
  }

  create(): void {
    this.add.text(16, 12, `升级结算 - 第 ${gameState.snapshot.day} 天结束`, {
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

    this.noteText = this.add.text(16, 140, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    });

    this.add.text(16, 178, '[1] 飞机火力 +1 (100 金币)', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    });
    this.add.text(16, 202, '[2] 厨具效率 +1 (120 金币)', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#9cc0ff',
    });
    this.add.text(16, 226, '[3] 顾客座位 +1 (160 金币)', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c3f0ca',
    });
    this.add.text(16, 250, '[4] 厨师工位 +1 (180 金币)', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c3f0ca',
    });
    this.add.text(16, 274, '[5] 服务员人数 +1 (170 金币)', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c3f0ca',
    });
    this.add.text(16, 312, '[R] 重置存档', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#ff9b9b',
    });
    this.add.text(16, 340, '[Enter] 开始下一夜', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#c9ffcb',
    });

    this.refreshInfo('请选择升级，然后按 Enter 继续。');

    this.input.keyboard?.on('keydown-ONE', () => this.buy(100, '飞机火力 +1'));
    this.input.keyboard?.on('keydown-TWO', () => this.buy(120, '厨具效率 +1'));
    this.input.keyboard?.on('keydown-THREE', () => this.buyShop('customerSeats', 160, '顾客座位 +1'));
    this.input.keyboard?.on('keydown-FOUR', () => this.buyShop('chefStations', 180, '厨师工位 +1'));
    this.input.keyboard?.on('keydown-FIVE', () => this.buyShop('waiters', 170, '服务员人数 +1'));
    this.input.keyboard?.on('keydown-R', () => {
      gameState.reset();
      this.scene.start('Night');
    });
    this.input.keyboard?.on('keydown-ENTER', () => {
      gameState.nextDay();
      this.scene.start('Night');
    });
  }

  private buy(cost: number, name: string): void {
    if (gameState.spendGold(cost)) {
      this.refreshInfo(`已购买：${name}`);
      return;
    }
    this.refreshInfo('金币不足。');
  }

  private buyShop(type: 'customerSeats' | 'chefStations' | 'waiters', cost: number, name: string): void {
    if (gameState.upgradeShop(type, cost)) {
      this.refreshInfo(`已购买：${name}`);
      return;
    }
    this.refreshInfo('金币不足。');
  }

  private refreshInfo(note: string): void {
    const state = gameState.snapshot;
    this.infoText.setText([
      `金币: ${state.gold}`,
      `普通食材: ${state.ingredients}`,
      `稀有食材: ${state.rareIngredients}`,
      `店铺: 座位 ${state.shop.customerSeats} | 工位 ${state.shop.chefStations} | 服务员 ${state.shop.waiters}`,
    ]);
    this.noteText.setText(note);
  }
}
