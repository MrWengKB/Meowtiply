/* Meowtiply — multiplication facts, bilingual chants, item sprites and pattern tips */
(function () {
  'use strict';

  const EN_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  const EN_PLURAL = ['', 'ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens'];

  const ZH_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  const PINYIN = {
    '一': 'yī', '二': 'èr', '三': 'sān', '四': 'sì', '五': 'wǔ', '六': 'liù', '七': 'qī',
    '八': 'bā', '九': 'jiǔ', '十': 'shí', '得': 'dé', '乘': 'chéng', '百': 'bǎi'
  };

  function enNumber(n) {
    if (n === 100) return 'one hundred';
    if (n < 20) return EN_WORDS[n];
    const t = Math.floor(n / 10), o = n % 10;
    return EN_TENS[t] + (o ? '-' + EN_WORDS[o] : '');
  }

  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  function enChant(a, b) {
    const p = a * b;
    if (a === 1) return `One ${EN_WORDS[b]} is ${enNumber(p)}`;
    return `${cap(EN_WORDS[a])} ${EN_PLURAL[b]} are ${enNumber(p)}`;
  }

  /* Chinese number as said in the 九九乘法表 (10 is 一十) */
  function zhChantNumber(n) {
    if (n === 100) return '一百';
    if (n < 10) return ZH_DIGITS[n];
    const t = Math.floor(n / 10), o = n % 10;
    return (t === 1 ? '十' : ZH_DIGITS[t] + '十') + (o ? ZH_DIGITS[o] : '');
  }
  function zhPlainNumber(n) {
    if (n === 100) return '一百';
    if (n <= 10) return ZH_DIGITS[n];
    return zhChantNumber(n);
  }

  function pinyin(zh) {
    return Array.from(zh).map((ch) => PINYIN[ch] || ch).join(' ');
  }

  /* Item sprite per table (1× to 10×) */
  const ITEMS = [
    null,
    { type: 'dried_fish', file: 'assets/item-1-dried-fish.svg', name: 'dried fish', plural: 'dried fish' },
    { type: 'biscuit', file: 'assets/item-2-biscuit.svg', name: 'biscuit', plural: 'biscuits' },
    { type: 'cat_can', file: 'assets/item-3-cat-can.svg', name: 'cat food can', plural: 'cat food cans' },
    { type: 'fresh_fish', file: 'assets/item-4-fresh-fish.svg', name: 'fresh fish', plural: 'fresh fish' },
    { type: 'yarn_ball', file: 'assets/item-5-yarn-ball.svg', name: 'yarn ball', plural: 'yarn balls' },
    { type: 'cat_bed', file: 'assets/item-6-cat-bed.svg', name: 'cat bed', plural: 'cat beds' },
    { type: 'feather_wand', file: 'assets/item-7-feather-wand.svg', name: 'feather wand', plural: 'feather wands' },
    { type: 'paw_print', file: 'assets/item-8-paw-print.svg', name: 'paw print', plural: 'paw prints' },
    { type: 'catnip_mouse', file: 'assets/item-9-catnip-mouse.svg', name: 'catnip mouse', plural: 'catnip mice' },
    { type: 'milk_carton', file: 'assets/item-10-milk-carton.svg', name: 'milk carton', plural: 'milk cartons' }
  ];

  /* Build one fact: a × b, shown as a rows of b items */
  function makeFact(a, b) {
    const p = a * b;
    const traditional = a <= 9 && b <= 9;
    let zhChant, zhNote = '';
    if (traditional) {
      const lo = Math.min(a, b), hi = Math.max(a, b);
      zhChant = ZH_DIGITS[lo] + ZH_DIGITS[hi] + (p < 10 ? '得' + ZH_DIGITS[p] : zhChantNumber(p));
    } else {
      zhChant = zhPlainNumber(a) + '乘' + zhPlainNumber(b) + '得' + zhPlainNumber(p);
      const other = a === 10 ? b : a;
      zhNote = `Not in the classic 九九乘法表 — just add a zero! ${other} → ${p} · 后面添个0`;
    }
    return {
      factorA: a,
      factorB: b,
      product: p,
      enChant: enChant(a, b),
      zhChant: zhChant,
      zhPinyin: pinyin(zhChant),
      isTraditionalNineByNine: traditional,
      zhNote: zhNote,
      itemType: ITEMS[a].type,
      isCommutativeRepeat: b < a,
      pairReference: `${b}x${a}`
    };
  }

  const FACTS = {};
  for (let a = 1; a <= 10; a++) {
    FACTS[a] = [];
    for (let b = 1; b <= 10; b++) FACTS[a].push(makeFact(a, b));
  }

  /* "Cat's Secret Tip!" pattern callouts */
  const TIPS = {
    1: { kind: 'self', ask: 'Look at each answer. What happens to a number when you times it by 1?',
      secret: 'Any number times 1 stays itself!', zh: '任何数乘1都等于它自己！' },
    2: { kind: 'last', ask: 'Look at the last digit of every answer. Are they odd or even?',
      secret: 'The 2× answers are always even numbers. Skip-count by 2s: 2, 4, 6, 8, 10…', zh: '2的乘法答案都是双数！' },
    3: { kind: 'sum', ask: 'Add the digits of each answer together (12 → 1 + 2). What do you get?',
      secret: 'The digits always add up to 3, 6 or 9!', zh: '答案的数字加起来总是3、6或9！' },
    4: { kind: 'double', ask: 'Compare each answer with the 2× answer for the same number.',
      secret: 'Every 4× answer is double the 2× answer. Double, then double again!', zh: '4的答案是2的答案的两倍！' },
    5: { kind: 'last', ask: 'Look at the last digit of every answer. What do you see?',
      secret: 'The 5× answers always end in 5 or 0!', zh: '5的答案个位总是5或0！' },
    6: { kind: 'sameEnd', ask: 'Look at 6 times an even number: 6 × 2, 6 × 4, 6 × 6, 6 × 8. Check the last digit!',
      secret: '6 times an even number ends with that same even number! 6 × 4 = 24.', zh: '6乘双数，个位就是那个双数！' },
    7: { kind: 'last', ask: 'Read the last digits from top to bottom: 7, 4, 1, 8…',
      secret: 'The last digits use every number from 0 to 9 exactly once!', zh: '7的答案个位，0到9每个数字刚好出现一次！' },
    8: { kind: 'last', ask: 'Look at the last digits: 8, 6, 4, 2, 0… then what?',
      secret: 'The last digits go 8, 6, 4, 2, 0 and then repeat!', zh: '8的答案个位是8、6、4、2、0，然后重复！' },
    9: { kind: 'nine', ask: 'Look at the tens digit and the ones digit of each answer. Try the checker below!',
      secret: 'The tens digit is one less than the number you times by, and the two digits add up to 9!', zh: '十位比乘数少1，两个数字加起来等于9！' },
    10: { kind: 'last', ask: 'Look at the last digit of every answer. What is it?',
      secret: 'The 10× answers always end in 0. Just add a zero!', zh: '乘10，后面添个0就行！' }
  };

  const PRAISE = ['Purr-fect!', 'Meow-velous!', 'Paw-some!', 'Fur-tastic!', 'Clawsome!', 'Whisker-ific!', 'You\'re the cat\'s whiskers!'];
  const ENCOURAGE = ['Almost! Let\'s count together.', 'So close! Count the items with me.', 'Nice try! Let\'s count together.'];

  window.MData = { FACTS, ITEMS, TIPS, PRAISE, ENCOURAGE, makeFact, enNumber };
})();
