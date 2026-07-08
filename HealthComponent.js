import Phaser from 'phaser';
import { floatingText } from '../utils/Effects.js';

// ============================================================
// HealthComponent.js
//
// 責務: HPの増減、無敵時間、死亡判定のみ。
// 第5回仕様（敵AI）でも同じHPシステムを使う想定のため、
// Player専用にせず、誰でも再利用できる汎用コンポーネントとする（DRY）。
//
// 「HPが0になったら何をするか」はこのコンポーネントの責務ではなく、
// 'dead' イベントを購読した側（Player, TestDummy, 将来のEnemyなど）が
// それぞれの流儀で処理する（疎結合）。
// ============================================================
export default class HealthComponent extends Phaser.Events.EventEmitter {
  /**
   * @param {Phaser.GameObjects.GameObject} owner 点滅演出に使う描画オブジェクト
   * @param {{maxHp: number, invincibleDurationMs: number}} params
   */
  constructor(owner, { maxHp, invincibleDurationMs }) {
    super();
    this.owner = owner;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.invincibleDurationMs = invincibleDurationMs;
    this.invincibleTimer = 0;
    this.isDead = false;
  }

  get isInvincible() {
    return this.invincibleTimer > 0;
  }

  damage(amount) {
    if (this.isDead || this.isInvincible) return;

    this.hp = Math.max(0, this.hp - amount);
    this.invincibleTimer = this.invincibleDurationMs;
    this.emit('damaged', { hp: this.hp, maxHp: this.maxHp });
    floatingText(this.owner.scene, this.owner.x, this.owner.y - 12, `-${amount}`, '#ff6b6b');

    if (this.hp <= 0) {
      this._die();
    }
  }

  heal(amount) {
    if (this.isDead) return;
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.emit('healed', { hp: this.hp, maxHp: this.maxHp });
    floatingText(this.owner.scene, this.owner.x, this.owner.y - 12, `+${amount}`, '#7cfc7c');
  }

  _die() {
    this.isDead = true;
    this.owner.setAlpha(1);
    this.emit('dead');
  }

  /**
   * @param {number} time 現在時刻(ms)。点滅の周期計算に使う
   * @param {number} delta 前フレームからの経過時間(ms)
   */
  update(time, delta) {
    if (this.invincibleTimer <= 0) {
      this.owner.setAlpha(1);
      return;
    }
    this.invincibleTimer = Math.max(0, this.invincibleTimer - delta);
    // 無敵時間中は点滅させ、被弾中であることを視覚的に伝える
    this.owner.setAlpha(Math.floor(time / 80) % 2 === 0 ? 0.3 : 1);
  }
}
