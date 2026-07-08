import Phaser from 'phaser';

// ============================================================
// Door.js
//
// 責務: 開閉状態の保持と、それに応じた通行可否・見た目の切り替えのみ。
// 「いつ開くか」の判断はLightSwitch等の呼び出し側に委ねる（疎結合）。
// ============================================================
export default class Door extends Phaser.GameObjects.Rectangle {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {number} size
   * @param {boolean} [startOpen]
   */
  constructor(scene, x, y, size, startOpen = false) {
    super(scene, x, y, size, size, 0x4a4a4a, 1);
    scene.add.existing(this);
    scene.physics.add.existing(this, true); // 静的ボディ

    this.isOpen = false;
    if (startOpen) this.open();
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.body.enable = false;
    this.setVisible(false);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.body.enable = true;
    this.setVisible(true);
  }
}
