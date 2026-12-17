import * as THREE from 'three';
import { PhysicsWorld } from '../core/PhysicsWorld.js';
import { Character } from '../character/Character.js';
import { ProceduralTextures } from '../utils/ProceduralTextures.js';
import { WishTree } from './WishTree.js';
import { Environment } from './Environment.js';

export class World {
    constructor(engine) {
        this.engine = engine;
        this.scene = engine.scene;
        this.physics = new PhysicsWorld();
        this.textures = new ProceduralTextures();
        this.character = null;
        this.wishTree = null;
        this.environment = null;
    }

    async init(onProgress) {
        if (onProgress) onProgress(0.1, 'Menyiapkan fisika...');
        await this.physics.init();

        if (onProgress) onProgress(0.3, 'Membangun lingkungan...');
        this.environment = new Environment(this.scene, this.physics, this.textures);
        await this.environment.build(onProgress);

        if (onProgress) onProgress(0.7, 'Menumbuhkan Pohon Harapan...');
        this.wishTree = new WishTree(this.scene, this.physics, this.textures);
        await this.wishTree.build(onProgress);

        if (onProgress) onProgress(0.9, 'Menyiapkan sistem karakter...');
        this.character = new Character(this.scene, this.physics, this.textures);
        // Character load is deferred until gender is selected in UIManager
    }

    fixedUpdate(dt, input, cameraYaw) {
        if (this.character && this.character.model) {
            this.character.fixedUpdate(dt, input, cameraYaw);
        }
    }

    update(deltaTime, elapsed) {
        if (this.wishTree) this.wishTree.update(elapsed, deltaTime);
        if (this.environment) this.environment.update(deltaTime, elapsed);
    }

    dispose() {
        if (this.character) this.character.dispose();
        if (this.wishTree) this.wishTree.dispose();
        if (this.environment) this.environment.dispose();
        if (this.physics) this.physics.dispose();
    }
}
