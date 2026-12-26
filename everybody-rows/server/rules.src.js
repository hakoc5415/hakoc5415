// What the server knows of the game: the rules, the names, the countries. ./server/build.sh makes functions/rules/<number>.mjs of it. The files of earlier
// numbers stay: phones that have not been updated yet still row by them.
export { RULES, replay, human } from '../src/tape.js';
export { badName, clean, fold } from '../src/account.js';
export { okWho } from '../src/look.js';
export { LAND } from '../src/lands.js';
