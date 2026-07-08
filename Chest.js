import Phaser from 'phaser';
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';
import { applyItemEffect } from '../utils/ItemEffects.js';
import { bump } from '../utils/Effects.js';

// ============================================================
// Chest.js
//
// 責務: 宝箱の開封状態の表示とインタラクトの受付のみ。
// 「一度開けた宝箱は再度開けられない」（第3回仕様）は、
// GameManagerが管理する openedChests（chestId）で永続的に判定する。
// 中身の効果適用は ItemEffects.js に委譲する（Itemと共通化・DRY）。
// ============================================================
export default class Chest extends Phaser.GameObjects.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} chestId エリア内で一意な宝箱ID（例: 'village_chest_intro'）
   * @param {string} itemId ItemData.json のキー（中身）
   * @param {object} itemData ItemData.json の該当エントリ
   * @param {import('../core/GameManager.js').default} gameManager
   */
  constructor(scene, x, y, chestId, itemId, itemData, gameManager) {
    const isOpened = gameManager.isChestOpened(chestId);
    super(scene, x, y, isOpened ? 'chestOpen' : 'chestClosed');
    scene.add.existing(this);

    this.chestId = chestId;
    this.itemId = itemId;
    this.itemData = itemData;
    this.gameManager = gameManager;
    this.isOpened = isOpened;
  }

  /** InteractionComponent から呼ばれる */
  onInteract(player) {
    if (this.isOpened) {
      EventBus.emit(EVENTS.NOTIFY_MESSAGE, '空っぽの宝箱だった。');
      return;
    }

    this.isOpened = true;
    this.gameManager.markChestOpened(this.chestId);
    this.setTexture('chestOpen');
    bump(this.scene, this); // 第13回: 開封の強調演出
    EventBus.emit(EVENTS.CHEST_OPENED, this.chestId);

    applyItemEffect(player, this.itemId, this.itemData);
  }
}
