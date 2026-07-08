import Phaser from 'phaser';

import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import TitleScene from './scenes/TitleScene.js';
import GameScene from './scenes/GameScene.js';
import PauseScene from './scenes/PauseScene.js';
import GameOverScene from './scenes/GameOverScene.js';
import EndingScene from './scenes/EndingScene.js';

import GameManager from './core/GameManager.js';

// ============================================================
// main.js
//
// アプリケーションのエントリーポイント。
// ここで行うのは「起動」のみ。ゲームロジックは一切書かない。
// ============================================================

// 起動直後の画面サイズはブート段階で必要な最小限の値のみ直書きする。
// ゲームプレイに関わる詳細な数値は GameConfig.json 側で管理する（第7回方針）。
const BOOTSTRAP_WIDTH = 480;
const BOOTSTRAP_HEIGHT = 320;

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: BOOTSTRAP_WIDTH,
  height: BOOTSTRAP_HEIGHT,
  pixelArt: true,
  roundPixels: true,
  backgroundColor: '#000000',
  scale: {
    // FITモード: アスペクト比を保ったまま画面いっぱいに収める。
    // Windows/Chromebookの大きな画面でもスマートフォンの縦画面でも、
    // UI要素の再配置なしに同じ見た目を保てるため、対応環境が
    // 複数ある本プロジェクトの最優先方針（画面崩れ防止）に合う。
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [BootScene, PreloadScene, TitleScene, GameScene, PauseScene, GameOverScene, EndingScene],
};

const game = new Phaser.Game(config);

// ゲーム全体の進行状態を管理するシングルトンを registry に積み、
// 全シーンから game.registry.get('gameManager') で参照できるようにする。
game.registry.set('gameManager', new GameManager());

// iOS Safari等、端末の向き変更時にレイアウトの再計算が遅れることがあるため、
// 念のため明示的にScale Managerへ再計算を促す（対応環境: スマートフォン優先3・4向け）。
window.addEventListener('orientationchange', () => {
  game.scale.refresh();
});
