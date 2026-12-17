import * as THREE from 'three';

function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
}

export class ProceduralTextures {
    constructor() {
        this.textures = [];
    }

    _register(tex, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(repeatX, repeatY);
        tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
        tex.needsUpdate = true;
        this.textures.push(tex);
        return tex;
    }

    createGrassTexture(repeat = 24) {
        const canvas = makeCanvas(512, 512);
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#3f6b36';
        ctx.fillRect(0, 0, 512, 512);

        for (let i = 0; i < 18000; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const h = 3 + Math.random() * 7;
            const w = 1 + Math.random() * 1.6;
            const shade = Math.random();
            if (shade < 0.35) ctx.fillStyle = '#32582b';
            else if (shade < 0.72) ctx.fillStyle = '#4c7c3e';
            else if (shade < 0.94) ctx.fillStyle = '#5e8f48';
            else ctx.fillStyle = '#739b4f';
            ctx.fillRect(x, y, w, h);
        }

        const tex = new THREE.CanvasTexture(canvas);
        return this._register(tex, { repeatX: repeat, repeatY: repeat });
    }

    createPavingTextures(repeatX = 6, repeatY = 18) {
        const colorCanvas = makeCanvas(512, 512);
        const bumpCanvas = makeCanvas(512, 512);
        const cCtx = colorCanvas.getContext('2d');
        const bCtx = bumpCanvas.getContext('2d');

        cCtx.fillStyle = '#6c6860';
        cCtx.fillRect(0, 0, 512, 512);
        bCtx.fillStyle = '#202020';
        bCtx.fillRect(0, 0, 512, 512);

        const rows = 8;
        const cols = 4;
        const rowH = 512 / rows;
        const colW = 512 / cols;
        const gap = 5;

        for (let r = 0; r < rows; r++) {
            const offset = (r % 2) * (colW * 0.5);
            for (let c = -1; c <= cols; c++) {
                const x = c * colW + offset + gap * 0.5;
                const y = r * rowH + gap * 0.5;
                const w = colW - gap;
                const h = rowH - gap;

                const v = 148 + Math.floor(Math.random() * 34);
                const warm = Math.floor(Math.random() * 14);
                cCtx.fillStyle = `rgb(${v + warm}, ${v + Math.floor(warm * 0.5)}, ${v - 8})`;
                cCtx.beginPath();
                cCtx.roundRect(x, y, w, h, 6);
                cCtx.fill();

                bCtx.fillStyle = `rgb(${210 + Math.floor(Math.random() * 35)}, ${210}, ${210})`;
                bCtx.beginPath();
                bCtx.roundRect(x, y, w, h, 6);
                bCtx.fill();

                // Subtle speckle
                for (let s = 0; s < 35; s++) {
                    const sx = x + Math.random() * w;
                    const sy = y + Math.random() * h;
                    cCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,35,30,0.09)';
                    cCtx.fillRect(sx, sy, 2, 2);
                }
            }
        }

        const map = this._register(new THREE.CanvasTexture(colorCanvas), { repeatX, repeatY, srgb: true });
        const bumpMap = this._register(new THREE.CanvasTexture(bumpCanvas), { repeatX, repeatY, srgb: false });
        return { map, bumpMap };
    }

    createBarkTextures(repeatX = 2, repeatY = 6) {
        const colorCanvas = makeCanvas(512, 512);
        const bumpCanvas = makeCanvas(512, 512);
        const cCtx = colorCanvas.getContext('2d');
        const bCtx = bumpCanvas.getContext('2d');

        cCtx.fillStyle = '#4a3525';
        cCtx.fillRect(0, 0, 512, 512);
        bCtx.fillStyle = '#808080';
        bCtx.fillRect(0, 0, 512, 512);

        for (let i = 0; i < 420; i++) {
            const x = Math.random() * 512;
            const y = Math.random() * 512;
            const w = 3 + Math.random() * 9;
            const h = 40 + Math.random() * 140;

            const dark = Math.random() > 0.45;
            cCtx.fillStyle = dark ? 'rgba(38, 24, 15, 0.55)' : 'rgba(105, 78, 56, 0.45)';
            cCtx.fillRect(x, y, w, h);

            bCtx.fillStyle = dark ? 'rgba(45, 45, 45, 0.6)' : 'rgba(220, 220, 220, 0.5)';
            bCtx.fillRect(x, y, w, h);
        }

        const map = this._register(new THREE.CanvasTexture(colorCanvas), { repeatX, repeatY, srgb: true });
        const bumpMap = this._register(new THREE.CanvasTexture(bumpCanvas), { repeatX, repeatY, srgb: false });
        return { map, bumpMap };
    }

    createWoodTexture(repeatX = 2, repeatY = 2) {
        const canvas = makeCanvas(512, 512);
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#8a5a36';
        ctx.fillRect(0, 0, 512, 512);

        for (let y = 0; y < 512; y += 2) {
            const wave = Math.sin(y * 0.05) * 14;
            const tone = Math.floor(110 + Math.sin(y * 0.14 + wave * 0.1) * 24);
            ctx.fillStyle = `rgb(${tone + 26}, ${Math.floor(tone * 0.72)}, ${Math.floor(tone * 0.45)})`;
            ctx.fillRect(0, y, 512, 2);
        }

        for (let i = 0; i < 60; i++) {
            ctx.strokeStyle = 'rgba(55, 30, 12, 0.28)';
            ctx.lineWidth = 1 + Math.random() * 2;
            ctx.beginPath();
            const y = Math.random() * 512;
            ctx.moveTo(0, y);
            ctx.bezierCurveTo(170, y + (Math.random() - 0.5) * 18, 340, y + (Math.random() - 0.5) * 18, 512, y);
            ctx.stroke();
        }

        return this._register(new THREE.CanvasTexture(canvas), { repeatX, repeatY });
    }

    createPorcelainPatternTexture() {
        const canvas = makeCanvas(512, 512);
        const ctx = canvas.getContext('2d');

        // Glossy warm porcelain white
        ctx.fillStyle = '#fafcff';
        ctx.fillRect(0, 0, 512, 512);

        // Cobalt blue bands (classic Haeng Nam / HSI blue-and-white tableware aesthetic)
        ctx.strokeStyle = '#1e4b8f';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(0, 48);
        ctx.lineTo(512, 48);
        ctx.moveTo(0, 464);
        ctx.lineTo(512, 464);
        ctx.stroke();

        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 62);
        ctx.lineTo(512, 62);
        ctx.moveTo(0, 450);
        ctx.lineTo(512, 450);
        ctx.stroke();

        // Floral motifs along middle band
        for (let x = 32; x < 512; x += 64) {
            ctx.save();
            ctx.translate(x, 256);
            ctx.fillStyle = '#255bb0';
            for (let p = 0; p < 6; p++) {
                ctx.rotate((Math.PI * 2) / 6);
                ctx.beginPath();
                ctx.ellipse(0, 18, 7, 14, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#dbeafe';
            ctx.beginPath();
            ctx.arc(0, 0, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        return this._register(new THREE.CanvasTexture(canvas), { repeatX: 1, repeatY: 1 });
    }

    createHSISignTexture() {
        const canvas = makeCanvas(1024, 320);
        const ctx = canvas.getContext('2d');

        // Deep architectural navy backdrop
        const grad = ctx.createLinearGradient(0, 0, 1024, 320);
        grad.addColorStop(0, '#0f2342');
        grad.addColorStop(1, '#1a3a6c');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 320);

        // Gold border trim
        ctx.strokeStyle = '#f6c85f';
        ctx.lineWidth = 10;
        ctx.strokeRect(14, 14, 996, 292);

        // HSI Main Title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 148px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('HSI', 512, 128);

        // Subtitle
        ctx.fillStyle = '#fde68a';
        ctx.font = '600 32px "Segoe UI", Arial, sans-serif';
        ctx.fillText('PT HAENG NAM SEJAHTERA INDONESIA', 512, 236);

        return this._register(new THREE.CanvasTexture(canvas), { repeatX: 1, repeatY: 1 });
    }

    createBazaarBannerTexture() {
        const canvas = makeCanvas(1024, 256);
        const ctx = canvas.getContext('2d');

        const grad = ctx.createLinearGradient(0, 0, 1024, 0);
        grad.addColorStop(0, '#1e3a8a');
        grad.addColorStop(0.5, '#2563eb');
        grad.addColorStop(1, '#1e3a8a');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 256);

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 8;
        ctx.strokeRect(12, 12, 1000, 232);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 64px "Segoe UI", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('BAZAR KERAMIK HSI', 512, 104);

        ctx.fillStyle = '#e0f2fe';
        ctx.font = '500 30px "Segoe UI", Arial, sans-serif';
        ctx.fillText('Fine Porcelain & Ceramic Tableware Collection', 512, 178);

        return this._register(new THREE.CanvasTexture(canvas), { repeatX: 1, repeatY: 1 });
    }

    createContactShadowTexture() {
        const canvas = makeCanvas(256, 256);
        const ctx = canvas.getContext('2d');
        const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
        grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.24)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        this.textures.push(tex);
        return tex;
    }

    createFireflyTexture() {
        const canvas = makeCanvas(128, 128);
        const ctx = canvas.getContext('2d');
        const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 60);
        grad.addColorStop(0, 'rgba(255, 250, 210, 1.0)');
        grad.addColorStop(0.25, 'rgba(255, 215, 90, 0.85)');
        grad.addColorStop(0.65, 'rgba(255, 175, 40, 0.25)');
        grad.addColorStop(1, 'rgba(255, 160, 0, 0.0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 128, 128);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        this.textures.push(tex);
        return tex;
    }

    dispose() {
        for (const tex of this.textures) {
            tex.dispose();
        }
        this.textures.length = 0;
    }
}
