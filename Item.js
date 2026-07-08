import Phaser from 'phaser';
import { applyItemEffect } from '../utils/ItemEffects.js';
import { popIn, popOutAndDestroy } from '../utils/Effects.js';

// ============================================================
// Item.js
//
// 責務: ワールドに置かれたアイテムの表示と、取得時の効果適用の
// 呼び出しのみ。効果の実処理は ItemEffects.js に委譲する（DRY）。
//
// GameScene側で itemsGroup に追加し、Playerとのoverlapが発生したら
// collect(player) を呼ぶことで自動取得を実現する
// （第3回仕様には無いが、Zelda系ゲームの一般的な操作感に合わせる）。
// ============================================================
export default class Item extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} itemId ItemData.json のキー
   * @param {object} itemData ItemData.json の該当エントリ
   */
  constructor(scene, x, y, itemId, itemData) {
    super(scene, x, y, itemData.texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setAllowGravity(false);

    this.itemId = itemId;
    this.itemData = itemData;
    this._collected = false;

    popIn(scene, this, 150); // 第13回: 出現演出
  }

  /** Playerとのoverlapが発生したときにGameSceneから呼ばれる */
  collect(player) {
    if (this._collected) return; // ポップアウト演出中に複数回呼ばれるのを防ぐ
    this._collected = true;

    applyItemEffect(player, this.itemId, this.itemData);
    this.body.enable = false;
    popOutAndDestroy(this.scene, this, 150); // 第13回: 取得演出
  }
}
