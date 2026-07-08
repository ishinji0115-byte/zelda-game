// ============================================================
// BaseGimmick.js
//
// 責務: 「光が当たっている状態(active)かどうか」の管理と、
// 状態が変化した瞬間だけ呼ばれるコールバックの提供のみ。
// 見た目や「何が起こるか」は各ギミックEntity側のコールバックに委譲する。
//
// 第4回仕様の光スイッチ・光の柱・鏡・水晶・光の橋・闇の壁などは、
// すべて「光が当たっているかどうか」を起点に動作するため、
// 本クラスを共通基盤として再利用する（第4回方針: 共通クラスの利用）。
//
// CollisionSystemは対象の activate()/deactivate() を毎フレーム
// 呼び出すだけでよく（第7回 registerLightReactiveと同じ仕組み）、
// 各ギミックEntityはその呼び出しを本クラスへ委譲する。
// ============================================================
export default class BaseGimmick {
  /**
   * @param {{onActivated?:Function, onDeactivated?:Function}} [callbacks]
   */
  constructor({ onActivated, onDeactivated } = {}) {
    this.isActive = false;
    this._onActivated = onActivated;
    this._onDeactivated = onDeactivated;
  }

  /** 光が重なっている間、CollisionSystemから毎フレーム呼ばれる */
  activate() {
    if (this.isActive) return;
    this.isActive = true;
    this._onActivated?.();
  }

  /** 光が重なっていない間、CollisionSystemから毎フレーム呼ばれる */
  deactivate() {
    if (!this.isActive) return;
    this.isActive = false;
    this._onDeactivated?.();
  }
}
