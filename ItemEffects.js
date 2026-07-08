import EventBus from '../core/EventBus.js';
import { EVENTS } from '../core/Constants.js';

// ============================================================
// ItemEffects.js
//
// 責務: 「アイテムを手に入れたときに何が起こるか」を一箇所にまとめる。
// Item（接触取得）と Chest（インタラクト取得）の両方から呼ばれるため、
// ここに実処理を集約することで重複コードを避ける（DRY）。
//
// コイン(coin)自体の加算処理はGameManagerがEVENTS.ITEM_PICKUPを
// 購読して行うため、ここでは何もしない（責務の分離）。
// ============================================================

/**
 * @param {import('../entities/Player.js').default} player
 * @param {string} itemId ItemData.json のキー
 * @param {{name:string, effect:{type:string, amount?:number}}} itemData
 */
export function applyItemEffect(player, itemId, itemData) {
  const { effect, name } = itemData;

  switch (effect.type) {
    case 'heal':
      player.healthComponent.heal(effect.amount);
      break;
    case 'key':
      player.inventoryComponent.addKey(effect.amount);
      break;
    case 'lightShard':
      player.inventoryComponent.addLightShard(effect.amount);
      break;
    case 'special':
      player.inventoryComponent.addSpecialItem(itemId);
      break;
    case 'coin':
      // GameManagerがEVENTS.ITEM_PICKUPを購読して所持コインを加算するため、ここでは何もしない
      break;
    default:
      break;
  }

  EventBus.emit(EVENTS.ITEM_PICKUP, { type: effect.type, amount: effect.amount, itemId });
  EventBus.emit(EVENTS.NOTIFY_MESSAGE, `${name}を手に入れた！`);
}
