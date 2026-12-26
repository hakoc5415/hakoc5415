// Where accounts and the score table live. null: on this device only, as on the preview page, which may not talk to the internet (./build.sh text).
// key: the web key of the Firebase project (no secret, every app carries it openly); api: the function of server/, set up as server/KURULUM.md says;
// mail: Firebase wants an address for every account, so one is made of the player name. The ending exists nowhere: nothing can ever be sent there.
/* global TEXT_ASSETS */
export const SERVER = typeof TEXT_ASSETS !== 'undefined' && TEXT_ASSETS ? null : { key: 'AIzaSyCf28YECeYbalWDPiTwsnoPjjXCsaE36DA', api: 'https://europe-west1-everybody-rows-9j0ep.cloudfunctions.net/rows', mail: 'rowers.invalid' };
// Where the game can be had, once it is in the stores. It goes along with every picture that is shared; '' while there is no such place.
export const HOME = '';
