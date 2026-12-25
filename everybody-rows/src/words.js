// Names stand where others can read them: in the score table and on the back of a shirt. What nobody wants to read there is refused, in the languages of the game.
const SAME = { ı: 'i', ø: 'o', æ: 'ae', å: 'a', ß: 'ss', đ: 'd', ð: 'd', þ: 'th', ł: 'l' };
/** Two names that look alike are one name: "Håkon", "HAKON" and "hakon" all become "hakon". */
export const fold = (s) => String(s || '').trim().replace(/İ/g, 'i').toLowerCase().replace(/[ıøæåßđðþł]/g, (c) => SAME[c]).normalize('NFD').replace(/[^a-z0-9]/g, '');
// bad wherever it stands
const ANY = 'fuck motherf nigger nigga faggot cunt bitch whore slut bollock asshole arsehole dickhead pussy vagina hitler heilh orospu orosbu siktir sikeyim sikerim sikiyo sikim amcik amcig aminako aminak yarrak yarak pezevenk gotveren gotlek ibne kahpe surtuk kaltak fahise jaevl javla knull svarting horunge drittsekk'.split(' ');
// bad only as a word of its own: Amina, Nazim, Sikander, Fukuda, Lafitte and Dickens are names
const WORD = new Set('fuk fck fuq shit sht ass arse anal anus cock dick dik cum tit tits boobs sex sexy xxx rape rapist nigg fag fags kkk ss isis nazi nazis porn porno penis wank wanker sik sikik sikici sikis am amk amq aq got gotu gote oc oq pust gavat dalyarak tasak tassak bok boktan kuk kuken pikk pikken hore horer faen fitte fitta helvete neger dritt dritten rasshol'.split(' '));
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };
// as it is written, with numbers read as letters, and without letters drawn out: f4ck, fuuuuck
const ways = (s) => [s, s.replace(/[0134578@$!]/g, (c) => LEET[c])].flatMap((t) => [t, t.replace(/(.)\1{2,}/gu, '$1'), t.replace(/(.)\1{2,}/gu, '$1$1')]);
export function rude(s) { return ways(String(s || '').replace(/İ/g, 'i').toLowerCase()).some((t) => ANY.some((w) => fold(t).includes(w)) || [t, ...t.split(/[^\p{L}\p{N}@$!]+/u)].some((w) => WORD.has(fold(w)) || /^pi[cç]$/.test(w) && w !== 'pic')); }
