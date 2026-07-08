// ============================================================
// InventoryComponent.js
//
// 責務: 鍵・光の欠片・特別なアイテムの所持数/所持状態の管理のみ。
// 第6回仕様のインベントリ分類に対応:
//   - 重要アイテム   → specialItems（売却・破棄不可）
//   - 収集アイテム   → lightShards（ゲームクリアに必須ではない）
//   - 消耗品        → keys（ダンジョンクリアで自動的に削除される想定）
//
// ハート(回復)はHealthComponentが、コイン(所持金)はGameManagerが
// それぞれ直接管理するため、ここでは扱わない（責務の分離）。
// ============================================================
export default class InventoryComponent {
  constructor() {
    this.keys = 0;
    this.lightShards = 0;

    /** @type {Set<string>} 特別なアイテムのID */
    this.specialItems = new Set();
  }

  addKey(amount = 1) {
    this.keys += amount;
  }

  /** 鍵を1つ消費する。所持していなければ何もせずfalseを返す */
  useKey() {
    if (this.keys <= 0) return false;
    this.keys -= 1;
    return true;
  }

  hasKey() {
    return this.keys > 0;
  }

  addLightShard(amount = 1) {
    this.lightShards += amount;
  }

  addSpecialItem(itemId) {
    this.specialItems.add(itemId);
  }

  hasSpecialItem(itemId) {
    return this.specialItems.has(itemId);
  }

  /** セーブ用にシリアライズ可能なプレーンオブジェクトへ変換する（第11回で利用） */
  serialize() {
    return {
      keys: this.keys,
      lightShards: this.lightShards,
      specialItems: Array.from(this.specialItems),
    };
  }

  deserialize(data) {
    if (!data) return;
    this.keys = data.keys ?? 0;
    this.lightShards = data.lightShards ?? 0;
    this.specialItems = new Set(data.specialItems ?? []);
  }
}
