import Phaser from 'phaser';
import { SCENE_KEYS, DATA_KEYS, EVENTS } from '../core/Constants.js';
import SceneManager from '../managers/SceneManager.js';
import InputManager from '../managers/InputManager.js';
import AreaManager from '../managers/AreaManager.js';
import UIManager from '../managers/UIManager.js';
import EventBus from '../core/EventBus.js';
import Player from '../entities/Player.js';
import TestSign from '../entities/TestSign.js';
import TestPot from '../entities/TestPot.js';
import Item from '../entities/Item.js';
import Chest from '../entities/Chest.js';
import Enemy from '../entities/Enemy.js';
import Door from '../entities/Door.js';
import LightSwitch from '../entities/LightSwitch.js';
import LightBarrier from '../entities/LightBarrier.js';
import Boss from '../entities/Boss.js';
import CollisionSystem from '../systems/CollisionSystem.js';
import SaveManager from '../managers/SaveManager.js';
import AudioManager from '../managers/AudioManager.js';
import EffectPool from '../utils/EffectPool.js';

// ============================================================
// GameScene.js
//
// 責務（現段階＝最適化のフェーズ）:
//   - このシーン用の InputManager / SceneManager / AreaManager / CollisionSystem / UIManager を用意する
//   - GameManager へ現在のエリアを反映する
//   - タイルマップの構築、入場地点へのPlayer配置、出口ゾーンの検知
//   - カメラのマップ範囲設定とPlayerへの追従
//   - Player の生成とインタラクト対象(仮)の配置
//   - 攻撃hitbox・光と、破壊可能物(仮)・敵・ギミック・ボスの重なり判定
//   - アイテム(Item)の自動取得、宝箱(Chest)のインタラクト取得
//   - 敵(Enemy)・ボス(Boss)のデータ駆動な配置と、撃破時のアイテムドロップ
//   - ギミック(光スイッチ+扉、光のバリア)のデータ駆動な配置
//   - ボスHPバーの表示切り替え(BOSS_START/BOSS_HP_CHANGED/BOSS_END)はUIManagerに委譲する
//   - HUD/メッセージ表示は UIManager に委譲する
//   - チェックポイント（エリア入口・ボス開始・ボス撃破）でのオートセーブ
//   - プレイヤー死亡時、直近のセーブへ自動的に復帰する
//   - BGM・効果音の再生はAudioManagerに委譲する
//   - 演出用オブジェクトの使い回しはEffectPoolに委譲する
//   - ポーズ操作の受付
//
// 今後のフェーズで追加していく要素（まだ実装しない）:
//   - バグ修正 → 第15フェーズ
// ============================================================
export default class GameScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.GAME);
  }

  /**
   * @param {object} data
   * @param {string} data.areaId 遷移してきたエリアのID
   * @param {string} [data.entryPointId] エリア内のどの入場地点から開始するか
   */
  init(data) {
    this.areaId = data?.areaId ?? 'village';
    this.entryPointId = data?.entryPointId ?? 'default';
    this.isTransitioning = false;
    this._skipSnapshotOnShutdown = false;
  }

  create() {
    const config = this.registry.get(DATA_KEYS.GAME_CONFIG);
    const mapData = this.registry.get(DATA_KEYS.MAP_DATA);
    const tileLegend = this.registry.get(DATA_KEYS.TILE_LEGEND);
    this.itemData = this.registry.get(DATA_KEYS.ITEM_DATA);
    this.enemyData = this.registry.get(DATA_KEYS.ENEMY_DATA);
    this.bossData = this.registry.get(DATA_KEYS.BOSS_DATA);

    this.sceneManager = new SceneManager(this);
    this.inputManager = new InputManager(this, config.input);
    this.areaManager = new AreaManager(this, mapData, tileLegend, config.tile.size);
    this.saveManager = new SaveManager();
    this.audioManager = new AudioManager(this, this.registry.get(DATA_KEYS.AUDIO_DATA));
    this.audioManager.bindGameplayEvents();
    this.audioManager.playBgm(this.areaId);
    this.effectPool = new EffectPool(this); // 第14回: 演出用オブジェクトの使い回し

    /** @type {GameManager} main.js で registry に積んだシングルトン */
    this.gameManager = this.registry.get('gameManager');
    this.gameManager.setCurrentArea(this.areaId);

    this.cameras.main.setBackgroundColor(config.screen.backgroundColor);

    const area = this.areaManager.build(this.areaId);
    this.groundLayer = area.groundLayer;
    this.physics.world.setBounds(0, 0, area.widthPx, area.heightPx);

    const spawnTile = area.entryPoints[this.entryPointId] ?? area.entryPoints.default;
    const spawnPos = this.areaManager.tileToWorldXY(spawnTile.x, spawnTile.y);

    this._createPlayer(config, spawnPos.x, spawnPos.y);
    this.player.deserialize(this.gameManager.getPlayerSnapshot());
    this.physics.add.collider(this.player, this.groundLayer);
    this._setupCamera(config, area);

    this.collisionSystem = new CollisionSystem(this);
    this.itemsGroup = this.physics.add.group();
    this.physics.add.overlap(this.player, this.itemsGroup, (playerObj, item) => item.collect(playerObj));

    this._createTestInteractable(spawnPos.x + config.tile.size * 2, spawnPos.y);
    this._createTestDestructible(spawnPos.x + config.tile.size, spawnPos.y + config.tile.size * 2);
    this._createItem('heart', spawnPos.x, spawnPos.y - config.tile.size);
    this._createItem('lightShard', spawnPos.x + config.tile.size, spawnPos.y - config.tile.size);
    this._createItem('coin', spawnPos.x - config.tile.size, spawnPos.y);
    this._createChest(
      `${this.areaId}_chest_intro`,
      'key',
      spawnPos.x + config.tile.size * 2,
      spawnPos.y + config.tile.size
    );
    this._createExitZones(area.exits);

    this.enemiesGroup = this.physics.add.group();
    this.physics.add.collider(this.player, this.enemiesGroup);
    this.physics.add.collider(this.enemiesGroup, this.groundLayer);
    area.enemies.forEach((spawn) => this._createEnemy(spawn.enemyId, spawn.x, spawn.y, config.tile.size));

    area.gimmicks.forEach((gimmick) => this._createGimmick(gimmick, config.tile.size));

    // 第15回バグ修正: 通常の敵と異なり、ボスは撃破済みなら再出現させない
    if (area.boss && !this.gameManager.isBossDefeated(area.boss.bossId)) {
      this._createBoss(area.boss, config.tile.size);
    }

    this._onItemDropRequest = (payload) => this._createItem(payload.itemId, payload.x, payload.y);
    EventBus.on(EVENTS.ITEM_DROP_REQUEST, this._onItemDropRequest);

    this.uiManager = new UIManager(this, {
      hp: this.player.healthComponent.hp,
      maxHp: this.player.healthComponent.maxHp,
      coins: this.gameManager.coins,
    });

    this._onBossStart = (payload) => {
      this.uiManager.showBossHp(payload.name, payload.hp, payload.maxHp);
      this.audioManager.playBgm('boss');
      this._saveCheckpoint(); // 第3回仕様: ボス前もチェックポイント
    };
    this._onBossHpChanged = (payload) => this.uiManager.updateBossHp(payload.hp);
    this._onBossEnd = () => {
      this.uiManager.hideBossHp();
      this.audioManager.playBgm(this.areaId);
      this._saveCheckpoint(); // 第3回仕様: ボス撃破もセーブタイミング

      // 本来はラスボス撃破後にエンディングへ向かう（第2回仕様）。
      // 専用の最終エリアはまだ無いため、このボスを撃破した時点で
      // 一連の流れを通しで確認できるようエンディングへ遷移させる。
      this.time.delayedCall(1500, () => this.sceneManager.transitionTo(SCENE_KEYS.ENDING));
    };
    EventBus.on(EVENTS.BOSS_START, this._onBossStart);
    EventBus.on(EVENTS.BOSS_HP_CHANGED, this._onBossHpChanged);
    EventBus.on(EVENTS.BOSS_END, this._onBossEnd);

    this._onPlayerDead = () => {
      this.cameras.main.flash(200, 200, 0, 0); // 第13回: 死亡演出（赤フラッシュ）
      this._respawnFromCheckpoint();
    };
    EventBus.on(EVENTS.PLAYER_DEAD, this._onPlayerDead);

    this._onPlayerDamagedShake = () => this.cameras.main.shake(100, 0.005); // 第13回: 被ダメージ演出
    EventBus.on(EVENTS.PLAYER_DAMAGED, this._onPlayerDamagedShake);

    EventBus.emit(EVENTS.SCENE_CHANGE_REQUEST, { to: SCENE_KEYS.GAME, areaId: this.areaId });

    // 第3回仕様: エリア入口もチェックポイント。入場が完了した時点で1度保存する。
    this._saveCheckpoint();

    // シーン終了時にキーリソースを解放する（Phaserの正式なライフサイクルイベント経由）
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      // 死亡による復帰時は、直前にロードしたセーブ内容を死亡時の状態で
      // 上書きしないよう、スナップショットの更新をスキップする。
      if (!this._skipSnapshotOnShutdown) {
        this.gameManager.setPlayerSnapshot(this.player.serialize());
      }

      this.inputManager.destroy();
      this.uiManager.destroy();
      this.audioManager.destroy();
      this.effectPool.destroy();
      EventBus.off(EVENTS.ITEM_DROP_REQUEST, this._onItemDropRequest);
      EventBus.off(EVENTS.BOSS_START, this._onBossStart);
      EventBus.off(EVENTS.BOSS_HP_CHANGED, this._onBossHpChanged);
      EventBus.off(EVENTS.BOSS_END, this._onBossEnd);
      EventBus.off(EVENTS.PLAYER_DEAD, this._onPlayerDead);
      EventBus.off(EVENTS.PLAYER_DAMAGED, this._onPlayerDamagedShake);
    });
  }

  update(time, delta) {
    if (this.inputManager.isJustDown('pause')) {
      this._pauseGame();
      return;
    }

    this.player.update(time, delta);
    this.enemiesGroup.getChildren().forEach((enemy) => enemy.update(time, delta));

    const attackComponent = this.player.attackComponent;
    const lightComponent = this.player.lightComponent;

    this.collisionSystem.update(
      attackComponent.isAttacking ? attackComponent : null,
      lightComponent.isActive ? lightComponent.getGameObject() : null
    );
  }

  _pauseGame() {
    EventBus.emit(EVENTS.GAME_PAUSED);
    this.sceneManager.launchOverlay(SCENE_KEYS.PAUSE, { parentKey: SCENE_KEYS.GAME });
  }

  // 現在のPlayerの状態をGameManagerへ記録し、localStorageへ書き出す。
  // 第3回仕様のオートセーブ（エリア入口・ボス前・ボス撃破）で呼ばれる。
  _saveCheckpoint() {
    this.gameManager.setPlayerSnapshot(this.player.serialize());
    this.saveManager.save(this.gameManager);
  }

  // HPが0になった際、ゲームオーバー画面へは行かず直近のセーブへ復帰する（第3回仕様）。
  _respawnFromCheckpoint() {
    this._skipSnapshotOnShutdown = true;

    const saved = this.saveManager.load();
    if (saved) {
      this.gameManager.deserialize(saved.gameManager);
      this.sceneManager.transitionTo(SCENE_KEYS.GAME, {
        areaId: this.gameManager.currentAreaId ?? this.areaId,
        entryPointId: 'default',
      });
      return;
    }

    // 一度もチェックポイントに到達していない場合は、現在のエリアの入口からやり直す
    this.sceneManager.transitionTo(SCENE_KEYS.GAME, { areaId: this.areaId, entryPointId: 'default' });
  }

  _createPlayer(config, x, y) {
    this.player = new Player(this, x, y, this.inputManager, config);
  }

  // カメラをマップの範囲内に収め、プレイヤーへ滑らかに追従させる。
  // マップが画面サイズ以下の場合（村など）は見た目上スクロールしない。
  _setupCamera(config, area) {
    const cam = this.cameras.main;
    cam.setBounds(0, 0, area.widthPx, area.heightPx);
    cam.setZoom(config.camera.zoom);
    cam.startFollow(this.player, true, config.camera.followLerp, config.camera.followLerp);
  }

  // 仮のインタラクト対象。第7回のデータ駆動設計に沿い、
  // 将来は Dialogue.json 等を参照する本実装のSign/NPCへ置き換える。
  _createTestInteractable(x, y) {
    this.testSign = new TestSign(this, x, y, 'ここは仮の看板だ。Eキーで調べられる。');
    this.player.interactionComponent.registerInteractable(this.testSign);
  }

  // 仮の壺。攻撃hitboxとの重なり判定(CollisionSystem)を確認するための最小実装。
  // プレイヤーの通行も塞ぐため、当たり判定(壁との衝突)も同時に確認できる。
  _createTestDestructible(x, y) {
    this.testPot = new TestPot(this, x, y);
    this.physics.add.collider(this.player, this.testPot);
    this.collisionSystem.registerDestructible(this.testPot);
  }

  // MapData.json の gimmicks 定義から種類ごとに適切なEntityを生成する。
  // 新しいギミック種を追加する場合は、ここに case を1つ足すだけでよい。
  _createGimmick(gimmick, tileSize) {
    if (gimmick.type === 'lightSwitch') {
      this._createLightSwitchGimmick(gimmick, tileSize);
    } else if (gimmick.type === 'lightBarrier') {
      this._createLightBarrierGimmick(gimmick, tileSize);
    }
  }

  _createLightSwitchGimmick(gimmick, tileSize) {
    const doorPos = this.areaManager.tileToWorldXY(gimmick.door.x, gimmick.door.y);
    const door = new Door(this, doorPos.x, doorPos.y, tileSize);
    this.physics.add.collider(this.player, door);

    const switchPos = this.areaManager.tileToWorldXY(gimmick.x, gimmick.y);
    const lightSwitch = new LightSwitch(this, switchPos.x, switchPos.y, gimmick.id, door, this.gameManager);
    this.collisionSystem.registerLightReactive(lightSwitch);
  }

  _createLightBarrierGimmick(gimmick, tileSize) {
    const pos = this.areaManager.tileToWorldXY(gimmick.x, gimmick.y);
    const barrier = new LightBarrier(this, pos.x, pos.y, tileSize, gimmick.theme);
    this.physics.add.collider(this.player, barrier);
    this.collisionSystem.registerLightReactive(barrier);
  }

  // アイテムをitemsGroupへ追加し、Playerとのoverlapで自動取得されるようにする。
  // 第2回 探索要素（ハート・光の欠片等）のデータ駆動な最小実装。
  _createItem(itemId, x, y) {
    const itemData = this.itemData[itemId];
    const item = new Item(this, x, y, itemId, itemData);
    this.itemsGroup.add(item);
  }

  // 宝箱を生成する。開封状態はGameManagerが永続的に管理するため、
  // 同じエリアへ戻ってきても正しく「開封済み」として表示される。
  _createChest(chestId, itemId, x, y) {
    const itemData = this.itemData[itemId];
    this.testChest = new Chest(this, x, y, chestId, itemId, itemData, this.gameManager);
    this.player.interactionComponent.registerInteractable(this.testChest);
  }

  // MapData.json の enemies 定義から敵を生成する。CollisionSystemには
  // 壺と同じ「destructible」として登録するだけでよく、敵専用の判定は不要。
  _createEnemy(enemyId, tileX, tileY, tileSize) {
    const enemyData = this.enemyData[enemyId];
    const pos = this.areaManager.tileToWorldXY(tileX, tileY);
    const enemy = new Enemy(this, pos.x, pos.y, enemyId, enemyData, this.player, tileSize);

    this.enemiesGroup.add(enemy);
    this.collisionSystem.registerDestructible(enemy);
  }

  // MapData.json の boss 定義からボスを生成する。EnemyGroupに加えることで
  // プレイヤーとの衝突・毎フレームのupdate呼び出しをそのまま再利用できる。
  _createBoss(bossSpawn, tileSize) {
    const bossData = this.bossData[bossSpawn.bossId];
    const pos = this.areaManager.tileToWorldXY(bossSpawn.x, bossSpawn.y);
    const boss = new Boss(this, pos.x, pos.y, bossSpawn.bossId, bossData, this.player, tileSize);

    this.enemiesGroup.add(boss);
    this.collisionSystem.registerDestructible(boss);
    this.collisionSystem.registerLightReactive(boss);
  }

  // MapData.json の exits 定義から、重なるとエリア移動するゾーンを生成する。
  // ゾーン自体はデータ駆動で追加され、コードを変更せず出口を増やせる。
  _createExitZones(exits) {
    exits.forEach((exit) => {
      const rect = this.areaManager.tileRectToWorldRect(exit.tileRect);
      const zone = this.add.zone(rect.x, rect.y, rect.width, rect.height).setOrigin(0);
      this.physics.add.existing(zone, true);

      this.physics.add.overlap(this.player, zone, () => this._handleExit(exit));
    });
  }

  _handleExit(exit) {
    if (this.isTransitioning) return;
    this.isTransitioning = true;

    this.sceneManager.transitionTo(SCENE_KEYS.GAME, {
      areaId: exit.toArea,
      entryPointId: exit.toEntryPointId,
    });
  }
}
