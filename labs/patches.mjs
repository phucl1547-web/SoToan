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

  // ---- Beta Decay is not released yet: its charts are still those of alpha decay, 0 to 3.5 seconds. Tritium's half-life is
  // 388 million seconds, so no nucleus ever decayed, the half-life lay far off the chart, and the graph of the third screen,
  // as wide as that, was pushed out of sight. Tritium is now shown in tens of years and carbon-14 in ten thousands
  {in:'nuclear-decay-common/js/common/model/NuclearDecayAtom.js',why:'Beta decay: how many years 1 on the time axis is, 0 when it is a second',
    from:'static getHalfLife(isotope) {',
    to:`static yearsOf(isotope) {
        return { 'hydrogen-3': 10, 'carbon-14': 10000 }[isotope] || 0;
    }
    static secondsOf(isotope) {
        return NuclearDecayAtom.yearsOf(isotope) * 31557600 || 1;
    }
    static timeAxisProperty(isotopeProperty, between = ' ') {
        return new DerivedProperty([isotopeProperty, NuclearDecayCommonFluent.timeStringProperty, NuclearDecayCommonFluent.timesMap.yrStringProperty], (isotope, time, yr) => {
            const n = NuclearDecayAtom.yearsOf(isotope);
            return n ? time.replace(/ ?\\(.*\\)/, \`\${between}(\\u00d7\${n === 10 ? '10' : '10 000'} \${yr})\`) : time;
        });
    }
    static timeText(isotope, time) {
        const n = NuclearDecayAtom.yearsOf(isotope);
        return n ? \`\${n === 10 ? (time * n).toFixed(1) : String(Math.round(time * n)).replace(/(\\d)(?=(\\d{3})+$)/g, '$1\\u202f')} \${NuclearDecayCommonFluent.timesMap.yrStringProperty.value}\` : null;
    }
    static getHalfLife(isotope) {`},
  {in:'nuclear-decay-common/js/common/model/NuclearDecayAtom.js',why:'… for which it needs these',
    from:"import DynamicProperty from '../../../../axon/js/DynamicProperty.js';",to:"import DynamicProperty from '../../../../axon/js/DynamicProperty.js';\nimport DerivedProperty from '../../../../axon/js/DerivedProperty.js';\nimport NuclearDecayCommonFluent from '../../NuclearDecayCommonFluent.js';"},
  {in:'nuclear-decay-common/js/common/model/NuclearDecayAtom.js',why:'… which the half-life of an isotope is given in',
    from:'return AtomInfoUtils.getNuclideHalfLife(atomConfig.protonCount, atomConfig.neutronCount);',
    to:'return AtomInfoUtils.getNuclideHalfLife(atomConfig.protonCount, atomConfig.neutronCount) / NuclearDecayAtom.secondsOf(isotope);'},
  {in:'nuclear-decay-common/js/common/model/NuclearDecayAtom.js',why:'… and that of each nucleus',
    from:'this.atomConfigBeforeDecay.neutronCount);\n        this._halfLife = halfLife ? halfLife : Infinity;',
    to:'this.atomConfigBeforeDecay.neutronCount);\n        this._halfLife = halfLife ? halfLife / NuclearDecayAtom.secondsOf(this.isotope) : Infinity;'},
  {in:'nuclear-decay-common/js/common/model/NuclearDecayModel.js',why:'… and in years, for the numbers Sổ Toán shows (labs/fields.json)',
    from:'this.isNucleusStableProperty = this.halfLifeProperty.derived(',
    to:`this.inYearsProperty = this.selectedIsotopeProperty.derived((isotope) => NuclearDecayAtom.yearsOf(isotope) > 0);
        this.inSecondsProperty = this.inYearsProperty.derived((years) => !years);
        this.halfLifeYearsProperty = this.halfLifeProperty.derived((halfLife) => halfLife * NuclearDecayAtom.yearsOf(this.selectedIsotopeProperty.value));
        this.isNucleusStableProperty = this.halfLifeProperty.derived(`},
  {in:'nuclear-decay-common/js/common/view/DecayTimeHistogramPanel.js',why:'… and named below the axis',
    from:'const timeText = new Text(NuclearDecayCommonFluent.timeStringProperty, {',to:"const inYears = model.decayType === 'betaMinusDecay', timeText = new (inYears ? RichText : Text)(inYears ? NuclearDecayAtom.timeAxisProperty(model.selectedIsotopeProperty, '<br>') : NuclearDecayCommonFluent.timeStringProperty, {"},
  {in:'nuclear-decay-common/js/common/view/DecayTimeHistogramPanel.js',why:'… in two lines, so that the panel is no wider',
    from:'centerY: GRAPH_HEIGHT / 2 + 10',to:'centerY: GRAPH_HEIGHT / 2 + (inYears ? 18 : 10)'},
  {in:'nuclear-decay-common/js/decay-rate/view/DecayRateGraphPanel.js',why:'… here as well',
    from:'const xAxisLabel = new Text(NuclearDecayCommonFluent.timeStringProperty, {\n            font: NuclearDecayCommonConstants.SMALL_LABEL_FONT,\n            maxWidth: 100',
    to:'const xAxisLabel = new Text(NuclearDecayAtom.timeAxisProperty(model.selectedIsotopeProperty), {\n            font: NuclearDecayCommonConstants.SMALL_LABEL_FONT,\n            maxWidth: 200'},
  {in:'nuclear-decay-common/js/decay-rate/view/DecayRateGraphPanel.js',why:'… and at the probe',
    from:'this.dataProbePanel.updateReadouts(undecayedPercent, time);',to:'this.dataProbePanel.updateReadouts(undecayedPercent, time, NuclearDecayAtom.timeText(this.decayRateModel.selectedIsotopeProperty.value, time));'},
  {in:'nuclear-decay-common/js/decay-rate/view/DataProbePanel.js',why:'… which shows it',
    from:'updateReadouts(undecayedPercent, time) {',to:'updateReadouts(undecayedPercent, time, years) {'},
  {in:'nuclear-decay-common/js/decay-rate/view/DataProbePanel.js',why:'… in years',
    from:'this.timeText.string = StringUtils.fillIn(',to:'this.timeText.string = years || StringUtils.fillIn('},
  {in:'nuclear-decay-common/js/multiple-atoms/view/MultipleAtomsScreenView.js',why:'… and on the stopwatch',
    from:'numberFormatter: StopwatchNode.createRichTextNumberFormatter({',
    to:'numberFormatter: ((options) => { const plain = StopwatchNode.createRichTextNumberFormatter(options); return (time) => NuclearDecayAtom.timeText(model.selectedIsotopeProperty.value, time) || plain(time); })({'},

  {in:'nuclear-decay-common/js/decay-rate/view/DecayRateGraphPanel.js',why:'Marks of half-lives beyond the end of the axis were drawn beside the graph, and pushed it aside',
    from:'indicator.centerX = (i + 1) * halfLife / MAX_TIME * GRAPH_WIDTH;',
    to:'const at = (i + 1) * halfLife / MAX_TIME;\n                indicator.centerX = Math.min(at, 1) * GRAPH_WIDTH;\n                indicator.opacity = at > 1 ? 0 : 1;'},
  {in:'nuclear-decay-common/js/decay-rate/view/DecayRateGraphPanel.js',why:'The names beside the graph stayed those of the first isotope when another was chosen',
    from:'const undecayedSymbol = NuclearDecayAtom.getIsotopeMassAndSymbolString(undecayedIsotope);',
    to:'const undecayedSymbol = model.selectedIsotopeProperty.derived((isotope) => NuclearDecayAtom.getIsotopeMassAndSymbolString(isotope));'},
  {in:'nuclear-decay-common/js/decay-rate/view/DecayRateGraphPanel.js',why:'… and of what it becomes',
    from:'const decayedSymbol = NuclearDecayAtom.getIsotopeMassAndSymbolString(decayedIsotope);',
    to:'const decayedSymbol = model.selectedIsotopeProperty.derived((isotope) => NuclearDecayAtom.getIsotopeMassAndSymbolString(NuclearDecayAtom.getDecayProduct(isotope)));'},
  {in:'nuclear-decay-common/js/decay-rate/view/DataProbePanel.js',why:'… also at the probe',from:'new RichText(`${undecayedSymbol}:`, {',to:'new RichText(undecayedSymbol.derived((symbol) => `${symbol}:`), {'},
  {in:'nuclear-decay-common/js/decay-rate/view/DataProbePanel.js',why:'… both',from:'new RichText(`${decayedSymbol}:`, {',to:'new RichText(decayedSymbol.derived((symbol) => `${symbol}:`), {'},
  {in:'nuclear-decay-common/js/common/model/NuclearDecayAtom.js',why:'Beta decay: the nuclei left and those that decayed were both black. The key already gives the first this colour',
    from:"'carbon-14',\n        NuclearDecayCommonColors.decayedProperty",to:"'carbon-14',\n        NuclearDecayCommonColors.poloniumColorProperty"},
  {in:'nuclear-decay-common/js/common/model/NuclearDecayAtom.js',why:'… tritium too',
    from:"'hydrogen-3',\n        NuclearDecayCommonColors.decayedProperty",to:"'hydrogen-3',\n        NuclearDecayCommonColors.poloniumColorProperty"},
  {in:'nuclear-decay-common/js/single-atom/view/ParticleCountsAccordionBox.js',why:'In beta decay a neutron becomes a proton; the numbers were those of alpha decay',
    from:"'p' : 'p\\u22122'",to:"'p' : model.decayType === 'betaMinusDecay' ? 'p+1' : 'p\\u22122'"},
  {in:'nuclear-decay-common/js/single-atom/view/ParticleCountsAccordionBox.js',why:'… and one neutron fewer',
    from:"'n' : 'n\\u22122'",to:"'n' : model.decayType === 'betaMinusDecay' ? 'n\\u22121' : 'n\\u22122'"},
  {in:'nuclear-decay-common/js/single-atom/view/EquationNode.js',why:'The equation of beta decay had an alpha particle in it, and stayed that of tritium when carbon-14 was chosen',
    from:'super(options);',
    to:`if (NuclearDecayAtom.yearsOf(undecayedIsotope)) {
            const there = isPlayAreaEmptyProperty.derived((isEmpty) => !isEmpty), of = (isotope, shown, active) => EquationElementNode.createFromIsotope(shown, { isActiveProperty: active, visibleProperty: isotopeProperty.derived((chosen) => chosen === isotope) });
            const all = ['hydrogen-3', 'carbon-14'], plus = () => new PlusNode({ size: new Dimension2(8, 2) });
            options.children = [
                ...all.map((isotope) => of(isotope, isotope, there)), firstTermCustom, arrowNode,
                ...all.map((isotope) => of(isotope, NuclearDecayAtom.getDecayProduct(isotope), hasDecayOccurredProperty)),
                new EquationElementNode('B', '(p+n)', 'p+1', { isActiveProperty: hasDecayOccurredProperty, visibleProperty: isCustomProperty }),
                plus(), new EquationElementNode('e', '0', '\\u22121', { isActiveProperty: hasDecayOccurredProperty }),
                plus(), new EquationElementNode('\\u03bd\\u0303', '0', '0', { isActiveProperty: hasDecayOccurredProperty })
            ];
        }
        super(options);`},
  {in:'beta-decay/js/single-atom/view/BDSingleAtomScreenView.js',why:'The first screen had no way to put a nucleus in it. This is the button alpha decay has there, and the time of the decay',
    from:'super(model, options);',
    to:`super(model, options);
        const font = NuclearDecayCommonConstants.CONTROL_FONT;
        const add = new RectangularPushButton({
            visibleProperty: model.isPlayAreaEmptyProperty, baseColor: NuclearDecayCommonColors.setSampleButtonProperty,
            content: new Text('Thêm nguyên tử', { font }), listener: () => model.activateAtom(), tandem: options.tandem.createTandem('addAtomButton')
        });
        const power = (t) => { const n = Math.floor(Math.log10(t)); return Math.round(t / 10 ** n) + ' \\u00d7 10<sup>' + String(n).replace('-', '\\u2212') + '</sup>'; };
        const readout = new RichText(new DerivedProperty([model.timeProperty, model.selectedIsotopeProperty, model.timescaleProperty, model.isTimeInfiniteProperty], (t, isotope, scale, endless) =>
            '<b>Thời gian phân rã</b> ' + (t > 0 ? NuclearDecayAtom.timeText(isotope, t) || (endless ? '\\u221e' : scale === 'linear' ? t.toFixed(1) : power(t)) + ' s' : '--')), {
            font, left: this.decayTimeHistogramPanel.left
        });
        this.addChild(readout); this.addChild(add);
        this.decayTimeHistogramPanel.boundsProperty.link((bounds) => { readout.top = bounds.bottom + 8; });
        add.localBoundsProperty.link(() => { add.center = this.modelViewTransformProperty.value.modelToViewPosition(Vector2.ZERO); });
        this.modelViewTransformProperty.lazyLink((transform) => { add.center = transform.modelToViewPosition(Vector2.ZERO); });`},
  {in:'beta-decay/js/single-atom/view/BDSingleAtomScreenView.js',why:'… for which it needs these',
    from:"import optionize from '../../../../phet-core/js/optionize.js';",
    to:`import optionize from '../../../../phet-core/js/optionize.js';
import DerivedProperty from '../../../../axon/js/DerivedProperty.js';
import Vector2 from '../../../../dot/js/Vector2.js';
import RichText from '../../../../scenery/js/nodes/RichText.js';
import Text from '../../../../scenery/js/nodes/Text.js';
import RectangularPushButton from '../../../../sun/js/buttons/RectangularPushButton.js';
import NuclearDecayAtom from '../../../../nuclear-decay-common/js/common/model/NuclearDecayAtom.js';
import NuclearDecayCommonConstants from '../../../../nuclear-decay-common/js/common/NuclearDecayCommonConstants.js';
import NuclearDecayCommonColors from '../../../../nuclear-decay-common/js/NuclearDecayCommonColors.js';`},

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
