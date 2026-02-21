import Phaser from 'phaser';
import { BootScene } from '../scenes/BootScene';
import { NightScene } from '../scenes/NightScene';
import { NightResultScene } from '../scenes/NightResultScene';
import { DayScene } from '../scenes/DayScene';
import { DayResultScene } from '../scenes/DayResultScene';
import { UpgradeScene } from '../scenes/UpgradeScene';

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: 960,
  height: 540,
  backgroundColor: '#0b0f1a',
  pixelArt: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, NightScene, NightResultScene, DayScene, DayResultScene, UpgradeScene],
};
