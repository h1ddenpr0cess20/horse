import { person } from 'madness-classics/characters/person';
import dario from './dario.js';
import sam from './sam.js';
import elon from './elon.js';
import zuck from './zuck.js';
import jensen from './jensen.js';
import sundar from './sundar.js';
import satya from './satya.js';
import demis from './demis.js';
import daniela from './daniela.js';
import { ballRadius, moves } from './moves.js';

/**
 * The cast of Dario Kart, out of their karts and on the court: the same
 * people (sculpted in Dario Kart's drivers/, and Daniela from Super Dario
 * Sis), made to play ball with the moves of moves.js.
 */

/** How many times life the cast are sculpted: Dario stands about 1.8 m. */
export const WORLD = 1.6;

const DEFS = { dario, sam, elon, zuck, jensen, sundar, satya, demis, daniela };

/** The people, made to play, by name: what the worker and the bake script bake. */
export const PEOPLE = Object.fromEntries(Object.entries(DEFS).map(([name, def]) => [name, person({ ...def, style: moves({ ball: ballRadius(def.scale, WORLD) }) })]));

/** The detail they're baked at: close enough for the camera over the shooter's shoulder. */
export const DETAIL = 0.5;

/** How tall each one stands, in meters (the top of the head). */
export const heightOf = (id) => DEFS[id].scale * 0.79 * WORLD;

/**
 * The roster. Each player has their person, a jersey color for the cards
 * and the scoreboard (their kart's), a line for the select screen, how they
 * shoot (`touch`: the size of their green and how kindly the rim treats
 * them; `aim`: how straight it goes when the release is off; `nerve`: how
 * steady they stay one letter from out; `range`: how far out they set from
 * when the computer plays them), each about 1, adding up to about the same
 * for everyone, and their favorite trick to call.
 *
 * `says` is what they say when they set one, make a match, miss, take a
 * letter, are out, and win.
 */
export const ROSTER = [
  {
    id: 'dario', name: 'Dario', title: 'The Constitutional Shooter', color: '#d97757', trim: '#f4efe6',
    line: 'Has written a very long essay about the arc of the jump shot. Follows it.',
    touch: 1.04, aim: 1.02, nerve: 1.0, range: 0.96, favorite: 'swish',
    says: {
      set: ['Exactly what the scaling laws predicted.', 'Carefully considered. Then let fly.', 'I wrote about this one in my essay.'],
      match: ['Aligned.', 'Matched, responsibly.', 'Within the safety margin.'],
      miss: ['I\u2019d like to flag that as a misaligned shot.', 'An unexpected capability failure.', 'We will study that carefully.'],
      letter: ['A responsible amount of letters.', 'Noted, and taken seriously.'],
      out: ['Well. That was not in the model card.'],
      win: ['Machines of loving grace. And a decent jumper.', 'Constitutionally undefeated.'],
    },
  },
  {
    id: 'sam', name: 'Sam', title: 'The Scaler', color: '#f2f2ee', trim: '#16161a',
    line: 'Every shot is from further out than the last one. On purpose.',
    touch: 0.98, aim: 0.98, nerve: 1.04, range: 1.12, favorite: 'normal',
    says: {
      set: ['That\u2019s the worst I will ever shoot.', 'Further out next time. Exponentially.', 'I think we\u2019ve basically figured out shooting.'],
      match: ['Matched. Raising a round on it.', 'Incremental. But it compounds.'],
      miss: ['That one needed a lot more compute.', 'A small setback. On the way to something huge.'],
      letter: ['In hindsight that letter will feel tiny.', 'We are being very careful with our letters.'],
      out: ['I\u2019m stepping back. For now.'],
      win: ['Feel the bucket.', 'Told you it would change everything.'],
    },
  },
  {
    id: 'elon', name: 'Elon', title: 'The Self-Shooter', color: '#b8bcc4', trim: '#1a1a1e',
    line: 'Says his jumper will shoot itself by next year. Shoots with his eyes shut to prove it.',
    touch: 0.94, aim: 0.98, nerve: 0.98, range: 1.18, favorite: 'blind',
    says: {
      set: ['Full self-shooting. Called it.', 'First principles. And a bit of luck.', 'Who needs eyes? Not me.'],
      match: ['Obviously.', 'Easy. Hardest thing ever done, though.'],
      miss: ['Hardware issue. Fixed next year.', 'Rapid unscheduled disassembly of my jumper.', 'The rim was mostly bots.'],
      letter: ['Letters are a legacy system.', 'I am buying the alphabet.'],
      out: ['I\u2019m starting my own league. Better rims.'],
      win: ['Next stop: a hoop on Mars.', 'Told you. Self-shooting.'],
    },
  },
  {
    id: 'zuck', name: 'Zuck', title: 'The Metaverse Champ', color: '#2f6fe0', trim: '#e8eef8',
    line: 'Does jiu-jitsu now. Shoots underhand, because nobody can tell him not to.',
    touch: 1.0, aim: 1.04, nerve: 1.02, range: 0.94, favorite: 'granny',
    says: {
      set: ['In the metaverse that was a dunk.', 'Move fast and make shots.', 'Underhand. Open source. Free for everyone.'],
      match: ['Senator, I make shots.', 'Copied it. Shipped it.'],
      miss: ['Move fast and break rims.', 'That was a beta.'],
      letter: ['Pivoting to a new letter strategy.', 'We are investing heavily in not doing that again.'],
      out: ['Fine. I\u2019m going to the bunker.'],
      win: ['Domination. Mostly of the other players.', 'Connecting the world. To my jumper.'],
    },
  },
  {
    id: 'jensen', name: 'Jensen', title: 'The Leather Jacket', color: '#76b900', trim: '#121214',
    line: 'Shoots in the leather jacket. Every ball on the court runs on his chips.',
    touch: 1.06, aim: 0.98, nerve: 1.0, range: 1.0, favorite: 'swish',
    says: {
      set: ['The more you shoot, the more you make.', 'Accelerated.', 'Sold out. That shot is sold out.'],
      match: ['Matched, at a fraction of the power.', 'Of course. It runs on my chips.'],
      miss: ['Supply constraint on swishes.', 'That was the old architecture.'],
      letter: ['We will ship more letters than anyone.', 'A temporary shortage.'],
      out: ['Even I can\u2019t buy back that letter.'],
      win: ['Every hoop in the world runs on my jumper.', 'The jacket stays on.'],
    },
  },
  {
    id: 'sundar', name: 'Sundar', title: 'The Searcher', color: '#ea4335', trim: '#fbbc05',
    line: 'Unfailingly polite. Searches for the right angle off the glass and shows you ten.',
    touch: 1.02, aim: 1.04, nerve: 1.0, range: 0.95, favorite: 'bank',
    says: {
      set: ['Here are ten more ways that goes in.', 'I\u2019m feeling lucky.', 'Indexed. Ranked. Banked.'],
      match: ['Found it.', 'Top result.'],
      miss: ['Did you mean: swish?', 'Your shot could not be found.'],
      letter: ['I\u2019m feeling unlucky.', 'We are sunsetting that shot.'],
      out: ['This game has been discontinued.'],
      win: ['Organizing the world\u2019s buckets.', 'And that\u2019s a wrap. Politely.'],
    },
  },
  {
    id: 'satya', name: 'Satya', title: 'The Partner', color: '#00a4ef', trim: '#f4f4f0',
    line: 'Calm, kind, and owns a stake in every other player\u2019s jumper.',
    touch: 1.0, aim: 1.02, nerve: 1.08, range: 0.9, favorite: 'bank',
    says: {
      set: ['Let\u2019s empower every shot on the planet.', 'A growth mindset. And a bank shot.'],
      match: ['We partnered on that one.', 'I own forty-nine percent of that shot anyway.'],
      miss: ['We will partner on the next one.', 'A learning moment.'],
      letter: ['I hold a minority stake in that letter.', 'Empathy for myself, right now.'],
      out: ['I\u2019ll still get a share of the winnings.'],
      win: ['Every hoop, every person, every organization.', 'A very good quarter.'],
    },
  },
  {
    id: 'demis', name: 'Demis', title: 'The Grandmaster', color: '#7b4ae0', trim: '#e8e0f8',
    line: 'A chess prodigy before any of this. Has already worked out every angle off the glass.',
    touch: 1.02, aim: 1.06, nerve: 1.02, range: 0.92, favorite: 'bank',
    says: {
      set: ['Solved it. Like a protein.', 'I saw that shot forty moves ago.', 'Move thirty-seven.'],
      match: ['Predicted.', 'As the simulation said.'],
      miss: ['A suboptimal move. Rare.', 'Even AlphaGo lost game four.'],
      letter: ['An interesting position. For me, not you.', 'Recalculating.'],
      out: ['Resigning. Graciously.'],
      win: ['Checkmate. Wrong game. Still won.', 'Solved.'],
    },
  },
  {
    id: 'daniela', name: 'Daniela', title: 'The Operator', color: '#c86848', trim: '#f4ece0',
    line: 'Keeps the whole company running. Fresh from getting Mr. Buttons back, and very hard to rattle.',
    touch: 1.02, aim: 1.0, nerve: 1.12, range: 0.92, favorite: 'normal',
    says: {
      set: ['That\u2019s how you run a tight operation.', 'Scheduled, shipped, swished.', 'For Mr. Buttons.'],
      match: ['Handled.', 'On it. Done.'],
      miss: ['Noted. Fixing it next sprint.', 'Okay, that one\u2019s on me.'],
      letter: ['We have a process for this.', 'Fine. I\u2019ve had worse weeks.'],
      out: ['Someone else can run this meeting.'],
      win: ['Mr. Buttons, we did it.', 'And that\u2019s the quarter closed.'],
    },
  },
];

export const BY_ID = Object.fromEntries(ROSTER.map((r) => [r.id, r]));

/** Something for `who` to say about `what`, picked by `rng`. */
export function say(who, what, rng = Math.random) {
  const lines = BY_ID[who]?.says?.[what];
  return lines?.length ? lines[Math.floor(rng() * lines.length)] : '';
}
