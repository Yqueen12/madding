import { buildRobloxCharacter } from './shared.js';

export function createFemaleCharacter(options = {}) {
    return buildRobloxCharacter({ ...options, gender: 'female' });
}
