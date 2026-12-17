import * as THREE from 'three';

/**
 * Helper to retarget Mixamo FBX animation clips (mixamorig:BoneName)
 * onto ReadyPlayerMe / Wolf3D skeletons (BoneName) without root-motion drift.
 */
export class AnimationHelper {
    /**
     * Remaps a Mixamo AnimationClip to match the target Wolf3D skeleton.
     * Preserves track types (QuaternionKeyframeTrack / VectorKeyframeTrack),
     * strips "mixamorig:" prefix, and neutralizes horizontal root-motion on Hips.
     *
     * @param {THREE.AnimationClip} clip
     * @param {THREE.Object3D} targetModel
     * @returns {THREE.AnimationClip}
     */
    static remapMixamoClip(clip, targetModel) {
        const boneMap = new Map();
        targetModel.traverse((node) => {
            if (node.isBone || node.name) {
                boneMap.set(node.name, node);
            }
        });

        const hipsNode = boneMap.get('Hips');
        const restHipsPos = hipsNode ? hipsNode.position.clone() : new THREE.Vector3(0, 1.0, 0);

        const newTracks = [];

        for (let i = 0; i < clip.tracks.length; i++) {
            const oldTrack = clip.tracks[i];
            const dotIndex = oldTrack.name.lastIndexOf('.');
            if (dotIndex === -1) continue;

            const rawNodeName = oldTrack.name.slice(0, dotIndex);
            const property = oldTrack.name.slice(dotIndex + 1);

            // Clean prefixes like "mixamorig:", "mixamorig1:", or "mixamorig"
            const cleanBoneName = rawNodeName
                .replace(/^mixamorig\d*:/i, '')
                .replace(/^mixamorig/i, '');

            if (!boneMap.has(cleanBoneName)) continue;

            // Skip scale tracks to preserve target 1.70m proportions
            if (property === 'scale') continue;

            const newTrackName = `${cleanBoneName}.${property}`;
            const clonedTrack = oldTrack.clone();
            clonedTrack.name = newTrackName;

            // Normalize Hips.position from Mixamo cm (~100) to meters (~1.0)
            // and lock X/Z to rest pose so character moves strictly via physics controller.
            if (cleanBoneName === 'Hips' && property === 'position') {
                const values = clonedTrack.values;
                const firstY = values.length >= 2 ? values[1] : 100;
                const scaleFactor = firstY > 10 ? 0.01 : 1.0;
                const baseY = firstY * scaleFactor;
                const yOffset = restHipsPos.y - baseY;

                for (let j = 0; j < values.length; j += 3) {
                    values[j] = restHipsPos.x;
                    values[j + 1] = values[j + 1] * scaleFactor + yOffset;
                    values[j + 2] = restHipsPos.z;
                }
            }

            newTracks.push(clonedTrack);
        }

        return new THREE.AnimationClip(clip.name || 'clip', clip.duration, newTracks);
    }

    static findBone(model, name) {
        let found = null;
        model.traverse((node) => {
            if (!found && node.isBone && node.name === name) {
                found = node;
            }
        });
        return found;
    }
}
