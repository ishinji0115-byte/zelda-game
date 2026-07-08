import Phaser from 'phaser';
import DestructibleComponent from '../components/DestructibleComponent.js';
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';
import { popIn, popOutAndDestroy, bump } from '../utils/Effects.js';

const SHIELDED_TINT = 0x99ccff;
const VULNERABLE_TINT = 0xffcccc;

// ============================================================
// Boss.js
//
// 責務: ボスの見た目・物理ボディの保持と、EnemyData.jsonならぬ
// BossData.json の数値に基づくフェーズ制の攻撃・バリア制御のみ。
//
// 第5回仕様の攻略パターンを実装する:
//   光の結晶でバリア解除 → 一定時間だけ攻撃が通る → バリア復活
//   → 再び光を当てる → 攻撃 …を繰り返す。
//
// HP管理はEnemyと同じくDestructibleComponentを再利用し、
// 「バリア中はダメージを受け付けない」は canTakeDamage フックで表現する
// （第7回方針: 共通クラスの最大限利用）。
//
// フェーズ切り替えはHP割合のしきい値で判定し、しきい値を跨ぐたびに
// 攻撃間隔・攻撃力・演出メッセージを切り替える（第5回 複数フェーズ仕様）。
// ============================================================
export default class Boss extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} bossId
   * @param {object} bossData BossData.json の該当エントリ
   * @param {import('./Player.js').default} player
   * @param {number} tileSize
   */
  constructor(scene, x, y, bossId, bossData, player, tileSize) {
    super(scene, x, y, bossData.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setImmovable(true);

    this.bossId = bossId;
    this.bossData = bossData;
    this.player = player;
    this.tileSize = tileSize;

    this.isShielded = true;
    this._isLit = false;
    this._lightExposureMs = 0;
    this._vulnerableTimer = 0;
    this._currentPhaseIndex = 0;
    this._attackTimer = this._currentPhase().attackCooldownMs;

    this.destructibleComponent = new DestructibleComponent(this, {
      hp: bossData.hp,
      canTakeDamage: () => !this.isShielded,
      onDamaged: (amount, source) => this._handleHit(source),
      onDestroyed: () => this._handleDefeated(),
    });

    this.setTint(SHIELDED_TINT);
    popIn(scene, this, 400); // 第13回: 出現演出

    EventBus.emit(EVENTS.BOSS_START, { name: bossData.name, hp: bossData.hp, maxHp: bossData.hp });
  }

  /** CollisionSystemから、光が重なっている間は毎フレーム呼ばれる */
  activate() {
    this._isLit = true;
  }

  /** CollisionSystemから、光が重なっていない間は毎フレーム呼ばれる */
  deactivate() {
    this._isLit = false;
    this._lightExposureMs = 0;
  }

  update(time, delta) {
    if (this.destructibleComponent.isDestroyed) return;

    // 画面外のボスは更新を停止する（第14回パフォーマンス方針。Enemyと同じ考え方）
    if (!this.scene.cameras.main.worldView.contains(this.x, this.y)) return;

    this._updateShield(delta);
    this._updatePhase();
    this._updateAttack(delta);
  }

  _updateShield(delta) {
    if (this.isShielded) {
      if (this._isLit) {
        this._lightExposureMs += delta;
        if (this._lightExposureMs >= this.bossData.lightExposureMs) {
          this._dropShield();
        }
      }
      return;
    }

    this._vulnerableTimer -= delta;
    if (this._vulnerableTimer <= 0) {
      this._raiseShield();
    }
  }

  _dropShield() {
    this.isShielded = false;
    this._lightExposureMs = 0;
    this._vulnerableTimer = this.bossData.vulnerableDurationMs;
    this.setTint(VULNERABLE_TINT);
    bump(this.scene, this); // 第13回: バリア解除の強調演出
    EventBus.emit(EVENTS.NOTIFY_MESSAGE, 'バリアが解けた！ 今が攻撃のチャンスだ！');
  }

  _raiseShield() {
    this.isShielded = true;
    this.setTint(SHIELDED_TINT);
    bump(this.scene, this); // 第13回: バリア復活の強調演出
  }

  _updatePhase() {
    const hpRatio = this.destructibleComponent.hp / this.bossData.hp;
    const phases = this.bossData.phases;

    // しきい値が高い順に並んでいる前提で、現在のHP割合に該当する最後のフェーズを選ぶ
    let newIndex = 0;
    phases.forEach((phase, i) => {
      if (hpRatio <= phase.hpThreshold) newIndex = i;
    });

    if (newIndex !== this._currentPhaseIndex) {
      this._currentPhaseIndex = newIndex;
      const phase = this._currentPhase();
      EventBus.emit(EVENTS.NOTIFY_MESSAGE, `${this.bossData.name}は「${phase.attackName}」の構えを見せた！`);
    }
  }

  _currentPhase() {
    return this.bossData.phases[this._currentPhaseIndex];
  }

  _updateAttack(delta) {
    this._attackTimer -= delta;
    if (this._attackTimer > 0) return;

    const phase = this._currentPhase();
    this._attackTimer = phase.attackCooldownMs;

    const distance = Phaser.Math.Distance.Between(this.x, this.y, this.player.x, this.player.y);
    if (distance <= this.bossData.attackRangeTiles * this.tileSize) {
      this.player.healthComponent.damage(phase.attackPower);
    }
  }

  _handleHit() {
    EventBus.emit(EVENTS.BOSS_HP_CHANGED, { hp: this.destructibleComponent.hp });
  }

  _handleDefeated() {
    EventBus.emit(EVENTS.BOSS_END, { bossId: this.bossId });
    EventBus.emit(EVENTS.NOTIFY_MESSAGE, `${this.bossData.name}を倒した！`);
    this._dropItems();
    this.body.enable = false; // 演出中に当たり判定が残らないようにする
    popOutAndDestroy(this.scene, this, 400); // 第13回: 撃破演出
  }

  _dropItems() {
    (this.bossData.drops ?? []).forEach((drop) => {
      if (Math.random() <= drop.chance) {
        EventBus.emit(EVENTS.ITEM_DROP_REQUEST, { itemId: drop.itemId, x: this.x, y: this.y });
      }
    });
  }
}
