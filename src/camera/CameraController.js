import * as THREE from 'three';

export class CameraController {
    constructor(camera, canvas, physicsWorld) {
        this.camera = camera;
        this.canvas = canvas;
        this.physicsWorld = physicsWorld;

        this.target = new THREE.Vector3(); // Pivot (character upper torso)
        this.orbitOffset = new THREE.Vector3();

        this.distance = 4.0;
        this.targetDistance = 4.0;
        this.minDistance = 1.8;
        this.maxDistance = 8.5;

        this.pitchAngle = 0.22; // Start slightly above shoulder
        this.targetPitch = 0.22;
        this.minPitch = -0.25;
        this.maxPitch = 1.15;

        this.yawAngle = 0.0; // Camera behind character (+Z), looking toward Wish Tree (-Z)
        this.targetYaw = 0.0;

        // Spring damping for smooth over-the-shoulder feel
        this.dampingSpeed = 8.5;
        this.shoulderOffsetX = 0.35;

        this.isInitialized = false;
    }

    init() {
        this.canvas.style.cursor = 'grab';
        this.isInitialized = true;
    }

    handlePointerMove(dx, dy) {
        // Sensitivity scales slightly with mobile touch vs desktop mouse
        const sensitivity = 0.0025;
        this.targetYaw -= dx * sensitivity;
        this.targetPitch = THREE.MathUtils.clamp(
            this.targetPitch + dy * sensitivity,
            this.minPitch,
            this.maxPitch
        );
    }

    handleWheelZoom(deltaY) {
        this.targetDistance = THREE.MathUtils.clamp(
            this.targetDistance + deltaY * 0.006,
            this.minDistance,
            this.maxDistance
        );
    }

    handlePinchZoom(scaleFactor) {
        this.targetDistance = THREE.MathUtils.clamp(
            this.targetDistance * scaleFactor,
            this.minDistance,
            this.maxDistance
        );
    }

    update(dt, characterGroup) {
        if (!characterGroup) return;

        const damping = 1 - Math.exp(-this.dampingSpeed * dt);

        this.distance = THREE.MathUtils.lerp(this.distance, this.targetDistance, damping);
        this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, this.targetPitch, damping);
        this.yawAngle = THREE.MathUtils.lerp(this.yawAngle, this.targetYaw, damping);

        // Pivot point sits at character upper chest/shoulders (1.55m from ground)
        this.target.set(
            characterGroup.position.x,
            characterGroup.position.y + 1.55,
            characterGroup.position.z
        );

        // Slightly offset pivot to right shoulder
        const shoulderDir = new THREE.Vector3(
            Math.cos(this.yawAngle),
            0,
            -Math.sin(this.yawAngle)
        );
        const shoulderPivot = this.target.clone().addScaledVector(shoulderDir, this.shoulderOffsetX);

        // Compute ideal camera orbit position
        const cosPitch = Math.cos(this.pitchAngle);
        const sinPitch = Math.sin(this.pitchAngle);

        const camPos = new THREE.Vector3(
            shoulderPivot.x + Math.sin(this.yawAngle) * cosPitch * this.distance,
            shoulderPivot.y + sinPitch * this.distance,
            shoulderPivot.z + Math.cos(this.yawAngle) * cosPitch * this.distance
        );

        // Enforce safe clearance against trees, walls, boulders, and steps
        const safePos = this.physicsWorld.resolveCameraCollision(shoulderPivot, camPos);

        this.camera.position.copy(safePos);
        this.camera.lookAt(shoulderPivot);

        // Track current camera yaw for character movement basis
        this.currentCameraYaw = this.yawAngle;
    }
}
