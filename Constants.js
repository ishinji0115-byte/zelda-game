// ============================================================
// Constants.js
// シーンキー・イベント名など、プロジェクト全体で使う定数を一元管理する。
// 文字列のハードコード（マジックストリング）を防ぎ、タイプミスを防止する。
// ============================================================

export const SCENE_KEYS = Object.freeze({
  BOOT: 'BootScene',
  PRELOAD: 'PreloadScene',
  TITLE: 'TitleScene',
  GAME: 'GameScene',
  PAUSE: 'PauseScene',
  GAME_OVER: 'GameOverScene',
  ENDING: 'EndingScene',
});

// イベント駆動設計の中心となるイベント名一覧。
// 新しいイベントを追加する場合はここに追記する。
export const EVENTS = Object.freeze({
  PLAYER_DAMAGED: 'player-damaged',
  PLAYER_HEALED: 'player-healed',
  PLAYER_DEAD: 'player-dead',
  ENEMY_DEAD: 'enemy-dead',
  ITEM_PICKUP: 'item-pickup',
  CHEST_OPENED: 'chest-opened',
  GIMMICK_SOLVED: 'gimmick-solved',
  CHECKPOINT_REACHED: 'checkpoint-reached',
  SAVE_GAME: 'save-game',
  BOSS_START: 'boss-start',
  BOSS_HP_CHANGED: 'boss-hp-changed',
  BOSS_END: 'boss-end',
  SCENE_CHANGE_REQUEST: 'scene-change-request',
  GAME_PAUSED: 'game-paused',
  GAME_RESUMED: 'game-resumed',
  COIN_CHANGED: 'coin-changed',
  NOTIFY_MESSAGE: 'notify-message',
  ITEM_DROP_REQUEST: 'item-drop-request',
  PLAYER_ATTACK: 'player-attack',
});

// データ管理レジストリ内で使うキー（Phaser Registry / Cache用）
export const DATA_KEYS = Object.freeze({
  GAME_CONFIG: 'gameConfig',
  MAP_DATA: 'mapData',
  TILE_LEGEND: 'tileLegend',
  ITEM_DATA: 'itemData',
  ENEMY_DATA: 'enemyData',
  BOSS_DATA: 'bossData',
  AUDIO_DATA: 'audioData',
});
