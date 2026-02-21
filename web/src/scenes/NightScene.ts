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
  id: 'biter' | 'spitter' | 'elite' | 'rayelite';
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
  chargingUntil: number;
  shotTargetX: number;
  shotTargetY: number;
  aimLine?: Phaser.GameObjects.Line;
  aimTween?: Phaser.Tweens.Tween;
}

type DropType = 'ingredient' | 'rare' | 'energy';

interface Drop {
  body: Phaser.GameObjects.Arc;
  type: DropType;
  amount: number;
}

const ENEMY_TYPES: EnemyType[] = [
  { id: 'biter', color: 0xf25f5c, radius: 7, hp: 2, speed: 70, touchDamage: 8, weight: 56 },
  { id: 'spitter', color: 0x7fb069, radius: 8, hp: 3, speed: 50, touchDamage: 11, weight: 26 },
  { id: 'elite', color: 0xff8c42, radius: 11, hp: 8, speed: 42, touchDamage: 18, weight: 12 },
  { id: 'rayelite', color: 0x48cae4, radius: 10, hp: 9, speed: 40, touchDamage: 15, weight: 6 },
];

export class NightScene extends Phaser.Scene {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
    space: Phaser.Input.Keyboard.Key;
    f: Phaser.Input.Keyboard.Key;
    pause: Phaser.Input.Keyboard.Key;
  };
  private player!: Phaser.GameObjects.Rectangle;
  private pointerMarker!: Phaser.GameObjects.Arc;
  private timerText!: Phaser.GameObjects.Text;
  private statsText!: Phaser.GameObjects.Text;
  private lootText!: Phaser.GameObjects.Text;
  private pauseMenu!: Phaser.GameObjects.Container;
  private hpBarBg!: Phaser.GameObjects.Rectangle;
  private hpBarFill!: Phaser.GameObjects.Rectangle;
  private hpBarLabel!: Phaser.GameObjects.Text;
  private shieldBarBg!: Phaser.GameObjects.Rectangle;
  private shieldBarFill!: Phaser.GameObjects.Rectangle;
  private shieldBarLabel!: Phaser.GameObjects.Text;
  private energyBarBg!: Phaser.GameObjects.Rectangle;
  private energyBarFill!: Phaser.GameObjects.Rectangle;
  private energyBarLabel!: Phaser.GameObjects.Text;

  private bullets: Bullet[] = [];
  private venomOrbs: VenomOrb[] = [];
  private enemies: Enemy[] = [];
  private drops: Drop[] = [];

  private readonly bulletSpeed = 420;
  private readonly fireIntervalMs = 110;
  private readonly nightDurationSec = 45;
  private readonly touchCooldownMs = 500;
  private readonly ultimateEnergyCost = 10;
  private readonly pickupRadius = 52;
  private readonly pickupMagnetSpeed = 320;
  private readonly shieldRegenDelayMs = 1800;
  private readonly shieldRegenScale = 0.35;
  private lastShotAt = 0;
  private lastTouchedAt = -9999;
  private leftTime = 45;
  private ended = false;
  private isPaused = false;
  private spawnElapsedMs = 0;
  private spawnAccumulatorMs = 0;

  private playerHp = 100;
  private maxPlayerHp = 100;
  private playerShield = 0;
  private maxPlayerShield = 0;
  private invulnerableUntil = 0;
  private shieldRegenBlockedUntil = 0;
  private lastJumpAt = -9999;
  private jumpCooldownMs = 0;
  private jumpDistance = 0;
  private jumpIFrameMs = 0;
  private moveSpeed = 180;
  private fireIntervalScale = 1;
  private bulletDamage = 1;
  private ultimateDamage = 6;
  private shieldRegenPerSec = 0;
  private hasSuperWeapon = false;
  private kills = 0;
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
    this.leftTime = this.nightDurationSec;
    this.ended = false;
    this.maxPlayerHp = this.getMaxPlayerHp();
    this.playerHp = this.maxPlayerHp;
    this.maxPlayerShield = this.getMaxShield();
    this.playerShield = this.maxPlayerShield;
    this.jumpCooldownMs = this.getJumpCooldownMs();
    this.jumpDistance = this.getJumpDistance();
    this.jumpIFrameMs = this.getJumpIFrameMs();
    this.moveSpeed = this.getMoveSpeed();
    this.fireIntervalScale = this.getFireIntervalScale();
    this.bulletDamage = this.getConfiguredBulletDamage();
    this.ultimateDamage = this.getConfiguredUltimateDamage();
    this.shieldRegenPerSec = this.getShieldRegenPerSec();
    this.hasSuperWeapon = this.getHasSuperWeapon();
    this.lastJumpAt = -9999;
    this.invulnerableUntil = 0;
    this.shieldRegenBlockedUntil = 0;
    this.kills = 0;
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
    this.isPaused = false;
    this.spawnElapsedMs = 0;
    this.spawnAccumulatorMs = 0;

    const { width, height } = this.scale;
    this.add.text(16, 12, `夜晚 第${gameState.snapshot.day}天`, { fontFamily: 'monospace', fontSize: '18px', color: '#f4e9ff' });

    this.timerText = this.add.text(width - 220, 16, `剩余: ${this.leftTime}s`, {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#f8f8f2',
    });

    this.hpBarLabel = this.add.text(16, 44, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#f8f8f2',
    });
    this.hpBarBg = this.add.rectangle(16, 68, 220, 12, 0x253248).setOrigin(0, 0.5).setStrokeStyle(1, 0x4a5f7a);
    this.hpBarFill = this.add.rectangle(16, 68, 220, 10, 0x6ee7b7).setOrigin(0, 0.5);

    this.shieldBarLabel = this.add.text(16, 84, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#f8f8f2',
    });
    this.shieldBarBg = this.add.rectangle(16, 108, 220, 12, 0x253248).setOrigin(0, 0.5).setStrokeStyle(1, 0x4a5f7a);
    this.shieldBarFill = this.add.rectangle(16, 108, 220, 10, 0x60a5fa).setOrigin(0, 0.5);

    this.energyBarLabel = this.add.text(16, 124, '', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#f8f8f2',
    });
    this.energyBarBg = this.add.rectangle(16, 148, 220, 12, 0x253248).setOrigin(0, 0.5).setStrokeStyle(1, 0x4a5f7a);
    this.energyBarFill = this.add.rectangle(16, 148, 220, 10, 0x7dd3fc).setOrigin(0, 0.5);

    this.statsText = this.add.text(16, 164, '', {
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
      f: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.F),
      pause: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.P),
    };

    this.pauseMenu = this.createPauseMenu();

    this.input.keyboard?.on('keydown-ENTER', () => {
      if (this.isPaused) {
        return;
      }
      this.finishNight(true);
    });
    this.input.keyboard?.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard?.on('keydown-P', () => this.togglePause());
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.isPaused) {
        return;
      }
      this.setGamePaused(false);
      this.scene.restart();
    });
    this.input.keyboard?.on('keydown-Q', () => {
      if (!this.isPaused) {
        return;
      }
      this.setGamePaused(false);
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
        this.timerText.setText(`剩余: ${this.leftTime}s`);
        if (this.leftTime <= 0) {
          this.finishNight(true);
        }
      },
    });

    this.refreshHud();
  }

  update(_time: number, delta: number): void {
    if (this.ended || this.isPaused) {
      return;
    }

    const dt = delta / 1000;
    this.spawnElapsedMs += delta;
    this.spawnAccumulatorMs += delta;
    this.trySpawnEnemies();

    this.updatePlayer(dt);
    this.tryJump();
    this.tryShoot();
    this.tryUltimate();
    this.updateBullets(dt);
    this.updateEnemies(dt);
    this.updateVenomOrbs(dt);
    this.updateDrops();
    this.regenShield(dt);
    this.refreshHud();
  }

  private trySpawnEnemies(): void {
    const interval = this.getSpawnIntervalMs();
    while (this.spawnAccumulatorMs >= interval) {
      this.spawnAccumulatorMs -= interval;
      this.spawnEnemy();
    }
  }

  private getSpawnIntervalMs(): number {
    if (this.spawnElapsedMs < 15_000) {
      return 900;
    }
    if (this.spawnElapsedMs < 30_000) {
      return 700;
    }
    return 520;
  }

  private updatePlayer(dt: number): void {
    const moveX = (this.cursors.right?.isDown || this.keys.d.isDown ? 1 : 0) - (this.cursors.left?.isDown || this.keys.a.isDown ? 1 : 0);
    const moveY = (this.cursors.down?.isDown || this.keys.s.isDown ? 1 : 0) - (this.cursors.up?.isDown || this.keys.w.isDown ? 1 : 0);

    this.player.x += moveX * this.moveSpeed * dt;
    this.player.y += moveY * this.moveSpeed * dt;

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

    if (this.time.now - this.lastShotAt < this.getFireIntervalMs()) {
      return;
    }

    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
    const bulletBody = this.add.circle(this.player.x, this.player.y, 2.4, 0xffff99).setDepth(2);
    this.bullets.push({
      body: bulletBody,
      vx: Math.cos(angle) * this.bulletSpeed,
      vy: Math.sin(angle) * this.bulletSpeed,
      damage: this.bulletDamage,
    });
    this.lastShotAt = this.time.now;
  }

  private tryUltimate(): void {
    if (!Phaser.Input.Keyboard.JustDown(this.keys.f)) {
      return;
    }
    if (!this.hasSuperWeapon) {
      return;
    }
    if (this.getUltimateBeans() < 1) {
      return;
    }

    this.loot.energy -= this.ultimateEnergyCost;
    this.playUltimateEffect();
    this.cameras.main.shake(120, 0.003);

    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const enemy = this.enemies[i];
      enemy.hp -= this.ultimateDamage;
      if (enemy.hp <= 0) {
        this.killEnemyAt(i);
      }
    }

    for (let i = this.venomOrbs.length - 1; i >= 0; i -= 1) {
      this.venomOrbs[i].body.destroy();
      this.venomOrbs.splice(i, 1);
    }
  }

  private tryJump(): void {
    if (!Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      return;
    }
    if (this.jumpDistance <= 0 || this.jumpCooldownMs <= 0) {
      return;
    }
    if (this.time.now - this.lastJumpAt < this.jumpCooldownMs) {
      return;
    }

    const pointer = this.input.activePointer;
    const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, pointer.worldX, pointer.worldY);
    this.player.x += Math.cos(angle) * this.jumpDistance;
    this.player.y += Math.sin(angle) * this.jumpDistance;
    this.player.x = Phaser.Math.Clamp(this.player.x, 16, this.scale.width - 16);
    this.player.y = Phaser.Math.Clamp(this.player.y, 16, this.scale.height - 16);

    this.lastJumpAt = this.time.now;
    this.invulnerableUntil = Math.max(this.invulnerableUntil, this.time.now + this.jumpIFrameMs);

    const afterImage = this.add.rectangle(this.player.x, this.player.y, 18, 18, 0xa5f3fc, 0.55).setDepth(3);
    this.tweens.add({
      targets: afterImage,
      alpha: 0,
      scaleX: 1.4,
      scaleY: 1.4,
      duration: 180,
      onComplete: () => afterImage.destroy(),
    });
  }

  private playUltimateEffect(): void {
    const { width, height } = this.scale;

    const flash = this.add.rectangle(width / 2, height / 2, width, height, 0xc77dff, 0.35).setDepth(8);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 160,
      onComplete: () => flash.destroy(),
    });

    const wave = this.add.circle(this.player.x, this.player.y, 12, 0x9d4edd, 0.15).setStrokeStyle(3, 0xe0aaff, 0.95).setDepth(7);
    const maxRadius = Math.hypot(width, height);
    const targetScale = maxRadius / 12;
    this.tweens.add({
      targets: wave,
      scaleX: targetScale,
      scaleY: targetScale,
      alpha: 0,
      duration: 260,
      ease: 'Quad.Out',
      onComplete: () => wave.destroy(),
    });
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

      if ((enemy.type.id === 'spitter' || enemy.type.id === 'rayelite') && distance < 155) {
        enemy.body.x -= Math.cos(angle) * enemy.type.speed * 0.6 * dt;
        enemy.body.y -= Math.sin(angle) * enemy.type.speed * 0.6 * dt;
      } else {
        enemy.body.x += Math.cos(angle) * enemy.type.speed * dt;
        enemy.body.y += Math.sin(angle) * enemy.type.speed * dt;
      }

      if (enemy.type.id === 'spitter' && this.time.now >= enemy.nextShotAt) {
        this.fireSpitterShot(enemy);
        enemy.nextShotAt = this.time.now + Phaser.Math.Between(1100, 1500);
      }

      if (enemy.type.id !== 'rayelite') {
        continue;
      }

      if (enemy.chargingUntil > 0) {
        this.refreshAimLine(enemy);
        if (this.time.now >= enemy.chargingUntil) {
          this.fireRayBeam(enemy);
          enemy.chargingUntil = 0;
          enemy.nextShotAt = this.time.now + Phaser.Math.Between(1600, 2200);
        }
        continue;
      }

      if (this.time.now >= enemy.nextShotAt) {
        this.beginRayCharge(enemy);
      }
    }

    const touching = this.enemies.some(
      (enemy) => Phaser.Math.Distance.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y) <= enemy.type.radius + 9,
    );
    if (touching && this.time.now - this.lastTouchedAt >= this.touchCooldownMs) {
      let repelX = 0;
      let repelY = 0;
      const contactDamage = this.enemies.reduce((sum, enemy) => {
        const hit = Phaser.Math.Distance.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y) <= enemy.type.radius + 9;
        if (!hit) {
          return sum;
        }

        const awayAngle = Phaser.Math.Angle.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y);
        repelX += Math.cos(awayAngle);
        repelY += Math.sin(awayAngle);
        return sum + enemy.type.touchDamage;
      }, 0);
      this.applyDamage(Math.max(1, Math.floor(contactDamage * 0.4)));
      this.knockbackPlayer(repelX, repelY, 28);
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
    if (this.time.now < this.invulnerableUntil) {
      return;
    }

    let remaining = amount;
    let appliedAnyDamage = false;
    if (this.playerShield > 0) {
      const absorbed = Math.min(this.playerShield, remaining);
      this.playerShield -= absorbed;
      remaining -= absorbed;
      if (absorbed > 0) {
        appliedAnyDamage = true;
        this.player.setFillStyle(0x93c5fd);
      }
    }
    if (remaining > 0) {
      appliedAnyDamage = true;
      this.playerHp = Math.max(0, this.playerHp - remaining);
      this.player.setFillStyle(0xff6b6b);
    }
    if (appliedAnyDamage) {
      this.shieldRegenBlockedUntil = this.time.now + this.shieldRegenDelayMs;
    }

    if (remaining <= 0) {
      this.player.setFillStyle(0x93c5fd);
    }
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

  private fireSpitterShot(enemy: Enemy): void {
    const angle = Phaser.Math.Angle.Between(enemy.body.x, enemy.body.y, this.player.x, this.player.y);
    const speed = 200;
    const orbBody = this.add.circle(enemy.body.x, enemy.body.y, 3.3, 0x70e000).setDepth(2);
    this.venomOrbs.push({
      body: orbBody,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      damage: Phaser.Math.Between(3, 5),
    });
  }

  private beginRayCharge(enemy: Enemy): void {
    enemy.shotTargetX = this.player.x;
    enemy.shotTargetY = this.player.y;
    enemy.chargingUntil = this.time.now + 700;
    enemy.aimLine?.destroy();
    enemy.aimLine = this.add
      .line(enemy.body.x, enemy.body.y, 0, 0, enemy.shotTargetX - enemy.body.x, enemy.shotTargetY - enemy.body.y, 0x48cae4)
      .setOrigin(0, 0)
      .setAlpha(0.75);
    enemy.aimTween?.stop();
    enemy.aimTween = this.tweens.add({
      targets: enemy.aimLine,
      alpha: 0.2,
      duration: 140,
      yoyo: true,
      repeat: -1,
    });
    this.refreshAimLine(enemy);
  }

  private fireRayBeam(enemy: Enemy): void {
    const x1 = enemy.body.x;
    const y1 = enemy.body.y;
    const x2 = enemy.shotTargetX;
    const y2 = enemy.shotTargetY;
    const beam = this.add.line(x1, y1, 0, 0, x2 - x1, y2 - y1, 0x90e0ef).setOrigin(0, 0).setLineWidth(3, 3).setAlpha(0.9);
    this.tweens.add({
      targets: beam,
      alpha: 0.1,
      duration: 90,
      onComplete: () => beam.destroy(),
    });

    const distToBeam = this.distancePointToSegment(this.player.x, this.player.y, x1, y1, x2, y2);
    if (distToBeam <= 10) {
      this.applyDamage(10);
    }

    enemy.aimTween?.stop();
    enemy.aimTween = undefined;
    enemy.aimLine?.destroy();
    enemy.aimLine = undefined;
  }

  private distancePointToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) {
      return Phaser.Math.Distance.Between(px, py, x1, y1);
    }

    const t = Phaser.Math.Clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1);
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    return Phaser.Math.Distance.Between(px, py, projX, projY);
  }

  private refreshAimLine(enemy: Enemy): void {
    if (!enemy.aimLine) {
      return;
    }
    enemy.aimLine.setPosition(enemy.body.x, enemy.body.y);
    enemy.aimLine.setTo(0, 0, enemy.shotTargetX - enemy.body.x, enemy.shotTargetY - enemy.body.y);
  }

  private updateDrops(): void {
    for (let i = this.drops.length - 1; i >= 0; i -= 1) {
      const drop = this.drops[i];
      const distance = Phaser.Math.Distance.Between(drop.body.x, drop.body.y, this.player.x, this.player.y);
      if (distance <= this.pickupRadius) {
        const angle = Phaser.Math.Angle.Between(drop.body.x, drop.body.y, this.player.x, this.player.y);
        drop.body.x += Math.cos(angle) * (this.pickupMagnetSpeed / 60);
        drop.body.y += Math.sin(angle) * (this.pickupMagnetSpeed / 60);
      }

      const picked = Phaser.Math.Distance.Between(drop.body.x, drop.body.y, this.player.x, this.player.y) <= 20;
      if (!picked) {
        continue;
      }

      if (drop.type === 'ingredient') {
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
      nextShotAt: this.time.now + Phaser.Math.Between(600, 1400),
      chargingUntil: 0,
      shotTargetX: x,
      shotTargetY: y,
      aimTween: undefined,
    });
  }

  private rollEnemyType(): EnemyType {
    const elapsed = this.nightDurationSec - this.leftTime;
    const shift = Math.min(16, elapsed * 0.9);
    const dynamicWeights = ENEMY_TYPES.map((type) => {
      if (type.id === 'elite') {
        return type.weight + shift;
      }
      if (type.id === 'spitter' || type.id === 'rayelite') {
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
    this.spawnDrop(enemy);
    enemy.aimTween?.stop();
    enemy.aimTween = undefined;
    enemy.aimLine?.destroy();
    enemy.body.destroy();
    this.enemies.splice(index, 1);
  }

  private spawnDrop(enemy: Enemy): void {
    const roll = Phaser.Math.Between(1, 100);
    const x = enemy.body.x;
    const y = enemy.body.y;

    if (enemy.type.id === 'biter') {
      if (roll <= 70) {
        this.drops.push({ body: this.add.circle(x, y, 3.2, 0x90be6d), type: 'ingredient', amount: 1 });
        return;
      }
      if (roll <= 90) {
        this.drops.push({ body: this.add.circle(x, y, 3.2, 0x43aa8b), type: 'energy', amount: Phaser.Math.Between(1, 2) });
      }
      return;
    }

    if (enemy.type.id === 'spitter') {
      if (roll <= 55) {
        this.drops.push({ body: this.add.circle(x, y, 3.2, 0x43aa8b), type: 'energy', amount: Phaser.Math.Between(2, 4) });
        return;
      }
      if (roll <= 85) {
        this.drops.push({ body: this.add.circle(x, y, 3.2, 0x90be6d), type: 'ingredient', amount: 1 });
        return;
      }
      if (roll <= 92) {
        this.drops.push({ body: this.add.circle(x, y, 4, 0xf28482), type: 'rare', amount: 1 });
      }
      return;
    }

    if (enemy.type.id === 'elite' || enemy.type.id === 'rayelite') {
      if (roll <= 40) {
        this.drops.push({ body: this.add.circle(x, y, 4, 0xf28482), type: 'rare', amount: 1 });
        return;
      }
      if (roll <= 78) {
        this.drops.push({ body: this.add.circle(x, y, 3.2, 0x90be6d), type: 'ingredient', amount: Phaser.Math.Between(1, 2) });
        return;
      }
      if (roll <= 96) {
        this.drops.push({ body: this.add.circle(x, y, 3.2, 0x43aa8b), type: 'energy', amount: Phaser.Math.Between(3, 5) });
      }
    }
  }

  private refreshHud(): void {
    const hpRatio = Phaser.Math.Clamp(this.playerHp / this.maxPlayerHp, 0, 1);
    this.hpBarBg.fillAlpha = hpRatio > 0.3 ? 1 : 0.85;
    this.hpBarFill.width = 220 * hpRatio;
    this.hpBarFill.fillColor = hpRatio > 0.6 ? 0x6ee7b7 : hpRatio > 0.3 ? 0xfbbf24 : 0xef4444;
    this.hpBarLabel.setText(`生命 ${this.playerHp}/${this.maxPlayerHp}`);

    const shieldRatio = this.maxPlayerShield > 0 ? Phaser.Math.Clamp(this.playerShield / this.maxPlayerShield, 0, 1) : 0;
    this.shieldBarBg.fillAlpha = this.maxPlayerShield > 0 ? 1 : 0.35;
    this.shieldBarFill.width = 220 * shieldRatio;
    this.shieldBarFill.fillColor = 0x60a5fa;
    this.shieldBarLabel.setText(
      this.maxPlayerShield > 0 ? `护盾 ${Math.floor(this.playerShield)}/${Math.floor(this.maxPlayerShield)}` : '护盾 未安装',
    );

    const energyProgress = this.getUltimateCharge() / this.ultimateEnergyCost;
    this.energyBarBg.fillAlpha = this.getUltimateBeans() > 0 ? 1 : 0.85;
    this.energyBarFill.width = 220 * energyProgress;
    this.energyBarLabel.setText(`能量 ${this.getUltimateCharge()}/${this.ultimateEnergyCost}  豆 ${this.getUltimateBeans()}`);
    const jumpCdLeft = this.jumpCooldownMs > 0 ? Math.max(0, (this.jumpCooldownMs - (this.time.now - this.lastJumpAt)) / 1000) : 0;
    this.statsText.setText(
      `击杀 ${this.kills} | 大招[F] ${this.hasSuperWeapon ? '1豆' : '未安装'} | 跃迁[Space] ${this.jumpDistance > 0 ? `${jumpCdLeft.toFixed(1)}s` : '未安装'}`,
    );
    this.lootText.setText([
      `普通食材 ${this.loot.ingredients}`,
      `稀有食材 ${this.loot.rareIngredients}`,
    ]);
  }

  private getUltimateBeans(): number {
    return Math.floor(this.loot.energy / this.ultimateEnergyCost);
  }

  private getUltimateCharge(): number {
    return this.loot.energy % this.ultimateEnergyCost;
  }

  private getFireIntervalMs(): number {
    const factor = Phaser.Math.Clamp(this.fireIntervalScale, 0.45, 1.3);
    return Math.floor(this.fireIntervalMs * factor);
  }

  private getMaxPlayerHp(): number {
    const stats = gameState.getAirshipCombatStats();
    return 100 + Math.floor(stats.hpBonus);
  }

  private getMaxShield(): number {
    const stats = gameState.getAirshipCombatStats();
    return Math.floor(stats.shieldMax);
  }

  private getShieldRegenPerSec(): number {
    const stats = gameState.getAirshipCombatStats();
    return stats.shieldRegenPerSec;
  }

  private getMoveSpeed(): number {
    const stats = gameState.getAirshipCombatStats();
    return 180 + stats.moveSpeedBonus;
  }

  private getFireIntervalScale(): number {
    const stats = gameState.getAirshipCombatStats();
    return 1 - stats.fireRateBonus;
  }

  private getJumpDistance(): number {
    const stats = gameState.getAirshipCombatStats();
    return stats.jumpDistance;
  }

  private getJumpCooldownMs(): number {
    const stats = gameState.getAirshipCombatStats();
    return stats.jumpCooldownMs;
  }

  private getJumpIFrameMs(): number {
    const stats = gameState.getAirshipCombatStats();
    return stats.jumpIFrameMs;
  }

  private getHasSuperWeapon(): boolean {
    const stats = gameState.getAirshipCombatStats();
    return stats.hasSuperWeapon;
  }

  private regenShield(dt: number): void {
    if (this.maxPlayerShield <= 0 || this.playerShield >= this.maxPlayerShield || this.shieldRegenPerSec <= 0) {
      return;
    }
    if (this.time.now < this.shieldRegenBlockedUntil) {
      return;
    }
    this.playerShield = Math.min(this.maxPlayerShield, this.playerShield + this.shieldRegenPerSec * this.shieldRegenScale * dt);
  }

  private getConfiguredBulletDamage(): number {
    const stats = gameState.getAirshipCombatStats();
    return 1 + stats.bulletDamageBonus;
  }

  private getConfiguredUltimateDamage(): number {
    const stats = gameState.getAirshipCombatStats();
    return 6 + Math.round(6 * stats.ultimatePowerBonus);
  }

  private finishNight(wonByTime: boolean): void {
    if (this.ended) {
      return;
    }
    this.ended = true;
    this.setGamePaused(false);

    for (const enemy of this.enemies) {
      enemy.aimTween?.stop();
      enemy.aimTween = undefined;
      enemy.aimLine?.destroy();
      enemy.aimLine = undefined;
    }

    const failScale = wonByTime ? 1 : 0.55;
    const finalLoot = {
      gold: 0,
      ingredients: Math.floor(this.loot.ingredients * failScale),
      rareIngredients: Math.floor(this.loot.rareIngredients * failScale),
      energy: Math.floor(this.loot.energy * failScale),
    };

    gameState.addNightLoot(finalLoot);
    this.scene.start('NightResult', {
      wonByTime,
      day: gameState.snapshot.day,
      kills: this.kills,
      hpLeft: this.playerHp,
      loot: finalLoot,
      failScale,
    });
  }

  private togglePause(): void {
    if (this.ended) {
      return;
    }
    this.setGamePaused(!this.isPaused);
  }

  private setGamePaused(paused: boolean): void {
    this.isPaused = paused;
    this.time.timeScale = paused ? 0 : 1;
    this.tweens.timeScale = paused ? 0 : 1;
    if (this.pauseMenu) {
      this.pauseMenu.setVisible(paused);
    }
  }

  private knockbackPlayer(repelX: number, repelY: number, force: number): void {
    const len = Math.hypot(repelX, repelY);
    if (len <= 0.001) {
      return;
    }

    this.player.x += (repelX / len) * force;
    this.player.y += (repelY / len) * force;
    this.player.x = Phaser.Math.Clamp(this.player.x, 16, this.scale.width - 16);
    this.player.y = Phaser.Math.Clamp(this.player.y, 16, this.scale.height - 16);
  }

  private createPauseMenu(): Phaser.GameObjects.Container {
    const { width, height } = this.scale;
    const backdrop = this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.45);
    const panel = this.add.rectangle(width / 2, height / 2, 430, 240, 0x111a2b, 0.95).setStrokeStyle(2, 0x6dd3ff);
    const title = this.add.text(width / 2, height / 2 - 90, '已暂停', {
      fontFamily: 'monospace',
      fontSize: '28px',
      color: '#f8f8f2',
    }).setOrigin(0.5);
    const lines = this.add.text(
      width / 2,
      height / 2 - 10,
      '操作指南\nWASD/方向键: 移动\n鼠标: 瞄准\n按住左键: 连续射击\nF: 释放大招\nSpace: 跃迁闪避（需安装）\n\nEsc/P: 继续\nR: 重开本夜\nQ: 直接结算',
      {
      fontFamily: 'monospace',
      fontSize: '15px',
      color: '#9cc0ff',
      align: 'center',
      lineSpacing: 6,
    }).setOrigin(0.5);

    const container = this.add.container(0, 0, [backdrop, panel, title, lines]);
    container.setDepth(20);
    container.setVisible(false);
    return container;
  }
}
