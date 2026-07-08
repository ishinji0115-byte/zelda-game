// ============================================================
// CollisionSystem.js
//
// 責務: 「攻撃hitbox / 光」と各種対象との重なり判定のみ。
// 対象自体の状態管理（HP・活性化など）は対象自身（Component）に委譲する。
//
// 第7回方針の「共通クラスを最大限利用する」に沿い、破壊可能物・
// 光ギミックが増えても、対象を register するだけで済む設計とする。
// 第8フェーズ（敵）では敵も destructible として登録すればよい。
//
// パフォーマンス: 攻撃hitbox・光は「発動中のみ」呼び出し側から渡される
// (nullなら判定自体を行わない)ため、常時全対象をチェックすることはない。
//
// 第15回バグ修正: hitboxは攻撃の持続時間(durationMs)の間ずっと有効な
// ままのため、単純にoverlapのたびにtakeDamageすると1回のスイングで
// 同じ相手に何度もダメージが入ってしまう。AttackComponent側が持つ
// 「このスイングで既に命中した対象」の記録(hasHit/registerHit)を使い、
// 1スイングにつき対象ごとに1回だけ命中するようにする。
// ============================================================
export default class CollisionSystem {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.scene = scene;

    /** @type {Array<Phaser.GameObjects.GameObject & {destructibleComponent: object}>} */
    this.destructibles = [];

    /** @type {Array<Phaser.GameObjects.GameObject & {activate:Function, deactivate:Function}>} */
    this.lightReactives = [];
  }

  registerDestructible(gameObject) {
    this.destructibles.push(gameObject);
  }

  unregisterDestructible(gameObject) {
    this.destructibles = this.destructibles.filter((go) => go !== gameObject);
  }

  registerLightReactive(gameObject) {
    this.lightReactives.push(gameObject);
  }

  unregisterLightReactive(gameObject) {
    this.lightReactives = this.lightReactives.filter((go) => go !== gameObject);
  }

  /**
   * 毎フレーム呼び出す。
   * @param {import('../components/AttackComponent.js').default|null} attackComponent 攻撃発動中のAttackComponent（発動していなければnull）
   * @param {Phaser.GameObjects.GameObject|null} lightGameObject 光発動中のオブジェクト（発動していなければnull）
   */
  update(attackComponent, lightGameObject) {
    this._checkAttack(attackComponent);
    this._checkLight(lightGameObject);
  }

  _checkAttack(attackComponent) {
    if (!attackComponent) return;

    const hitbox = attackComponent.getHitboxGameObject();

    this.destructibles.forEach((target) => {
      if (target.destructibleComponent.isDestroyed) return;
      if (attackComponent.hasHit(target)) return; // 1スイングにつき1回まで

      if (this.scene.physics.overlap(hitbox, target)) {
        attackComponent.registerHit(target);
        target.destructibleComponent.takeDamage(attackComponent.damage, { x: hitbox.x, y: hitbox.y });
      }
    });
  }

  _checkLight(lightGameObject) {
    this.lightReactives.forEach((target) => {
      const isLit = !!lightGameObject && this.scene.physics.overlap(lightGameObject, target);
      if (isLit) {
        target.activate();
      } else {
        target.deactivate();
      }
    });
  }
}
