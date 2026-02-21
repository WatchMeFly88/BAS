import Phaser from 'phaser';
import { gameState } from '../core/GameState';

interface Bullet {
  body: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  damage: number;
}

interface VenomOrb {
  body: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  damage: number;
}

interface EnemyType {
  id: 'biter' | 'spitter' | 'elite';
  color: number;
  radius: number;
  hp: number;
  speed: number;
  touchDamage: number;
  weight: number;
}

interface Enemy {
  body: Phaser.GameObjects.Arc;
  type: EnemyType;
  hp: number;
  nextShotAt: number;
}

type DropType = 'gold' | 'ingredient' | 'rare' | 'energy';

interface Drop {
  body: Phaser.GameObjects.Arc;
  type: DropType;
  amount: number;
}

const ENEMY_TYPES: EnemyType[] = [
  { id: 'biter', color: 0xf25f5c, radius: 7, hp: 2, speed: 70, touchDamage: 8, weight: 62 },
  { id: 'spitter', color: 0x7fb069, radius: 8, hp: 3, speed: 50, touchDamage: 11, weight: 28 },
  { id: 'elite', color: 0xff8c42, radius: 11, hp: 8, speed: 42, touchDamage: 18, weight: 10 },
];

export class NightScene extends Phaser.Scene {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
  };
  private player!: Phaser.GameObjects.Rectangle;
  private pointerMarker!: Phaser.GameObjects.Arc;
  private timerText!: Phaser.GameObjects.Text;
  private statsText!: Phaser.GameObjects.Text;
  private lootText!: Phaser.GameObjects.Text;

  private bullets: Bullet[] = [];
  private venomOrbs: VenomOrb[] = [];
  private enemies: Enemy[] = [];
  private drops: Drop[] = [];

  private readonly bulletSpeed = 420;
  private readonly fireIntervalMs = 110;
  private readonly spawnIntervalMs = 650;
  private readonly touchCooldownMs = 500;
  private readonly ultimateEnergyCost = 25;
  private lastShotAt = 0;
  private lastTouchedAt = -9999;
  private leftTime = 30;
  private ended = false;

  private playerHp = 100;
  private kills = 0;
  private score = 0;
  private loot = {
    gold: 0,
    ingredients: 0,
    rareIngredients: 0,
    energy: 0,
  };

  constructor() {
    super('Night');
  }

  create(): void {
    this.leftTime = 30;
    this.ended = false;
    this.playerHp = 100;
    this.kills = 0;
    this.score = 0;
    this.lastShotAt = 0;
    this.lastTouchedAt = -9999;
    this.bullets = [];
    this.venomOrbs = [];
    this.enemies = [];
    this.drops = [];
    this.loot = {
      gold: 0,
      ingredients: 0,
      rareIngredients: 0,
      energy: 0,
    };

    const { width, height } = this.scale;
    this.add.text(16, 12, `Night ${gameState.snapshot.day}`, { fontFamily: 'monospace', fontSize: '18px', color: '#f4e9ff' });
    this.add.text(16, 34, 'WASD/Arrow move | LMB fire | Mouse aim | Space ultimate | Enter settle', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#9cc0ff',
    });

    this.timerText = this.add.text(width - 220, 16, `Time: ${this.leftTime}s`, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f8f8f2',
    });

    this.statsText = this.add.text(16, 56, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#f8f8f2',
    });

    this.lootText = this.add.text(width - 260, 42, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: '#c6ff9e',
      align: 'right',
    }).setOrigin(0, 0);

    this.player = this.add.rectangle(width / 2, height / 2, 18, 18, 0x6dd3ff).setOrigin(0.5);
    this.pointerMarker = this.add.circle(width / 2 + 24, height / 2, 3, 0xffe066);

    this.cursors = this.input.keyboard!.createCursorKeys();
    this.keys = {
      w: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      a: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      s: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      d: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      space: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
    };

    this.input.keyboard?.on('keydown-ENTER', () => {
      this.finishNight(true);
    });

    this.time.addEvent({
      delay: 1000,
      repeat: this.leftTime - 1,
      callback: () => {
        if (this.ended) {
          return;
        }
        this.leftTime -= 1;
        this.timerText.setText(`Time: ${this.leftTime}s`);
        if (this.leftTime <= 0) {
          this.finishNight(true);
        }
      },
    });

    this.time.addEvent({
      delay: this.spawnIntervalMs,
      loop: true,
      callback: () => {
        if (!this.ended) {
          this.spawnEnemy();
        }
      },
    });

    this.refreshHud();
  }

  update(_time: number, delta: number): void {
    if (this.ended) {
      return;
    }

    const dt = delta / 1000;
    this.updatePlayer(dt);
    this.tryShoot();
    this.tryUltimate();
    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.updateVenomOrbs(dt);
    this.updateDrops();
    this.refreshHud();
  }

  private updatePlayer(dt: number): void {
    const speed = 180;
    const moveX = (this.cursors.right?.isDown || this.keys.d.isDown ? 1 : 0) - (this.cursors.left?.isDown || this.keys.a.isDown ? 1 : 0);
    const moveY = (this.cursors.down?.isDown || this.keys.s.isDown ? 1 : 0) - (this.cursors.up?.isDown || this.keys.w.isDown ? 1 : 0);

    this.player.x += moveX * speed * dt;
    this.player.y += moveY * speed * dt;

    this.player.x = Phaser.Math.Clamp(this.player.x, 16, this.scale.width - 16);
    this.player.y = Phaser.Math.Clamp(this.player.y, 16, this.scale.height - 16);

    const pointer = this.input.activePointer;
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
    this.pointerMarker.setPosition(this.player.x + Math.cos(angle) * 20, this.player.y + Math.sin(angle) * 20);
  }

  private tryShoot(): void {
    const pointer = this.input.activePointer;
    if (!pointer.isDown) {
      return;
    }

    if (this.time.now - this.lastShotAt < this.fireIntervalMs) {
      return;
    }

    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
    const bulletBody = this.add.circle(this.player.x, this.player.y, 2.4, 0xffff99).setDepth(2);
    this.bullets.push({
      body: bulletBody,
      vx: Math.cos(angle) * this.bulletSpeed,
      vy: Math.sin(angle) * this.bulletSpeed,
      damage: 1,
    });
    this.lastShotAt = this.time.now;
  }

  private tryUltimate(): void {
    if (!Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      return;
    }
    if (this.loot.energy < this.ultimateEnergyCost) {
      return;
    }

    this.loot.energy -= this.ultimateEnergyCost;
    this.add.circle(this.player.x, this.player.y, 10, 0x9d4edd, 0.4).setDepth(1);
    this.cameras.main.shake(90, 0.002);

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      enemy.hp -= 5;
      if (enemy.hp <= 0) {
        this.killEnemyAt(i);
      }
    }
  }

  private updateBullets(dt: number): void {
    const pad = 12;
    const minX = -pad;
    const minY = -pad;
    const maxX = this.scale.width + pad;
    const maxY = this.scale.height + pad;

    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const bullet = this.bullets[i];
      bullet.body.x += bullet.vx * dt;
      bullet.body.y += bullet.vy * dt;

      let destroyed = false;
      for (let j = this.enemies.length - 1; j >= 0; j -= 1) {
        const enemy = this.enemies[j];
        const hit = Phaser.Math.Distance.Between(bullet.body.x, bullet.body.y, enemy.body.x, enemy.body.y) <= enemy.type.radius + bullet.body.radius;
        if (!hit) {
          continue;
        }

        enemy.hp -= bullet.damage;
        bullet.body.destroy();
        this.bullets.splice(i, 1);
        destroyed = true;

        if (enemy.hp <= 0) {
          this.killEnemyAt(j);
        }
        break;
      }
      if (destroyed) {
        continue;
      }

      const out = bullet.body.x < minX || bullet.body.x > maxX || bullet.body.y < minY || bullet.body.y > maxY;
      if (!out) {
        continue;
      }

      bullet.body.destroy();
      this.bullets.splice(i, 1);
    }
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      const distance = Phaser.Math.Distance.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y);
      const angle = Phaser.Math.Angle.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y);

      if (enemy.type.id === 'spitter' && distance < 155) {
        enemy.body.x -= Math.cos(angle) * enemy.type.speed * 0.6 * dt;
        enemy.body.y -= Math.sin(angle) * enemy.type.speed * 0.6 * dt;
      } else {
        enemy.body.x += Math.cos(angle) * enemy.type.speed * dt;
        enemy.body.y += Math.sin(angle) * enemy.type.speed * dt;
      }

      if (enemy.type.id === 'spitter' && this.time.now >= enemy.nextShotAt) {
        this.spawnVenom(enemy);
        enemy.nextShotAt = this.time.now + Phaser.Math.Between(900, 1400);
      }
    }

    const touching = this.enemies.some(
      (enemy) => Phaser.Math.Distance.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y) <= enemy.type.radius + 9,
    );
    if (touching && this.time.now - this.lastTouchedAt >= this.touchCooldownMs) {
      const contactDamage = this.enemies.reduce((sum, enemy) => {
        const hit = Phaser.Math.Distance.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y) <= enemy.type.radius + 9;
        return sum + (hit ? enemy.type.touchDamage : 0);
      }, 0);
      this.applyDamage(Math.max(1, Math.floor(contactDamage * 0.4)));
      this.lastTouchedAt = this.time.now;
    }
  }

  private updateVenomOrbs(dt: number): void {
    const pad = 14;
    const minX = -pad;
    const minY = -pad;
    const maxX = this.scale.width + pad;
    const maxY = this.scale.height + pad;

    for (let i = this.venomOrbs.length - 1; i >= 0; i -= 1) {
      const orb = this.venomOrbs[i];
      orb.body.x += orb.vx * dt;
      orb.body.y += orb.vy * dt;

      const hitPlayer = Phaser.Math.Distance.Between(orb.body.x, orb.body.y, this.player.x, this.player.y) <= 10;
      if (hitPlayer) {
        this.applyDamage(orb.damage);
        orb.body.destroy();
        this.venomOrbs.splice(i, 1);
        continue;
      }

      const out = orb.body.x < minX || orb.body.x > maxX || orb.body.y < minY || orb.body.y > maxY;
      if (!out) {
        continue;
      }
      orb.body.destroy();
      this.venomOrbs.splice(i, 1);
    }
  }

  private applyDamage(amount: number): void {
    this.playerHp = Math.max(0, this.playerHp - amount);
    this.player.setFillStyle(0xff6b6b);
    this.cameras.main.shake(80, 0.0035);
    this.tweens.add({
      targets: this.player,
      scaleX: 1.25,
      scaleY: 1.25,
      yoyo: true,
      duration: 80,
    });
    this.time.delayedCall(100, () => {
      if (!this.ended) {
        this.player.setFillStyle(0x6dd3ff);
      }
    });

    if (this.playerHp <= 0) {
      this.finishNight(false);
    }
  }

  private spawnVenom(enemy: Enemy): void {
    const angle = Phaser.Math.Angle.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y);
    const speed = 200;
    const orbBody = this.add.circle(enemy.body.x, enemy.body.y, 3.3, 0x70e000).setDepth(2);
    this.venomOrbs.push({
      body: orbBody,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage: Phaser.Math.Between(4, 7),
    });
  }

  private updateDrops(): void {
    for (let i = this.drops.length - 1; i >= 0; i -= 1) {
      const drop = this.drops[i];
      const picked = Phaser.Math.Distance.Between(drop.body.x, drop.body.y, this.player.x, this.player.y) <= 13;
      if (!picked) {
        continue;
      }

      if (drop.type === 'gold') {
        this.loot.gold += drop.amount;
      } else if (drop.type === 'ingredient') {
        this.loot.ingredients += drop.amount;
      } else if (drop.type === 'rare') {
        this.loot.rareIngredients += drop.amount;
      } else {
        this.loot.energy += drop.amount;
      }

      drop.body.destroy();
      this.drops.splice(i, 1);
    }
  }

  private spawnEnemy(): void {
    const dayScale = 1 + (gameState.snapshot.day - 1) * 0.06;
    const type = this.rollEnemyType();
    const side = Phaser.Math.Between(0, 3);
    const margin = 18;
    let x = 0;
    let y = 0;

    if (side === 0) {
      x = Phaser.Math.Between(0, this.scale.width);
      y = margin;
    } else if (side === 1) {
      x = this.scale.width - margin;
      y = Phaser.Math.Between(0, this.scale.height);
    } else if (side === 2) {
      x = Phaser.Math.Between(0, this.scale.width);
      y = this.scale.height - margin;
    } else {
      x = margin;
      y = Phaser.Math.Between(0, this.scale.height);
    }

    const body = this.add.circle(x, y, type.radius, type.color);
    this.enemies.push({
      body,
      type,
      hp: Math.max(1, Math.floor(type.hp * dayScale)),
      nextShotAt: this.time.now + Phaser.Math.Between(500, 1200),
    });
  }

  private rollEnemyType(): EnemyType {
    const elapsed = 30 - this.leftTime;
    const shift = Math.min(16, elapsed * 0.9);
    const dynamicWeights = ENEMY_TYPES.map((type) => {
      if (type.id === 'elite') {
        return type.weight + shift;
      }
      if (type.id === 'spitter') {
        return type.weight + shift * 0.5;
      }
      return Math.max(20, type.weight - shift);
    });

    const total = dynamicWeights.reduce((a, b) => a + b, 0);
    let roll = Phaser.Math.FloatBetween(0, total);
    for (let i = 0; i < ENEMY_TYPES.length; i += 1) {
      roll -= dynamicWeights[i];
      if (roll <= 0) {
        return ENEMY_TYPES[i];
      }
    }
    return ENEMY_TYPES[0];
  }

  private killEnemyAt(index: number): void {
    const enemy = this.enemies[index];
    this.kills += 1;
    this.score += enemy.type.id === 'elite' ? 20 : enemy.type.id === 'spitter' ? 8 : 5;
    this.spawnDrop(enemy);
    enemy.body.destroy();
    this.enemies.splice(index, 1);
  }

  private spawnDrop(enemy: Enemy): void {
    const roll = Phaser.Math.Between(1, 100);
    const x = enemy.body.x;
    const y = enemy.body.y;

    if (enemy.type.id === 'elite' && roll <= 45) {
      this.drops.push({ body: this.add.circle(x, y, 4, 0xf28482), type: 'rare', amount: 1 });
      return;
    }
    if (roll <= 55) {
      this.drops.push({ body: this.add.circle(x, y, 3.5, 0xf6bd60), type: 'gold', amount: Phaser.Math.Between(2, 5) });
      return;
    }
    if (roll <= 80) {
      this.drops.push({ body: this.add.circle(x, y, 3.2, 0x90be6d), type: 'ingredient', amount: 1 });
      return;
    }
    if (roll <= 96) {
      this.drops.push({ body: this.add.circle(x, y, 3.2, 0x43aa8b), type: 'energy', amount: Phaser.Math.Between(2, 4) });
    }
  }

  private refreshHud(): void {
    this.statsText.setText(`HP ${this.playerHp} | Kills ${this.kills} | Score ${this.score} | Energy ${this.loot.energy}`);
    this.lootText.setText([
      `Gold ${this.loot.gold}`,
      `Ingredients ${this.loot.ingredients}`,
      `Rare ${this.loot.rareIngredients}`,
    ]);
  }

  private finishNight(wonByTime: boolean): void {
    if (this.ended) {
      return;
    }
    this.ended = true;

    const failScale = wonByTime ? 1 : 0.55;
    const finalLoot = {
      gold: Math.floor(this.loot.gold * failScale),
      ingredients: Math.floor(this.loot.ingredients * failScale),
      rareIngredients: Math.floor(this.loot.rareIngredients * failScale),
      energy: Math.floor(this.loot.energy * failScale),
    };

    gameState.addNightLoot(finalLoot);
    this.scene.start('NightResult', {
      wonByTime,
      day: gameState.snapshot.day,
      kills: this.kills,
      score: this.score,
      hpLeft: this.playerHp,
      loot: finalLoot,
      failScale,
    });
  }
}
