// ============================================================
// StateMachine.js
//
// 責務: 状態の切り替え(transition)と現在の状態の実行(update)のみ。
// 敵AI専用にせず、将来NPCや他の状態を持つEntityでも使い回せる
// 汎用クラスとする（第5回・第7回方針: 共通クラスの最大限利用）。
//
// 各状態は { enter(context), execute(context, time, delta), exit(context) }
// の形で定義する。contextには通常、状態を使う側のEntity自身を渡す。
// ============================================================
export default class StateMachine {
  /**
   * @param {string} initialState
   * @param {Object<string, {enter?:Function, execute?:Function, exit?:Function}>} states
   * @param {*} context 各状態のコールバックに渡す値（通常はEntity自身）
   */
  constructor(initialState, states, context) {
    this.states = states;
    this.context = context;
    this.currentStateName = null;
    this.transition(initialState);
  }

  transition(name) {
    if (this.currentStateName === name) return;

    this.states[this.currentStateName]?.exit?.(this.context);
    this.currentStateName = name;
    this.states[this.currentStateName]?.enter?.(this.context);
  }

  update(time, delta) {
    this.states[this.currentStateName]?.execute?.(this.context, time, delta);
  }
}
