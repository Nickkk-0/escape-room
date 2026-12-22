/**
 * Canonical Case Generator for "The Midnight Will" — Single-Room Detective Case.
 * Unified 36m × 28m Victorian Manor Hall with 4 interconnected detective areas:
 *   1. Detective Area (SW)
 *   2. Greenhouse (NW)
 *   3. Kitchen (NE)
 *   4. Study & Fireplace (SE)
 */

export function generateMidnightWillMission(seed = 'MIDNIGHT') {
  return {
    seed: String(seed || 'MIDNIGHT'),
    title: 'The Midnight Will',
    story:
      'At 11:30 PM on his 70th birthday, billionaire clockmaker Lord Arthur Vance is found poisoned in his study. Explore all four open areas of Vance Manor Hall within 20 minutes to prove WHO killed him, HOW, WHY, and WHERE the evidence was hidden.',
    suspects: [
      {
        id: 'evelyn',
        name: 'Lady Evelyn Vance',
        role: 'Niece & Gardener',
        digit: 1,
        area: 'greenhouse',
        clearedBy: "Gardener's Log (Greenhouse) — left at 10:30 PM.",
      },
      {
        id: 'croft',
        name: 'Dr. Julian Croft',
        role: 'Family Physician & Foundation Treasurer',
        digit: 2,
        area: 'study',
        guilty: true,
        clearedBy: 'No verified alibi — Cayman Account #8841, medical glove trace, and "J.C." vial.',
      },
      {
        id: 'marcus',
        name: 'Marcus Thorne',
        role: 'Business Partner',
        digit: 3,
        area: 'detective',
        clearedBy: "Footman's Statement (Case Board) — locked out on the rain-soaked Terrace during the storm.",
      },
      {
        id: 'clara',
        name: 'Clara Sterling',
        role: 'Head Housekeeper',
        digit: 4,
        area: 'kitchen',
        clearedBy: 'Kitchen & Tea Log (Kitchen) — left at 10:45 PM, before the 11:05 PM brew.',
      },
    ],
    objective: {
      killer: 'Dr. Julian Croft',
      poison: 'Foxglove Extract (Digitalis)',
      motive: '$250,000 Embezzlement from the Vance Foundation',
      hidingPlace: 'Inside the Study Mantel Clock',
    },
    detective: {
      coronerReport:
        'Clear, odorless poison, mimicked a heart attack. Time of death approximately 11:30 PM.',
      crimeScene:
        'Overturned porcelain teacup on the crime scene tray. Faint botanical sheen along the rim—bring the UV Flashlight to inspect residue across the hall.',
      footmanStatement:
        "Footman's Statement: Marcus Thorne was locked out on the rain-soaked Terrace from 10:40 PM through 11:30 PM during the storm (clears Marcus).",
      safeColumns: [
        {
          index: 0,
          label: 'Digit 1 — WHO (Killer)',
          options: [
            { digit: 1, label: 'Evelyn' },
            { digit: 2, label: 'Dr. Croft' },
            { digit: 3, label: 'Marcus' },
            { digit: 4, label: 'Clara' },
          ],
        },
        {
          index: 1,
          label: 'Digit 2 — HOW (Poison)',
          options: [
            { digit: 1, label: 'Aconite' },
            { digit: 2, label: 'Hemlock' },
            { digit: 3, label: 'Foxglove' },
            { digit: 4, label: 'Belladonna' },
          ],
        },
        {
          index: 2,
          label: 'Digit 3 — WHY (Motive)',
          options: [
            { digit: 1, label: 'Embezzlement' },
            { digit: 2, label: 'Buyout' },
            { digit: 3, label: 'Cut from Will' },
            { digit: 4, label: 'Romance' },
          ],
        },
        {
          index: 3,
          label: 'Digit 4 — WHERE (Hiding Place)',
          options: [
            { digit: 1, label: 'Greenhouse Cabinet' },
            { digit: 2, label: 'Kitchen Pantry' },
            { digit: 3, label: 'Study Fireplace' },
            { digit: 4, label: 'Mantel Clock' },
          ],
        },
      ],
      safeCode: '2314',
    },
    greenhouse: {
      jars: [
        {
          id: 'foxglove',
          itemId: 'jar-foxglove',
          name: 'Foxglove',
          expected: 150,
          actual: 146,
          diff: 4,
          color: '#9b6bff',
          spot: 'NW Planter Bed',
        },
        {
          id: 'hemlock',
          itemId: 'jar-hemlock',
          name: 'Hemlock',
          expected: 200,
          actual: 192,
          diff: 8,
          color: '#34b876',
          spot: 'SW Greenhouse Bench',
        },
        {
          id: 'belladonna',
          itemId: 'jar-belladonna',
          name: 'Belladonna',
          expected: 110,
          actual: 105,
          diff: 5,
          color: '#e04f4f',
          spot: 'NE Greenhouse Planter',
        },
      ],
      cabinetCode: '485',
      twistNote:
        'Leaves clipped at 10:50 PM and carried toward the Kitchen—no stove or boiling gear here.',
      gardenerLog:
        "Gardener's Log: Lady Evelyn Vance finished tending the orchids and left the Greenhouse at 10:30 PM (clears Evelyn).",
      letterHalf1:
        'I uncovered the missing $250,000 from the Vance Foundation. Tomorrow morning I am turning the audit over to the police—',
    },
    kitchen: {
      residueTrail:
        'UV reveals scrubbed botanical residue along the sink drain and medical glove smudges trailing east toward the 4 unmarked bottles.',
      bottles: [
        {
          id: 'hemlock',
          itemId: 'bottle-1',
          num: 1,
          label: 'Unmarked Bottle #1',
          name: 'Hemlock',
          appearance: 'Cloudy White Steam',
          reaction: 'Billows cloudy white steam with a sharp musty odor. Base stamped: HEML.',
          color: '#cbd5e1',
          baseCode: 'HEML',
        },
        {
          id: 'aconite',
          itemId: 'bottle-2',
          num: 2,
          label: 'Unmarked Bottle #2',
          name: 'Aconite',
          appearance: 'Bright Blue Flame',
          reaction: 'Flares into a bright blue flame over the burner. Base stamped: ACON.',
          color: '#3b82f6',
          baseCode: 'ACON',
        },
        {
          id: 'belladonna',
          itemId: 'bottle-3',
          num: 3,
          label: 'Unmarked Bottle #3',
          name: 'Belladonna',
          appearance: 'Amber-Orange Tint',
          reaction: 'Turns a vivid amber-orange in the testing pan. Base stamped: BELL.',
          color: '#f59e0b',
          baseCode: 'BELL',
        },
        {
          id: 'foxglove',
          itemId: 'bottle-4',
          num: 4,
          label: 'Unmarked Bottle #4',
          name: 'Foxglove / Digitalis',
          appearance: 'Crystal Clear & Odorless',
          reaction: 'Remains crystal clear and odorless when heated. Base stamped: DIGI.',
          color: '#e0f2fe',
          baseCode: 'DIGI',
          isPoison: true,
        },
      ],
      pantryCode: 'DIGI',
      teaLog:
        'Kitchen & Tea Log: Clara Sterling left the Kitchen at 10:45 PM (clears Clara). Kettle boiled at 11:05 PM; tea tray carried to the Study at 11:15 PM.',
      teaTime: '11:15 PM',
      matchbook:
        'Study Matchbook & Ash: Singed matchbook from the Study with fresh paper ash—search the Study Fireplace.',
    },
    study: {
      letterHalf2: 'traced directly to Cayman Account #8841 — Dr. Julian Croft',
      uvText: 'Study Strongbox = Account #8841',
      strongboxCode: '8841',
      clockTag:
        'My Mantel Clock runs 5 min FAST — hidden compartment opens at my nightly tea time.',
      mantelTarget: { hour: 11, minute: 20 },
      vialEngraving:
        'Empty Foxglove Vial engraved "J.C." — Dr. Julian Croft’s initials, hidden inside the Study Mantel Clock.',
    },
  };
}
