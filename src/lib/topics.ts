/** The broad topics and the narrower ones inside them. Used by the feed collector and the app, so both sort posts the same way. */
export const TOPICS = {
  ai: { name: 'AI & tech', blurb: 'New models, demos and how they work' },
  space: { name: 'Space', blurb: 'Rockets, planets, black holes' },
  history: { name: 'History', blurb: 'Empires, artefacts, odd true stories' },
  science: { name: 'Science', blurb: 'Physics, chemistry, experiments' },
  nature: { name: 'Nature', blurb: 'Animals, oceans, ancient life' },
  engineering: { name: 'Engineering', blurb: 'How big and clever things get built' },
  cities: { name: 'Cities & places', blurb: 'How cities grew and what keeps them running' },
  maths: { name: 'Maths', blurb: 'Puzzles and patterns you can see' },
  mind: { name: 'Body & mind', blurb: 'How your brain and body work' },
  fitness: { name: 'Health & fitness', blurb: 'Training, food and what the studies say' },
  world: { name: 'The world', blurb: 'Countries, borders, money, people' },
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
  'ai-world': ['ai', 'AI and us', /\b(ais?|artificial intelligence|superintelligence|humanoids?|data cent(re|er)s?)\b/i],

  'black-holes': ['space', 'Black holes', /\b(black holes?|event horizon|neutron stars?|pulsars?|quasars?|gravitational waves?)\b/i],
  planets: ['space', 'Planets & moons', /\b(mars|venus|jupiter|saturn|uranus|neptune|mercury|planets?|planetary|exoplanets?|europa|titan|enceladus|exomoon|pluto)\b/i],
  moon: ['space', 'The Moon', /\b(the moon|lunar|artemis|apollo|moon (landing|base|rock)s?)\b/i],
  rockets: ['space', 'Rockets', /\b(rockets?|starship|falcon|spacex|launch(es|ed)?|boosters?|raptor|soyuz)\b/i],
  'stars-galaxies': ['space', 'Stars & galaxies', /\b(stars?|galax(y|ies)|nebulae?|supernovae?|milky way|andromeda|hubble|webb|jwst|constellations?|pleiades)\b/i],
  'the-sun': ['space', 'The Sun', /\b(the sun|solar (flare|wind|storm|eclipse|probe|corona)s?|sunspots?|aurorae?|eclipses?)\b/i],
  cosmology: ['space', 'The universe', /\b(big bang|dark matter|dark energy|universe|cosmic|cosmology|multiverse)\b/i],
  astronauts: ['space', 'Life in space', /\b(astronauts?|space station|iss|spacewalks?|microgravity|cosmonauts?)\b/i],
  spacecraft: ['space', 'Probes & telescopes', /\b(nasa|esa|spacecraft|spaceships?|(space|roman) telescopes?|telescopes?|space (probe|mission|shuttle)s?|satellites?|voyager|in (outer )?space|outer space|orbit(s|al|ing)?|rovers?)\b/i],
  'asteroids-comets': ['space', 'Asteroids & comets', /\b(asteroids?|comets?|meteors?|meteorites?|meteor showers?)\b/i],

  'ancient-egypt': ['history', 'Ancient Egypt', /\b(egypt\w*|pharaohs?|pyramids?|mumm(y|ies)|tutankhamun|cleopatra|hieroglyph\w*|nile)\b/i],
  'ancient-rome': ['history', 'Ancient Rome', /\b(rome|romans?(?! (space|telescope|images))|caesar|gladiators?|pompeii|vesuvius|colosseum|legionar\w+|byzantine?|constantinople)\b/i],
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
  buildings: ['engineering', 'Bridges & buildings', /\b(skyscrapers?|bridges?|tunnels?|dams?|concrete|(?<!are )(?<!stop )(?<!start )buildings?|towers?|architect\w*|construction|cathedrals?|infrastructure|megaprojects?)\b/i],
  machines: ['engineering', 'Machines', /\b(engines?|motors?|gears?|machines?|mechanisms?|elevators?|escalators?|locks?|watch(es)? movement|trains?|locomotives?|cars?|turbines?|pumps?)\b/i],
  energy: ['engineering', 'Energy', /\b(nuclear|fusion|reactors?|batter(y|ies)|solar (panel|power|farm)s?|wind (farm|turbine)s?|power (plant|station|grid)s?|energy|fuel)\b/i],
  inventions: ['engineering', 'Inventions', /\b(invent\w*|gadgets?|patents?|materials?|3d[- ]print\w*|adhesives?|prototype|phone charger)\b/i],

  'city-stories': ['cities', 'How cities grew', /\b(cit(y|ies)|towns?|villages?|capital|slums?|suburbs?|downtown|(new york|london|tokyo|paris|dubai|chicago|los angeles|san francisco|hong kong|singapore|shanghai|chongqing|tashkent|berlin|amsterdam|venice|istanbul|cairo|lagos|sydney|auckland|toronto|montreal|mumbai|brasilia|barcelona|las vegas|mecca|neom)('s)?)\b/i],
  streets: ['cities', 'Streets & city life', /\b(streets?|sidewalks?|pavements?|bik(e|es|ing) ?(lanes?|paths?)?|cycling|parking|traffic|walkable|pedestrians?|intersections?|roundabouts?|zoning|housing|neighbou?rhoods?|urban\w*|parks?)\b/i],
  transit: ['cities', 'Trains & transport', /\b(metro|subways?|trams?|train stations?|railways?|rail|high-speed rail|trains?|airports?|highways?|motorways?|freeways?|ferr(y|ies)|ports?|canals?|public transport|transit|cable cars?)\b/i],
  infrastructure: ['cities', 'What keeps a city running', /\b(infrastructure|sew(er|ers|age)|water (supply|system|tower|main)s?|pipelines?|aqueducts?|power (grid|line)s?|flood (barrier|defen[cs]e)s?|sea ?walls?|land reclamation|megaprojects?|dams?|bridges?|tunnels?|skyscrapers?)\b/i],

  geometry: ['maths', 'Shapes', /\b(geometr\w+|triangles?|circles?|spheres?|pythagor\w+|fractals?|mandelbrot|cubes?|polygons?|topolog\w+|tilings?|dimensions?)\b/i],
  numbers: ['maths', 'Numbers', /\b(primes?|numbers?|pi|infinit\w+|fibonacci|integers?|square roots?|digits?|fractions?)\b/i],
  probability: ['maths', 'Chance', /\b(probabilit\w+|statistic\w*|random\w*|dice|odds|monty hall|birthday|gambl\w+|bayes\w*)\b/i],
  puzzles: ['maths', 'Puzzles', /\b(puzzles?|riddles?|paradox\w*|proofs?|proves?|theorem|conjecture)\b/i],

  brain: ['mind', 'Brain', /\b(brains?|neuro\w*|neurons?|memory(?![- ]?(chips?|foam|cards?|maker|bandwidth))|dopamine|serotonin|consciousness|alzheimer\w*|cognitive)\b/i],
  body: ['mind', 'Body', /\b(muscles?|bones?|hearts?|blood|lungs?|immune|digest\w*|gut|skin|knuckles?|joints?|organs?|anatom\w+|kidneys?|liver|hormones?)\b/i],
  sleep: ['mind', 'Sleep', /\b(sleep\w*|dreams?|insomnia|circadian|melatonin|rem)\b/i],
  psychology: ['mind', 'Psychology', /\b(psycholog\w+|bias(es)?|habits?|emotions?|anxiety|stress|happiness|happier|motivation|personality|behaviou?r|placebo|creativ\w+)\b/i],

  training: ['fitness', 'Building muscle', /\b(muscle (growth|mass)|hypertrophy|workouts?|exercises?|lift(ing|ers?)|squats?|deadlifts?|bench press|pull-?ups?|push-?ups?|curls?|biceps?|triceps?|lats?|glutes?|hamstrings?|quads?|abs|reps?|sets|gym|dumbbells?|kettlebells?|strength|training|gains|grip)\b/i],
  food: ['fitness', 'Food & supplements', /\b(protein (powder|shake|intake|per day)|protein|creatine|calories?|diets?|nutrition\w*|supplements?|vitamins?|caffeine|energy drinks?|carbs?|sugar|fasting|fat loss|body ?fat|visceral fat|weight loss|lose (fat|weight)|cholesterol|fib(re|er)|meal)\b/i],
  cardio: ['fitness', 'Running & cardio', /\b(cardio|running|runners?|marathons?|vo2|endurance|heart rate|zone 2|aerobic|lactate|steps a day|walking|hyrox|race day)\b/i],
  recovery: ['fitness', 'Injuries & recovery', /\b(injur(y|ies|ed)|mobility|stretch(ing|es)?|posture|back pain|knee pain|shoulder pain|sore(ness)?|recover\w*|sauna|ice baths?|physio\w*|warm-?ups?)\b/i],

  geography: ['world', 'Maps & borders', /\b(borders?|countr(y|ies)|maps?|islands?|rivers?|mountains?|deserts?|continents?|geograph\w*|population|capital|africa\w*|asian?|europe|italy|morocco|algeria|singapore|greenland|hawaii|vietnam\w*|indonesia\w*|korean?|philippines|panama|antarctica|iceland|saudi arabia|egypt|canada|mexico|brazil)\b/i],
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
/** Every broad topic a post belongs to, main one first. A video about a rocket is about space as well as engineering. "On this day" posts keep to one: a passing word like "launched" misleads there. */
export const topicsOf = (p: { topic: Topic; tags: string[]; kind?: string }): Topic[] => p.kind === 'past' ? [p.topic] : [...new Set([p.topic, ...p.tags.flatMap((g) => (SUBTOPICS[g] ? [SUBTOPICS[g][0]] : []))])];
/** The most exact name for what a post is about. */
export const subjectOf = (p: { topic: Topic; tags: string[] }) => { const g = p.tags.find((x) => SUBTOPICS[x]?.[0] === p.topic); return g ? tagName(g) : TOPICS[p.topic].name; };
