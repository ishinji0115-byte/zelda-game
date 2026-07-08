import Phaser from 'phaser';
import { SCENE_KEYS } from '../core/Constants.js';

// ============================================================
// BootScene.js
//
// 責務: レンダラーの初期設定など、PreloadScene より前に
// 必要な最小限のセットアップのみを行う。
// アセットの読み込みは一切行わない（それは PreloadScene の責務）。
// ============================================================
export default class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.BOOT);
  }

  create() {
    // ドット絵を綺麗に表示するための設定（トップダウンのタイル絵向け）
    this.scale.on('resize', () => {});
    this.scene.start(SCENE_KEYS.PRELOAD);
  }
}
