import Phaser from 'phaser';
import BaseGimmick from '../systems/BaseGimmick.js';
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';
import { bump } from '../utils/Effects.js';

// ============================================================
// LightSwitch.js
//
// 責務: 光が当たったときに扉を開く見た目・呼び出しのみ。
// 「光が当たっているか」の状態管理はBaseGimmickに委譲する。
// 一度解決したスイッチは元に戻らない（第4回仕様: 光スイッチ = 扉を開くだけ）。
//
// GameManagerが解決済みIDを永続管理するため、エリアを離れて
// 戻ってきても解決済みの状態（扉が開いたまま）を再現できる。
// ============================================================
export default class LightSwitch extends Phaser.GameObjects.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {string} gimmickId
   * @param {Door} door
   * @param {import('../core/GameManager.js').default} gameManager
   */
  constructor(scene, x, y, gimmickId, door, gameManager) {
    super(scene, x, y, 'lightSwitch');
    scene.add.existing(this);

    this.gimmickId = gimmickId;
    this.door = door;
    this.isSolved = gameManager.isGimmickSolved(gimmickId);

    this.gimmick = new BaseGimmick({
      onActivated: () => this._handleActivated(),
      onDeactivated: () => this._handleDeactivated(),
    });

    if (this.isSolved) {
      this.setTint(0xffe066);
      this.door.open();
    }
  }

  /** CollisionSystemから呼ばれる */
  activate() {
    if (this.isSolved) return;
    this.gimmick.activate();
  }

  /** CollisionSystemから呼ばれる */
  deactivate() {
    if (this.isSolved) return;
    this.gimmick.deactivate();
  }

  _handleActivated() {
    this.setTint(0xffe066);
    if (this.isSolved) return;

    this.isSolved = true;
    this.door.open();
    bump(this.scene, this); // 第13回: 解決の強調演出
    EventBus.emit(EVENTS.GIMMICK_SOLVED, { gimmickId: this.gimmickId });
    EventBus.emit(EVENTS.NOTIFY_MESSAGE, '扉が開いた！');
  }

  _handleDeactivated() {
    this.clearTint();
  }
}
