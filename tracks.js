// 🎵 Саундтрек 0.3 — треки под момент (по мотивам музыки TavernOS HUD, alewwi; идеи из описания, код свой).
// Её выбор 15.12 — пп. 29–33:
//  • 🎬 «Треки под момент»: модель называет конкретные песни — саундтрек (за кадром) и диегетическую музыку (то, что
//    играет в самой сцене: радио, бар, патефон); каждую проверяю в каталоге Apple (iTunes Search) — чего нет, не
//    показываю; плеер: 30 секунд превью без аккаунта, целиком — через MusicKit, если он подключён;
//  • ♡ / ⊘ у трека — любимые и «не предлагать», и язык песен (любой · русский · английский · без слов);
//  • 😏 мем-саундтрек — ироничный трек, который узнаешь и засмеёшься;
//  • 🎼 фон без модели и без подписки — полные свободные треки Kevin MacLeod (incompetech.com, CC BY 4.0) по
//    настроению сцены;
//  • 📜 что звучало — по главам Life (Мир → Архив → «Саундтрек»).

let H = null;   // хозяин: { settings, save, ask, recentText, moodBy, st, toast, esc, meta, saveMeta, lifeChapters }
export function initTracks(host) { H = host; }
const esc = (v) => H.esc(v);
const norm = (v) => String(v ?? '').toLowerCase().replace(/ё/g, 'е').replace(/\(.*?\)|\[.*?\]|feat\..*$|ft\..*$/g, '').replace(/[^a-zа-я0-9]+/gi, ' ').trim();

export const LANGS = [['any', 'любой'], ['ru', 'русский'], ['en', 'английский'], ['none', 'без слов']];
function S() {
    const s = H.settings();
    if (!Array.isArray(s.likes)) s.likes = [];
    if (!Array.isArray(s.bans)) s.bans = [];
    if (!LANGS.some(x => x[0] === s.lang)) s.lang = 'any';
    if (s.free === undefined) s.free = false;
    return s;
}
const keyOf = (t) => `${norm(t.artist)}|${norm(t.title)}`;

// ───────────── проверка в каталоге Apple (iTunes Search, JSONP — без CORS и без ключа) ─────────────

let jn = 0;
function jsonp(url, ms = 9000) {
    return new Promise((res, rej) => {
        const cb = `__sndJ${Date.now().toString(36)}${jn++}`;
        const sc = document.createElement('script');
        const done = (v, e) => { clearTimeout(t); try { delete window[cb]; } catch { window[cb] = undefined; } sc.remove(); if (e) rej(e); else res(v); };
        const t = setTimeout(() => done(null, new Error('каталог Apple не ответил')), ms);
        window[cb] = (v) => done(v);
        sc.src = `${url}${url.includes('?') ? '&' : '?'}callback=${cb}`;
        sc.onerror = () => done(null, new Error('каталог Apple недоступен'));
        document.head.append(sc);
    });
}
/** Есть ли песня в каталоге: { id, title, artist, preview, art, url } или null. */
export async function verify(t) {
    const term = encodeURIComponent(`${t.artist} ${t.title}`.slice(0, 120));
    const j = await jsonp(`https://itunes.apple.com/search?term=${term}&entity=song&limit=5&media=music`);
    const want = { a: norm(t.artist), t: norm(t.title) };
    const hit = (j?.results || []).find(r => { const a = norm(r.artistName), n = norm(r.trackName); return (n === want.t || n.startsWith(want.t) || want.t.startsWith(n)) && (a.includes(want.a.split(' ')[0]) || want.a.includes(a.split(' ')[0])); });
    return hit ? { id: String(hit.trackId), title: hit.trackName, artist: hit.artistName, preview: hit.previewUrl || '', art: (hit.artworkUrl100 || '').replace('100x100', '300x300'), url: hit.trackViewUrl || '' } : null;
}

// ───────────── модель: треки под момент и мем ─────────────

function sys(meme) {
    const s = S();
    const lang = { any: '', ru: 'Песни — на русском (или инструментал).', en: 'Песни — на английском (или инструментал).', none: 'Только инструментал, без слов.' }[s.lang];
    const likes = s.likes.slice(-12).map(x => `${x.artist} — ${x.title}`).join('; ');
    const bans = s.bans.slice(-30).map(x => `${x.artist} — ${x.title}`).join('; ');
    return [meme
        ? 'Ты — монтажёр смешных нарезок. Подбери МЕМ-САУНДТРЕК к моменту ролевой истории: 2–3 узнаваемых трека, которые иронично ложатся на сцену (неловкость, пафос не к месту, драма на ровном месте). Только реальные, известные песни.'
        : 'Ты — музыкальный супервайзер сериала. Подбери к моменту ролевой истории 3–5 РЕАЛЬНЫХ песен или треков из саундтреков: часть — за кадром (score: что зритель слышит поверх сцены), и, если в сцене может что-то играть (радио, бар, патефон, музыка в машине), — диегетическую (diegetic), правдоподобную для эпохи и места сцены (в 1940-е — то, что крутили тогда).',
    'Только песни, которые точно существуют (исполнитель и название как в Apple Music). Не выдумывай.', lang,
    likes ? `Ей нравится такое (вкус, не повторяй дословно): ${likes}.` : '', bans ? `Не предлагать: ${bans}.` : '',
    'Ответ — строго JSON: {"tracks":[{"artist":"","title":"","kind":"score|diegetic","why":"чем ложится, 4-12 слов по-русски"}]}'].filter(Boolean).join('\n');
}
function parse(text) {
    const s = String(text || '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    let j = null;
    try { j = JSON.parse(s.slice(a, b + 1)); } catch { /* */ }
    const bans = new Set(S().bans.map(keyOf));
    return (Array.isArray(j?.tracks) ? j.tracks : []).map(x => ({ artist: String(x?.artist || '').trim().slice(0, 80), title: String(x?.title || '').trim().slice(0, 120), kind: x?.kind === 'diegetic' ? 'diegetic' : 'score', why: String(x?.why || '').trim().slice(0, 120) }))
        .filter(x => x.artist && x.title && !bans.has(keyOf(x))).slice(0, 6);
}

const T = { list: [], busy: false, meme: false, err: '', playing: null, audio: null };
export const tracksState = () => T;

export async function suggest({ meme = false } = {}) {
    if (T.busy) return;
    T.busy = true; T.err = ''; T.meme = meme;
    H.render();
    try {
        let ctxMood = '';
        try { const m = H.moodBy(H.st.mood); ctxMood = m ? `Настроение сцены: ${m.name} — ${m.hint || ''}.` : ''; } catch { /* */ }
        let where = '';
        try { const w = globalThis.LifeBridge?.api?.worldState?.(); where = [w?.timestamp?.story_date, w?.scene?.location].filter(Boolean).join(', '); } catch { /* */ }
        const text = await H.ask([{ role: 'system', content: sys(meme) }, { role: 'user', content: `${where ? `Когда и где: ${where}.\n` : ''}${ctxMood}\nМомент:\n${H.recentText()}` }]);
        const list = parse(text);
        const out = [];
        for (const t of list) {
            try { const v = await verify(t); if (v) out.push({ ...t, ...v, kind: t.kind, why: t.why }); } catch (e) { T.err = String(e?.message || e); }
        }
        T.list = out;
        if (!out.length && !T.err) T.err = 'модель назвала песни, которых нет в Apple Music — попробуй ещё раз';
        if (out[0]) logPlay({ artist: out[0].artist, title: out[0].title, kind: meme ? 'meme' : out[0].kind, src: 'suggest' });
    } catch (e) { T.err = String(e?.message || e); } finally { T.busy = false; H.render(); }
}

// ───────────── плеер ─────────────

function audio() {
    if (!T.audio) { T.audio = new Audio(); T.audio.preload = 'none'; T.audio.addEventListener('ended', () => { T.playing = null; if (T.freeOn) freeNext(); H.render(); }); }
    return T.audio;
}
export async function play(t) {
    stopAudio();
    const st = H.st;
    // MusicKit — целиком
    if (st.engine === 'kit' && st.mk && t.id && !t.free) {
        try { await st.mk.setQueue({ song: t.id, startPlaying: true }); T.playing = { ...t, full: true }; logPlay({ ...t, src: 'kit' }); H.render(); return; } catch (e) { console.warn('[Саундтрек] MusicKit', e); }
    }
    const src = t.free ? t.url : t.preview;
    if (!src) { if (t.url) window.open(t.url, '_blank', 'noopener'); return; }
    const a = audio();
    a.src = src;
    a.volume = Math.max(0, Math.min(1, (Number(H.settings().volume) || 70) / 100));
    try { await a.play(); T.playing = t; logPlay({ ...t, src: t.free ? 'free' : 'preview' }); } catch (e) { H.toast('warning', 'Safari не дал звук без тапа — нажми ещё раз'); }
    H.render();
}
export function stopAudio() { try { T.audio?.pause(); } catch { /* */ } T.playing = null; }

export function like(t) { const s = S(); if (!s.likes.some(x => keyOf(x) === keyOf(t))) s.likes.push({ artist: t.artist, title: t.title }); s.likes = s.likes.slice(-60); H.save(); H.toast('success', `♡ ${t.title}`); H.render(); }
export function ban(t) { const s = S(); if (!s.bans.some(x => keyOf(x) === keyOf(t))) s.bans.push({ artist: t.artist, title: t.title }); s.bans = s.bans.slice(-120); T.list = T.list.filter(x => keyOf(x) !== keyOf(t)); H.save(); H.render(); }

// ───────────── фон без модели: Kevin MacLeod (incompetech.com, CC BY 4.0) ─────────────

const FEEL = {
    battle: /action|aggressive|intense|driving|epic/i, tense: /suspense|tense|mysterious|dark/i, dark: /dark|ominous|horror|eerie|unnerving/i,
    mystery: /mysterious|suspense|eerie|intrigue/i, epic: /epic|heroic|triumphant|grand|uplifting/i, drive: /driving|upbeat|bright|groovy|action|happy/i,
    romance: /romantic|calming|peaceful|sentimental|relaxed/i, passion: /sensual|romantic|smooth|sexy|groovy/i, cozy: /calming|relaxed|bright|peaceful|whimsical/i,
    calm: /calming|relaxed|peaceful|serene/i, sad: /somber|sad|melanchol|mournful|sentimental/i, nostalgia: /sentimental|melanchol|somber|nostalg/i, hope: /uplifting|hopeful|bright|inspiring/i,
};
// если каталог не отдался — запас (названия файлов как на incompetech)
const SPARE = {
    battle: ['Volatile Reaction', 'Five Armies'], tense: ['Investigations', 'Darkest Child'], dark: ['Unseen Horrors', 'Darkest Child'], mystery: ['Investigations', 'Tempting Secrets'],
    epic: ['Call to Adventure', 'Five Armies'], drive: ['Fuzzball Parade', 'Urban Gauntlet'], romance: ['Night in Venice', 'Garden Music'], passion: ['Night in Venice', 'Tempting Secrets'],
    cozy: ['Garden Music', 'Thatched Villagers'], calm: ['Garden Music', 'Elf Meditation'], sad: ['Darkest Child', 'Garden Music'], nostalgia: ['Night in Venice', 'Thatched Villagers'], hope: ['Call to Adventure', 'Garden Music'],
};
const BASE = 'https://incompetech.com/music/royalty-free/mp3-royaltyfree/';
let catalog = null;
async function cat() {
    if (catalog) return catalog;
    try { const r = await fetch('https://incompetech.com/music/royalty-free/pieces.json', { cache: 'force-cache' }); if (r.ok) catalog = await r.json(); } catch { /* CORS или сеть — тогда запас */ }
    if (!Array.isArray(catalog)) catalog = [];
    return catalog;
}
async function freePick(mood) {
    const all = await cat();
    const re = FEEL[mood] || FEEL.calm;
    const pool = all.filter(x => re.test(`${x.feel || ''} ${x.genre || ''}`) && x.filename);
    if (pool.length) { const x = pool[Math.floor(Math.random() * pool.length)]; return { artist: 'Kevin MacLeod', title: x.title, url: BASE + encodeURIComponent(x.filename).replace(/%2F/g, '/'), free: true, kind: 'score' }; }
    const sp = SPARE[mood] || SPARE.calm;
    const t = sp[Math.floor(Math.random() * sp.length)];
    return { artist: 'Kevin MacLeod', title: t, url: `${BASE}${encodeURIComponent(`${t}.mp3`)}`, free: true, kind: 'score' };
}
export async function freeStart(mood = H.st.mood) { T.freeOn = true; T.freeMood = mood || 'calm'; await play(await freePick(T.freeMood)); }
async function freeNext() { if (!T.freeOn) return; try { await play(await freePick(T.freeMood)); } catch { /* */ } }
export function freeStop() { T.freeOn = false; stopAudio(); H.render(); }
/** Настроение сменилось — фон следом (если включён и играет). */
export function freeMood(mood) { if (!T.freeOn || !S().free || mood === T.freeMood) return; T.freeMood = mood; freeNext(); }

// ───────────── что звучало — по главам ─────────────

export function logPlay(t) {
    try {
        const m = H.meta();
        if (!Array.isArray(m.log)) m.log = [];
        const chat = SillyTavern.getContext().chat || [];
        const last = m.log[m.log.length - 1];
        if (last && last.artist === t.artist && last.title === t.title && chat.length - 1 - last.mes < 3) return;
        m.log.push({ mes: chat.length - 1, mood: H.st.mood || '', artist: t.artist, title: t.title, kind: t.kind || 'score', src: t.src || '', at: Date.now() });
        if (m.log.length > 400) m.log.splice(0, m.log.length - 400);
        H.saveMeta();
    } catch { /* */ }
}
export function archiveHtml() {
    const log = (H.meta().log || []);
    if (!log.length) return '<div class="lf-hint">Пока ничего не звучало — 🎬 «Треки под момент», фон или MusicKit запишут сюда.</div>';
    let chs = [];
    try { chs = H.lifeChapters?.() || []; } catch { /* */ }
    const groups = [];
    for (const e of log) {
        const ch = chs.find(c => e.mes >= c.start && e.mes <= (c.end ?? Infinity));
        const g = groups[groups.length - 1];
        const title = ch ? (ch.title || `Глава ${chs.indexOf(ch) + 1}`) : 'Без главы';
        if (g && g.title === title) g.list.push(e); else groups.push({ title, list: [e] });
    }
    const ic = { score: '🎬', diegetic: '📻', meme: '😏' };
    return groups.reverse().map(g => `<div class="lf-sec"><span>${esc(g.title)}</span><i class="lf-sec-line"></i><small>${g.list.length}</small></div>
        <div class="lf-recs snd-arch">${g.list.slice().reverse().map(e => `<div class="lf-row"><span>${ic[e.kind] || '🎵'} <b>${esc(e.title)}</b> — ${esc(e.artist)}</span><small>#${e.mes}${e.src === 'free' ? ' · свободный' : ''}</small></div>`).join('')}</div>`).join('')
        + '<div class="lf-hint">Свободные треки: Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0.</div>';
}

// ───────────── вид в пульте ─────────────

export function tracksHtml() {
    const s = S();
    const row = (t) => `<div class="snd-tr${T.playing && keyOf(T.playing) === keyOf(t) ? ' on' : ''}">
        ${t.art ? `<img src="${esc(t.art)}" alt="" onerror="this.remove()">` : '<span class="snd-tr-ph">🎵</span>'}
        <div class="snd-tr-m"><b>${esc(t.title)}</b><small>${esc(t.artist)} · ${t.kind === 'diegetic' ? '📻 в сцене' : T.meme ? '😏 мем' : '🎬 за кадром'}</small>${t.why ? `<i>${esc(t.why)}</i>` : ''}</div>
        <div class="snd-tr-b"><div class="snd-btn" data-snd="tr-play" data-k="${esc(keyOf(t))}" title="${H.st.engine === 'kit' ? 'играть' : 'превью 30 с'}"><i class="fa-solid ${T.playing && keyOf(T.playing) === keyOf(t) ? 'fa-stop' : 'fa-play'}"></i></div>
        <div class="snd-btn" data-snd="tr-like" data-k="${esc(keyOf(t))}" title="нравится">♡</div><div class="snd-btn" data-snd="tr-ban" data-k="${esc(keyOf(t))}" title="не предлагать">⊘</div></div></div>`;
    return `<div class="snd-trs">
        <div class="snd-tr-top"><div class="menu_button${T.busy ? ' disabled' : ''}" data-snd="tr-go">${T.busy && !T.meme ? 'Подбираю…' : '🎬 Треки под момент'}</div><div class="menu_button${T.busy ? ' disabled' : ''}" data-snd="tr-meme">${T.busy && T.meme ? '…' : '😏 Мем'}</div>
        <select data-snd="tr-lang" title="язык песен">${LANGS.map(([k, l]) => `<option value="${k}"${s.lang === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
        ${T.err ? `<div class="snd-note">${esc(T.err)}</div>` : ''}
        ${T.list.map(row).join('')}
        <div class="snd-tr-free"><label class="checkbox_label"><input type="checkbox" data-snd="tr-free" ${s.free ? 'checked' : ''}> 🎼 фон без модели и подписки</label>${s.free ? `<div class="menu_button" data-snd="${T.freeOn ? 'tr-free-stop' : 'tr-free-go'}">${T.freeOn ? '■ стоп' : '▶ играть'}</div>` : ''}</div>
        ${T.freeOn && T.playing?.free ? `<div class="snd-note">Сейчас: ${esc(T.playing.title)} — Kevin MacLeod (incompetech.com), CC BY 4.0</div>` : ''}
    </div>`;
}

export function tracksClick(act, el) {
    if (!act.startsWith('tr-')) return false;
    const t = T.list.find(x => keyOf(x) === el.dataset.k);
    switch (act) {
        case 'tr-go': suggest({ meme: false }); break;
        case 'tr-meme': suggest({ meme: true }); break;
        case 'tr-play': if (t) { if (T.playing && keyOf(T.playing) === keyOf(t)) { stopAudio(); H.render(); } else { T.freeOn = false; play(t); } } break;
        case 'tr-like': if (t) like(t); break;
        case 'tr-ban': if (t) ban(t); break;
        case 'tr-lang': S().lang = el.value; H.save(); break;
        case 'tr-free': S().free = !!el.checked; H.save(); if (!S().free) freeStop(); H.render(); break;
        case 'tr-free-go': freeStart().catch(e => H.toast('warning', String(e?.message || e))); break;
        case 'tr-free-stop': freeStop(); break;
        default: return false;
    }
    return true;
}
