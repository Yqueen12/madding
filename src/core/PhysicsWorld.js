import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

export class PhysicsWorld {
    constructor() {
        this.RAPIER = null;
        this.world = null;
        this.characterController = null;
        this.playerCollider = null;
        this.playerBody = null;
        this.groundMeshes = [];
        this.cameraColliderMeshes = [];
        this.raycaster = new THREE.Raycaster();
        this.camRaycaster = new THREE.Raycaster();
        this.downVector = new THREE.Vector3(0, -1, 0);
    }

    async init() {
        await RAPIER.init();
        this.RAPIER = RAPIER;
        this.world = new RAPIER.World({ x: 0, y: -25, z: 0 });

        this.characterController = this.world.createCharacterController(0.02);
        this.characterController.setSlideEnabled(true);
        this.characterController.enableAutostep(0.35, 0.2, true);
        this.characterController.enableSnapToGround(0.3);

        const bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0.5, 43);
        this.playerBody = this.world.createRigidBody(bodyDesc);
        this.playerCollider = this.world.createCollider(RAPIER.ColliderDesc.capsule(0.27, 0.22), this.playerBody);
    }

    registerGroundMesh(mesh) { this.groundMeshes.push(mesh); this.cameraColliderMeshes.push(mesh); }
    registerCameraCollider(mesh) { this.cameraColliderMeshes.push(mesh); }
    addBoxCollider(x, y, z, hx, hy, hz) {
        const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
        this.world.createCollider(RAPIER.ColliderDesc.cuboid(hx, hy, hz), body);
    }
    addCylinderCollider(x, y, z, hh, r) {
        const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
        this.world.createCollider(RAPIER.ColliderDesc.cylinder(hh, r), body);
    }

    getGroundHeight(x, z, refY = 5) {
        this.raycaster.set(new THREE.Vector3(x, refY + 2, z), this.downVector);
        this.raycaster.far = 20;
        const hits = this.raycaster.intersectObjects(this.groundMeshes, true);
        return hits.length > 0 ? hits[0].point.y : 0;
    }

    moveCharacter(dx, dy, dz) {
        const current = this.playerBody.translation();
        const desired = { x: dx, y: 0, z: dz };
        this.characterController.computeColliderMovement(this.playerCollider, desired);
        const corrected = this.characterController.computedMovement();
        const next = { x: current.x + corrected.x, y: current.y, z: current.z + corrected.z };
        this.playerBody.setNextKinematicTranslation(next);
        this.world.step();
        return next;
    }

    syncCharacterVertical(feetY) {
        const pos = this.playerBody.translation();
        this.playerBody.setTranslation({ x: pos.x, y: feetY + 0.49, z: pos.z }, true);
    }

    resolveCameraCollision(target, camPos) {
        const dir = new THREE.Vector3().subVectors(camPos, target);
        const dist = dir.length();
        if (dist < 0.1) return camPos;
        dir.normalize();
        this.camRaycaster.set(target, dir);
        this.camRaycaster.far = dist;
        const hits = this.camRaycaster.intersectObjects(this.cameraColliderMeshes, true);
        const result = camPos.clone();
        if (hits.length > 0) result.copy(target).addScaledVector(dir, Math.max(0.5, hits[0].distance - 0.2));
        return result;
    }
}
