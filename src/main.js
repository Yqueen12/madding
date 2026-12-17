import * as THREE from 'three';
import { Engine } from './core/Engine.js';
import { InputController } from './core/InputController.js';
import { CameraController } from './camera/CameraController.js';
import { World } from './world/World.js';
import { WishesAPI } from './api/WishesAPI.js';
import { UIManager } from './ui/UIManager.js';

const FIXED_STEP = 1 / 60;

async function boot() {
    const canvas = document.getElementById('app-canvas');
    const engine = new Engine(canvas);

    try {
        await engine.init();
    } catch (e) {
        document.getElementById('loading-sub').innerText = 'Gagal memulai WebGL: ' + e.message;
        return;
    }

    const api = new WishesAPI();
    const snapshot = await api.fetchWishes();

    const world = new World(engine);
    await world.init();

    const cameraController = new CameraController(engine.camera, canvas, world.physics);
    cameraController.init();
    engine.setQuality(matchMedia('(pointer: coarse)').matches ? 'low' : 'high');

    const input = new InputController(canvas);
    input.onInteractTrigger = () => {
        if (world.character.getPosition().distanceTo(world.wishTree.getWorldPosition()) <= 5) {
            world.character.playWave();
            ui.openWishesAtTree();
        }
    };
    input.onOrbitDelta = (dx, dy) => cameraController.handlePointerMove(dx, dy);
    input.onWheelZoom = (dy) => cameraController.handleWheelZoom(dy);
    input.onPinchZoom = (scale) => cameraController.handlePinchZoom(scale);

    const ui = new UIManager({
        api,
        character: world.character,
        cameraController,
        onModalChange: (isOpen) => input.setPaused(isOpen),
        onWishCreated: (wish) => world.wishTree.populateLeaves([wish]),
        onCharacterSelected: (gender) => {
            world.character.load(gender).then(() => {
                world.wishTree.populateLeaves(snapshot.wishes);
                // Show orientation modal first
                ui.openOrientationModal();
                // startLoop will be called after guide is done
                // const mobileGuide = document.getElementById('mobile-guide');
                // if (mobileGuide) setTimeout(() => mobileGuide.classList.add('hidden'), 4500);
                // startLoop();
            });
        },
        onGameStart: startLoop
    });

    ui.setSnapshot(snapshot);
    document.getElementById('onboarding-ui').style.display = 'block';
    document.getElementById('loading-content').style.display = 'none';

    let isRunning = false;
    let lastTime = 0;
    let accumulator = 0;

    const loop = (now) => {
        if (!isRunning) return;
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        const inputState = input.getInputState();
        accumulator += delta;
        while (accumulator >= FIXED_STEP) {
            world.fixedUpdate(FIXED_STEP, inputState, cameraController.yawAngle);
            accumulator -= FIXED_STEP;
        }
        input.keys.jumpPressed = false;

        cameraController.update(delta, world.character.group);
        world.update(delta, now / 1000);

        const dist = world.character.getPosition().distanceTo(world.wishTree.getWorldPosition());
        ui.showProximity(dist <= 5.0);

        engine.render();
        requestAnimationFrame(loop);
    };

    function startLoop() {
        isRunning = true;
        lastTime = performance.now();
        requestAnimationFrame(loop);
    }

    ui.setProgress(1.0, 'Siap!');
}

boot();
