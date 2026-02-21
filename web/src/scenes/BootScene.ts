import Phaser from 'phaser';
import { gameState } from '../core/GameState';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    const state = gameState.snapshot;

    if (state.phase === 'night') {
      this.scene.start('Night');
      return;
    }

    if (state.phase === 'day') {
      this.scene.start('Day');
      return;
    }

    this.scene.start('Upgrade');
  }
}
