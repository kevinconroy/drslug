/* Key facts for Match up, in decks. Each line is: the word = what goes with it, split at the first equals sign. match.js never puts two pairs on the board that share a word or a meaning,
   so a pair only has to be the one right answer inside its own deck. levels: which levels offer the deck as a warm-up. tests/match.test.js reads them all. */
(function (root) {
  const D = (id, name, ch, levels, text) => ({ id, name, ch, levels: levels.split(' '), pairs: text.trim().split('\n').map(l => l.trim().split(/ = (.*)/s).slice(0, 2)) });
  root.FACTS = [
    D('atom', 'Inside an atom', '2', 'atom', `
      Proton = Positive, in the nucleus
      Neutron = No charge, in the nucleus
      Electron = Negative, outside the nucleus
      Atomic number = How many protons
      Mass number = Protons + neutrons
      Isotopes = Same protons, different neutrons
      Cation = A positive ion: lost electrons
      Anion = A negative ion: gained electrons
      Average atomic mass = What the periodic table lists
      Nucleus = Tiny, heavy center
      Rutherford’s gold foil = Showed atoms are mostly empty
      Thomson’s cathode rays = Found the electron
      Allotropes = Forms of one element, like diamond and graphite`),
    D('symbols', 'Tricky symbols', '2', 'atom trend', `
      Na = Sodium
      K = Potassium
      Fe = Iron
      Cu = Copper
      Ag = Silver
      Au = Gold
      Pb = Lead
      Hg = Mercury
      Sn = Tin
      W = Tungsten
      Sb = Antimony
      Mg = Magnesium
      Mn = Manganese
      P = Phosphorus
      S = Sulfur
      Si = Silicon`),
    D('prefix', 'Metric prefixes', '1', 'measure', `
      giga, G = 10⁹
      mega, M = 10⁶
      kilo, k = 10³
      deci, d = 10⁻¹
      centi, c = 10⁻²
      milli, m = 10⁻³
      micro, µ = 10⁻⁶
      nano, n = 10⁻⁹
      pico, p = 10⁻¹²`),
    D('measure', 'Matter and measuring', '1', 'measure', `
      Accurate = Close to the true value
      Precise = Tries agree with each other
      Physical change = Same substance, new form
      Chemical change = A new substance forms
      Extensive property = Depends on how much you have
      Intensive property = The same for any amount
      Element = Only one kind of atom
      Compound = Elements joined in a fixed ratio
      Homogeneous mixture = The same all the way through
      Heterogeneous mixture = You can see the parts
      Density = Mass ÷ volume
      Law = Says what always happens
      Theory = Explains why it happens`),
    D('light', 'Light and electrons', '3', 'light jump fill', `
      Wavelength = From one crest to the next
      Frequency = Waves passing each second
      Photon = A packet of light
      λν = Speed of light
      hν = Energy of one photon
      Ground state = Every electron as low as it can go
      Excited state = An electron has jumped up
      Orbital = Where an electron is likely to be
      n = Which shell
      l = Shape of the orbital: s, p, d or f
      Pauli exclusion principle = At most 2 electrons in an orbital
      Hund’s rule = Spread out before pairing up
      Aufbau principle = Fill the lowest orbitals first
      Photoelectric effect = Light knocks electrons off a metal`),
    D('groups', 'Reading the periodic table', '3', 'trend ionic groups', `
      Group 1 = Alkali metals
      Group 2 = Alkaline earth metals
      Groups 3 to 12 = Transition metals
      Group 17 = Halogens
      Group 18 = Noble gases
      Bottom two rows = Lanthanides and actinides
      Metalloids = Along the staircase
      A period = A row
      A group = A column
      Ionization energy = Cost of removing an electron
      Electron affinity = Energy change when an atom gains an electron
      Electronegativity = Pull on shared electrons
      Largest atoms = Bottom left of the table
      Smallest atoms = Top right of the table`),
    D('ions', 'Polyatomic ions', '4', 'names charge types', `
      NO₃⁻ = Nitrate
      NO₂⁻ = Nitrite
      SO₄²⁻ = Sulfate
      SO₃²⁻ = Sulfite
      CO₃²⁻ = Carbonate
      HCO₃⁻ = Hydrogen carbonate
      PO₄³⁻ = Phosphate
      OH⁻ = Hydroxide
      NH₄⁺ = Ammonium
      CN⁻ = Cyanide
      CH₃COO⁻ = Acetate
      ClO⁻ = Hypochlorite
      ClO₂⁻ = Chlorite
      ClO₃⁻ = Chlorate
      ClO₄⁻ = Perchlorate
      MnO₄⁻ = Permanganate
      CrO₄²⁻ = Chromate
      Cr₂O₇²⁻ = Dichromate
      O₂²⁻ = Peroxide`),
    D('acids', 'Acid names', '4', 'names acids', `
      HCl(aq) = Hydrochloric acid
      HF(aq) = Hydrofluoric acid
      HNO₃ = Nitric acid
      HNO₂ = Nitrous acid
      H₂SO₄ = Sulfuric acid
      H₂SO₃ = Sulfurous acid
      H₂CO₃ = Carbonic acid
      H₃PO₄ = Phosphoric acid
      CH₃COOH = Acetic acid
      HClO₄ = Perchloric acid
      HClO = Hypochlorous acid
      HCN(aq) = Hydrocyanic acid`),
    D('lewis', 'Lewis structure words', '4', 'first lone multi chains rules charge resonance', `
      Valence electrons = The outer ones
      Octet = 8 electrons around an atom
      Duet = 2 electrons: hydrogen’s full shell
      Bonding pair = 2 electrons shared by two atoms
      Lone pair = 2 electrons on one atom
      Double bond = 4 shared electrons
      Triple bond = 6 shared electrons
      Formal charge = Valence − dots − bonds
      Resonance = One molecule, more than one drawing
      Free radical = It has an unpaired electron
      Expanded octet = More than 8, for atoms in row 3 and below
      Best structure = Formal charges closest to 0`),
    D('bonds', 'Usual number of bonds', '4', 'first lone multi chains', `
      H = 1 bond, no lone pairs
      C = 4 bonds, no lone pairs
      N = 3 bonds, 1 lone pair
      O = 2 bonds, 2 lone pairs
      F = 1 bond, 3 lone pairs
      Ne = No bonds, 4 lone pairs
      B = 3 bonds, only 6 electrons
      Be = 2 bonds, only 4 electrons`),
    D('shapes', 'Shapes from bonds and lone pairs', '4', 'shape angle polar', `
      2 bonds, 0 lone pairs = Linear
      3 bonds, 0 lone pairs = Trigonal planar
      2 bonds, 2 lone pairs = Bent
      4 bonds, 0 lone pairs = Tetrahedral
      3 bonds, 1 lone pair = Trigonal pyramidal
      5 bonds, 0 lone pairs = Trigonal bipyramidal
      4 bonds, 1 lone pair = Seesaw
      3 bonds, 2 lone pairs = T-shaped
      6 bonds, 0 lone pairs = Octahedral
      5 bonds, 1 lone pair = Square pyramidal
      4 bonds, 2 lone pairs = Square planar`),
    D('molecules', 'What shape is it?', '4', 'shape polar', `
      CO₂ = Linear
      BF₃ = Trigonal planar
      H₂O = Bent
      CH₄ = Tetrahedral
      NH₃ = Trigonal pyramidal
      PCl₅ = Trigonal bipyramidal
      SF₄ = Seesaw
      ClF₃ = T-shaped
      SF₆ = Octahedral
      BrF₅ = Square pyramidal
      XeF₄ = Square planar
      HCN = Linear
      SO₂ = Bent
      PCl₃ = Trigonal pyramidal
      CCl₄ = Tetrahedral`),
    D('hybrid', 'Hybrids and bonds', '5', 'hybrid sigma mo', `
      sp = 2 regions, 180°
      sp² = 3 regions, 120°
      sp³ = 4 regions, 109.5°
      sp³d = 5 regions, 90° and 120°
      sp³d² = 6 regions, all 90°
      Single bond = 1 sigma
      Double bond = 1 sigma and 1 pi
      Triple bond = 1 sigma and 2 pi
      Sigma bond = Overlap straight between the atoms
      Pi bond = Overlap above and below the line
      Antibonding orbital = Marked with a star, and pulls atoms apart
      Bond order = (Bonding − antibonding) ÷ 2
      Paramagnetic = Pulled in by a magnet: unpaired electrons`),
    D('forces', 'Forces between molecules', '10', 'forces states', `
      Dispersion force = Every molecule has it
      Dipole–dipole force = Between two polar molecules
      Hydrogen bond = H on N, O or F, near another N, O or F
      Ion–dipole force = Na⁺ and water
      Viscosity = How slowly it pours
      Surface tension = Lets a paper clip rest on water
      Capillary action = Water climbs a thin tube
      Vapor pressure = Push of a liquid’s own gas
      Boiling point = Vapor pressure matches the outside
      Cohesion = Sticking to itself
      Adhesion = Sticking to something else`),
    D('changes', 'Changes of state', '10', 'motion states', `
      Melting = Solid to liquid
      Freezing = Liquid to solid
      Vaporization = Liquid to gas
      Condensation = Gas to liquid
      Sublimation = Solid straight to gas
      Deposition = Gas straight to solid
      Triple point = Solid, liquid and gas all at once
      Critical point = Liquid and gas can’t be told apart past here`),
    D('solids', 'Kinds of solids', '10', 'solids', `
      Ionic solid = Ions held by + and −
      Metallic solid = A sea of loose electrons
      Molecular solid = Whole molecules, weak forces
      Network solid = One giant web of bonds
      Amorphous solid = No pattern, like glass
      Simple cubic = 1 atom in each cell
      Body-centered cubic = 2 atoms in each cell
      Face-centered cubic = 4 atoms in each cell
      Corner atom = ⅛ belongs to the cell
      Face atom = ½ belongs to the cell`),
    D('numbers', 'Numbers to know', '6', 'mole gaslaw light acids', `
      Avogadro’s number = 6.022 × 10²³
      Speed of light = 3.00 × 10⁸ m/s
      1 mole of gas at 0 °C and 1 atm = 22.4 L
      1 atm = 760 mmHg
      0 °C = 273.15 K
      Absolute zero = −273.15 °C
      Water’s specific heat = 4.184 J/(g·°C)
      Kw at 25 °C = 1.0 × 10⁻¹⁴
      Faraday’s constant = 96,485 C/mol
      R for gases = 0.08206 L·atm/(mol·K)
      R for energy = 8.314 J/(mol·K)
      1 cal = 4.184 J`),
    D('equations', 'Which equation?', '6', 'mole molar gaslaw warm', `
      Moles from grams = m ÷ M
      Molarity = mol ÷ L of solution
      Molality = mol ÷ kg of solvent
      Diluting = M₁V₁ = M₂V₂
      Ideal gas = PV = nRT
      Boyle’s law = P₁V₁ = P₂V₂
      Heat to warm something = q = mcΔT
      Percent yield = (actual ÷ theoretical) × 100
      Freezing point drop = ΔT = iKm
      Osmotic pressure = Π = iMRT
      Graham’s law = √(heavy ÷ light)`),
    D('reactions', 'Kinds of reactions', '7', 'types grams recipe', `
      Precipitation = Two solutions make a solid
      Neutralization = Acid + base → salt + water
      Combustion = Burns in O₂
      Redox = Electrons change hands
      Limiting reactant = Runs out first
      Excess reactant = Some is left over
      Theoretical yield = The most you could make
      Spectator ion = The same on both sides
      Coefficient = The number in front
      Subscript = The small number inside a formula`),
    D('gases', 'Gas laws and ideas', '8', 'gaslaw gasmix motion', `
      Boyle’s law = Squeeze it: P up, V down
      Charles’s law = Heat it: V up
      Avogadro’s law = More moles: V up
      Amontons’s law = Heat a sealed tank: P up
      Dalton’s law = Add the partial pressures
      Graham’s law = Light gases leak faster
      Effusion = Out through a tiny hole
      Diffusion = Spreading out and mixing
      Ideal gas = No size, no attractions
      Mole fraction = Share of all the moles
      Barometer = Measures air pressure
      Kelvin temperature = Goes with average kinetic energy`),
    D('heat', 'Heat words', '9', 'warm enthalpy energy', `
      Exothermic = Gives off heat: ΔH is −
      Endothermic = Takes in heat: ΔH is +
      Specific heat = Heat to warm 1 g by 1 °C
      Calorimeter = Measures heat by warming water
      Hess’s law = Add steps, add their ΔH
      Enthalpy of formation = Heat to make 1 mol from its elements
      Element in its standard state = ΔH°f is 0
      State function = Only the start and end matter
      Bond energy = Cost of breaking a bond
      Lattice energy = Cost of pulling an ionic solid apart
      Work = Energy moved by pushing`),
    D('solutions', 'Solution words', '11', 'mixing colli molar', `
      Solute = What gets dissolved
      Solvent = What does the dissolving
      Saturated = Holding all it can
      Supersaturated = Holding more than it should
      Strong electrolyte = Splits all the way into ions
      Weak electrolyte = Splits only a little
      Nonelectrolyte = Dissolves with no ions
      Henry’s law = More pressure, more dissolved gas
      Osmosis = Water moves toward more solute
      Colligative property = Depends only on how many particles
      Colloid = Bits too small to settle, big enough to scatter light
      Miscible = Mix in any amounts`),
    D('thermo', 'Thermodynamics', '12', 'spread laws free', `
      Entropy, S = How spread out energy and matter are
      Spontaneous = Goes with no outside push
      Second law = The universe’s entropy goes up
      Third law = A perfect crystal at 0 K has none left
      ΔG < 0 = Goes by itself
      ΔG is 0 = At equilibrium
      ΔG > 0 = Needs a push
      ΔH −, ΔS + = Goes at every temperature
      ΔH +, ΔS − = Never goes by itself
      ΔH +, ΔS + = Goes only when hot
      ΔH −, ΔS − = Goes only when cool
      Microstates = Ways to arrange it`),
    D('equilibrium', 'Equilibrium', '13', 'ratio push ice', `
      Equilibrium = Both directions at the same rate
      Large K = Mostly products
      Small K = Mostly reactants
      Q < K = Goes forward
      Q > K = Goes backward
      Le Châtelier’s principle = Push it, and it pushes back
      Heating = The only change that changes K
      Catalyst = Gets there faster, same place
      Left out of K = Solids and pure liquids
      ICE table = Initial, change, equilibrium`),
    D('acidbase', 'Acids and bases', '14', 'acids buffer soluble', `
      Brønsted acid = Gives an H⁺
      Brønsted base = Takes an H⁺
      Lewis acid = Accepts an electron pair
      Lewis base = Donates an electron pair
      Conjugate base = An acid after it loses H⁺
      Amphiprotic = Can give or take an H⁺
      pH = −log[H₃O⁺]
      pH + pOH = 14.00 at 25 °C
      Strong acid = Splits completely
      Buffer = A weak acid with its conjugate base
      Half-equivalence point = Where pH equals pKa
      Equivalence point = Just enough acid and base
      Ksp = How much a solid dissolves
      Common ion = Makes a salt dissolve less`),
    D('redox', 'Redox and cells', '16', 'redox cells plate', `
      Oxidation = Loses electrons
      Reduction = Gains electrons
      Oxidizing agent = Takes electrons from something else
      Reducing agent = Gives its electrons away
      Anode = Where oxidation happens
      Cathode = Where reduction happens
      Salt bridge = Ions move through it
      Wire = Electrons move through it
      Galvanic cell = A reaction makes electricity
      Electrolytic cell = Electricity drives a reaction
      E° above 0 = Goes on its own
      Nernst equation = Voltage when it isn’t standard`),
    D('rates', 'How fast?', '17', 'rates orders path', `
      Zero order = [A] against time is straight
      First order = ln[A] against time is straight
      Second order = 1/[A] against time is straight
      Half-life = Time for half to be used up
      Activation energy = Height of the hill
      Transition state = Top of the hill
      Catalyst = Lowers the hill
      Intermediate = Made in one step, used in the next
      Rate-determining step = The slowest step
      Rate constant k = Changes with temperature
      Enzyme = A catalyst in living things`),
    D('complexes', 'Complexes', '19', 'complex colors', `
      Ligand = Brings a lone pair to the metal
      Coordination number = Bonds to the metal
      Chelate = One ligand, more than one grip
      Cis = Matching ligands side by side
      Trans = Matching ligands across from each other
      High spin = Small gap, electrons spread out
      Low spin = Large gap, electrons pair up
      Spectrochemical series = Ligands ranked by the gap they make
      -ate ending = The complex is negative
      d¹⁰ ion = Colorless, like Zn²⁺`),
    D('nuclear', 'The nucleus', '20', 'nuke half', `
      Alpha particle = ⁴₂He
      Beta particle = ⁰₋₁e
      Positron = ⁰₊₁e
      Gamma ray = High-energy light
      Neutron = ¹₀n
      Fission = A heavy nucleus splits
      Fusion = Light nuclei join
      Mass defect = Mass that became binding energy
      Half-life = Time for half to decay
      Transmutation = One element turns into another
      Moderator = Slows neutrons down
      Tracer = A radioactive atom you can follow`)
  ];
})(globalThis);
