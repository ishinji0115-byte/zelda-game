import Phaser from 'phaser';
import { SCENE_KEYS, DATA_KEYS } from '../core/Constants.js';
import SceneManager from '../managers/SceneManager.js';
import SaveManager from '../managers/SaveManager.js';
import AudioManager from '../managers/AudioManager.js';

const MENU_ITEMS = [
  { label: 'つづきから', action: 'continue' },
  { label: 'はじめから', action: 'newGame' },
  { label: '設定', action: 'settings' },
];

// ============================================================
// TitleScene.js
//
// 責務: タイトル画面の表示とメニュー選択のみ。
// セーブデータの実際の読み書きは SaveManager に委譲する。
//   - 「はじめから」: セーブデータを消去し、GameManagerを初期状態に戻して開始
//   - 「つづきから」: セーブデータがあれば読み込んで再開。無ければ何もしない
// ============================================================
export default class TitleScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.TITLE);
  }

  create() {
    const config = this.registry.get(DATA_KEYS.GAME_CONFIG);
    const { width, height } = this.cameras.main;

    this.sceneManager = new SceneManager(this);
    this.saveManager = new SaveManager();
    this.audioManager = new AudioManager(this, this.registry.get(DATA_KEYS.AUDIO_DATA));
    this.audioManager.playBgm('title');
    this.gameManager = this.registry.get('gameManager');
    this.selectedIndex = 0;

    this.add
      .text(width / 2, height * 0.3, '古代の光と守護者（仮）', {
        fontSize: '20px',
        color: '#ffe066',
      })
      .setOrigin(0.5);

    this.menuTexts = MENU_ITEMS.map((item, i) =>
      this.add
        .text(width / 2, height * 0.55 + i * 28, item.label, {
          fontSize: '16px',
          color: '#ffffff',
        })
        .setOrigin(0.5)
    );

    this.cursor = this.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      confirm: 'J',
    });

    this._updateSelectionVisual();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.audioManager.destroy();
    });
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.cursor.down)) {
      this.selectedIndex = (this.selectedIndex + 1) % MENU_ITEMS.length;
      this._updateSelectionVisual();
    } else if (Phaser.Input.Keyboard.JustDown(this.cursor.up)) {
      this.selectedIndex = (this.selectedIndex - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
      this._updateSelectionVisual();
    } else if (Phaser.Input.Keyboard.JustDown(this.cursor.confirm)) {
      this._confirmSelection();
    }
  }

  _updateSelectionVisual() {
    const hasSave = this.saveManager.hasSave();

    this.menuTexts.forEach((text, i) => {
      const item = MENU_ITEMS[i];
      const isDisabled = item.action === 'continue' && !hasSave;
      const selectedColor = isDisabled ? '#8a8a8a' : '#ffe066';
      const normalColor = isDisabled ? '#555555' : '#ffffff';
      text.setColor(i === this.selectedIndex ? selectedColor : normalColor);
    });
  }

  _confirmSelection() {
    const action = MENU_ITEMS[this.selectedIndex].action;

    if (action === 'newGame') {
      this.audioManager.playSfx('decide');
      this.saveManager.clear();
      this.gameManager.reset();
      this.sceneManager.transitionTo(SCENE_KEYS.GAME, { areaId: 'village', entryPointId: 'default' });
      return;
    }

    if (action === 'continue') {
      if (!this.saveManager.hasSave()) {
        this.audioManager.playSfx('cancel'); // セーブデータが無い場合はキャンセル音のみ鳴らして何もしない
        return;
      }

      this.audioManager.playSfx('decide');
      const saved = this.saveManager.load();
      this.gameManager.deserialize(saved.gameManager);
      this.sceneManager.transitionTo(SCENE_KEYS.GAME, {
        areaId: this.gameManager.currentAreaId ?? 'village',
        entryPointId: 'default',
      });
    }
    // 'settings' は将来の回で実装
  }
}
