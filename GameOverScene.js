import Phaser from 'phaser';
import { SCENE_KEYS } from '../core/Constants.js';
import SceneManager from '../managers/SceneManager.js';

// ============================================================
// GameOverScene.js
//
// 注意（第3回仕様）: 本ゲームはHPが0になってもゲームオーバー画面へは
// 遷移せず、最後のチェックポイントから再開する設計とする。
// このシーンは将来の特殊用途（復帰不能なエラー時など）に備えた
// 構造的なスタブとして用意しておく。
// ============================================================
export default class GameOverScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.GAME_OVER);
  }

  create() {
    const { width, height } = this.cameras.main;
    this.sceneManager = new SceneManager(this);

    this.add.text(width / 2, height / 2, 'GAME OVER', { fontSize: '24px', color: '#ffffff' }).setOrigin(0.5);

    this.input.keyboard.once('keydown-J', () => {
      this.sceneManager.transitionTo(SCENE_KEYS.TITLE);
    });
  }
}
