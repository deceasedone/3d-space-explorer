# Fates: content bible

The full list of fates and the fact behind each one. **The exact in-game text for Phase 1 lives in `src/data/fates.ts`**, which is the single source of truth. This file tracks the list, the status of every fact, and its sources.

Status: ✅ verified · ✏️ reworded to match the sources · 🔁 recheck when that world is built · ❌ cut

## Phase 1 (built now)

| id | World | Kind | Title | Truth it rests on | Status | Sources |
|---|---|---|---|---|---|---|
| `entry-too-steep` | any | death | Shooting star | Too steep means overheating and braking forces strong enough to break the craft up. Perseverance hit Mars at about 19,500 km/h and its heat shield passed 1,260 °C. | ✅ | [ESA](https://exploration.esa.int/web/mars/-/58307-the-hazards-of-landing-on-mars), [JPL](https://www.jpl.nasa.gov/videos/7-minutes-to-mars-nasas-perseverance-rover-attempts-most-dangerous-landing-yet/) |
| `entry-too-shallow` | any | death | Skipping stone | Too shallow and a craft can skip off the atmosphere and miss the planet altogether | ✅ | [ESA](https://exploration.esa.int/web/mars/-/58307-the-hazards-of-landing-on-mars) |
| `entry-suit-only` | any | death | No heat shield | Entry speeds create extreme heat, and only a heat shield survives it | ✅ | [JPL](https://www.jpl.nasa.gov/videos/7-minutes-to-mars-nasas-perseverance-rover-attempts-most-dangerous-landing-yet/) |
| `mars-chute-only` | Mars | death | Seven minutes of terror | Under its parachute Perseverance was still falling at about 320 km/h (200 mph), so rockets did the rest. Air pressure is about 6 mbar (<1% of Earth's). | ✅ | [JPL](https://www.jpl.nasa.gov/videos/7-minutes-to-mars-nasas-perseverance-rover-attempts-most-dangerous-landing-yet/), [NSSDC](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) |
| `mars-cutoff-early` | Mars | death | Cut off too soon | Schiaparelli (ESA, 19 Oct 2016): a sensor glitch made it drop its parachute and stop its engines early. It fell from about 3.7 km and hit at about 540 km/h. | ✅ | [ESA](https://www.esa.int/Enabling_Support/Operations/Schiaparelli_landing_investigation_completed), [Space.com](https://www.space.com/37015-schiaparelli-mars-lander-crash-investigation-complete.html) |
| `mars-touchdown` | Mars | survival | Touchdown | Gravity is 3.71 m/s² (0.38 g). Perseverance's rockets slowed it to under about 3 km/h before touchdown. | ✅ | [NSSDC](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html), [JPL](https://www.jpl.nasa.gov/videos/7-minutes-to-mars-nasas-perseverance-rover-attempts-most-dangerous-landing-yet/) |
| `mars-helmet-off` | Mars | death | Boiling at body temperature | 6.36 mbar mean pressure, below the 63 mbar Armstrong limit. 95% CO₂. Useful consciousness is about 10–15 s. Survival was the rule if pressure came back within about 90 s. | ✅ | [NSSDC](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html), [Wikipedia: Armstrong limit](https://en.wikipedia.org/wiki/Armstrong_limit), [Scientific American](https://www.scientificamerican.com/article/survival-in-space-unprotected-possible/) |
| `mars-dust-storm` | Mars | death | Lights out | Storms can cover the planet and take months to settle. The 2018 global storm blocked the sun for four months, and Opportunity's last contact was 10 June 2018. | ✅ | [NASA Mars facts](https://science.nasa.gov/mars/facts/), [NASA: Opportunity mission ends](https://science.nasa.gov/missions/mer/nasas-opportunity-rover-mission-on-mars-comes-to-end/) |
| `mars-blue-sunset` | Mars | discovery | Blue sunset | Fine dust lets blue light through a bit more efficiently and keeps it near the Sun's direction. Curiosity filmed one on 15 April 2015. | ✅ | [NASA](https://science.nasa.gov/resource/sunset-at-mars-gale-crater-curiosity/) |
| `mars-toxic-garden` | Mars | discovery | Toxic garden | Phoenix found perchlorate in 2008, and Curiosity confirmed it 5,700 km away. It's about 0.5–1% of the soil and interferes with thyroid hormones. **Not a quick death**, so it changed from a death to a non-terminal discovery. | ✏️ | [Scientific American](https://www.scientificamerican.com/article/perchlorate-life-mars-phoenix/), [Space.com](https://www.space.com/21554-mars-toxic-perchlorate-chemicals.html) |
| `mars-slow-dose` | Mars | discovery | The slow dose | Surface dose about 0.67 mSv/day (Curiosity RAD, Aug 2012–Jun 2013). A 180-day trip there, 500 days on the surface and a 180-day trip home comes to about 1 Sv. | ✅ | [SwRI](https://www.swri.org/press-release/swri-scientists-publish-first-radiation-measurements-surface-mars), [JPL](https://www.jpl.nasa.gov/images/pia17601-radiation-exposure-comparisons-with-mars-trip-calculation/) |

Game simplifications (said honestly in the help text, not hidden):
- Time is sped up during entry and descent, and the HUD shows `TIME ×N`.
- The entry "corridor" is a game version of the real one: steer to stay inside a band.
- The lander's mass and parachute size are made up but sensible. Air density and gravity are real.

## Phase 2 (built): the Moon and spacewalks

| id | World | Kind | Title | Truth it rests on | Status | Sources |
|---|---|---|---|---|---|---|
| `space-suit-tear` | any | death | The 15-second clock | Useful consciousness about 10–15 s (1966 NASA chamber accident). Survival was the rule within about 90 s. | ✅ | [Scientific American](https://www.scientificamerican.com/article/survival-in-space-unprotected-possible/), [Wikipedia: Ebullism](https://en.wikipedia.org/wiki/Ebullism) |
| `space-saved-90s` | any | survival | Saved at 90 seconds | Recompression within about 90 s. Spacewalkers stay tethered, and SAFER is for emergencies only. | ✅ | [Scientific American](https://www.scientificamerican.com/article/survival-in-space-unprotected-possible/), [NASA: A SAFER way](https://www.nasa.gov/image-article/a-safer-way/) |
| `space-drift` | any | death | Endless drift | No friction. SAFER fuel is limited (about 3 m/s of speed change). McCandless flew about 98 m untethered in 1984. Suit life support is about 8 h. | ✅ | [NASA](https://www.nasa.gov/image-article/a-safer-way/), [Wikipedia: SAFER](https://en.wikipedia.org/wiki/Simplified_Aid_For_EVA_Rescue), [Smithsonian](https://www.smithsonianmag.com/science-nature/the-inside-story-of-the-first-untethered-spacewalk-180984319/), [Wikipedia: EMU](https://en.wikipedia.org/wiki/Extravehicular_Mobility_Unit) |
| `moon-one-small-step` | Moon | survival | One small step | 12 moonwalkers in 6 Apollo landings, 1969–1972. Gravity 1.62 m/s². | ✅ | [Royal Museums Greenwich](https://www.rmg.co.uk/stories/space-astronomy/how-many-people-have-walked-on-moon), [NASA](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) |
| `moon-parachute` | Moon | death | Parachute to nowhere | Almost no atmosphere. The physics gives zero drag at zero density. | ✅ | [NASA Moon facts](https://science.nasa.gov/moon/facts/) |
| `moon-crash` | Moon | death | Hard landing | Hakuto-R (2023) thought it had landed about 5 km up, then ran out of fuel and fell. | ✅ (new) | [Engadget](https://www.engadget.com/japans-ispace-says-hakuto-r-crashed-because-it-got-confused-by-a-crater-rim-113115803.html), [Universe Today](https://www.universetoday.com/articles/hakuto-rs-software-got-confused-at-the-last-minute-causing-it-to-crash-into-the-moon) |
| `moon-jump` | Moon | discovery | Six times higher | Gravity is about 1/6 of Earth's, so the same push goes about 6× as high and lasts about 6× as long (physics). | ✅ | [NASA](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) |
| `moon-dust` | Moon | discovery | Sharp and sticky | Dust wore through boots and seals. Apollo crews said it smelled like spent gunpowder. | ✅ | [NASA](https://science.nasa.gov/biological-physical/what-hazards-are-caused-by-lunar-regolith/), [Smithsonian](https://www.smithsonianmag.com/smart-news/moon-smells-gunpowder-180952494/) |
| `moon-shadow-crater` | Moon | death | The coldest place | Permanently shadowed craters reach −248 °C. Artemis suits are designed to last at least 2 h there. In game, time runs ×300 inside the crater, so about 22 s ≈ 2 h. | ✅ | [NASA JPL](https://www.jpl.nasa.gov/news/nasa-tests-key-spacesuit-parts-inside-this-icy-chamber/), [Axiom Space](https://axiomspace.com/news/axemu-spacesuit-testing) |
| `moon-helmet-off` | Moon | death | Instant vacuum | Same vacuum physics as above. The Moon has almost no atmosphere. | ✅ (new) | [NASA Moon facts](https://science.nasa.gov/moon/facts/), [Scientific American](https://www.scientificamerican.com/article/survival-in-space-unprotected-possible/) |

Game simplifications: the landing site is "near the south pole" with the Sun about 7° up (plausible a few degrees from the pole). The spacewalk jetpack has more fuel than the real SAFER, so there is room to explore.

## Later phases (checked now, built later)

| id | World | Kind | Title | Truth | Status | Sources |
|---|---|---|---|---|---|---|
| `mercury-day` | Mercury | death | Solar oven | Up to 430 °C | ✅ | [NASA](https://science.nasa.gov/mercury/facts/) |
| `mercury-night` | Mercury | death | Deep freeze | Down to −180 °C | ✅ | [NASA](https://science.nasa.gov/mercury/facts/) |
| `mercury-parachute` | Mercury | death | Parachute to nowhere | No atmosphere, like the Moon | ✅ | (physics) |
| `mercury-dawn-walk` | Mercury | survival | Chasing the dawn | **Our own calculation**: the 176-day solar day means the dawn line moves about 3.6 km/h at the equator, a brisk walk. Labelled "worked out from NASA numbers". | ✏️ | [NASA](https://science.nasa.gov/mercury/facts/), [Wikipedia](https://en.wikipedia.org/wiki/Mercury_(planet)) |
| `venus-surface` | Venus | death | Pressure cooker | 92 bar, about 465 °C. Venera 13 lasted 127 min. | ✅ | [Planetary Society](https://www.planetary.org/articles/what-would-it-be-like-to-stand-on-the-surface-of-venus), [Guinness](https://www.guinnessworldrecords.com/world-records/78367-longest-time-survived-on-venus-by-a-spacecraft) |
| `venus-cloud-city` | Venus | survival | Cloud city | Earth-like pressure and temperature around 50 km | ✅ | same |
| `venus-acid` | Venus | death | Acid clouds | Sulfuric acid cloud deck at 45–70 km | ✅ | same |
| `venus-float-down` | Venus | discovery | Floating down | Thick air (from the descent physics) | ✅ | (physics) |
| `venus-longest-day` | Venus | discovery | The longest day | 243-day rotation vs 225-day year | ✅ | NASA |
| `earth-home` | Earth | survival | Welcome home | — | ✅ | — |
| `jupiter-radiation` | Jupiter | death | Fried | A belt about 10× Earth's Van Allen belts | ✅ | [JPL](https://www.jpl.nasa.gov/news/galileo-probe-suggests-planetary-science-reappraisal/) |
| `jupiter-230g` | Jupiter | death | 230 g | Galileo probe: 106,000 mph, up to 230 g | ✅ | same |
| `jupiter-no-ground` | Jupiter | death | There is no ground | The probe went silent about 58–61 min after entry, at about 22 atm | ✅ | same |
| `jupiter-red-spot` | Jupiter | discovery | Into the eye | A storm wider than Earth | 🔁 | NASA |
| `saturn-gap` / `saturn-ring-strike` / `saturn-finale` | Saturn | — | — | Cassini ring dives, ring particles, 2017 plunge | 🔁 | [Planetary Society](https://www.planetary.org/articles/what-would-it-be-like-to-fly-through-saturns-rings) |
| `titan-soft-landing` | Titan | survival | Soft landing | 1.5 bar, −179 °C. Huygens descent about 2.5 h (CNES: 2 h 32 min). | ✅ | [ESA](https://www.esa.int/Science_Exploration/Space_Science/Cassini-Huygens/Facts_about_Titan) |
| `titan-suit-off` | Titan | death | No pressure, all cold | Pressure fine, but −179 °C and no oxygen | ✅ | [Planetary Society](https://www.planetary.org/articles/what-would-it-be-like-to-stand-on-the-surface-of-titan) |
| `titan-flight` | Titan | survival | Human flight | Thick air and low gravity | ✅ | same |
| `titan-swim` | Titan | death | Sinking swimmer | Liquid methane is about 45% of water's density, so you sink. Low gravity doesn't change buoyancy. | ✅ | [Scientific American](https://www.scientificamerican.com/article/how-to-surf-on-saturns-moon-titan/) |
| `europa-radiation` | Europa | death | The invisible killer | Intense surface radiation. "About 5.4 Sv/day" is only in secondary sources, so the wording becomes "a dose that would make you seriously ill within a day (estimates vary)". | ✏️🔁 | [JPL](https://www.jpl.nasa.gov/news/radiation-maps-of-jupiters-moon-europa-key-to-future-missions/) |
| `europa-ocean` | Europa | discovery | An ocean underneath | Salty ocean under the ice | ✅ | NASA |
| `uranus-fall` | Uranus | death | The coldest fall | Coldest planetary atmosphere: **49 K (−224 °C)**, Voyager 2, 1986 | ✅ | [Guinness](https://www.guinnessworldrecords.com/world-records/600833-coldest-measured-atmospheric-temperature-on-a-planet) |
| `uranus-pole` | Uranus | discovery | 42-year day | Tilted 98° | ✅ | NASA |
| `neptune-fall` | Neptune | death | Supersonic storm | Fastest winds in the solar system, **over 2,000 km/h** (sources range up to about 2,575 km/h) | ✏️ | [JPL poster](https://www.jpl.nasa.gov/edu/pdfs/ss_extreme_poster.pdf) |
| `ice-giant-diamonds` | Uranus/Neptune | discovery | Diamond rain | Lab experiments suggest it happens | ✅ | [Eos](https://eos.org/articles/diamonds-really-do-rain-on-neptune-experiments-conclude) |
| `sun-too-close` / `pluto-*` / `io-*` | bonus | — | — | Stretch | 🔁 | — |
