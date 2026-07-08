// ============================================================
// AreaManager.js
//
// 責務: MapData.json / TileLegend.json から、指定エリアの
// Tilemap・衝突レイヤー・入場地点(entryPoints)・出口(exits)を
// 構築して返すことのみ。シーン遷移そのものは GameScene が行う。
//
// データ駆動設計（第2回・第7回方針）:
//   新しいエリアを追加する場合、MapData.json に定義を足すだけでよく、
//   このクラスのコードを変更する必要はない。
// ============================================================
export default class AreaManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {object} mapData MapData.json の中身（エリアIDをキーとするオブジェクト）
   * @param {object} tileLegend TileLegend.json の中身（タイルindexごとの定義）
   * @param {number} tileSize
   */
  constructor(scene, mapData, tileLegend, tileSize) {
    this.scene = scene;
    this.mapData = mapData;
    this.tileLegend = tileLegend;
    this.tileSize = tileSize;
  }

  /**
   * 指定エリアのタイルマップを構築する。
   * @param {string} areaId
   * @returns {{tilemap, groundLayer, widthPx:number, heightPx:number, entryPoints:object, exits:Array, enemies:Array, gimmicks:Array, boss:object|null}}
   */
  build(areaId) {
    const area = this.mapData[areaId];
    if (!area) {
      throw new Error(`AreaManager: 未定義のエリアIDです: ${areaId}`);
    }

    const tilemap = this.scene.make.tilemap({
      data: area.ground,
      tileWidth: this.tileSize,
      tileHeight: this.tileSize,
    });
    const tileset = tilemap.addTilesetImage('tileset', 'tileset', this.tileSize, this.tileSize);
    const groundLayer = tilemap.createLayer(0, tileset, 0, 0);
    groundLayer.setCollision(this._getSolidTileIndices());

    return {
      tilemap,
      groundLayer,
      widthPx: tilemap.widthInPixels,
      heightPx: tilemap.heightInPixels,
      entryPoints: area.entryPoints ?? {},
      exits: area.exits ?? [],
      enemies: area.enemies ?? [],
      gimmicks: area.gimmicks ?? [],
      boss: area.boss ?? null,
    };
  }

  /** タイル座標をワールドピクセル座標（タイル中心）へ変換する */
  tileToWorldXY(tileX, tileY) {
    return {
      x: tileX * this.tileSize + this.tileSize / 2,
      y: tileY * this.tileSize + this.tileSize / 2,
    };
  }

  /** exit定義のタイル矩形をピクセル矩形へ変換する */
  tileRectToWorldRect(tileRect) {
    return {
      x: tileRect.x * this.tileSize,
      y: tileRect.y * this.tileSize,
      width: tileRect.width * this.tileSize,
      height: tileRect.height * this.tileSize,
    };
  }

  _getSolidTileIndices() {
    return Object.entries(this.tileLegend)
      .filter(([, def]) => def.solid)
      .map(([index]) => Number(index));
  }
}
