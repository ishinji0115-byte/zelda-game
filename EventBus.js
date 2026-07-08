import Phaser from 'phaser';

// ============================================================
// EventBus.js
//
// クラス同士が直接参照し合わないようにするための、
// アプリケーション全体で共有する単一のイベントバス。
//
// 例: Player が直接 UIManager を知らなくても、
//     EventBus.emit(EVENTS.PLAYER_DAMAGED, { hp }) を発行すれば、
//     UIManager 側で購読して表示を更新できる（疎結合）。
//
// シングルトンとして1つのインスタンスをアプリ全体で使い回す。
// ============================================================
class EventBus extends Phaser.Events.EventEmitter {
}

// モジュールとしてimportした先で常に同じインスタンスを共有する
export default new EventBus();
