import Phaser from 'phaser';
import { SCENE_KEYS, EVENTS, DATA_KEYS } from '../core/Constants.js';
import SceneManager from '../managers/SceneManager.js';
import AudioManager from '../managers/AudioManager.js';
import EventBus from '../core/EventBus.js';

const MENU_ITEMS = [
  { label: 'ゲームに戻る', action: 'resume' },
  { label: '設定', action: 'settings' },
  { label: 'タイトルへ戻る', action: 'title' },
];

// ============================================================
// PauseScene.js
//
// 責務: ポーズ中のメニュー表示と選択のみ。
// GameScene は pause() されているだけで破棄されないため、
// 「ゲームに戻る」で状態はそのまま継続する。
// ============================================================
export default class PauseScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PAUSE);
  }

  init(data) {
    this.parentKey = data?.parentKey ?? SCENE_KEYS.GAME;
  }

  create() {
    const { width, height } = this.cameras.main;
    this.sceneManager = new SceneManager(this);
    this.audioManager = new AudioManager(this, this.registry.get(DATA_KEYS.AUDIO_DATA));
    this.selectedIndex = 0;

    // 半透明の背景で下のGameSceneを暗くする
    this.add.rectangle(0, 0, width, height, 0x000000, 0.6).setOrigin(0);
    this.add.text(width / 2, height * 0.3, 'PAUSE', { fontSize: '20px', color: '#ffffff' }).setOrigin(0.5);

    this.menuTexts = MENU_ITEMS.map((item, i) =>
      this.add
        .text(width / 2, height * 0.5 + i * 26, item.label, { fontSize: '14px', color: '#ffffff' })
        .setOrigin(0.5)
    );

    this.cursor = this.input.keyboard.addKeys({ up: 'W', down: 'S', confirm: 'J', cancel: 'ESC' });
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
    } else if (Phaser.Input.Keyboard.JustDown(this.cursor.cancel)) {
      this.audioManager.playSfx('cancel');
      this._resume();
    }
  }

  _updateSelectionVisual() {
    this.menuTexts.forEach((text, i) => {
      text.setColor(i === this.selectedIndex ? '#ffe066' : '#ffffff');
    });
  }

  _confirmSelection() {
    const action = MENU_ITEMS[this.selectedIndex].action;
    this.audioManager.playSfx('decide');
    if (action === 'resume') this._resume();
    if (action === 'title') this._backToTitle();
    // 'settings' は将来の回で実装
  }

  _resume() {
    EventBus.emit(EVENTS.GAME_RESUMED);
    this.sceneManager.closeOverlay(SCENE_KEYS.PAUSE, this.parentKey);
  }

  _backToTitle() {
    this.scene.stop(this.parentKey);
    this.sceneManager.transitionTo(SCENE_KEYS.TITLE);
  }
}
