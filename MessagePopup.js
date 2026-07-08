// ============================================================
// MessagePopup.js
//
// 責務: 画面下部への短いメッセージ表示のみ。
// 第6回仕様の「必要時のみ表示」（宝箱取得・アイテム取得・セーブ完了・
// ギミック説明・会話）を、種類ごとにクラスを増やさず共通の1部品でまかなう。
// ============================================================
const DEFAULT_DURATION_MS = 2000;
const DEPTH = 1000;

export default class MessagePopup {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    this.scene = scene;
    const { width, height } = scene.cameras.main;

    this.text = scene.add
      .text(width / 2, height - 20, '', {
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#000000aa',
        padding: { x: 6, y: 3 },
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH)
      .setVisible(false);

    this._hideTimer = null;
  }

  /**
   * @param {string} message
   * @param {number} [durationMs]
   */
  show(message, durationMs = DEFAULT_DURATION_MS) {
    this.text.setText(message).setVisible(true);

    this._hideTimer?.remove();
    this._hideTimer = this.scene.time.delayedCall(durationMs, () => {
      this.text.setVisible(false);
    });
  }

  destroy() {
    this._hideTimer?.remove();
    this.text.destroy();
  }
}
