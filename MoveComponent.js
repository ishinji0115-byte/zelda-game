// ============================================================
// MoveComponent.js
//
// 責務: InputManagerから受け取った入力を物理速度に変換し、
// 現在の向き（facing）を保持する。攻撃・光の結晶はこの向きを
// 参照して発動方向を決める。
// ============================================================
const FACING_VECTORS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export default class MoveComponent {
  /**
   * @param {Phaser.Physics.Arcade.Sprite} owner
   * @param {InputManager} inputManager
   * @param {number} speed px/秒
   */
  constructor(owner, inputManager, speed) {
    this.owner = owner;
    this.inputManager = inputManager;
    this.speed = speed;
    this.facing = 'down';
  }

  update() {
    const { x, y } = this.inputManager.getMoveVector();
    const body = this.owner.body;

    if (x === 0 && y === 0) {
      body.setVelocity(0, 0);
      return;
    }

    // 斜め移動で速度が √2 倍にならないよう正規化する
    const length = Math.hypot(x, y);
    body.setVelocity((x / length) * this.speed, (y / length) * this.speed);
    this._updateFacing(x, y);
  }

  _updateFacing(x, y) {
    // 上下入力を左右より優先し、斜め入力時も向きが安定するようにする
    if (y !== 0) {
      this.facing = y < 0 ? 'up' : 'down';
    } else if (x !== 0) {
      this.facing = x < 0 ? 'left' : 'right';
    }
  }

  getFacingVector() {
    return FACING_VECTORS[this.facing];
  }
}
