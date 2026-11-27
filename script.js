{
    const $ = s => document.querySelector(s);
    const cv = $('#cv'),
        g = cv.getContext('2d');
    const COL = ['#ff5a5f', '#ffd23f', '#3ee6c1', '#5aa9ff'];
    const KEYS = ['d', 'f', 'j', 'k'];
    const SONGS = [{
        id: 'lofi',
        nome: 'Sexta Preguiçosa',
        info: '90 BPM · lo-fi de café',
        bpm: 90,
        root: 50,
        prog: [0, 5, 2, 6],
        bars: 24,
        seed: 7,
        drive: 0
    }, {
        id: 'turbo',
        nome: 'Turbo Total',
        info: '138 BPM · eletrônica acelerada',
        bpm: 138,
        root: 52,
        prog: [0, 6, 5, 6],
        bars: 36,
        seed: 21,
        drive: 1
    }];
    const DIFS = [{
        nome: 'Fácil',
        look: 1.7
    }, {
        nome: 'Normal',
        look: 1.3
    }, {
        nome: 'Difícil',
        look: 1.0
    }];
    const SC = [0, 2, 3, 5, 7, 8, 10];
    const midi = (root, d) => root + 12 * Math.floor(d / 7) + SC[((d % 7) + 7) % 7];
    let si = 0,
        dif = 1,
        focus = 0;
    const FOCUS = ['Tudo', 'Guitarra', 'Batida'];
    try {
        const s = JSON.parse(localStorage.getItem('palco-sel') || 'null');
        if (s) {
            si = s.si | 0;
            dif = s.dif | 0
        }
    } catch (e) {}

    function rng(s) {
        return () => {
            s |= 0;
            s = s + 0x6D2B79F5 | 0;
            let t = Math.imul(s ^ s >>> 15, 1 | s);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296
        }
    }

    function build(song, df) {
        if (song.custom) return chartFrom(song.an, df, focus);
        const r = rng(song.seed * 10 + df),
            beat = 60 / song.bpm,
            st = beat / 2,
            ev = [],
            notes = [],
            total = song.bars + 2;
        let deg = 9;
        const onP = [.45, .7, .85][df],
            offP = [0, .22, .48][df],
            adj = [0, .08, .15, -.12];
        const lane = d => Math.min(3, Math.max(0, Math.floor((d - 7) / 2)));
        for (let b = 0; b < total; b++) {
            const ch = song.prog[b % 4],
                bt = b * 4 * beat,
                intro = b === 0,
                last = b === total - 1;
            if (song.drive) {
                if (!last)[0, 2, 4].forEach(k => ev.push({
                    t: bt,
                    ty: 'pad',
                    m: midi(song.root, ch + k),
                    d: 4 * beat
                }));
            } else {
                // piano lo-fi de fundo: acorde com 7ª e 9ª, notas "roladas" de baixo pra cima, uma vez por compasso.
                // é baixo e de ataque lento (bg) pra não soar como a melodia, que só toca quando o jogador acerta
                const hits = [[0, 4 * beat, .035]];
                const vz = (last ? [0, 2, 4, 6] : [0, 2, 4, 6, 8]).map(k => {
                    let m = midi(song.root, (last ? 0 : ch) + k);
                    while (m > song.root + 14) m -= 12;
                    return m
                }).sort((a, b) => a - b);
                hits.forEach(([o, d, v]) => vz.forEach((m, i) => ev.push({
                    t: bt + o + i * .018,
                    ty: 'keys',
                    m,
                    d,
                    v,
                    bg: 1
                })));
            }
            if (last) {
                ev.push({
                    t: bt,
                    ty: 'kick'
                }, {
                    t: bt,
                    ty: 'bass',
                    m: midi(song.root - 12, 0),
                    d: beat * 3
                });
                notes.push({
                    t: bt,
                    lane: 0,
                    m: midi(song.root, 7),
                    d: beat * 2
                });
                if (df > 0) notes.push({
                    t: bt,
                    lane: 3,
                    m: midi(song.root, 11),
                    d: beat * 2
                });
                continue;
            }
            for (let s = 0; s < 8; s++) {
                // no lo-fi as colcheias do contratempo atrasam um pouco (swing)
                const t = bt + s * st + (s % 2 && !song.drive ? st * .18 : 0);
                if (s % 4 === 0 || (song.drive && s % 2 === 0)) ev.push({
                    t,
                    ty: 'kick'
                });
                if (s === 2 || s === 6) ev.push({
                    t,
                    ty: 'snare'
                });
                if (song.drive || s % 2 === 1) ev.push({
                    t,
                    ty: 'hat',
                    soft: !song.drive
                });
                if (intro) continue;
                if ([0, 3, 4, 6].includes(s)) ev.push({
                    t,
                    ty: 'bass',
                    m: midi(song.root - 12, ch),
                    d: st * .9
                });
                const sec = Math.floor((b - 1) / 8) % 4,
                    on = s % 2 === 0;
                if (!on && offP === 0) continue;
                if (r() > (on ? onP : offP) + adj[sec] && !(s === 0)) continue;
                if (s === 0 && df === 0 && r() > .8) continue;
                if (s % 4 === 0) {
                    const c = [ch + 7, ch + 9, ch + 11, ch + 14].filter(x => x >= 7 && x <= 14);
                    deg = c.reduce((a, x) => Math.abs(x - deg) < Math.abs(a - deg) ? x : a, c[0]);
                    if (r() < .3) deg = c[Math.floor(r() * c.length)];
                } else deg += [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)];
                deg = Math.max(7, Math.min(14, deg));
                notes.push({
                    t,
                    lane: lane(deg),
                    m: midi(song.root, deg),
                    d: st * 1.6
                });
                if (df === 2 && s === 0 && r() < .45) {
                    const d2 = deg < 11 ? deg + 4 : deg - 4;
                    if (lane(d2) !== lane(deg)) notes.push({
                        t,
                        lane: lane(d2),
                        m: midi(song.root, d2),
                        d: st * 1.6
                    });
                }
            }
        }
        ev.sort((a, b) => a.t - b.t);
        notes.sort((a, b) => a.t - b.t);
        return {
            ev,
            notes,
            beat,
            len: total * 4 * beat
        };
    }
    /* ---------- áudio ---------- */
    let ac, master, noise, send, songGain, songLP, src = null;
    // efeito lo-fi: tone = filtro geral que abafa a mistura, wow = oscilação lenta de afinação (fita/vinil gasto)
    let tone, wow, lofi = false;

    function initAudio() {
        if (ac) return;
        ac = new(window.AudioContext || window.webkitAudioContext)();
        const comp = ac.createDynamicsCompressor();
        master = ac.createGain();
        master.gain.value = .8;
        tone = ac.createBiquadFilter();
        tone.type = 'lowpass';
        tone.frequency.value = 20000;
        tone.Q.value = .5;
        master.connect(tone);
        tone.connect(comp);
        const lfo = ac.createOscillator();
        lfo.frequency.value = .45;
        wow = ac.createGain();
        wow.gain.value = 0;
        lfo.connect(wow);
        lfo.start();
        comp.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // reverb de sala gerado
        const sr = ac.sampleRate,
            n = Math.floor(sr * 2.2),
            ir = ac.createBuffer(2, n, sr);
        for (let c = 0; c < 2; c++) {
            const x = ir.getChannelData(c);
            for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2
        }
        const verb = ac.createConvolver();
        verb.buffer = ir;
        send = ac.createGain();
        send.gain.value = .25;
        send.connect(verb);
        verb.connect(master);
        // canal da música carregada (abafa quando erra)
        songLP = ac.createBiquadFilter();
        songLP.type = 'lowpass';
        songLP.frequency.value = 20000;
        songLP.connect(master);
        songGain = ac.createGain();
        songGain.connect(songLP);
    }
    const hz = m => 440 * 2 ** ((m - 69) / 12);

    function env(t, a, peak, dec, wet) {
        const n = ac.createGain();
        n.gain.setValueAtTime(.0001, t);
        n.gain.exponentialRampToValueAtTime(peak, t + a);
        n.gain.exponentialRampToValueAtTime(.0001, t + a + dec);
        n.connect(master);
        if (wet) n.connect(send);
        return n
    }

    function osc(type, f, t, dur, dest, det) {
        const o = ac.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(f, t);
        if (det) o.detune.value = det;
        if (lofi) wow.connect(o.detune);
        o.connect(dest);
        o.start(t);
        o.stop(t + dur + .05);
        return o
    }

    function filt(type, f, dest, q) {
        const x = ac.createBiquadFilter();
        x.type = type;
        x.frequency.value = f;
        if (q) x.Q.value = q;
        x.connect(dest);
        return x
    }

    function nz(t, dur, dest) {
        const n = ac.createBufferSource();
        n.buffer = noise;
        n.connect(dest);
        n.start(t);
        n.stop(t + dur)
    }
    // corda dedilhada (Karplus-Strong), gerada uma vez por nota e guardada
    const ksCache = new Map(),
        curves = new Map();

    function ks(m, T, bright, dur) {
        const k = m + '|' + T + '|' + bright + '|' + dur;
        if (ksCache.has(k)) return ksCache.get(k);
        const sr = ac.sampleRate,
            f = hz(m),
            N = Math.max(2, Math.round(sr / f)),
            len = Math.floor(sr * dur),
            b = ac.createBuffer(1, len, sr),
            d = b.getChannelData(0),
            ring = new Float32Array(N);
        // ruído suavizado (palhetada) + posição da palheta perto da ponte (corta alguns harmônicos, como numa corda real)
        const ex = new Float32Array(N),
            P = Math.max(1, Math.round(N * .14));
        let p = 0,
            mx = 1e-6;
        for (let i = 0; i < N; i++) {
            p += ((Math.random() * 2 - 1) - p) * bright;
            ex[i] = p
        }
        for (let i = 0; i < N; i++) {
            ring[i] = ex[i] - ex[(i - P + N) % N];
            mx = Math.max(mx, Math.abs(ring[i]))
        }
        for (let i = 0; i < N; i++) ring[i] /= mx;
        const gper = 10 ** (-3 / (f * T));
        let idx = 0;
        for (let i = 0; i < len; i++) {
            const a = ring[idx],
                nx = ring[(idx + 1) % N];
            ring[idx] = (a + nx) * .5 * gper;
            d[i] = a;
            idx = (idx + 1) % N
        }
        const fade = Math.floor(sr * .04);
        for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
        b.rate = f / (sr / (N + .5));
        ksCache.set(k, b);
        return b;
    }

    function curve(k) {
        if (curves.has(k)) return curves.get(k);
        const n = 1024,
            c = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            const x = i / (n - 1) * 2 - 1;
            c[i] = Math.tanh(k * x) / Math.tanh(k)
        }
        curves.set(k, c);
        return c
    }

    function pluck(m, t, o) {
        const b = ks(m, o.T, o.bright, o.dur),
            mix = ac.createGain();
        const go = (rate, at, v) => {
            const s = ac.createBufferSource();
            s.buffer = b;
            s.playbackRate.value = rate;
            if (lofi && s.detune) wow.connect(s.detune);
            const g2 = ac.createGain();
            g2.gain.value = v;
            s.connect(g2);
            g2.connect(mix);
            s.start(at)
        };
        go(b.rate, t, 1);
        if (o.dbl) go(b.rate * 1.0018, t + .007, .55);
        // cadeia de amplificador: (pré + saturação) → corta graves embolados → realce de médios → caixa (corta o chiado agudo)
        let node = mix;
        if (o.drive) {
            const pre = ac.createGain();
            pre.gain.value = o.drive;
            const ws = ac.createWaveShaper();
            ws.curve = curve(2.5);
            ws.oversample = '4x';
            mix.connect(pre);
            pre.connect(ws);
            node = ws
        }
        const hp = ac.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = o.hp || 70;
        node.connect(hp);
        const mid = ac.createBiquadFilter();
        mid.type = 'peaking';
        mid.frequency.value = o.mid || 800;
        mid.Q.value = .8;
        mid.gain.value = o.midG || 2;
        hp.connect(mid);
        const lp = ac.createBiquadFilter();
        lp.frequency.value = o.lp;
        lp.Q.value = .6;
        mid.connect(lp);
        const gn = ac.createGain();
        gn.gain.value = o.vol;
        lp.connect(gn);
        gn.connect(master);
        if (o.wet) gn.connect(send);
    }
    const LEAD = [{
        T: 3,
        bright: .25,
        dur: 1.8,
        lp: 1700,
        mid: 450,
        midG: 3,
        hp: 80,
        vol: .7,
        drive: 0,
        wet: 1,
        dbl: 1
    }, {
        T: 2.4,
        bright: .5,
        dur: 1.5,
        lp: 2600,
        mid: 900,
        midG: 4,
        hp: 90,
        vol: .22,
        drive: 6,
        wet: 1,
        dbl: 1
    }];
    const BASS = {
        T: 1.1,
        bright: .3,
        dur: .6,
        lp: 900,
        mid: 120,
        midG: 2,
        hp: 35,
        vol: .04,
        drive: 0,
        wet: 0
    };

    function playLead(m, t, song) {
        // no lo-fi a melodia sai no piano elétrico, no mesmo registro dos acordes
        if (!song.drive) return play({
            ty: 'keys',
            m: m - 12,
            d: 1.4,
            v: .13
        }, t);
        // uma oitava abaixo: região natural da guitarra
        const o = LEAD[song.drive];
        pluck(m - 12, t, o);
        if (song.drive) pluck(m - 5, t, {
            ...o,
            vol: o.vol * .7
        });
    }

    function play(e, t) {
        switch (e.ty) {
            case 'kick': {
                const o = osc('sine', 160, t, .4, env(t, .002, 1, .32));
                o.frequency.exponentialRampToValueAtTime(45, t + .1);
                nz(t, .01, filt('lowpass', 3000, env(t, .001, .12, .008)));
                break
            }
            case 'snare':
                nz(t, .25, filt('bandpass', 2200, env(t, .002, .4, .18, 1), .6));
                osc('triangle', 200, t, .12, env(t, .002, .2, .09));
                break;
            case 'hat':
                // no lo-fi o chimbal é mais baixo e abafado (sem o chiado acima de ~9 kHz)
                if (e.soft) nz(t, .06, filt('highpass', 5000, filt('lowpass', 9000, env(t, .001, .045, .03))));
                else nz(t, .06, filt('highpass', 8000, env(t, .001, .08, .035)));
                break;
            case 'bass':
                pluck(e.m, t, BASS);
                osc('sine', hz(e.m), t, e.d, env(t, .005, .22, e.d));
                break;
            case 'pad': {
                const dst = filt('lowpass', 1100, env(t, .4, .03, e.d, 1));
                osc('sawtooth', hz(e.m), t, e.d + .4, dst, -7);
                osc('sawtooth', hz(e.m), t, e.d + .4, dst, 7);
                break
            }
            case 'keys': {
                // piano elétrico: corpo em onda triangular abafada + "sino" curto uma oitava acima
                // acorde de fundo (bg): entra devagar, mais escuro e sem o "sino"
                const f = hz(e.m);
                if (e.bg) {
                    osc('triangle', f, t, e.d, filt('lowpass', 900, env(t, .08, e.v, e.d, 1)));
                    break
                }
                osc('triangle', f, t, e.d, filt('lowpass', 1300, env(t, .006, e.v, e.d, 1)));
                osc('sine', f * 2, t, e.d, env(t, .003, e.v * .25, Math.min(.5, e.d)));
                break
            }
            case 'miss':
                // no lo-fi o som de erro é um "tum" baixo e abafado
                if (lofi) nz(t, .08, filt('lowpass', 400, env(t, .002, .08, .06)));
                else nz(t, .09, filt('bandpass', 700, env(t, .001, .3, .07), 2));
                break;
        }
    }

    function muffle() {
        const t = ac.currentTime,
            f = songLP.frequency,
            v = songGain.gain;
        f.cancelScheduledValues(t);
        f.setValueAtTime(600, t);
        f.exponentialRampToValueAtTime(20000, t + .45);
        v.cancelScheduledValues(t);
        v.setValueAtTime(.55, t);
        v.linearRampToValueAtTime(1, t + .45)
    }

    function setMix(song) {
        lofi = !song.custom && !song.drive;
        const t = ac.currentTime;
        tone.frequency.setValueAtTime(lofi ? 2200 : 20000, t);
        master.gain.setValueAtTime(lofi ? .5 : .8, t);
        wow.gain.setValueAtTime(lofi ? 10 : 0, t);
    }

    function stopSrc() {
        if (src) {
            try {
                src.stop()
            } catch (e) {}
            src.disconnect();
            src = null
        }
    }
    /* ---------- análise da música do usuário ---------- */
    // Núcleo de análise (compartilhado entre o jogo e o teste no Node)
    const tick = () => new Promise(r => setTimeout(r, 0));
    // Camada 1: batidas por bandas (sinais já filtrados: grave, médio, agudo), quadros de 10 ms
    function bandLayer(bands, sr) {
        const hop = Math.round(sr * .01),
            F = Math.floor(bands[0].length / hop);
        const E = bands.map(d => {
            const e = new Float32Array(F);
            for (let f = 0; f < F; f++) {
                let a = 0;
                for (let i = f * hop, j = i + hop; i < j; i++) a += d[i] * d[i];
                e[f] = Math.log(1e-7 + Math.sqrt(a / hop))
            }
            return e
        });
        const O = new Float32Array(F),
            C = new Float32Array(F),
            w = [1.2, 1, .8];
        for (let f = 3; f < F; f++) {
            let tot = 0,
                cc = 0;
            for (let b = 0; b < 3; b++) {
                const e = E[b];
                const v = Math.max(0, e[f] - Math.max(e[f - 1], e[f - 2], e[f - 3])) * w[b];
                tot += v;
                cc += v * b
            }
            O[f] = tot;
            C[f] = tot ? cc / tot : 1
        }
        let bestL = 50,
            bestV = -1;
        const lim = Math.min(F, 6000);
        for (let L = 33; L <= 86; L++) {
            let v = 0;
            for (let f = L; f < lim; f++) v += O[f] * O[f - L];
            if (v > bestV) {
                bestV = v;
                bestL = L
            }
        }
        return {
            O,
            C,
            F,
            dt: .01,
            bpm: 6000 / bestL
        };
    }

    function makeFFT(N) {
        const bits = Math.log2(N),
            rev = new Uint32Array(N),
            cs = new Float32Array(N / 2),
            sn = new Float32Array(N / 2);
        for (let i = 0; i < N; i++) {
            let r = 0;
            for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b);
            rev[i] = r
        }
        for (let i = 0; i < N / 2; i++) {
            cs[i] = Math.cos(2 * Math.PI * i / N);
            sn[i] = -Math.sin(2 * Math.PI * i / N)
        }
        return (re, im) => {
            for (let i = 0; i < N; i++) {
                const j = rev[i];
                if (j > i) {
                    let t = re[i];
                    re[i] = re[j];
                    re[j] = t;
                    t = im[i];
                    im[i] = im[j];
                    im[j] = t
                }
            }
            for (let size = 2; size <= N; size *= 2) {
                const half = size / 2,
                    step = N / size;
                for (let i = 0; i < N; i += size)
                    for (let j = 0, k = 0; j < half; j++, k += step) {
                        const l = i + j + half,
                            tr = re[l] * cs[k] - im[l] * sn[k],
                            ti = re[l] * sn[k] + im[l] * cs[k];
                        re[l] = re[i + j] - tr;
                        im[l] = im[i + j] - ti;
                        re[i + j] += tr;
                        im[i + j] += ti
                    }
            }
        };
    }

    function medN(a, n) {
        for (let i = 1; i < n; i++) {
            const v = a[i];
            let j = i - 1;
            while (j >= 0 && a[j] > v) {
                a[j + 1] = a[j];
                j--
            }
            a[j + 1] = v
        }
        return a[n >> 1]
    }
    // Camada 2: guitarra/melodia. Sinal mono a 11025 Hz.
    // Separa a parte harmônica (notas afinadas) da percussiva por filtros de mediana (HPSS),
    // mede início de notas na parte harmônica e acompanha a altura (pitch) para pegar notas ligadas de solo.
    async function guitarLayer(x, sr, report) {
        const N = 1024,
            hop = 220,
            T = Math.max(1, Math.floor((x.length - N) / hop)),
            b0 = 18,
            b1 = 390,
            nb = b1 - b0;
        const X = new Float32Array(T * nb),
            win = new Float32Array(N),
            fft = makeFFT(N),
            re = new Float32Array(N),
            im = new Float32Array(N);
        for (let i = 0; i < N; i++) win[i] = .5 - .5 * Math.cos(2 * Math.PI * i / (N - 1));
        let mx = 1e-9;
        for (let t = 0; t < T; t++) {
            const o = t * hop;
            for (let i = 0; i < N; i++) {
                re[i] = x[o + i] * win[i];
                im[i] = 0
            }
            fft(re, im);
            for (let b = 0; b < nb; b++) {
                const k = b + b0,
                    v = Math.hypot(re[k], im[k]);
                X[t * nb + b] = v;
                if (v > mx) mx = v
            }
            if (t % 2000 === 0) await tick()
        }
        for (let i = 0; i < X.length; i++) X[i] /= mx;
        report && report('Separando a guitarra da bateria…');
        await tick();
        const Hm = new Float32Array(T * nb),
            tmp = new Float32Array(11);
        for (let t = 0; t < T; t++) {
            for (let b = 0; b < nb; b++) {
                let n = 0;
                for (let j = -3; j <= 3; j++) {
                    const tt = t + j;
                    if (tt >= 0 && tt < T) tmp[n++] = X[tt * nb + b]
                }
                Hm[t * nb + b] = medN(tmp, n)
            }
            if (t % 3000 === 0) await tick()
        }
        // máscara harmônica (mediana na frequência = percussivo)
        const row = new Float32Array(nb);
        for (let t = 0; t < T; t++) {
            const o = t * nb;
            for (let b = 0; b < nb; b++) {
                let n = 0;
                for (let j = -4; j <= 4; j++) {
                    const bb = b + j;
                    if (bb >= 0 && bb < nb) tmp[n++] = X[o + bb]
                }
                row[b] = medN(tmp, n)
            }
            for (let b = 0; b < nb; b++) {
                const h = Hm[o + b],
                    p = row[b],
                    h2 = h * h;
                Hm[o + b] = X[o + b] * (h2 / (h2 + p * p + 1e-12))
            }
            if (t % 3000 === 0) await tick()
        }
        report && report('Seguindo as notas da melodia…');
        await tick();
        const Oh = new Float32Array(T),
            Pt = new Float32Array(T),
            Cf = new Float32Array(T),
            En = new Float32Array(T),
            prev = new Float32Array(nb),
            sal = new Float32Array(130);
        for (let t = 0; t < T; t++) {
            const o = t * nb;
            let fl = 0,
                en = 0;
            for (let b = 0; b < nb; b++) {
                const v = Math.log1p(200 * Hm[o + b]);
                if (t) fl += Math.max(0, v - prev[b]);
                prev[b] = v;
                en += Hm[o + b]
            }
            Oh[t] = fl;
            En[t] = en;
            let best = 0,
                bk = 0;
            for (let k = b0; k <= 120; k++) {
                let s = 0;
                for (let h = 1; h <= 5; h++) {
                    const kk = h * k;
                    if (kk >= b1) break;
                    s += Hm[o + kk - b0] * (1 - .15 * (h - 1))
                }
                sal[k] = s;
                if (s > best) {
                    best = s;
                    bk = k
                }
            }
            let dlt = 0;
            if (bk > b0 && bk < 120) {
                const a = sal[bk - 1],
                    c = sal[bk + 1],
                    den = a - 2 * best + c;
                if (den < 0) dlt = .5 * (a - c) / den
            }
            Pt[t] = 69 + 12 * Math.log2((bk + dlt) * sr / N / 440);
            Cf[t] = best / (en + 1e-9);
        }
        // mudanças de nota (legato do solo) também contam como início
        const cs = Array.from(Cf).sort((a, b) => a - b),
            cth = cs[Math.floor(cs.length * .5)],
            es = Array.from(En).sort((a, b) => a - b),
            eth = es[Math.floor(es.length * .3)];
        let mo = 0;
        for (let t = 0; t < T; t++) mo += Oh[t];
        mo /= T;
        const P = Pt.slice();
        for (let t = 1; t < T - 1; t++) {
            const a = Pt[t - 1],
                b = Pt[t],
                c = Pt[t + 1];
            P[t] = Math.max(Math.min(a, b), Math.min(Math.max(a, b), c))
        }
        const voiced = new Uint8Array(T);
        for (let t = 0; t < T; t++) voiced[t] = Cf[t] > cth && En[t] > eth ? 1 : 0;
        for (let t = 2; t < T - 2; t++) {
            if (!voiced[t] || !voiced[t + 1]) continue;
            const j = Math.abs(P[t] - P[t - 2]),
                st = Math.abs(P[t + 1] - P[t]);
            if (j >= .8 && j < 14 && st < .6 && (Math.abs(P[t] - P[t - 1]) >= .5)) Oh[t] += mo * 1.2 * Math.min(2, Cf[t] / cth)
        }
        return {
            O: Oh,
            P,
            voiced,
            T,
            dt: hop / sr,
            off: N / 2 / sr - .01
        };
    }
    // Trechos de solo: melodia contínua, aguda e mudando de nota rápido, comparado ao resto da própria música
    function findSolos(G) {
        const {
            P,
            voiced,
            T,
            dt
        } = G, S = Math.floor(T * dt), v = new Float32Array(S), pm = new Float32Array(S), chg = new Float32Array(S);
        for (let s = 0; s < S; s++) {
            const a = Math.floor(s / dt),
                b = Math.min(T, Math.floor((s + 1) / dt));
            let n = 0,
                sum = 0,
                c = 0,
                last = null;
            for (let k = a; k < b; k++)
                if (voiced[k]) {
                    n++;
                    sum += P[k];
                    if (last != null && Math.abs(P[k] - last) >= .8) c++;
                    last = P[k]
                } else last = null;
            v[s] = n / (b - a);
            pm[s] = n ? sum / n : 0;
            chg[s] = c
        }
        const sm = (x, r) => x.map((_, i) => {
            let a = 0,
                n = 0;
            for (let j = i - r; j <= i + r; j++)
                if (j >= 0 && j < S) {
                    a += x[j];
                    n++
                } return a / n
        });
        const V = sm(v, 2),
            C = sm(chg, 2),
            Pm = sm(pm.map((p, i) => v[i] > .1 ? p : NaN).map(p => isNaN(p) ? 0 : p), 2);
        const z = x => {
            const m = x.reduce((a, b) => a + b, 0) / S,
                sd = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / S) || 1;
            return x.map(y => (y - m) / sd)
        };
        const zv = z(V),
            zc = z(C),
            zp = z(Pm),
            sc = zv.map((_, i) => zv[i] + zc[i] + .5 * zp[i]);
        const sorted = [...sc].sort((a, b) => a - b),
            th = Math.max(1.5, sorted[Math.floor(S * .9)]);
        const out = [];
        let st = -1;
        for (let s = 0; s <= S; s++) {
            const on = s < S && sc[s] >= th && C[s] >= 2;
            if (on && st < 0) st = s;
            else if (!on && st >= 0) {
                if (s - st >= 4) out.push({
                    a: st,
                    b: s
                });
                st = -1
            }
        }
        return out;
    }

    function pick(O, F, k, W) {
        const ps = new Float64Array(F + 1),
            ps2 = new Float64Array(F + 1);
        for (let f = 0; f < F; f++) {
            ps[f + 1] = ps[f] + O[f];
            ps2[f + 1] = ps2[f] + O[f] * O[f]
        }
        let mx = 0;
        for (let f = 0; f < F; f++) mx = Math.max(mx, O[f]);
        const out = [];
        for (let f = 3; f < F - 3; f++) {
            const v = O[f];
            if (v < mx * .06) continue;
            let pk = true;
            for (let j = -3; j <= 3; j++)
                if (j && O[f + j] > v) {
                    pk = false;
                    break
                } if (!pk) continue;
            const a = Math.max(0, f - W),
                b = Math.min(F, f + W),
                n = b - a,
                mean = (ps[b] - ps[a]) / n,
                sd = Math.sqrt(Math.max(0, (ps2[b] - ps2[a]) / n - mean * mean)),
                th = mean + k * sd;
            if (v > th) out.push({
                f,
                v,
                r: v / th
            })
        }
        return out;
    }
    // focus: 0 = tudo, 1 = guitarra, 2 = batida
    function chartFrom(an, df, focus) {
        const gap = [.36, .2, .13][df];
        const B = an.band,
            G = an.gtr;
        const pc = pick(B.O, B.F, [1.5, 1, .7][df], 50).map(x => ({
            t: x.f * B.dt + .02,
            r: x.r,
            c: B.C[x.f],
            h: 0
        }));
        const hc = pick(G.O, G.T, [1.3, .85, .55][df], 25).map(x => {
            let m = null;
            const ps = [];
            for (let j = 0; j < 4 && x.f + j < G.T; j++)
                if (G.voiced[x.f + j]) ps.push(G.P[x.f + j]);
            if (ps.length >= 2) {
                ps.sort((a, b) => a - b);
                m = ps[ps.length >> 1]
            }
            return {
                t: x.f * G.dt + G.off,
                r: x.r,
                m,
                h: 1
            }
        });
        const solos = G.solos || [];
        const inSolo = t => solos.some(s => t >= s.a - .3 && t <= s.b + .3);
        const Wt = [{
            p: 1,
            h: 1
        }, {
            p: .5,
            h: 1.5
        }, {
            p: 1.4,
            h: .35
        }][focus || 0];
        const all = [...pc.map(x => ({
            ...x,
            s: x.r * Wt.p * (inSolo(x.t) ? .6 : 1)
        })), ...hc.map(x => ({
            ...x,
            s: x.r * Wt.h * (inSolo(x.t) ? 1.6 : 1)
        }))].filter(x => x.s >= .9).sort((a, b) => a.t - b.t);
        const sel = [];
        for (const c of all) {
            const l = sel[sel.length - 1];
            if (l && c.t - l.t < gap * (df && inSolo(c.t) ? .8 : 1)) {
                if (c.s > l.s) sel[sel.length - 1] = c
            } else sel.push(c)
        }
        const pcs = sel.filter(x => !x.h).map(x => x.c).sort((a, b) => a - b),
            q = [.25, .5, .75].map(p => pcs[Math.floor(p * (pcs.length - 1))] || 0);
        const vs = sel.filter(x => !x.h).map(x => x.s).sort((a, b) => b - a),
            strong = vs[Math.floor(vs.length * .08)] || Infinity;
        const hm = sel.filter(x => x.h && x.m != null);
        const notes = [];
        let run = 0,
            prev = -1,
            prevM = null;
        for (const x of sel) {
            let l;
            if (x.h && x.m != null) {
                let n = 0,
                    below = 0;
                for (const y of hm) {
                    if (y.t < x.t - 3) continue;
                    if (y.t > x.t + 3) break;
                    n++;
                    if (y.m < x.m - .3) below++;
                    else if (y.m <= x.m + .3) below += .5
                }
                l = Math.max(0, Math.min(3, Math.floor(below / n * 4)));
                if (prevM != null && prev >= 0) {
                    const d = x.m - prevM;
                    if (Math.abs(d) < .5 && Math.abs(l - prev) <= 1) l = prev;
                    else if (d >= .5 && l < prev) l = Math.min(3, prev + 1);
                    else if (d <= -.5 && l > prev) l = Math.max(0, prev - 1);
                    else if (d >= .5 && l === prev && prev < 3) l++;
                    else if (d <= -.5 && l === prev && prev > 0) l--
                }
                prevM = x.m;
            } else if (x.h) {
                l = prev === 1 ? 2 : 1
            } else {
                l = x.c <= q[0] ? 0 : x.c <= q[1] ? 1 : x.c <= q[2] ? 2 : 3;
                prevM = null
            }
            if (l === prev) {
                run++;
                if (run >= 3) {
                    l = l < 2 ? l + 1 : l - 1;
                    run = 0
                }
            } else if (l !== prev) run = 0;
            prev = l;
            notes.push({
                t: x.t,
                lane: l,
                h: x.h
            });
            if (df === 2 && !x.h && x.s >= strong) notes.push({
                t: x.t,
                lane: (l + 2) % 4,
                h: 0
            })
        }
        return {
            ev: [],
            notes,
            beat: 60 / an.band.bpm,
            len: an.dur,
            solos
        };
    }
    async function analyze(file, report) {
        initAudio();
        report('Abrindo o arquivo…');
        const buf = await ac.decodeAudioData(await file.arrayBuffer()),
            dur = buf.duration;
        report('Ouvindo a bateria…');
        const sr = 22050,
            off = new OfflineAudioContext(3, Math.ceil(dur * sr), sr);
        const s = off.createBufferSource();
        s.buffer = buf;
        const mg = off.createChannelMerger(3);
        [
            ['lowpass', 180],
            ['bandpass', 1200],
            ['highpass', 4000]
        ].forEach(([ty, f], i) => {
            const x = off.createBiquadFilter();
            x.type = ty;
            x.frequency.value = f;
            x.Q.value = .7;
            s.connect(x);
            x.connect(mg, 0, i)
        });
        mg.connect(off.destination);
        s.start();
        const r = await off.startRendering(),
            band = bandLayer([0, 1, 2].map(c => r.getChannelData(c)), sr);
        report('Procurando a guitarra…');
        await tick();
        const sr2 = 11025,
            off2 = new OfflineAudioContext(1, Math.ceil(dur * sr2), sr2),
            s2 = off2.createBufferSource();
        s2.buffer = buf;
        s2.connect(off2.destination);
        s2.start();
        const gtr = await guitarLayer((await off2.startRendering()).getChannelData(0), sr2, report);
        gtr.solos = findSolos(gtr);
        return {
            buf,
            band,
            gtr,
            dur,
            bpm: band.bpm
        };
    }
    /* ---------- estado ---------- */
    let ch = null,
        t0 = 0,
        evI = 0,
        running = false,
        paused = false,
        stats, judg = null,
        fx = [];
    const flash = [0, 0, 0, 0],
        held = [0, 0, 0, 0],
        lights = [0, 0, 0, 0];
    let syncMs = 0,
        pauseT = 0;
    try {
        syncMs = +localStorage.getItem('palco-sync') || 0
    } catch (e) {}
    // tempo do som que está saindo do alto-falante agora (desconta a latência da saída e suaviza os saltos do relógio de áudio)
    function heard() {
        if (ac.getOutputTimestamp) {
            const ts = ac.getOutputTimestamp();
            if (ts.contextTime > 0 && ts.performanceTime > 0) {
                const v = ts.contextTime + (performance.now() - ts.performanceTime) / 1000;
                if (v <= ac.currentTime + .05) return v
            }
        }
        return ac.currentTime - (ac.outputLatency || 0) - (ac.baseLatency || 0);
    }
    const now = () => !ac ? 0 : paused ? pauseT : heard() - t0 - syncMs / 1000;
    const mult = () => Math.min(4, 1 + Math.floor(stats.combo / 10));
    const key = () => 'palco-' + SONGS[si].id + '-' + dif + (SONGS[si].custom ? '-' + focus : '');
    const getBest = () => {
        try {
            return +localStorage.getItem(key()) || 0
        } catch (e) {
            return 0
        }
    };

    function show(id) {
        ['menu', 'pause', 'res'].forEach(x => $('#' + x).hidden = x !== id);
        $('#pb').hidden = !!id
    }

    function start() {
        initAudio();
        ac.resume();
        stopSrc();
        const song = SONGS[si];
        setMix(song);
        ch = build(song, dif);
        ch.notes.forEach(n => n.state = 0);
        stats = {
            score: 0,
            combo: 0,
            max: 0,
            p: 0,
            b: 0,
            o: 0,
            m: 0
        };
        if (song.custom) {
            const first = ch.notes.length ? ch.notes[0].t : 9;
            t0 = ac.currentTime + Math.max(.15, DIFS[dif].look + .3 - first);
            songGain.gain.value = 1;
            songLP.frequency.value = 20000;
            src = ac.createBufferSource();
            src.buffer = song.an.buf;
            src.connect(songGain);
            src.start(t0);
        } else {
            const o = LEAD[song.drive];
            new Set(ch.notes.map(n => n.m)).forEach(m => {
                ks(m - 12, o.T, o.bright, o.dur);
                if (song.drive) ks(m - 5, o.T, o.bright, o.dur)
            });
            new Set(ch.ev.filter(e => e.ty === 'bass').map(e => e.m)).forEach(m => ks(m, BASS.T, BASS.bright, BASS.dur));
            t0 = ac.currentTime + 1;
            try {
                localStorage.setItem('palco-sel', JSON.stringify({
                    si,
                    dif
                }))
            } catch (e) {}
        }
        evI = 0;
        running = true;
        paused = false;
        judg = null;
        fx = [];
        show(null);
        cv.focus?.();
    }

    function pauseGame() {
        if (!running || paused) return;
        pauseT = now();
        paused = true;
        ac.suspend();
        show('pause');
        $('#resume').focus()
    }

    function resumeGame() {
        paused = false;
        ac.resume();
        show(null)
    }

    function toMenu() {
        running = false;
        paused = false;
        ch = null;
        if (ac) {
            ac.resume();
            stopSrc()
        }
        renderMenu();
        show('menu');
        $('#go').focus()
    }

    function finish() {
        running = false;
        stopSrc();
        const n = ch.notes.length,
            acc = n ? (stats.p + stats.b * .7 + stats.o * .4) / n : 0;
        const gr = acc >= .95 ? 'S' : acc >= .85 ? 'A' : acc >= .7 ? 'B' : acc >= .5 ? 'C' : 'D';
        const best = getBest(),
            rec = stats.score > best;
        if (rec) try {
            localStorage.setItem(key(), stats.score)
        } catch (e) {}
        $('#rtitle').textContent = SONGS[si].nome + ' · ' + DIFS[dif].nome;
        $('#rgrade').textContent = gr;
        $('#rscore').textContent = stats.score.toLocaleString('pt-BR');
        $('#rrec').textContent = rec ? 'Novo recorde!' : 'Recorde: ' + best.toLocaleString('pt-BR');
        $('#rtab').innerHTML = [
            ['Precisão', Math.round(acc * 100) + '%'],
            ['Maior combo', stats.max],
            ['Perfeito', stats.p],
            ['Boa', stats.b],
            ['Ok', stats.o],
            ['Errou', stats.m]
        ].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
        show('res');
        $('#again').focus();
    }

    function press(l) {
        held[l] = 1;
        flash[l] = 1;
        if (!running || paused) return;
        const tn = now();
        let best = null,
            bd = 1;
        for (const n of ch.notes) {
            if (n.t > tn + .16) break;
            if (n.state || n.lane !== l) continue;
            const d = Math.abs(n.t - tn);
            if (d <= .15 && d < bd) {
                bd = d;
                best = n
            }
        }
        if (!best) return;
        best.state = 1;
        let pts, lab, c;
        if (bd <= .05) {
            pts = 300;
            lab = 'Perfeito!';
            c = COL[2];
            stats.p++
        } else if (bd <= .1) {
            pts = 200;
            lab = 'Boa!';
            c = COL[1];
            stats.b++
        } else {
            pts = 100;
            lab = 'Ok';
            c = COL[3];
            stats.o++
        }
        stats.combo++;
        stats.max = Math.max(stats.max, stats.combo);
        stats.score += pts * mult();
        if (!SONGS[si].custom) playLead(best.m, ac.currentTime, SONGS[si]);
        judg = {
            lab,
            c,
            at: performance.now()
        };
        lights[l] = 1;
        burst(l, COL[l]);
    }
    /* ---------- desenho ---------- */
    let W = 0,
        H = 0,
        cx, hitY, topY, bw, tw;

    function resize() {
        const dpr = Math.min(2, devicePixelRatio || 1);
        W = cv.clientWidth;
        H = cv.clientHeight;
        cv.width = W * dpr;
        cv.height = H * dpr;
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        cx = W / 2;
        hitY = H - (W < 600 ? 80 : 96);
        topY = Math.max(84, H * .14);
        bw = Math.min(W * .94, 540);
        tw = bw * .36
    }
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    const geo = p => ({
        y: topY + (hitY - topY) * p,
        w: tw + (bw - tw) * p
    });
    const P = (d, look) => {
        const p = 1 - d / look;
        return p < 1 ? Math.max(0, p) ** 1.4 : p
    };
    const laneX = (l, w) => cx + (l - 1.5) * w / 4;

    function rr(x, y, w, h) {
        const r = Math.min(h / 2, w / 2);
        g.beginPath();
        if (g.roundRect) g.roundRect(x, y, w, h, r);
        else g.rect(x, y, w, h)
    }

    function burst(l, c) {
        const {
            w
        } = geo(1), x = laneX(l, w);
        for (let i = 0; i < 16; i++) {
            const a = Math.random() * Math.PI * 2,
                v = 2 + Math.random() * 5;
            fx.push({
                x,
                y: hitY,
                vx: Math.cos(a) * v,
                vy: Math.sin(a) * v - 3,
                life: 1,
                c
            })
        }
    }

    function draw() {
        if (!W) return;
        const look = DIFS[dif].look,
            beat = ch ? ch.beat : 60 / SONGS[si].bpm;
        const tn = running || paused ? now() : performance.now() / 1000;
        g.clearRect(0, 0, W, H);
        // feixes de luz
        [
            [.12, COL[0]],
            [.88, COL[3]],
            [.5, COL[1]]
        ].forEach(([fx_, c], i) => {
            const x = W * fx_,
                gr = g.createLinearGradient(x, 0, cx, hitY);
            gr.addColorStop(0, c + '40');
            gr.addColorStop(1, c + '00');
            g.fillStyle = gr;
            g.beginPath();
            g.moveTo(x - 14, 0);
            g.lineTo(x + 14, 0);
            g.lineTo(cx + (i - 1) * bw * .3 + bw * .18, hitY);
            g.lineTo(cx + (i - 1) * bw * .3 - bw * .18, hitY);
            g.fill();
        });
        // treliça de luzes
        g.fillStyle = '#12041b';
        g.fillRect(0, 46, W, 8);
        const nL = Math.max(8, Math.floor(W / 56));
        for (let i = 0; i < nL; i++) {
            const l = i % 4,
                x = (i + .5) * W / nL,
                on = .25 + .75 * lights[l];
            g.fillStyle = '#12041b';
            g.beginPath();
            g.arc(x, 58, 10, 0, 7);
            g.fill();
            g.fillStyle = COL[l];
            g.globalAlpha = on;
            g.beginPath();
            g.arc(x, 60, 7, 0, 7);
            g.fill();
            g.globalAlpha = 1;
        }
        // pista
        const pB = (H - topY) / (hitY - topY),
            wB = tw + (bw - tw) * pB;
        const tg = g.createLinearGradient(0, topY, 0, H);
        tg.addColorStop(0, '#1a0626');
        tg.addColorStop(1, '#2d0d40');
        g.fillStyle = tg;
        g.beginPath();
        g.moveTo(cx - tw / 2, topY);
        g.lineTo(cx + tw / 2, topY);
        g.lineTo(cx + wB / 2, H);
        g.lineTo(cx - wB / 2, H);
        g.fill();
        for (let l = 0; l < 4; l++) {
            const a = .05 + flash[l] * .22 + held[l] * .08;
            g.fillStyle = COL[l] + Math.round(a * 255).toString(16).padStart(2, '0');
            g.beginPath();
            g.moveTo(cx + (l / 4 - .5) * tw, topY);
            g.lineTo(cx + ((l + 1) / 4 - .5) * tw, topY);
            g.lineTo(cx + ((l + 1) / 4 - .5) * wB, H);
            g.lineTo(cx + (l / 4 - .5) * wB, H);
            g.fill();
        }
        g.strokeStyle = '#ffffff18';
        g.lineWidth = 1;
        for (let k = 1; k < 4; k++) {
            g.beginPath();
            g.moveTo(cx + (k / 4 - .5) * tw, topY);
            g.lineTo(cx + (k / 4 - .5) * wB, H);
            g.stroke()
        }
        // linhas de tempo
        const k0 = Math.ceil(tn / beat);
        for (let k = k0; k * beat - tn < look; k++) {
            const {
                y,
                w
            } = geo(P(k * beat - tn, look));
            g.strokeStyle = k % 4 === 0 ? '#ffffff30' : '#ffffff12';
            g.lineWidth = k % 4 === 0 ? 2 : 1;
            g.beginPath();
            g.moveTo(cx - w / 2, y);
            g.lineTo(cx + w / 2, y);
            g.stroke()
        }
        // bordas pulsando
        const ph = 1 - (((tn / beat) % 1) + 1) % 1;
        g.strokeStyle = `rgba(255,210,63,${.25+.6*ph**3})`;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - tw / 2, topY);
        g.lineTo(cx - wB / 2, H);
        g.moveTo(cx + tw / 2, topY);
        g.lineTo(cx + wB / 2, H);
        g.stroke();
        // linha de acerto e alvos
        const hw = geo(1).w;
        g.strokeStyle = '#fff4e6aa';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - hw / 2, hitY);
        g.lineTo(cx + hw / 2, hitY);
        g.stroke();
        const rad = Math.min(hw / 8 * .78, 34);
        for (let l = 0; l < 4; l++) {
            const x = laneX(l, hw);
            g.fillStyle = '#12041b';
            g.beginPath();
            g.arc(x, hitY + 4, rad, 0, 7);
            g.fill();
            g.fillStyle = held[l] || flash[l] > .5 ? COL[l] : '#2b0d3d';
            g.beginPath();
            g.arc(x, hitY, rad, 0, 7);
            g.fill();
            g.strokeStyle = COL[l];
            g.lineWidth = 4;
            g.stroke();
            if (!matchMedia('(pointer:coarse)').matches) {
                g.fillStyle = held[l] ? '#2b0d3d' : COL[l];
                g.font = '400 18px Bungee,sans-serif';
                g.textAlign = 'center';
                g.textBaseline = 'middle';
                g.fillText(KEYS[l].toUpperCase(), x, hitY + 1)
            }
        }
        // notas
        if (ch) {
            for (let i = ch.notes.length - 1; i >= 0; i--) {
                const n = ch.notes[i],
                    d = n.t - tn;
                if (d > look || d < -.25 || n.state === 1) continue;
                const p = P(d, look),
                    {
                        y,
                        w
                    } = geo(p),
                    x = laneX(n.lane, w),
                    nw = w / 4 * .78,
                    nh = Math.max(8, 22 * (.4 + .6 * Math.min(p, 1)));
                g.globalAlpha = n.state === 2 ? .3 : 1;
                g.fillStyle = 'rgba(0,0,0,.4)';
                rr(x - nw / 2, y - nh / 2 + nh * .35, nw, nh);
                g.fill();
                g.fillStyle = COL[n.lane];
                rr(x - nw / 2, y - nh / 2, nw, nh);
                g.fill();
                g.fillStyle = 'rgba(255,255,255,.6)';
                rr(x - nw / 2 + nw * .14, y - nh / 2 + nh * .16, nw * .72, nh * .26);
                g.fill();
                if (n.h) {
                    g.strokeStyle = '#fff';
                    g.lineWidth = 2;
                    rr(x - nw / 2, y - nh / 2, nw, nh);
                    g.stroke()
                }
                g.globalAlpha = 1;
            }
        }
        // partículas
        fx = fx.filter(f => f.life > 0);
        for (const f of fx) {
            f.x += f.vx;
            f.y += f.vy;
            f.vy += .25;
            f.life -= .035;
            g.globalAlpha = Math.max(0, f.life);
            g.fillStyle = f.c;
            g.fillRect(f.x - 3, f.y - 3, 6, 6)
        }
        g.globalAlpha = 1;
        // contagem e julgamento
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        if (running && ch && (SONGS[si].custom ? tn < 0 : tn < 4 * beat)) {
            const c = Math.max(1, 4 - Math.floor(Math.max(0, tn) / beat));
            g.font = '400 64px Bungee,sans-serif';
            g.fillStyle = '#ffd23f';
            g.fillText(tn < 0 ? 'Prepare-se' : c, cx, H * .42)
        }
        if (judg) {
            const a = (performance.now() - judg.at) / 550;
            if (a < 1) {
                g.globalAlpha = 1 - a;
                g.font = `400 ${30+8*(1-a)}px Bungee,sans-serif`;
                g.fillStyle = judg.c;
                g.fillText(judg.lab, cx, hitY - rad - 46 - a * 18);
                g.globalAlpha = 1
            }
        }
        if (running && ch && ch.solos) {
            const s = ch.solos.find(s => tn >= s.a - .5 && tn <= s.b);
            if (s) {
                const a = Math.min(1, Math.max(0, (tn - (s.a - .5)) / 2));
                const ph2 = (tn * 4) % 1;
                for (let l = 0; l < 4; l++) lights[l] = Math.max(lights[l], ph2 < .5 ? (l % 2 ? 1 : .3) : (l % 2 ? .3 : 1));
                if (a < 1) {
                    g.globalAlpha = 1 - a;
                    g.font = '400 56px Bungee,sans-serif';
                    g.fillStyle = '#ffd23f';
                    g.fillText('SOLO!', cx, H * .36);
                    g.globalAlpha = 1
                }
            }
        }
        for (let l = 0; l < 4; l++) {
            flash[l] *= .86;
            lights[l] *= .92
        }
    }

    function loop() {
        if (running && !paused && ch) {
            const tn = now();
            const sch = ac.currentTime - t0 + .15;
            while (evI < ch.ev.length && ch.ev[evI].t < sch) {
                const e = ch.ev[evI++],
                    at = t0 + e.t;
                if (at >= ac.currentTime - .03) play(e, Math.max(at, ac.currentTime))
            }
            for (const n of ch.notes) {
                if (n.t > tn - .15) break;
                if (!n.state) {
                    n.state = 2;
                    stats.m++;
                    stats.combo = 0;
                    judg = {
                        lab: 'Errou',
                        c: COL[0],
                        at: performance.now()
                    };
                    if (SONGS[si].custom) muffle();
                    else play({
                        ty: 'miss'
                    }, ac.currentTime)
                }
            }
            $('#sc').textContent = stats.score.toLocaleString('pt-BR');
            $('#cb').textContent = stats.combo >= 5 ? stats.combo + ' de combo' : '';
            $('#mu').textContent = 'x' + mult();
            $('#pg').style.width = Math.min(100, Math.max(0, tn / ch.len * 100)) + '%';
            if (tn > ch.len + .4) finish();
        }
        draw();
        requestAnimationFrame(loop);
    }
    /* ---------- menu ---------- */
    function renderMenu() {
        $('#songs').innerHTML = SONGS.map((s, i) => `<button data-s="${i}" aria-pressed="${i===si}">${s.nome}<small>${s.info}</small></button>`).join('');
        $('#difs').innerHTML = DIFS.map((d, i) => `<button data-d="${i}" aria-pressed="${i===dif}">${d.nome}</button>`).join('');
        const cu = !!(SONGS[si] && SONGS[si].custom);
        $('#focusbox').hidden = !cu;
        $('#focus').innerHTML = FOCUS.map((d, i) => `<button data-f="${i}" aria-pressed="${i===focus}">${d}</button>`).join('');
        $('#sv').textContent = (syncMs > 0 ? '+' : '') + syncMs + ' ms' + (syncMs > 0 ? ' (notas mais tarde)' : syncMs < 0 ? ' (notas mais cedo)' : '');
        const b = getBest();
        $('#best').textContent = b ? 'Seu recorde aqui: ' + b.toLocaleString('pt-BR') : 'Ainda sem recorde nesta combinação.';
    }
    $('#songs').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        si = +b.dataset.s;
        renderMenu();
        $(`[data-s="${si}"]`).focus()
    });
    $('#difs').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        dif = +b.dataset.d;
        renderMenu();
        $(`[data-d="${dif}"]`).focus()
    });
    $('#focus').addEventListener('click', e => {
        const b = e.target.closest('button');
        if (!b) return;
        focus = +b.dataset.f;
        renderMenu();
        $(`[data-f="${focus}"]`).focus()
    });
    const setSync = d => {
        syncMs = Math.max(-300, Math.min(300, syncMs + d));
        try {
            localStorage.setItem('palco-sync', syncMs)
        } catch (e) {}
        renderMenu()
    };
    $('#sm').addEventListener('click', () => setSync(-10));
    $('#sp').addEventListener('click', () => setSync(10));
    $('#loadbtn').addEventListener('click', () => $('#file').click());
    $('#file').addEventListener('change', async e => {
        const f = e.target.files[0];
        if (!f) return;
        const st = $('#lstat'),
            go = $('#go');
        st.textContent = 'Ouvindo a música e montando a fase…';
        go.disabled = true;
        try {
            const an = await analyze(f, m => st.textContent = m),
                dur = an.buf.duration,
                mm = Math.floor(dur / 60),
                ss = String(Math.floor(dur % 60)).padStart(2, '0');
            const nome = f.name.replace(/\.[^.]+$/, '').slice(0, 40);
            let h = 0;
            for (const c of f.name + Math.round(dur)) h = (h * 31 + c.charCodeAt(0)) | 0;
            SONGS[BUILTIN] = {
                id: 'up' + (h >>> 0).toString(36),
                nome,
                info: `Sua música · ${mm}:${ss} · ~${Math.round(an.bpm)} BPM`,
                custom: true,
                drive: 0,
                bpm: an.bpm,
                an
            };
            si = BUILTIN;
            const ns = an.gtr.solos.length,
                fm = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
            st.textContent = 'Pronta! ' + (ns ? 'Achei ' + (ns > 1 ? ns + ' trechos de solo: ' : 'um solo em ') + an.gtr.solos.map(s => fm(s.a)).join(', ') + '.' : 'Fase gerada pela guitarra e pela batida.');
            renderMenu();
        } catch (err) {
            st.textContent = 'Não consegui ler esse arquivo. Tente um MP3 ou WAV.'
        }
        go.disabled = false;
        e.target.value = '';
    });
    $('#go').addEventListener('click', start);
    $('#again').addEventListener('click', start);
    $('#restart').addEventListener('click', () => {
        ac.resume();
        start()
    });
    $('#resume').addEventListener('click', resumeGame);
    $('#tomenu').addEventListener('click', toMenu);
    $('#rmenu').addEventListener('click', toMenu);
    $('#pb').addEventListener('click', pauseGame);
    addEventListener('keydown', e => {
        const l = KEYS.indexOf(e.key.toLowerCase());
        if (l >= 0 && running && !paused) {
            e.preventDefault();
            if (!e.repeat) press(l);
            return
        }
        if ((e.key === 'Escape' || e.key.toLowerCase() === 'p') && running) {
            e.preventDefault();
            paused ? resumeGame() : pauseGame()
        }
    });
    addEventListener('keyup', e => {
        const l = KEYS.indexOf(e.key.toLowerCase());
        if (l >= 0) held[l] = 0
    });
    const touchLane = new Map();
    cv.addEventListener('pointerdown', e => {
        const r = cv.getBoundingClientRect(),
            x = e.clientX - r.left,
            hw = geo(1).w;
        const l = Math.min(3, Math.max(0, Math.floor((x - (cx - hw / 2)) / (hw / 4))));
        touchLane.set(e.pointerId, l);
        press(l);
        e.preventDefault();
    });
    const up = e => {
        const l = touchLane.get(e.pointerId);
        if (l != null) {
            held[l] = 0;
            touchLane.delete(e.pointerId)
        }
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', up);
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) pauseGame()
    });
    const BUILTIN = SONGS.length;
    if (si >= BUILTIN) si = 0;
    if (dif >= DIFS.length) dif = 1;
    renderMenu();
    resize();
    loop();
}
