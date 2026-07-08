// ============================================================
// AttackComponent.js
//
// 責務: 攻撃の発動判定・持続時間・クールダウン・当たり判定用の
// 矩形(hitbox)の位置更新・有効/無効の切り替えのみ。
// 実際に「誰にダメージが入るか」の判定は CollisionSystem（第5フェーズ）が
// このhitboxを参照して行う。攻撃中のみ物理ボディを有効にすることで、
// 不要な当たり判定チェックを避ける（パフォーマンス方針）。
// コンボは第3回仕様により実装しない。
//
// hitbox自体は常に非表示の当たり判定専用オブジェクトとし、
// 見た目の演出（斬撃エフェクト）はEffects.jsの独立した一過性の
// オブジェクトとして生成する（当たり判定と見た目の責務を分離）。
//
// 第15回バグ修正: hitboxはdurationMsの間ずっと有効なままのため、
// 対策なしではCollisionSystemが毎フレーム重なりを検出し、1回の
// 攻撃で同じ相手に何度もダメージが入ってしまう。1回のスイングにつき
// 同じ対象には1回だけ命中させるため、命中済みの対象を記録する。
// ============================================================
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';
import { spawnSlashEffect } from '../utils/Effects.js';

export default class AttackComponent {
  /**
   * @param {Phaser.Physics.Arcade.Sprite} owner
   * @param {InputManager} inputManager
   * @param {{durationMs:number, cooldownMs:number, rangeTiles:number, tileSize:number, damage:number}} config
   */
  constructor(owner, inputManager, config) {
    this.owner = owner;
    this.inputManager = inputManager;
    this.durationMs = config.durationMs;
    this.cooldownMs = config.cooldownMs;
    this.range = config.rangeTiles * config.tileSize;
    this.damage = config.damage;

    this.isAttacking = false;
    this._attackTimer = 0;
    this._cooldownTimer = 0;

    /** @type {Set<object>} 現在のスイングで既に命中させた対象（多重ヒット防止） */
    this._hitTargets = new Set();

    // 当たり判定専用（見た目は常に非表示。演出はspawnSlashEffectが別途担当する）
    this._hitboxGraphic = owner.scene.add
      .rectangle(0, 0, this.range, this.range, 0xffffff, 0)
      .setVisible(false);
    owner.scene.physics.add.existing(this._hitboxGraphic);
    this._hitboxGraphic.body.setAllowGravity(false);
    this._hitboxGraphic.body.enable = false;
  }

  update(time, delta) {
    if (this._cooldownTimer > 0) {
      this._cooldownTimer -= delta;
    }

    if (this.isAttacking) {
      this._attackTimer -= delta;
      this._updateHitboxPosition();
      if (this._attackTimer <= 0) {
        this._endAttack();
      }
      return;
    }

    if (this.inputManager.isJustDown('attack') && this._cooldownTimer <= 0) {
      this._startAttack();
    }
  }

  _startAttack() {
    this.isAttacking = true;
    this._attackTimer = this.durationMs;
    this._cooldownTimer = this.cooldownMs;
    this._hitTargets.clear();
    this._hitboxGraphic.body.enable = true;
    this._updateHitboxPosition();
    spawnSlashEffect(this.owner.scene, this._hitboxGraphic.x, this._hitboxGraphic.y, this.range); // 第13回: 斬撃演出
    EventBus.emit(EVENTS.PLAYER_ATTACK);
  }

  _endAttack() {
    this.isAttacking = false;
    this._hitboxGraphic.body.enable = false;
  }

  _updateHitboxPosition() {
    const facing = this.owner.moveComponent.getFacingVector();
    this._hitboxGraphic.setPosition(
      this.owner.x + facing.x * this.range,
      this.owner.y + facing.y * this.range
    );
  }

  /** @returns {boolean} 現在のスイングで既にこの対象に命中済みか */
  hasHit(target) {
    return this._hitTargets.has(target);
  }

  /** 現在のスイングでこの対象に命中したことを記録する */
  registerHit(target) {
    this._hitTargets.add(target);
  }

  /** 攻撃中のhitbox実体を返す（CollisionSystemが重なり判定に使う） */
  getHitboxGameObject() {
    return this._hitboxGraphic;
  }

  destroy() {
    this._hitboxGraphic.destroy();
  }
}
