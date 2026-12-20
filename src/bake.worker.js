import { serveBakes } from 'madness-engine/models/bake';
import { PEOPLE } from './cast/index.js';

// Sculpts a player off the main thread, when there is no baked file for them.
serveBakes(PEOPLE);
