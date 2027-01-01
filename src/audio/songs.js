// 曲のデータ。すべてこのゲームのために書いたもの。
// lead は 8 分音符きざみ。'.'=休み、'-'=のばす、'a/b'=16 分音符 2 つ。1 行が 1 小節。
export const SONGS = {
  title: {
    bpm: 96, drums: 'soft', bass: 'long', arp: true,
    chords: 'Am F C G Am F Dm E',
    lead: `
      a4 - - e5 d5 - c5 -
      a4 - - c5 b4 - a4 -
      g4 - - e5 d5 - c5 -
      b4 - - - . . . .
      a4 - - e5 d5 - c5 -
      f5 - - e5 c5 - a4 -
      d5 - c5 - b4 - a4 -
      g#4 - - - b4 - - -`,
  },
  harbor: {
    bpm: 158, drums: 'rock', bass: 'drive', arp: true,
    chords: 'Am Am F G Am Am F E  F G Em Am F G C E  F G Em Am Dm F E E',
    lead: `
      a4 . a4 c5 - d5 e5 -
      - . g5 e5 - d5 c5 d5
      c5 - a4 f4 - a4 c5 -
      b4 - d5 - g5 - f#5 d5
      e5 . a4 c5 - d5 e5 -
      - . a5 g5 - e5 d5 e5
      f5 - e5 c5 - a4 c5 -
      b4 - g#4 - e5/d5 c5/b4 g#4 b4
      c5 - - a4 c5 - f5 -
      d5 - - b4 d5 - g5 -
      e5 - - b4 e5 - g5 b5
      a5 - - - e5 - c5 -
      f5 - e5 f5 - a5 f5 -
      g5 - f5 g5 - b5 g5 -
      c6 - - b5 - g5 e5 -
      e5 - f5 - g#5 - b5 -
      a5 - - f5 c5 - f5 a5
      b5 - - g5 d5 - g5 b5
      g5 - - e5 b4 - e5 g5
      a5 - e5 - c5 - a4 -
      d5 - f5 - a5 - f5 d5
      c5 - f5 - a5 - c6 -
      b5 - - - g#5 - - -
      e5/f5 e5/d5 c5/d5 c5/b4 g#4 . e5 .`,
  },
  factory: {
    bpm: 146, drums: 'break', bass: 'pump', arp: false,
    chords: 'Dm Dm Bb C Dm Dm Gm A  Gm C F Bb Gm Bb A A',
    lead: `
      d4 . f4 g4 . a4 . f4
      . d4 . c4 d4 - . .
      d4 . f4 g4 . bb4 . a4
      . g4 . e4 g4 - e4 c4
      d4 . f4 g4 . a4 . d5
      . c5 . a4 c5 - a4 f4
      g4 . bb4 d5 . f5 . d5
      c#5 - a4 - e4 - g4 a4
      bb4 - - d5 g5 - f5 d5
      e5 - - c5 g4 - c5 e5
      f5 - - c5 a4 - c5 f5
      d5 - f5 - bb5 - a5 f5
      g5 - f5 d5 bb4 - d5 g5
      f5 - d5 bb4 - d5 f5 bb5
      a5 - - g5 e5 - c#5 -
      a4/bb4 a4/g4 e4 a4 c#5 e5 a5 -`,
  },
  sky: {
    bpm: 166, drums: 'rock', bass: 'drive', arp: true,
    chords: 'Em C D Bm Em C D B  C D Bm Em C D G B  C D Bm Em Am C B B',
    lead: `
      e5 - b4 e5 - f#5 g5 -
      - f#5 e5 - c5 - e5 g5
      a5 - f#5 d5 - f#5 a5 -
      b5 - f#5 - d5 - b4 -
      e5 - b4 e5 - f#5 g5 -
      - a5 b5 - g5 - e5 g5
      f#5 - d5 f#5 - a5 d6 -
      d#5 - f#5 - b5 - a5 f#5
      g5 - - e5 g5 - c6 -
      a5 - - f#5 a5 - d6 -
      b5 - - f#5 d5 - f#5 b5
      g5 - - - e5/f#5 g5/a5 b5 -
      c6 - b5 g5 - e5 g5 -
      d6 - c6 a5 - f#5 a5 -
      b5 - d6 - g5 - b5 -
      a5 - f#5 - d#5 - b4 -
      e5 - g5 - c6 - b5 g5
      f#5 - a5 - d6 - c6 a5
      b5 - f#5 - b5 - d6 b5
      e6 - - - b5 - g5 -
      a5 - - e5 c5 - e5 a5
      g5 - - e5 c5 - e5 g5
      f#5 - - - d#5 - - -
      b4/c#5 d#5/e5 f#5/g5 a5/b5 d#6 . b5 .`,
  },
  // ステージ選択: 地図を広げて、次の配達先を選ぶ
  select: {
    bpm: 124, drums: 'soft', bass: 'pump', arp: true,
    chords: 'F G Em Am F G C C',
    lead: `
      a4 - c5 - f5 - e5 c5
      b4 - d5 - g5 - f5 d5
      g4 - b4 - e5 - d5 b4
      c5 - - e5 a4 - - .
      a4 - c5 - f5 - a5 g5
      f5 - d5 - b4 - d5 f5
      e5 - - g5 c5 - e5 g5
      c6 - - - . . . .`,
  },
  // 白銀ゲレンデ: 鈴のような高い音
  ice: {
    bpm: 150, drums: 'rock', bass: 'pump', arp: true, wave: 'triangle',
    chords: 'D A Bm F#m G D Em A  Bm G D A Bm G A A',
    lead: `
      f#5 - a5 - d6 - a5 f#5
      e5 - a5 - c#6 - a5 e5
      d5 - f#5 - b5 - f#5 d5
      c#5 - f#5 - a5 - - .
      b5 - a5 g5 d5 - g5 b5
      a5 - f#5 d5 a4 - d5 f#5
      g5 - f#5 e5 b4 - e5 g5
      a5 - - - e5 - c#5 -
      b5 - - f#5 d5 - f#5 b5
      d6 - - b5 g5 - b5 d6
      a5 - f#5 - d5 - f#5 a5
      c#6 - - a5 e5 - a5 -
      b5/c#6 d6 b5 f#5 d5 - f#5 -
      b5/a5 g5 d5 g5 b5 - d6 -
      c#6 - a5 - e5 - a5 c#6
      e6 - - - c#6 - a5 -`,
  },
  // 火山ベーカリー: 忙しい厨房
  heat: {
    bpm: 160, drums: 'break', bass: 'pump', arp: false,
    chords: 'Em Em G A Em Em C B  C D Em Em C D B B',
    lead: `
      e5 . e5 g5 . e5 bb5 a5
      . g5 . e5 d5 . e5 .
      g5 . g5 b5 . g5 d6 b5
      c#6 - a5 - e5 - a5 -
      e5 . e5 g5 . e5 bb5 a5
      . g5 . e5 d5 . b4 d5
      c5 . e5 g5 . c6 b5 g5
      f#5 - d#5 - b4 - d#5 f#5
      g5 - - e5 c5 - e5 g5
      a5 - - f#5 d5 - f#5 a5
      b5 - a5 g5 - e5 - g5
      b5 - - - e5/g5 a5/b5 - .
      c6 - g5 - e5 - g5 c6
      d6 - a5 - f#5 - a5 d6
      d#6 - - b5 f#5 - b5 d#6
      b5/a5 g5/f#5 d#5 f#5 b4 . b5 .`,
  },
  // 風車の谷: 追い風に乗る
  wind: {
    bpm: 156, drums: 'rock', bass: 'drive', arp: true,
    chords: 'G D Em C G D C D  Em C G D C D G G',
    lead: `
      d5 - g5 - b5 - a5 g5
      a5 - f#5 - d5 - - .
      e5 - g5 - b5 - d6 b5
      c6 - - b5 g5 - e5 -
      d5 - g5 - b5 - a5 g5
      a5 - d6 - f#5 - a5 -
      g5 - e5 - c5 - e5 g5
      f#5 - - a5 d5 - - -
      b5 - - g5 e5 - g5 b5
      c6 - - g5 e5 - g5 c6
      b5 - d6 - g5 - b5 d6
      a5 - - - d5/e5 f#5/g5 a5 -
      c6 - b5 a5 g5 - e5 g5
      d6 - c6 b5 a5 - f#5 a5
      g5 - - b5 d6 - b5 g5
      g5 - - - d5 - b4 -`,
  },
  // 大温室: 草の間で跳ねる
  seed: {
    bpm: 138, drums: 'break', bass: 'pump', arp: true, wave: 'triangle',
    chords: 'Am D Am D F G Am Am  F G C Am F G E E',
    lead: `
      a4 . c5 e5 . a5 . e5
      f#5 . d5 . a4 . d5 f#5
      a4 . c5 e5 . c6 . a5
      f#5 - - a5 d5 - - .
      f5 . a5 c6 . a5 f5 .
      g5 . b5 d6 . b5 g5 .
      a5 - e5 - c5 - e5 a5
      a5 - - - . e5 a5 .
      c6 - a5 f5 - a5 c6 -
      b5 - g5 d5 - g5 b5 -
      c6 - g5 e5 - g5 c6 e6
      e6 - c6 - a5 - e5 -
      f5 - a5 - c6 - a5 f5
      g5 - b5 - d6 - b5 g5
      g#5 - - b5 e5 - g#5 b5
      e6 - d6 b5 g#5 - e5 -`,
  },
  // 大採掘坑: 重い足取りとつるはし
  drill: {
    bpm: 142, drums: 'rock', bass: 'pump', arp: false,
    chords: 'Cm Cm Fm G Cm Ab Fm G  Ab Bb Cm Cm Ab Bb G G',
    lead: `
      c5 - . c5 eb5 - d5 c5
      g4 - . g4 bb4 - c5 -
      f5 - . f5 ab5 - g5 f5
      d5 - b4 - g4 - b4 d5
      c5 - . c5 eb5 - f5 g5
      ab5 - g5 - eb5 - c5 -
      f5 - g5 ab5 - f5 c5 f5
      g5 - - - d5 - b4 -
      c6 - - ab5 eb5 - ab5 c6
      bb5 - - f5 d5 - f5 bb5
      g5 - eb5 - c5 - eb5 g5
      c6 - - - g5/ab5 g5/f5 eb5 -
      ab5 - c6 - eb6 - c6 ab5
      bb5 - d6 - f6 - d6 bb5
      b5 - - g5 d5 - g5 b5
      d6 - b5 - g5 . g4 .`,
  },
  // 大時計塔: 秒針の刻みの上のワルツ風
  clock: {
    bpm: 148, drums: 'soft', bass: 'drive', arp: true,
    chords: 'Bm F#m G D Em Bm F# F#  G A Bm Bm G A F# F#',
    lead: `
      b4 - f#5 - d5 - f#5 b5
      a5 - f#5 - c#5 - f#5 -
      g5 - b5 - d5 - g5 b5
      a5 - - f#5 d5 - - .
      e5 - g5 - b5 - g5 e5
      d5 - f#5 - b5 - f#5 d5
      c#5 - f#5 - a#5 - c#6 a#5
      f#5 - - - . . f#5 .
      d6 - b5 - g5 - b5 d6
      e6 - c#6 - a5 - c#6 e6
      d6 - c#6 b5 f#5 - b5 d6
      b5 - - - f#5/g5 a5/b5 c#6 -
      d6 - - b5 g5 - d5 g5
      c#6 - - a5 e5 - a5 c#6
      a#5 - c#6 - f#6 - c#6 a#5
      f#5/g5 f#5/e5 d5 c#5 a#4 - c#5 f#5`,
  },
  // ネオン街: 真夜中のダンスフロア
  bolt: {
    bpm: 168, drums: 'fast', bass: 'drive', arp: true, wave: 'sawtooth',
    chords: 'F#m D E F#m F#m D E C#  D E F#m C#m D E C# C#',
    lead: `
      f#5 . f#5 a5 . f#5 c#6 a5
      . f#5 . d5 a5 . f#5 .
      e5 . g#5 b5 . g#5 e5 g#5
      a5 - f#5 - c#5 - . .
      f#5 . f#5 a5 . f#5 c#6 e6
      . d6 . a5 f#5 . a5 .
      b5 . g#5 e5 . g#5 b5 .
      g#5 - f5 - c#5 - f5 g#5
      a5 - - f#5 d5 - f#5 a5
      b5 - - g#5 e5 - g#5 b5
      c#6 - a5 - f#5 - a5 c#6
      e6 - - c#6 g#5 - c#6 -
      d6/c#6 a5 f#5 a5 d6 - a5 -
      e6/d6 b5 g#5 b5 e6 - b5 -
      c#6 - g#5 - f5 - g#5 c#6
      f6 - - - c#6 . g#5 .`,
  },
  // 水没水道局: 水の中の揺れ
  aqua: {
    bpm: 128, drums: 'soft', bass: 'pump', arp: true, wave: 'triangle',
    chords: 'Eb Bb Cm Ab Eb Bb Ab Bb  Cm Gm Ab Eb Ab Bb Eb Eb',
    lead: `
      g5 - - bb5 eb5 - g5 -
      f5 - - d5 bb4 - - .
      eb5 - g5 - c6 - bb5 g5
      ab5 - - eb5 c5 - - .
      g5 - - bb5 eb6 - d6 bb5
      f5 - bb5 - d6 - bb5 f5
      c6 - ab5 - eb5 - ab5 c6
      bb5 - - - f5 - d5 -
      c6 - - g5 eb5 - g5 c6
      bb5 - - g5 d5 - g5 bb5
      ab5 - c6 - eb6 - c6 ab5
      g5 - - bb5 eb5 - g5 bb5
      c6 - bb5 ab5 eb5 - ab5 -
      d6 - c6 bb5 f5 - bb5 -
      eb6 - bb5 - g5 - bb5 eb6
      eb5 - - - . . . .`,
  },
  boss: {
    bpm: 176, drums: 'fast', bass: 'drive', arp: false,
    chords: 'Cm Cm Ab Bb Cm Cm Db G  Fm Fm Cm Cm Ab Bb G G',
    lead: `
      c5 . c5 eb5 . c5 f#5 f5
      . eb5 . c5 bb4 . c5 .
      c5 . c5 eb5 . ab5 g5 eb5
      f5 - d5 - bb4 - d5 f5
      c5 . c5 eb5 . c5 f#5 f5
      . g5 . bb5 g5 . eb5 .
      ab5 - f5 db5 - f5 ab5 -
      g5 - f5 d5 b4 - d5 g5
      ab5 - - g5 f5 - c5 -
      f5 - ab5 - c6 - bb5 ab5
      g5 - - f5 eb5 - c5 -
      eb5 - g5 - c6 - g5 eb5
      ab5 - eb5 c5 - eb5 ab5 c6
      bb5 - f5 d5 - f5 bb5 d6
      b5 - - g5 d5 - g5 b5
      d6/c6 b5/ab5 g5/f5 d5/b4 g4 . g5 .`,
  },
  clear: {
    bpm: 132, drums: 'soft', bass: 'long', arp: true,
    chords: 'C G Am F C G F C  F G Em Am F G C C',
    lead: `
      e5 - g5 - c6 - b5 g5
      d5 - g5 - b5 - a5 g5
      c5 - e5 - a5 - g5 e5
      f5 - - g5 a5 - - -
      e5 - g5 - c6 - d6 e6
      d6 - b5 - g5 - b5 d6
      c6 - a5 - f5 - a5 -
      g5 - - - . . . .
      a5 - f5 - c6 - a5 -
      b5 - g5 - d6 - b5 -
      g5 - e5 - b5 - g5 -
      a5 - - - e5 - c5 -
      f5 - a5 - c6 - f6 -
      g5 - b5 - d6 - g6 -
      e6 - d6 - c6 - g5 -
      c6 - - - . . . .`,
  },
};

const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

export function midi(name) {
  const m = /^([a-g])([#b]?)(\d)$/.exec(name);
  if (!m) throw new Error(`音名が読めません: ${name}`);
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

export function chord(name) {
  const m = /^([A-G])([#b]?)(m?)$/.exec(name);
  if (!m) throw new Error(`和音が読めません: ${name}`);
  const root = midi(`${m[1].toLowerCase()}${m[2]}2`);
  return [root, root + (m[3] ? 3 : 4), root + 7];
}

/** 曲を、16 分音符ごとの発音リストに変換する */
export function compile(song) {
  const bars = song.lead.trim().split('\n').map((l) => l.trim().split(/\s+/));
  const chords = song.chords.trim().split(/\s+/).map(chord);
  if (bars.length !== chords.length) throw new Error(`小節数が違います: ${bars.length} / ${chords.length}`);
  const lead = [];
  bars.forEach((bar, b) => {
    if (bar.length !== 8) throw new Error(`${b + 1} 小節目が 8 分音符 8 個ではありません`);
    bar.forEach((tok, i) => {
      const at = b * 16 + i * 2;
      if (tok === '.') return;
      if (tok === '-') {
        if (lead.length) lead.at(-1).len += 2;
        return;
      }
      const two = tok.split('/');
      two.forEach((n, k) => lead.push({ at: at + k, note: midi(n), len: two.length === 2 ? 1 : 2 }));
    });
  });
  return { ...song, chords, leadAt: new Map(lead.map((n) => [n.at, n])), steps: bars.length * 16 };
}
