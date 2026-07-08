import Phaser from 'phaser';
import DestructibleComponent from '../components/DestructibleComponent.js';

// ============================================================
// TestPot.js
//
// 仮の壺Entity（第2回 探索要素）。CollisionSystemの攻撃判定が
// 正しく動作することを確認するための最小実装。
// 将来、アイテムドロップ(第7フェーズ)と連携する本実装に置き換える。
// ============================================================
export default class TestPot extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    super(scene, x, y, 'pot');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.body.setImmovable(true);
    this.body.setAllowGravity(false);

    this.destructibleComponent = new DestructibleComponent(this, { hp: 1 });
  }
}
