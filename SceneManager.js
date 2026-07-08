import Phaser from 'phaser';

// ============================================================
// SceneManager.js
//
// 責務: シーン遷移（フェードイン/アウトを伴う画面切替）のみを担当する。
// 各シーンが個別にフェード処理を書くと重複するため、ここへ集約する（DRY）。
//
// 使い方:
//   const sceneManager = new SceneManager(this); // this = Phaser.Scene
//   sceneManager.transitionTo(SCENE_KEYS.GAME, { areaId: 'field' });
// ============================================================
const FADE_DURATION_MS = 300;

export default class SceneManager {
  /** @param {Phaser.Scene} scene 呼び出し元のシーン */
  constructor(scene) {
    this.scene = scene;
  }

  /**
   * フェードアウトしてから指定シーンへ遷移する。
   * @param {string} key 遷移先シーンキー
   * @param {object} [data] 遷移先シーンへ渡すデータ
   */
  transitionTo(key, data = {}) {
    const { scene } = this;
    scene.cameras.main.fadeOut(FADE_DURATION_MS, 0, 0, 0);
    scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      scene.scene.start(key, data);
    });
  }

  /**
   * 現在のシーンの上に別シーンを重ねて起動する（ポーズ画面など）。
   * 元のシーンは pause され、裏で状態を保持したままになる。
   */
  launchOverlay(key, data = {}) {
    const { scene } = this;
    scene.scene.launch(key, data);
    scene.scene.pause();
  }

  /**
   * launchOverlay で開いたシーンを閉じ、元のシーンを再開する。
   * @param {string} overlayKey 閉じるオーバーレイシーンのキー
   * @param {string} parentKey 再開する元シーンのキー
   */
  closeOverlay(overlayKey, parentKey) {
    const { scene } = this;
    scene.scene.stop(overlayKey);
    scene.scene.resume(parentKey);
  }
}
