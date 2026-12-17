import { buildRobloxCharacter } from './shared.js';

export function createMaleCharacter(options = {}) {
    return buildRobloxCharacter({ ...options, gender: 'male' });
}
