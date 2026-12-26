# Simulations written anew for Sổ Toán

These stand in for old Java and Flash simulations of PhET (`PLAN-PHET.md`, part B). The code, drawings and words are our own: nothing is taken from PhET except the idea and the name of each topic. **They are not the same as the originals.** The table says, for each, what is there, what of the original is missing as far as we know it (the originals could not be run here), and what the model assumes.

- `kit.js`: page, controls, clock, graphs, handles, protocol. Every simulation uses it.
- `lib-*.js`: parts shared by a few simulations. The first line of a simulation names those it needs (`// uses: lib-…`).
- `<slug>.js`: one simulation. The model (`step`, `read`) knows nothing about the drawing.
- `../own-names.json`: what each is called in Vietnamese and English. The names are our own; the slugs stay as they are, because pictures in notebooks point to them.
- `cases/<slug>.cjs`: its checks. `models` holds the model against known formulas, `pages` tries the page, `looks` are the screenshots.

Build and check (`<out>` is a folder outside the project with a copy of `src/labs/frame.html`):

    node tools/phet/own.mjs <out>
    node tools/phet/own-cases.cjs <out> [--models | --look] [slug …]

Common to all: no recording and playing back of a run, no sounds, no typed formulas, one language (Vietnamese). Values that need a long run are kept in a snapshot to about 60 rows for each graph.

## B2: motion, forces, earth

| ID | Simulation | What is there | Missing from the original | Assumptions |
|---|---|---|---|---|
| J83 | the-ramp | Crate on a slope, pushed by hand or motor; forces, energy and work; two screens | Measuring tape, playback, the "cool ramp" button | Friction turns kinetic at once; the wall takes all energy of motion as heat |
| J20 | forces-1d | One line, push, friction, graphs of force, acceleration, speed, place | Editing the force graph, playback | As above |
| J105 | forces-and-motion | Four screens: start, friction, graphs, robot that moves things | Bouncing walls, playback | Friction coefficients constant |
| J104 | ramp-forces-and-motion | The same four screens on a slope | Bouncing walls, playback | Friction coefficients constant |
| J22 | glaciers | Ice in a valley, climate, length and thickness in time; two screens | Drill, GPS and the other instruments, zoom | One dimension, shallow ice, Glen's law n = 3 with sliding, simple line of balance |
| J26 | balloons-and-buoyancy | Hot air balloon, rigid sphere, helium balloon; density inside and outside | Collisions of single molecules, pump for single particles | Forces from the ideal gas law; dots only illustrate |
| J78 | ladybug-motion-2d | Ladybug on five paths or by hand, vectors of speed and acceleration | Playback, remote control by vectors as in the original | By hand it follows as if on a damped spring |
| J31 | motion-2d | Point moved by hand or on paths, both vectors | Playback | As above |
| F66 | lunar-lander | Landing with thrust and turning, fuel, judging the landing; an autopilot as an example | Sounds, several maps | A made-up lander: 30 kN of thrust, 5000 kg empty, 600 kg of fuel, Moon 1,62 m/s², no air |
| J29 | maze-game | Four levels steered by place, speed or acceleration | Other levels of the original | Walls stop the ball |
| J32 | moving-man | Place, speed, acceleration with graphs and vectors, looking back along the run | Typing a function x(t) | One dimension |
| F136 | normal-modes | Up to ten masses in a row or six by six in a plane, amplitude of each mode | Phases in two dimensions | Small swings, equal masses and springs |
| J143 | plate-tectonics | Properties of crust pieces; meeting, parting and sliding plates | Drill and instruments, melting shown in detail | A scheme by rules, not a computed mantle |
| F117 | resonance | Several masses on one driver, automatic sweep of frequency; two screens | Ruler | Linear springs and damping |
| J46 | rotation | Two beetles on a disc, angle, speed, acceleration, graphs | x–y graphs; beetles do not slip off | Rigid disc |
| J45 | torque | Three screens: torque, moment of inertia, angular momentum, with brake | Screen of introduction | Rigid disc, constant brake |

J52 and J137 are not here: PhET's public source has an HTML5 version of each, packed like the others.

## B3: electricity, atoms, waves

| ID | Simulation | What is there | Missing from the original | Assumptions |
|---|---|---|---|---|
| J2 | battery-resistor-circuit | Battery, resistor, moving electrons, heat; two noted levels side by side | Choice of the inner view of the battery | Ohm's law; heating and cooling with one time constant, numbers chosen for the eye |
| J3 | battery-voltage | Charges carried from end to end, voltmeter, potential along the battery | Several batteries | 1,5 V for six pairs parted; potential even at the ends |
| J10 | conductivity | Metal, insulator, photoconductor with circuit, bands and lamp; two noted materials | – | Gaps 0, 5 and 1,8 eV; scale of the current chosen |
| J11 | discharge-lamps | Hydrogen, sodium, mercury, neon with levels and spectrum; one or many atoms | Atom made by the user, heated cathode | Main levels only; electrons lift only atoms at rest; time stretched |
| J14 | electric-hockey | Charges placed and dragged, field, four levels with obstacles, tries and goals counted | Tracing of earlier shots | Coulomb's law, softened very near a charge |
| J28 | lasers | One atom, or fifty between mirrors; two or three levels, pump, mirrors, populations | Beam as a steady wave picture | Photons as particles; times and speed of light changed to be seen |
| J30 | microwaves | One or many water molecules in a field, thermometer, molecules without poles | Coffee cup, molecules changing places | Turning molecules with drag and heat noise; scale of time and heat chosen |
| J33 | mri | Resonance of four nuclei; scan of a fruit or jelly column by column | Head and tumour (left out on purpose) | Difference of levels and width of resonance hugely enlarged; blur and noise by simple rules. Not for medical pictures |
| J80 | nuclear-fission | One nucleus with four ways to split, chain reaction, reactor with rods | Atomic bomb (only a shell that keeps neutrons in) | Masses from tables; places and hits in a plane, not to scale |
| J85 | radioactive-dating-game | 200 atoms against the formula, half-life marked; eight things to date | Measuring air, decay of single atoms | Nothing added or lost since the beginning; things are examples |
| J34 | optical-quantum-control | Seven parts of a pulse, strength and phase, six goals, likeness | Mirror and mask hardware in detail | Goals are invented, not of real molecules |
| J40 | quantum-tunneling | Packet at a step, one or two barriers; density, real part or phase; parts back and through | Endless plane wave, measuring the electron | Schrödinger's equation in one dimension on a grid (speed about 1 % low) |
| J41 | davisson-germer | Pattern, graph against angle, detector to drag, kept curve | Wave filling the plane, other lattice sizes in depth | Nine atoms in a row, up to four rows; single scattering |
| F146 | radiating-charge | Field lines for five kinds of motion, circles running at the speed of light | – | Exact lines for motion along a line; in two dimensions the turning of the line is left out |
| J43 | radio-waves | Sending and receiving antenna, field on the way, delay | Static field, field over the plane | Field follows the earlier acceleration; receiver a damped electron |
| J49 | semiconductor | Diode with bands, both ways of connecting; one doped piece | Free choice of two or three pieces | Silicon at 300 K, ideal diode with 10⁻¹² A; depletion width to scale only with itself |
| J50 | signal-circuit | Switch, signal running both ways, drift, lamp; real time or slowed | – | Signal at 2·10⁸ m/s, copper; dots drawn faster than real |
| F74 | stern-gerlach | One to three magnets, blocked beams, counts against cos²(θ/2) | Spin 1, turning field between the magnets | Spin ½; heights only a drawing |

## B4: life, molecules

| ID | Simulation | What is there | Missing from the original | Assumptions |
|---|---|---|---|---|
| J12 | eating-and-exercise | Energy in and out, mass in time, food by carbohydrate, protein and fat | List of dishes, heart rate, signs of health | Mifflin–St Jeor formula, 7700 kcal/kg, made-up person of 20–70 years; stops outside its range. **No advice for real people** |
| J91 | gene-machine-lac-operon | Parts of the operon on or off, guard, copier, enzyme; second screen with the channel LacY | Building the DNA piece by piece | Random events with rates chosen for the eye; translation not drawn |
| J35 | molecular-motors | Kinesin and myosin V side by side, ATP, load, distance in time | Screens with other molecules, falling off the track | Michaelis–Menten rate, share of back steps by load; rounded published values |
| J37 | optical-tweezers | Bead in the beam, flow, shaking, forces, well of energy | Electric field inside the bead, DNA and motors (see J36, J35) | Gaussian well, drag 6πηa in water, stiffness in proportion to power |
| J36 | stretching-dna | One strand pulled by trap or flow, noted points, two chain models | Enzyme pulling the strand | Worm-like chain (Marko–Siggia); strand on the drawing only illustrates |

## Six more, first written by Codex

| ID | Simulation | What is there | Missing from the original | Assumptions |
|---|---|---|---|---|
| J27 | reversible-reactions | Particles going over an energy barrier both ways, temperature, both activation energies, numbers against the expected ones | Drawing the barrier by hand, stopwatch, pumping while it runs | Two states in a heat bath; jumps by exact chances, the way through the vessel only illustrates |
| J44 | reactions-and-rates | One head-on collision against the energy curve; two vessels side by side at different temperature or amounts, initial rate | Angled shots, many molecules seen one by one, bar and pie charts, a reaction of one's own | Elementary reaction in a well stirred vessel; substances and energies are made up |
| J51 | soluble-salts | Four real salts and one with a chosen Ksp, water, dissolved and solid share, saturation | Seven other salts of the original, charges chosen freely, ions counted one by one, tap and drain | Ideal solution at 25 °C, no common ion |
| J120 | sugar-and-salt-solutions | Salt and sugar side by side, ions and molecules, conductivity, partial charges of water | CaCl₂, NaNO₃, glucose; evaporation; periodic table; molecules in space | Diluted, all dissolved, conductivity from the limiting values |
| F61 | equation-grapher | y = ax² + bx + c with each term by itself, vertex, roots, a kept curve, table of values | – | – |
| F62 | estimation | Length, area, volume and mixed, points by closeness | Circles and spheres, choice of three levels, clock, sounds | Sides are whole numbers of a unit, so the exact answer is a whole number |

## What the newer PhET version lacks

PhET's HTML5 version covers most of these old ones. Only the function it does not have is written here, under a name of its own. Written by Codex, reviewed and corrected by Claude.

| ID, old one | Simulation | What it adds | Still missing | Assumptions |
|---|---|---|---|---|
| J109 Capacitor Lab | capacitor-lab | Slab of a dielectric drawn in and out, polarisation charge, three parts of the field; two or three capacitors in series, parallel and mixed | Voltmeter and field meter with probes to place | Plates without edge effect |
| J13 Electric Field of Dreams | efield | Up to four charges with mass that move, outer field, start velocity | More than four charges | Even core of 0,25 m; walls bounce |
| J25 Gas Properties | gas-gravity | Gravity, pressure and density by height, movable layer | Gravity in a vessel of a few nanometres with particles that collide | Ideal gas of one temperature, a column of 10 km; every mark is a sample from the balance, its path only illustrates |
| J23 The Greenhouse Effect | build-atmosphere | Mixing an atmosphere from five gases, counting photons, temperature | Clouds and several layers are in PhET's version | One grey layer; strength of each gas is an assumed number |
| J15 Energy Skate Park | skate-space | Space without gravity, pushing with keys, bounciness, landing | Several tracks at once, loops | Track of two halves of a parabola |
| J6 Quantum Bound States | bound-states | Coulomb wells in one and three dimensions, two wells, up to ten wells, density of a band | Free masses, superposition moving in time | Wells rounded at the bottom in one dimension; values from a grid |
| J42 Quantum Wave Interference | two-lasers | Two lasers one photon at a time; barriers to place, detectors, watching the way, colour by phase | Recording of runs, neutrons and helium atoms | Electron in a box of 28,8 × 20 nm that reflects |
| J56 Wave Interference | wave-walls | Walls and mirrors that turn, gap, two directions, standing wave | Water seen from the side in depth | Plane waves; behind a gap a sum after Huygens |
| F60 Curve Fitting | quartic-fit | Degree 4 | – | Weights 1/σ² |
