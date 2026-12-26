// Corrections to the public PhET source, made while it is packed (tools/phet/pack.mjs). Each says why. One whose text is no
// longer found stops the packing, so that none is lost without notice.
export default [
  {in:'nuclear-decay-common/js/common/model/NuclearDecayAtom.js',why:'Beta decay: the electron that leaves the nucleus was left for later, and the first screen stopped at the moment of decay because it is not there',
    from:'// Note: We will also need to add the electron antineutrino as some point.',
    to:`const electron = new EjectedDecayParticle('electron', { animationSpeedProperty: new NumberProperty(options.particleEjectionSpeed), tandem: Tandem.OPT_OUT });
            electron.destinationProperty.value = this.getEjectionDestination();
            this.ejectedDecayParticles.push(electron);`},
  {in:'nuclear-decay-common/js/common/view/NuclearDecayScreenView.js',why:'… and drawn',
    from:'} else {\n                    console.warn(`particle type not supported yet: ${particle.type}`);',
    to:`} else if (particle.type === 'electron') {
                    const electronNode = new ParticleNode('electron', 1, { visibleProperty: particle.isActiveProperty });
                    const place = () => {
                        electronNode.setRadius(Math.max(3, this.modelViewTransformProperty.value.modelToViewDeltaX(NuclearDecayCommonConstants.NUCLEON_RADIUS) * 0.6));
                        electronNode.center = this.modelViewTransformProperty.value.modelToViewPosition(particle.positionProperty.value);
                    };
                    this.addChild(electronNode); particle.positionProperty.link(place); this.modelViewTransformProperty.lazyLink(place);
                } else {
                    console.warn(\`particle type not supported yet: \${particle.type}\`);`},
  {in:'nuclear-decay-common/js/common/view/NuclearDecayScreenView.js',why:'… for which it needs this',
    from:"import AlphaParticleNode from './AlphaParticleNode.js';",to:"import AlphaParticleNode from './AlphaParticleNode.js';\nimport ParticleNode from '../../../../shred/js/view/ParticleNode.js';"},

  {in:'nuclear-decay-common/js/common/model/NuclearDecayModel.js',why:'The model remembers which decay it shows, so that',
    from:'this.maxNumberOfAtoms = options.maxNumberOfAtoms;',to:'this.maxNumberOfAtoms = options.maxNumberOfAtoms;\n        this.decayType = decayType;'},
  {in:'nuclear-decay-common/js/common/view/SingleAndMultipleAtomsScreenView.js',why:'… the key beside the picture, which named the alpha particle for beta decay too, can name the electron',
    from:'new ParticlesLegendPanel();',to:'new ParticlesLegendPanel({ decayType: model.decayType });'},
  {in:'nuclear-decay-common/js/common/view/ParticlesLegendPanel.js',why:'… there',
    from:'const alphaParticleLegend = particleLegendItem(alphaParticleIcon, NuclearDecayCommonStrings.alphaParticleStringProperty);',
    to:"const alphaParticleLegend = options.decayType === 'betaMinusDecay' ? particleLegendItem(new ParticleNode('electron', SPHERE_RADIUS * 0.7), 'Electron') : particleLegendItem(alphaParticleIcon, NuclearDecayCommonStrings.alphaParticleStringProperty);"},

  // ---- Quantum Bound States: in the public source the superposition screen lets one choose a superposition, but the graphs
  // go on showing the selected level alone. The sum itself is there, Σ cₙ e^(iφₙ) ψₙ(x) e^(−iEₙt/ħ), only without the chosen
  // coefficients. These corrections, written for Sổ Toán, hand them over
  {in:'quantum-bound-states/js/common/model/QBSModel.js',why:'The chosen superposition, nothing on the other screens',
    from:'this.timeEvolvedSuperpositionProperty = new DerivedProperty([\n            this.time.currentTimeProperty,',
    to:`this.chosenSuperpositionProperty = new Property(null);
        // The largest that |ψ| can become anywhere at any time, for the scale of the graphs
        this.largestOf = (coefficients, waves) => { const c = shares(coefficients, waves.length); let most = 0; for (let i = 0; i < waves[0].length; i++) { let sum = 0; for (let n = 0; n < c.length; n++) if (c[n].magnitude) sum += c[n].magnitude * Math.abs(waves[n][i]); if (sum > most) most = sum; } return most > 0 && Number.isFinite(most) ? most : 1; };
        this.timeEvolvedSuperpositionProperty = new DerivedProperty([
            this.time.currentTimeProperty,`},
  {in:'quantum-bound-states/js/common/model/QBSModel.js',why:'… is one of the things the picture depends on',
    from:`            this.selectedEnergyLevelIndexProperty
        ], (currentTime, boundStateResult, selectedEnergyLevelIndex)=>getTimeEvolvedSuperposition(currentTime, this.xGrid, boundStateResult, selectedEnergyLevelIndex, this.potentialProperty.value.groundStateIndex), {`,
    to:`            this.selectedEnergyLevelIndexProperty,
            this.chosenSuperpositionProperty
        ], (currentTime, boundStateResult, selectedEnergyLevelIndex, chosen)=>getTimeEvolvedSuperposition(currentTime, this.xGrid, boundStateResult, selectedEnergyLevelIndex, this.potentialProperty.value.groundStateIndex, chosen), {`},
  {in:'quantum-bound-states/js/common/model/QBSModel.js',why:'… and goes into the sum. Levels the well does not have are left out and the rest is normalised again',
    from:'function getTimeEvolvedSuperposition(currentTime, xGrid, boundStateResult, selectedEnergyLevelIndex, groundStateIndex) {',
    to:`function shares(coefficients, levels) {
    const c = coefficients.slice(0, levels), norm = Math.hypot(...c.map((x)=>x.magnitude));
    return norm > 0 ? c.map((x)=>({ magnitude: x.magnitude / norm, phase: x.phase })) : [{ magnitude: 1, phase: 0 }];
}
function getTimeEvolvedSuperposition(currentTime, xGrid, boundStateResult, selectedEnergyLevelIndex, groundStateIndex, chosen) {`},
  {in:'quantum-bound-states/js/common/model/QBSModel.js',why:'… with its magnitudes and phases',
    from:'const superpositionPhaseValues = new Array(numberOfEnergyLevels).fill(0); //TODO',
    to:`const superpositionPhaseValues = new Array(numberOfEnergyLevels).fill(0);
    if (chosen) { superpositionMagnitudeValues.fill(0); shares(chosen, numberOfEnergyLevels).forEach((c, n)=>{ superpositionMagnitudeValues[n] = c.magnitude; superpositionPhaseValues[n] = c.phase; }); }`},
  {in:'quantum-bound-states/js/common/model/ProbabilityDensityGraph.js',why:'… and the graph is high enough for it',
    from:'            model.boundStateResultProperty\n        ], (selectedEnergyLevelIndex, boundStateResult)=>model.getProbabilityDensityRangeForEnergyLevel(selectedEnergyLevelIndex));',
    to:`            model.boundStateResultProperty,
            model.chosenSuperpositionProperty
        ], (selectedEnergyLevelIndex, boundStateResult, chosen)=>chosen ? new Range(0, model.largestOf(chosen, boundStateResult.waveFunctions) ** 2) : model.getProbabilityDensityRangeForEnergyLevel(selectedEnergyLevelIndex));`},
  {in:'quantum-bound-states/js/common/model/WaveFunctionGraph.js',why:'… both of them',
    from:'            model.boundStateResultProperty\n        ], (selectedEnergyLevelIndex, boundStateResult)=>model.getWaveFunctionRangeForEnergyLevel(selectedEnergyLevelIndex));',
    to:`            model.boundStateResultProperty,
            model.chosenSuperpositionProperty
        ], (selectedEnergyLevelIndex, boundStateResult, chosen)=>chosen ? new Range(-model.largestOf(chosen, boundStateResult.waveFunctions), model.largestOf(chosen, boundStateResult.waveFunctions)) : model.getWaveFunctionRangeForEnergyLevel(selectedEnergyLevelIndex));`},
  ...['ProbabilityDensityGraph','WaveFunctionGraph'].map(f=>({in:`quantum-bound-states/js/common/model/${f}.js`,why:'… for which it needs this',
    from:"import DerivedProperty from '../../../../axon/js/DerivedProperty.js';",to:"import DerivedProperty from '../../../../axon/js/DerivedProperty.js';\nimport Range from '../../../../dot/js/Range.js';"})),
  {in:'quantum-bound-states/js/superposition/model/SuperpositionModel.js',why:'The choice, whether one of the given ones or one\'s own, begins at time 0',
    from:"        this.customSuperpositionStateProperty = new Property(this.customSuperpositionStates[0], {",
    to:`        const hand = ()=>{ const state = this.superpositionStateTypeProperty.value === 'preset' ? this.presetSuperpositionStateProperty.value : this.customSuperpositionStateProperty.value; this.time.restart(); this.chosenSuperpositionProperty.value = [...state.getCoefficients()]; };
        queueMicrotask(()=>{ for (const state of [...presetSuperpositionStates, ...this.customSuperpositionStates]) state.changedEmitter.addListener(hand); this.superpositionStateTypeProperty.lazyLink(hand); this.presetSuperpositionStateProperty.lazyLink(hand); this.customSuperpositionStateProperty.lazyLink(hand); hand(); });
        this.customSuperpositionStateProperty = new Property(this.customSuperpositionStates[0], {`},
  {in:'quantum-bound-states/js/superposition/view/EnergyLevelsText.js',why:'English words that no translation reaches',
    from:'return `Energy Levels: E<sub>${potential.groundStateIndex}</sub>`;',to:'return `Mức năng lượng: E<sub>${potential.groundStateIndex}</sub>`;'},
  {in:'quantum-bound-states/js/superposition/view/EnergyLevelsText.js',why:'… nor these',
    from:'return `Energy Levels: E<sub>${potential.groundStateIndex}</sub> to E<sub>',to:'return `Các mức: E<sub>${potential.groundStateIndex}</sub> đến E<sub>'},

  // ---- Fluid Pressure and Flow, which PhET never finished: on the water tower's screen the instruments lay in the corner of
  // the page, not in the tray made for them
  {in:'fluid-pressure-and-flow/js/watertower/view/WaterTowerScreenView.js',why:'The pressure gauges start in their tray',
    from:'            barometer.reset();',to:'            barometer.positionProperty.setInitialValue(modelViewTransform.viewToModelPosition(new Vector2(sensorPanel.left + 143, sensorPanel.centerY)));\n            barometer.reset();'},
  {in:'fluid-pressure-and-flow/js/watertower/view/WaterTowerScreenView.js',why:'… and so do the speedometers',
    from:'            velocitySensor.positionProperty.reset();',to:'            velocitySensor.positionProperty.setInitialValue(new Vector2(sensorPanel.left + 1, sensorPanel.centerY - 36));\n            velocitySensor.positionProperty.reset();'},
  {in:'fluid-pressure-and-flow/js/common/view/BarometerNode.js',why:'… beside each other: the field for the number was as wide as the whole tray',
    from:'containerBounds.width * 0.8',to:'Math.min(containerBounds.width * 0.8, 84)'},

  // ---- Sound Waves: what the listener hears went by a speed of sound of 360 m/s, what is seen by about 340
  {in:'sound-waves/js/two-sources/TwoSourceModel.js',why:'The listener hears silence where the picture shows it',from:'36 / this.frequencyProperty.value',to:'34.3 / this.frequencyProperty.value'}
]
