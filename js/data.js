/* Octet Grove: all the content lives here.
   To grow the game, add compounds to COMPOUNDS, a pool to LEVELS, or a chapter to BOOK. */
(function (root) {
  // [symbol, name, atomic number, period, group, electronegativity, ball colour, dark text?]
  const T = `H Hydrogen 1 1 1 2.20 #f6f7f0 1|He Helium 2 1 18 0 #d8f3ff 1
Li Lithium 3 2 1 0.98 #d9b3ff 1|Be Beryllium 4 2 2 1.57 #c9f27a 1|B Boron 5 2 13 2.04 #ffb7a8 1|C Carbon 6 2 14 2.55 #4b525c 0|N Nitrogen 7 2 15 3.04 #3f7cff 0|O Oxygen 8 2 16 3.44 #f5473a 0|F Fluorine 9 2 17 3.98 #86efd2 1|Ne Neon 10 2 18 0 #d8f3ff 1
Na Sodium 11 3 1 0.93 #d9b3ff 1|Mg Magnesium 12 3 2 1.31 #c9f27a 1|Al Aluminum 13 3 13 1.61 #cfd6dd 1|Si Silicon 14 3 14 1.90 #dcbf92 1|P Phosphorus 15 3 15 2.19 #ff9a2e 1|S Sulfur 16 3 16 2.58 #ffe04a 1|Cl Chlorine 17 3 17 3.16 #58cf35 1|Ar Argon 18 3 18 0 #d8f3ff 1
K Potassium 19 4 1 0.82 #d9b3ff 1|Ca Calcium 20 4 2 1.00 #c9f27a 1|Sc Scandium 21 4 3 1.36 #cfd6dd 1|Ti Titanium 22 4 4 1.54 #cfd6dd 1|V Vanadium 23 4 5 1.63 #cfd6dd 1|Cr Chromium 24 4 6 1.66 #cfd6dd 1|Mn Manganese 25 4 7 1.55 #cfd6dd 1|Fe Iron 26 4 8 1.83 #e08a5a 1|Co Cobalt 27 4 9 1.88 #cfd6dd 1|Ni Nickel 28 4 10 1.91 #cfd6dd 1|Cu Copper 29 4 11 1.90 #e8a072 1|Zn Zinc 30 4 12 1.65 #cfd6dd 1|Ga Gallium 31 4 13 1.81 #cfd6dd 1|Ge Germanium 32 4 14 2.01 #dcbf92 1|As Arsenic 33 4 15 2.18 #ffb45e 1|Se Selenium 34 4 16 2.55 #ffd57a 1|Br Bromine 35 4 17 2.96 #cf6a35 0|Kr Krypton 36 4 18 3.00 #b3beff 1`;
  const ELEMENTS = {};
  T.split(/[|\n]/).forEach(r => {
    const [s, name, z, p, g, en, col, dark] = r.trim().split(' ');
    const G = +g;
    ELEMENTS[s] = { s, name, z: +z, p: +p, g: G, en: +en, col, dark: +dark,
      v: s === 'He' ? 2 : G < 3 ? G : G > 12 ? G - 10 : null };
  });

  /* key: [name, atoms, bonds, options]
     bonds: "01" single, "01=" double, "01#" triple (digits are atom positions, a = 10)
     options: q charge · lp/rad lone pairs or single electrons that break the octet default
              alt other accepted drawings · ang measured angle by atom position · na skip angle
              pol polarity when symmetry alone can't tell · res number of resonance forms · fact */
  const COMPOUNDS = {
    H2: ['Hydrogen', 'H H', '01', { fact: 'The lightest molecule there is.' }],
    HF: ['Hydrogen fluoride', 'H F', '01', { fact: 'Dissolved in water, it etches glass.' }],
    HCl: ['Hydrogen chloride', 'H Cl', '01', { fact: 'In water it becomes hydrochloric acid, the acid in your stomach.' }],
    HBr: ['Hydrogen bromide', 'H Br', '01', { fact: 'A strong acid once it dissolves in water.' }],
    F2: ['Fluorine', 'F F', '01', { fact: 'The most reactive of the halogens.' }],
    Cl2: ['Chlorine', 'Cl Cl', '01', { fact: 'A yellow-green gas used to disinfect water.' }],
    H2O: ['Water', 'O H H', '01 02', { ang: { 0: 104.5 }, fact: 'Its bend makes it polar, and that is why so much dissolves in it.' }],
    H2S: ['Hydrogen sulfide', 'S H H', '01 02', { ang: { 0: 92.1 }, fact: 'The rotten-egg smell.' }],
    NH3: ['Ammonia', 'N H H H', '01 02 03', { ang: { 0: 106.8 }, fact: 'Most of what industry makes goes into fertilizer.' }],
    PH3: ['Phosphine', 'P H H H', '01 02 03', { ang: { 0: 93.3 }, pol: 1, fact: 'Same family as ammonia, but with a much tighter angle.' }],
    CH4: ['Methane', 'C H H H H', '01 02 03 04', { fact: 'The main part of natural gas.' }],
    SiH4: ['Silane', 'Si H H H H', '01 02 03 04', { fact: 'It can catch fire on its own in air.' }],
    CH3Cl: ['Chloromethane', 'C H H H Cl', '01 02 03 04', { fact: 'Oceans and forests give it off naturally.' }],
    CH2Cl2: ['Dichloromethane', 'C H H Cl Cl', '01 02 03 04', { fact: 'Drawn as a cross, the pulls can look like they cancel. In 3D they don’t.' }],
    CHCl3: ['Chloroform', 'C H Cl Cl Cl', '01 02 03 04', { fact: 'An early surgical anesthetic.' }],
    CCl4: ['Carbon tetrachloride', 'C Cl Cl Cl Cl', '01 02 03 04', { fact: 'Once used in fire extinguishers and dry cleaning.' }],
    PCl3: ['Phosphorus trichloride', 'P Cl Cl Cl', '01 02 03', { ang: { 0: 100.3 }, fact: 'Bigger central atom, tighter angle than ammonia.' }],
    NCl3: ['Nitrogen trichloride', 'N Cl Cl Cl', '01 02 03', { ang: { 0: 107 }, fact: 'Drawn flat it looks just like BCl₃. In 3D it doesn’t.' }],
    NF3: ['Nitrogen trifluoride', 'N F F F', '01 02 03', { ang: { 0: 102.2 }, fact: 'Used to clean the chambers where computer chips are made.' }],
    OF2: ['Oxygen difluoride', 'O F F', '01 02', { ang: { 0: 103.1 }, fact: 'A rare case where oxygen is the positive end, since fluorine pulls harder.' }],
    O2: ['Oxygen', 'O O', '01=', { fact: 'About a fifth of the air you breathe.' }],
    N2: ['Nitrogen', 'N N', '01#', { fact: 'Its triple bond is so strong that most living things can’t break it.' }],
    CO2: ['Carbon dioxide', 'C O O', '01= 02=', { fact: 'Two polar bonds pulling in opposite directions cancel out.' }],
    CS2: ['Carbon disulfide', 'C S S', '01= 02=', { fact: 'Same layout as CO₂, one row down.' }],
    OCS: ['Carbonyl sulfide', 'C O S', '01= 02=', { fact: 'The most plentiful sulfur gas in the air.' }],
    HCN: ['Hydrogen cyanide', 'C H N', '01 02#', { fact: 'Very toxic, with a faint bitter-almond smell.' }],
    H2CO: ['Formaldehyde', 'C O H H', '01= 02 03', { ang: { 0: 118 }, fact: 'The double bond takes a little extra room, so the H atoms sit closer.' }],
    COCl2: ['Phosgene', 'C O Cl Cl', '01= 02 03', { ang: { 0: 112 }, fact: 'A building block for polycarbonate plastic, and dangerously toxic.' }],
    C2H4: ['Ethylene', 'C C H H H H', '01= 02 03 14 15', { ang: { 0: 117 }, fact: 'Bananas give it off as they ripen.' }],
    C2H2: ['Acetylene', 'C C H H', '01# 02 13', { fact: 'Welding torches burn it with oxygen.' }],
    H2O2: ['Hydrogen peroxide', 'O O H H', '01 02 13', { ang: { 0: 95 }, pol: 1, fact: 'It breaks down into water and oxygen, which is the fizz.' }],
    HOCl: ['Hypochlorous acid', 'O H Cl', '01 02', { ang: { 0: 102.5 }, fact: 'Your white blood cells make it to kill germs.' }],
    C2H6: ['Ethane', 'C C H H H H H H', '01 02 03 04 15 16 17', { fact: 'The second-largest part of natural gas.' }],
    N2H4: ['Hydrazine', 'N N H H H H', '01 02 03 14 15', { ang: { 0: 107 }, pol: 1, fact: 'Many spacecraft thrusters run on it.' }],
    CH3OH: ['Methanol', 'C O H H H H', '01 02 03 04 15', { ang: { 1: 108.9 }, pol: 1, fact: 'The simplest alcohol.' }],
    CH3NH2: ['Methylamine', 'C N H H H H H', '01 02 03 04 15 16', { ang: { 1: 107 }, pol: 1, fact: 'It smells like fish.' }],
    HCOOH: ['Formic acid', 'C O O H H', '01= 02 03 24', { ang: { 2: 106.3 }, pol: 1, fact: 'Ants spray it. The name comes from formica, Latin for ant.' }],
    CH3OCH3: ['Dimethyl ether', 'O C C H H H H H H', '01 02 13 14 15 26 27 28', { ang: { 0: 111.7 }, pol: 1, fact: 'Same atoms as ethanol, joined in a different order.' }],
    CH3CH2OH: ['Ethanol', 'C C O H H H H H H', '01 12 03 04 05 16 17 28', { ang: { 2: 108.5 }, pol: 1, fact: 'Same atoms as dimethyl ether, joined in a different order.' }],
    CH3COOH: ['Acetic acid', 'C C O O H H H H', '01 12= 13 04 05 06 37', { ang: { 3: 106 }, pol: 1, fact: 'What makes vinegar sour.' }],
    NH2CH2COOH: ['Glycine', 'N C C O O H H H H H', '01 12 23= 24 05 06 17 18 49', { cen: [0, 2], ang: { 0: 107, 4: 109 }, pol: 1, fact: 'The smallest amino acid. In water, the acid’s H moves over to the N.' }],

    BeH2: ['Beryllium hydride', 'Be H H', '01 02', { lp: { 0: 0 }, fact: 'Beryllium gets by with only 4 electrons.' }],
    BF3: ['Boron trifluoride', 'B F F F', '01 02 03', { lp: { 0: 0 }, fact: 'Boron has only 6 electrons, so it grabs lone pairs from other molecules.' }],
    BCl3: ['Boron trichloride', 'B Cl Cl Cl', '01 02 03', { lp: { 0: 0 }, fact: 'Another 6-electron boron.' }],
    NO: ['Nitric oxide', 'N O', '01=', { lp: { 0: 1 }, rad: { 0: 1 }, fact: 'It tells your blood vessels to relax.' }],
    NO2: ['Nitrogen dioxide', 'N O O', '01= 02', { lp: { 0: 0 }, rad: { 0: 1 }, res: 2, ang: { 0: 134 }, fact: 'The brown in smog.' }],
    PF5: ['Phosphorus pentafluoride', 'P F F F F F', '01 02 03 04 05', { fact: 'Phosphorus holds 10 electrons here.' }],
    PCl5: ['Phosphorus pentachloride', 'P Cl Cl Cl Cl Cl', '01 02 03 04 05', { fact: 'Two kinds of angle in one molecule: 120° around the middle, 90° to the poles.' }],
    SF6: ['Sulfur hexafluoride', 'S F F F F F F', '01 02 03 04 05 06', { fact: 'It insulates high-voltage switches.' }],
    SF4: ['Sulfur tetrafluoride', 'S F F F F', '01 02 03 04', { lp: { 0: 1 }, ang: { 0: 101.6 }, fact: 'The lone pair takes a spot around the middle, where there’s most room.' }],
    ClF3: ['Chlorine trifluoride', 'Cl F F F', '01 02 03', { lp: { 0: 2 }, ang: { 0: 87.5 }, fact: 'Two lone pairs around the middle leave a T.' }],
    BrF3: ['Bromine trifluoride', 'Br F F F', '01 02 03', { lp: { 0: 2 }, ang: { 0: 86.2 }, fact: 'The same T shape as ClF₃.' }],
    BrF5: ['Bromine pentafluoride', 'Br F F F F F', '01 02 03 04 05', { lp: { 0: 1 }, ang: { 0: 84.8 }, fact: 'An octahedron with one corner taken by a lone pair.' }],
    KrF2: ['Krypton difluoride', 'Kr F F', '01 02', { lp: { 0: 3 }, fact: 'One of the few compounds krypton will form.' }],

    'OH-': ['Hydroxide', 'O H', '01', { q: -1, fact: 'What makes a solution basic.' }],
    'CN-': ['Cyanide', 'C N', '01#', { q: -1, fact: 'Carbon carries the negative charge here.' }],
    CO: ['Carbon monoxide', 'C O', '01#', { pol: 1, fact: 'It binds to hemoglobin more tightly than oxygen does.' }],
    'NH4+': ['Ammonium', 'N H H H H', '01 02 03 04', { q: 1, fact: 'Ammonia plus a proton. The lone pair became a bond.' }],
    'H3O+': ['Hydronium', 'O H H H', '01 02 03', { q: 1, na: 1, fact: 'What an acid makes in water.' }],
    O3: ['Ozone', 'O O O', '01= 02', { res: 2, pol: 1, ang: { 0: 116.8 }, fact: 'High up, it blocks ultraviolet light.' }],
    SO2: ['Sulfur dioxide', 'S O O', '01= 02', { usual: 'one double bond, or two', res: 2, ang: { 0: 119.3 }, alt: [{ b: '01= 02=', lp: { 0: 1 } }], fact: 'Volcanoes release it by the ton.' }],
    N2O: ['Nitrous oxide', 'N N O', '01# 02', { res: 2, alt: [{ b: '01= 02=' }], fact: 'Laughing gas. The better form puts the minus on oxygen.' }],
    'NO2-': ['Nitrite', 'N O O', '01= 02', { q: -1, res: 2, ang: { 0: 115 }, fact: 'Used to cure bacon and ham.' }],
    'NO3-': ['Nitrate', 'N O O O', '01= 02 03', { q: -1, res: 3, fact: 'Three equal bonds, each one and a third.' }],
    'CO32-': ['Carbonate', 'C O O O', '01= 02 03', { q: -2, res: 3, fact: 'Seashells and limestone are full of it.' }],
    'HCO3-': ['Bicarbonate', 'C O O O H', '01= 02 03 34', { q: -1, res: 2, ang: { 3: 105 }, fact: 'It keeps your blood pH steady.' }],
    'SCN-': ['Thiocyanate', 'C N S', '01= 02=', { q: -1, res: 2, alt: [{ b: '01# 02' }], fact: 'Formal charge is how you know carbon goes in the middle.' }],
    HNO3: ['Nitric acid', 'N O O O H', '01= 02 03 34', { res: 2, na: 1, pol: 1, fact: 'Nitrogen can’t go past 8 electrons, so it carries +1.' }],
    'SO42-': ['Sulfate', 'S O O O O', '01 02 03 04', { usual: 'all single bonds, or two doubles', q: -2, alt: [{ b: '01= 02= 03 04' }], fact: 'You’ll see it drawn with all single bonds, or with two doubles. Both count here.' }],
    'PO43-': ['Phosphate', 'P O O O O', '01 02 03 04', { usual: 'all single bonds, or one double', q: -3, alt: [{ b: '01= 02 03 04' }], fact: 'Part of the backbone of DNA.' }],
    'BrF4-': ['Tetrafluorobromate', 'Br F F F F', '01 02 03 04', { q: -1, lp: { 0: 2 }, fact: 'Two lone pairs sit above and below, leaving a flat square.' }],
    'Br3-': ['Tribromide', 'Br Br Br', '01 02', { q: -1, lp: { 0: 3 }, fact: 'Three lone pairs around the middle leave a straight line.' }]
  };

  /* Skills are the parts you can switch on or off for any run. */
  const SKILLS = [
    { k: 'count', name: 'Electron count', what: 'Add up the valence electrons first' },
    { k: 'lone', name: 'Lone pairs', what: 'Place every valence electron' },
    { k: 'charge', name: 'Formal charge', what: 'Tag each atom with its charge' },
    { k: 'angle', name: 'Bond angles', what: 'Swing the bonds to the right angle' },
    { k: 'shape', name: 'Shape names', what: 'Electron-pair geometry, then molecular structure' },
    { k: 'polar', name: 'Polarity', what: 'Do the pulls cancel?' },
    { k: 'hybrid', name: 'Hybrid orbitals', what: 'sp, sp², sp³ and beyond' }
  ];

  const OS = 'https://openstax.org/books/chemistry-atoms-first-2e/pages/';
  /* Levels run in the order of OpenStax Chemistry: Atoms First 2e. */
  const PARTS = [{ name: 'Atoms', what: 'What an atom is made of, and where its electrons sit.', ids: 'atom measure light jump fill trend'.split(' ') }, { name: 'Ions and bonds', what: 'Why atoms stick together, and what to call them.', ids: 'ionic tug names'.split(' ') }, { name: 'Lewis structures', what: 'The heart of the course. Everything after this uses them.', ids: 'first lone multi chains rules charge resonance'.split(' ') }, { name: 'Shapes and orbitals', what: 'Turn a flat drawing into a real molecule.', ids: 'angle shape polar hybrid sigma mo'.split(' ') }, { name: 'Molecules together', what: 'What makes them stick, melt and move.', ids: 'line forces motion'.split(' ') }, { name: 'Moles and reactions', what: 'Count atoms by weighing them, then react them.', ids: 'mole crack molar types grams recipe energy'.split(' ') }, { name: 'The final', what: '', ids: 'final'.split(' ') }];
  const LEVELS = [
    { id: 'atom', name: 'Build an atom', sec: '2.3', url: OS + '2-3-atomic-structure-and-symbolism', skills: [], tier: 0, kind: 1,
      teach: 'The number of protons tells you the element. Add the neutrons to get the mass number, and subtract the electrons from the protons to get the charge.',
      pool: 'atom:H-2 atom:C-13 atom:C-14 atom:F-19- atom:Na-23+ atom:Mg-24_2+ atom:Cl-37 atom:Cl-35- iso:B iso:Li', boss: 'iso:Cl' },
    { id: 'measure', name: 'Measure up', sec: '1.5', url: OS + '1-5-measurement-uncertainty-accuracy-and-precision', skills: [], tier: 0, kind: 1,
      teach: 'An answer is only as exact as your worst measurement.',
      pool: 'dig:0.00450 dig:20.05 dig:100.0 dig:0.7030 conv:nm conv:mg conv:temp conv:prefix conv:sci', boss: 'conv:density' },
    { id: 'light', name: 'Tune the light', sec: '3.1', url: OS + '3-1-electromagnetic-energy', skills: [], tier: 0, kind: 1,
      teach: 'Shorter wave, higher frequency, more energy. E = hc/λ.',
      pool: 'ph:violet ph:red ph:freq ph:long', boss: 'ph:back' },
    { id: 'jump', name: 'Electron jumps', sec: '3.2', url: OS + '3-2-the-bohr-model', skills: [], tier: 0, kind: 1,
      teach: 'Falling gives off light. Climbing takes it in.',
      pool: 'jump:red jump:teal jump:uv jump:ir', boss: 'jump:up' },
    { id: 'fill', name: 'Fill the orbitals', sec: '3.4', url: OS + '3-4-electronic-structure-of-atoms-electron-configurations', skills: [], tier: 0, kind: 1,
      teach: 'Lowest first. Spread out before you pair up.',
      pool: 'orb:C orb:N orb:O orb:Na orb:P orb:Cl orb:Ca orb:Na+ orb:Cl- orb:Cr qn:1s qn:2s qn:2p qn:3p qn:3d', boss: 'orb:Fe2+' },
    { id: 'trend', name: 'Size and grip', sec: '3.5', url: OS + '3-5-periodic-variations-in-element-properties', skills: [], tier: 0, kind: 1,
      teach: 'More protons pull harder. More shells reach farther.',
      pool: 'size:Na|Al|Cl size:F|Cl|Br size:Li|Na|K size:Mg|S|O size:Na|Na+ size:Cl|Cl- ie:Na|Si|Ar ie:K|Na|Li ie:C|N|O', boss: 'size:O2-|F-|Na+|Mg2+' },
    { id: 'ionic', name: 'Trade electrons', sec: '4.1', url: OS + '4-1-ionic-bonding', skills: [], tier: 0, kind: 1,
      teach: 'Metals give electrons, nonmetals take them. Every charge has to cancel.',
      pool: 'ion:Na|Cl ion:Mg|O ion:Ca|Cl ion:K|O ion:Na|S ion:Al|F ion:Li|N ion:Mg|N', boss: 'ion:Al|O' },
    { id: 'tug', name: 'Tug of war', sec: '4.2', url: OS + '4-2-covalent-bonding', skills: [], tier: 0, kind: 1,
      teach: 'The more electronegative atom hogs the shared electrons.',
      pool: 'tug:HCl tug:H2O tug:NH3 tug:Cl2 tug:CO2 tug:NF3 tug:HF', boss: 'tug:OF2' },
    { id: 'names', name: 'Name that compound', sec: '4.3', url: OS + '4-3-chemical-nomenclature', skills: [], tier: 0, kind: 1,
      teach: 'Metal first? Ions, no prefixes. Two nonmetals? Use mono, di, tri.',
      pool: 'name:CaF2 name:Al2O3 name:FeCl3 name:Na2CO3 name:NH4NO3 name:FeSO4 name:CO2 name:N2O4 name:PCl5 name:SF6 name:HCl name:H2SO4 name:HNO2', boss: 'name:Fe2O3' },
    { id: 'first', name: 'First bonds', sec: '4.4', url: OS + '4-4-lewis-symbols-and-structures', skills: [], tier: 0,
      teach: 'Single bonds only. Hydrogen stays on the outside.',
      pool: 'H2 HCl HF Cl2 H2O H2S NH3 CH4', boss: 'CH3Cl' },
    { id: 'lone', name: 'Lone pairs', sec: '4.4', url: OS + '4-4-lewis-symbols-and-structures', skills: ['count', 'lone'], tier: 0,
      teach: 'Count the valence electrons. Then give every atom 8. Hydrogen wants 2.',
      pool: 'HF Cl2 F2 HBr H2O H2S NH3 PCl3 OF2 NF3 CH4 SiH4 CH3Cl', boss: 'CHCl3' },
    { id: 'multi', name: 'Doubles and triples', sec: '4.4', url: OS + '4-4-lewis-symbols-and-structures', skills: ['count', 'lone'], tier: 0,
      teach: 'Short on electrons? Tap a bond to double or triple it.',
      pool: 'O2 N2 CO2 HCN H2CO CS2 C2H2 C2H4', boss: 'COCl2' },
    { id: 'chains', name: 'Longer chains', sec: '4.4', url: OS + '4-4-lewis-symbols-and-structures', skills: ['count', 'lone'], tier: 1,
      teach: 'Read CH₃CH₂OH left to right: that’s the order. In COOH, both oxygens are on the carbon.',
      pool: 'H2O2 HOCl C2H6 N2H4 CH3OH CH3NH2 HCOOH CH3OCH3 CH3CH2OH', boss: 'CH3COOH' },
    { id: 'rules', name: 'Rule breakers', sec: '4.4', url: OS + '4-4-lewis-symbols-and-structures', skills: ['count', 'lone'], tier: 1,
      teach: 'Some atoms stop short of 8. Some go past it.',
      pool: 'BeH2 BF3 BCl3 NO NO2 PCl5 PF5 SF6 SF4 KrF2', boss: 'ClF3' },
    { id: 'charge', name: 'Formal charge', sec: '4.5', url: OS + '4-5-formal-charges-and-resonance', skills: ['count', 'lone', 'charge'], tier: 1,
      teach: 'Valence electrons − lone electrons − bonds. Fill octets first, then get close to zero.',
      pool: 'OH- NH4+ H3O+ CN- CO O3 SO2 NO2- N2O NO3- CO32- SCN- HCO3- HNO3 PO43-', boss: 'SO42-' },
    { id: 'resonance', name: 'Resonance flip', sec: '4.5', url: OS + '4-5-formal-charges-and-resonance', skills: [], tier: 0, kind: 1,
      teach: 'Move the electrons to draw it another way. Then pick the best drawing.',
      pool: 'res:O3 res:NO2- res:SO2 res:NO3- res:CO32- res:HCO3- res:SCN- best:N2O best:OCN- best:SCN- best:CO2 best:CS2', boss: 'res:benzene' },
    { id: 'angle', name: 'Bond angles', sec: '4.6', url: OS + '4-6-molecular-structure-and-polarity', skills: ['lone', 'angle'], tier: 1,
      teach: 'Two regions 180°, three 120°, four 109.5°. Lone pairs push harder.',
      pool: 'CO2 HCN BF3 H2CO CH4 CCl4 NH3 H2O PCl3 NF3 OF2 SO2 O3 H2S PH3', boss: 'CH3OH' },
    { id: 'shape', name: 'Molecular shapes', sec: '4.6', url: OS + '4-6-molecular-structure-and-polarity', skills: ['lone', 'angle', 'shape'], tier: 1,
      teach: 'Count the regions. Then name what the atoms alone look like.',
      pool: 'CO2 BF3 CH4 NH3 H2O SO2 PCl5 SF6 SF4 ClF3 KrF2 BrF5 Br3-', boss: 'BrF4-' },
    { id: 'polar', name: 'Polar or not', sec: '4.6', url: OS + '4-6-molecular-structure-and-polarity', skills: ['lone', 'shape', 'polar'], tier: 1,
      teach: 'Even shape, equal pulls: nonpolar.',
      pool: 'CO2 CS2 OCS H2O BF3 CCl4 CHCl3 NH3 SO2 CH2Cl2 H2CO SF4 PCl5 KrF2 SF6 BrF5', boss: 'BrF3' },
    { id: 'hybrid', name: 'Hybrid orbitals', sec: '5.2', url: OS + '5-2-hybrid-atomic-orbitals', skills: ['lone', 'angle', 'hybrid'], tier: 1,
      teach: 'Two regions sp, three sp², four sp³. Five and six add d.',
      pool: 'CH4 NH3 H2O BF3 CO2 HCN H2CO C2H4 C2H2 CH3OH PCl5 SF6', boss: 'NH2CH2COOH' },
    { id: 'sigma', name: 'Sigma and pi', sec: '5.3', url: OS + '5-3-multiple-bonds', skills: [], tier: 0, kind: 1,
      teach: 'The first line is sigma. Extra lines are pi.',
      pool: 'sig:N2 sig:C2H4 sig:H2CO sig:C2H2 sig:HCN sig:CO2 sig:propene sig:acetone sig:acetonitrile', boss: 'sig:formamide' },
    { id: 'mo', name: 'Molecular orbitals', sec: '5.4', url: OS + '5-4-molecular-orbital-theory', skills: [], tier: 1, kind: 1,
      teach: 'Bond order = (bonding − antibonding) ÷ 2.', bonus: 'A bonus level. It’s in the book, but UCSC’s summer 2026 schedules for CHEM 3A don’t name it.',
      pool: 'mo:H2 mo:He2 mo:N2 mo:F2 mo:B2 mo:O2+ mo:O2-', boss: 'mo:O2' },
    { id: 'line', name: 'Line drawings', sec: '21.1', url: OS + '21-1-hydrocarbons', skills: [], tier: 0, kind: 1,
      teach: 'Corners are carbons. Missing bonds are hidden hydrogens.',
      pool: 'line:butane line:isobutane line:butene line:propyne line:propanol line:butanone line:cyclohexane line:benzene line:toluene line:isoprene', boss: 'line:vanillin' },
    { id: 'forces', name: 'Sticky molecules', sec: '10.1', url: OS + '10-1-intermolecular-forces', skills: [], tier: 1, kind: 1,
      teach: 'What makes one molecule stick to the next?',
      pool: 'imf:H2O|H2O imf:CH4|CH4 imf:HCl|HCl imf:NH3|H2O imf:H2CO|H2O imf:CH3OCH3|CH3OCH3 imf:CO2|CH4 imf:Na+|H2O bp:H2O|H2S bp:F2|Cl2 bp:HF|HCl bp:C2H6|CH3NH2 bp:CH4|CCl4 bp:CHCl3|CCl4 bp:HCl|HBr boil:CH4|H2S|H2O boil:C2H6|CH3OCH3|CH3CH2OH boil:F2|Cl2|CCl4 boil:HCl|HBr|HF grease:octanol grease:lauric grease:ibuprofen grease:ascorbic grease:lactic dis:NH3|CH4 dis:CH3CH2OH|CCl4 dis:urea|butane dis:CH3OH|C2H6', boss: 'bp:CH3CH2OH|CH3OCH3' },
    { id: 'motion', name: 'Molecules in motion', sec: '8.5', url: OS + '8-5-the-kinetic-molecular-theory', skills: [], tier: 0, kind: 1,
      teach: 'Hotter means faster. Kelvin tracks the average energy of motion.',
      pool: 'kmt:energy kmt:speed kmt:race kmt:squeeze kmt:melt kmt:cool', boss: 'kmt:boil' },
    { id: 'mole', name: 'Count by weighing', sec: '6.1', url: OS + '6-1-formula-mass', skills: [], tier: 0, kind: 1,
      teach: 'One mole is 6.022 × 10²³ of anything.',
      pool: 'mol:H2O mol:CO2 mol:CH4 mol:NaCl mol:NH3 mol:CaCO3', boss: 'mol:C6H12O6' },
    { id: 'crack', name: 'Crack the formula', sec: '6.2', url: OS + '6-2-determining-empirical-and-molecular-formulas', skills: [], tier: 1, kind: 1,
      teach: 'Percent to grams to moles. Then find the smallest whole numbers.', bonus: 'A bonus level. It’s in the book, but UCSC’s summer 2026 schedules for CHEM 3A don’t name it.',
      pool: 'emp:peroxide emp:benzene emp:glucose emp:butane emp:ethanol emp:rust emp:phos', boss: 'emp:caffeine' },
    { id: 'molar', name: 'Mix a solution', sec: '6.3', url: OS + '6-3-molarity', skills: [], tier: 0, kind: 1,
      teach: 'Molarity is moles per liter of solution.',
      pool: 'sol:0.50 sol:0.25 sol:2.0 sol:1.5', boss: 'sol:0.75' },
    { id: 'types', name: 'What kind of reaction', sec: '7.2', url: OS + '7-2-classifying-chemical-reactions', skills: [], tier: 1, kind: 1,
      teach: 'Balance it. Then ask: did a solid form, an acid meet a base, or electrons move?',
      pool: 'bal:H2O bal:NH3 bal:CO2 bal:Al2O3 type:agcl type:pbi type:baso type:neut type:salt type:burn', boss: 'type:zinc' },
    { id: 'grams', name: 'Grams to grams', sec: '7.3', url: OS + '7-3-reaction-stoichiometry', skills: [], tier: 1, kind: 1,
      teach: 'Grams to moles, across the ratio, back to grams.',
      pool: 'gg:H2O gg:MgO gg:NaCl gg:NH3 gg:CO2 gg:Al2O3 gg:Fe2O3', boss: 'gg:C2H6' },
    { id: 'recipe', name: 'What runs out first', sec: '7.4', url: OS + '7-4-reaction-yields', skills: [], tier: 1, kind: 1,
      teach: 'Balance it, find what runs out, work out the yield.',
      pool: 'rx:H2O rx:MgO rx:NaCl rx:NH3 rx:K2O rx:CO2 rx:AlCl3 rx:Al2O3 rx:Fe2O3', boss: 'rx:C2H6' },
    { id: 'energy', name: 'Smash and build', sec: '9.4', url: OS + '9-4-strengths-of-ionic-and-covalent-bonds', skills: [], tier: 0, kind: 1,
      teach: 'Smash the old bonds, make new ones, find ΔH.',
      pool: 'en:HCl en:HF en:H2O en:NH3 en:CH3Cl en:C2H6 en:split en:unwater', boss: 'en:CH3OH' },
    { id: 'final', name: 'The final', sec: '', url: 'https://openstax.org/details/books/chemistry-atoms-first-2e', skills: [], tier: 1, kind: 1,
      teach: 'Long questions that mix everything, like a CHEM 3A final.',
      mix: ['res:NO2- res:NO3- res:CO32-', 'vs:BCl3|NCl3 best:N2O best:OCN- best:SCN-', 'en:H2O en:NH3 en:C2H6 en:CH3Cl en:unwater', 'big:uracil big:thymine big:adenine big:alanine big:urea', 'rx:K2O rx:Al2O3 rx:Fe2O3 rx:MgO', 'ph:violet ph:red ph:freq ph:long ph:back', 'big:cytosine big:dopamine big:serotonin big:acetaminophen big:aspirin big:caffeine'], boss: 'big:capsaicin' }
  ].map((l, i) => ({ ...l, n: i + 1, mix: l.mix && l.mix.map(g => g.split(' ')), pool: l.pool ? l.pool.split(' ') : l.mix.flatMap(g => g.split(' ')) }));

  /* Two ways to play. Guided is the tutor: hints, arrows and three tries. Exam is on your own. Both pick harder or easier problems to match how you're doing (coach.js).
     Exam keeps the number 2 because saved stars are stored by number. */
  const TIERS = [];
  TIERS[0] = { name: 'Guided', what: 'A tutor shows you each step', counts: 1, light: 1, gauge: 1, live: 1, mag: [3, 5], hints: 1, tol: 5, slug: 0, tries: 3 };
  TIERS[2] = { name: 'Exam', what: 'No help, one try, type your answers', counts: 0, light: 0, gauge: 0, live: 0, mag: [0, 0], hints: 0, tol: 3, slug: 1.2, tries: 1 };

  /* The whole book, in Atoms First order. a3 marks chapters that match the CHEM 3A catalog topics. */
  const BOOK = [
    [1, 'Essential Ideas', 1], [2, 'Atoms, Molecules, and Ions', 1], [3, 'Electronic Structure and Periodic Properties of Elements', 1], [4, 'Chemical Bonding and Molecular Geometry', 1],
    [5, 'Advanced Theories of Bonding', 1], [6, 'Composition of Substances and Solutions', 1], [7, 'Stoichiometry of Chemical Reactions', 1], [8, 'Gases', 1], [9, 'Thermochemistry', 1], [10, 'Liquids and Solids', 1],
    [11, 'Solutions and Colloids', 0], [12, 'Thermodynamics', 0], [13, 'Fundamental Equilibrium Concepts', 0], [14, 'Acid-Base Equilibria', 0], [15, 'Equilibria of Other Reaction Classes', 0], [16, 'Electrochemistry', 0],
    [17, 'Kinetics', 0], [18, 'Representative Metals, Metalloids, and Nonmetals', 0], [19, 'Transition Metals and Coordination Chemistry', 0], [20, 'Nuclear Chemistry', 0], [21, 'Organic Chemistry', 0]
  ].map(([n, name, a3]) => ({ n, name, a3 }));

  root.DATA = { ELEMENTS, COMPOUNDS, SKILLS, PARTS, LEVELS, TIERS, BOOK };
})(globalThis);
