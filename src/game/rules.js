/**
 * The rules of HORSE, and nothing else: whose shot it is, what they have to
 * make, who has which letters, who is out and who is left.
 *
 * - The setter takes any shot they like, from anywhere, calling how it has
 *   to go in (`call`). Miss it, and setting passes to the next player.
 * - Make it, and everyone else, in turn, has to match it: the same spot, the
 *   same call. Miss the match and take a letter.
 * - The setter keeps setting for as long as they keep making.
 * - Spell the whole word and you're out. The last one standing wins.
 * - On the last letter, a player gets one more go at the match (`lastChance`),
 *   as the playground rule has it.
 *
 * Everything that happens comes back from `shot()` as events, in order, for
 * the game to show and say.
 */

export function createHorse(players, { word = 'HORSE', lastChance = true } = {}) {
  if (players.length < 2) throw new Error('HORSE takes at least two players');
  const letters = Object.fromEntries(players.map((p) => [p, 0]));
  const state = {
    word, players: [...players], letters, out: [],
    setter: players[0], phase: 'set', shot: null, queue: [], second: false, winner: null, turn: 0,
  };
  const alive = () => state.players.filter((p) => !state.out.includes(p));
  const nextAfter = (p) => {
    const live = alive();
    const order = state.players;
    for (let i = 1; i <= order.length; i++) {
      const q = order[(order.indexOf(p) + i) % order.length];
      if (live.includes(q)) return q;
    }
    return p;
  };
  /** How many places after `from` player `p` comes in the order of play. */
  const orderFrom = (p, from) => {
    const n = state.players.length;
    return (state.players.indexOf(p) - state.players.indexOf(from) + n) % n;
  };

  return {
    state,
    alive,
    /** Who shoots now. */
    get shooter() { return state.phase === 'set' ? state.setter : state.queue[0]; },
    /** The word as far as `p` has spelled it. */
    spelled: (p) => state.word.slice(0, state.letters[p]),
    /** Whether `p` is one letter from out. */
    onLast: (p) => state.letters[p] === state.word.length - 1,
    get over() { return state.phase === 'over'; },

    /**
     * The shot just taken: `made` (it counted, for the call), and for a set,
     * `spot` and `call`. Returns the events it set off.
     */
    shot(made, { spot = null, call = 'normal' } = {}) {
      if (state.phase === 'over') return [];
      const ev = [];
      state.turn += 1;
      if (state.phase === 'set') {
        const who = state.setter;
        if (made) {
          state.shot = { spot, call, by: who };
          state.queue = alive().filter((p) => p !== who);
          // In the order of play from the setter.
          state.queue.sort((a, b) => orderFrom(a, who) - orderFrom(b, who));
          state.phase = 'match';
          state.second = false;
          ev.push({ type: 'set', who, spot, call });
          ev.push({ type: 'match', who: state.queue[0] });
        } else {
          const next = nextAfter(who);
          state.setter = next;
          state.shot = null;
          ev.push({ type: 'missedSet', who });
          ev.push({ type: 'setter', who: next });
        }
        return ev;
      }
      // A match.
      const who = state.queue[0];
      if (made) {
        ev.push({ type: 'matched', who, second: state.second });
        state.queue.shift();
        state.second = false;
      } else if (lastChance && state.letters[who] === state.word.length - 1 && !state.second) {
        state.second = true;
        ev.push({ type: 'lastChance', who });
        return ev;
      } else {
        state.letters[who] += 1;
        state.second = false;
        const n = state.letters[who];
        ev.push({ type: 'letter', who, letter: state.word[n - 1], spelled: state.word.slice(0, n) });
        state.queue.shift();
        if (n >= state.word.length) {
          state.out.push(who);
          ev.push({ type: 'out', who });
        }
      }
      if (alive().length === 1) {
        state.phase = 'over';
        state.winner = alive()[0];
        state.queue = [];
        ev.push({ type: 'win', who: state.winner });
        return ev;
      }
      if (state.queue.length) ev.push({ type: 'match', who: state.queue[0] });
      else {
        // Everyone has had their go: the setter sets again.
        state.phase = 'set';
        state.shot = null;
        ev.push({ type: 'setter', who: state.setter, again: true });
      }
      return ev;
    },
  };
}
