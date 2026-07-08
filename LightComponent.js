import Phaser from 'phaser';

// ============================================================
// LightComponent.js
//
// 責務: 「光の結晶」の発動中判定と光の範囲(円)の管理のみ。
// 第3回仕様: 戦闘で敵へ直接ダメージは与えない。探索とギミックが用途。
// Kキーを押している間だけ発動するシンプルな方式（スタミナ等は採用しない）。
//
// 発動中のみ物理ボディを有効にし、CollisionSystem（第5フェーズ）が
// 光スイッチ等との重なり判定に使う。不要な当たり判定チェックを避ける。
//
// 発動中は明るさをわずかに揺らめかせ（第13回演出）、ただの静止円ではなく
// 「発光している」印象を与える。
// ============================================================
const BASE_ALPHA = 0.25;
const SHIMMER_AMPLITUDE = 0.08;
const SHIMMER_SPEED = 150; // 値が小さいほど揺らぎが速くなる

export default class LightComponent {
  /**
   * @param {Phaser.GameObjects.GameObject} owner
   * @param {InputManager} inputManager
   * @param {{radiusTiles:number, tileSize:number}} config
   */
  constructor(owner, inputManager, config) {
    this.owner = owner;
    this.inputManager = inputManager;
    this.radius = config.radiusTiles * config.tileSize;
    this.isActive = false;

    this._graphic = owner.scene.add.circle(0, 0, this.radius, 0xfff2b2, BASE_ALPHA).setVisible(false);
    this._graphic.setBlendMode(Phaser.BlendModes.ADD);

    owner.scene.physics.add.existing(this._graphic);
    this._graphic.body.setCircle(this.radius);
    this._graphic.body.setAllowGravity(false);
    this._graphic.body.enable = false;
  }

  /** @param {number} time 現在時刻(ms)。ゆらめき演出の周期計算に使う */
  update(time) {
    this.isActive = this.inputManager.isDown('light');
    this._graphic.setVisible(this.isActive);
    this._graphic.body.enable = this.isActive;

    if (this.isActive) {
      this._graphic.setPosition(this.owner.x, this.owner.y);
      this._graphic.setAlpha(BASE_ALPHA + Math.sin(time / SHIMMER_SPEED) * SHIMMER_AMPLITUDE);
    }
  }

  /** 発動中の光オブジェクトの実体を返す（CollisionSystemが重なり判定に使う） */
  getGameObject() {
    return this._graphic;
  }

  destroy() {
    this._graphic.destroy();
  }
}
