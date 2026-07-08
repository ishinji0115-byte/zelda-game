// ============================================================
// SaveManager.js
//
// 責務: GameManagerのシリアライズ結果をlocalStorageへ書き込み/
// 読み込みすることのみ。「いつ保存するか」の判断はGameScene側が行う
// （第3回仕様: オートセーブのみ。手動セーブは採用しない）。
//
// 保存内容そのもの（現在のエリア・所持アイテム等）はGameManagerが
// 責任を持つため、本クラスはあくまで「入れ物」に徹する。
// ============================================================
const STORAGE_KEY = 'zelda_game_save_v1';

export default class SaveManager {
  /**
   * @param {import('../core/GameManager.js').default} gameManager
   * @returns {boolean} 保存に成功したか
   */
  save(gameManager) {
    try {
      const payload = {
        gameManager: gameManager.serialize(),
        savedAt: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (error) {
      // プライベートブラウジング等でlocalStorageが使えない環境を考慮し、
      // 例外を投げずに失敗を示す値を返すだけにする。
      console.error('SaveManager: 保存に失敗しました', error);
      return false;
    }
  }

  /** @returns {{gameManager: object, savedAt: number}|null} */
  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (error) {
      console.error('SaveManager: 読み込みに失敗しました', error);
      return null;
    }
  }

  hasSave() {
    try {
      return localStorage.getItem(STORAGE_KEY) !== null;
    } catch {
      return false;
    }
  }

  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // 削除の失敗は致命的ではないため無視する
    }
  }
}
