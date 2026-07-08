import Phaser from 'phaser';

const CHECK_INTERVAL_MS = 100; // 毎フレーム全対象との距離を計算しない（第14回パフォーマンス方針）

// ============================================================
// InteractionComponent.js
//
// 責務: 近くのインタラクト対象を検出し、Eキーで実行するのみ。
// 対象（宝箱・看板・レバー・扉・NPC・セーブポイント）自体の実装は
// 各Entity側の onInteract(player) に委譲する（疎結合）。
//
// 「最も近い対象を探す」処理は一定間隔ごとにのみ行い、結果をキャッシュする。
// Eキーの押下判定自体は毎フレーム行うため、入力の取りこぼしは発生しない
// （第5回方針: 敵の索敵と同じ「検出は間引き、判定は毎フレーム」の考え方）。
//
// 現段階は距離判定のみのシンプルな実装。障害物越しに反応しないようにする
// 改善は将来の回で検討する。
// ============================================================
export default class InteractionComponent {
  /**
   * @param {Phaser.GameObjects.GameObject} owner
   * @param {InputManager} inputManager
   * @param {{rangeTiles:number, tileSize:number}} config
   */
  constructor(owner, inputManager, config) {
    this.owner = owner;
    this.inputManager = inputManager;
    this.range = config.rangeTiles * config.tileSize;

    /** @type {Array<{x:number, y:number, onInteract:Function}>} */
    this.interactables = [];
    this.nearestInteractable = null;
    this._checkTimer = 0;
  }

  registerInteractable(interactable) {
    this.interactables.push(interactable);
  }

  unregisterInteractable(interactable) {
    this.interactables = this.interactables.filter((i) => i !== interactable);
  }

  /** @param {number} delta 前フレームからの経過時間(ms) */
  update(delta) {
    this._checkTimer -= delta;
    if (this._checkTimer <= 0) {
      this._checkTimer = CHECK_INTERVAL_MS;
      this.nearestInteractable = this._findNearest();
    }

    if (this.nearestInteractable && this.inputManager.isJustDown('interact')) {
      this.nearestInteractable.onInteract(this.owner);
    }
  }

  _findNearest() {
    let nearest = null;
    let nearestDistance = this.range;

    this.interactables.forEach((interactable) => {
      const distance = Phaser.Math.Distance.Between(
        this.owner.x,
        this.owner.y,
        interactable.x,
        interactable.y
      );
      if (distance <= nearestDistance) {
        nearest = interactable;
        nearestDistance = distance;
      }
    });

    return nearest;
  }
}
