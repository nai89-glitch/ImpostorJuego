// Baja las imágenes de las cartas de Yu-Gi-Oh! una sola vez desde YGOPRODeck
// y las guarda en public/cards. Uso: npm run cards
// Necesita Node 18 o más nuevo (usa fetch).
const fs = require('fs');
const path = require('path');

const NAMES = [
  'Dark Magician', 'Blue-Eyes White Dragon', 'Red-Eyes Black Dragon', 'Exodia the Forbidden One', 'Pot of Greed',
  'Mirror Force', 'Monster Reborn', 'Raigeki', 'Dark Hole', 'Change of Heart', 'Summoned Skull', 'Kuriboh',
  'Time Wizard', 'Black Luster Soldier', 'Slifer the Sky Dragon', 'Obelisk the Tormentor', 'The Winged Dragon of Ra',
  'Dark Magician Girl', 'Celtic Guardian', 'Gaia the Fierce Knight', 'Jinzo', "Harpie's Feather Duster",
  'Magician of Black Chaos', 'Black Rose Dragon', 'Stardust Dragon', 'Number 39: Utopia', 'Ash Blossom & Joyous Spring',
  'Nibiru, the Primal Being', 'Infinite Impermanence', 'Called by the Grave', 'Pot of Prosperity', 'Accesscode Talker',
  'Swords of Revealing Light', 'Trap Hole', 'Man-Eater Bug', 'Sangan', 'Mystical Space Typhoon', 'Heavy Storm',
  'Cyber Dragon', 'Thousand Dragon', 'Gandora the Dragon of Destruction', 'Blue-Eyes Ultimate Dragon',
  'Crush Card Virus', 'Imperial Order', 'Dimensional Prison', 'Solemn Judgment', 'Torrential Tribute', 'Marshmallon',
  'Sinister Serpent', 'Relinquished', 'Judgment Dragon', 'Dark Armed Dragon'
];

const OUT = path.join(__dirname, '..', 'public', 'cards');
const DATA = path.join(__dirname, '..', 'data', 'cards.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  if (typeof fetch !== 'function') {
    console.log('Necesitás Node 18 o más nuevo. Bajalo de nodejs.org (versión LTS).');
    process.exit(1);
  }
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(path.dirname(DATA), { recursive: true });
  const done = [];
  for (const name of NAMES) {
    try {
      const r = await fetch('https://db.ygoprodeck.com/api/v7/cardinfo.php?name=' + encodeURIComponent(name));
      if (!r.ok) { console.log('X ' + name + ' (HTTP ' + r.status + ')'); await sleep(300); continue; }
      const j = await r.json();
      const c = j.data && j.data[0];
      const url = c && c.card_images && c.card_images[0] && c.card_images[0].image_url;
      if (!url) { console.log('X ' + name + ' (sin imagen)'); await sleep(300); continue; }
      const file = c.id + '.jpg';
      const dest = path.join(OUT, file);
      if (!fs.existsSync(dest)) {
        const ir = await fetch(url);
        if (!ir.ok) { console.log('X ' + name + ' (imagen HTTP ' + ir.status + ')'); await sleep(300); continue; }
        fs.writeFileSync(dest, Buffer.from(await ir.arrayBuffer()));
      }
      done.push({ name: c.name, file });
      console.log('OK ' + c.name);
    } catch (e) {
      console.log('X ' + name + ' (' + e.message + ')');
    }
    await sleep(300);
  }
  fs.writeFileSync(DATA, JSON.stringify(done, null, 1));
  console.log('\nListo: ' + done.length + ' de ' + NAMES.length + ' cartas. Reiniciá el servidor para usarlas.');
})();
