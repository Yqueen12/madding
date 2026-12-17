import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const QUALITY_PRESETS = {
    low: { pixelRatio: 1, shadow: 1024, bloomStrength: 0.3, bloomThreshold: 0.92, antialias: false },
    medium: { pixelRatio: 1.5, shadow: 1536, bloomStrength: 0.38, bloomThreshold: 0.88, antialias: true },
    high: { pixelRatio: 2, shadow: 2048, bloomStrength: 0.45, bloomThreshold: 0.85, antialias: true }
};

/**
 * Core renderer: WebGL2 renderer, ACES tone mapping, PMREM environment,
 * golden-hour fog, EffectComposer with subtle UnrealBloom.
 */
export class Engine {
    constructor(canvas) {
        this.canvas = canvas;
        this.renderer = null;
        this.scene = null;
        this.camera = null;
        this.composer = null;
        this.bloomPass = null;
        this.pmrem = null;
        this.quality = 'high';
        this._disposed = false;
    }

    async init() {
        // Renderer
        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: QUALITY_PRESETS.high.antialias,
            powerPreference: 'high-performance',
            stencil: false
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setSize(window.innerWidth, window.innerHeight, false);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.12;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        // Scene with warm golden-hour exponential fog
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0xd6e6f2);
        this.scene.fog = new THREE.FogExp2(0xe7d3b6, 0.0045);

        // Camera (third-person values live in CameraController)
        this.camera = new THREE.PerspectiveCamera(
            70,
            window.innerWidth / window.innerHeight,
            0.1,
            400
        );
        this.camera.position.set(0, 3.2, 23);

        // Procedural golden-hour skydome
        this._buildSky();

        // PMREM environment for PBR reflections (ceramic clearcoat, glass)
        this.pmrem = new THREE.PMREMGenerator(this.renderer);
        this.pmrem.compileEquirectangularShader();
        const envScene = this._buildEnvScene();
        const envTarget = this.pmrem.fromScene(envScene, 0, 0.1, 100);
        this.scene.environment = envTarget.texture;
        this.scene.environmentIntensity = 0.75;
        envScene.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            if (o.material) o.material.dispose();
        });
        this.pmrem.dispose();

        // Post-processing pipeline
        this._buildComposer();

        // Resize
        window.addEventListener('resize', () => this.resize());
        document.addEventListener('visibilitychange', () => {
            // Prevent huge delta after tab switch
            if (!document.hidden) this._needsResetClock = true;
        });
    }

    _buildSky() {
        const geo = new THREE.SphereGeometry(240, 32, 20);
        const mat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            fog: false,
            uniforms: {
                topColor: { value: new THREE.Color(0x83b9e4) },
                midColor: { value: new THREE.Color(0xf4d7ae) },
                bottomColor: { value: new THREE.Color(0xffb56f) },
                sunDir: { value: new THREE.Vector3(-0.78, 0.22, 0.5).normalize() }
            },
            vertexShader: `
                varying vec3 vWorldPos;
                void main() {
                    vec4 wp = modelMatrix * vec4(position, 1.0);
                    vWorldPos = wp.xyz;
                    gl_Position = projectionMatrix * viewMatrix * wp;
                }
            `,
            fragmentShader: `
                uniform vec3 topColor;
                uniform vec3 midColor;
                uniform vec3 bottomColor;
                uniform vec3 sunDir;
                varying vec3 vWorldPos;
                void main() {
                    vec3 dir = normalize(vWorldPos);
                    float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
                    vec3 col = mix(bottomColor, midColor, smoothstep(0.42, 0.56, h));
                    col = mix(col, topColor, smoothstep(0.56, 0.92, h));
                    float sun = max(dot(dir, sunDir), 0.0);
                    col += vec3(1.0, 0.82, 0.55) * pow(sun, 42.0) * 1.4;
                    col += vec3(1.0, 0.7, 0.4) * pow(sun, 6.0) * 0.22;
                    gl_FragColor = vec4(col, 1.0);
                }
            `
        });
        const sky = new THREE.Mesh(geo, mat);
        sky.frustumCulled = false;
        this.scene.add(sky);
        this.sky = sky;
    }

    _buildEnvScene() {
        // Mini scene used only to bake PMREM environment lighting
        const env = new THREE.Scene();

        const ground = new THREE.Mesh(
            new THREE.SphereGeometry(50, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0x6b6152, side: THREE.BackSide })
        );
        env.add(ground);

        const sun = new THREE.Mesh(
            new THREE.SphereGeometry(6, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0xfff0d0 })
        );
        sun.position.set(32, 24, 18);
        env.add(sun);

        const warmFill = new THREE.Mesh(
            new THREE.SphereGeometry(9, 16, 12),
            new THREE.MeshBasicMaterial({ color: 0xffd9a0 })
        );
        warmFill.position.set(-24, 16, -20);
        env.add(warmFill);

        return env;
    }

    _buildComposer() {
        const size = new THREE.Vector2(window.innerWidth, window.innerHeight);

        const renderPass = new RenderPass(this.scene, this.camera);
        this.bloomPass = new UnrealBloomPass(size, 0.45, 0.55, 0.85);
        const outputPass = new OutputPass();

        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(renderPass);
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(outputPass);
        this.composer.setSize(size.x, size.y);
    }

    resize() {
        const w = window.innerWidth;
        const h = window.innerHeight;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h, false);
        this.composer.setSize(w, h);
    }

    setQuality(level) {
        if (!QUALITY_PRESETS[level]) return;
        this.quality = level;
        const p = QUALITY_PRESETS[level];

        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, p.pixelRatio));
        this.renderer.shadowMap.needsUpdate = true;

        // Adjust shadow map size of all shadow-casting lights
        this.scene.traverse((obj) => {
            if (obj.isLight && obj.shadow) {
                obj.shadow.mapSize.set(p.shadow, p.shadow);
                if (obj.shadow.map) {
                    obj.shadow.map.dispose();
                    obj.shadow.map = null;
                }
            }
        });

        if (this.bloomPass) {
            this.bloomPass.strength = p.bloomStrength;
            this.bloomPass.threshold = p.bloomThreshold;
        }

        this.resize();
    }

    render() {
        if (this._needsResetClock) this._needsResetClock = false;
        if (this.composer) {
            this.composer.render();
        } else {
            this.renderer.render(this.scene, this.camera);
        }
    }

    dispose() {
        if (this._disposed) return;
        this._disposed = true;
        window.removeEventListener('resize', () => this.resize());
        this.scene?.traverse((obj) => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                mats.forEach(m => m.dispose());
            }
        });
        this.composer?.dispose?.();
        this.renderer?.dispose();
    }
}
