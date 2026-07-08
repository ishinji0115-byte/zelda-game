import Phaser from 'phaser';
import DestructibleComponent from '../components/DestructibleComponent.js';
import StateMachine from '../systems/StateMachine.js';
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';
import { popIn, popOutAndDestroy } from '../utils/Effects.js';

const DETECT_INTERVAL_MS = 200; // 毎フレーム索敵しない（第5回パフォーマンス方針）
const LOSE_SIGHT_MULTIPLIER = 1.5; // 索敵範囲より少し広く見てから追跡をやめる（行ったり来たりのちらつき防止）
const RETURN_ARRIVAL_DISTANCE = 4;
const KNOCKBACK_BASE_SPEED = 160;
const HIT_STUN_MS = 200;

// ============================================================
// Enemy.js
//
// 責務: 敵の見た目・物理ボディの保持と、EnemyData.json の数値・
// State Machine による行動制御のみ。敵ごとにクラスを作るのではなく、
// enemyId が変わっても本クラスとJSON設定の差し替えだけで動く
// （第5回方針: 敵ごとにコードを作り直さない）。
//
// HP管理・被弾演出はDestructibleComponentに委譲し、
// CollisionSystemには「destructible」として登録するだけでよい
// （壺と同じ仕組みを再利用: 第7回 共通クラスの最大限利用）。
//
// 状態: patrol(待機/索敵) → chase(追跡) → attack(攻撃) → hit(被弾) → return(帰還)
// 第5回仕様のIdle/Patrol/Detectは本実装ではpatrol状態にまとめている。
// ============================================================
export default class Enemy extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} enemyId EnemyData.json のキー
   * @param {object} enemyData EnemyData.json の該当エントリ
   * @param {import('./Player.js').default} player
   * @param {number} tileSize
   */
  constructor(scene, x, y, enemyId, enemyData, player, tileSize) {
    super(scene, x, y, enemyData.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);

    this.enemyId = enemyId;
    this.enemyData = enemyData;
    this.player = player;
    this.tileSize = tileSize;
    this.spawnPoint = { x, y };

    this.destructibleComponent = new DestructibleComponent(this, {
      hp: enemyData.hp,
      onDamaged: (amount, source) => this._handleHit(source),
      onDestroyed: () => this._handleDefeated(),
    });

    this._detectTimer = 0;
    this._attackTimer = 0;
    this._hasAttackedThisSwing = false;
    this._hitTimer = 0;

    this.stateMachine = new StateMachine('patrol', this._buildStates(), this);

    popIn(scene, this); // 第13回: 出現演出
  }

  update(time, delta) {
    if (this.destructibleComponent.isDestroyed) return;

    // 画面外の敵はAI更新を止める（第5・8回 パフォーマンス方針）
    if (!this.scene.cameras.main.worldView.contains(this.x, this.y)) {
      this.setVelocity(0, 0);
      return;
    }

    this.stateMachine.update(time, delta);
  }

  _buildStates() {
    return {
      patrol: {
        enter: (self) => {
          self.setVelocity(0, 0);
          self._detectTimer = 0;
        },
        execute: (self, time, delta) => {
          self._detectTimer -= delta;
          if (self._detectTimer <= 0) {
            self._detectTimer = DETECT_INTERVAL_MS;
            if (self._distanceToPlayer() <= self._detectRangePx()) {
              self.stateMachine.transition('chase');
            }
          }
        },
      },

      chase: {
        execute: (self) => {
          const distance = self._distanceToPlayer();

          if (distance > self._detectRangePx() * LOSE_SIGHT_MULTIPLIER) {
            self.stateMachine.transition('return');
            return;
          }
          if (distance <= self._attackRangePx()) {
            self.stateMachine.transition('attack');
            return;
          }
          self._moveToward(self.player.x, self.player.y, self.enemyData.moveSpeed);
        },
      },

      attack: {
        enter: (self) => {
          self.setVelocity(0, 0);
          self._attackTimer = self.enemyData.attackCooldownMs;
          self._hasAttackedThisSwing = false;
        },
        execute: (self, time, delta) => {
          self._attackTimer -= delta;

          const windupElapsed = self.enemyData.attackCooldownMs - self._attackTimer;
          if (!self._hasAttackedThisSwing && windupElapsed >= self.enemyData.attackWindupMs) {
            self._hasAttackedThisSwing = true;
            if (self._distanceToPlayer() <= self._attackRangePx() * 1.2) {
              self.player.healthComponent.damage(self.enemyData.attackPower);
            }
          }

          if (self._attackTimer <= 0) {
            const stillDetected = self._distanceToPlayer() <= self._detectRangePx();
            self.stateMachine.transition(stillDetected ? 'chase' : 'return');
          }
        },
      },

      hit: {
        enter: (self) => {
          self._hitTimer = HIT_STUN_MS;
        },
        execute: (self, time, delta) => {
          self._hitTimer -= delta;
          if (self._hitTimer <= 0) {
            self.stateMachine.transition('chase');
          }
        },
      },

      return: {
        execute: (self) => {
          const distance = Phaser.Math.Distance.Between(
            self.x,
            self.y,
            self.spawnPoint.x,
            self.spawnPoint.y
          );
          if (distance < RETURN_ARRIVAL_DISTANCE) {
            self.setVelocity(0, 0);
            self.stateMachine.transition('patrol');
            return;
          }
          self._moveToward(self.spawnPoint.x, self.spawnPoint.y, self.enemyData.moveSpeed);
        },
      },
    };
  }

  _detectRangePx() {
    return this.enemyData.detectRangeTiles * this.tileSize;
  }

  _attackRangePx() {
    return this.enemyData.attackRangeTiles * this.tileSize;
  }

  _distanceToPlayer() {
    return Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y);
  }

  _moveToward(targetX, targetY, speed) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
    this.scene.physics.velocityFromRotation(angle, speed, this.body.velocity);
  }

  /** DestructibleComponentから被弾のたびに呼ばれる（ノックバック＋hit状態への遷移） */
  _handleHit(source) {
    if (source) {
      const angle = Phaser.Math.Angle.Between(source.x, source.y, this.x, this.y);
      const knockbackSpeed = KNOCKBACK_BASE_SPEED * (1 - this.enemyData.knockbackResistance);
      this.scene.physics.velocityFromRotation(angle, knockbackSpeed, this.body.velocity);
    }
    this.stateMachine.transition('hit');
  }

  /** DestructibleComponentから破壊された瞬間に一度だけ呼ばれる */
  _handleDefeated() {
    EventBus.emit(EVENTS.ENEMY_DEAD, { enemyId: this.enemyId });
    this._dropItems();
    this.body.enable = false; // 演出中に当たり判定が残らないようにする
    popOutAndDestroy(this.scene, this, 250); // 第13回: 撃破演出
  }

  _dropItems() {
    (this.enemyData.drops ?? []).forEach((drop) => {
      if (Math.random() <= drop.chance) {
        // Item生成自体はGameScene側の責務のため、イベントで依頼する（循環依存の回避）
        EventBus.emit(EVENTS.ITEM_DROP_REQUEST, { itemId: drop.itemId, x: this.x, y: this.y });
      }
    });
  }
}
