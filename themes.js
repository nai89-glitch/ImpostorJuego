// Temáticas del juego. Para agregar opciones, sumá títulos a las listas de abajo.
const fs = require('fs');
const path = require('path');

const ORDER = ['ygo_cartas', 'peliculas', 'animes', 'ygo_pj', 'openings'];

const META = {
  ygo_cartas: { name: 'Cartas de Yu-Gi-Oh!', desc: 'Con imagen de la carta' },
  peliculas: { name: 'Películas', desc: 'Títulos de cine' },
  animes: { name: 'Solo animes', desc: 'Series de anime' },
  ygo_pj: { name: 'Personajes de Yu-Gi-Oh!', desc: 'Duelistas de todas las series' },
  openings: { name: 'Openings de anime', desc: 'Canción y anime' }
};

const TEXT = {
  ygo_cartas: [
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
  ],
  peliculas: [
    'El Padrino', 'Titanic', 'Matrix', 'Jurassic Park', 'Volver al Futuro', 'El Rey León', 'Toy Story', 'Shrek', 'Avatar',
    'Interestelar', 'El Señor de los Anillos', 'Harry Potter y la piedra filosofal', 'Star Wars', 'Gladiador', 'Forrest Gump',
    'Buscando a Nemo', 'Coco', 'Frozen', 'Los Vengadores', 'El Caballero de la Noche', 'Joker', 'Parásitos', 'Origen',
    'Tiburón', 'Rocky', 'Terminator 2', 'Mi pobre angelito', 'Ratatouille', 'Up', 'Intensamente', 'Misión imposible',
    'Piratas del Caribe', 'Indiana Jones', 'El silencio de los inocentes', 'Pulp Fiction', 'El club de la pelea', 'Scarface',
    'Casablanca', 'Spider-Man', 'Iron Man', 'Kung Fu Panda', 'Madagascar', 'Cars', 'Monsters, Inc.', 'Los Increíbles',
    'Moana', 'Encanto', 'Rápido y furioso', 'John Wick', 'Mad Max: Furia en el camino', 'Alien', 'Depredador',
    'Karate Kid', 'Los Cazafantasmas', 'E.T.', 'El Resplandor', 'Psicosis', 'Wall-E', 'Aladdín', 'La Bella y la Bestia',
    'La Sirenita', 'Oppenheimer', 'Barbie', 'Dune'
  ],
  animes: [
    'Naruto', 'Naruto Shippuden', 'One Piece', 'Dragon Ball Z', 'Dragon Ball Super', 'Death Note', 'Attack on Titan',
    'Fullmetal Alchemist: Brotherhood', 'Bleach', 'Hunter x Hunter', 'Demon Slayer', 'Jujutsu Kaisen', 'My Hero Academia',
    'One Punch Man', 'Sword Art Online', 'Neon Genesis Evangelion', 'Cowboy Bebop', 'Yu-Gi-Oh!', 'Pokémon', 'Digimon',
    'Sailor Moon', 'Los Caballeros del Zodiaco', 'Berserk', 'Tokyo Ghoul', 'Fairy Tail', 'Dr. Stone', 'Chainsaw Man',
    'Spy x Family', 'Haikyu!!', 'Steins;Gate', 'Code Geass', 'Mob Psycho 100', 'Fire Force', 'Black Clover', 'Inuyasha',
    'Detective Conan', 'Slam Dunk', 'Gintama', 'Vinland Saga', 'Hellsing', 'Re:Zero', 'KonoSuba', 'Oshi no Ko',
    'Frieren', 'Dandadan', 'Bocchi the Rock!', 'Blue Lock', 'Kaguya-sama', "JoJo's Bizarre Adventure", 'Samurai X',
    'Ranma 1/2', 'Doraemon', 'Shin-chan', 'Yu Yu Hakusho', 'Toradora!', 'Violet Evergarden', 'Made in Abyss',
    'The Promised Neverland', 'Parasyte', 'Akame ga Kill!', 'Food Wars!', 'Assassination Classroom',
    'The Seven Deadly Sins', 'Initial D', 'Hajime no Ippo'
  ],
  ygo_pj: [
    'Yugi Muto', 'Atem (Yami Yugi)', 'Seto Kaiba', 'Joey Wheeler', 'Tea Gardner', 'Tristan Taylor', 'Mokuba Kaiba',
    'Maximillion Pegasus', 'Marik Ishtar', 'Ryou Bakura', 'Yami Bakura', 'Mai Valentine', 'Duke Devlin',
    'Weevil Underwood', 'Rex Raptor', 'Bonz', 'Espa Roba', 'Ishizu Ishtar', 'Odion', 'Rafael', 'Alister', 'Dartz',
    'Solomon Muto', 'Zorc Necrophades', 'Yusei Fudo', 'Jack Atlas', 'Crow Hogan', 'Akiza Izinski', 'Jaden Yuki',
    'Syrus Truesdale', 'Chazz Princeton', 'Alexis Rhodes', 'Zane Truesdale', 'Yuma Tsukumo', 'Astral', 'Kite Tenjo',
    'Shark (Reginald Kastle)', 'Yuya Sakaki', 'Yugo', 'Yuri', 'Yuto', 'Paradox', 'Aigami', 'Aster Phoenix',
    'Bastion Misawa', 'Rishid', 'Pegasus J. Crawford'
  ],
  openings: [
    'Cha-La Head-Cha-La (Dragon Ball Z)', 'We Are! (One Piece)', 'Guren no Yumiya (Attack on Titan)',
    'Blue Bird (Naruto Shippuden)', 'Again (Fullmetal Alchemist: Brotherhood)', 'Unravel (Tokyo Ghoul)',
    'The Day (My Hero Academia)', 'Gurenge (Demon Slayer)', 'Kaikai Kitan (Jujutsu Kaisen)', 'Tank! (Cowboy Bebop)',
    "A Cruel Angel's Thesis (Neon Genesis Evangelion)", 'Silhouette (Naruto Shippuden)', 'Departure! (Hunter x Hunter)',
    'Peace Sign (My Hero Academia)', 'Crossing Field (Sword Art Online)', 'The Hero!! (One Punch Man)',
    'Inferno (Fire Force)', 'Pegasus Fantasy (Los Caballeros del Zodiaco)', "Gotta Catch 'Em All (Pokémon)",
    'Butterfly (Digimon)', 'Moonlight Densetsu (Sailor Moon)', 'Hacking to the Gate (Steins;Gate)', 'Colors (Code Geass)',
    'Snow Fairy (Fairy Tail)', 'Haruka Mirai (Black Clover)', 'Imagination (Haikyu!!)', 'Good Morning World! (Dr. Stone)',
    'Mixed Nuts (Spy x Family)', 'Kick Back (Chainsaw Man)', 'Idol (Oshi no Ko)',
    "Sono Chi no Sadame (JoJo's Bizarre Adventure)", 'MUKANJYO (Vinland Saga)', 'Redo (Re:Zero)',
    'Fantastic Dreamer (KonoSuba)', 'Chaos ga Kiwami (Blue Lock)', 'Asterisk (Bleach)', 'Otonoke (Dandadan)',
    'Yuusha (Frieren)', 'Haruka Kanata (Naruto)', 'Love Dramatic (Kaguya-sama)', 'Black Catcher (Black Clover)',
    'Fly High!! (Haikyu!!)'
  ]
};

// Si corriste `npm run cards`, las cartas de Yu-Gi-Oh! salen con imagen.
function loadYgoCards() {
  try {
    const file = path.join(__dirname, 'data', 'cards.json');
    const list = JSON.parse(fs.readFileSync(file, 'utf8'));
    const ok = list.filter((c) => c && c.name && c.file && fs.existsSync(path.join(__dirname, 'public', 'cards', c.file)));
    if (ok.length >= 10) return ok.map((c) => ({ name: c.name, image: '/cards/' + c.file }));
  } catch (e) { /* sin imágenes todavía */ }
  return null;
}

function loadItems() {
  const items = {};
  ORDER.forEach((k) => { items[k] = TEXT[k].map((n) => ({ name: n })); });
  const cards = loadYgoCards();
  if (cards) items.ygo_cartas = cards;
  return items;
}

module.exports = { ORDER, META, loadItems };
