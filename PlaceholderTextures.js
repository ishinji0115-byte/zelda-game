import Phaser from 'phaser';

// ============================================================
// PlaceholderTextures.js
//
// 現段階ではフリー素材をまだ導入していないため、
// 色付き四角形のテクスチャを動的生成して代用する。
// 素材が揃ったら PreloadScene の load.image / load.spritesheet に
// 置き換え、このファイルの呼び出しを削除するだけでよい（差し替えが容易な設計）。
// ============================================================
export function generatePlaceholderTextures(scene, tileSize) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  // プレイヤー: 青系の四角
  g.fillStyle(0x4da6ff, 1);
  g.fillRect(0, 0, tileSize, tileSize);
  g.lineStyle(1, 0x1a1a2e, 1);
  g.strokeRect(0, 0, tileSize, tileSize);
  g.generateTexture('player', tileSize, tileSize);
  g.clear();

  // 看板（インタラクト対象のテスト用）: 茶色の四角
  g.fillStyle(0x8a5a2e, 1);
  g.fillRect(0, 0, tileSize, tileSize);
  g.generateTexture('sign', tileSize, tileSize);
  g.clear();

  // 壺（破壊可能物のテスト用）: オレンジ系の四角
  g.fillStyle(0xd98c3d, 1);
  g.fillRect(0, 0, tileSize, tileSize);
  g.lineStyle(1, 0x7a4d1f, 1);
  g.strokeRect(0, 0, tileSize, tileSize);
  g.generateTexture('pot', tileSize, tileSize);
  g.clear();

  // 光スイッチ（光判定のテスト用）: 灰色の四角
  g.fillStyle(0x777777, 1);
  g.fillRect(0, 0, tileSize, tileSize);
  g.generateTexture('lightSwitch', tileSize, tileSize);
  g.clear();

  // コイン（所持コインUIのテスト用・アイテムとしても使用）: 黄色の円
  g.fillStyle(0xffe066, 1);
  g.fillCircle(tileSize / 2, tileSize / 2, tileSize / 2 - 2);
  g.generateTexture('coin', tileSize, tileSize);
  g.clear();

  // ハート（HP回復アイテム）: 赤い円
  g.fillStyle(0xe0455a, 1);
  g.fillCircle(tileSize / 2, tileSize / 2, tileSize / 2 - 2);
  g.generateTexture('item_heart', tileSize, tileSize);
  g.clear();

  // 鍵（重要アイテム）: 黄土色の縦長四角
  g.fillStyle(0xc9a227, 1);
  g.fillRect(tileSize * 0.3, tileSize * 0.1, tileSize * 0.4, tileSize * 0.8);
  g.generateTexture('item_key', tileSize, tileSize);
  g.clear();

  // 光の欠片（収集アイテム）: 薄い水色の菱形
  g.fillStyle(0xa8e6ff, 1);
  g.fillTriangle(tileSize / 2, tileSize * 0.1, tileSize * 0.9, tileSize / 2, tileSize / 2, tileSize * 0.9);
  g.fillTriangle(tileSize / 2, tileSize * 0.1, tileSize * 0.1, tileSize / 2, tileSize / 2, tileSize * 0.9);
  g.generateTexture('item_lightShard', tileSize, tileSize);
  g.clear();

  // 宝箱（未開封）: 濃い茶色の四角
  g.fillStyle(0x6b4423, 1);
  g.fillRect(0, tileSize * 0.2, tileSize, tileSize * 0.8);
  g.lineStyle(1, 0x3d2612, 1);
  g.strokeRect(0, tileSize * 0.2, tileSize, tileSize * 0.8);
  g.generateTexture('chestClosed', tileSize, tileSize);
  g.clear();

  // 宝箱（開封済み）: 蓋が開いた状態を薄い色で表現
  g.fillStyle(0x8a6a45, 0.6);
  g.fillRect(0, tileSize * 0.2, tileSize, tileSize * 0.8);
  g.lineStyle(1, 0x3d2612, 1);
  g.strokeRect(0, tileSize * 0.2, tileSize, tileSize * 0.8);
  g.generateTexture('chestOpen', tileSize, tileSize);
  g.clear();

  // スライム（基本の敵）: 黄緑色の丸みを帯びた形
  g.fillStyle(0x8bc34a, 1);
  g.fillCircle(tileSize / 2, tileSize * 0.6, tileSize * 0.45);
  g.generateTexture('enemy_slime', tileSize, tileSize);
  g.clear();

  // ゴブリン（標準的な近接敵）: 濃い緑の四角
  g.fillStyle(0x4a7a3d, 1);
  g.fillRect(0, 0, tileSize, tileSize);
  g.lineStyle(1, 0x2b4a24, 1);
  g.strokeRect(0, 0, tileSize, tileSize);
  g.generateTexture('enemy_goblin', tileSize, tileSize);
  g.clear();

  // ボス（光を喰らう守護者）: タイル2枚分の大きさを持つ濃紫の四角
  const bossSize = tileSize * 2;
  g.fillStyle(0x5c2d91, 1);
  g.fillRect(0, 0, bossSize, bossSize);
  g.lineStyle(2, 0x2e1650, 1);
  g.strokeRect(0, 0, bossSize, bossSize);
  g.generateTexture('boss_guardian', bossSize, bossSize);
  g.clear();

  g.destroy();
}

/**
 * TileLegend.json のインデックス順に色付きフレームを横に並べたタイルセット画像を生成する。
 * Phaser の Tilemap.addTilesetImage がそのままスライスして使える形式になる。
 * @param {Phaser.Scene} scene
 * @param {number} tileSize
 * @param {object} tileLegend TileLegend.json の中身（キーがタイルindex文字列）
 */
export function generateTilesetTexture(scene, tileSize, tileLegend) {
  const maxIndex = Math.max(...Object.keys(tileLegend).map(Number));
  const frameCount = maxIndex + 1;

  const g = scene.make.graphics({ x: 0, y: 0, add: false });

  for (let i = 0; i < frameCount; i += 1) {
    const def = tileLegend[String(i)];
    // 未定義indexは目立つマゼンタで塗り、設定漏れに気付けるようにする
    const colorString = def ? def.color : '#ff00ff';
    const color = Phaser.Display.Color.HexStringToColor(colorString).color;

    g.fillStyle(color, 1);
    g.fillRect(i * tileSize, 0, tileSize, tileSize);
  }

  g.generateTexture('tileset', frameCount * tileSize, tileSize);
  g.destroy();
}
