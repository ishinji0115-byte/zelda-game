// ============================================================
// DestructibleComponent.js
//
// 責務: 「攻撃を受けると破壊される」オブジェクトのHP管理と
// 破壊時の見た目・コールバックのみ。
// 壺(TestPot)のような単純な破壊可能物だけでなく、第8フェーズの
// 敵（Enemy）・第10フェーズのボス（Boss）でも共通利用できるよう、
// Playerに依存しない汎用設計とする。
//
// onDamaged はノックバックなど「被弾のたびに毎回」起こる処理のためのフック。
// onDestroyed は「破壊された瞬間」だけ起こる処理（ドロップ・撃破演出等）のためのフック。
// onDestroyedが指定されている場合、実際のGameObjectの破棄タイミングは
// 呼び出し側に委ねる（第13回: ポップアウト演出などを再生してから消すため）。
// 指定が無い場合は従来どおり即座に破棄する（壺など演出が不要なもの）。
// canTakeDamage はボスのバリアのように「今は攻撃が効かない」を表現する
// 任意のガード。省略時は常にダメージを受け付ける。
// ============================================================
export default class DestructibleComponent {
  /**
   * @param {Phaser.GameObjects.GameObject} owner 破壊対象の表示オブジェクト
   * @param {{hp?: number, onDestroyed?: Function, onDamaged?: Function, canTakeDamage?: Function}} params
   */
  constructor(owner, { hp = 1, onDestroyed, onDamaged, canTakeDamage } = {}) {
    this.owner = owner;
    this.hp = hp;
    this.onDestroyed = onDestroyed;
    this.onDamaged = onDamaged;
    this.canTakeDamage = canTakeDamage;
    this.isDestroyed = false;
  }

  /**
   * @param {number} amount
   * @param {{x:number, y:number}} [source] 攻撃元の位置（ノックバック方向の計算等に使う）
   */
  takeDamage(amount, source) {
    if (this.isDestroyed) return;

    if (this.canTakeDamage && !this.canTakeDamage()) {
      this._flashBlocked();
      return;
    }

    this.hp -= amount;
    this._flashHit();
    this.onDamaged?.(amount, source);

    if (this.hp <= 0) {
      this._destroy();
    }
  }

  _flashHit() {
    this.owner.setTintFill(0xffffff);
    this.owner.scene.time.delayedCall(80, () => {
      if (!this.isDestroyed) this.owner.clearTint();
    });
  }

  // バリア等でダメージを無効化したときの見た目のフィードバック（HPは減らない）
  _flashBlocked() {
    const previousTint = this.owner.tintTopLeft;
    this.owner.setTintFill(0x99ccff);
    this.owner.scene.time.delayedCall(80, () => {
      if (!this.isDestroyed) this.owner.setTint(previousTint);
    });
  }

  _destroy() {
    this.isDestroyed = true;

    if (this.onDestroyed) {
      // 撃破演出～実際の破棄までは呼び出し側(Enemy/Boss等)が責任を持つ
      this.onDestroyed();
    } else {
      this.owner.destroy();
    }
  }
}
