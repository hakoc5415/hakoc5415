// The whole story in one place: nine chapters, one unbroken run. What a RO does is different in every one of them.
// waves: tempo of each wave, always a little faster than the one before. meter: what grows while you row. kinds: which ROs the chapter plays with.
// tune: the pieces of music, one per wave; a wave that was added later has a number of its own, so that all others stay as they are. tail: beats after the last big RO in which nobody has to press and everybody can look
export const CHAPTERS = [
  { id: 'voyage', bpm: [78, 84, 90, 96], tune: [0, 1, 2, 3], tail: 5, meter: [0, 6371, 'km'], kinds: [['ro'], ['ro', 'side'], ['ro', 'hold'], ['ro', 'hold', 'twice']] },
  { id: 'mall', bpm: [100, 104], tune: [4, 5], tail: 5, meter: [0, 180, 'steps'], kinds: [['ro', 'rush'], ['ro', 'twice', 'rush']] },
  { id: 'king', bpm: [107, 110], tune: [6, 7], tail: 10, meter: [0, 100, 'awake'], kinds: [['ro', 'still', 'hold'], ['ro', 'still', 'rush', 'twice']] },
  { id: 'storting', bpm: [113, 116], tune: [8, 9], tail: 5, meter: [0, 169, 'votes'], kinds: [['ro', 'twice', 'still'], ['ro', 'side', 'hold', 'rush']] },
  { id: 'square', bpm: [119, 121, 123, 125, 127], tune: [10, 11, 23, 24, 12], tail: 10, meter: [8, 50000, 'people'], kinds: [['ro', 'twice', 'still'], ['ro', 'hold', 'rush'], ['ro', 'twice', 'still', 'hold'], ['ro', 'rush', 'twice', 'still'], ['ro', 'twice', 'rush', 'still', 'hold']] },
  { id: 'stadium', bpm: [128, 130, 132], tune: [13, 14, 15], tail: 5, meter: [0, 3, 'goals'], kinds: [['ro', 'rush', 'twice', 'still'], ['ro', 'hold', 'rush', 'twice'], ['ro', 'twice', 'still', 'rush', 'hold']] },
  { id: 'aurora', bpm: [134, 136], tune: [16, 17], tail: 5, meter: [0, 100, 'light'], kinds: [['side', 'hold', 'still'], ['side', 'hold', 'rush', 'still']] },
  { id: 'parade', bpm: [138, 141], tune: [18, 19], tail: 5, meter: [0, 1300, 'metres'], kinds: [['ro', 'twice', 'rush', 'still'], ['ro', 'twice', 'hold', 'rush', 'still']] },
  { id: 'valhalla', bpm: [144, 147, 150], tune: [20, 21, 22], meter: [1, 99, 'saga'], kinds: [['side', 'twice', 'still', 'rush'], ['ro', 'twice', 'hold', 'rush', 'still'], ['ro', 'side', 'hold', 'rush', 'still', 'twice']], endless: true },
];
// The same nine places for those who have rowed there already: faster, with more colours, and with music of its own (piece number + MASTER)
export const HARD = [
  { bpm: [104, 109, 114, 119], kinds: [['ro', 'side', 'twice'], ['ro', 'side', 'still', 'rush'], ['ro', 'hold', 'twice', 'still'], ['ro', 'side', 'rush', 'twice', 'still']] },
  { bpm: [124, 128], kinds: [['ro', 'rush', 'twice', 'still'], ['ro', 'side', 'twice', 'rush', 'hold']] },
  { bpm: [130, 133], kinds: [['ro', 'side', 'still', 'hold', 'twice'], ['ro', 'still', 'rush', 'twice']] },
  { bpm: [135, 138], kinds: [['ro', 'side', 'twice', 'still', 'rush'], ['side', 'twice', 'hold', 'rush']] },
  { bpm: [140, 142, 144, 146, 148], kinds: [['ro', 'twice', 'still', 'rush'], ['side', 'hold', 'rush', 'twice'], ['ro', 'side', 'twice', 'still', 'hold'], ['side', 'rush', 'twice', 'still'], ['ro', 'side', 'twice', 'rush', 'still', 'hold']] },
  { bpm: [149, 151, 153], kinds: [['side', 'rush', 'twice', 'still'], ['ro', 'side', 'hold', 'rush', 'twice'], ['side', 'twice', 'still', 'rush', 'hold']] },
  { bpm: [154, 156], kinds: [['side', 'hold', 'still', 'twice'], ['side', 'hold', 'rush', 'still', 'twice']] },
  { bpm: [158, 160], kinds: [['ro', 'side', 'twice', 'rush', 'still'], ['side', 'twice', 'hold', 'rush', 'still']] },
  { bpm: [162, 165, 168], kinds: [['side', 'twice', 'still', 'rush'], ['side', 'twice', 'hold', 'rush', 'still'], ['side', 'hold', 'rush', 'still', 'twice']] },
];
export const MASTER = 40;
export const UP = 3;   // in Valhalla, where it never ends, every wave is this much faster than the last
export const PRE = 8;   // beats of story before the first drum of a chapter
export const FIRST = CHAPTERS.map((_, i) => CHAPTERS.slice(0, i).reduce((a, c) => a + c.bpm.length, 0));
export const LAST_CHAPTER = CHAPTERS.length - 1;
export function where(k, hard = false) { let c = 0; while (c < LAST_CHAPTER && k >= FIRST[c + 1]) c++; const C = CHAPTERS[c], j = k - FIRST[c], n = C.bpm.length; const L = hard ? HARD[c] : C, t = C.tune[j % n], base = L.bpm[j % n];
  return { ch: c, j, C, hard, tune: t + (hard ? MASTER : 0), base, level: hard ? 21 + C.tune[0] * .2 + j * (c === LAST_CHAPTER ? 1.2 : .1) : C.tune[0] + (c === LAST_CHAPTER ? j : j * (c === 4 ? .5 : 1)), bpm: base + Math.floor(j / n) * UP * n, kinds: L.kinds[j % n], first: j === 0, last: !C.endless && j === n - 1, round: Math.floor(j / n) };   // base: the tempo its music was played in
}
export const TUNES = FIRST[LAST_CHAPTER] + CHAPTERS[LAST_CHAPTER].bpm.length;   // as many pieces as waves

// ---------- words, in the player's own language where I know it
const en = {
  boom: 'BOOM', title: 'Everybody Rows', start: 'Start the RO', rowOn: 'Row on',
  units: { km: 'km to America', steps: 'steps up', awake: 'awake', votes: 'votes in favour', people: 'people rowing', goals: 'goals', light: 'of the sky alight', metres: 'metres to the palace', saga: 'sagas sung' }, one: { goals: 'goal', saga: 'saga sung', steps: 'step up', votes: 'vote in favour' },
  voyage: ['The Voyage', 'Norway is in the World Cup. The planes are full. So they row.', ['Out of the fjord', 'The open sea', 'Between the ice', 'America!']],
  mall: ['The Escalator', 'New York, first morning. The escalator is broken. Nobody takes the stairs.', ['Ground floor', 'All the way to the roof']],
  king: ['Wake the King', 'The same night in Oslo. If America can hear it, so should the King.', ['Quietly at first', 'He has to hear this']],
  storting: ['Stortinget', 'A vote in parliament: does the whole country get the day off?', ['The gavel falls', 'All 169 of them']],
  square: ['Times Square', 'Match day. Somebody sits down in the middle of the street. Then everybody does.', ['The first row', 'The side streets', 'The whole block', 'The screens shout RO', 'New York rows']],
  stadium: ['The Stadium', 'Quarter-final, semi-final, final. The stands are one long ship.', ['Quarter-final', 'Semi-final', 'The final']],
  aurora: ['Northern Lights', 'The cup is on board. Somewhere above the Arctic Circle, the sky starts to row along.', ['Homeward', 'The sky answers']],
  parade: ['The Parade', 'Karl Johans gate. A hundred thousand people, one bus, one drum.', ['Up the street', 'To the palace']],
  valhalla: ['Valhalla', 'They say the old ones heard it too. In their hall the RO never ends.', ['The doors open', 'The benches fill', 'Odin listens']],
  ends: { voyage: 'Land ahoy!', mall: 'The roof!', king: 'The King is awake!', storting: 'Unanimous!', square: 'New York rows!', stadium: 'World champions!', aurora: 'Home!', parade: 'Norway is home!', valhalla: 'Another saga!' },
};
const tr = {
  boom: 'GÜM', title: 'Everybody Rows', start: "RO'yu başlat", rowOn: 'Devam et',
  units: { km: "km sonra Amerika", steps: 'basamak', awake: 'uyandı', votes: 'evet oyu', people: 'kişi kürek çekiyor', goals: 'gol', light: 'gökyüzü yanıyor', metres: 'metre sonra saray', saga: 'destan' }, one: {},
  voyage: ['Yolculuk', 'Norveç Dünya Kupası\'nda. Uçaklar dolu. Onlar da kürek çekiyor.', ['Fiyorttan çıkış', 'Açık deniz', 'Buzların arasında', 'Amerika!']],
  mall: ['Yürüyen Merdiven', 'New York, ilk sabah. Merdiven bozuk. Kimse yürümeyi düşünmüyor.', ['Zemin kat', 'Çatıya kadar']],
  king: ['Kralı Uyandır', 'Aynı gece Oslo. Amerika duyuyorsa Kral da duymalı.', ['Önce sessizce', 'Bunu duymak zorunda']],
  storting: ['Stortinget', 'Mecliste oylama: bütün ülkeye tatil verilsin mi?', ['Tokmak iniyor', '169 vekilin hepsi']],
  square: ['Times Square', 'Maç günü. Biri caddenin ortasına oturuyor. Sonra herkes oturuyor.', ['İlk sıra', 'Yan sokaklar', 'Bütün cadde', 'Ekranlar RO diyor', 'New York kürek çekiyor']],
  stadium: ['Stadyum', 'Çeyrek final, yarı final, final. Tribün tek bir uzun gemi.', ['Çeyrek final', 'Yarı final', 'Final']],
  aurora: ['Kuzey Işıkları', 'Kupa gemide. Kutup dairesinin üstünde gökyüzü de kürek çekmeye başlıyor.', ['Eve doğru', 'Gökyüzü cevap veriyor']],
  parade: ['Zafer Geçidi', 'Karl Johans gate. Yüz bin insan, bir otobüs, bir davul.', ['Cadde boyunca', 'Saraya']],
  valhalla: ['Valhalla', 'Eskiler de duymuş diyorlar. Onların salonunda RO hiç bitmez.', ['Kapılar açılıyor', 'Sıralar doluyor', 'Odin dinliyor']],
  ends: { voyage: 'Kara göründü!', mall: 'Çatıdayız!', king: 'Kral uyandı!', storting: 'Oybirliği!', square: 'New York kürek çekiyor!', stadium: 'Dünya şampiyonu!', aurora: 'Evdeyiz!', parade: 'Norveç evinde!', valhalla: 'Bir destan daha!' },
};
const no = {
  boom: 'BOM', title: 'Everybody Rows', start: 'Start roinga', rowOn: 'Ro videre',
  units: { km: 'km til Amerika', steps: 'trinn opp', awake: 'våken', votes: 'ja-stemmer', people: 'mennesker ror', goals: 'mål', light: 'av himmelen lyser', metres: 'meter til Slottet', saga: 'sagaer' }, one: { saga: 'saga', votes: 'ja-stemme' },
  voyage: ['Overfarten', 'Norge er i VM. Flyene er fulle. Da ror vi.', ['Ut av fjorden', 'Åpent hav', 'Mellom isfjellene', 'Amerika!']],
  mall: ['Rulletrappa', 'New York, første morgen. Rulletrappa er ødelagt. Ingen tar trappa.', ['Første etasje', 'Helt til taket']],
  king: ['Vekk Kongen', 'Samme natt i Oslo. Kan Amerika høre det, så kan Kongen også.', ['Stille først', 'Dette må han høre']],
  storting: ['Stortinget', 'Avstemning: skal hele landet få fri?', ['Klubba faller', 'Alle 169']],
  square: ['Times Square', 'Kampdag. Noen setter seg midt i gata. Så setter alle seg.', ['Første rad', 'Sidegatene', 'Hele kvartalet', 'Skjermene roper RO', 'New York ror']],
  stadium: ['Stadion', 'Kvartfinale, semifinale, finale. Tribunen er ett langt skip.', ['Kvartfinale', 'Semifinale', 'Finalen']],
  aurora: ['Nordlys', 'Pokalen er om bord. Et sted nord for polarsirkelen begynner himmelen å ro med.', ['Hjemover', 'Himmelen svarer']],
  parade: ['Paraden', 'Karl Johans gate. Hundre tusen mennesker, én buss, én tromme.', ['Oppover gata', 'Til Slottet']],
  valhalla: ['Valhall', 'De gamle hørte det også, sier de. I hallen deres tar roinga aldri slutt.', ['Dørene åpnes', 'Benkene fylles', 'Odin lytter']],
  ends: { voyage: 'Land i sikte!', mall: 'Taket!', king: 'Kongen er våken!', storting: 'Enstemmig!', square: 'New York ror!', stadium: 'Verdensmestere!', aurora: 'Hjemme!', parade: 'Norge er hjemme!', valhalla: 'Enda en saga!' },
};
export const WORDS = { en, tr, no, nb: no, nn: no };
export const words = (lang) => WORDS[(lang || 'en').slice(0, 2)] || en;
// what the meter shows when a share f of the chapter's work is done
export function shows(c, f) { const [a, b, u] = CHAPTERS[c].meter; f = Math.max(0, Math.min(1, f)); return u === 'km' || u === 'metres' ? Math.round(b * (1 - f)) : u === 'people' ? Math.round(a * (b / a) ** f) : u === 'goals' ? Math.min(b, Math.floor(f * b + 1e-6)) : Math.round(a + (b - a) * f); }
