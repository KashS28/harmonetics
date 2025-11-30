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
  { key:'sleep',   emoji:'😴',   pattern: PATTERNS.lull(260) },
  { key:'help',    emoji:'🆘',   pattern: PATTERNS.alert(180) },
  { key:'toy',     emoji:'🧸',   pattern: PATTERNS.bounce(190) },
  { key:'ball',    emoji:'⚽',    pattern: PATTERNS.ping(180) },
  { key:'color',   emoji:'🎨',   pattern: PATTERNS.wave(190) },
  { key:'wash',    emoji:'🫧',   pattern: PATTERNS.wave(180) },
  { key:'hug',     emoji:'🤗',   pattern: PATTERNS.rise3(180) },
  { key:'happy',   emoji:'😊',   pattern: PATTERNS.rise3(190) },
  { key:'tired',   emoji:'🥱',   pattern: PATTERNS.lull(260) },
  { key:'angry',   emoji:'😠',   pattern: [[3,160],[3,160],[0,160]] },
  { key:'excited', emoji:'🤩',   pattern: [[0,160],[4,160],[7,160]] },
  { key:'sad',     emoji:'😢',   pattern: PATTERNS.down3(210) },
  { key:'more',    emoji:'➕',   pattern: PATTERNS.ping(190) },
  { key:'stop',    emoji:'✋',   pattern: [[0,240]] },
  { key:'go',      emoji:'🏁',   pattern: PATTERNS.rise3(180) },
  { key:'open',    emoji:'👐',   pattern: PATTERNS.rise3(190) },
  { key:'close',   emoji:'✂️',   pattern: PATTERNS.down3(190) },
  { key:'up',      emoji:'⬆️',   pattern: [[0,150],[2,200]] },
  { key:'down',    emoji:'⬇️',   pattern: [[0,150],[-2,200]] },
  { key:'left',    emoji:'⬅️',   pattern: [[0,150],[-1,190]] },
  { key:'right',   emoji:'➡️',   pattern: [[0,150],[1,190]] },
  { key:'mom',     emoji:'👩',   pattern: PATTERNS.rise3(170) },
  { key:'dad',     emoji:'👨',   pattern: PATTERNS.rise3(170) },
  { key:'baby',    emoji:'👶',   pattern: PATTERNS.ping(180) },
  { key:'please',  emoji:'🙏',   pattern: PATTERNS.bend(210) },
  { key:'thankyou',emoji:'🙏✨', pattern: [[0,170],[2,170],[5,170]] },
  { key:'sorry',   emoji:'😔',   pattern: PATTERNS.down3(210) },
  { key:'play',    emoji:'🎲',   pattern: PATTERNS.hop(190) },
  { key:'read',    emoji:'📖',   pattern: PATTERNS.step(190) },
  { key:'music',   emoji:'🎵',   pattern: [[0,160],[5,160],[7,160]] },
  { key:'dance',   emoji:'💃',   pattern: [[2,160],[0,160],[2,160],[5,160]] },
  { key:'outside', emoji:'🌤️',  pattern: PATTERNS.wave(190) },
  { key:'inside',  emoji:'🏠',   pattern: PATTERNS.wave(180) },
  { key:'toilet',  emoji:'🚽',   pattern: [[-2,160],[0,160],[-2,160]] },
  { key:'water',   emoji:'💧',   pattern: [[0,170],[2,170],[0,170]] },
  { key:'milk',    emoji:'🥛',   pattern: [[0,170],[0,170],[3,170]] }
];

export const DEFAULT_PATTERN = [[0, 220]];
export const P = WORDS.reduce((a,w)=> (a[w.key]=w.pattern||DEFAULT_PATTERN, a), { default: DEFAULT_PATTERN });
export const WORD_EMOJI = WORDS.reduce((a,w)=> (a[w.key]=w.emoji||'🔸', a), {});
export const WORD_LABEL = WORDS.reduce((a,w)=> (a[w.key]=w.key.charAt(0).toUpperCase()+w.key.slice(1), a), {});
export const WORD_CATEGORY = {
  happy:'emotions', tired:'sleep', angry:'emotions', excited:'emotions', sad:'emotions',
  sleep:'sleep', help:'needs', more:'needs', stop:'needs'
};