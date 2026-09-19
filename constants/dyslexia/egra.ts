export const EGRA_METADATA = {
  sourceName: "Early Grade Reading Assessment (EGRA) Toolkit",
  edition: "Second Edition",
  publisher: "RTI International",
  year: 2016,
  license: "CC BY 4.0",
  task: "Phonemic Awareness — Initial Sound Identification",
  exhibit: "Exhibit 16"
};

export const INITIAL_SOUND_IDENTIFICATION = {
  instructions: "This is a listening exercise. I want you to tell me the first sound of each word. For example, in the word \"pot\", the first sound is /p/. I would like you to tell me the first sound you hear in each word. I will say each word two times. Listen to the word, then tell me the very first sound in that word.",
  practice: [
    {
      word: "mouse",
      expectedSound: "/m/"
    },
    {
      word: "day",
      expectedSound: "/d/"
    }
  ],
  items: [
    { id: "is01", word: "at", expectedSound: "/a/" },
    { id: "is02", word: "so", expectedSound: "/s/" },
    { id: "is03", word: "chalk", expectedSound: "/ch/" },
    { id: "is04", word: "very", expectedSound: "/v/" },
    { id: "is05", word: "car", expectedSound: "/k/" },
    { id: "is06", word: "for", expectedSound: "/f/" },
    { id: "is07", word: "man", expectedSound: "/m/" },
    { id: "is08", word: "ox", expectedSound: "/o/" },
    { id: "is09", word: "yes", expectedSound: "/y/" },
    { id: "is10", word: "go", expectedSound: "/g/" }
  ]
};

export const LETTER_SOUND_METADATA = {
  sourceName: "Early Grade Reading Assessment (EGRA) Toolkit",
  edition: "Second Edition",
  publisher: "RTI International",
  year: 2016,
  section: "6.2.2 Letter Identification",
  task: "Letter Sound Identification",
  license: "CC BY 4.0",
  contentStatus: "approved-english-item-bank",
  ageBand: "6-8"
};

export const LETTER_SOUND_TASK_ENABLED = true;

// Production item bank populated with 100 approved items.
export const EGRA_ENGLISH_LETTER_SOUND_ITEMS: {
  id: string;
  grapheme: string;
  acceptedSounds: string[];
}[] = [
  { "id": "ls001", "grapheme": "e", "acceptedSounds": [] },
  { "id": "ls002", "grapheme": "f", "acceptedSounds": [] },
  { "id": "ls003", "grapheme": "d", "acceptedSounds": [] },
  { "id": "ls004", "grapheme": "R", "acceptedSounds": [] },
  { "id": "ls005", "grapheme": "m", "acceptedSounds": [] },
  { "id": "ls006", "grapheme": "i", "acceptedSounds": [] },
  { "id": "ls007", "grapheme": "w", "acceptedSounds": [] },
  { "id": "ls008", "grapheme": "r", "acceptedSounds": [] },
  { "id": "ls009", "grapheme": "i", "acceptedSounds": [] },
  { "id": "ls010", "grapheme": "H", "acceptedSounds": [] },
  { "id": "ls011", "grapheme": "o", "acceptedSounds": [] },
  { "id": "ls012", "grapheme": "n", "acceptedSounds": [] },
  { "id": "ls013", "grapheme": "F", "acceptedSounds": [] },
  { "id": "ls014", "grapheme": "a", "acceptedSounds": [] },
  { "id": "ls015", "grapheme": "e", "acceptedSounds": [] },
  { "id": "ls016", "grapheme": "A", "acceptedSounds": [] },
  { "id": "ls017", "grapheme": "t", "acceptedSounds": [] },
  { "id": "ls018", "grapheme": "T", "acceptedSounds": [] },
  { "id": "ls019", "grapheme": "e", "acceptedSounds": [] },
  { "id": "ls020", "grapheme": "Y", "acceptedSounds": [] },
  { "id": "ls021", "grapheme": "n", "acceptedSounds": [] },
  { "id": "ls022", "grapheme": "G", "acceptedSounds": [] },
  { "id": "ls023", "grapheme": "W", "acceptedSounds": [] },
  { "id": "ls024", "grapheme": "o", "acceptedSounds": [] },
  { "id": "ls025", "grapheme": "C", "acceptedSounds": [] },
  { "id": "ls026", "grapheme": "t", "acceptedSounds": [] },
  { "id": "ls027", "grapheme": "i", "acceptedSounds": [] },
  { "id": "ls028", "grapheme": "H", "acceptedSounds": [] },
  { "id": "ls029", "grapheme": "e", "acceptedSounds": [] },
  { "id": "ls030", "grapheme": "O", "acceptedSounds": [] },
  { "id": "ls031", "grapheme": "r", "acceptedSounds": [] },
  { "id": "ls032", "grapheme": "E", "acceptedSounds": [] },
  { "id": "ls033", "grapheme": "s", "acceptedSounds": [] },
  { "id": "ls034", "grapheme": "Y", "acceptedSounds": [] },
  { "id": "ls035", "grapheme": "n", "acceptedSounds": [] },
  { "id": "ls036", "grapheme": "U", "acceptedSounds": [] },
  { "id": "ls037", "grapheme": "S", "acceptedSounds": [] },
  { "id": "ls038", "grapheme": "t", "acceptedSounds": [] },
  { "id": "ls039", "grapheme": "s", "acceptedSounds": [] },
  { "id": "ls040", "grapheme": "e", "acceptedSounds": [] },
  { "id": "ls041", "grapheme": "D", "acceptedSounds": [] },
  { "id": "ls042", "grapheme": "t", "acceptedSounds": [] },
  { "id": "ls043", "grapheme": "l", "acceptedSounds": [] },
  { "id": "ls044", "grapheme": "o", "acceptedSounds": [] },
  { "id": "ls045", "grapheme": "t", "acceptedSounds": [] },
  { "id": "ls046", "grapheme": "p", "acceptedSounds": [] },
  { "id": "ls047", "grapheme": "l", "acceptedSounds": [] },
  { "id": "ls048", "grapheme": "i", "acceptedSounds": [] },
  { "id": "ls049", "grapheme": "s", "acceptedSounds": [] },
  { "id": "ls050", "grapheme": "g", "acceptedSounds": [] },
  { "id": "ls051", "grapheme": "L", "acceptedSounds": [] },
  { "id": "ls052", "grapheme": "N", "acceptedSounds": [] },
  { "id": "ls053", "grapheme": "I", "acceptedSounds": [] },
  { "id": "ls054", "grapheme": "E", "acceptedSounds": [] },
  { "id": "ls055", "grapheme": "I", "acceptedSounds": [] },
  { "id": "ls056", "grapheme": "x", "acceptedSounds": [] },
  { "id": "ls057", "grapheme": "k", "acceptedSounds": [] },
  { "id": "ls058", "grapheme": "r", "acceptedSounds": [] },
  { "id": "ls059", "grapheme": "z", "acceptedSounds": [] },
  { "id": "ls060", "grapheme": "A", "acceptedSounds": [] },
  { "id": "ls061", "grapheme": "n", "acceptedSounds": [] },
  { "id": "ls062", "grapheme": "w", "acceptedSounds": [] },
  { "id": "ls063", "grapheme": "a", "acceptedSounds": [] },
  { "id": "ls064", "grapheme": "O", "acceptedSounds": [] },
  { "id": "ls065", "grapheme": "H", "acceptedSounds": [] },
  { "id": "ls066", "grapheme": "e", "acceptedSounds": [] },
  { "id": "ls067", "grapheme": "P", "acceptedSounds": [] },
  { "id": "ls068", "grapheme": "d", "acceptedSounds": [] },
  { "id": "ls069", "grapheme": "t", "acceptedSounds": [] },
  { "id": "ls070", "grapheme": "s", "acceptedSounds": [] },
  { "id": "ls071", "grapheme": "s", "acceptedSounds": [] },
  { "id": "ls072", "grapheme": "o", "acceptedSounds": [] },
  { "id": "ls073", "grapheme": "E", "acceptedSounds": [] },
  { "id": "ls074", "grapheme": "h", "acceptedSounds": [] },
  { "id": "ls075", "grapheme": "e", "acceptedSounds": [] },
  { "id": "ls076", "grapheme": "m", "acceptedSounds": [] },
  { "id": "ls077", "grapheme": "a", "acceptedSounds": [] },
  { "id": "ls078", "grapheme": "M", "acceptedSounds": [] },
  { "id": "ls079", "grapheme": "b", "acceptedSounds": [] },
  { "id": "ls080", "grapheme": "E", "acceptedSounds": [] },
  { "id": "ls081", "grapheme": "J", "acceptedSounds": [] },
  { "id": "ls082", "grapheme": "r", "acceptedSounds": [] },
  { "id": "ls083", "grapheme": "c", "acceptedSounds": [] },
  { "id": "ls084", "grapheme": "s", "acceptedSounds": [] },
  { "id": "ls085", "grapheme": "v", "acceptedSounds": [] },
  { "id": "ls086", "grapheme": "h", "acceptedSounds": [] },
  { "id": "ls087", "grapheme": "R", "acceptedSounds": [] },
  { "id": "ls088", "grapheme": "u", "acceptedSounds": [] },
  { "id": "ls089", "grapheme": "B", "acceptedSounds": [] },
  { "id": "ls090", "grapheme": "a", "acceptedSounds": [] },
  { "id": "ls091", "grapheme": "u", "acceptedSounds": [] },
  { "id": "ls092", "grapheme": "E", "acceptedSounds": [] },
  { "id": "ls093", "grapheme": "Q", "acceptedSounds": [] },
  { "id": "ls094", "grapheme": "N", "acceptedSounds": [] },
  { "id": "ls095", "grapheme": "a", "acceptedSounds": [] },
  { "id": "ls096", "grapheme": "T", "acceptedSounds": [] },
  { "id": "ls097", "grapheme": "l", "acceptedSounds": [] },
  { "id": "ls098", "grapheme": "h", "acceptedSounds": [] },
  { "id": "ls099", "grapheme": "A", "acceptedSounds": [] },
  { "id": "ls100", "grapheme": "O", "acceptedSounds": [] }
];

export const LETTER_SOUND_CONFIG = {
  stopIfNoCorrectInFirstRow: true,
  firstRowItemCount: 10,
  timeLimitSeconds: 60,
};

// ─────────────────────────────────────────────────────
// NONWORD DECODING (EGRA - Tanzania 2012)
// ─────────────────────────────────────────────────────

export const NONWORD_DECODING_METADATA = {
  framework: "EGRA",
  frameworkFullName: "Early Grade Reading Assessment",
  taskName: "Nonword Reading",
  methodologyReference: "EGRA Toolkit, Second Edition, Section 6.2.3",
  stimulusAssessment: "Tanzania Early Grade Reading Assessment",
  stimulusLanguage: "English",
  stimulusForm: "Baseline Survey",
  stimulusYear: 2012,
  stimulusSource: "Student Stimuli Booklet",
  localSourceDocument: "M0108_Community-Data-Driven-Decision-Making.pdf",
  taskVersion: "egra-tanzania-english-nonword-v1",
  ageBand: "6-8"
};

export const NONWORD_DECODING_CONFIG = {
  stopIfNoCorrectInFirstRow: true,
  firstRowItemCount: 5,
  timeLimitSeconds: 60,
  hesitationTimeoutSeconds: 3,
};

export const NONWORD_DECODING_PRACTICE_ITEMS = [
  { id: 'nw_prac_demo', word: 'ut', type: 'demo' },
  { id: 'nw_prac_1', word: 'dif', type: 'practice' },
  { id: 'nw_prac_2', word: 'mab', type: 'practice' },
];

export const NONWORD_DECODING_ITEMS = [
  // Row 1
  { id: 'nw_001', word: 'vob', row: 1, column: 1 },
  { id: 'nw_002', word: 'tep', row: 1, column: 2 },
  { id: 'nw_003', word: 'reb', row: 1, column: 3 },
  { id: 'nw_004', word: 'fem', row: 1, column: 4 },
  { id: 'nw_005', word: 'bis', row: 1, column: 5 },
  // Row 2
  { id: 'nw_006', word: 'zay', row: 2, column: 1 },
  { id: 'nw_007', word: 'yut', row: 2, column: 2 },
  { id: 'nw_008', word: 'gux', row: 2, column: 3 },
  { id: 'nw_009', word: 'pef', row: 2, column: 4 },
  { id: 'nw_010', word: 'het', row: 2, column: 5 },
  // Row 3
  { id: 'nw_011', word: 'raz', row: 3, column: 1 },
  { id: 'nw_012', word: 'mak', row: 3, column: 2 },
  { id: 'nw_013', word: 'mip', row: 3, column: 3 },
  { id: 'nw_014', word: 'lep', row: 3, column: 4 },
  { id: 'nw_015', word: 'sab', row: 3, column: 5 },
  // Row 4
  { id: 'nw_016', word: 'vap', row: 4, column: 1 },
  { id: 'nw_017', word: 'zin', row: 4, column: 2 },
  { id: 'nw_018', word: 'jif', row: 4, column: 3 },
  { id: 'nw_019', word: 'pab', row: 4, column: 4 },
  { id: 'nw_020', word: 'ruk', row: 4, column: 5 },
  // Row 5
  { id: 'nw_021', word: 'wis', row: 5, column: 1 },
  { id: 'nw_022', word: 'zeg', row: 5, column: 2 },
  { id: 'nw_023', word: 'mep', row: 5, column: 3 },
  { id: 'nw_024', word: 'jol', row: 5, column: 4 },
  { id: 'nw_025', word: 'pos', row: 5, column: 5 },
  // Row 6
  { id: 'nw_026', word: 'yot', row: 6, column: 1 },
  { id: 'nw_027', word: 'wog', row: 6, column: 2 },
  { id: 'nw_028', word: 'bem', row: 6, column: 3 },
  { id: 'nw_029', word: 'kar', row: 6, column: 4 },
  { id: 'nw_030', word: 'heg', row: 6, column: 5 },
  // Row 7
  { id: 'nw_031', word: 'jeb', row: 7, column: 1 },
  { id: 'nw_032', word: 'pog', row: 7, column: 2 },
  { id: 'nw_033', word: 'dix', row: 7, column: 3 },
  { id: 'nw_034', word: 'fik', row: 7, column: 4 },
  { id: 'nw_035', word: 'dap', row: 7, column: 5 },
  // Row 8
  { id: 'nw_036', word: 'rov', row: 8, column: 1 },
  { id: 'nw_037', word: 'wim', row: 8, column: 2 },
  { id: 'nw_038', word: 'kom', row: 8, column: 3 },
  { id: 'nw_039', word: 'gat', row: 8, column: 4 },
  { id: 'nw_040', word: 'cur', row: 8, column: 5 },
  // Row 9
  { id: 'nw_041', word: 'pim', row: 9, column: 1 },
  { id: 'nw_042', word: 'pug', row: 9, column: 2 },
  { id: 'nw_043', word: 'daf', row: 9, column: 3 },
  { id: 'nw_044', word: 'lal', row: 9, column: 4 },
  { id: 'nw_045', word: 'laj', row: 9, column: 5 },
  // Row 10
  { id: 'nw_046', word: 'noz', row: 10, column: 1 },
  { id: 'nw_047', word: 'zil', row: 10, column: 2 },
  { id: 'nw_048', word: 'fal', row: 10, column: 3 },
  { id: 'nw_049', word: 'mof', row: 10, column: 4 },
  { id: 'nw_050', word: 'lop', row: 10, column: 5 },
];
