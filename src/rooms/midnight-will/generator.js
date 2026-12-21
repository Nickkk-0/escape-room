/**
 * Canonical Case Generator for "The Midnight Will" (20-Minute Express Edition — 6 Players, 4 Rooms).
 * Faithfully matches every clue, prop, suspect, item chain, and solution in the_midnight_will.md.
 */

export function generateMidnightWillMission(seed = 'MIDNIGHT') {
  return {
    seed: String(seed || 'MIDNIGHT'),
    title: 'The Midnight Will',
    story:
      'At 11:30 PM on his 70th birthday, billionaire clockmaker Lord Arthur Vance is found poisoned in his locked study. Anticipating murder, Vance rigged Vance Manor’s 4 central rooms with a 20-minute security lockdown.',
    suspects: [
      { id: 'evelyn', name: 'Lady Evelyn Vance', role: 'Niece & Botanist', digit: 1 },
      { id: 'croft', name: 'Dr. Julian Croft', role: 'Family Physician & Foundation Treasurer', digit: 2 },
      { id: 'marcus', name: 'Marcus Thorne', role: 'Business Partner', digit: 3 },
      { id: 'clara', name: 'Clara Sterling', role: 'Head Housekeeper', digit: 4 },
    ],
    objective: {
      killer: 'Dr. Julian Croft',
      poison: 'Foxglove Extract (Digitalis)',
      motive: '$250,000 Embezzlement from the Vance Foundation',
      hidingPlace: 'Inside the Study Mantel Clock',
    },
    foyer: {
      guestbook: [
        { role: 'Physician', name: 'Dr. Julian Croft', seat: 3 },
        { role: 'Partner', name: 'Marcus Thorne', seat: 7 },
        { role: 'Niece', name: 'Lady Evelyn Vance', seat: 2 },
        { role: 'Housekeeper', name: 'Clara Sterling', seat: 'On Duty' },
      ],
      seatingPlaque: 'Physician – Partner – Niece',
      seatingCode: '372',
      hourClue: 'Hour of death: 11',
      // Displayed out of Roman-numeral order so players order I → IV to spell TIME
      portraits: [
        {
          id: 'croft',
          roman: 'III',
          order: 3,
          name: 'Dr. Julian Croft',
          subtitle: 'Physician & Treasurer',
          nameplatePrefix: 'DR. CROFT · FA',
          underlined: 'M',
          nameplateSuffix: 'ILY PHYSICIAN',
          accent: '#6a4c93',
        },
        {
          id: 'marcus',
          roman: 'I',
          order: 1,
          name: 'Marcus Thorne',
          subtitle: 'Business Partner',
          nameplatePrefix: 'MARCUS ',
          underlined: 'T',
          nameplateSuffix: 'HORNE',
          accent: '#8c5a3c',
        },
        {
          id: 'clara',
          roman: 'IV',
          order: 4,
          name: 'Clara Sterling',
          subtitle: 'Head Housekeeper',
          nameplatePrefix: 'CLARA ST',
          underlined: 'E',
          nameplateSuffix: 'RLING',
          accent: '#64748b',
        },
        {
          id: 'evelyn',
          roman: 'II',
          order: 2,
          name: 'Lady Evelyn Vance',
          subtitle: 'Niece & Botanist',
          nameplatePrefix: 'EVELYN VANCE · N',
          underlined: 'I',
          nameplateSuffix: 'ECE',
          accent: '#2f7a58',
        },
      ],
      cryptexCode: 'TIME',
      minuteClue: 'Half past the hour: 30',
      clockTarget: { hour: 11, minute: 30 },
    },
    conservatory: {
      jars: [
        { id: 'foxglove', name: 'Foxglove', expected: 150, actual: 146, diff: 4, color: '#9b6bff', note: 'Missing 4g!' },
        { id: 'hemlock', name: 'Hemlock', expected: 200, actual: 192, diff: 8, color: '#34b876', note: '' },
        { id: 'belladonna', name: 'Belladonna', expected: 110, actual: 105, diff: 5, color: '#e04f4f', note: '' },
      ],
      scaleCode: '485',
      valveChartLeft: 'North = 3, East = 1',
      valveChartRight: 'South = 4, West = 2',
      blueprintCode: 'LEAF',
      gardenerNote: "Gardener's Note: Lady Evelyn was pruning orchids at 11:10–11:25 PM (clears Evelyn's alibi).",
      valveTarget: { north: 3, east: 1, south: 4, west: 2 },
    },
    library: {
      floorPlan: [
        { num: 0, name: 'Study' },
        { num: 2, name: 'Terrace' },
        { num: 6, name: 'Kitchen' },
        { num: 9, name: 'Conservatory' },
      ],
      witnessSlips: [
        { text: 'Clara never left the Kitchen (6).', status: 'Cleared' },
        { text: 'Marcus was soaked on the Terrace (2).', status: 'Cleared' },
        { text: 'Evelyn was in the Conservatory (9).', status: 'Cleared' },
        { text: 'Butler: Library was empty at 11:05—Dr. Croft lied! A shadow left the Study (0) at 11:15.', status: 'Contradiction' },
      ],
      alibiPlaque: 'Housekeeper – Partner – Physician – Niece',
      alibiCode: '6209',
      coronerNote: 'Clear, odorless, mimicked cardiac arrest',
      butlerLog: 'Killer left the Study at 11:15 PM (accurate hallway clock).',
      vials: [
        { id: 'aconite', num: 1, name: 'Aconite', appearance: 'Blue', color: '#3b82f6', baseCode: 'ACON' },
        { id: 'arsenic', num: 2, name: 'Arsenic', appearance: 'Cloudy', color: '#cbd5e1', baseCode: 'ARSE' },
        { id: 'belladonna', num: 3, name: 'Belladonna', appearance: 'Amber', color: '#f59e0b', baseCode: 'BELL' },
        {
          id: 'foxglove',
          num: 4,
          name: 'Foxglove / Digitalis',
          appearance: 'Clear & Odorless',
          color: '#e0f2fe',
          baseCode: 'DIGI',
          isPoison: true,
        },
      ],
      toxicologyCode: 'DIGI',
      bookPart1: '1. Crimson, 2. Gold',
      bookPart2: '3. Navy, 4. Emerald',
      books: [
        { id: 'navy', label: 'Navy', title: 'Maritime Law', hex: '#2f5aa8' },
        { id: 'crimson', label: 'Crimson', title: 'Toxic Botany', hex: '#c83e4d' },
        { id: 'emerald', label: 'Emerald', title: 'Conservatory Ledger', hex: '#2a9d6f' },
        { id: 'gold', label: 'Gold', title: 'Vance Horology', hex: '#e8a435' },
      ],
      bookSequence: ['crimson', 'gold', 'navy', 'emerald'],
    },
    study: {
      fragment1: 'Vance Foundation Audit: $250,000 Embezzled',
      fragment2: 'Cayman Account #8841 — Dr. Julian Croft',
      uvText: 'Mantel Box = Account #',
      ledgerCode: '8841',
      clockTag: 'Runs 5 min FAST',
      butlerTime: '11:15 PM',
      mantelTarget: { hour: 11, minute: 20 },
      safeColumns: [
        {
          index: 0,
          label: 'Digit 1 — The Killer',
          options: [
            { digit: 1, label: 'Evelyn' },
            { digit: 2, label: 'Dr. Croft' },
            { digit: 3, label: 'Marcus' },
            { digit: 4, label: 'Clara' },
          ],
        },
        {
          index: 1,
          label: 'Digit 2 — The Poison',
          options: [
            { digit: 1, label: 'Aconite' },
            { digit: 2, label: 'Arsenic' },
            { digit: 3, label: 'Foxglove' },
            { digit: 4, label: 'Belladonna' },
          ],
        },
        {
          index: 2,
          label: 'Digit 3 — The Motive',
          options: [
            { digit: 1, label: 'Embezzlement' },
            { digit: 2, label: 'Buyout' },
            { digit: 3, label: 'Cut from Will' },
            { digit: 4, label: 'Romance' },
          ],
        },
        {
          index: 3,
          label: 'Digit 4 — Hiding Place',
          options: [
            { digit: 1, label: 'Conservatory' },
            { digit: 2, label: 'Library' },
            { digit: 3, label: 'Kitchen' },
            { digit: 4, label: 'Mantel Clock' },
          ],
        },
      ],
      safeCode: '2314',
    },
  };
}
