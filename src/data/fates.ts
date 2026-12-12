import type { WorldId } from './worlds';

export type FateKind = 'death' | 'survival' | 'discovery';

export interface FateDef {
  id: string;
  world: WorldId | 'any';
  kind: FateKind;
  /** Terminal fates end the run; the others show a toast and play continues. */
  terminal: boolean;
  title: string;
  blurb: string;
  timeline: { t: string; text: string }[];
  facts: string[];
  sources: { label: string; url: string }[];
  /** Shown on the locked tile in the fate collection. */
  hint: string;
}

const SRC = {
  esaHazards: { label: 'ESA: The hazards of landing on Mars', url: 'https://exploration.esa.int/web/mars/-/58307-the-hazards-of-landing-on-mars' },
  jpl7min: { label: 'NASA JPL: 7 Minutes to Mars', url: 'https://www.jpl.nasa.gov/videos/7-minutes-to-mars-nasas-perseverance-rover-attempts-most-dangerous-landing-yet/' },
  dtLanding: { label: 'Digital Trends: Perseverance landing sequence explained', url: 'https://www.digitaltrends.com/features/perseverance-rover-nasa-mars-landing-sequence-explained/' },
  marsFacts: { label: 'NASA: Mars fact sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html' },
  nasaMars: { label: 'NASA: Mars facts', url: 'https://science.nasa.gov/mars/facts/' },
  armstrong: { label: 'Wikipedia: Armstrong limit', url: 'https://en.wikipedia.org/wiki/Armstrong_limit' },
  sciamVacuum: { label: 'Scientific American: Survival in space unprotected is possible, briefly', url: 'https://www.scientificamerican.com/article/survival-in-space-unprotected-possible/' },
  esaSchiaparelli: { label: 'ESA: Schiaparelli landing investigation completed', url: 'https://www.esa.int/Enabling_Support/Operations/Schiaparelli_landing_investigation_completed' },
  spaceSchiaparelli: { label: 'Space.com: Mars lander crashed due to data glitch', url: 'https://www.space.com/37015-schiaparelli-mars-lander-crash-investigation-complete.html' },
  opportunity: { label: "NASA: Opportunity rover's mission comes to an end", url: 'https://science.nasa.gov/missions/mer/nasas-opportunity-rover-mission-on-mars-comes-to-end/' },
  blueSunset: { label: 'NASA: Sunset at Mars Gale Crater', url: 'https://science.nasa.gov/resource/sunset-at-mars-gale-crater-curiosity/' },
  sciamPerchlorate: { label: 'Scientific American: Perchlorate found on Mars', url: 'https://www.scientificamerican.com/article/perchlorate-life-mars-phoenix/' },
  spacePerchlorate: { label: 'Space.com: Toxic Mars chemicals', url: 'https://www.space.com/21554-mars-toxic-perchlorate-chemicals.html' },
  swriRad: { label: 'SwRI: First radiation measurements from the surface of Mars', url: 'https://www.swri.org/press-release/swri-scientists-publish-first-radiation-measurements-surface-mars' },
  jplRad: { label: 'NASA JPL: Radiation exposure comparisons', url: 'https://www.jpl.nasa.gov/images/pia17601-radiation-exposure-comparisons-with-mars-trip-calculation/' },
  moonFacts: { label: 'NASA: Moon fact sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html' },
  nasaMoon: { label: 'NASA: Moon facts', url: 'https://science.nasa.gov/moon/facts/' },
  moonwalkers: { label: 'Royal Museums Greenwich: How many people have walked on the Moon?', url: 'https://www.rmg.co.uk/stories/space-astronomy/how-many-people-have-walked-on-moon' },
  hakuto: { label: 'Engadget: Hakuto-R crashed after a crater rim confused it', url: 'https://www.engadget.com/japans-ispace-says-hakuto-r-crashed-because-it-got-confused-by-a-crater-rim-113115803.html' },
  hakutoUT: { label: "Universe Today: Hakuto-R's software got confused at the last minute", url: 'https://www.universetoday.com/articles/hakuto-rs-software-got-confused-at-the-last-minute-causing-it-to-crash-into-the-moon' },
  regolith: { label: 'NASA: What hazards are caused by lunar regolith?', url: 'https://science.nasa.gov/biological-physical/what-hazards-are-caused-by-lunar-regolith/' },
  moonSmell: { label: 'Smithsonian: The Moon smells like gunpowder', url: 'https://www.smithsonianmag.com/smart-news/moon-smells-gunpowder-180952494/' },
  jplPsr: { label: 'NASA JPL: NASA tests key spacesuit parts inside this icy chamber', url: 'https://www.jpl.nasa.gov/news/nasa-tests-key-spacesuit-parts-inside-this-icy-chamber/' },
  axemu: { label: 'Axiom Space: AxEMU spacesuit testing', url: 'https://axiomspace.com/news/axemu-spacesuit-testing' },
  ebullism: { label: 'Wikipedia: Ebullism', url: 'https://en.wikipedia.org/wiki/Ebullism' },
  safer: { label: 'NASA: A SAFER way', url: 'https://www.nasa.gov/image-article/a-safer-way/' },
  saferWiki: { label: 'Wikipedia: Simplified Aid For EVA Rescue', url: 'https://en.wikipedia.org/wiki/Simplified_Aid_For_EVA_Rescue' },
  mccandless: { label: 'Smithsonian: The inside story of the first untethered spacewalk', url: 'https://www.smithsonianmag.com/science-nature/the-inside-story-of-the-first-untethered-spacewalk-180984319/' },
  emu: { label: 'Wikipedia: Extravehicular Mobility Unit', url: 'https://en.wikipedia.org/wiki/Extravehicular_Mobility_Unit' },
};

export const FATES: FateDef[] = [
  {
    id: 'entry-too-steep', world: 'any', kind: 'death', terminal: true,
    title: 'Shooting star',
    blurb: 'You came in too steep. The air could not slow you down gently.',
    timeline: [
      { t: '0 s', text: 'You hit the top of the atmosphere at over 19,000 km/h.' },
      { t: '~20 s', text: 'Too steep: the air thickens too fast. The heat shield glows past 1,260 °C and keeps climbing.' },
      { t: '~30 s', text: 'The braking force climbs past what the capsule, and you, can take.' },
      { t: '~35 s', text: 'From the ground you would look like a shooting star.' },
    ],
    facts: [
      'Spacecraft have to enter through a narrow "entry corridor". Too steep and they overheat, and the braking force can break them up.',
      "NASA's Perseverance rover hit Mars's atmosphere at over 19,000 km/h (12,000 mph). Its heat shield passed 1,260 °C (2,300 °F).",
    ],
    sources: [SRC.esaHazards, SRC.jpl7min, SRC.dtLanding],
    hint: 'Dive in steeper than the green band.',
  },
  {
    id: 'entry-too-shallow', world: 'any', kind: 'death', terminal: true,
    title: 'Skipping stone',
    blurb: 'You came in too shallow and bounced off the atmosphere.',
    timeline: [
      { t: '0 s', text: 'You graze the very top of the atmosphere.' },
      { t: '~10 s', text: 'Too shallow: the air is too thin here to slow you down enough.' },
      { t: '~20 s', text: 'Like a stone skipping on a pond, you bounce back out into space.' },
      { t: 'Later', text: 'The planet shrinks behind you. There is no fuel left to turn around.' },
    ],
    facts: [
      'Come in too shallow and a spacecraft can skip off the atmosphere and miss the planet altogether.',
      'That is why mission teams aim for an entry angle accurate to a fraction of a degree.',
    ],
    sources: [SRC.esaHazards],
    hint: 'Come in shallower than the green band.',
  },
  {
    id: 'entry-suit-only', world: 'any', kind: 'death', terminal: true,
    title: 'No heat shield',
    blurb: 'You jumped from orbit in just your spacesuit.',
    timeline: [
      { t: '0 s', text: 'You drop into the atmosphere at thousands of km/h, wearing only your suit.' },
      { t: '~2 s', text: 'The air in front of you is squeezed so hard it turns into glowing plasma.' },
      { t: '~4 s', text: 'A spacesuit has no heat shield. It is over very quickly.' },
    ],
    facts: [
      "At entry speeds the air itself becomes the danger. Perseverance's heat shield passed 1,260 °C, and it was built for exactly this.",
      'A spacesuit protects you from vacuum and cold. It is not built to survive entry heating.',
    ],
    sources: [SRC.jpl7min, SRC.dtLanding],
    hint: 'Jump from orbit in just your suit.',
  },
  {
    id: 'mars-chute-only', world: 'mars', kind: 'death', terminal: true,
    title: 'Seven minutes of terror',
    blurb: 'The air on Mars is too thin for a parachute to land you safely.',
    timeline: [
      { t: 'Descent', text: 'You fall through air with less than 1% of the pressure on Earth.' },
      { t: 'Chute open', text: 'Even a huge parachute barely bites. You are still falling at a couple of hundred km/h.' },
      { t: 'Impact', text: 'Without rockets for the last part, you hit the ground far too fast.' },
    ],
    facts: [
      'Engineers call landing on Mars "seven minutes of terror": heat shield, then parachute, then rockets, all in the right order.',
      'Under its parachute, Perseverance was still falling at about 320 km/h (200 mph). Rockets had to do the rest.',
      "Mars's surface air pressure averages about 6 mbar, less than 1% of Earth's.",
    ],
    sources: [SRC.jpl7min, SRC.dtLanding, SRC.marsFacts],
    hint: 'Try landing on Mars without firing the rockets.',
  },
  {
    id: 'mars-cutoff-early', world: 'mars', kind: 'death', terminal: true,
    title: 'Cut off too soon',
    blurb: 'Your rockets stopped before you reached the ground.',
    timeline: [
      { t: 'Burn', text: 'The rockets fire and you start slowing down.' },
      { t: 'Cut-off', text: 'Then the engines stop while you are still high above the ground.' },
      { t: 'Impact', text: 'You fall the rest of the way.' },
    ],
    facts: [
      "In 2016, ESA's Schiaparelli lander did exactly this. A sensor glitch made its computer think it had already landed.",
      'It dropped its parachute and shut off its engines about 3.7 km up, then hit the ground at about 540 km/h.',
    ],
    sources: [SRC.esaSchiaparelli, SRC.spaceSchiaparelli],
    hint: 'Run out of rocket fuel before touchdown.',
  },
  {
    id: 'mars-touchdown', world: 'mars', kind: 'survival', terminal: false,
    title: 'Touchdown',
    blurb: 'Heat shield, parachute, rockets: you got all three right.',
    timeline: [
      { t: 'Touchdown', text: 'You land softly on Mars.' },
      { t: 'First step', text: 'You weigh about a third of what you weigh on Earth.' },
    ],
    facts: [
      'Gravity on Mars is 3.71 m/s², 38% of Earth\'s.',
      "Perseverance's rockets slowed it to under 3 km/h (2 mph) just before touchdown.",
    ],
    sources: [SRC.marsFacts, SRC.dtLanding],
    hint: 'Land on Mars in one piece.',
  },
  {
    id: 'mars-helmet-off', world: 'mars', kind: 'death', terminal: true,
    title: 'Boiling at body temperature',
    blurb: 'You took your helmet off on Mars.',
    timeline: [
      { t: '0 s', text: 'The air rushes out of your lungs. The air outside is thinner than 1% of Earth\'s, and 95% carbon dioxide.' },
      { t: '~5 s', text: 'At this pressure water boils at body temperature. The moisture on your tongue and eyes starts to fizz away.' },
      { t: '~10–15 s', text: 'No oxygen is reaching your brain. You black out.' },
      { t: '~1–2 min', text: 'Your body swells as water in it turns to vapour. After about 90 seconds, help would arrive too late.' },
    ],
    facts: [
      'Below about 63 mbar, the "Armstrong limit", water boils at 37 °C, your body temperature. Mars averages about 6 mbar.',
      'In a 1966 NASA vacuum-chamber accident, a technician blacked out after about 12–15 seconds. He survived because the chamber was repressurized quickly.',
      'Studies found survival was the rule when pressure came back within about 90 seconds.',
    ],
    sources: [SRC.marsFacts, SRC.armstrong, SRC.sciamVacuum],
    hint: 'What happens if you take your helmet off?',
  },
  {
    id: 'mars-dust-storm', world: 'mars', kind: 'death', terminal: true,
    title: 'Lights out',
    blurb: 'A dust storm blocked out the Sun, and your solar power with it.',
    timeline: [
      { t: 'Day 1', text: 'The sky turns a murky brown. A dust storm is rolling in.' },
      { t: 'Day 3', text: 'Dust blocks most of the sunlight. Your solar panels make almost no power.' },
      { t: 'Day 10', text: 'With no power, the heaters stop. The cold gets in.' },
    ],
    facts: [
      'Martian dust storms can cover most of the planet and take months to settle.',
      "In 2018 a planet-wide storm blocked the Sun for months. NASA's solar-powered Opportunity rover went silent on 10 June 2018 and never woke up.",
      'Mars averages about −59 °C.',
    ],
    sources: [SRC.nasaMars, SRC.opportunity, SRC.marsFacts],
    hint: 'Wait a few days on Mars with only solar power.',
  },
  {
    id: 'mars-blue-sunset', world: 'mars', kind: 'discovery', terminal: false,
    title: 'Blue sunset',
    blurb: 'On Mars, the sky around the setting Sun turns blue.',
    timeline: [
      { t: 'Sunset', text: 'As the Sun sinks, a blue glow spreads around it.' },
    ],
    facts: [
      'Fine Martian dust lets blue light through a little more easily than red, and keeps it close to the direction of the Sun.',
      'NASA\'s Curiosity rover filmed a blue sunset in Gale Crater on 15 April 2015.',
    ],
    sources: [SRC.blueSunset],
    hint: 'Watch the Sun go down on Mars.',
  },
  {
    id: 'mars-toxic-garden', world: 'mars', kind: 'discovery', terminal: false,
    title: 'Toxic garden',
    blurb: 'Martian soil contains a chemical that harms your thyroid.',
    timeline: [
      { t: 'Planting', text: 'You plant potatoes straight into Martian soil.' },
      { t: 'Harvest', text: 'The soil is laced with perchlorate. Eat what grows and it interferes with your thyroid, the gland that runs your metabolism.' },
    ],
    facts: [
      "NASA's Phoenix lander found perchlorate in Martian soil in 2008. Curiosity later found it 5,700 km away, so it may be almost everywhere.",
      'Measured levels are about 0.5–1%. Researchers have suggested removing it from the soil, and even using it to make oxygen.',
    ],
    sources: [SRC.sciamPerchlorate, SRC.spacePerchlorate],
    hint: 'Try gardening on Mars.',
  },
  {
    id: 'mars-slow-dose', world: 'mars', kind: 'discovery', terminal: false,
    title: 'The slow dose',
    blurb: 'Radiation on Mars does not hurt. It adds up.',
    timeline: [
      { t: 'Reading', text: 'Your dosimeter shows about 0.67 millisieverts a day. You cannot see it or feel it.' },
      { t: 'A full mission', text: 'Six months there, 500 days on the surface, six months home: about 1 sievert in total.' },
    ],
    facts: [
      "Mars has no global magnetic field and thin air, so less radiation is blocked. Curiosity's RAD instrument measured about 0.67 mSv a day on the surface.",
      'Based on those readings, NASA estimated a full trip with a 500-day stay at about 1 sievert in total.',
    ],
    sources: [SRC.swriRad, SRC.jplRad],
    hint: 'Check your radiation dosimeter on Mars.',
  },
  // ---------- Spacewalk (any world) ----------
  {
    id: 'space-suit-tear', world: 'any', kind: 'death', terminal: true,
    title: 'The 15-second clock',
    blurb: 'Your suit tore on a spacewalk, and you could not get back inside in time.',
    timeline: [
      { t: '0 s', text: 'A sharp edge slices your glove. The air in your suit hisses out into space.' },
      { t: '~10–15 s', text: 'With no pressure, no oxygen reaches your brain. You black out.' },
      { t: '~1–2 min', text: 'Your body swells as water in it turns to vapour. Past about 90 seconds, getting you back to pressure would come too late.' },
    ],
    facts: [
      'In a 1966 NASA vacuum-chamber accident, a technician blacked out after about 12–15 seconds. He survived because the chamber was repressurized quickly.',
      'Studies found survival was the rule when pressure came back within about 90 seconds.',
    ],
    sources: [SRC.sciamVacuum, SRC.ebullism],
    hint: 'Go outside without a tether, and touch something sharp.',
  },
  {
    id: 'space-saved-90s', world: 'any', kind: 'survival', terminal: false,
    title: 'Saved at 90 seconds',
    blurb: 'Your suit tore, but you were back under pressure in time.',
    timeline: [
      { t: '0 s', text: 'Your glove tears and the air starts rushing out.' },
      { t: 'Seconds later', text: 'The hatch closes behind you and the airlock fills with air. You can breathe again.' },
    ],
    facts: [
      'People exposed to near-vacuum usually survived when pressure came back within about 90 seconds.',
      'Spacewalkers stay clipped to their spacecraft with tethers. NASA\'s small SAFER jetpack is only for emergencies, in case one comes loose.',
    ],
    sources: [SRC.sciamVacuum, SRC.safer],
    hint: 'Tear your suit, then get back inside fast.',
  },
  {
    id: 'space-drift', world: 'any', kind: 'death', terminal: true,
    title: 'Endless drift',
    blurb: 'You unclipped your tether and your jetpack ran dry.',
    timeline: [
      { t: 'Fuel empty', text: 'The jetpack sputters out. There is nothing to push against.' },
      { t: 'Minutes', text: 'With no air and no friction, nothing slows you down. You drift away at exactly the same speed.' },
      { t: '~8 hours', text: 'Your ship is a speck. A spacesuit carries about 8 hours of oxygen.' },
    ],
    facts: [
      "Spacewalkers wear a small emergency jetpack, NASA's SAFER, in case they ever come untethered. Its fuel is limited, about enough to change speed by 3 m/s.",
      'In 1984 Bruce McCandless made the first untethered spacewalk, flying about 98 m from the Space Shuttle with a jetpack.',
      'A modern spacewalking suit has about 8 hours of life support.',
    ],
    sources: [SRC.safer, SRC.saferWiki, SRC.mccandless, SRC.emu],
    hint: 'Unclip your tether and use up all your jetpack fuel.',
  },
  // ---------- The Moon ----------
  {
    id: 'moon-one-small-step', world: 'moon', kind: 'survival', terminal: false,
    title: 'One small step',
    blurb: 'You landed on the Moon on rocket power alone.',
    timeline: [
      { t: 'Touchdown', text: 'The engine cuts out and the dust settles. There is no wind to blow it around.' },
      { t: 'First step', text: 'You weigh about a sixth of what you weigh on Earth.' },
    ],
    facts: [
      'Twelve astronauts walked on the Moon, in six Apollo landings between 1969 and 1972.',
      "The Moon's gravity is 1.62 m/s², about one-sixth of Earth's.",
    ],
    sources: [SRC.moonwalkers, SRC.moonFacts],
    hint: 'Land on the Moon in one piece.',
  },
  {
    id: 'moon-parachute', world: 'moon', kind: 'death', terminal: true,
    title: 'Parachute to nowhere',
    blurb: 'You opened a parachute where there is no air to fill it.',
    timeline: [
      { t: 'Chute out', text: 'The parachute unfolds… and just hangs there, limp.' },
      { t: 'Falling', text: 'With no air, nothing slows you down except rockets.' },
      { t: 'Impact', text: 'You hit the ground far too fast.' },
    ],
    facts: [
      'The Moon has almost no atmosphere, so there is nothing for a parachute to push against.',
      'That is why Moon landers slow down with rocket engines, all the way to the ground.',
    ],
    sources: [SRC.nasaMoon, SRC.moonFacts],
    hint: 'Try the parachute on the Moon.',
  },
  {
    id: 'moon-crash', world: 'moon', kind: 'death', terminal: true,
    title: 'Hard landing',
    blurb: 'You reached the ground too fast. On the Moon, only rockets can slow you down.',
    timeline: [
      { t: 'Descent', text: 'With no air, you are falling as fast as gravity can make you.' },
      { t: 'Too late', text: 'The rockets cannot stop you in the height you have left.' },
      { t: 'Impact', text: 'You hit the ground too fast.' },
    ],
    facts: [
      "In 2023 Japan's Hakuto-R lander crashed after its software got confused by a crater rim. It thought it had landed while still about 5 km up.",
      'It kept descending slowly until its fuel ran out, then fell the rest of the way.',
    ],
    sources: [SRC.hakuto, SRC.hakutoUT],
    hint: 'Fire the rockets too late on the Moon.',
  },
  {
    id: 'moon-jump', world: 'moon', kind: 'discovery', terminal: false,
    title: 'Six times higher',
    blurb: 'On the Moon, the same jump goes about six times as high.',
    timeline: [
      { t: 'Jump', text: 'You push off as you would on Earth, and keep going up.' },
      { t: 'Landing', text: 'You float back down slowly. The jump lasts about six times as long.' },
    ],
    facts: [
      "The Moon's gravity is 1.62 m/s², about one-sixth of Earth's, so the same push carries you about six times as high and keeps you up about six times as long.",
    ],
    sources: [SRC.moonFacts],
    hint: 'Jump on the Moon.',
  },
  {
    id: 'moon-dust', world: 'moon', kind: 'discovery', terminal: false,
    title: 'Sharp and sticky',
    blurb: 'Moon dust gets everywhere, and it is not soft.',
    timeline: [
      { t: 'Walking', text: 'Every step kicks up grey dust that clings to your suit.' },
      { t: 'Back inside', text: 'Apollo astronauts said it smelled like spent gunpowder.' },
    ],
    facts: [
      'Lunar dust is sharp and sticky. On Apollo missions it wore through layers of the astronauts\' boots and damaged the seals on sample containers.',
      'Apollo crews who brought it into the cabin said it smelled like spent gunpowder. Nobody is sure why.',
    ],
    sources: [SRC.regolith, SRC.moonSmell],
    hint: 'Go for a long walk on the Moon.',
  },
  {
    id: 'moon-shadow-crater', world: 'moon', kind: 'death', terminal: true,
    title: 'The coldest place',
    blurb: 'You walked into a crater the Sun never reaches.',
    timeline: [
      { t: '0 min', text: 'You step out of the sunlight onto a crater floor that never sees the Sun.' },
      { t: 'Minutes', text: 'The ground here can be as cold as −248 °C. Your boots pull the heat out of you.' },
      { t: 'Later', text: 'Your suit heaters run flat out until the battery cannot keep up. The cold gets in.' },
    ],
    facts: [
      "Some craters near the Moon's poles are in permanent shadow and can be as cold as −248 °C.",
      'The new Moon suits for NASA\'s Artemis missions are being designed to survive these craters for at least two hours.',
    ],
    sources: [SRC.jplPsr, SRC.axemu],
    hint: 'Explore the dark crater on the Moon.',
  },
  {
    id: 'moon-helmet-off', world: 'moon', kind: 'death', terminal: true,
    title: 'Instant vacuum',
    blurb: 'You took your helmet off on the Moon.',
    timeline: [
      { t: '0 s', text: 'The air in your suit rushes out. There is no air outside at all.' },
      { t: '~5 s', text: 'Moisture on your tongue and eyes starts to boil away.' },
      { t: '~10–15 s', text: 'No oxygen is reaching your brain. You black out.' },
      { t: '~1–2 min', text: 'Your body swells as water in it turns to vapour. After about 90 seconds, help would come too late.' },
    ],
    facts: [
      'The Moon has almost no atmosphere: its surface is about as empty as outer space.',
      'In a 1966 NASA vacuum-chamber accident, a technician blacked out after about 12–15 seconds, and survived because the chamber was repressurized quickly.',
    ],
    sources: [SRC.nasaMoon, SRC.sciamVacuum],
    hint: 'What happens if you take your helmet off on the Moon?',
  },
];

const BY_ID = new Map(FATES.map((f) => [f.id, f]));

export function getFate(id: string): FateDef {
  const f = BY_ID.get(id);
  if (!f) throw new Error(`Unknown fate: ${id}`);
  return f;
}
