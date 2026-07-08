import Phaser from 'phaser';

// ============================================================
// BossHpBar.js
//
// 責務: ボス戦中のみ表示するHPバーの表示更新のみ。
// 第6回仕様: 「ボス戦のみ」表示する要素。
// 第10回（ボス実装）でBossEntityから show()/update()/hide() を
// 呼び出して使う想定。現段階ではUI部品のみを用意する。
// ============================================================
const DEPTH = 1000;
const BAR_HEIGHT = 8;

export default class BossHpBar {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    const { width } = scene.cameras.main;
    this.barWidth = width * 0.6;
    this.x = (width - this.barWidth) / 2;
    this.y = 14;
    this.maxHp = 1;

    this.bg = scene.add
      .rectangle(this.x, this.y, this.barWidth, BAR_HEIGHT, 0x333333)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH)
      .setVisible(false);

    this.fill = scene.add
      .rectangle(this.x, this.y, this.barWidth, BAR_HEIGHT, 0xd94f4f)
      .setOrigin(0, 0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH)
      .setVisible(false);

    this.label = scene.add
      .text(this.x, this.y - 14, '', { fontSize: '11px', color: '#ffffff' })
      .setScrollFactor(0)
      .setDepth(DEPTH)
      .setVisible(false);
  }

  /**
   * @param {string} name ボス名
   * @param {number} hp
   * @param {number} maxHp
   */
  show(name, hp, maxHp) {
    this.maxHp = maxHp;
    this.label.setText(name).setVisible(true);
    this.bg.setVisible(true);
    this.fill.setVisible(true);
    this.update(hp);
  }

  update(hp) {
    const ratio = Phaser.Math.Clamp(hp / this.maxHp, 0, 1);
    this.fill.width = this.barWidth * ratio;
  }

  hide() {
    this.bg.setVisible(false);
    this.fill.setVisible(false);
    this.label.setVisible(false);
  }

  destroy() {
    this.bg.destroy();
    this.fill.destroy();
    this.label.destroy();
  }
}
