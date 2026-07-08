// ============================================================
// HUD.js
//
// 責務: 常時表示のHUD（HP・所持コイン）の表示更新のみ。
// 第6回仕様: 「常時表示」はHPと所持コインの2つに絞り、
// 画面を占有しすぎないシンプルな表示とする。
// ============================================================
const DEPTH = 1000;

export default class HUD {
  /**
   * @param {Phaser.Scene} scene
   * @param {{hp:number, maxHp:number, coins:number}} initialState
   */
  constructor(scene, { hp, maxHp, coins }) {
    this.hpText = scene.add
      .text(10, 10, '', { fontSize: '12px', color: '#ffffff' })
      .setScrollFactor(0)
      .setDepth(DEPTH);

    this.coinText = scene.add
      .text(10, 26, '', { fontSize: '12px', color: '#ffe066' })
      .setScrollFactor(0)
      .setDepth(DEPTH);

    this.setHp(hp, maxHp);
    this.setCoins(coins);
  }

  setHp(hp, maxHp) {
    this.hpText.setText(`HP: ${hp}/${maxHp}`);
  }

  setCoins(coins) {
    this.coinText.setText(`Coin: ${coins}`);
  }

  destroy() {
    this.hpText.destroy();
    this.coinText.destroy();
  }
}
