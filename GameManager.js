import EventBus from './EventBus.js';
import { EVENTS } from './Constants.js';

// ============================================================
// GameManager.js
//
// 責務: 「ゲーム全体の進行状態」のみを保持・管理する。
//   - 現在のエリア
//   - プレイヤーのランタイム状態のスナップショット（HP・インベントリ等）
//   - イベント進行フラグ（ショートカット解放・宝箱取得済みIDなど）
//
// 責務でないもの（他クラスに委譲する）:
//   - シーン遷移        → SceneManager
//   - 入力              → InputManager
//   - セーブ/ロードの実処理（localStorageへの読み書き） → SaveManager
//
// シングルトンとして1つだけ存在し、main.js から生成して
// Phaser の registry 経由で各シーンから参照できるようにする。
//
// playerSnapshot について:
// Playerはシーンが切り替わるたびに再生成される使い捨てのEntityのため、
// HP・インベントリなどのランタイム状態はGameManagerが「最後の状態」として
// 保持し、新しいシーンのPlayerがそれを読み込むことで引き継ぐ。
// ============================================================
export default class GameManager {
  constructor() {
    this.reset();
    this._bindEvents();
  }

  /** 「はじめから」選択時などに、全ての進行状態を初期値へ戻す */
  reset() {
    /** @type {string|null} 現在のエリアID（例: 'field', 'forest'） */
    this.currentAreaId = null;

    /** @type {Set<string>} 取得済み宝箱ID */
    this.openedChests = new Set();

    /** @type {Set<string>} 解放済みショートカットID */
    this.unlockedShortcuts = new Set();

    /** @type {Set<string>} 発生済みイベントID */
    this.triggeredEvents = new Set();

    /** @type {Set<string>} 解決済みギミックID（光スイッチなど、一度解いたら元に戻らないもの） */
    this.solvedGimmicks = new Set();

    /** @type {Set<string>} 撃破済みボスID（通常の敵と異なり、倒したら再出現しない） */
    this.defeatedBosses = new Set();

    /** @type {number} 所持コイン */
    this.coins = 0;

    /** @type {object|null} 直近のPlayerの状態（HP・インベントリ・位置）のスナップショット */
    this.playerSnapshot = null;
  }

  _bindEvents() {
    EventBus.on(EVENTS.CHEST_OPENED, (chestId) => this.markChestOpened(chestId));
    EventBus.on(EVENTS.ITEM_PICKUP, (payload) => this._handleItemPickup(payload));
    EventBus.on(EVENTS.GIMMICK_SOLVED, (payload) => this.markGimmickSolved(payload.gimmickId));
    EventBus.on(EVENTS.BOSS_END, (payload) => this.markBossDefeated(payload.bossId));
  }

  _handleItemPickup(payload) {
    // コインの加算のみ担当する。鍵・光の欠片・特別なアイテムは
    // Player自身が持つInventoryComponentが管理する（第7回方針）。
    if (payload?.type === 'coin') {
      this.addCoins(payload.amount ?? 1);
    }
  }

  addCoins(amount) {
    this.coins += amount;
    EventBus.emit(EVENTS.COIN_CHANGED, { coins: this.coins });
  }

  setCurrentArea(areaId) {
    this.currentAreaId = areaId;
  }

  markChestOpened(chestId) {
    this.openedChests.add(chestId);
  }

  isChestOpened(chestId) {
    return this.openedChests.has(chestId);
  }

  unlockShortcut(shortcutId) {
    this.unlockedShortcuts.add(shortcutId);
  }

  isShortcutUnlocked(shortcutId) {
    return this.unlockedShortcuts.has(shortcutId);
  }

  markGimmickSolved(gimmickId) {
    this.solvedGimmicks.add(gimmickId);
  }

  isGimmickSolved(gimmickId) {
    return this.solvedGimmicks.has(gimmickId);
  }

  markBossDefeated(bossId) {
    this.defeatedBosses.add(bossId);
  }

  isBossDefeated(bossId) {
    return this.defeatedBosses.has(bossId);
  }

  /** シーン切り替え直前のPlayerの状態を記録する（HP・インベントリの引き継ぎ用） */
  setPlayerSnapshot(snapshot) {
    this.playerSnapshot = snapshot;
  }

  getPlayerSnapshot() {
    return this.playerSnapshot;
  }

  /**
   * セーブ用にシリアライズ可能なプレーンオブジェクトへ変換する。
   * SaveManagerがこれをlocalStorageへ書き込む。
   */
  serialize() {
    return {
      currentAreaId: this.currentAreaId,
      openedChests: Array.from(this.openedChests),
      unlockedShortcuts: Array.from(this.unlockedShortcuts),
      triggeredEvents: Array.from(this.triggeredEvents),
      solvedGimmicks: Array.from(this.solvedGimmicks),
      defeatedBosses: Array.from(this.defeatedBosses),
      coins: this.coins,
      playerSnapshot: this.playerSnapshot,
    };
  }

  deserialize(data) {
    if (!data) return;
    this.currentAreaId = data.currentAreaId ?? null;
    this.openedChests = new Set(data.openedChests ?? []);
    this.unlockedShortcuts = new Set(data.unlockedShortcuts ?? []);
    this.triggeredEvents = new Set(data.triggeredEvents ?? []);
    this.solvedGimmicks = new Set(data.solvedGimmicks ?? []);
    this.defeatedBosses = new Set(data.defeatedBosses ?? []);
    this.coins = data.coins ?? 0;
    this.playerSnapshot = data.playerSnapshot ?? null;
  }
}
