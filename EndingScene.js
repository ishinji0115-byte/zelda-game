import Phaser from 'phaser';
import { SCENE_KEYS, DATA_KEYS } from '../core/Constants.js';
import SceneManager from '../managers/SceneManager.js';
import AudioManager from '../managers/AudioManager.js';

// ============================================================
// EndingScene.js
//
// 責務: ラスボス撃破後のエンディング表示のみ。
// 本格的な演出（背景・キャラクター等）は本番アセット導入後の
// 課題とし、現段階ではテキストの順次フェードインで
// 「静止画+文章だけ」よりは余韻のある見せ方にする（第13回）。
// ============================================================
export default class EndingScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.ENDING);
  }

  create() {
    const { width, height } = this.cameras.main;
    this.sceneManager = new SceneManager(this);
    this.audioManager = new AudioManager(this, this.registry.get(DATA_KEYS.AUDIO_DATA));
    this.audioManager.playBgm('ending');

    this.cameras.main.fadeIn(800, 0, 0, 0);

    const lines = ['世界に光が戻った……', '', '古代の力は再び静かに眠りについた。', '', '(第14回以降でさらに演出を作り込む予定)'];

    lines.forEach((line, i) => {
      const label = this.add
        .text(width / 2, height * 0.35 + i * 22, line, {
          fontSize: '14px',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5)
        .setAlpha(0);

      this.tweens.add({
        targets: label,
        alpha: 1,
        duration: 600,
        delay: 800 + i * 500,
      });
    });

    this.input.keyboard.once('keydown-J', () => {
      this.sceneManager.transitionTo(SCENE_KEYS.TITLE);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.audioManager.destroy();
    });
  }
}
