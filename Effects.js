// ============================================================
// Effects.js
//
// 責務: 演出（第13回）で使う小さな視覚効果を、状態を持たない
// 関数として提供するのみ。各Entityはこれらを呼ぶだけでよく、
// tweenの詳細を知らなくてよい（共通処理の再利用・DRY）。
//
// スプライトシートによる本格的なアニメーションが無い現段階では、
// スケール・アルファのtweenで「それらしい動き」を代用する
// （PlaceholderTextures.js / AudioManager.js と同じ「仮実装」の方針）。
//
// spawnSlashEffect / floatingText は頻繁に呼ばれるため、
// `scene.effectPool` が存在すればそれを使って使い回す（第14回方針:
// 不要なオブジェクトの生成・破棄を避ける）。EffectPoolを持たない
// シーンでは、従来どおり生成して使い捨てる（フォールバック）。
// ============================================================

/** 出現時の「ポップイン」演出（敵・ボスの出現に使う） */
export function popIn(scene, target, duration = 200) {
  target.setScale(0);
  scene.tweens.add({
    targets: target,
    scale: 1,
    duration,
    ease: 'Back.Out',
  });
}

/**
 * 消滅時の「ポップアウト」演出。tween完了後に実際に破棄する。
 * 敵・ボスの撃破、アイテムの取得などに使う。
 */
export function popOutAndDestroy(scene, target, duration = 200, onComplete) {
  scene.tweens.add({
    targets: target,
    scale: 0,
    alpha: 0,
    duration,
    ease: 'Back.In',
    onComplete: () => {
      onComplete?.();
      target.destroy();
    },
  });
}

/** 一瞬だけ拡大して戻る「ポン」という強調演出（ギミック解決・宝箱オープン等） */
export function bump(scene, target, { scale = 1.3, duration = 150 } = {}) {
  scene.tweens.add({
    targets: target,
    scale,
    duration: duration / 2,
    yoyo: true,
    ease: 'Sine.easeOut',
  });
}

/** 攻撃の一瞬の斬撃エフェクト。当たり判定とは独立した見た目専用のオブジェクト */
export function spawnSlashEffect(scene, x, y, size = 20) {
  const pool = scene.effectPool;
  const gfx = pool ? pool.acquireRect(x, y, size) : scene.add.rectangle(x, y, size, size, 0xffffff, 0.8).setDepth(900);

  scene.tweens.add({
    targets: gfx,
    alpha: 0,
    scale: 1.6,
    duration: 150,
    onComplete: () => {
      if (pool) {
        pool.releaseRect(gfx);
      } else {
        gfx.destroy();
      }
    },
  });
}

/** 被ダメージ/回復量を示す、ふわっと上に浮いて消える数字表示 */
export function floatingText(scene, x, y, text, color = '#ffffff') {
  const pool = scene.effectPool;
  const label = pool
    ? pool.acquireText(x, y, text, color)
    : scene.add.text(x, y, text, { fontSize: '10px', color }).setOrigin(0.5).setDepth(2000);

  scene.tweens.add({
    targets: label,
    y: y - 16,
    alpha: 0,
    duration: 600,
    onComplete: () => {
      if (pool) {
        pool.releaseText(label);
      } else {
        label.destroy();
      }
    },
  });
}
