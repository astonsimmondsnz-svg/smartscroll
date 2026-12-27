/** Tidies text from other sites, and decides which titles don't belong. */
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '–', hellip: '…', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', eacute: 'é' };
export const decode = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : NAMED[e.toLowerCase()] ?? m));
export const plain = (s) => decode(decode(s).replace(/<(script|style|figcaption)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\[(…|&#8230;|\.\.\.)\]/g, '…').replace(/The post .{5,200} appeared first on .*$/s, '').replace(/\s+/g, ' ').trim();
/** Shortens at a sentence end if there is a good one, else at a word. */
export function cut(s, n) {
  if (s.length <= n) return s;
  const part = s.slice(0, n), end = Math.max(...['. ', '! ', '? ', '.” '].map((e) => part.lastIndexOf(e)));
  return end > n * 0.5 ? part.slice(0, end + 1) : part.slice(0, part.lastIndexOf(' ')).replace(/[,;:–-]+$/, '') + '…';
}
const JUNK = /\b(merch|giveaway|discount|coupon|promo code|black friday|cyber monday|gift (guide|card)s?|on sale|tickets?|live ?stream|we'?re live|live!|(official )?trailer|teaser|patreon|book club|q&a|ama|podcast|vlog|day in the life|behind the scenes|subscribers?|subscribe|million(!| subs)|thank you|happy (holidays|new year|birthday|thanksgiving|halloween)|merry|festive|holidays?|christmas|santa|turkey day|valentine\S*|hiring|careers?|internships?|join us|sign up|register now|full video|new video|out now|coming soon|last chance|wait is over|what did you ship|what song|store is|limited edition|jumper|sweater|t-?shirts?|kickstarter|unboxing|deals?|how to watch|quordle|wordle|horoscope|best .{3,40} (of|in) 20\d\d|save \$?\d+|review:|sponsored|avengers|star wars|post-credits|box office|paywall|webinar|season \d+|ep(isode)?\.? ?\d+|announc(ing|es) .* (hire|partner|appoint)\w*|partners? with|gemini app|ads? in chatgpt|gtc|patrons?|enterprise|webcast|ieee|newsletter|obituary|horror movie|films?|movie|oscars?|netflix|a?i regulations?|founder|valuation|raises \$|copyright|court|trump|congress|senate)\b/i;
const SHOP = /\breview:|\breview$|^review\b|\bsave \$|\blive!|\b(price|priced|per month|subscription)\b|\$\d+ (off|per)/i;
export const isJunk = (title, text = '') => JUNK.test(title) || SHOP.test(title) || /#(ad|sponsored)\b/i.test(title + ' ' + text) || title.replace(/#\S+/g, '').trim().length < 8;
export const isGrim = (t) => /\b(suicide|mass shooting|gunm[ae]n|shot dead|terror\w*|rape\w*|sexual\w*|genocide|massacres?\w*|lynch\w*|bomb(ing|ings|ed)|hijack\w*|murder\w*|serial killer|beheaded|car bomb|stabb\w+|pogrom|ethnic cleansing|nude|naked|corpses?|execut(ed|ion)|holocaust|concentration camp|school shooting|killing (all|\d))\b/i.test(t);
/** Things that turn stomachs or upset people: real bodies, surgery, parasites, disasters with victims. Applied to every kind of post. */
const GROSS = /\b(cadavers?|dissect\w*|autops\w*|embalm\w*|mummif\w*|mummy|mummies|decapitat\w*|dismember\w*|amputat\w*|gangren\w*|gruesome|gory|gore|disembowel\w*|entrails|intestines?|surger(y|ies)|surgical|open[- ]heart|transplants?|organ donors?|corpses?|human remains|skeletal remains|dead bod(y|ies)|severed (heads?|limbs?|hands?|feet|ears?|arms?|legs?)|severed part|rotting|decompos\w*|maggots?|tapeworms?|parasit\w*|botfl(y|ies)|bed ?bugs?|leech\w*|ticks? bites?|lice|pus|pimples?|cysts?|tumou?rs?|abscess\w*|wounds?|vomit\w*|feces|faeces|diarrh\w*|cannibal\w*|human sacrifices?|tortur\w*|hanged|(by|death by) hanging|abortions?|miscarriage|overdos\w*|self-harm|child abuse|abused?|roadkill|(pig|goat|sheep|animal|cow) heads?|slaughterhouse|under (your|the) skin|skinned|flesh-eating|flayed)\b/i;
/** Fine in a lesson, but not something to meet while relaxing: disasters in the history posts, deaths and bones in the news. */
const HEAVY = /\b(earthquakes?|tsunamis?|epidemics?|bubonic|manslaughter|bombard\w*|strafing|(set off|dropped|planted) .{0,12}bombs?|bomb was planted|internment|smoking)\b/i, BLEAK = /\b(kill|skulls?|skeletons?|cemeter(y|ies)|graves?|burials?|cesspit|flood-wrecked)\b/i;
export const isGross = (t) => GROSS.test(t);
/** Events that are only names and dates: sport, elections, treaties, crashes. */
export const isDull = (t, year) => year > 1998 || /\b(fifa|cup|football|cricket|baseball|basketball|hockey|championships?|league|tournament|olympics?|wrestl\w*|grand prix|elected|elections?|referendum|parliament|legislature|prime minister|sworn in|inaugurated|treaty|signed|ceasefire|independence|constitution|coup|protest\w*|demonstrat\w+|strikes?|crash(ed|es)?|derail\w*|collided|tornado|fatally|assassinat\w*|killing|capital of|selected as|premiered|sitcom|album|episode|broadcast|diocese|bishop|archbishop|consecrated|provincial?)\b/i.test(t);
/** Deaths, attacks and little-known battles. A few battles everyone should know stay in. */
const VIOLENT = /\b(kill(s|ed|ing|ings)?|dead|deadly|deaths?|die[ds]?|dying|strangl\w*|beaten|wounded|injur\w+|casualt\w+|victims?|mutilat\w*|kidnap\w*|abduct\w*|deport\w*|hostages?|riots?|rioting|lynch\w*|persecut\w*|slaughter\w*|poison(ed|ing)|shot|gunfire|attack(s|ed|ing)?|assault\w*|ambush\w*|troops|forces|soldiers?|army|armies|navy|naval|regiment|brigade|squadron|militia\w*|paramilitar\w*|partisans?|guerrillas?|offensive|invasion|invad\w+|siege|besieg\w+|battles?|warships?|battleships?|frigates?|airstrikes?|shelled|torpedo\w*|surrender\w*|routed|confederate|nazis?|gestapo|rebels?|rebellion|uprising|insurg\w*|casus belli|wars? (began|started|broke)|declared war|opened fire|stormed|ransacked|slavery|slaves?|arrest\w*|convict\w*|prison\w*|disaster|sank|sinking|collision|explosions?|exploded|mudslides?|famine)\b/i;
const FAMOUS = /\b(battle of (hastings|marathon|waterloo|trafalgar|agincourt|salamis|thermopylae|actium|gettysburg|midway|britain|stalingrad|cannae|bosworth|gaugamela)|d-day|normandy landings|spartacus|spanish armada|berlin wall|rosetta|christmas truce|emu war|trojan|constantinople|south pole|titanic|vesuvius|pompeii|krakatoa|underground railroad|emancipation|tutankhamun)\b/i;
export const isViolent = (t) => VIOLENT.test(t) && !FAMOUS.test(t);
/** Paper titles only a researcher could read. */
const JARGON = /\b(benchmark\w*|empirical|survey|roadmap|taxonomy|stud(y|ies)|polic(y|ies)|post-training|pre-?training|fine-?tun\w*|reinforcement|rl\w*|mixture-of-experts|moe|latents?|vlas?|vlms?|vae|mllms?|llms?|dits?|jepa|wam|harness\w*|embodied|agentic|hierarchical|distill\w*|denois\w*|tokens?|tokeniz\w*|attention|transformers?|autoregressive|forcing|rollouts?|rewards?|steering|gradients?|activations?|parameters?|conditioned|self-evolving|world[- ](action|model|modeling)s?|egocentric|visuo\w*|zero-shot|few-step|one-step|feed-forward|manifold|quantiz\w*|inference|modalit\w*|spatio\w*|priors?|paradigm|grounding|grounded|alignment|aligned|trajector\w*|scaling|decoupl\w*|disentangl\w*|loop(ed)?|perception|cognition|reasoning|kinematic\w*|programmatic|typed|training|dexterous|mobile manipulation|whole-body|generalist|end-to-end|sim-to-real|teleoperat\w*|frontier|scalable|unified|foundation|recipe|dynamics|diffusion|autonomous|optimi[sz]\w*|sparse|regularization)\b/gi;
export const isJargon = (title, votes = 0) => { const n = (title.match(JARGON) ?? []).length; return n > (votes >= 120 ? 1 : 0); };
const FOREIGN = /(^|\s)(el|los|las|del|una|por|qué|cómo|der|die|und|das|ein|eine|les|des|une|avec|della|gli|para|está|como|conoce)(?=\s|$)/gi;
export const isForeign = (t) => (t.match(FOREIGN) ?? []).length >= 2 || /[\u0400-\u04ff\u0600-\u06ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af\u0900-\u097f]/.test(t);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function cleanTitle(title, channel) {
  let t = decode(title).replace(/#[\p{L}\p{N}_]+/gu, (m, i, all) => (/[a-z]\s*$/i.test(all.slice(0, i)) && /^\s+[a-z]/.test(all.slice(i + m.length)) ? m.slice(1) : ' '));
  t = t.replace(new RegExp(`\\s*[-|–:]\\s*(${esc(channel)}|${esc(channel.split(' ')[0])}\\b[^|]*)$`, 'i'), '').replace(/\s*\|\s*[^|]{2,40}$/, (m) => (t.length - m.length > 22 ? '' : m));
  t = t.replace(/\s*\(ep\.? ?\d+\)/i, '');
  t = t.replace(/\s+/g, ' ').replace(/\s+([,.!?])/g, '$1').trim().replace(/[\s|–-]+$/, '');
  const letters = t.replace(/[^a-z]/gi, ''), caps = letters.replace(/[^A-Z]/g, '').length / (letters.length || 1);
  if (caps > 0.7 && letters.length > 12) t = t.toLowerCase().replace(/(^|[.!?] )([a-z])/g, (m) => m.toUpperCase()).replace(/\bi\b/g, 'I');
  return t;
}
/** Papers are written for researchers. Take the name and the one or two sentences that say what it does. */
export function paperText(title, abstract) {
  const a = plain(abstract).replace(/\$([^$]*)\$/g, '$1').replace(/\\(?:text|mathrm|emph|textbf|textit)\{([^}]*)\}/g, '$1').replace(/\\[a-z]+/gi, '').replace(/[{}]/g, '');
  const s = a.split(/(?<=[a-z0-9)%][.!?])\s+(?=[A-Z])/), i = s.findIndex((x) => /\b(we|this (paper|work|report)|here,? we)\b.{0,40}\b(introduc|present|propos|develop|releas|show|describ|build|study|studies|unveil)/i.test(x));
  const two = [s[Math.max(i, 0)], s[Math.max(i, 0) + 1]].filter(Boolean);
  return { title: plain(title), text: cut(two.join(' ').replace(/^(To (address|bridge|solve|tackle|overcome)[^,]{0,140}, )we /i, 'We ').replace(/^(In this (paper|work|report), |Building on (this|these)[^,]{0,40}, |Motivated by [^,]{0,60}, |Therefore, |Thus, |Hence, |Specifically, )/i, '').replace(/^[a-z]/, (c) => c.toUpperCase()), 380) };
}

/** NASA's picture of the day arrives wrapped in its web page's menus. */
export function apod(p) {
  if (!/^APOD: /.test(p.title)) return p;
  const text = (p.text.split(/Explanation:\s*/)[1] ?? '').trim();
  return { ...p, title: p.title.replace(/^APOD: \d{4} \w+ \d+ [–-] /, ''), text: text.length > 60 ? text : 'NASA’s Astronomy Picture of the Day. An astronomer explains what you’re looking at.' };
}
/** Small leftovers in picture texts: web addresses, release dates, sentences run together. */
export function tidy(p) {
  if (p.kind === 'news') { const text = p.text.replace(/\s*The (post|article) .{5,220} appeared first on .*$/s, '').trim(); return text === p.text || text.length < 40 ? p : { ...p, text }; }
  if (p.kind !== 'picture') return p;
  const text = p.text.replace(/\s*https?:\/\/\S*/g, '').replace(/^(Release date:?|Image release:?)?\s*([A-Z][a-z]{2,8}\.? \d{1,2}, \d{4})\s+(?=[A-Z])/, '').replace(/\s*\bToday is [^.]*\.?/g, '').replace(/([a-z]{3})(The|This|It|In|A) /g, '$1. $2 ').trim();
  return text === p.text ? p : { ...p, text, title: p.title.replace(/\s*https?:\/\/\S*/g, '') };
}
/** The last word on every post, new or already collected. */
export function wanted(p) {
  if (isGross(p.title + ' ' + (p.text ?? ''))) return false;
  if (p.kind === 'past') return !HEAVY.test(p.title) && !isGrim(p.title) && !isViolent(p.title);
  if (p.kind === 'news') return !BLEAK.test(p.title) && !/\b(brought to you by|sponsored (article|content|post)|paid (post|content))\b/i.test(p.text ?? '') && !/\b(air ?force|missiles?|airspace|military|warplanes?|fighter jets?|weapons?|police|lawsuit|sues)\b/i.test(p.title) && !isJunk(p.title) && !isGrim(p.title) && !/\b(killed|kills|dead|deadly|deaths?|murder\w*|war)\b/i.test(p.title);
  if (p.kind === 'demo') return !isJargon(p.title, p.votes);
  if (p.kind === 'picture') return !HEAVY.test(p.title) && !isGrim(p.title + ' ' + p.text);
  return !isGrim(p.title);
}

/** Videos that are only fun, an advert or a chat about the channel itself. */
const FLUFF = /\b(first to \d|beat me|win \$|challenge|prank|satisfying|bloopers?|mashup|read[- ]?along|blind ranking|rapid fire|paid content|presented by|wait for i+t|cutest|adorable|pov|grwm|reaction|reacts?|daily wrap|out of context|now on view|fundraiser|hackathon|survey|summit|gifts?|my (business|app|community)|link in description|vision board|resolutions?|meet the team|look like in real life|open days?|first look|highlights video|kickoff|the insane|(is|are) (awesome|crazy|insane)|i (love|can'?t stop)|thor)\b|3 million|!{3}|(?:\p{Extended_Pictographic}.*){2}/iu;
const EXPLAINS = /\b(how|why|what|where|when|who|which|reasons?|explained|explains|secrets?|works?|meaning|causes?|discover\w*|found|invent\w*|designed|built|origins?|history of|truth|difference|vs|myth|facts?|science of)\b|\?/i;
/** Whether a video looks like you would learn something. Channels marked strict post a lot of other things, so their titles have to say what they explain. */
const ADVERT = /#\w*partner\b|#ad\b|paid (partnership|content)|\b(walmart|manychat|in partnership with|thank you .{2,30} for sponsoring)\b|^how \w+ (uses|is testing|scales|built|accelerates)\b|\bin theaters\b|\bpre-?order\b/i;
const PERSONAL = /\b(my (typical|favou?rite|brother|genius|case|wedding|day)|how i (cured|got|keep)|training with|would you (try|build)|can you (answer|be)|insane lifts|is this bodybuilder|biggest marketing|marketing (team|trend)|outbound|setup guide|is ready|to life with|introducing|partially|having a|what you missed|sneak peek)\b/i;
export const teaches = (title, strict = false, text = '') => !FLUFF.test(title) && !PERSONAL.test(title) && !ADVERT.test(title + ' ' + text) && (!strict || EXPLAINS.test(title));
