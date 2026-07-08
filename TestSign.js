import Phaser from 'phaser';
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';

// ============================================================
// TestSign.js
//
// 仮の看板Entity。InteractionComponent が正しく動作することを
// 確認するための最小実装。会話・演出は含まない。
// 将来、Dialogue.json を参照する本実装の Sign / NPC に置き換える
// （第2回 探索要素・第6回 UI仕様）。
// ============================================================
export default class TestSign extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y, message) {
    super(scene, x, y, 'sign');
    scene.add.existing(this);
    this.message = message;
  }

  /** InteractionComponent から呼ばれる */
  onInteract() {
    EventBus.emit(EVENTS.NOTIFY_MESSAGE, this.message);
  }
}
