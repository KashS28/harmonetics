export const BASE = 440;

const PATTERNS = {
  rise3 : (d = 200) => [[0, d], [2, d], [4, d]],
  bend  : (d = 220) => [[0, d], [3, d], [1, d]],
  lull  : (d = 260) => [[-3, d], [-5, d]],
  ping  : (d = 200) => [[0, d], [3, d]],
  alert : (d = 180) => [[-1, d], [1, d], [3, d]],
  step  : (d = 200) => [[0, d], [-2, d]],
  hop   : (d = 200) => [[0, d], [0, d], [3, d]],
  bounce: (d = 190) => [[2, d], [0, d], [2, d]],
  down3 : (d = 200) => [[0, d], [-2, d], [-4, d]],
  wave  : (d = 200) => [[0, d], [2, d], [0, d], [-2, d]],
};

export const WORDS = [
  { key:'hello',   emoji:'👋',   pattern: PATTERNS.rise3(200) },
  { key:'yes',     emoji:'👍',   pattern: PATTERNS.ping(200) },
  { key:'no',      emoji:'🙅‍♀️', pattern: PATTERNS.down3(190) },
  { key:'eat',     emoji:'🍽️',  pattern: PATTERNS.step(200) },
  { key:'drink',   emoji:'🥤',   pattern: PATTERNS.hop(200) },
  { key:'sleep',   emoji:'😴',   pattern: [[-3,260],[-6,260],[-5,280]] },
  { key:'help',    emoji:'🆘',   pattern: [[0,180],[1,180],[4,210]] },
  { key:'toy',     emoji:'🧸',   pattern: PATTERNS.bounce(190) },
  { key:'ball',    emoji:'⚽',    pattern: [[0,180],[5,210]] },
  { key:'color',   emoji:'🎨',   pattern: PATTERNS.wave(190) },
  { key:'wash',    emoji:'🫧',   pattern: [[0,180],[3,180],[0,180],[-3,210]] },
  { key:'hug',     emoji:'🤗',   pattern: [[0,180],[4,180],[1,220]] },
  { key:'happy',   emoji:'😊',   pattern: [[0,190],[3,190],[6,230]] },
  { key:'tired',   emoji:'🥱',   pattern: [[-3,260],[-7,260],[-5,300]] },
  { key:'angry',   emoji:'😠',   pattern: [[3,160],[3,160],[0,160]] },
  { key:'excited', emoji:'🤩',   pattern: [[0,160],[4,160],[7,160]] },
  { key:'sad',     emoji:'😢',   pattern: [[0,210],[-3,210],[-5,250]] },
  { key:'more',    emoji:'➕',   pattern: [[0,190],[2,190],[0,190],[4,220]] },
  { key:'stop',    emoji:'✋',   pattern: [[0,240]] },
  { key:'go',      emoji:'🏁',   pattern: [[0,180],[5,180],[2,210]] },
  { key:'open',    emoji:'👐',   pattern: [[0,190],[4,190],[6,230]] },
  { key:'close',   emoji:'✂️',   pattern: [[0,190],[-5,190],[-7,230]] },
  { key:'up',      emoji:'⬆️',   pattern: [[0,150],[2,200]] },
  { key:'down',    emoji:'⬇️',   pattern: [[0,150],[-4,220]] },
  { key:'left',    emoji:'⬅️',   pattern: [[0,150],[-1,190]] },
  { key:'right',   emoji:'➡️',   pattern: [[0,150],[1,190]] },
  { key:'mom',     emoji:'👩',   pattern: [[0,170],[7,170],[3,220]] },
  { key:'dad',     emoji:'👨',   pattern: [[0,170],[-3,170],[4,220]] },
  { key:'baby',    emoji:'👶',   pattern: [[0,180],[-3,180],[2,220]] },
  { key:'please',  emoji:'🙏',   pattern: PATTERNS.bend(210) },
  { key:'thankyou',emoji:'🙏✨', pattern: [[0,170],[2,170],[5,170]] },
  { key:'sorry',   emoji:'😔',   pattern: [[0,210],[-1,210],[-4,250]] },
  { key:'play',    emoji:'🎲',   pattern: [[0,190],[0,190],[5,220]] },
  { key:'read',    emoji:'📖',   pattern: [[0,190],[-1,190],[-3,220]] },
  { key:'music',   emoji:'🎵',   pattern: [[0,160],[5,160],[7,160]] },
  { key:'dance',   emoji:'💃',   pattern: [[2,160],[0,160],[2,160],[5,160]] },
  { key:'outside', emoji:'🌤️',  pattern: [[0,190],[5,190],[0,190],[2,220]] },
  { key:'inside',  emoji:'🏠',   pattern: [[0,180],[-3,180],[0,180],[-5,220]] },
  { key:'toilet',  emoji:'🚽',   pattern: [[-2,160],[0,160],[-2,160]] },
  { key:'water',   emoji:'💧',   pattern: [[0,170],[4,170],[0,210]] },
  { key:'milk',    emoji:'🥛',   pattern: [[0,170],[0,170],[-5,210]] }
];

export const DEFAULT_PATTERN = [[0, 220]];
export const P = WORDS.reduce((a,w)=> (a[w.key]=w.pattern||DEFAULT_PATTERN, a), { default: DEFAULT_PATTERN });
export const WORD_EMOJI = WORDS.reduce((a,w)=> (a[w.key]=w.emoji||'🔸', a), {});
export const WORD_LABEL = WORDS.reduce((a,w)=> (a[w.key]=w.key.charAt(0).toUpperCase()+w.key.slice(1), a), {});
export const WORD_CATEGORY = {
  hello:'actions', yes:'actions', no:'actions', eat:'needs', drink:'needs',
  sleep:'needs', help:'needs', toy:'play', ball:'play', color:'play',
  wash:'actions', hug:'people', happy:'feelings', tired:'feelings',
  angry:'feelings', excited:'feelings', sad:'feelings', more:'needs',
  stop:'needs', go:'actions', open:'actions', close:'actions',
  up:'directions', down:'directions', left:'directions', right:'directions',
  mom:'people', dad:'people', baby:'people', please:'people',
  thankyou:'people', sorry:'people', play:'play', read:'play',
  music:'play', dance:'play', outside:'directions', inside:'directions',
  toilet:'needs', water:'needs', milk:'needs'
};
