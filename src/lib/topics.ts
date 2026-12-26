/** The nine broad topics and the narrower ones inside them. Used by the feed collector and the app, so both sort posts the same way. */
export const TOPICS = {
  ai: { name: 'AI & tech', blurb: 'New models, demos and how they work' },
  space: { name: 'Space', blurb: 'Rockets, planets, black holes' },
  history: { name: 'History', blurb: 'Empires, artefacts, odd true stories' },
  science: { name: 'Science', blurb: 'Physics, chemistry, experiments' },
  nature: { name: 'Nature', blurb: 'Animals, oceans, ancient life' },
  engineering: { name: 'Engineering', blurb: 'How big and clever things get built' },
  maths: { name: 'Maths', blurb: 'Puzzles and patterns you can see' },
  mind: { name: 'Body & mind', blurb: 'How your brain and body work' },
  world: { name: 'The world', blurb: 'Places, maps, money, people' },
} as const;
export type Topic = keyof typeof TOPICS;
export const TOPIC_IDS = Object.keys(TOPICS) as Topic[];

/** Narrow topics: id -> [broad topic, name, words that mean it]. */
export const SUBTOPICS: Record<string, [Topic, string, RegExp]> = {
  'language-models': ['ai', 'Language models', /\b(llms?|gpt|chatgpt|claude|gemini|language models?|chatbots?|opus|sonnet|deepseek|qwen|llama|mistral|openai|anthropic|grok)\b/i],
  'image-video-ai': ['ai', 'AI images & video', /\b(diffusion|text-to-(image|video)|video generation|image generation|image editing|deepfakes?|sora|veo|midjourney|generative video|world models?|novel view|gaussian splatting|3d generation)\b/i],
  robotics: ['ai', 'Robots', /\b(robots?|robotics?|humanoids?|manipulation|embodied|boston dynamics|quadrupeds?|exoskeletons?|drones?)\b/i],
  'ai-agents': ['ai', 'AI agents & coding', /\b(agents?|agentic|coding|codex|computer use|tool use|software engineer\w*)\b/i],
  'ai-science': ['ai', 'AI in science', /\b(alphafold|co-scientist|protein folding|ai for science|weather model|drug discovery)\b/i],
  computing: ['ai', 'Computers', /\b(computers?|linux|algorithms?|encryption|hacks?|hackers?|programming|software|cpu|gpu|chips?|semiconductors?|internet|cyber\w*|quantum comput\w*)\b/i],

  'black-holes': ['space', 'Black holes', /\b(black holes?|event horizon|neutron stars?|pulsars?|quasars?|gravitational waves?)\b/i],
  planets: ['space', 'Planets & moons', /\b(mars|venus|jupiter|saturn|uranus|neptune|mercury's|planets?|planetary|exoplanets?|europa|titan|enceladus|exomoon|pluto)\b/i],
  moon: ['space', 'The Moon', /\b(the moon|lunar|artemis|apollo|moon (landing|base|rock)s?)\b/i],
  rockets: ['space', 'Rockets', /\b(rockets?|starship|falcon|spacex|launch(es|ed)?|boosters?|raptor|soyuz)\b/i],
  'stars-galaxies': ['space', 'Stars & galaxies', /\b(stars?|galax(y|ies)|nebulae?|supernovae?|milky way|andromeda|hubble|webb|jwst|constellations?|pleiades)\b/i],
  'the-sun': ['space', 'The Sun', /\b(the sun|solar (flare|wind|storm|eclipse|probe|corona)s?|sunspots?|aurorae?|eclipses?)\b/i],
  cosmology: ['space', 'The universe', /\b(big bang|dark matter|dark energy|universe|cosmic|cosmology|multiverse)\b/i],
  astronauts: ['space', 'Life in space', /\b(astronauts?|space station|iss|spacewalks?|microgravity|cosmonauts?)\b/i],
  'asteroids-comets': ['space', 'Asteroids & comets', /\b(asteroids?|comets?|meteors?|meteorites?|meteor showers?)\b/i],

  'ancient-egypt': ['history', 'Ancient Egypt', /\b(egypt\w*|pharaohs?|pyramids?|mumm(y|ies)|tutankhamun|cleopatra|hieroglyph\w*|nile)\b/i],
  'ancient-rome': ['history', 'Ancient Rome', /\b(rome|romans?|caesar|gladiators?|pompeii|vesuvius|colosseum|legionar\w+|byzantine?|constantinople)\b/i],
  'ancient-greece': ['history', 'Ancient Greece', /\b(ancient greece|ancient greeks?|greek (myth|fire|temple|god)\w*|athens|sparta\w*|alexander the great|antikythera|minoans?|troy)\b/i],
  'ancient-world': ['history', 'Early civilisations', /\b(mesopotamia\w*|sumerian?s?|babylon\w*|assyrian?s?|bronze age|iron age|indus valley|hittites?|persian?s?|neolithic|stonehenge|g[öo]bekli|cuneiform|ancient)\b/i],
  americas: ['history', 'Ancient Americas', /\b(aztecs?|maya(n|ns)?|incas?|inkas?|olmecs?|zapotecs?|mesoamerica\w*|machu picchu|tenochtitlan|nazca|cahokia)\b/i],
  medieval: ['history', 'Middle Ages', /\b(medieval|middle ages|knights?|castles?|vikings?|crusades?|crusaders?|black death|plague|mongols?|genghis|samurai|feudal|byzantines?|ottoman?s?|armou?r)\b/i],
  'modern-history': ['history', 'Last 500 years', /\b(victorian|tudor|napoleon\w*|industrial revolution|french revolution|cold war|soviet|renaissance|colonial|civil war|18th|19th|18\d\d|17\d\d|19\d\ds?)\b/i],
  'world-wars': ['history', 'World wars', /\b(world war|wwi+|ww1|ww2|nazis?|d-day|blitz|trench\w*|tanks?|spitfire|enigma|hiroshima|maginot)\b/i],
  archaeology: ['history', 'Digs & artefacts', /\b(archaeolog\w+|archeolog\w+|artifacts?|artefacts?|excavat\w+|tombs?|shipwrecks?|unearthed|hoard|burial)\b/i],
  'old-food': ['history', 'Food in history', /\b(recipes?|bread|garum|ancient (food|beer|wine)|tasting history|feast)\b/i],

  chemistry: ['science', 'Chemistry', /\b(chemi\w+|acids?|elements?|periodic table|molecules?|reactions?|metals?|gold|crystals?|polymers?)\b/i],
  physics: ['science', 'Physics', /\b(physics|gravity|quantum|electr\w+|magnet\w*|particles?|atoms?|atomic|relativity|friction|pressure|lasers?|photons?|momentum|collider|cern|superconduct\w+)\b/i],
  light: ['science', 'Light & sound', /\b(light|colou?rs?|optic\w*|lens(es)?|mirrors?|sounds?|acoustic\w*|prism|rainbows?|holograms?|ultraviolet|infrared)\b/i],
  'earth-science': ['science', 'Earth & climate', /\b(earthquakes?|volcano\w*|lava|tectonic\w*|climate|weather|hurricanes?|tornado\w*|glaciers?|ice age|geolog\w*|el ni[ñn]o|lightning|tsunamis?|atmosphere)\b/i],
  biology: ['science', 'Cells & genes', /\b(dna|genes?|genetic\w*|genomes?|cells?|bacteria\w*|virus\w*|evolution\w*|microb\w+|proteins?|crispr|vaccines?|fungi|fungus)\b/i],

  ocean: ['nature', 'Oceans', /\b(oceans?|deep[- ]sea|sharks?|whales?|octopus\w*|squids?|jell(y|ies|yfish)|fish(es)?|corals?|reefs?|dolphins?|sea (otter|lion|turtle|star|urchin)s?|crabs?|marine|nautilus)\b/i],
  dinosaurs: ['nature', 'Dinosaurs & fossils', /\b(dinosaurs?|t\.? ?rex|tyrannosaur\w*|fossils?|jurassic|cretaceous|triassic|mammoths?|extinct\w*|megalodon|pterosaurs?|prehistoric|paleo\w*|cambrian)\b/i],
  insects: ['nature', 'Insects & spiders', /\b(insects?|ants?|bees?|wasps?|spiders?|beetles?|butterfl(y|ies)|moths?|mosquito\w*|mantis\w*|termites?|scorpions?)\b/i],
  birds: ['nature', 'Birds', /\b(birds?|owls?|penguins?|crows?|ravens?|hummingbirds?|eagles?|ducks?|parrots?|falcons|feathers?)\b/i],
  mammals: ['nature', 'Mammals', /\b(elephants?|lions?|tigers?|wolves|wolf|bears?|bats?|monkeys?|apes?|gorillas?|chimp\w*|kangaroos?|fox(es)?|cats?|dogs?|giraffes?|hyenas?|leopards?|mammals?|rodents?)\b/i],
  plants: ['nature', 'Plants', /\b(plants?|trees?|flowers?|forests?|seeds?|leaves|photosynthesis|rainforest|mushrooms?)\b/i],

  flight: ['engineering', 'Planes', /\b(aircraft|airplanes?|planes?|jets?|jet engines?|aviation|helicopters?|supersonic|airliners?|concorde|ornithopters?|wings?)\b/i],
  buildings: ['engineering', 'Bridges & buildings', /\b(skyscrapers?|bridges?|tunnels?|dams?|concrete|buildings?|towers?|architect\w*|construction|cathedrals?|infrastructure|megaprojects?)\b/i],
  machines: ['engineering', 'Machines', /\b(engines?|motors?|gears?|machines?|mechanisms?|elevators?|escalators?|locks?|watch(es)? movement|trains?|locomotives?|cars?|turbines?|pumps?)\b/i],
  energy: ['engineering', 'Energy', /\b(nuclear|fusion|reactors?|batter(y|ies)|solar (panel|power|farm)s?|wind (farm|turbine)s?|power (plant|station|grid)s?|energy|fuel)\b/i],
  inventions: ['engineering', 'Inventions', /\b(invent\w*|gadgets?|patents?|materials?|3d[- ]print\w*|adhesives?|prototype|phone charger)\b/i],

  geometry: ['maths', 'Shapes', /\b(geometr\w+|triangles?|circles?|spheres?|pythagor\w+|fractals?|mandelbrot|cubes?|polygons?|topolog\w+|tilings?|dimensions?)\b/i],
  numbers: ['maths', 'Numbers', /\b(primes?|numbers?|pi|infinit\w+|fibonacci|integers?|square roots?|digits?|fractions?)\b/i],
  probability: ['maths', 'Chance', /\b(probabilit\w+|statistic\w*|random\w*|dice|odds|monty hall|birthday|gambl\w+|bayes\w*)\b/i],
  puzzles: ['maths', 'Puzzles', /\b(puzzles?|riddles?|paradox\w*|proofs?|proves?|theorem|conjecture)\b/i],

  brain: ['mind', 'Brain', /\b(brains?|neuro\w*|neurons?|memory(?![- ]?(chips?|foam|cards?|maker|bandwidth))|dopamine|serotonin|consciousness|alzheimer\w*|cognitive)\b/i],
  body: ['mind', 'Body', /\b(muscles?|bones?|hearts?|blood|lungs?|immune|digest\w*|gut|skin|knuckles?|joints?|organs?|anatom\w+|kidneys?|liver|hormones?)\b/i],
  sleep: ['mind', 'Sleep', /\b(sleep\w*|dreams?|insomnia|circadian|melatonin|rem)\b/i],
  psychology: ['mind', 'Psychology', /\b(psycholog\w+|bias(es)?|habits?|emotions?|anxiety|stress|happiness|happier|motivation|personality|behaviou?r|placebo|creativ\w+)\b/i],

  geography: ['world', 'Maps & borders', /\b(borders?|countr(y|ies)|maps?|islands?|rivers?|mountains?|deserts?|continents?|geograph\w*|population|cities|city|capital)\b/i],
  economics: ['world', 'Money', /\b(econom\w+|money|trade|inflation|currenc(y|ies)|markets?|debt|wealth|tax(es)?|costs?|prices?)\b/i],
  culture: ['world', 'People & language', /\b(languages?|words?|culture|traditions?|festivals?|alphabet|writing system|religion|folklore|myths?)\b/i],
};

const cleanFor = (s: string) => s.replace(/https?:\S+/g, ' ');
/** Narrow topics found in a title and (more weakly) its description, best first. Up to three. */
export function tagsFor(title: string, text = '', home?: Topic): string[] {
  const t = cleanFor(title), d = cleanFor(text).slice(0, 400);
  const hits: [string, number][] = [];
  for (const [id, [topic, , re]] of Object.entries(SUBTOPICS)) {
    const s = (re.test(t) ? 3 : 0) + (re.test(d) ? 1 : 0);
    if (s) hits.push([id, s + (topic === home ? 1.5 : 0)]);
  }
  return hits.filter(([, s]) => s >= 2.5).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
}
/** The broad topic: a source that sticks to one subject keeps it, a mixed one is sorted by its best narrow topic. */
export const topicFor = (tags: string[], home: Topic, mixed: boolean): Topic => (mixed && tags[0] ? SUBTOPICS[tags[0]][0] : home);
export const tagName = (id: string) => SUBTOPICS[id]?.[1] ?? id;
