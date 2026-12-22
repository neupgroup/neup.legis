const consonants: Record<string, string> = {
  kh: 'ख', gh: 'घ', chh: 'छ', ch: 'च', jh: 'झ', th: 'थ', dh: 'ध', ph: 'फ', bh: 'भ', sh: 'श', ksh: 'क्ष', gy: 'ज्ञ',
  k: 'क', g: 'ग', ng: 'ङ', c: 'च', j: 'ज', ny: 'ञ', T: 'ट', Th: 'ठ', D: 'ड', Dh: 'ढ', N: 'ण', t: 'त', d: 'द', n: 'न',
  p: 'प', f: 'फ', b: 'ब', m: 'म', y: 'य', r: 'र', l: 'ल', v: 'व', w: 'व', s: 'स', h: 'ह', L: 'ळ', q: 'क', x: 'क्ष', z: 'ज',
};
const vowels: Record<string, { independent: string; sign: string }> = {
  a: { independent: 'अ', sign: '' }, aa: { independent: 'आ', sign: 'ा' }, A: { independent: 'आ', sign: 'ा' },
  i: { independent: 'इ', sign: 'ि' }, ii: { independent: 'ई', sign: 'ी' }, I: { independent: 'ई', sign: 'ी' }, ee: { independent: 'ई', sign: 'ी' },
  u: { independent: 'उ', sign: 'ु' }, uu: { independent: 'ऊ', sign: 'ू' }, U: { independent: 'ऊ', sign: 'ू' }, oo: { independent: 'ऊ', sign: 'ू' },
  e: { independent: 'ए', sign: 'े' }, ai: { independent: 'ऐ', sign: 'ै' }, o: { independent: 'ओ', sign: 'ो' }, au: { independent: 'औ', sign: 'ौ' },
  ri: { independent: 'ऋ', sign: 'ृ' },
};
const consonantKeys = Object.keys(consonants).sort((left, right) => right.length - left.length);
const vowelKeys = Object.keys(vowels).sort((left, right) => right.length - left.length);

// Converts phonetic Romanized Nepali to a Devanagari suggestion, including long vowels and names.
function transliterateWord(word: string): string {
  let output = '';
  let index = 0;
  while (index < word.length) {
    const consonantKey = consonantKeys.find((key) => word.startsWith(key, index));
    if (consonantKey) {
      output += consonants[consonantKey];
      index += consonantKey.length;
      const vowelKey = vowelKeys.find((key) => word.startsWith(key, index));
      if (vowelKey) {
        output += vowels[vowelKey].sign;
        index += vowelKey.length;
      }
      continue;
    }
    const vowelKey = vowelKeys.find((key) => word.startsWith(key, index));
    if (vowelKey) {
      output += vowels[vowelKey].independent;
      index += vowelKey.length;
      continue;
    }
    output += word[index];
    index += 1;
  }
  return output;
}

// Converts Romanized Nepali words and names while preserving spaces and punctuation.
export function romanizedNepaliSuggestion(input: string): string {
  return input.split(/([\s]+|[^a-zA-Z]+)/).map((part) => {
    if (!/[a-z]/i.test(part)) return part;
    return transliterateWord(part);
  }).join('');
}
