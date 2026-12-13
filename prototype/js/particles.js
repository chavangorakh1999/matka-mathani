// GENERATED from lib/particles.ts — do not edit.
// Light particles over the story scene: sunlit dust, rising steam, stars, churned flecks and
// embers. Each chapter sets a weight for its mode; modes fade in and out with the chapters.
// Framework-free so the prototype can use the same code.
const MODES = ['dust', 'steam', 'stars', 'flecks', 'embers'];
const COUNT = { dust: 46, steam: 14, stars: 60, flecks: 40, embers: 34 };
const rand = (a, b) => a + Math.random() * (b - a);
export class Particles {
    constructor(canvas) {
        this.canvas = canvas;
        this.pools = {};
        this.weights = {};
        this.raf = 0;
        this.last = 0;
        this.w = 0;
        this.h = 0;
        this.dpr = 1;
        this.cleared = true;
        /** Horizontal centre of the action (0..1), where steam and embers rise from. */
        this.focusX = 0.64;
        this.running = false;
        this.ctx = canvas.getContext('2d');
        for (const m of MODES) {
            this.weights[m] = 0;
            this.pools[m] = Array.from({ length: COUNT[m] }, () => this.spawn(m, true));
        }
    }
    setWeights(w) {
        for (const m of MODES)
            this.weights[m] = w[m] ?? 0;
    }
    resize() {
        const rect = this.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height)
            return;
        this.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        this.w = rect.width;
        this.h = rect.height;
        this.canvas.width = Math.round(rect.width * this.dpr);
        this.canvas.height = Math.round(rect.height * this.dpr);
    }
    start() {
        if (this.running)
            return;
        this.running = true;
        this.last = 0;
        this.resize();
        const tick = (t) => {
            const dt = Math.min(0.05, (t - (this.last || t)) / 1000);
            this.last = t;
            this.frame(dt, t / 1000);
            this.raf = requestAnimationFrame(tick);
        };
        this.raf = requestAnimationFrame(tick);
    }
    stop() {
        this.running = false;
        cancelAnimationFrame(this.raf);
    }
    spawn(m, initial = false) {
        const fx = this.focusX;
        switch (m) {
            case 'dust':
                return { x: rand(0.3, 1), y: rand(0, 1), vx: rand(-0.004, 0.01), vy: rand(-0.012, 0.004), r: rand(0.8, 2.4), phase: rand(0, 6.3), life: 1 };
            case 'steam':
                return { x: fx + rand(-0.06, 0.06), y: initial ? rand(0.2, 0.6) : rand(0.5, 0.6), vx: rand(-0.01, 0.01), vy: rand(-0.06, -0.035), r: rand(18, 34), phase: rand(0, 6.3), life: 1 };
            case 'stars':
                return { x: rand(0, 1), y: rand(0, 0.55), vx: 0, vy: 0, r: rand(0.6, 1.8), phase: rand(0, 6.3), life: 1 };
            case 'flecks':
                return { x: fx, y: 0.56, vx: rand(0.3, 0.9), vy: rand(0.04, 0.2), r: rand(1, 2.6), phase: rand(0, 6.3), life: rand(0, 1) };
            case 'embers':
                return { x: fx + rand(-0.1, 0.1), y: initial ? rand(0.3, 0.9) : rand(0.78, 0.9), vx: rand(-0.01, 0.01), vy: rand(-0.12, -0.05), r: rand(1, 2.8), phase: rand(0, 6.3), life: 1 };
        }
    }
    frame(dt, time) {
        const ctx = this.ctx;
        if (!ctx || !this.w)
            return;
        const total = MODES.reduce((s, m) => s + this.weights[m], 0);
        if (total < 0.01) {
            if (!this.cleared)
                ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            this.cleared = true;
            return;
        }
        this.cleared = false;
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.clearRect(0, 0, this.w, this.h);
        const W = this.w;
        const H = this.h;
        for (const m of MODES) {
            const weight = this.weights[m];
            const pool = this.pools[m];
            for (let i = 0; i < pool.length; i++) {
                const p = pool[i];
                switch (m) {
                    case 'dust':
                        p.x += (p.vx + Math.sin(time * 0.4 + p.phase) * 0.003) * dt;
                        p.y += (p.vy + Math.cos(time * 0.3 + p.phase) * 0.004) * dt;
                        if (p.x > 1.02 || p.y < -0.02 || p.y > 1.02)
                            pool[i] = this.spawn(m);
                        break;
                    case 'steam':
                        p.x += (p.vx + Math.sin(time * 0.8 + p.phase) * 0.01) * dt;
                        p.y += p.vy * dt;
                        p.r += 10 * dt;
                        if (p.y < 0.12)
                            pool[i] = this.spawn(m);
                        break;
                    case 'flecks':
                        p.life += dt * p.vy;
                        if (p.life > 1)
                            p.life -= 1;
                        break;
                    case 'embers':
                        p.x += (p.vx + Math.sin(time * 2 + p.phase) * 0.02) * dt;
                        p.y += p.vy * dt;
                        if (p.y < 0.2)
                            pool[i] = this.spawn(m);
                        break;
                    default:
                        break;
                }
                if (weight < 0.01)
                    continue;
                let x = p.x * W;
                let y = p.y * H;
                let a = weight;
                let color = '255,236,200';
                switch (m) {
                    case 'dust':
                        a *= 0.35 + 0.35 * Math.sin(time * 1.5 + p.phase);
                        color = '255,214,150';
                        break;
                    case 'steam': {
                        const age = (0.6 - p.y) / 0.48;
                        a *= 0.07 * Math.sin(Math.min(1, Math.max(0, age)) * Math.PI);
                        color = '255,250,240';
                        break;
                    }
                    case 'stars':
                        a *= 0.5 + 0.5 * Math.sin(time * 2 + p.phase * 3);
                        color = '250,246,232';
                        break;
                    case 'flecks': {
                        const ang = p.phase + p.life * 6.28 * p.vx;
                        const rad = 0.03 + p.life * 0.16;
                        x = (this.focusX + Math.cos(ang) * rad) * W;
                        y = (0.56 + Math.sin(ang) * rad * 0.35 - p.life * 0.08) * H;
                        a *= 0.6 * Math.sin(p.life * Math.PI);
                        color = '252,240,200';
                        break;
                    }
                    case 'embers': {
                        const age = (0.9 - p.y) / 0.7;
                        a *= 0.9 * (1 - Math.min(1, Math.max(0, age)));
                        color = '255,184,90';
                        break;
                    }
                }
                if (a <= 0.003)
                    continue;
                ctx.beginPath();
                ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`;
                ctx.arc(x, y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }
    }
}
