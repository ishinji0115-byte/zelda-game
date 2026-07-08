// ============================================================
// EffectPool.js
//
// 責務: 演出用の一時オブジェクト（浮遊テキスト・斬撃エフェクトの矩形）を
// 使い回すことのみ。攻撃・被ダメージのたびに生成/破棄を繰り返すと
// ガベージコレクションの負荷になるため、破棄する代わりに非表示にして
// プールへ戻し、次回はそれを再利用する（第7・8回パフォーマンス方針:
// オブジェクトは可能な限り再利用し、不要な生成・破棄を減らす）。
//
// GameSceneが1つ持ち、Effects.js の各関数が
// `scene.effectPool` 経由で利用する。
// ============================================================
export default class EffectPool {
  constructor(scene) {
    this.scene = scene;
    this._textPool = [];
    this._rectPool = [];
  }

  acquireText(x, y, text, color) {
    const label = this._textPool.pop() ?? this._createText();
    label.setPosition(x, y);
    label.setText(text);
    label.setColor(color);
    label.setAlpha(1);
    label.setScale(1);
    label.setActive(true).setVisible(true);
    return label;
  }

  releaseText(label) {
    label.setActive(false).setVisible(false);
    this._textPool.push(label);
  }

  acquireRect(x, y, size) {
    const rect = this._rectPool.pop() ?? this._createRect();
    rect.setPosition(x, y);
    rect.setSize(size, size);
    rect.setAlpha(0.8);
    rect.setScale(1);
    rect.setActive(true).setVisible(true);
    return rect;
  }

  releaseRect(rect) {
    rect.setActive(false).setVisible(false);
    this._rectPool.push(rect);
  }

  _createText() {
    return this.scene.add.text(0, 0, '', { fontSize: '10px' }).setOrigin(0.5).setDepth(2000);
  }

  _createRect() {
    return this.scene.add.rectangle(0, 0, 1, 1, 0xffffff, 0.8).setDepth(900);
  }

  destroy() {
    [...this._textPool, ...this._rectPool].forEach((obj) => obj.destroy());
    this._textPool = [];
    this._rectPool = [];
  }
}
