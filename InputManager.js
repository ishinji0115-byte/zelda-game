import Phaser from 'phaser';

// ============================================================
// InputManager.js
//
// 責務: キーボード入力を「意味のあるアクション名」に変換して提供する。
// Player クラスなどは 'W'キーではなく isDown('up') のように問い合わせるだけでよく、
// 将来ゲームパッド対応する際もこのクラスの内部だけを差し替えればよい（拡張性）。
//
// キー割当は GameConfig.json の input セクションから読み込む（ハードコード禁止）。
// ============================================================
export default class InputManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} inputConfig GameConfig.json の "input" セクション
   *   例: { up: 'W', down: 'S', left: 'A', right: 'D', attack: 'J', light: 'K', interact: 'E', pause: 'ESC' }
   */
  constructor(scene, inputConfig) {
    this.scene = scene;
    this.actionKeys = {};

    Object.entries(inputConfig).forEach(([action, keyName]) => {
      this.actionKeys[action] = scene.input.keyboard.addKey(keyName);
    });
  }

  /** 指定アクションのキーが押され続けているか */
  isDown(action) {
    return !!this.actionKeys[action]?.isDown;
  }

  /** 指定アクションのキーがこのフレームで押されたか（連射防止用） */
  isJustDown(action) {
    const key = this.actionKeys[action];
    if (!key) return false;
    return Phaser.Input.Keyboard.JustDown(key);
  }

  /** 移動方向をまとめて取得するヘルパー（Playerのコンポーネントから利用） */
  getMoveVector() {
    const x = (this.isDown('right') ? 1 : 0) - (this.isDown('left') ? 1 : 0);
    const y = (this.isDown('down') ? 1 : 0) - (this.isDown('up') ? 1 : 0);
    return { x, y };
  }

  /** シーン破棄時に呼び、キーオブジェクトを解放する */
  destroy() {
    Object.values(this.actionKeys).forEach((key) => key.destroy());
    this.actionKeys = {};
  }
}
