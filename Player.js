import Phaser from 'phaser';
import HealthComponent from '../components/HealthComponent.js';
import MoveComponent from '../components/MoveComponent.js';
import AttackComponent from '../components/AttackComponent.js';
import LightComponent from '../components/LightComponent.js';
import InteractionComponent from '../components/InteractionComponent.js';
import InventoryComponent from '../components/InventoryComponent.js';
import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';

// ============================================================
// Player.js
//
// 責務: 各コンポーネントの保持と update() の呼び出しのみ。
// 状態や振る舞いの実処理は一切持たず、すべてComponentへ委譲する
// （第3回仕様: Playerクラスはプレイヤーの状態と操作のみを担当する）。
//
// Phaser.Physics.Arcade.Sprite の継承はPhaserの物理演算を使うための
// フレームワーク上の必須要件であり、ゲームロジック自体は
// コンポジションされた各Componentが担う。
// ============================================================
export default class Player extends Phaser.Physics.Arcade.Sprite {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x
   * @param {number} y
   * @param {InputManager} inputManager
   * @param {object} gameConfig GameConfig.json の中身
   */
  constructor(scene, x, y, inputManager, gameConfig) {
    super(scene, x, y, 'player');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCollideWorldBounds(true);

    this.healthComponent = new HealthComponent(this, {
      maxHp: gameConfig.player.maxHp,
      invincibleDurationMs: gameConfig.player.invincibleDurationMs,
    });
    // HealthComponent自体は誰のものか知らない汎用コンポーネントのため、
    // 「プレイヤーが被弾/回復/死亡した」というゲーム全体への通知は
    // Player側の責務としてEventBusへ転送する（HUD・将来のセーブ復帰等が購読する）。
    this.healthComponent.on('damaged', (payload) => EventBus.emit(EVENTS.PLAYER_DAMAGED, payload));
    this.healthComponent.on('healed', (payload) => EventBus.emit(EVENTS.PLAYER_HEALED, payload));
    this.healthComponent.on('dead', () => EventBus.emit(EVENTS.PLAYER_DEAD));

    this.moveComponent = new MoveComponent(this, inputManager, gameConfig.player.moveSpeed);

    this.attackComponent = new AttackComponent(this, inputManager, {
      durationMs: gameConfig.attack.durationMs,
      cooldownMs: gameConfig.attack.cooldownMs,
      rangeTiles: gameConfig.attack.rangeTiles,
      tileSize: gameConfig.tile.size,
      damage: gameConfig.attack.damage,
    });

    this.lightComponent = new LightComponent(this, inputManager, {
      radiusTiles: gameConfig.light.radiusTiles,
      tileSize: gameConfig.tile.size,
    });

    this.interactionComponent = new InteractionComponent(this, inputManager, {
      rangeTiles: gameConfig.interact.rangeTiles,
      tileSize: gameConfig.tile.size,
    });

    // 鍵・光の欠片・特別なアイテムの所持状態（詳細はInventoryComponent参照）
    this.inventoryComponent = new InventoryComponent();
  }

  update(time, delta) {
    // 死亡時は移動・攻撃等を停止する（復帰処理はGameSceneのPLAYER_DEAD購読側が担当）
    if (this.healthComponent.isDead) return;

    this.moveComponent.update();
    this.attackComponent.update(time, delta);
    this.lightComponent.update(time);
    this.interactionComponent.update(delta);
    this.healthComponent.update(time, delta);
  }

  /**
   * セーブ用にシリアライズ可能なプレーンオブジェクトへ変換する。
   * Playerはシーンごとに作り直されるため、GameManagerがこれを保持し、
   * 次のシーンで生成されるPlayerが deserialize() で読み込む。
   *
   * x/y はセーブデータの完全性のために含めるが、実際の再配置は
   * GameScene側がエリアの入場地点(entryPoints)を優先して決定する
   * （HP・インベントリのみがこのメソッドで復元される）。
   */
  serialize() {
    return {
      x: this.x,
      y: this.y,
      hp: this.healthComponent.hp,
      maxHp: this.healthComponent.maxHp,
      inventory: this.inventoryComponent.serialize(),
    };
  }

  /**
   * @param {ReturnType<Player['serialize']>|null} data
   */
  deserialize(data) {
    if (!data) return;
    this.healthComponent.hp = Phaser.Math.Clamp(data.hp ?? this.healthComponent.maxHp, 0, this.healthComponent.maxHp);
    this.inventoryComponent.deserialize(data.inventory);
  }

  destroy(fromScene) {
    this.attackComponent.destroy();
    this.lightComponent.destroy();
    super.destroy(fromScene);
  }
}
