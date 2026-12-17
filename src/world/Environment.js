import * as THREE from 'three';
export class Environment {
    constructor(scene, physics, textures) {
        this.scene = scene;
        this.physics = physics;
        this.textures = textures;
        this.group = new THREE.Group();
        this.scene.add(this.group);
        this.animated = [];
    }

    async build(onProgress) {
        if (onProgress) onProgress(0.35, 'Membangun gedung & bazar...');
        this._buildGround();
        this._buildGardenFeatures();
        this._buildOffice();
        this._buildBazaar();
        this._buildClouds();
        this._buildBoundary();

        if (onProgress) onProgress(0.5, 'Membangun taman & tanaman...');
        this._buildVegetation();

        if (onProgress) onProgress(0.6, 'Menata furnitur & lampu...');
        this._buildFurniture();
        this._buildLamps();

        if (onProgress) onProgress(0.8, 'Menyiapkan pencahayaan...');
        this._setupLighting();
    }

    _buildGround() {
        const grass = new THREE.Mesh(new THREE.PlaneGeometry(70, 90), new THREE.MeshStandardMaterial({ color: 0x527d48, roughness: 1 }));
        grass.position.z = 5;
        grass.rotation.x = -Math.PI / 2;
        grass.receiveShadow = true;
        this.group.add(grass);
        this.physics.registerGroundMesh(grass);

        const paving = this.textures.createPavingTextures(4, 32);
        const path = new THREE.Mesh(new THREE.PlaneGeometry(7, 80), new THREE.MeshStandardMaterial({ map: paving.map, bumpMap: paving.bumpMap, bumpScale: 0.035, roughness: 0.92 }));
        path.rotation.x = -Math.PI / 2;
        path.position.set(0, 0.025, 2);
        path.receiveShadow = true;
        this.group.add(path);
        this.physics.registerGroundMesh(path);
        const curbMat = new THREE.MeshStandardMaterial({ color: 0xaaa9a4, roughness: 0.9 });
        for (const x of [-3.8, 3.8]) {
            const curb = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.16, 80), curbMat);
            curb.position.set(x, 0.08, 2); curb.receiveShadow = true; this.group.add(curb);
            this.physics.addBoxCollider(x, 0.08, 2, 0.175, 0.08, 40);
        }
    }

    _buildGardenFeatures() {
        const blue = new THREE.MeshStandardMaterial({ color: 0x174a91, roughness: 0.45 });
        const white = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.7 });
        const addBox = (w, h, d, x, y, z, material, collider = true) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
            mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; this.group.add(mesh);
            if (collider) { this.physics.registerCameraCollider(mesh); this.physics.addBoxCollider(x, y, z, w / 2, h / 2, d / 2); }
            return mesh;
        };

        // Entrance gate proportions and banner placement follow TEMA/design reff.jpg.
        const pillarMat = new THREE.MeshStandardMaterial({ color: 0x174a91, roughness: 0.58 });
        const concreteMat = new THREE.MeshStandardMaterial({ color: 0xd4d0c7, roughness: 0.88 });
        addBox(1.45, 7.4, 1.8, -6.0, 3.7, 38, pillarMat, false);
        addBox(1.45, 7.4, 1.8, 6.0, 3.7, 38, pillarMat, false);
        addBox(15.2, 0.95, 2.05, 0, 7.65, 38, concreteMat, false);
        addBox(13.4, 0.24, 2.12, 0, 8.25, 38, blue, false);
        addBox(0.22, 7.25, 1.96, -4.9, 3.65, 38, white, false);
        addBox(0.22, 7.25, 1.96, 4.9, 3.65, 38, white, false);
        const bannerTexture = new THREE.TextureLoader().load('/assets/banner-hut.jpg');
        bannerTexture.colorSpace = THREE.SRGBColorSpace;
        const bannerGeometry = new THREE.PlaneGeometry(9.6, 3.17, 64, 16);
        const bannerPositions = bannerGeometry.attributes.position;
        for (let i = 0; i <= 64; i++) {
            const u = i / 64;
            const sag = 0.28 * Math.sin(Math.PI * u);
            for (let j = 0; j <= 16; j++) {
                const index = j * 65 + i;
                bannerPositions.setY(index, bannerPositions.getY(index) - sag);
            }
        }
        bannerPositions.needsUpdate = true;
        bannerGeometry.computeVertexNormals();
        const bannerMaterial = new THREE.MeshStandardMaterial({ map: bannerTexture, side: THREE.DoubleSide, roughness: 0.9, metalness: 0 });
        const banner = new THREE.Mesh(bannerGeometry, bannerMaterial);
        banner.name = 'curved-hut-banner';
        banner.position.set(0, 4.72, 36.45);
        banner.castShadow = true; banner.receiveShadow = true;
        this.group.add(banner);

        // Three short suspension cords: two ends and one center tie to the balloon arch.
        const cordMaterial = new THREE.MeshStandardMaterial({ color: 0x173b70, roughness: 0.8 });
        for (const x of [-4.65, 0, 4.65]) {
            const archY = 6.25 + Math.sin((x + 5.4) / 10.8 * Math.PI) * 0.65;
            const bannerTopY = 4.72 + 3.17 / 2 - 0.28 * Math.sin(Math.PI * ((x + 4.8) / 9.6));
            const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, Math.max(0.08, archY - bannerTopY - 0.28), 6), cordMaterial);
            cord.position.set(x, (archY + bannerTopY - 0.28) / 2, 36.78);
            cord.castShadow = true; this.group.add(cord);
        }
        const gateGlow = new THREE.PointLight(0xffd68a, 1.3, 12); gateGlow.position.set(0, 7.2, 36); this.group.add(gateGlow);
        const balloonColors = [0x1e4b8f, 0xeab308, 0xf8fafc];
        const balloonGeo = new THREE.SphereGeometry(0.42, 12, 10);
        const balloonMat = balloonColors.map(color => new THREE.MeshStandardMaterial({ color, roughness: 0.18, metalness: 0.08 }));
        const balloonCount = 44;
        const balloons = balloonMat.map(mat => new THREE.InstancedMesh(balloonGeo, mat, balloonCount));
        const dummy = new THREE.Object3D();
        for (let i = 0; i < 42; i++) {
            const t = i / 41;
            const x = -5.4 + t * 10.8;
            const y = 6.25 + Math.sin(t * Math.PI) * 0.65;
            const colorIndex = i % 3;
            dummy.position.set(x, y, 37.1); dummy.scale.set(1, 1.05, 1); dummy.updateMatrix();
            balloons[colorIndex].setMatrixAt(Math.floor(i / 3), dummy.matrix);
        }
        for (const mesh of balloons) { mesh.count = 14; mesh.castShadow = true; this.group.add(mesh); }
        for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
            const b = new THREE.Mesh(balloonGeo, balloonMat[i % 3]); b.position.set(side * 5.5, 0.6 + i * 0.82, 37.0); b.scale.set(1, 1.1, 1); this.group.add(b);
        }
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xffe4a3, toneMapped: false });
        for (const side of [-1, 1]) for (let i = 0; i < 13; i++) {
            const y = 0.6 + i * 0.58;
            const x = side * (5.5 + Math.sin(i * 0.75) * 0.48);
            const orb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), lightMat); orb.position.set(x, y, 37.1); this.group.add(orb);
        }
        const flagMat = [blue, new THREE.MeshStandardMaterial({ color: 0xeab308 }), white];
        for (let i = 0; i < 3; i++) {
            const side = i === 0 ? -1 : 1; const x = side * (4.7 + (i === 2 ? 0.8 : 0)); const z = 37;
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.8, 6), white); pole.position.set(x, 8.2, z); this.group.add(pole);
            const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55), flagMat[i]); flag.position.set(x + (side < 0 ? 0.43 : -0.43), 8.45, z); flag.rotation.y = side < 0 ? Math.PI : 0; this.group.add(flag);
        }

        // Symmetrical wooden display boards. Image textures stay unlit so artwork remains readable.
        const boardSpecs = [
            { image: '/assets/motif-piring.png', title: 'MOTIF KERAMIK HSI' },
            { image: '/assets/chibi-hsi.png', title: 'OUR TEAM' },
            { image: '/assets/hsi-building.png', title: 'PABRIK HSI' },
            { image: '/assets/banner-hut37.png', title: 'HUT KE-37 HSI' }
        ];
        for (let i = 0; i < boardSpecs.length; i++) {
            const { image, collage, title } = boardSpecs[i];
            const z = 25 - i * 12;
            const canvas = document.createElement('canvas');
            canvas.width = 640; canvas.height = 400;
            const ctx = canvas.getContext('2d');
            const drawBoard = () => {
                ctx.fillStyle = '#e9dfc9'; ctx.fillRect(0, 0, 640, 400);
                ctx.fillStyle = '#55351f'; ctx.fillRect(0, 0, 640, 400);
                ctx.fillStyle = '#f5f0e4'; ctx.fillRect(12, 12, 616, 376);
                ctx.fillStyle = '#174a91'; ctx.fillRect(12, 12, 616, 62);
                ctx.fillStyle = '#fff'; ctx.font = 'bold 27px sans-serif'; ctx.textAlign = 'center';
                ctx.fillText(title, 320, 52, 580);
                ctx.fillStyle = '#d9b75d'; ctx.fillRect(28, 82, 584, 4);
                const images = [image, collage].filter(Boolean);
                images.forEach((src, index) => {
                    const img = new Image();
                    img.onload = () => {
                        const x = images.length === 1 ? 38 : 38 + index * 288;
                        const width = images.length === 1 ? 564 : 276;
                        const y = 102, height = 260;
                        ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y - 5, width + 10, height + 10);
                        ctx.fillStyle = '#d2c8b6'; ctx.fillRect(x, y, width, height);
                        ctx.save();
                        ctx.beginPath(); ctx.rect(x, y, width, height); ctx.clip();
                        if (src.includes('hsi-building')) {
                            ctx.translate(x + width, y);
                            ctx.rotate(Math.PI / 2);
                            const rotatedScale = Math.min(height / img.width, width / img.height);
                            const rw = img.height * rotatedScale, rh = img.width * rotatedScale;
                            ctx.drawImage(img, (height - rw) / 2, (width - rh) / 2, rw, rh);
                        } else {
                            const scale = Math.min(width / img.width, height / img.height);
                            const dw = img.width * scale, dh = img.height * scale;
                            ctx.drawImage(img, x + (width - dw) / 2, y + (height - dh) / 2, dw, dh);
                        }
                        ctx.restore();
                        texture.needsUpdate = true;
                    };
                    img.onerror = () => console.warn(`Gambar mading gagal dimuat: ${src}`);
                    img.src = src;
                });
            };
            const texture = new THREE.CanvasTexture(canvas);
            texture.colorSpace = THREE.SRGBColorSpace;
            drawBoard();
            const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false });
            const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.75), material);
            const panelRight = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.75), material);
            addBox(0.2, 2.2, 3.2, -5.0, 1.55, z, white, false);
            panel.rotation.y = Math.PI / 2; panel.position.set(-4.88, 1.55, z); this.group.add(panel);
            panelRight.rotation.y = -Math.PI / 2; panelRight.position.set(4.88, 1.55, z); this.group.add(panelRight);

            const wood = new THREE.MeshStandardMaterial({ color: 0x75472c, roughness: 0.78 });
            for (const side of [-1, 1]) {
                const x = side * 5.05;
                const roof = new THREE.Mesh(new THREE.ConeGeometry(2.05, 0.75, 4), wood);
                roof.rotation.y = Math.PI / 4; roof.position.set(x, 2.95, z); this.group.add(roof);
                this.physics.addBoxCollider(x, 1.55, z, 0.16, 1.1, 1.6);
                this.physics.registerCameraCollider(side < 0 ? panel : panelRight);

                const lamp = new THREE.Group(); lamp.position.set(side * 7.4, 0, z); this.group.add(lamp);
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 2.4, 8), new THREE.MeshStandardMaterial({ color: 0x20252b, metalness: 0.55, roughness: 0.35 }));
                pole.position.y = 1.2; lamp.add(pole);
                const glow = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd78b, toneMapped: false }));
                glow.position.y = 2.42; lamp.add(glow);
                this.physics.addCylinderCollider(side * 7.4, 1.2, z, 1.2, 0.1);

                const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.58, 12), white); pot.position.set(side * 6.2, 0.29, z + 1.8); this.group.add(pot);
                const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), new THREE.MeshStandardMaterial({ color: 0x438447, roughness: 1 })); plant.position.set(side * 6.2, 0.83, z + 1.8); this.group.add(plant);

                for (let b = 0; b < 3; b++) {
                    const balloon = new THREE.Mesh(balloonGeo, balloonMat[b]); balloon.scale.set(0.65, 0.78, 0.65);
                    balloon.position.set(side * 6.1 + (b - 1) * 0.34, 2.4 + (b === 1 ? 0.3 : 0), z - 1.7); this.group.add(balloon);
                }
            }
        }

        // Benches and side lawn trees, kept outside the walking lane.
        for (const z of [20, 0, -20]) {
            addBox(2.2, 0.18, 0.65, -8, 0.55, z, blue, false);
            addBox(2.2, 0.18, 0.18, -8, 1.05, z + 0.28, white, false);
            addBox(2.2, 0.18, 0.65, 8, 0.55, z, blue, false);
            addBox(2.2, 0.18, 0.18, 8, 1.05, z + 0.28, white, false);
        }
    }

    _buildClouds() {
        const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
        const puffGeo = new THREE.SphereGeometry(1, 12, 8);
        for (const [x, y, z, scale] of [[-24, 18, 0, 1], [23, 20, -15, 1.2], [-20, 16, 30, 0.8], [20, 17, 28, 0.9]]) {
            const cloud = new THREE.Group(); cloud.position.set(x, y, z); cloud.scale.setScalar(scale); this.group.add(cloud);
            for (const [px, py, pz, s] of [[0, 0, 0, 2.4], [1.7, 0.4, 0, 1.8], [-1.6, 0.25, 0.2, 1.7], [0.3, 1, 0, 1.6]]) {
                const puff = new THREE.Mesh(puffGeo, cloudMat); puff.position.set(px, py, pz); puff.scale.set(s, s * 0.7, s * 0.85); cloud.add(puff);
            }
        }
    }

    _buildBoundary() {
        const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.8 });
        const trimMat = new THREE.MeshStandardMaterial({ color: 0x174a91, roughness: 0.6 });
        for (const [x, z, w, d] of [[0, -41, 70, 0.7], [-34.7, 4, 0.7, 90], [34.7, 4, 0.7, 90], [0, 49, 70, 0.7]]) {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(w, 1.6, d), wallMat); wall.position.set(x, 0.8, z); wall.castShadow = true; this.group.add(wall);
            const trim = new THREE.Mesh(new THREE.BoxGeometry(w, 0.18, d), trimMat); trim.position.set(x, 1.65, z); this.group.add(trim);
            this.physics.registerCameraCollider(wall); this.physics.addBoxCollider(x, 0.8, z, w / 2, 0.8, d / 2);
        }
    }

    _buildOffice() {
        const office = new THREE.Group();
        office.position.set(-25, 0, -18);
        this.group.add(office);

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(22, 8, 14),
            new THREE.MeshStandardMaterial({ color: 0xf5f3ec, roughness: 0.72 })
        );
        body.position.y = 4;
        body.castShadow = true;
        body.receiveShadow = true;
        office.add(body);
        this.physics.registerCameraCollider(body);
        this.physics.addBoxCollider(-25, 4, -18, 11, 4, 7);

        const blue = new THREE.MeshStandardMaterial({ color: 0x174a91, roughness: 0.5 });
        for (let i = 0; i < 5; i++) {
            const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 2.5), blue);
            windowMesh.position.set(-13.85, 4.2, -24 + i * 3); office.add(windowMesh);
        }
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(7, 2), new THREE.MeshBasicMaterial({ color: 0x174a91 }));
        sign.position.set(-13.7, 6.5, -18); sign.rotation.y = Math.PI / 2; office.add(sign);

        const roofPanel = new THREE.BoxGeometry(12.5, 0.35, 16);
        const roofLeft = new THREE.Mesh(roofPanel, blue); roofLeft.position.set(-6, 8.35, 0); roofLeft.rotation.z = -0.28; office.add(roofLeft);
        const roofRight = new THREE.Mesh(roofPanel, blue); roofRight.position.set(6, 8.35, 0); roofRight.rotation.z = 0.28; office.add(roofRight);

        // Compact industrial-style HSI buildings along the right garden edge.
        for (const z of [-30, -15, 0, 15]) {
            const building = new THREE.Group(); building.position.set(24, 0, z); this.group.add(building);
            const shell = new THREE.Mesh(new THREE.BoxGeometry(9, 6, 10), new THREE.MeshStandardMaterial({ color: 0xe8e5dc, roughness: 0.8 }));
            shell.position.y = 3; shell.castShadow = true; building.add(shell);
            const roofA = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.3, 10.5), blue); roofA.position.set(-2.4, 6.15, 0); roofA.rotation.z = -0.32; building.add(roofA);
            const roofB = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.3, 10.5), blue); roofB.position.set(2.4, 6.15, 0); roofB.rotation.z = 0.32; building.add(roofB);
            for (const zWindow of [-3, 0, 3]) {
                const win = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.8, 2.1), blue); win.position.set(-4.58, 3.5, zWindow); building.add(win);
            }
            const bannerMesh = new THREE.Mesh(new THREE.PlaneGeometry(3, 1), new THREE.MeshBasicMaterial({ map: new THREE.TextureLoader().load('/assets/banner-hut37.png'), side: THREE.DoubleSide, toneMapped: false }));
            bannerMesh.position.set(-4.61, 5.1, 0); bannerMesh.rotation.y = Math.PI / 2; building.add(bannerMesh);
            this.physics.registerCameraCollider(shell); this.physics.addBoxCollider(24, 3, z, 4.5, 3, 5);
        }
    }

    _buildBazaar() {
        const bazaar = new THREE.Group();
        bazaar.position.set(15, 0, -10);
        this.group.add(bazaar);

        const stall = new THREE.Mesh(
            new THREE.BoxGeometry(10, 4, 5),
            new THREE.MeshStandardMaterial({ color: 0x5d4037 })
        );
        stall.position.y = 2;
        stall.castShadow = true;
        bazaar.add(stall);
        this.physics.registerCameraCollider(stall);
        this.physics.addBoxCollider(15, 2, -10, 5, 2, 2.5);

    }

    _buildVegetation() {
        const canopyMat = new THREE.MeshStandardMaterial({ color: 0x438447, roughness: 0.95 });
        const trunkMat = new THREE.MeshStandardMaterial({ color: 0x725235, roughness: 1 });
        const canopyGeo = new THREE.IcosahedronGeometry(1.8, 1);
        for (const x of [-27, 27]) for (const z of [28, 6, -16, -34]) {
            const tree = new THREE.Group();
            tree.position.set(x, 0, z);
            this.group.add(tree);
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.38, 3.2, 8), trunkMat);
            trunk.position.y = 1.6; trunk.castShadow = true; tree.add(trunk);
            const canopy = new THREE.Mesh(canopyGeo, canopyMat);
            canopy.position.y = 4; canopy.castShadow = true; tree.add(canopy);
            this.physics.addCylinderCollider(x, 1.6, z, 1.6, 0.38);
        }

        // Low round shrubs along the lawn edge, clear of the path.
        const shrubMat = new THREE.MeshStandardMaterial({ color: 0x4f984e, roughness: 1 });
        const shrubGeo = new THREE.SphereGeometry(0.48, 10, 8);
        for (const x of [-8, 8]) for (const z of [30, 22, 14, 6, -2, -10, -18, -26]) {
            const shrub = new THREE.Mesh(shrubGeo, shrubMat);
            shrub.scale.y = 0.72; shrub.position.set(x, 0.34, z); shrub.castShadow = true; this.group.add(shrub);
        }
    }

    _buildFurniture() {
        const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
        const bench = new THREE.Mesh(new THREE.BoxGeometry(2, 0.5, 0.8), woodMat);
        bench.position.set(-10, 0.25, 10);
        this.group.add(bench);
        this.physics.registerCameraCollider(bench);
    }

    _buildLamps() {
        const lampMat = new THREE.MeshStandardMaterial({ color: 0x174a91, emissive: 0x1e63ad, emissiveIntensity: 0.8 });
        for (const x of [-4, 4]) for (const z of [29, 9, -11, -31]) {
            const lamp = new THREE.Group(); lamp.position.set(x, 0, z); this.group.add(lamp);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.6, 8), lampMat);
            pole.position.y = 1.3; lamp.add(pole);
            const glow = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff4c2 }));
            glow.position.y = 2.65; lamp.add(glow);
            this.physics.addCylinderCollider(x, 1.3, z, 1.3, 0.12);
        }
    }

    _setupLighting() {
        const sun = new THREE.DirectionalLight(0xffcf87, 2.4);
        sun.position.set(-18, 13, 24);
        sun.castShadow = true;
        sun.shadow.mapSize.set(2048, 2048);
        sun.shadow.camera.left = -35; sun.shadow.camera.right = 35;
        sun.shadow.camera.top = 35; sun.shadow.camera.bottom = -35;
        this.scene.add(sun);
        this.scene.add(new THREE.HemisphereLight(0xa9d4f4, 0x527342, 1.25));
    }

    update(dt, elapsed) {
        for (const a of this.animated) a.update(elapsed, dt);
    }

    dispose() {
        this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
        this.scene.remove(this.group);
    }
}
