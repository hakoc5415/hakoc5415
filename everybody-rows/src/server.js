// Where accounts and the score table live. null: on this device only (the preview page may not talk to the internet).
// key: the web key of the Firebase project (no secret, every app carries it openly); api: the function of server/, set up as server/KURULUM.md says;
// mail: Firebase wants an address for every account, so one is made of the player name. The ending exists nowhere: nothing can ever be sent there.
export const SERVER = null;   // { key: 'AIza…', api: 'https://europe-west1-<project>.cloudfunctions.net/rows', mail: 'rowers.invalid' }
// Where the game can be had, once it is in the stores. It goes along with every picture that is shared; '' while there is no such place.
export const HOME = '';
