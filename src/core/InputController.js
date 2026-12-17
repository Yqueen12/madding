import * as THREE from 'three';

export class InputController {
    constructor(canvas) {
        this.canvas = canvas;

        this.keys = {
            forward: false,
            backward: false,
            left: false,
            right: false,
            sprint: false,
            jump: false,
            interact: false
        };

        // Camera Orbit
        this.isMouseDragging = false;
        this.lastMouseX = 0;
        this.lastMouseY = 0;
        this.onOrbitDelta = null; // Callback from engine
        this.onWheelZoom = null;
        this.onInteractTrigger = null;
        this.onJumpTrigger = null;

        // Virtual Joystick (Mobile)
        this.isTouchMoveActive = false;
        this.joystickTouchId = null;
        this.joystickOriginX = 0;
        this.joystickOriginY = 0;
        this.joystickCurrentX = 0;
        this.joystickCurrentY = 0;
        this.moveX = 0;
        this.moveZ = 0;

        // Camera Swipe (Mobile)
        this.isCameraTouchActive = false;
        this.cameraTouchId = null;
        this.lastCamTouchX = 0;
        this.lastCamTouchY = 0;
        this.lastPinchDist = 0;
        this.activeTouchIds = new Set();
        this.paused = false;

        this._initMobileJump();
        this._initMobileSprint();
        this._initKeyboard();
        this._initMouse();
        this._initTouch();
    }

    _initMobileJump() {
        const jump = document.getElementById('mobile-jump');
        jump?.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            if (this.paused) return;
            this.keys.jumpPressed = true;
            this.keys.jump = true;
        });
        for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
            jump?.addEventListener(type, () => { this.keys.jump = false; });
        }
    }

    _initMobileSprint() {
        const sprint = document.getElementById('mobile-sprint');
        sprint?.addEventListener('pointerdown', (event) => {
            event.preventDefault();
            if (this.paused) return;
            this.keys.sprint = true;
        });
        for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
            sprint?.addEventListener(type, () => { this.keys.sprint = false; });
        }
    }

    setPaused(paused) {
        this.paused = paused;
        if (paused) {
            this.keys.forward = this.keys.backward = this.keys.left = this.keys.right = false;
            this.keys.sprint = this.keys.jump = this.keys.jumpPressed = false;
            this.moveX = this.moveZ = 0;
            this.isTouchMoveActive = this.isCameraTouchActive = false;
            this.joystickTouchId = this.cameraTouchId = null;
            this.activeTouchIds.clear();
            this._updateJoystickUI(false);
        }
    }

    _isTyping() {
        return this._isInteractiveTarget(document.activeElement);
    }

    _isInteractiveTarget(target) {
        return target instanceof Element && Boolean(target.closest('input, textarea, select, button, a, label, [contenteditable="true"], [role="button"]'));
    }

    _initKeyboard() {
        window.addEventListener('keydown', (e) => {
            if (this.paused || this._isTyping()) return;
            if (this._isInteractiveTarget(e.target)) return;
            switch (e.code) {
                case 'KeyW':
                case 'ArrowUp':
                    this.keys.forward = true;
                    break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.backward = true;
                    break;
                case 'KeyA':
                case 'ArrowLeft':
                    this.keys.left = true;
                    break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = true;
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.keys.sprint = true;
                    break;
                case 'Space':
                    if (this._isTyping()) break;
                    this.keys.jump = true;
                    this.keys.jumpPressed = true;
                    if (this.onJumpTrigger) this.onJumpTrigger();
                    e.preventDefault();
                    break;
                case 'KeyE':
                    if (this.onInteractTrigger) this.onInteractTrigger();
                    break;
            }
        });

        window.addEventListener('keyup', (e) => {
            switch (e.code) {
                case 'KeyW':
                case 'ArrowUp':
                    this.keys.forward = false;
                    break;
                case 'KeyS':
                case 'ArrowDown':
                    this.keys.backward = false;
                    break;
                case 'KeyA':
                case 'ArrowLeft':
                    this.keys.left = false;
                    break;
                case 'KeyD':
                case 'ArrowRight':
                    this.keys.right = false;
                    break;
                case 'ShiftLeft':
                case 'ShiftRight':
                    this.keys.sprint = false;
                    break;
                case 'Space':
                    this.keys.jump = false;
                    break;
            }
        });
    }

    _initMouse() {
        this.canvas.addEventListener('mousedown', (e) => {
            if (this.paused) return;
            this.isMouseDragging = true;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            this.canvas.style.cursor = 'grabbing';
        });

        window.addEventListener('mouseup', () => {
            this.isMouseDragging = false;
            this.canvas.style.cursor = 'grab';
        });

        window.addEventListener('mousemove', (e) => {
            if (!this.isMouseDragging) return;
            const dx = e.clientX - this.lastMouseX;
            const dy = e.clientY - this.lastMouseY;
            this.lastMouseX = e.clientX;
            this.lastMouseY = e.clientY;
            if (this.onOrbitDelta) this.onOrbitDelta(dx, dy);
        });

        this.canvas.addEventListener('wheel', (e) => {
            if (this.onWheelZoom) this.onWheelZoom(e.deltaY);
            e.preventDefault();
        }, { passive: false });
    }

    _initTouch() {
        window.addEventListener('touchstart', (e) => {
            if (this.paused || this._isInteractiveTarget(e.target)) return;
            for (let t of e.changedTouches) {
                this.activeTouchIds.add(t.identifier);
                const screenHalf = window.innerWidth * 0.45;

                if (t.target.closest('#joystick-zone') && this.joystickTouchId === null) {
                    const joystickZone = document.getElementById('joystick-zone');
                    const rect = joystickZone.getBoundingClientRect();
                    this.joystickTouchId = t.identifier;
                    this.isTouchMoveActive = true;
                    this.joystickOriginX = rect.left + rect.width / 2;
                    this.joystickOriginY = rect.top + rect.height / 2;
                    this.joystickCurrentX = t.clientX;
                    this.joystickCurrentY = t.clientY;
                    this._updateJoystickUI(true, this.joystickOriginX, this.joystickOriginY, t.clientX, t.clientY);
                } 
                // Camera Swipe Zone (Anywhere else on screen)
                else if (!t.target.closest('#joystick-zone') && !t.target.closest('#mobile-sprint') && !t.target.closest('#mobile-jump') && this.cameraTouchId === null) {
                    this.cameraTouchId = t.identifier;
                    this.isCameraTouchActive = true;
                    this.lastCamTouchX = t.clientX;
                    this.lastCamTouchY = t.clientY;
                }
            }

            // Pinch-zoom detection
            if (this.activeTouchIds.size === 2) {
                const arr = [...this.activeTouchIds];
                const t1 = e.touches[0];
                const t2 = e.touches[1];
                this.lastPinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            }

            if (e.cancelable && e.target === this.canvas) e.preventDefault();
        }, { passive: false });

        window.addEventListener('touchmove', (e) => {
            if (this.paused || this.activeTouchIds.size === 0 || this._isInteractiveTarget(e.target)) return;
            const tIds = [...this.activeTouchIds];

            // Pinch zoom
            if (e.touches.length === 2) {
                const t1 = e.touches[0];
                const t2 = e.touches[1];
                const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
                if (this.lastPinchDist > 0) {
                    const scaleFactor = this.lastPinchDist / dist;
                    if (this.onPinchZoom) this.onPinchZoom(scaleFactor);
                }
                this.lastPinchDist = dist;
                if (e.cancelable) e.preventDefault();
                return;
            }

            for (let t of e.changedTouches) {
                // Update joystick
                if (t.identifier === this.joystickTouchId) {
                    this.joystickCurrentX = t.clientX;
                    this.joystickCurrentY = t.clientY;
                    this._updateJoystickUI(true, this.joystickOriginX, this.joystickOriginY, t.clientX, t.clientY);

                    const dx = t.clientX - this.joystickOriginX;
                    const dy = t.clientY - this.joystickOriginY;
                    const maxRadius = 60;
                    const clampedDx = THREE.MathUtils.clamp(dx, -maxRadius, maxRadius);
                    const clampedDy = THREE.MathUtils.clamp(dy, -maxRadius, maxRadius);
                    this.moveX = clampedDx / maxRadius;
                    this.moveZ = clampedDy / maxRadius;
                }

                // Update camera swipe
                if (t.identifier === this.cameraTouchId) {
                    const camDx = t.clientX - this.lastCamTouchX;
                    const camDy = t.clientY - this.lastCamTouchY;
                    this.lastCamTouchX = t.clientX;
                    this.lastCamTouchY = t.clientY;
                    if (this.onOrbitDelta) this.onOrbitDelta(camDx, camDy);
                }
            }

            if (e.cancelable) e.preventDefault();
        }, { passive: false });

        window.addEventListener('touchend', (e) => {
            if (this._isInteractiveTarget(e.target)) return;
            for (let t of e.changedTouches) {
                this.activeTouchIds.delete(t.identifier);

                if (t.identifier === this.joystickTouchId) {
                    this.joystickTouchId = null;
                    this.isTouchMoveActive = false;
                    this.moveX = 0;
                    this.moveZ = 0;
                    this._updateJoystickUI(false);
                }

                if (t.identifier === this.cameraTouchId) {
                    this.cameraTouchId = null;
                    this.isCameraTouchActive = false;
                }
            }

            if (this.activeTouchIds.size < 2) {
                this.lastPinchDist = 0;
            }

            if (e.cancelable) e.preventDefault();
        }, { passive: false });
    }

    _updateJoystickUI(visible, originX = 0, originY = 0, curX = 0, curY = 0) {
        const base = document.getElementById('joystick-base');
        const knob = document.getElementById('joystick-knob');
        const joystickZone = document.getElementById('joystick-zone');
        if (!base || !knob || !joystickZone) return;

        if (!visible) {
            knob.style.transform = `translate(-50%, -50%)`;
            return;
        }

        joystickZone.style.display = 'block'; // Ensure joystick zone is always visible on touch devices

        // The base is already positioned via CSS, we only move the knob relative to its center
        if (curX !== 0 || curY !== 0) {
            const rect = joystickZone.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            const dx = curX - centerX;
            const dy = curY - centerY;
            const dist = Math.min(rect.width / 2 - knob.offsetWidth / 2, Math.hypot(dx, dy));
            const angle = Math.atan2(dy, dx);
            const kx = Math.cos(angle) * dist;
            const ky = Math.sin(angle) * dist;

            knob.style.transform = `translate(calc(-50% + ${kx}px), calc(-50% + ${ky}px))`;
        } else {
            knob.style.transform = `translate(-50%, -50%)`;
        }
    }

    getInputState() {
        if (this.paused) return { moveX: 0, moveZ: 0, sprint: false, jump: false, jumpPressed: false };
        // Desktop WASD + Mobile Joystick
        let x = 0;
        let z = 0;

        if (this.keys.left) x -= 1;
        if (this.keys.right) x += 1;
        if (this.keys.forward) z -= 1;
        if (this.keys.backward) z += 1;

        if (this.isTouchMoveActive) {
            x = this.moveX;
            z = this.moveZ;
        }

        return {
            moveX: x,
            moveZ: z,
            sprint: this.keys.sprint,
            jump: this.keys.jump,
            jumpPressed: this.keys.jumpPressed
        };
    }
}
