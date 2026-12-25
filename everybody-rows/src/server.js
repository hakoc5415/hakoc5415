// Where accounts live. null: on this device only (the preview page may not talk to the internet).
// To keep them online, put the web key and the project id of a Firebase project here and add the
// rules from server/firestore.rules to that project.
export const SERVER = null;   // { key: '…', project: '…', mail: 'players.example.app' }
// Where the game can be had, once it is in the stores. It goes along with every picture that is shared; '' while there is no such place.
export const HOME = '';
