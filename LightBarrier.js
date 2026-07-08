import Phaser from 'phaser';

// ============================================================
// LightBarrier.js
//
// 責務: 「光が当たっている間だけ通行可能」という見た目・通行可否の
// 切り替えのみ。第4回仕様の「光の橋」（当てると現れる）と
// 「闇の壁」（当てると消えて通路になる）は、テーマ(色)が違うだけで
// 仕組みは同一のため、1つの実装で両方を表現する（DRY）。
//
// LightSwitchと異なり、光が当たっている間だけ効果が続く
// リアルタイム反応型のため、BaseGimmick(状態変化の一度きりの
// コールバック)は使わず、毎フレームの状態をそのまま反映する。
// ============================================================
export default class LightBarrier extends Phaser.GameObjects.Rectangle {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {number} size
   * @param {'bridge'|'wall'} [theme]
   */
  constructor(scene, x, y, size, theme = 'bridge') {
    const color = theme === 'wall' ? 0x2b2b3d : 0x6b4423;
    super(scene, x, y, size, size, color, 1);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);

    this.theme = theme;
  }

  /** CollisionSystemから、光が重なっている間は毎フレーム呼ばれる */
  activate() {
    this.body.enable = false; // 通行可能
    this.setAlpha(0.15);
  }

  /** CollisionSystemから、光が重なっていない間は毎フレーム呼ばれる */
  deactivate() {
    this.body.enable = true; // 通行不可
    this.setAlpha(1);
  }
}
