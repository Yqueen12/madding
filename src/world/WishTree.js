import * as THREE from 'three';
import { DEPARTMENTS } from '../api/WishesAPI.js';

const DEPARTMENT_COLORS = {
    IT: 0x2563eb,
    Marketing: 0x2563eb,
    Produksi: 0x2563eb,
    Finance: 0x2563eb,
    HR: 0x2563eb
};

/**
 * The giant 14m glowing Wish Tree with hundreds of golden heart-shaped
 * wish leaves rendered in InstancedMesh, plus sakura-style canopy,
 * CatmullRom roots, and drifting fireflies.
 */
export class WishTree {
    constructor(scene, physicsWorld, textures) {
        this.scene = scene;
        this.physicsWorld = physicsWorld;
        this.textures = textures;

        this.group = new THREE.Group();
        this.group.position.set(0, 0, 0);
        this.scene.add(this.group);

        this.leafMesh = null;
        this.leafData = []; // { wishId, matrix index, position }
        this.wishIndexById = new Map();
        this.fireflies = null;
        this.fireflyBase = null;
        this.isReady = false;
    }

    async build(onProgress) {
        if (onProgress) onProgress(0.3, 'Membangun Pohon Harapan raksasa...');

        this._buildPlinth();
        this._buildRoots();
        this._buildTrunkAndBranches();
        this._buildCanopy();

        if (onProgress) onProgress(0.45, 'Menumbuhkan daun harapan emas...');

        this._buildWishLeaves();
        this._buildFireflies();
        this._buildWarmLights();

        // Physics colliders: trunk + branch trunk
        this.physicsWorld.addCylinderCollider(0, 3.5, 0, 3.5, 1.35);

        // Camera collision meshes so the camera never clips through the trunk
        this.group.traverse((obj) => {
            if (obj.isMesh && obj.userData.isCameraBlocker) {
                this.physicsWorld.registerCameraCollider(obj);
            }
        });

        this.isReady = true;
    }

    _buildPlinth() {
        // Tiered circular plaza plinth so character can walk up smooth steps (grounding test)
        const tiers = [
            { r: 9.5, h: 0.16, y: 0.08 },
            { r: 7.6, h: 0.16, y: 0.24 },
            { r: 5.8, h: 0.16, y: 0.40 }
        ];

        const stoneTex = this.textures.createPavingTextures(4, 4);
        const mat = new THREE.MeshStandardMaterial({
            map: stoneTex.map,
            bumpMap: stoneTex.bumpMap,
            bumpScale: 0.015,
            color: 0xcfc6b8,
            roughness: 0.85
        });

        this.plinthMeshes = [];
        for (const t of tiers) {
            const geo = new THREE.CylinderGeometry(t.r, t.r + 0.18, t.h, 64);
            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = t.y;
            mesh.receiveShadow = true;
            mesh.castShadow = true;
            this.group.add(mesh);
            this.plinthMeshes.push(mesh);
            this.physicsWorld.registerGroundMesh(mesh);
        }

        // Physics box colliders for steps (Rapier side)
        for (const t of tiers) {
            this.physicsWorld.addCylinderCollider(0, t.y, 0, t.h * 0.5, t.r);
        }
    }

    _buildRoots() {
        const bark = this.textures.createBarkTextures(2, 4);
        const rootMat = new THREE.MeshStandardMaterial({
            map: bark.map,
            bumpMap: bark.bumpMap,
            bumpScale: 0.03,
            color: 0x6b4b32,
            roughness: 0.95
        });

        const rootCount = 9;
        for (let i = 0; i < rootCount; i++) {
            const angle = (i / rootCount) * Math.PI * 2 + Math.random() * 0.35;
            const reach = 3.6 + Math.random() * 2.4;

            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(Math.cos(angle) * 0.5, 0.55, Math.sin(angle) * 0.5),
                new THREE.Vector3(Math.cos(angle) * reach * 0.35, 0.32, Math.sin(angle) * reach * 0.35),
                new THREE.Vector3(Math.cos(angle) * reach * 0.7, 0.08, Math.sin(angle) * reach * 0.7),
                new THREE.Vector3(Math.cos(angle) * reach, 0.0, Math.sin(angle) * reach)
            ]);

            const geo = new THREE.TubeGeometry(curve, 14, 0.34 - i * 0.012, 7, false);
            // Flatten tube vertically so roots hug the ground
            geo.scale(1, 0.55, 1);
            const mesh = new THREE.Mesh(geo, rootMat);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData.isCameraBlocker = true;
            this.group.add(mesh);
        }
    }

    _buildTrunkAndBranches() {
        const bark = this.textures.createBarkTextures(2, 7);
        const trunkMat = new THREE.MeshStandardMaterial({
            map: bark.map,
            bumpMap: bark.bumpMap,
            bumpScale: 0.04,
            color: 0x7a5638,
            roughness: 0.92
        });

        // Main trunk: Lathe profile widening at base, tapering to 14m
        const pts = [];
        const segments = 26;
        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            // radius profile
            const r = 1.55 * Math.pow(1 - t, 0.55) + 0.22 + Math.sin(t * 9) * 0.045;
            pts.push(new THREE.Vector2(Math.max(0.18, r), t * 14));
        }
        const trunkGeo = new THREE.LatheGeometry(pts, 40);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.castShadow = true;
        trunk.receiveShadow = true;
        trunk.userData.isCameraBlocker = true;
        this.group.add(trunk);
        this.trunk = trunk;

        // Major branches via CatmullRomCurve3 + TubeGeometry
        const branchCount = 7;
        this.branchTips = [];
        for (let i = 0; i < branchCount; i++) {
            const angle = (i / branchCount) * Math.PI * 2 + Math.random() * 0.4;
            const startY = 7.4 + Math.random() * 3.2;
            const spread = 4.2 + Math.random() * 2.6;
            const lift = 2.2 + Math.random() * 2.0;

            const curve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(Math.cos(angle) * 0.5, startY, Math.sin(angle) * 0.5),
                new THREE.Vector3(Math.cos(angle) * spread * 0.4, startY + lift * 0.35, Math.sin(angle) * spread * 0.4),
                new THREE.Vector3(Math.cos(angle) * spread * 0.75, startY + lift * 0.75, Math.sin(angle) * spread * 0.75),
                new THREE.Vector3(Math.cos(angle) * spread, startY + lift, Math.sin(angle) * spread)
            ]);

            const geo = new THREE.TubeGeometry(curve, 16, 0.3, 7, false);
            const mesh = new THREE.Mesh(geo, trunkMat);
            mesh.castShadow = true;
            mesh.userData.isCameraBlocker = true;
            this.group.add(mesh);

            this.branchTips.push(new THREE.Vector3(
                Math.cos(angle) * spread,
                startY + lift,
                Math.sin(angle) * spread
            ));
        }
    }

    _buildCanopy() {
        // Layered leaf-cluster canopy using InstancedMesh of low-poly spheres
        const clusterCount = 130;
        const geo = new THREE.IcosahedronGeometry(1, 1);

        // Vertex displacement for organic cluster look
        const pos = geo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
            const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
            const n = 1 + (Math.sin(x * 7.1) + Math.cos(y * 6.3) + Math.sin(z * 5.7)) * 0.08;
            pos.setXYZ(i, x * n, y * n * 0.8, z * n);
        }
        geo.computeVertexNormals();

        const mat = new THREE.MeshStandardMaterial({
            color: 0x3f7d3a,
            roughness: 0.9,
            flatShading: false
        });

        this.canopyMesh = new THREE.InstancedMesh(geo, mat, clusterCount);
        this.canopyMesh.castShadow = true;
        this.canopyMesh.receiveShadow = true;

        const dummy = new THREE.Object3D();
        const color = new THREE.Color();

        for (let i = 0; i < clusterCount; i++) {
            // Distribute clusters in an ellipsoid crown from y=8 to y=15
            const u = Math.random();
            const v = Math.random();
            const theta = 2 * Math.PI * u;
            const phi = Math.acos(2 * v - 1);
            const radius = 5.6 + Math.random() * 2.4;

            const x = Math.sin(phi) * Math.cos(theta) * radius;
            const z = Math.sin(phi) * Math.sin(theta) * radius;
            const y = 9.4 + Math.abs(Math.cos(phi)) * 5.2 + (Math.random() - 0.5) * 1.2;

            dummy.position.set(x, y, z);
            dummy.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
            dummy.scale.setScalar(1.5 + Math.random() * 1.8);
            dummy.updateMatrix();
            this.canopyMesh.setMatrixAt(i, dummy.matrix);

            // Slight golden-hour tint variation
            const g = 0.42 + Math.random() * 0.25;
            color.setRGB(0.18 + Math.random() * 0.1, g, 0.16 + Math.random() * 0.1);
            this.canopyMesh.setColorAt(i, color);
        }
        this.canopyMesh.instanceMatrix.needsUpdate = true;
        if (this.canopyMesh.instanceColor) this.canopyMesh.instanceColor.needsUpdate = true;
        this.group.add(this.canopyMesh);
    }

    _createLeafGeometry() {
        // Heart/leaf shaped ExtrudeGeometry
        const shape = new THREE.Shape();
        shape.moveTo(0, 0.5);
        shape.bezierCurveTo(0.35, 0.85, 0.7, 0.65, 0.55, 0.28);
        shape.bezierCurveTo(0.45, 0.0, 0.2, -0.15, 0, -0.45);
        shape.bezierCurveTo(-0.2, -0.15, -0.45, 0.0, -0.55, 0.28);
        shape.bezierCurveTo(-0.7, 0.65, -0.35, 0.85, 0, 0.5);

        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: 0.045,
            bevelEnabled: true,
            bevelThickness: 0.012,
            bevelSize: 0.012,
            bevelSegments: 2,
            curveSegments: 8
        });
        geo.center();
        return geo;
    }

    _buildWishLeaves() {
        const leafGeo = this._createLeafGeometry();
        const maxLeaves = 600;

        const leafMat = new THREE.MeshStandardMaterial({
            color: 0xffc93c,
            emissive: 0xffaa11,
            emissiveIntensity: 1.35,
            metalness: 0.25,
            roughness: 0.32,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.96
        });

        this.leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, maxLeaves);
        this.leafMesh.castShadow = false;
        this.leafMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        this.leafMesh.count = 0;
        this.group.add(this.leafMesh);

        // Precompute anchor positions hanging from branches and canopy underside
        this.leafAnchors = [];
        const anchorCount = maxLeaves;
        for (let i = 0; i < anchorCount; i++) {
            let pos;
            if (i < this.branchTips.length * 8 && this.branchTips.length > 0) {
                const tip = this.branchTips[i % this.branchTips.length];
                pos = new THREE.Vector3(
                    tip.x + (Math.random() - 0.5) * 1.6,
                    tip.y - Math.random() * 1.8,
                    tip.z + (Math.random() - 0.5) * 1.6
                );
            } else {
                // Ring distribution under the crown
                const angle = Math.random() * Math.PI * 2;
                const r = 1.4 + Math.random() * 5.4;
                const y = 7.6 + Math.random() * 6.4;
                pos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
            }
            this.leafAnchors.push(pos);
        }

        this._dummy = new THREE.Object3D();
    }

    /**
     * Populates leaves from the current wishes list.
     * Incremental: only adds new wish entries (idempotent by wish id).
     */
    populateLeaves(wishes) {
        if (!this.leafMesh) return;

        const existingIds = new Set(this.leafData.map(d => d.wishId));
        let nextIndex = this.leafData.length;

        for (const wish of wishes) {
            if (existingIds.has(wish.id)) continue;
            if (nextIndex >= this.leafMesh.instanceMatrix.count) break;

            const anchor = this.leafAnchors[nextIndex % this.leafAnchors.length];
            // Slight random offset per leaf
            const px = anchor.x + (Math.random() - 0.5) * 0.7;
            const py = anchor.y - Math.random() * 0.9;
            const pz = anchor.z + (Math.random() - 0.5) * 0.7;

            const scale = 0.42 + Math.random() * 0.22;

            this._dummy.position.set(px, py, pz);
            this._dummy.rotation.set(
                (Math.random() - 0.5) * 0.7,
                Math.random() * Math.PI * 2,
                (Math.random() - 0.5) * 0.4
            );
            this._dummy.scale.setScalar(scale);
            this._dummy.updateMatrix();

            this.leafMesh.setMatrixAt(nextIndex, this._dummy.matrix);

            // Tint leaf by department color
            const deptColor = DEPARTMENT_COLORS[wish.department] || 0xffc93c;
            const c = new THREE.Color(deptColor);
            // Blend toward golden
            c.lerp(new THREE.Color(0xffd257), 0.55);
            this.leafMesh.setColorAt(nextIndex, c);

            this.leafData.push({
                wishId: wish.id,
                index: nextIndex,
                position: new THREE.Vector3(px, py, pz),
                scale
            });
            this.wishIndexById.set(wish.id, nextIndex);

            nextIndex++;
        }

        this.leafMesh.count = nextIndex;
        this.leafMesh.instanceMatrix.needsUpdate = true;
        if (this.leafMesh.instanceColor) this.leafMesh.instanceColor.needsUpdate = true;
    }

    /**
     * Find the wish id belonging to a picked InstancedMesh instance.
     */
    wishIdFromInstance(instanceId) {
        const data = this.leafData.find(d => d.index === instanceId);
        return data ? data.wishId : null;
    }

    /**
     * Returns world-space position of a leaf for modal anchoring (unused UI hook).
     */
    getLeafWorldPosition(wishId) {
        const idx = this.wishIndexById.get(wishId);
        if (idx === undefined) return null;
        const d = this.leafData[idx];
        const world = d.position.clone();
        this.group.localToWorld(world);
        return world;
    }

    _buildWarmLights() {
        const count = 72;
        const geo = new THREE.SphereGeometry(0.075, 8, 6);
        const mat = new THREE.MeshBasicMaterial({ color: 0xffd36b, toneMapped: false });
        const lights = new THREE.InstancedMesh(geo, mat, count);
        const dummy = new THREE.Object3D();
        for (let i = 0; i < count; i++) {
            const angle = i * 2.399;
            const radius = 2.4 + (i % 9) * 0.48;
            const y = 3 + (i % 15) * 0.72;
            dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
            dummy.updateMatrix(); lights.setMatrixAt(i, dummy.matrix);
        }
        this.group.add(lights);
        // A small number of practical lights keeps the canopy glowing without dozens of dynamic lights.
        for (const [x, y, z] of [[-3, 8, 0], [3, 10, 1], [0, 12, -3]]) {
            const point = new THREE.PointLight(0xffbd55, 24, 10, 2);
            point.position.set(x, y, z); this.group.add(point);
        }
    }

    _buildFireflies() {
        const count = 90;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        this.fireflyBase = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = 2.5 + Math.random() * 8.5;
            const y = 0.4 + Math.random() * 7.5;
            const x = Math.cos(angle) * r;
            const z = Math.sin(angle) * r;
            positions[i * 3] = x;
            positions[i * 3 + 1] = y;
            positions[i * 3 + 2] = z;
            this.fireflyBase[i * 3] = x;
            this.fireflyBase[i * 3 + 1] = y;
            this.fireflyBase[i * 3 + 2] = z;
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const spriteTex = this.textures.createFireflyTexture();
        const mat = new THREE.PointsMaterial({
            size: 0.42,
            map: spriteTex,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            color: 0xffe9a3
        });

        this.fireflies = new THREE.Points(geo, mat);
        this.group.add(this.fireflies);
    }

    update(elapsed, deltaTime) {
        // Gentle sway of glowing wish leaves + firefly drift
        if (this.fireflies && this.fireflyBase) {
            const pos = this.fireflies.geometry.attributes.position;
            const arr = pos.array;
            const base = this.fireflyBase;
            for (let i = 0; i < arr.length; i += 3) {
                const seed = i * 0.37;
                arr[i] = base[i] + Math.sin(elapsed * 0.7 + seed) * 0.45;
                arr[i + 1] = base[i + 1] + Math.sin(elapsed * 0.9 + seed * 1.7) * 0.3;
                arr[i + 2] = base[i + 2] + Math.cos(elapsed * 0.6 + seed) * 0.45;
            }
            pos.needsUpdate = true;
        }

        // Subtle emissive pulse on leaves
        if (this.leafMesh && this.leafMesh.material) {
            this.leafMesh.material.emissiveIntensity = 1.2 + Math.sin(elapsed * 1.6) * 0.22;
        }
    }

    getWorldPosition() {
        return this.group.position.clone();
    }

    dispose() {
        this.group.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                mats.forEach(m => m.dispose());
            }
        });
        this.scene.remove(this.group);
    }
}
