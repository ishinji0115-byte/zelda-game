import Phaser from 'phaser';
import { SCENE_KEYS, DATA_KEYS } from '../core/Constants.js';
import { generatePlaceholderTextures, generateTilesetTexture } from '../utils/PlaceholderTextures.js';

// ============================================================
// PreloadScene.js
//
// 責務: ゲーム全体で使うデータ（GameConfig.json / MapData.json / TileLegend.json）と、
// 以降のシーンで共通に使う最低限のアセットを読み込む。
// 個別エリアの画像・音声はここでは読み込まない
// （必要なタイミングで読み込む方針: 第1回 開発方針）。
// ============================================================
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.PRELOAD);
  }

  preload() {
    this._createLoadingBar();

    // public/data/ 配下のJSONを読み込む。Vite開発サーバー/ビルド後の
    // いずれでも public/ の内容はそのままサイトルートから配信されるため、
    // 'data/xxx.json' というパスは開発・本番で共通して機能する。
    this.load.json(DATA_KEYS.GAME_CONFIG, 'data/GameConfig.json');
    this.load.json(DATA_KEYS.MAP_DATA, 'data/MapData.json');
    this.load.json(DATA_KEYS.TILE_LEGEND, 'data/TileLegend.json');
    this.load.json(DATA_KEYS.ITEM_DATA, 'data/ItemData.json');
    this.load.json(DATA_KEYS.ENEMY_DATA, 'data/EnemyData.json');
    this.load.json(DATA_KEYS.BOSS_DATA, 'data/BossData.json');
    this.load.json(DATA_KEYS.AUDIO_DATA, 'data/Audio.json');
  }

  create() {
    // 読み込んだ設定を registry に保存し、全シーンから参照できるようにする
    const config = this.cache.json.get(DATA_KEYS.GAME_CONFIG);
    const mapData = this.cache.json.get(DATA_KEYS.MAP_DATA);
    const tileLegend = this.cache.json.get(DATA_KEYS.TILE_LEGEND);
    const itemData = this.cache.json.get(DATA_KEYS.ITEM_DATA);
    const enemyData = this.cache.json.get(DATA_KEYS.ENEMY_DATA);
    const bossData = this.cache.json.get(DATA_KEYS.BOSS_DATA);
    const audioData = this.cache.json.get(DATA_KEYS.AUDIO_DATA);

    this.registry.set(DATA_KEYS.GAME_CONFIG, config);
    this.registry.set(DATA_KEYS.MAP_DATA, mapData);
    this.registry.set(DATA_KEYS.TILE_LEGEND, tileLegend);
    this.registry.set(DATA_KEYS.ITEM_DATA, itemData);
    this.registry.set(DATA_KEYS.ENEMY_DATA, enemyData);
    this.registry.set(DATA_KEYS.BOSS_DATA, bossData);
    this.registry.set(DATA_KEYS.AUDIO_DATA, audioData);

    generatePlaceholderTextures(this, config.tile.size);
    generateTilesetTexture(this, config.tile.size, tileLegend);

    this.scene.start(SCENE_KEYS.TITLE);
  }

  _createLoadingBar() {
    const { width, height } = this.cameras.main;
    const barWidth = width * 0.6;
    const barHeight = 10;
    const barX = (width - barWidth) / 2;
    const barY = height / 2;

    const bgBar = this.add.rectangle(barX, barY, barWidth, barHeight, 0x333333).setOrigin(0, 0.5);
    const fillBar = this.add.rectangle(barX, barY, 1, barHeight, 0xffe066).setOrigin(0, 0.5);

    this.load.on('progress', (value) => {
      fillBar.width = barWidth * value;
    });
    this.load.on('complete', () => {
      bgBar.destroy();
      fillBar.destroy();
    });
  }
}
