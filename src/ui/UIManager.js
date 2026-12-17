import { DEPARTMENTS, sanitizeInput } from '../api/WishesAPI.js';

const DIV_COLORS = Object.fromEntries(DEPARTMENTS.map(d => [d.id, d.color]));

/**
 * Glassmorphism HUD + Onboarding Modal controller.
 * Flow: Show Onboarding Modal (Name, Division, Gender, Wish) -> On Submit -> Start Game.
 */
export class UIManager {
    constructor({ api, onWishCreated, onCharacterSelected, character, cameraController, onQualityChange, onModalChange, onGameStart }) {
        this.api = api;
        this.onWishCreated = onWishCreated;
        this.onCharacterSelected = onCharacterSelected;
        this.character = character;
        this.cameraController = cameraController;
        this.onQualityChange = onQualityChange;
        this.onModalChange = onModalChange;
        this.onGameStart = onGameStart;

        this.el = {
            // Loading / Onboarding
            loadingScreen: document.getElementById('loading-screen'),
            onboardingUI: document.getElementById('onboarding-ui'),
            onboardingForm: document.getElementById('onboarding-form'),
            onboardingName: document.getElementById('onboarding-name'),
            onboardingDivision: document.getElementById('onboarding-division'),
            onboardingGender: document.getElementById('onboarding-gender'),
            onboardingWish: document.getElementById('onboarding-wish'),
            onboardingSubmit: document.getElementById('onboarding-submit'),
            onboardingError: document.getElementById('onboarding-error'),
            onboardingProgress: document.getElementById('onboarding-progress'),
            onboardingProgressFill: document.getElementById('onboarding-progress-fill'),
            loadingSub: document.getElementById('loading-sub'),
            loadingPct: document.getElementById('progress-pct'),

            // HUD
            hud: document.getElementById('hud'),
            total: document.getElementById('total-wishes'),
            divisionStats: document.getElementById('division-stats'),
            modeBadge: document.getElementById('mode-badge'),
            btnMenu: document.getElementById('btn-menu'),
            btnStats: document.getElementById('btn-stats'),
            proximityBadge: document.getElementById('proximity-badge'),
            
            // Orientation & Guide Modals
            modalOrientation: document.getElementById('modal-orientation'),
            btnStartExploring: document.getElementById('btn-start-exploring'),
            modalGuide: document.getElementById('modal-guide'),
            btnDoneGuide: document.getElementById('btn-done-guide'),

            // Fullscreen Toggle
            btnFullscreenToggle: document.getElementById('btn-fullscreen-toggle'),

            // Wish Modal
            modalWish: document.getElementById('modal-wish'),
            btnCloseWish: document.getElementById('btn-close-wish'),
            btnSubmitWish: document.getElementById('btn-submit-wish'),
            wishError: document.getElementById('wish-error'),
            wishName: document.getElementById('wish-name'),
            wishDivision: document.getElementById('wish-division'),
            wishMessage: document.getElementById('wish-message'),

            // Leaf Modal
            modalLeaf: document.getElementById('modal-leaf'),
            btnCloseLeaf: document.getElementById('btn-close-leaf'),
            leafContent: document.getElementById('leaf-content'),
            leafMeta: document.getElementById('leaf-meta'),

            // Stats Modal
            modalStats: document.getElementById('modal-stats'),
            btnCloseStats: document.getElementById('btn-close-stats'),
            statTotal: document.getElementById('stat-total'),
            donutChart: document.getElementById('donut-chart'),
            donutLegend: document.getElementById('donut-legend'),
            latestList: document.getElementById('latest-list'),
        };

        this.snapshot = null;
        this._bind();
    }

    _bind() {
        // Onboarding
        this.el.onboardingSubmit?.addEventListener('click', () => this._submitOnboarding());
        this.el.onboardingForm?.addEventListener('submit', (event) => { event.preventDefault(); this._submitOnboarding(); });
        this.el.onboardingGender?.querySelectorAll('.gender-option').forEach(opt => {
            const selectGender = () => {
                this.el.onboardingGender.querySelectorAll('.gender-option').forEach(o => o.classList.remove('active'));
                opt.classList.add('active');
            };
            opt.addEventListener('click', selectGender);
            opt.addEventListener('touchend', (event) => { event.preventDefault(); selectGender(); }, { passive: false });
        });

        // HUD Actions
        this.el.proximityBadge?.addEventListener('click', () => this.openWishesAtTree());
        window.addEventListener('keydown', (event) => {
            if (event.code === 'KeyE' && this.el.proximityBadge?.classList.contains('visible')) this.openWishesAtTree();
        });

        // Modals
        this.el.btnCloseWish?.addEventListener('click', () => this.closeWishModal());
        this.el.btnCloseLeaf?.addEventListener('click', () => this.closeLeafModal());
        this.el.btnCloseStats?.addEventListener('click', () => this.closeStatsModal());
        this.el.btnFullscreenToggle?.addEventListener('click', () => this._toggleFullscreen());
        this.el.btnStartExploring?.addEventListener('click', () => {
            this.closeOrientationModal();
            this.openGuideModal();
        });
        this.el.btnDoneGuide?.addEventListener('click', () => {
            this.closeGuideModal();
            if (this.onGameStart) this.onGameStart();
        });

        // Wish Form
        this.el.btnSubmitWish?.addEventListener('click', () => this._submitWish());

        // Settings
        this.el.settingsToggle?.addEventListener('click', () => {
            this.el.settingsPanel?.classList.toggle('hidden');
        });
        this.el.qualitySelect?.addEventListener('change', (e) => {
            if (this.onQualityChange) this.onQualityChange(e.target.value);
        });
        this.el.btnFullscreen?.addEventListener('click', () => this._toggleFullscreen());
    }

    setProgress(pct, msg) {
        if (this.el.onboardingProgressFill) this.el.onboardingProgressFill.style.width = `${pct * 100}%`;
        if (this.el.onboardingProgress) this.el.onboardingProgress.textContent = msg;
        if (this.el.loadingPct) this.el.loadingPct.textContent = `${(pct * 100).toFixed(0)}%`;
        if (this.el.loadingSub) this.el.loadingSub.textContent = msg;
    }

    async _submitOnboarding() {
        const name = this.el.onboardingName?.value.trim();
        const division = this.el.onboardingDivision?.value;
        const gender = this.el.onboardingGender.querySelector('.gender-option.active')?.dataset.gender || 'female';
        const wish = this.el.onboardingWish?.value.trim();

        if (name.length < 2) return this._showOnboardingError('Nama minimal 2 karakter.');
        if (wish.length < 5) return this._showOnboardingError('Harapan minimal 5 karakter.');

        this.el.onboardingSubmit.disabled = true;
        this.el.onboardingSubmit.textContent = 'Memulai...';

        try {
            const result = await this.api.createWish({ name, department: division, message: wish });
            this.setSnapshot(result.snapshot);
            if (this.onWishCreated) this.onWishCreated(result.wish);
            this.el.onboardingSubmit.disabled = true;

            this.el.loadingScreen.classList.add('hidden');
            this.el.hud.style.display = 'block';
            this.openOrientationModal();
            if (this.onCharacterSelected) this.onCharacterSelected(gender);
        } catch (err) {
            this._showOnboardingError(err.message || 'Gagal memulai perjalanan.');
            this.el.onboardingSubmit.disabled = false;
            this.el.onboardingSubmit.textContent = 'Mulai Menjelajah';
        }
    }

    _showOnboardingError(msg) {
        if (this.el.onboardingError) this.el.onboardingError.textContent = msg;
    }

    setSnapshot(snapshot) {
        this.snapshot = snapshot;
        this.renderStats();
    }

    renderStats() {
        const s = this.snapshot;
        if (!s) return;

        if (this.el.total) this.el.total.textContent = s.total.toLocaleString('id-ID');
        if (this.el.divisionStats) {
            this.el.divisionStats.innerHTML = Object.entries(s.byDepartment).map(([name, count]) => `
                <div class="stat-row">
                    <span class="dot" style="background:${DIV_COLORS[name] || '#2563eb'}"></span>
                    <span class="dept-name">${this._esc(name)}</span>
                    <span class="dept-count">${count}</span>
                </div>
            `).join('');
        }
        if (this.el.modeBadge) this.el.modeBadge.textContent = s.mode === 'd1' ? 'D1 Cloud' : 'Lokal';
        if (this.el.statTotal) this.el.statTotal.textContent = s.total.toLocaleString('id-ID');
        this._renderDonut(s);
        this._renderLatest(s.wishes || []);
    }

    _renderDonut(s) {
        if (!this.el.donutChart) return;
        const total = Math.max(1, s.total);
        const segments = Object.entries(s.byDepartment).map(([id, count]) => ({
            id, label: id, color: DIV_COLORS[id] || '#2563eb', count
        })).filter(d => d.count > 0);

        if (segments.length === 0) {
            this.el.donutChart.innerHTML = '<div class="donut-empty">Belum ada harapan</div>';
            if (this.el.donutLegend) this.el.donutLegend.innerHTML = '';
            return;
        }

        let angle = 0;
        const gaps = 1.5;
        const parts = segments.map(seg => {
            const sweep = (seg.count / total) * 360;
            const start = angle + gaps / 2;
            const end = angle + sweep - gaps / 2;
            angle += sweep;
            const a0 = (start * Math.PI) / 180;
            const a1 = (end * Math.PI) / 180;
            const x0 = 50 + Math.cos(a0) * 40;
            const y0 = 50 + Math.sin(a0) * 40;
            const x1 = 50 + Math.cos(a1) * 40;
            const y1 = 50 + Math.sin(a1) * 40;
            const large = end - start > 180 ? 1 : 0;
            return `<path d="M ${x0} ${y0} A 40 40 0 ${large} 1 ${x1} ${y1}" stroke="${seg.color}" stroke-width="15" fill="none" stroke-linecap="butt"/>`;
        });

        this.el.donutChart.innerHTML = `
            <svg viewBox="0 0 100 100" class="donut-svg">
                <circle cx="50" cy="50" r="40" stroke="rgba(255,255,255,0.08)" stroke-width="15" fill="none"/>
                ${parts.join('')}
                <text x="50" y="47" text-anchor="middle" class="donut-center-num">${s.total}</text>
                <text x="50" y="60" text-anchor="middle" class="donut-center-label">Harapan</text>
            </svg>
        `;

        if (this.el.donutLegend) {
            this.el.donutLegend.innerHTML = Object.entries(s.byDepartment).map(([id, count]) => {
                const d = { id, label: id, color: DIV_COLORS[id] || '#2563eb' };
                const pct = s.total ? Math.round((count / s.total) * 100) : 0;
                return `
                    <div class="legend-item">
                        <span class="dot" style="background:${DIV_COLORS[d.id]}"></span>
                        <span>${d.label}</span>
                        <span style="margin-left:auto; font-weight:700; opacity:0.9;">${count} (${pct}%)</span>
                    </div>
                `;
            }).join('');
        }
    }

    _renderLatest(wishes) {
        if (!this.el.latestList) return;
        const latest = wishes.slice(0, 6);
        this.el.latestList.innerHTML = latest.map(w => `
            <div class="latest-card" data-id="${w.id}">
                <div class="header">
                    <span class="name">${this._esc(w.name)}</span>
                    <span class="dept" style="background:${DIV_COLORS[w.department] || '#888'}">${this._esc(w.department)}</span>
                </div>
                <div class="msg">"${this._esc(w.message)}"</div>
                <div class="date">${this._fmtDate(w.created_at)}</div>
            </div>
        `).join('') || '<div class="latest-empty">Belum ada harapan</div>';

        this.el.latestList.querySelectorAll('.latest-card').forEach(item => {
            item.addEventListener('click', () => {
                const id = Number(item.dataset.id);
                const wish = (this.snapshot?.wishes || []).find(w => w.id === id);
                if (wish) this.openLeafModal(wish);
            });
        });
    }

    _setModal(id, active) {
        this.el[id]?.classList.toggle('active', active);
        if (this.onModalChange) this.onModalChange(active);
    }

    openWishModal() { this._setModal('modalWish', true); }
    closeWishModal() { this._setModal('modalWish', false); }
    openStatsModal() { this._setModal('modalStats', true); }
    closeStatsModal() { this._setModal('modalStats', false); }
    openOrientationModal() { this._setModal('modalOrientation', true); }
    closeOrientationModal() { this._setModal('modalOrientation', false); }
    openGuideModal() { this._setModal('modalGuide', true); }
    closeGuideModal() { this._setModal('modalGuide', false); }

    openWishesAtTree() {
        if (!this.el.leafContent) return;
        const wishes = this.snapshot?.wishes || [];
        this.el.leafContent.innerHTML = wishes.map(w => `
            <article class="latest-card">
                <div class="header"><span class="name">${this._esc(w.name)}</span><span class="dept">${this._esc(w.department)}</span></div>
                <p class="msg">“${this._esc(w.message)}”</p>
            </article>
        `).join('') || '<p>Belum ada harapan.</p>';
        this._setModal('modalLeaf', true);
    }

    openLeafModal() { this.openWishesAtTree(); }
    closeLeafModal() { this._setModal('modalLeaf', false); }

    async _submitWish() {
        const name = this.el.wishName?.value.trim();
        const division = this.el.wishDivision?.value;
        const message = this.el.wishMessage?.value.trim();

        if (name.length < 2 || message.length < 5) {
            if (this.el.wishError) this.el.wishError.textContent = 'Harap isi data dengan benar.';
            return;
        }

        this.el.btnSubmitWish.disabled = true;
        try {
            const result = await this.api.createWish({ name, department: division, message });
            this.setSnapshot(result.snapshot);
            if (this.onWishCreated) this.onWishCreated(result.wish);
            this.closeWishModal();
            this.el.wishName.value = '';
            this.el.wishMessage.value = '';
        } catch (err) {
            if (this.el.wishError) this.el.wishError.textContent = err.message;
        } finally {
            this.el.btnSubmitWish.disabled = false;
        }
    }

    showProximity(show) { this.el.proximityBadge?.classList.toggle('visible', !!show); }
    _toggleFullscreen() {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
            if (screen.orientation && screen.orientation.lock) {
                screen.orientation.lock('landscape').catch(e => console.log('Orientation lock failed:', e));
            }
            this.el.btnFullscreenToggle.innerHTML = '⛶';
        } else {
            document.exitFullscreen();
            if (screen.orientation && screen.orientation.unlock) {
                screen.orientation.unlock();
            }
            this.el.btnFullscreenToggle.innerHTML = '⛶';
        }
    }
    _fmtDate(iso) {
        try { return new Date(iso).toLocaleDateString('id-ID', { day:'numeric', month:'short', year:'numeric' }); }
        catch { return '-'; }
    }
    _esc(s) { return s.replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }
}
