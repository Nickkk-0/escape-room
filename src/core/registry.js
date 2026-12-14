/**
 * Multi-room plugin registry + stylized upcoming room previews.
 */

const rooms = new Map();

export function registerRoom(plugin) {
  if (!plugin || !plugin.id) {
    throw new Error('Room plugin must define an id');
  }
  rooms.set(plugin.id, plugin);
}

export function getPlayableRooms() {
  return Array.from(rooms.values());
}

export function getRoomById(id) {
  return rooms.get(id) || null;
}

export const COMING_SOON_ROOMS = [
  {
    id: 'abyssal-trench',
    title: 'Abyssal Trench: Leviathan-4',
    subtitle: 'Hadopelagic Research Submersible',
    playersLabel: '4–10 Players',
    durationLabel: '45 Min',
    difficultyLabel: 'Hard',
    description:
      'Hull stress is mounting at 4,200 meters below sea level. Calibrate ballast chambers, decode hydrophone pings, and blow emergency surface tanks.',
    accent: '#2ec4b6',
    emblemSvg: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#07131a"/>
            <stop offset="100%" stop-color="#04080c"/>
          </linearGradient>
        </defs>
        <rect width="400" height="180" fill="url(#seaGrad)"/>
        <circle cx="200" cy="90" r="64" fill="none" stroke="#2ec4b6" stroke-opacity="0.22" stroke-width="1"/>
        <circle cx="200" cy="90" r="42" fill="none" stroke="#2ec4b6" stroke-opacity="0.35" stroke-width="1" stroke-dasharray="4 4"/>
        <path d="M125 95 C125 70, 165 62, 215 62 C255 62, 282 76, 286 92 C282 108, 255 118, 215 118 C165 118, 125 112, 125 95 Z" fill="#13222b" stroke="#2ec4b6" stroke-width="1.5"/>
        <rect x="182" y="46" width="38" height="18" rx="4" fill="#13222b" stroke="#2ec4b6" stroke-width="1.5"/>
        <circle cx="165" cy="90" r="8" fill="#08141a" stroke="#2ec4b6" stroke-width="1.5"/>
        <circle cx="205" cy="90" r="8" fill="#08141a" stroke="#2ec4b6" stroke-width="1.5"/>
        <circle cx="245" cy="90" r="8" fill="#08141a" stroke="#2ec4b6" stroke-width="1.5"/>
        <text x="20" y="28" fill="#607282" font-family="monospace" font-size="11">DEPTH: 4,210 M · LOCKED ARCHIVE</text>
      </svg>
    `,
  },
  {
    id: 'clockwork-vault',
    title: 'The Clockwork Vault',
    subtitle: 'Grand Horologist Depository',
    playersLabel: '4–8 Players',
    durationLabel: '35 Min',
    difficultyLabel: 'Medium',
    description:
      'Locked inside an eccentric inventor’s brass treasury. Synchronize planetary gear ratios, tune Westminster chimes, and release the counterweight latch.',
    accent: '#e8a435',
    emblemSvg: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="400" height="180" fill="#0d0c09"/>
        <g stroke="#e8a435" fill="none" stroke-width="1.5" opacity="0.72">
          <circle cx="155" cy="94" r="40"/>
          <circle cx="155" cy="94" r="14"/>
          <circle cx="228" cy="80" r="28" stroke-dasharray="6 4"/>
          <circle cx="268" cy="116" r="22"/>
          <line x1="155" y1="94" x2="155" y2="62"/>
          <line x1="155" y1="94" x2="178" y2="104"/>
        </g>
        <text x="20" y="28" fill="#8b7346" font-family="monospace" font-size="11">SECTOR: VAULT VII · IN DEVELOPMENT</text>
      </svg>
    `,
  },
  {
    id: 'redwood-manor',
    title: 'Redwood Manor',
    subtitle: 'Stormbound Conservatory',
    playersLabel: '6–10 Players',
    durationLabel: '50 Min',
    difficultyLabel: 'Hard',
    description:
      'A coastal blackout seals the Victorian greenhouse wing. Cross-reference botanical almanacs, wire the telegraph relay, and unlock the cellar gate.',
    accent: '#8da9c4',
    emblemSvg: `
      <svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect width="400" height="180" fill="#0a0e12"/>
        <path d="M120 140 L120 82 L200 42 L280 82 L280 140 Z" fill="#121a21" stroke="#6b8cae" stroke-width="1.5"/>
        <path d="M150 140 L150 96 C150 76, 250 76, 250 96 L250 140" fill="none" stroke="#6b8cae" stroke-width="1.2" opacity="0.6"/>
        <line x1="200" y1="42" x2="200" y2="140" stroke="#6b8cae" stroke-width="1" opacity="0.45"/>
        <line x1="120" y1="108" x2="280" y2="108" stroke="#6b8cae" stroke-width="1" opacity="0.45"/>
        <text x="20" y="28" fill="#607282" font-family="monospace" font-size="11">ARCHIVE: 1924 · COMING SOON</text>
      </svg>
    `,
  },
];
