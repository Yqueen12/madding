import * as THREE from 'three';
import { createMaleCharacter } from './avatars/male.js';
import { createFemaleCharacter } from './avatars/female.js';
import { updateCharacterAnimation } from './avatars/shared.js';

export class Character {
    constructor(scene, physicsWorld, textures) {
        this.scene = scene;
        this.physicsWorld = physicsWorld;
        this.textures = textures;

        this.group = new THREE.Group();
        this.group.position.set(0, 0, 43.0);
        this.scene.add(this.group);

        this.visualPivot = new THREE.Group();
        this.group.add(this.visualPivot);

        this.model = null;
        this.mixer = null;
        this.animations = {};
        this.currentAction = null;
        this.contactShadow = null;

        this.state = 'idle';
        this.wasRunningWhenJumped = false;
        this.walkSpeed = 2.8;
        this.runSpeed = 8.5;
        this.jumpSpeed = 7.4;
        this.gravity = -22.0;

        this.verticalVelocity = 0;
        this.horizontalVelocity = new THREE.Vector3();
        this.isGrounded = true;
        this.coyoteTimer = 0;
        this.jumpCooldown = 0;
        this.currentYaw = Math.PI;
        this.targetYaw = Math.PI;
        this.bankAngle = 0;
        this.pitchAngle = 0;
        this.isRigged = false;
        this.limbs = {};
        this.animationTime = 0;
        this.waveTimer = 0;
    }

    async load(gender = 'female', animationPaths, onProgress) {
        if (onProgress) onProgress(0.15, `Membangun karakter chibi ${gender === 'male' ? 'pria' : 'wanita'}...`);
        if (this.contactShadow) {
            this.scene.remove(this.contactShadow);
            this.contactShadow.geometry.dispose();
            this.contactShadow.material.dispose();
            this.contactShadow = null;
        }
        if (this.model) {
            this.visualPivot.remove(this.model);
            if (this.model.userData.dispose) this.model.userData.dispose();
            else this.model.traverse((node) => {
                if (!node.isMesh) return;
                node.geometry.dispose();
                if (Array.isArray(node.material)) node.material.forEach((material) => material.dispose());
                else node.material.dispose();
            });
        }
        this.gender = gender;
        this.model = gender === 'male' ? createMaleCharacter() : createFemaleCharacter();
        this.limbs = this.model.userData.animation.limbs;
        this.isRigged = false;
        this.visualPivot.add(this.model);
        this.group.rotation.y = this.currentYaw;
        this._createContactShadow();
        const startY = this.physicsWorld.getGroundHeight(this.group.position.x, this.group.position.z, 2.0);
        this.group.position.y = startY;
        this.physicsWorld.syncCharacterVertical(startY);
        if (onProgress) onProgress(1, 'Karakter chibi siap!');
    }

    _createContactShadow() {
        const tex = this.textures.createContactShadowTexture();
        const geo = new THREE.PlaneGeometry(0.95, 0.95);
        const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.72 });
        this.contactShadow = new THREE.Mesh(geo, mat);
        this.contactShadow.rotation.x = -Math.PI / 2;
        this.contactShadow.position.y = 0.015;
        this.scene.add(this.contactShadow);
    }

    fixedUpdate(dt, input, cameraYaw) {
        this.waveTimer = Math.max(0, this.waveTimer - dt);
        const inputX = input.moveX;
        const inputZ = input.moveZ;
        const moveVec = new THREE.Vector3(inputX, 0, inputZ);
        const inputMag = Math.min(1.0, moveVec.length());

        let desiredVelX = 0, desiredVelZ = 0, activeSpeed = 0;

        if (inputMag > 0.05) {
            moveVec.normalize();
            moveVec.applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
            activeSpeed = input.sprint ? this.runSpeed : this.walkSpeed;
            desiredVelX = moveVec.x * activeSpeed;
            desiredVelZ = moveVec.z * activeSpeed;
            this.targetYaw = Math.atan2(moveVec.x, moveVec.z);
        }

        const accel = this.isGrounded ? 16.0 : 7.0;
        const blend = 1 - Math.exp(-accel * dt);
        this.horizontalVelocity.x = THREE.MathUtils.lerp(this.horizontalVelocity.x, desiredVelX, blend);
        this.horizontalVelocity.z = THREE.MathUtils.lerp(this.horizontalVelocity.z, desiredVelZ, blend);

        if (this.isGrounded) this.coyoteTimer = 0.1;
        else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
        this.jumpCooldown = Math.max(0, this.jumpCooldown - dt);

        if (input.jumpPressed && this.coyoteTimer > 0 && this.jumpCooldown <= 0) {
            const jumpingFromRun = input.sprint && inputMag > 0.05;
            this.wasRunningWhenJumped = jumpingFromRun;
            this.verticalVelocity = this.jumpSpeed;
            this.isGrounded = false;
            this.coyoteTimer = 0;
            this.jumpCooldown = 0.3;
            this._transitionTo(jumpingFromRun ? 'runJump' : 'jump');
            this.state = jumpingFromRun ? 'runJump' : 'jump';
        }

        if (!this.isGrounded) this.verticalVelocity += this.gravity * dt;

        const nextPos = this.physicsWorld.moveCharacter(
            this.horizontalVelocity.x * dt, 0, this.horizontalVelocity.z * dt
        );

        const groundY = this.physicsWorld.getGroundHeight(nextPos.x, nextPos.z, this.group.position.y + 0.8);
        let nextFeetY = this.group.position.y + this.verticalVelocity * dt;

        if (nextFeetY <= groundY + 0.04 && this.verticalVelocity <= 0) {
            nextFeetY = groundY;
            this.verticalVelocity = 0;
            this.isGrounded = true;
        } else if (nextFeetY > groundY + 0.08) {
            this.isGrounded = false;
        }

        if (this.isGrounded && groundY > this.group.position.y) {
            nextFeetY = THREE.MathUtils.lerp(this.group.position.y, groundY, Math.min(1, dt * 24));
        }

        this.group.position.set(nextPos.x, nextFeetY, nextPos.z);
        this.physicsWorld.syncCharacterVertical(nextFeetY);

        // Contact shadow
        const hAbove = Math.max(0, nextFeetY - groundY);
        this.contactShadow.position.set(nextPos.x, groundY + 0.015, nextPos.z);
        this.contactShadow.scale.setScalar(Math.max(0.45, 1.0 - hAbove * 0.28));
        this.contactShadow.material.opacity = Math.max(0.15, 0.72 - hAbove * 0.35);

        // Rotation
        const currQ = this.group.quaternion.clone();
        const targQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.targetYaw);
        const rate = 1 - Math.exp(-12.0 * dt);
        currQ.slerp(targQ, rate);
        this.group.quaternion.copy(currQ);

        let yawDiff = this.targetYaw - this.currentYaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        this.currentYaw += yawDiff * rate;

        const speed = Math.hypot(this.horizontalVelocity.x, this.horizontalVelocity.z);
        this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, THREE.MathUtils.clamp(-yawDiff * (speed / this.runSpeed) * 0.18, -0.1, 0.1), 1 - Math.exp(-10 * dt));
        this.visualPivot.rotation.z = this.bankAngle;
        this.visualPivot.rotation.x = (speed / this.walkSpeed) * 0.018;

        // State management
        let nextState = 'idle';
        if (!this.isGrounded) nextState = 'jump';
        else if (speed > 0.18) nextState = input.sprint ? 'run' : 'walk';
        this.wasRunningWhenJumped = false;

        if (this.isRigged && this.mixer) {
            if (nextState !== this.state) {
                this._transitionTo(nextState);
                this.state = nextState;
            }
            // Update timeScale
            if (this.currentAction) {
                if (this.state === 'walk') this.currentAction.setEffectiveTimeScale(THREE.MathUtils.clamp(speed / 2.2, 0.65, 1.4));
                else if (this.state === 'run') this.currentAction.setEffectiveTimeScale(THREE.MathUtils.clamp(speed / 4.8, 0.8, 1.45)); // Fallback
                else this.currentAction.setEffectiveTimeScale(1.0);
            }
            this.mixer.update(dt);
        } else {
            this.visualPivot.position.y = 0;
            const animationState = this.waveTimer > 0 ? 'WAVE' : nextState === 'jump' ? 'JUMP' : nextState === 'run' ? 'RUN' : nextState === 'walk' ? 'WALK' : 'IDLE';
            updateCharacterAnimation(this.model, dt, animationState, Math.max(0.2, speed), groundY);
        }
    }

    _transitionTo(state) {
        if (!this.mixer || !this.animations[state]) {
            const fallback = state === 'runJump' ? 'jump' : state;
            if (!this.animations[fallback]) return;
            state = fallback;
        }
        const next = this.mixer.clipAction(this.animations[state]);
        if (next === this.currentAction) return;
        next.reset().fadeIn(0.15).play();
        if (this.currentAction) this.currentAction.fadeOut(0.15);
        this.currentAction = next;
    }

    playWave(duration = 2.2) {
        this.waveTimer = duration;
    }

    getPosition() {
        return this.group.position;
    }

    dispose() {
        if (this.contactShadow) {
            this.contactShadow.geometry.dispose();
            this.contactShadow.material.dispose();
            this.scene.remove(this.contactShadow);
        }
        if (this.model?.userData.dispose) this.model.userData.dispose();
        this.scene.remove(this.group);
    }
}
