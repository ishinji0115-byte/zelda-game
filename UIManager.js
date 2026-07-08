import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';
import HUD from '../ui/HUD.js';
import MessagePopup from '../ui/MessagePopup.js';
import BossHpBar from '../ui/BossHpBar.js';

// ============================================================
// UIManager.js
//
// 責務: UI部品(HUD/MessagePopup/BossHpBar)の生成と、EventBus経由の
// 状態変化をそれぞれの部品へ橋渡しすることのみ。
// UI自体の見た目・レイアウトは ui/ 配下の各部品に委譲する（単一責任）。
//
// GameSceneはこのクラスを1つ持つだけでよく、
// 「何のイベントが来たらどこを更新するか」はここに閉じ込める。
// ============================================================
export default class UIManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {{hp:number, maxHp:number, coins:number}} initialState
   */
  constructor(scene, initialState) {
    this.hud = new HUD(scene, initialState);
    this.messagePopup = new MessagePopup(scene);
    this.bossHpBar = new BossHpBar(scene);

    this._onDamaged = (payload) => this.hud.setHp(payload.hp, payload.maxHp);
    this._onHealed = (payload) => this.hud.setHp(payload.hp, payload.maxHp);
    this._onCoinChanged = (payload) => this.hud.setCoins(payload.coins);
    this._onNotify = (message) => this.messagePopup.show(message);

    EventBus.on(EVENTS.PLAYER_DAMAGED, this._onDamaged);
    EventBus.on(EVENTS.PLAYER_HEALED, this._onHealed);
    EventBus.on(EVENTS.COIN_CHANGED, this._onCoinChanged);
    EventBus.on(EVENTS.NOTIFY_MESSAGE, this._onNotify);
  }

  // 第10回（ボス）から呼び出される想定のAPI
  showBossHp(name, hp, maxHp) {
    this.bossHpBar.show(name, hp, maxHp);
  }

  updateBossHp(hp) {
    this.bossHpBar.update(hp);
  }

  hideBossHp() {
    this.bossHpBar.hide();
  }

  destroy() {
    EventBus.off(EVENTS.PLAYER_DAMAGED, this._onDamaged);
    EventBus.off(EVENTS.PLAYER_HEALED, this._onHealed);
    EventBus.off(EVENTS.COIN_CHANGED, this._onCoinChanged);
    EventBus.off(EVENTS.NOTIFY_MESSAGE, this._onNotify);

    this.hud.destroy();
    this.messagePopup.destroy();
    this.bossHpBar.destroy();
  }
}
