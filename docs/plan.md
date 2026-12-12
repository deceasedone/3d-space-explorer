# Planet Fates: build plan

*Working title. A short 3D browser game where an astronaut tries to reach other worlds, and the player finds out what would really happen to them.*

Status: **Phase 2 (the Moon) built and tested.** Waiting for review before the next world.
Folder: `Portfolio/planet-fates/`. The portfolio site in `Portfolio/site/` is not touched.

---

## 1. What it is, and why

- **The idea.** You play an astronaut on a ship that can reach any world in the solar system. Pick a world, pick how you go down (capsule, parachute, balloon, wings, nothing at all), then try to land and step outside. Something happens. Usually it kills you. Then a short card explains what happened, second by second, and why it's true.
- **Why.** People don't know how different the planets are. On Mars your spit boils at body temperature. On Venus a parachute works almost too well. On Titan you could fly by flapping wings. The game teaches this through choices and consequences instead of a lecture.
- **How long.** One run takes 1 to 3 minutes. Finding every fate takes about 20 to 30 minutes. It's meant to be short.
- **The hook.** A fate collection ("17 of 45 fates found") and a clone counter ("Astronaut #018 reporting for duty") make you want to try "what if I do it differently?"

### Goals
1. Every outcome is grounded in real science, with a source behind every fact card.
2. Choices actually matter: the same action plays out differently on each world, driven by real gravity, pressure, temperature and air density numbers.
3. A short session you can finish. You leave knowing 5 to 10 surprising, true things.
4. Runs in any modern browser with no install. Fast to load.

### Non-goals
- A realistic flight simulator or orbital-mechanics game (no Kerbal-style building).
- Open-world exploration, crafting or base building.
- Accurate scale. Distances and sizes are squashed so the game is playable.

### Anti-goals (would make it a failure even if it works)
- **Gore.** Deaths are shown through the suit and HUD (alarms, frost, a cracked visor, a fade-out), never through injury.
- **Made-up "facts."** If something can't be sourced, it gets cut or labelled as a guess ("scientists think…").
- **Lecturing.** No text wall before you get to play. Facts come *after* the consequence, when you're curious.

---

## 2. The game loop

```
 ┌──────────┐   ┌───────────┐   ┌─────────┐   ┌─────────┐   ┌──────────┐   ┌────────────┐
 │  SHIP /  │──▶│  MISSION  │──▶│  ORBIT  │──▶│  ENTRY  │──▶│ DESCENT  │──▶│  SURFACE   │
 │  ORRERY  │   │  BRIEFING │   │  & EVA  │   │         │   │          │   │            │
 └──────────┘   └───────────┘   └─────────┘   └─────────┘   └──────────┘   └────────────┘
      ▲                              │             │              │               │
      │                              └─────────────┴──────┬───────┴───────────────┘
      │                                                   ▼
      │                                          ┌─────────────────┐
      └──────────────── new clone ◀──────────────│   FATE CARD     │
                                                 │ timeline + facts│
                                                 └─────────────────┘
```

A fate can happen at **any** stage: a suit breach during a spacewalk, burning up on entry, crashing on descent, or something on the surface.

### 2.1 Stages in detail

| Stage | What you see and do | Choices that matter |
|---|---|---|
| **Ship / Orrery** | A 3D view of the solar system (squashed scale). Planets orbit slowly. Click one to select it. The fate counter and clone number are shown. | Where to go |
| **Mission briefing** | A card for the chosen world: gravity, temperature, pressure, what the air is made of, whether there is any ground, and a danger rating. | Descent method: capsule with heat shield / suit only / balloon / wings (where they make sense) |
| **Orbit & EVA** | Third person: the astronaut floats outside the ship with a jetpack and the planet fills the sky. A radiation counter ticks near Jupiter. | Spacewalk with or without a tether, flying closer, going through Saturn's rings |
| **Entry** | A capsule mini-game. Keep the nose inside a narrow "entry corridor" while plasma builds up. Heat and g-force gauges climb. | Entry angle: too steep means overheating or crushing g-forces, too shallow means skipping off back into space |
| **Descent** | Altitude tape and speed readout. Fire parachute, rockets, balloon or wings at the right moment. On gas giants there is no ground: a pressure gauge climbs as you sink. | When and what to deploy |
| **Surface** | Walk a small 3D patch of terrain made for each world. The suit HUD shows oxygen, temperature, pressure seal and radiation dose. Interactive spots and hazards on a timer. | Take the helmet off, jump, wait for night, dig the soil, walk into shadow or sunlight, leave the balloon, swim |
| **Fate card** | The scene freezes. A title ("Fate #12: Boiling at body temperature"), a second-by-second timeline, 1 to 3 real facts with sources, and a "fates found" counter. | Try another choice / back to the ship |

### 2.2 Three kinds of fate
- 💀 **Death:** most of them. Each shown in a gentle, readable way.
- ✅ **Survival:** a few real ones (Moon walk, Mars landing done right, Venus cloud balloon, Titan flight, coming home to Earth). These feel like wins.
- 🔭 **Discovery:** harmless but surprising (Mars sunsets are blue, Venus's day is longer than its year, you can jump six times higher on the Moon). These reward exploring.

### 2.3 How deaths are shown (no gore)
| Cause | What the player sees |
|---|---|
| Vacuum or near-vacuum | Breath alarm, sound goes muffled, vision narrows, heartbeat, fade to black around 15 seconds |
| Heat | Suit temperature on the HUD shoots up, visor turns orange, white-out |
| Cold | Frost creeps across the visor from the edges, colours drain away |
| Crushing pressure | Visor cracks, the screen squeezes in, black |
| Radiation | **Nothing visible happens.** Only the dosimeter clicking faster. That's the point of the scene. |
| Burning up on entry | An outside camera shows the capsule as a shooting star, then cuts |
| Impact | Ground rushes up, cut to black, a thud |

---

## 3. Worlds and fates (the content)

Researched online. Numbers below come from NASA, ESA, JPL, the Planetary Society and Wikipedia's mission records (sources in section 9). Phase 0 checked every fact. Status and sources for each fate are in `docs/fates.md`.

### Anywhere in space
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| U1 | Suit tears during a spacewalk, no help | **The 15-second clock**: about 10 to 15 s of useful consciousness, then you black out. Body fluids start to vaporize and tissue swells (ebullism). | 💀 | A 1966 NASA test accident: the technician blacked out at about 12 to 15 s |
| U2 | Suit tears, crewmate gets you back inside fast | **Saved at 90 seconds**: you survive | ✅ | NASA data: survival was the rule when pressure was restored within about 90 s |
| U3 | Spacewalk without a tether, jetpack runs dry | **Endless drift**: nothing slows you down, and you drift until your oxygen runs out | 💀 | No friction in space |

### Entry (any world with air)
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| E1 | Entry angle too steep | **Shooting star**: too much heat and too many g, the capsule breaks up | 💀 | ESA: too steep means overheating and break-up |
| E2 | Entry angle too shallow | **Skipping stone**: you bounce off the atmosphere back into space | 💀 | ESA and NASA: the "skip-out" boundary |
| E3 | Jump from orbit in just a suit | **No heat shield**: orbital speed turns air friction into a fireball | 💀 | Record skydives started near standstill, not at orbital speed |

### The Moon
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| M1 | Rocket landing done right, walk around | **One small step**: you survive and bounce around at 1/6 g | ✅ | Apollo |
| M2 | Choose a parachute | **Parachute to nowhere**: there's no air, so it never opens. You crash. | 💀 | No atmosphere |
| M3 | Big jump | **Six times higher**: low gravity | 🔭 | 1/6 g |
| M4 | Pick up the dust | **Sharp and sticky**: lunar dust wore through suit boots and seals | 🔭 | NASA: Apollo dust hazards |
| M5 | Walk into a permanently shadowed crater | **The coldest place**: the suit heater can't keep up | 💀 | About −248 °C in Hermite Crater (LRO Diviner) |

### Mercury
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| ME1 | Land on the day side | **Solar oven**: 430 °C, the suit's cooling fails | 💀 | NASA: up to 430 °C by day |
| ME2 | Land on the night side | **Deep freeze**: −180 °C | 💀 | NASA: down to −180 °C by night |
| ME3 | Land on the day/night line and keep walking | **Chasing the dawn**: the line moves slowly enough to walk along it | ✅ | About 3.6 km/h at the equator, our own calculation from NASA's 176-day solar day |
| ME4 | Choose a parachute | Parachute to nowhere (same as M2) | 💀 | No atmosphere. MESSENGER ended by crashing into Mercury in 2015. |

### Venus
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| V1 | Parachute all the way to the ground | **Pressure cooker**: 92 bar (like being 1 km under the sea) and 465 °C | 💀 | Venera 13 lasted 127 minutes on the surface, the record |
| V2 | Stop at about 50 to 55 km in a balloon | **Cloud city**: Earth-like pressure and temperature. Breathable air floats on Venus. | ✅ | Planetary Society, scienceblog |
| V3 | Leave the balloon without an acid-proof suit | **Acid clouds**: sulfuric acid droplets eat through the suit | 💀 | Sulfuric acid cloud deck at 45 to 70 km |
| V4 | Watch the parachute drop | **Floating down**: the air is so thick you drift down slowly | 🔭 | Thick air (backed by the descent physics in section 5) |
| V5 | Wait for sunrise | **The longest day**: a Venus day (243 Earth days) is longer than its year (225) | 🔭 | NASA |

### Earth (home, the "good ending")
| # | Trigger | Fate | Kind |
|---|---|---|---|
| EA1 | Right entry angle, parachutes, splashdown | **Welcome home** | ✅ |
| EA2 / EA3 | Shared entry fates E1 to E3 | | 💀 |

### Mars
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| MA1 | Heat shield and parachute but no rockets | **Seven minutes of terror**: the air is too thin for a parachute alone, and you hit the ground too fast | 💀 | ESA's Schiaparelli lander crashed in 2016 after its thrusters shut off too early |
| MA2 | Full sequence done right: shield, chute, rockets | **Touchdown**: you survive at 0.38 g | ✅ | NASA EDL |
| MA3 | Take the helmet off | **Boiling at body temperature**: 6 mbar is far below the 63 mbar limit where body fluids boil. You black out in about 15 s. | 💀 | NASA fact sheet and the Armstrong limit |
| MA4 | Camp on solar power, a dust storm comes | **Lights out**: storms can cover the planet for months | 💀 | NASA. Opportunity rover lost in the 2018 storm. |
| MA5 | Grow food in raw Martian soil | **Toxic garden**: the soil is about 0.5–1% perchlorate, which harms the thyroid. Slow, not instant. | 🔭 | Phoenix lander (2008), confirmed by Curiosity |
| MA6 | Stay a long time without shielding | **The slow dose**: radiation adds up over months, not seconds | 🔭 | Curiosity RAD: about 0.67 mSv per day. A full Mars mission comes to about 1 sievert. |
| MA7 | Watch the sunset | **Blue sunset**: Martian sunsets are blue | 🔭 | Curiosity filmed one on 15 April 2015 |

### Jupiter
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| J1 | Fly in close for a look | **Fried**: the strongest radiation belts in the solar system | 💀 | Galileo probe found a belt about 10x Earth's Van Allen belts |
| J2 | Enter the atmosphere | **230 g**: entry is so violent no human could survive the braking | 💀 | Galileo probe: 106,000 mph, up to 230 g |
| J3 | (Magic indestructible suit) keep falling | **There is no ground**: ammonia clouds, lightning, 2.5x your weight, pressure keeps rising | 💀 | Galileo probe went silent after about 58 minutes, about 200 km down |
| J4 | Steer into the Great Red Spot | **Into the eye**: a storm wider than Earth | 🔭/💀 | NASA |

### Saturn
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| S1 | Fly through the gap in the rings | **Threading the needle**: survive | ✅ | Cassini's Grand Finale dives through the gap |
| S2 | Fly through the rings themselves | **Ring strike**: ice chunks from dust to house-sized | 💀 | Planetary Society |
| S3 | Sink into Saturn | **Grand finale**: freeze, then heat up, then crushed. No surface. | 💀 | Cassini burned up in Saturn's atmosphere in 2017 |

### Titan (Saturn's moon): the most "human-friendly" alien world
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| T1 | Parachute down | **Soft landing**: thick air, slow descent | ✅ | ESA Huygens probe landed in 2005 |
| T2 | Take the suit off | **No pressure, all cold**: the pressure is fine, but −179 °C and no oxygen kill you | 💀 | Planetary Society |
| T3 | Strap on wings and run | **Human flight**: thick air and low gravity mean you can actually fly | ✅ | Physics papers, Planetary Society |
| T4 | Swim in a methane lake | **Sinking swimmer**: liquid methane is very cold and gives little buoyancy | 💀 | Liquid methane is about 45% as dense as water, so you sink |

### Europa (Jupiter's moon)
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| EU1 | Stand on the surface | **The invisible killer**: a deadly radiation dose in about a day | 💀 | Intense radiation. The often-quoted 5.4 Sv per day is a secondary-source estimate, so the in-game wording stays cautious. |
| EU2 | Drill into the ice | **An ocean underneath**: salty water under the ice shell | 🔭 | NASA |

### Uranus and Neptune (ice giants)
| # | Trigger | Fate | Kind | Real anchor |
|---|---|---|---|---|
| UR1 | Fall into Uranus | **The coldest fall**: the coldest atmosphere of any planet, no surface | 💀 | 49 K (−224 °C), Voyager 2, 1986 |
| UR2 | Park over a pole | **42-year day**: Uranus is tipped on its side | 🔭 | NASA |
| N1 | Fall into Neptune | **Supersonic storm**: the fastest winds in the solar system | 💀 | NASA JPL "extreme facts": up to about 1,600 mph |
| N2 | Fall deeper | **Diamond rain**: lab experiments suggest diamonds form deep inside | 🔭 | Lab experiments (Eos, Smithsonian) |

### Bonus (Phase 3 stretch)
- **The Sun**: "You don't get close." Parker Solar Probe fact. An Easter egg.
- **Pluto**: −230 °C, nitrogen glaciers.
- **Io**: volcanoes plus even worse radiation than Europa.

**Total: about 45 fates.** The table gets finalized and fact-checked in Phase 0.

---

## 4. Look and feel

- **Visual style (my call, you can change it).** Stylized and clean, semi-realistic planets: procedurally generated surfaces and glowing atmospheres instead of photos. This avoids licence problems, keeps the download small, and lets each world have its own mood:
  - Mars: rust dust, pink-butterscotch sky, blue sunset.
  - Venus: orange-brown haze, dim diffuse light, no shadows.
  - Moon: harsh black sky, grey craters, hard shadows.
  - Titan: thick orange smog, dark methane lakes.
  - Gas giants: swirling cloud bands, lightning flashes in the dark below.
- **The astronaut.** Built in code (white suit, gold visor, backpack), so no outside 3D assets are needed. It shows in third person during spacewalks and on the surface.
- **HUD.** A minimal suit display in the corners: O₂, suit temperature, pressure seal, radiation, altitude/speed during descent. Alarms are colour plus sound plus text, so the game works for colour-blind players.
- **Sound.** Generated in the browser: breathing, heartbeat, wind (the sound changes with how thick the air is), entry rumble, alarms, the dosimeter click. Calm ambient music on the ship.
- **Tone.** Curious and lightly darkly funny, like a good science explainer channel. The fate titles carry the humour. The explanation stays factual.

---

## 5. How it's built (technical)

### Approaches considered
| Approach | Good | Bad |
|---|---|---|
| **A. Vite + TypeScript + Three.js** *(recommended)* | Fast development, clean code structure as the content grows to about 45 fates, builds to plain static files that host anywhere | Needs Node to build (you already have it for the portfolio) |
| B. One HTML file + Three.js from a CDN | No build step at all | Turns into one huge, messy file once there are 10 worlds and 45 fates |
| C. React Three Fiber in Next.js | Could plug straight into the portfolio later | You said to keep the portfolio out of this, and it adds React overhead to a game that doesn't need it |

**Pick: A.** It stays a standalone folder. Later it can be linked from the portfolio as a project, but only if you want that.

### Folder layout
```
planet-fates/
  index.html
  package.json, vite.config.ts, tsconfig.json
  src/
    main.ts
    core/      state machine, input, audio, save (localStorage), clock
    scenes/    Ship, Briefing, Orbit, Entry, Descent, Surface, Fate
    world/     planet renderer, atmosphere shader, terrain generator, sky, weather
    actors/    astronaut, capsule, parachute, balloon, wings
    ui/        HUD, briefing card, fate card, fate collection, menus
    data/
      worlds.ts   real physical numbers per world (+ source links)
      fates.ts    every fate: trigger, timeline, facts, sources
    physics/   simple atmosphere model, descent and entry maths
  docs/
    plan.md    (this file)
    fates.md   content bible: every fate, fact-checked, with sources
  public/      fonts, any static assets
```

### Real numbers drive the outcomes
Fates aren't just scripted. A small physics model uses the real numbers for each world: gravity, surface pressure, air density, scale height and temperature. That's why **the same parachute** gives different results. Illustrative numbers for a 100 kg astronaut under a large parachute:

| World | Air density near the ground | Landing speed with the same parachute | Result |
|---|---|---|---|
| Earth | 1.2 kg/m³ | about 5 m/s | Safe |
| Mars | 0.02 kg/m³ | about 20+ m/s | Crash: you need rockets too |
| Venus | about 65 kg/m³ | under 1 m/s | You float down… into a 465 °C oven |
| Titan | about 5 kg/m³ | under 1 m/s | Soft landing |

(Terminal velocity v = √(2mg / ρC<sub>d</sub>A). Final numbers get tuned in Phase 1.)

### Fate data format (example)
```ts
{
  id: 'mars-helmet-off',
  world: 'mars',
  kind: 'death',
  title: 'Boiling at body temperature',
  trigger: { stage: 'surface', action: 'remove-helmet' },
  timeline: [
    { t: '0 s',      text: 'Air rushes out of your lungs. The pressure here is less than 1% of Earth\'s.' },
    { t: '~5 s',     text: 'Moisture on your tongue and eyes starts to boil — at body temperature.' },
    { t: '~10–15 s', text: 'You black out.' },
    { t: '~90 s',    text: 'Past the point where getting back to pressure could save you.' },
  ],
  facts: ['Mars surface pressure averages about 6 mbar. Below about 63 mbar — the Armstrong limit — water boils at 37 °C.'],
  sources: [{ label: 'NASA Mars Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html' }],
}
```
Adding a new fate means adding data, not new code. That's what keeps about 45 fates manageable.

### Other technical calls
- **Rendering:** Three.js with bloom for glows, plasma and the sun. Shaders for planet surfaces and atmospheres. One reusable "atmosphere" shader with settings per world.
- **Saving:** fates found and the clone counter are kept in the browser (localStorage). No accounts, no server.
- **Controls:** mouse and keyboard first (WASD walk, mouse look, Space jump/thrust, E interact, clicks for choices). Touch controls in Phase 5.
- **Performance budget:** 60 fps on a normal laptop with integrated graphics. Initial download under about 10 MB. Fewer than about 150 draw calls per frame.
- **Hosting:** static build, deployable to GitHub Pages, Netlify or Vercel (when you're ready, with your OK).

---

## 6. Phases: one world at a time

Changed on 2026-12-11 at your request: **each phase is one world**, and work stops after every world for your review. Shared systems get built inside the first world that needs them.

| Phase | World | What's new beyond its fates | Status |
|---|---|---|---|
| 0 | (Fact check) | Content bible `docs/fates.md`, every fact sourced | ✅ Done |
| 1 | **Mars** | The whole game loop: ship view, briefing, entry steering, parachute and rockets, walkable surface, time skip, fate cards, clone counter, save, automated playtest. 11 fates. | ✅ Done |
| 2 | **The Moon** | No-air landing (parachutes fail), low-gravity bounce, spacewalk and suit-tear scenes (shared by every world), the **fate collection screen**. 7 Moon and 3 spacewalk fates. | ✅ Done, waiting for your review |
| 3 | Venus | Thick-air descent, the balloon "cloud city", surface heat and pressure effects | Suggested next |
| 4 | Mercury | Day-side and night-side extremes, walking with the dawn line | |
| 5 | Earth | The homecoming / good ending, splashdown | |
| 6 | Jupiter | "No ground" sinking descent, the radiation system | |
| 7 | Europa | Radiation on the ice, drilling to the ocean | |
| 8 | Saturn | Flying through the rings (and the gap) | |
| 9 | Titan | Wing flight over methane lakes | |
| 10 | Uranus | Ice-giant fall, the 42-year day | |
| 11 | Neptune | Supersonic storm fall, diamond rain | |
| 12 | Polish and release | Sound and music pass, phones and touch, performance on low-end devices, final fact check, public link | |

The order can change. Tell me which world you want next.

Each world's phase ends with: its fates fact-checked, playable start to finish, every fate reached by the automated playtest (`npm run playtest`), and screenshots for you to review.

## 7. My calls (correct any of these)
1. **Audience:** general audience (teens and up). Light dark humour, no gore. A "gentle mode" setting for younger players.
2. **Scope:** all 8 planets plus the Moon, Titan and Europa. The Sun, Pluto and Io are stretch goals.
3. **Look:** stylized semi-realistic and fully procedural (no photo textures, no outside 3D models).
4. **Platform:** desktop browser first, phone support in Phase 5.
5. **Language:** English only.
6. **Start with Mars**, because it has the most well-known and varied fates, and it tests every stage of the loop.

## 8. Risks and how I'll handle them
| Risk | Plan |
|---|---|
| Science errors | Phase 0 fact check. Every card links a source. "Scientists think" wording for open questions. |
| Too many fates to build | The data-driven fate system means new fates are mostly content. Phases cut cleanly, so Phase 2 alone is already a complete game. |
| Game feels like a quiz with 3D decoration | Each stage has a hands-on bit (steer the entry, time the parachute, walk, fly), and outcomes come from physics, not just menu picks |
| Slow on weak laptops or phones | Performance budget from Phase 1, procedural assets (small download), quality settings |
| Grim subject | No gore, clone humour, survival fates and discoveries mixed in, gentle mode |

## 9. Research sources used so far
- [The Planetary Society: what would it be like to stand on Venus?](https://www.planetary.org/articles/what-would-it-be-like-to-stand-on-the-surface-of-venus)
- [Guinness World Records: longest time survived on Venus by a spacecraft](https://guinnessworldrecords.com/world-records/78367-longest-time-survived-on-venus-by-a-spacecraft)
- [NSSDC: Venera 13 lander](https://nssdc.gsfc.nasa.gov/imgcat/html/object_page/v13_yg06847.html)
- [Space.com: living on Venus](https://www.space.com/26966-living-on-venus-conditions-infographic.html)
- [Scientific American: survival in space unprotected is possible, briefly](https://scientificamerican.com/article/survival-in-space-unprotected-possible)
- [Wikipedia: Ebullism](https://www.Wikipedia.org/wiki/Ebullism) · [Armstrong limit](https://Www.Wikipedia.org/wiki/Armstrong_line)
- [Live Science: the human body in the vacuum of space](https://www.livescience.com/human-body-no-spacesuit)
- [NASA JPL: Galileo probe findings](https://www.jpl.nasa.gov/news/galileo-probe-suggests-planetary-science-reappraisal/) · [NASA: Galileo probe in depth](https://solarsystem.nasa.gov/missions/galileo-probe/in-depth)
- [The Planetary Society: standing on Titan](https://www.planetary.org/articles/what-would-it-be-like-to-stand-on-the-surface-of-titan) · [Smithsonian: Titan's air](https://www.smithsonianmag.com/space/titan-air-29502/)
- [ESA: the hazards of landing on Mars](https://exploration.esa.int/web/mars/-/58307-the-hazards-of-landing-on-mars)
- [Eos: diamonds really do rain on Neptune](https://eos.org/articles/diamonds-really-do-rain-on-neptune-experiments-conclude) · [Smithsonian: raining diamonds inside Neptune and Uranus](https://www.smithsonianmag.com/smart-news/its-raining-diamonds-inside-neptune-and-uranus-180964589/)
- [NASA: Mercury facts](https://science.nasa.gov/mercury/facts) · [ESA: Meet Mercury](https://www.esa.int/Science_Exploration/Space_Science/BepiColombo/Meet_Mercury)
- [NASA: hazards caused by lunar regolith](https://science.nasa.gov/biological-physical/what-hazards-are-caused-by-lunar-regolith)
- [NASA JPL: radiation maps of Europa](https://www.jpl.nasa.gov/news/radiation-maps-of-jupiters-moon-europa-key-to-future-missions/)
- [NASA JPL edu: from the outside in (Saturn)](https://www.jpl.nasa.gov/edu/pdfs/jss_minibook_from-the-outside-in.pdf) · [Caltech Cool Cosmos: if I stood on Saturn would I sink?](https://coolcosmos.ipac.caltech.edu/ask/118-If-I-stood-on-Saturn-would-I-sink-) · [The Planetary Society: flying through Saturn's rings](https://www.planetary.org/articles/what-would-it-be-like-to-fly-through-saturns-rings)
- [NSSDC: Mars fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html) · [NASA: Mars facts](https://science.nasa.gov/mars/facts/) · [NASA JPL: extreme space facts poster](https://www.jpl.nasa.gov/edu/pdfs/ss_extreme_poster.pdf)
