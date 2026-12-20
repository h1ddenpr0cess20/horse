# HORSE

A game of HORSE on the [Madness Engine](https://github.com/h1ddenpr0cess20/madness-engine), with the cast of [Dario Kart](https://github.com/h1ddenpr0cess20/dario-kart) out of their karts and on the court.

> The Grand Prix is over. The karts are parked. Somebody found a ball.

## Play

```sh
npm install
npm run dev      # http://127.0.0.1:5399
npm run build    # bakes the players, then builds to dist/
npm test
```

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Walk to a spot (when you're setting) | WASD or arrows | Left stick | Drag toward where to go |
| Shoot: hold, let go in the green | Space (or J, K) | A (or RT) | Hold SHOOT |
| Change the call (when you're setting) | T or Tab, or 1 to 5 | Y or X | CALL |
| Pause, mute | Esc or P, M | Start | |

## The rules

Whoever sets the shot walks anywhere on the court, picks a call, and shoots. Make it, and everyone else has to make the same shot: the same spot, the same call. Miss the match and take a letter. Spell the word and you're out; the last one standing wins.

- The setter keeps setting for as long as they keep making. Miss a set and it passes to the next player, with no letter.
- One letter from out, you get a second go at the match (the playground's last-chance rule; it can be turned off).
- Spell HORSE for the full game, or PIG for a quick one.

The calls:

| Call | What counts |
|---|---|
| Straight up | Any make. |
| Off the glass | It has to hit the backboard before it goes in. |
| Nothing but net | No rim, no glass. |
| Granny shot | Underhand, from the knees. The meter runs fast. |
| Eyes closed | The meter is hidden. Count it in your head. |

## Shooting

Hold to shoot and the meter fills; held too long, it comes back down. Let go in the green and the shot is good. Dead in the middle of it is a perfect release. The green is as wide as the shot allows: wide from close in, a sliver from way downtown, and its middle sits higher up the meter the further out you are. One letter from out, the meter runs a little faster (less so for a cool head).

The ball really flies: gravity, the iron as a ring of round bar, the glass as a box, the floor. A good release from the right spot swishes; a bad one clanks, rattles in and out, or misses everything. Whether a shot counts for its call is read off what the ball touched on the way.

## The courts

1. **The Rooftop.** A painted court on top of the office on Mission Street, a Saturday morning, the Grand Prix banners still up.
2. **The Server Room.** Polished floor between the racks, after hours.
3. **Mars Rec Center.** A third of Earth's gravity: every shot hangs, and every brick bounces for ever.

## The cast

The nine from Dario Kart and Super Dario Sis, sculpted as they are there (`src/cast/`, copied unchanged from `dario-kart/src/drivers` and `super-dario-sis/src/cast/daniela.js`): Dario, Sam, Elon, Zuck, Jensen, Sundar, Satya, Demis and Daniela. Each has their own touch (the size of their green), aim (how straight a bad release still goes), nerve (how steady they stay on their last letter), range (how far out they set when the computer plays them) and a favorite trick, and something to say when they set, match, miss, take a letter, go out and win.

Play against the computer (Rookie, Pro or Legend), or pass the controller round: up to four players, any of them you, a friend or the computer.

## How it's built

- `src/game/court.js`: the court in meters: the rim, the glass, the lines, where a shot may be taken from.
- `src/game/ball.js`: the ball in flight, and the perfect shot from anywhere for each call (a bank is found by trying spots on the glass).
- `src/game/shot.js`: the meter, what a release does to the ball, and how the computer lets go.
- `src/game/rules.js`: the rules of HORSE and nothing else.
- `src/game/ai.js`: what the computer sets.
- `src/game/match.js`: a game, played on the court; `arena.js` stands the court up; `player.js` puts one of the cast on it.
- `src/cast/moves.js`: the cast's basketball moves (holding the ball, dribbling, the jump shot, the granny, cheering, groaning); the hands go to the ball, and the game asks the same place to draw it.
- The players are baked by `npm run bake` into `public/bakes/`, as Dario Kart's drivers are, and sculpted in workers for any that are missing. `node scripts/bakes-as-text.mjs` makes base64 copies of them in `dist/bakes/` for hosts that serve only text.

A work of parody. All the characters are caricatures.
