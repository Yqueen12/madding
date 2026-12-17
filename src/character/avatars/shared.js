import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const makeMaterial = (color, roughness = 0.82) => new THREE.MeshStandardMaterial({ color, roughness });

export function buildRobloxCharacter({ gender = 'male', hairColor, shirtColor, roundedHead = false } = {}) {
    const female = gender === 'female';
    const root = new THREE.Group();
    root.name = 'characterGroup';
    const materials = {
        shirt: makeMaterial(shirtColor ?? 0x1e2d4a),
        pants: makeMaterial(0x28374d),
        skin: makeMaterial(0xe2b49a),
        hair: makeMaterial(hairColor ?? (female ? 0x38251f : 0x17191f)),
        shoe: makeMaterial(0x15171c),
        sole: makeMaterial(0xf2f2ec),
        white: makeMaterial(0xffffff),
        strap: makeMaterial(0x24558c),
        belt: makeMaterial(0x17191c),
        metal: makeMaterial(0xb7bec8, 0.35)
    };
    const meshes = [];
    const rounded = (parent, name, size, material, position, radius = 0.045) => {
        const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 3, radius), material);
        mesh.name = name;
        mesh.position.set(...position);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        parent.add(mesh);
        meshes.push(mesh);
        return mesh;
    };

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'torsoGroup';
    torsoGroup.position.y = 0.69;
    root.add(torsoGroup);
    const torso = rounded(torsoGroup, 'poloTorso', [0.42, 0.43, 0.23], materials.shirt, [0, 0, 0]);

    // Canvas-printed uniform details are placed as shallow decals on the front (+Z).
    const uniform = document.createElement('canvas');
    uniform.width = 512; uniform.height = 512;
    const ctx = uniform.getContext('2d');
    ctx.fillStyle = '#1e2d4a'; ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#dce4ee'; ctx.beginPath(); ctx.moveTo(205, 16); ctx.lineTo(256, 66); ctx.lineTo(306, 16); ctx.lineTo(277, 7); ctx.lineTo(256, 30); ctx.lineTo(234, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#becbdc'; ctx.fillRect(249, 43, 14, 79);
    ctx.fillStyle = '#172238';
    for (const y of [69, 90, 111]) { ctx.beginPath(); ctx.arc(256, y, 3, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(127, 147, 17, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e2d4a'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('H', 127, 153);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 31px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('HSI', 151, 157);
    const uniformTex = new THREE.CanvasTexture(uniform);
    uniformTex.colorSpace = THREE.SRGBColorSpace;
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.36), new THREE.MeshBasicMaterial({ map: uniformTex, transparent: true, toneMapped: false }));
    decal.name = 'uniformCanvasTexture'; decal.position.set(0, 0.015, 0.117); torsoGroup.add(decal); meshes.push(decal);

    const neck = rounded(torsoGroup, 'neck', [0.13, 0.10, 0.12], materials.skin, [0, 0.265, 0], 0.035);
    const headPivot = new THREE.Group();
    headPivot.name = 'headPivot'; headPivot.position.set(0, 0.32, 0); torsoGroup.add(headPivot);
    if (female) {
        const headMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), materials.skin);
        headMesh.name = 'headMesh'; headMesh.position.set(0, 0.02, 0); headMesh.scale.set(0.195, 0.19, 0.16);
        headMesh.castShadow = true; headMesh.receiveShadow = true; headPivot.add(headMesh); meshes.push(headMesh);
    } else {
        rounded(headPivot, 'headMesh', [0.40, 0.38, 0.32], materials.skin, [0, 0.02, 0], 0.08);
    }

    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = 512; faceCanvas.height = 512;
    const faceCtx = faceCanvas.getContext('2d');
    faceCtx.clearRect(0, 0, 512, 512);
    faceCtx.fillStyle = '#35251f';
    for (const x of [170, 342]) { faceCtx.beginPath(); faceCtx.ellipse(x, 260, 24, 34, 0, 0, Math.PI * 2); faceCtx.fill(); }
    faceCtx.strokeStyle = '#35251f'; faceCtx.lineWidth = 13; faceCtx.lineCap = 'round';
    for (const x of [170, 342]) { faceCtx.beginPath(); faceCtx.moveTo(x - 29, 207); faceCtx.quadraticCurveTo(x, 190, x + 26, 205); faceCtx.stroke(); }
    faceCtx.strokeStyle = '#8e4b43'; faceCtx.lineWidth = 10; faceCtx.beginPath(); faceCtx.arc(256, 301, 42, 0.18, Math.PI - 0.18); faceCtx.stroke();
    if (female) {
        faceCtx.fillStyle = 'rgba(218,118,115,.28)';
        for (const x of [112, 400]) { faceCtx.beginPath(); faceCtx.ellipse(x, 298, 32, 15, 0, 0, Math.PI * 2); faceCtx.fill(); }
    }
    const faceTex = new THREE.CanvasTexture(faceCanvas); faceTex.colorSpace = THREE.SRGBColorSpace;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.31), new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, toneMapped: false }));
    face.name = 'faceCanvas'; face.position.set(0, 0.005, 0.164); headPivot.add(face); meshes.push(face);

    if (!female) {
        rounded(headPivot, 'shortHairCap', [0.41, 0.15, 0.34], materials.hair, [0, 0.185, -0.012], 0.07);
        rounded(headPivot, 'sidePart', [0.21, 0.055, 0.10], materials.hair, [0.08, 0.205, 0.10], 0.025);
        // rounded(headPivot, 'backHair', [0.39, 0.19, 0.10], materials.hair, [0, -0.085, -0.12], 0.04); // Removed back hair for male to be short and neat
    } else {
        // Female reference: short dark-brown bob ending at the jaw, with a side-swept fringe.
        const bobCap = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), materials.hair);
        bobCap.name = 'femaleBobCap'; bobCap.position.set(0, 0.09, -0.015); bobCap.scale.set(0.205, 0.225, 0.17);
        bobCap.castShadow = true; bobCap.receiveShadow = true; headPivot.add(bobCap); meshes.push(bobCap);
        rounded(headPivot, 'femaleBobBack', [0.40, 0.29, 0.14], materials.hair, [0, -0.065, -0.135], 0.065);
        for (const side of [-1, 1]) {
            const lock = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), materials.hair);
            lock.name = 'femaleBobSide'; lock.position.set(side * 0.177, -0.065, -0.005);
            lock.scale.set(0.067, 0.17, 0.105); lock.castShadow = true; lock.receiveShadow = true;
            headPivot.add(lock); meshes.push(lock);
            rounded(headPivot, 'inwardCurledHairEnd', [0.13, 0.075, 0.13], materials.hair, [side * 0.16, -0.17, 0.025], 0.035);
        }
        rounded(headPivot, 'sideSweptFringe', [0.23, 0.065, 0.105], materials.hair, [-0.075, 0.135, 0.105], 0.03).rotation.z = -0.24;
        rounded(headPivot, 'partedFringe', [0.14, 0.045, 0.075], materials.hair, [0.085, 0.165, 0.11], 0.02).rotation.z = 0.16;
    }

    const lanyard = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 6, 20, Math.PI), materials.strap);
    lanyard.name = 'lanyard'; lanyard.rotation.z = Math.PI; lanyard.position.set(0, 0.09, 0.123); torsoGroup.add(lanyard); meshes.push(lanyard);
    rounded(torsoGroup, 'idCard', [0.095, 0.12, 0.018], materials.white, [0.045, -0.13, 0.13], 0.012);
    rounded(torsoGroup, 'idPhoto', [0.052, 0.047, 0.008], materials.strap, [0.045, -0.112, 0.143], 0.006);
    if (!female) {
        rounded(torsoGroup, 'belt', [0.40, 0.055, 0.235], materials.belt, [0, -0.235, 0], 0.012);
        rounded(torsoGroup, 'beltBuckle', [0.065, 0.045, 0.018], materials.metal, [0, -0.235, 0.123], 0.006);
    }

    const limbs = { torsoGroup, headPivot, arms: [], legs: [], meshes, materials, uniformTex, faceTex };
    for (const side of [-1, 1]) {
        const armPivot = new THREE.Group();
        armPivot.name = side < 0 ? 'leftArmPivot' : 'rightArmPivot';
        armPivot.position.set(side * 0.25, 0.18, 0); torsoGroup.add(armPivot);
        rounded(armPivot, 'shortSleeve', [0.16, 0.22, 0.21], materials.shirt, [side * 0.035, -0.11, 0], 0.035);
        rounded(armPivot, 'forearm', [0.12, 0.19, 0.15], materials.skin, [side * 0.06, -0.30, 0], 0.03);
        rounded(armPivot, 'hand', [0.12, 0.10, 0.13], materials.skin, [side * 0.06, -0.43, 0.01], 0.025);
        if (!female && side < 0) rounded(armPivot, 'watch', [0.13, 0.045, 0.15], materials.belt, [side * 0.06, -0.37, 0], 0.012);
        limbs.arms.push(armPivot);

        const legPivot = new THREE.Group();
        legPivot.name = side < 0 ? 'leftLegPivot' : 'rightLegPivot';
        legPivot.position.set(side * 0.105, -0.20, 0); torsoGroup.add(legPivot);
        rounded(legPivot, 'denimLeg', [0.17, 0.39, 0.20], materials.pants, [0, -0.19, 0], 0.025);
        rounded(legPivot, 'sneakerUpper', [0.18, 0.105, 0.29], materials.shoe, [0, -0.405, 0.045], 0.025);
        rounded(legPivot, 'sneakerSole', [0.185, 0.035, 0.30], materials.sole, [0, -0.475, 0.045], 0.009);
        for (let lace = 0; lace < 3; lace++) rounded(legPivot, 'shoeLace', [0.075, 0.012, 0.018], materials.white, [0, -0.36 - lace * 0.018, 0.19], 0.005);
        limbs.legs.push(legPivot);
    }

    // Small stitched pocket on the rear of the pants.
    rounded(torsoGroup, 'backPocket', [0.11, 0.075, 0.012], materials.pants, [0.12, -0.30, -0.108], 0.008);

    // Fits the requested approximate 1.1m avatar scale; root remains at the sole plane.
    root.scale.setScalar(1.606);
    root.position.y = 0.003;
    root.userData.animation = { limbs, time: 0, groundY: 0 };
    root.userData.dispose = () => {
        for (const mesh of meshes) mesh.geometry.dispose();
        for (const material of Object.values(materials)) material.dispose();
        uniformTex.dispose(); faceTex.dispose();
    };
    return root;
}

export function updateCharacterAnimation(character, delta, state, speed = 1, groundY = 0) {
    const data = character.userData.animation;
    if (!data) return;
    data.time += delta;
    data.groundY = groundY;
    const { limbs, time } = data;
    const moving = state === 'WALK' || state === 'RUN';
    const running = state === 'RUN';
    const jumping = state === 'JUMP';
    const wave = state === 'WAVE' || state === 'INTERACT';
    const rate = Math.max(0.1, speed) * (running ? 2.1 : 1.45);
    const phase = time * rate * (running ? 2.3 : 1.65);
    const ease = 1 - Math.exp(-delta * 12);
    const targetBob = moving ? Math.abs(Math.sin(phase)) * (running ? 0.03 : 0.018) : Math.sin(time * 1.8) * 0.006;
    limbs.torsoGroup.position.y = THREE.MathUtils.lerp(limbs.torsoGroup.position.y, 0.69 + targetBob, ease);
    limbs.torsoGroup.rotation.x = THREE.MathUtils.lerp(limbs.torsoGroup.rotation.x, running ? -0.2 : 0, ease);
    limbs.headPivot.rotation.y = THREE.MathUtils.lerp(limbs.headPivot.rotation.y, Math.sin(time * 1.3) * (moving ? 0.035 : 0.06), ease);
    limbs.headPivot.rotation.x = THREE.MathUtils.lerp(limbs.headPivot.rotation.x, running ? -0.1 : 0, ease);

    limbs.legs.forEach((leg, i) => {
        const target = moving ? Math.sin(phase + i * Math.PI) * (running ? 0.55 : 0.32) : Math.sin(time * 1.8 + i) * 0.012;
        leg.rotation.x = THREE.MathUtils.lerp(leg.rotation.x, target, ease);
        leg.position.y = THREE.MathUtils.lerp(leg.position.y, -0.20 + (moving ? Math.max(0, Math.sin(phase + i * Math.PI)) * (running ? 0.04 : 0.018) : 0), ease);
    });
    limbs.arms.forEach((arm, i) => {
        let target = moving ? -Math.sin(phase + i * Math.PI) * (running ? 0.65 : 0.24) : Math.sin(time * 1.8 + i) * 0.035;
        if (jumping) target = -2.65;
        if (wave && i === 1) target = -1.85 + Math.sin(time * 8) * 0.38;
        arm.rotation.x = THREE.MathUtils.lerp(arm.rotation.x, target, ease);
        arm.rotation.z = THREE.MathUtils.lerp(arm.rotation.z, wave && i === 1 ? -0.22 : 0, ease);
    });
}
