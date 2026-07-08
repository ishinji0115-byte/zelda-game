import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';

const MAX_CONCURRENT_SFX = 6; // 第6回パフォーマンス方針: サウンドは同時再生数を制限する
const BGM_FADE_MS = 400;

// ============================================================
// AudioManager.js
//
// 責務: BGM・効果音の再生/停止と、同時再生数の制限のみ。
//
// 現段階ではフリー音源をまだ導入していないため、Web Audio API の
// オシレーターで単純な音を合成して代用する（PlaceholderTextures.js
// と同じ方針）。Audio.json の各エントリを本物の音声ファイルパスに
// 差し替え、Phaserの通常のsound読み込みに切り替えるだけで
// 本実装へ移行できるよう、呼び出し側のAPI（playBgm/playSfx）は
// 差し替えを見据えて汎用的な形にしてある。
//
// 「何のイベントで何の音を鳴らすか」は bindGameplayEvents() に
// まとめ、各Entity側は音のことを一切知らなくてよい（疎結合）。
// ============================================================
export default class AudioManager {
  /**
   * @param {Phaser.Scene} scene
   * @param {{bgm: object, sfx: object}} audioData Audio.json の中身
   */
  constructor(scene, audioData) {
    this.scene = scene;
    this.bgmConfig = audioData.bgm;
    this.sfxConfig = audioData.sfx;

    this._bgmOsc = null;
    this._bgmGain = null;
    this._currentBgmId = null;
    this._activeSfxCount = 0;
  }

  /**
   * 短い効果音を1つ再生する。同時再生数の上限に達している場合は鳴らさない。
   * @param {string} id Audio.json の sfx キー
   */
  playSfx(id) {
    const cfg = this.sfxConfig[id];
    if (!cfg || this._activeSfxCount >= MAX_CONCURRENT_SFX) return;

    const ctx = this._getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cfg.type;
    osc.frequency.setValueAtTime(cfg.frequency, ctx.currentTime);
    gain.gain.setValueAtTime(cfg.volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + cfg.durationMs / 1000);
    osc.connect(gain).connect(ctx.destination);

    this._activeSfxCount += 1;
    osc.onended = () => {
      this._activeSfxCount -= 1;
      osc.disconnect();
      gain.disconnect();
    };

    osc.start();
    osc.stop(ctx.currentTime + cfg.durationMs / 1000);
  }

  /**
   * ループするBGMを再生する。同じIDが既に再生中なら何もしない。
   * @param {string} id Audio.json の bgm キー
   */
  playBgm(id) {
    if (this._currentBgmId === id) return;

    const cfg = this.bgmConfig[id];
    if (!cfg) return;

    this.stopBgm();

    const ctx = this._getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cfg.type;
    osc.frequency.setValueAtTime(cfg.frequency, ctx.currentTime);
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(cfg.volume, ctx.currentTime + BGM_FADE_MS / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start();

    this._bgmOsc = osc;
    this._bgmGain = gain;
    this._currentBgmId = id;
  }

  stopBgm() {
    if (!this._bgmOsc) return;

    const ctx = this._getAudioContext();
    const osc = this._bgmOsc;
    const gain = this._bgmGain;

    if (ctx) {
      gain.gain.linearRampToValueAtTime(0, ctx.currentTime + BGM_FADE_MS / 1000);
      this.scene.time.delayedCall(BGM_FADE_MS, () => {
        try {
          osc.stop();
        } catch {
          // 既に停止している場合は無視する
        }
        osc.disconnect();
        gain.disconnect();
      });
    }

    this._bgmOsc = null;
    this._bgmGain = null;
    this._currentBgmId = null;
  }

  /** ゲームプレイ中のイベントと効果音の対応をまとめて購読する（GameScene専用） */
  bindGameplayEvents() {
    this._onPlayerAttack = () => this.playSfx('attack');
    this._onPlayerDamaged = () => this.playSfx('damage');
    this._onItemPickup = () => this.playSfx('itemPickup');
    this._onChestOpened = () => this.playSfx('chest');
    this._onGimmickSolved = () => this.playSfx('door');
    this._onEnemyDead = () => this.playSfx('enemyDefeat');
    this._onBossHpChanged = () => this.playSfx('bossHit');

    EventBus.on(EVENTS.PLAYER_ATTACK, this._onPlayerAttack);
    EventBus.on(EVENTS.PLAYER_DAMAGED, this._onPlayerDamaged);
    EventBus.on(EVENTS.ITEM_PICKUP, this._onItemPickup);
    EventBus.on(EVENTS.CHEST_OPENED, this._onChestOpened);
    EventBus.on(EVENTS.GIMMICK_SOLVED, this._onGimmickSolved);
    EventBus.on(EVENTS.ENEMY_DEAD, this._onEnemyDead);
    EventBus.on(EVENTS.BOSS_HP_CHANGED, this._onBossHpChanged);
  }

  _unbindGameplayEvents() {
    EventBus.off(EVENTS.PLAYER_ATTACK, this._onPlayerAttack);
    EventBus.off(EVENTS.PLAYER_DAMAGED, this._onPlayerDamaged);
    EventBus.off(EVENTS.ITEM_PICKUP, this._onItemPickup);
    EventBus.off(EVENTS.CHEST_OPENED, this._onChestOpened);
    EventBus.off(EVENTS.GIMMICK_SOLVED, this._onGimmickSolved);
    EventBus.off(EVENTS.ENEMY_DEAD, this._onEnemyDead);
    EventBus.off(EVENTS.BOSS_HP_CHANGED, this._onBossHpChanged);
  }

  _getAudioContext() {
    const ctx = this.scene.sound?.context;
    if (ctx && ctx.state === 'suspended') {
      // ブラウザの自動再生制限により、ユーザー操作後まで一時停止していることがある
      ctx.resume();
    }
    return ctx ?? null;
  }

  destroy() {
    this._unbindGameplayEvents();
    this.stopBgm();
  }
}
