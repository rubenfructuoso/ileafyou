/* i leaf you: App-Logik. Texte nur über tr(), nie hart codiert. */
const KEY = 'ileafyou.v1', OLD_KEYS = ['blattwerk.v1'];
const BUILD = document.body.dataset.build || 'pwa';
let installEvt = null; // gemerktes beforeinstallprompt-Ereignis
let state = { plants: [] };
let pendingFamily = null; // Pflanzenfamilie aus der Foto-Erkennung, für Pflegetipps
let pendingIcon = 'generic', roomFilter = null, editingId = null, pendingPhoto = null, detailId = null, undoFn = null, toastTimer = null;

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

/* ---------- Sprache ---------- */
const LANGS = ['de', 'en', 'es', 'fr'];
function detectLang(){ const n = (navigator.language || 'de').slice(0, 2).toLowerCase(); return LANGS.includes(n) ? n : 'en'; }
const lang = () => LANGS.includes(state.lang) ? state.lang : detectLang();
const L = () => I18N[lang()];
function tr(key, vars){
  let s = L()[key] ?? I18N.de[key] ?? key;
  const q = L().q;
  return String(s).replace(/\{(\w+)\}/g, (m, k) => k === 'q1' ? q[0] : k === 'q2' ? q[1] : (vars && k in vars ? vars[k] : m));
}
const loc = () => L().locale;
const lvName = k => L().lv[k];
function applyStatic(){
  document.documentElement.lang = lang();
  $('#logoMark').innerHTML = logoSvg('mark'); $('#gearBtn').innerHTML = pix('gear');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = tr(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = tr(el.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', tr(el.dataset.i18nAria)); });
}

const TYPE_COLORS = { water: 'var(--water)', feed: 'var(--feed)', mist: '#7FC0E8', repot: 'var(--moss)', note: 'var(--muted)', check: 'var(--line)', photo: 'var(--trieb)' };
const typeLabel = type => tr('type_' + type);
const LEVELS = [0, 50, 150, 300, 500, 800, 1200, 1800];

/* ---------- Bildmarke: Pixel-Topfpflanze mit Herz, 8 Wachstumsstufen (16×16) ---------- */
const PLANTS = [
  ["................", "................", "................", "................", "................", "................", "................", "................", "..EEEEEEEEEEEEE.", "..EnnnnnTnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", "................", "................", "................", ".....TTT.TTT....", "......TTMTT.....", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", ".......TTT......", "........M.......", "...TTT..M..TTT..", "....TTTTMTTTT...", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", ".......TTT......", "......TTLTT.....", "..TTT...M...TTT.", ".TTLTT..M..TTLTT", "..TTTTTTMTTTTTT.", "........M.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  [".......TTT......", "......TTLTT.....", "..TTT...M...TTT.", ".TTLTT..M..TTLTT", "..TTTTTTMTTTTTT.", ".TTT....M....TTT", ".TTLTTTTMTTTTLTT", "..TTTTTTMTTTTTT.", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  [".......DDD......", "........M.......", "..TTT...M...TTT.", ".TTLTT..M..TTLTT", "..TTTTTTMTTTTTT.", ".TTT....M....TTT", ".TTLTTTTMTTTTLTT", "..TTTTTTMTTTTTT.", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["....TTT...TTT...", "...TTLTT.TTLTT..", "..TTTMTTMTTMTTT.", ".TTLTTT.M.TTTLTT", ".TTTTMTTMTTMTTTT", "..TTTTT.M.TTTTT.", ".TTLTTTTMTTTTLTT", "..TTMTTTMTTTMTT.", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["...TT..YDY..TT..", "..TLTTDYHYDTTLT.", "..TTTMTYDYTMTTT.", ".TTLTTT.M.TTTLTT", ".TTTTMTTMTTMTTTT", "..TTTTT.M.TTTTT.", ".TTLTTTTMTTTTLTT", "..TTMTTTMTTTMTT.", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."]
];
const KINDS = {
  generic: ["................", "................", ".......TT.......", "......TLLT......", "..TT...MM...TT..", ".TLTT..MM..TTLT.", "..TTTT.MM.TTTT..", "....TTTMMTTT....", "..TTT..MM..TTT..", "...TTTTMMTTTT...", ".......MM.......", "..EEEEEEEEEEEE..", "..EbbbbbbbbbbE..", "...EnnnnnnnnE...", "...EnnnnnnnnE...", "....EEEEEEEE...."],
  monstera: ["................", "...MMMM..MMMM...", "..MTTMMMMMMTTM..", ".MT.TTMMMMTT.TM.", ".MTT.TMMMMT.TTM.", ".MTTTTMMMMTTTTM.", "..MT.TMMMMT.TM..", "...MMM.MM.MMM...", ".......MM.......", ".......MM.......", ".......MM.......", "..EEEEEEEEEEEE..", "..EbbbbbbbbbbE..", "...EnnnnnnnnE...", "...EnnnnnnnnE...", "....EEEEEEEE...."],
  herb: ["................", "................", ".....TTTTTT.....", "...TTLTTTTLTT...", "..TTTTTMMTTTTT..", "..TLTTTMMTTTLT..", "...TTTMMMMTTT...", "....TTTMMTTT....", ".....TTMMTT.....", ".......MM.......", ".......MM.......", "..EEEEEEEEEEEE..", "..EbbbbbbbbbbE..", "...EnnnnnnnnE...", "...EnnnnnnnnE...", "....EEEEEEEE...."],
  lemon: ["................", ".....MMMMMM.....", "...MMTTTTTTMM...", "..MTTYTTTTTTTM..", "..MTYYTTTTYTTM..", "..MTTTTTTYYTTM..", "...MTTYTTTTTM...", "....MMMMMMMM....", ".......nn.......", ".......nn.......", ".......nn.......", "..EEEEEEEEEEEE..", "..EbbbbbbbbbbE..", "...EnnnnnnnnE...", "...EnnnnnnnnE...", "....EEEEEEEE...."],
  orchid: ["................", "...PP....PP.....", "..PpHP..PpHP....", "...PP.MM.PP.....", "......M....PP...", ".....M....PpHP..", ".....M.....PP...", "......M...M.....", "..TT...M.M...TT.", ".TTTT..MMM..TTTT", "..TTTTTMMTTTTT..", "..EEEEEEEEEEEE..", "..EbbbbbbbbbbE..", "...EnnnnnnnnE...", "...EnnnnnnnnE...", "....EEEEEEEE...."],
  pothos: ["................", "................", "................", "................", "................", ".....TT..TT.....", "....TLTTTTLT....", "...TTTMTTMTTT...", "..TTMTTTTTTMTT..", ".TTT.TTTTTT.TTT.", ".TT..........TT.", "TTEEEEEEEEEEEETT", "T.EbbbbbbbbbbE.T", "TT.EnnnnnnnnE.TT", ".T.EnnnnnnnnE.T.", "....EEEEEEEE...."],
  aloe: ["................", ".......T........", "...T...TT...T...", "...TT..TT..TT...", "....TT.TT.TT....", ".T..TTLTTLTT..T.", ".TT.TTLTTLTT.TT.", "..TTTTLTTLTTTT..", "...TTTTTTTTTT...", "....TTMTTMTT....", "...MMMMMMMMMM...", "..EEEEEEEEEEEE..", "..EbbbbbbbbbbE..", "...EnnnnnnnnE...", "...EnnnnnnnnE...", "....EEEEEEEE...."],
  cactus: [".......PP.......", "......MTTM......", "......MTTM......", "..MM..MTTM......", "..MT..MTTM..MM..", "..MT..MTTM..TM..", "..MTMMMTTM..TM..", "...MMMMTTMMMMM..", "......MTTMMM....", "......MTTM......", "......MTTM......", "..EEEEEEEEEEEE..", "..EbbbbbbbbbbE..", "...EnnnnnnnnE...", "...EnnnnnnnnE...", "....EEEEEEEE...."]
};
const KIND_KEYS = Object.keys(KINDS);
const EMOJI_KIND = { '🌿': 'monstera', '🌱': 'herb', '🍋': 'lemon', '🌷': 'orchid', '🍃': 'pothos', '🌵': 'cactus' };

/* ---------- Pixel-Icons für das Spiel (16×16, eigene Entwürfe im 16-Bit-Stil) ---------- */
const PIXPAL = {"P": "#E58FB6", "p": "#B5547F", "E": "#3B2A20", "M": "#2F5A35", "T": "#9BD25B", "L": "#CFE3B8", "K": "#F2F4EC", "H": "#FFFFFF", "W": "#2F7CB0", "w": "#7FC0E8", "D": "#E0A43A", "d": "#A8741C", "b": "#8B5E3C", "n": "#5A3A24", "R": "#D2462E", "O": "#F08A2E", "Y": "#FFD84A", "G": "#9AA096", "g": "#5E645A"};
const PIX = {
  gear: ["................", ".......EE.......", "...EE.EGGE.EE...", "..EGGEGGGGEGGE..", "..EGGGGGGGGGGE..", "...EGGGEEGGGE...", ".EEGGGE..EGGGEE.", "EGGGGE....EGGGGE", "EGGGGE....EGGGGE", ".EEGGGE..EGGGEE.", "...EGGGEEGGGE...", "..EGGGGGGGGGGE..", "..EGGEGGGGEGGE..", "...EE.EGGE.EE...", ".......EE.......", "................"],
  p1: ["................", "...TTT....TTT...", "..TLLTT..TTLLT..", "..TTTTTTTTTTTT..", "...TTTTMMTTTT...", ".....TTMMTT.....", ".......MM.......", ".......MM.......", "nnnnnnnnnnnnnnnn", "bbbbbbbKKbbbbbbb", "bbbbbbKbbKbbbbbb", "bbbbbKbbbbKbbbbb", "bbbbKbbKKbbKbbbb", "bbbbbbKbbKbbbbbb", "bbbbbbbbbbbbbbbb", "................"],
  p5: ["................", ".......EE.......", "......ERRE......", ".....ERRRRE.....", "....ERRRRRRE....", "...ERRRRRRRRE...", "..ERRRRRRRRRRE..", ".EEEEEEEEEEEEEE.", "..EKKKKKKKKKKE..", "..EKwwwKKnnnKE..", "..EKwTwKKnnnKE..", "..EKTTTKKnnnKE..", "..EKbbbKKnnDKE..", "..EKKKKKKnnnKE..", "..EEEEEEEEEEEE..", "................"],
  p15: ["................", ".....MMMMMM.....", "...MMTTTTTTMM...", "..MTTLLTTTTTTM..", ".MTTLTTTTTMTTTM.", ".MTTTTTTMMTTTTM.", ".MMTTTMTTTTTTMM.", "..MMTTTTTTLTMM..", "...MMMTTTTMMM...", ".....MMnnMM.....", ".......nn.......", ".......nn.......", "......nnnn......", ".....nn..nn.....", "MMTTMMTTMMTTMMTT", "................"],
  w25: ["................", "................", ".........EEEE...", "Ew......E....E..", ".EwE..EEEEEEE.E.", "..EWEEWWWWWWWE.E", "...EWWWwwWWWWE.E", "....EWWwWWWWWEE.", "w...EWWWWWWWWE..", "....EWWWWWWWWE..", ".w..EWWWWWWWWE..", "....EWWWWWWWWE..", "w...EEEEEEEEEE..", "................", "................", "................"],
  f10: ["................", "......EEEE......", "......EKKE......", "......EKKE......", "......EKKE......", ".....EKKKKE.....", "....EKKKKKKE....", "...EKKKKKKKKE...", "...EDDDDDDDDE...", "..EDDYDDDDDDDE..", "..EDDDDDDTTDDE..", ".EDDDDDTTTDDDDE.", ".EDDDDTTDDDDDDE.", ".EddddddddddddE.", "..EEEEEEEEEEEE..", "................"],
  r1: ["................", "..........EE....", ".........EGGE...", "........EGGE....", ".......EGGE.....", "......EnnE......", ".....EnnE.......", "..EEEEEEEEEEEE..", "..EddddddddddE..", "..EEEEEEEEEEEE..", "...EbbbbbbbbE...", "...EbbbbbbbbE...", "...EbbbbbbbbE...", "....EbbbbbbE....", "....EEEEEEEE....", "................"],
  n5: ["................", "....EEEEE.......", "...EwwwwwE......", "..EwHHwwwwE.....", "..EwHwwwwwE.....", "..EwwwwwwwE.....", "..EwwwwTwwE.....", "..EwwwwwwwE.....", "...EwwwwwE......", "....EEEEEdd.....", "..........ddd...", "...........ddd..", "............ddd.", ".............dd.", "................", "................"],
  ph3: ["................", "................", "....EEEE........", "...EggggE.......", ".EEEEEEEEEEEEEE.", ".EGGGGGGGGGGDGE.", ".EGGGEEEEEGGGGE.", ".EGGEwwwwwEGGGE.", ".EGEwwHwwwwEGGE.", ".EGEwHwwwwwEGGE.", ".EGEwwwwwwwEGGE.", ".EGGEwwwwwEGGGE.", ".EGGGEEEEEGGGGE.", ".EEEEEEEEEEEEEE.", "................", "................"],
  flame: ["................", ".......R........", "......RR........", "......RRR.......", ".....RRORR..R...", "....RROORR.RR...", "....RROOORRRR...", "...RROOYOORRR...", "...ROOYYYOORR...", "..RROYYYYYORR...", "..ROOYYYYYOOR...", "..ROYYYHHYYOR...", "..RROYYYYYORR...", "...RROOOOORR....", "....RRRRRRR.....", "................"],
  s30: ["................", "...EEEEEEEEEE...", ".EEEYYYYYYYDEEE.", "E..EYHYYYYYDE..E", "E..EYHYYYYYDE..E", ".E.EYYYYYYYDE.E.", "..EEYYYYYYYDEE..", "....EYYYYYDE....", ".....EYYYDE.....", "......EDDE......", "......EDDE......", ".....EDDDDE.....", "....EEEEEEEE....", "....EnnnnnnE....", "....EEEEEEEE....", "................"],
  medal: ["................", "..WWW.....RRR...", "...WWW...RRR....", "....WWW.RRR.....", ".....WWWRR......", "......EEEE......", "....EEDDDDEE....", "...EDDYYYYDDE...", "...EDYYYYYEDE...", "..EDYYYYYEYDDE..", "..EDYEYYEYYDDE..", "..EDYYEEYYYDDE..", "...EDYYYYYYDE...", "...EDDDDDDDDE...", "....EEDDDDEE....", "......EEEE......"]
};
const pix = (name, cls) => PIX[name] ? pixGrid(PIX[name], cls) : '';
// Spielpflanze: 8 Wachstumsstufen, 16 × 32 Pixel, wächst in die Höhe (Topf mit Herz wie im Logo)
const GROW = [
  ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "........T.......", ".......bb.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "......TTMTT.....", "........M.......", "........M.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", ".......TTT......", "........M.......", "........MT......", "........MTT.....", ".......TM.......", "......TTM.......", "........M.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "........T.......", ".......TTT......", "........M.......", "........M.......", ".......TM.......", "......TTM.......", "........M.TT....", "........MTTLT...", ".....TT.MTT.....", "....TLTTM.......", "......TTM.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", "................", "................", "................", "................", "................", "................", "........T.......", ".......TTT......", "........M.......", "........MT......", "........MTT.....", ".....TT.M.......", "....TLTTM.......", "......TTM.TT....", "........MTTLT...", "........MTT.....", "........M.......", ".....TT.M.TT....", "....TLTTMTTLT...", "......TTMTT.....", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", "................", "................", "................", "........D.......", ".......TDT......", "........M.......", ".......TM.......", "......TTM.......", "........MT......", ".....TT.MTT.....", "....TLTTM.......", "......TTM.......", "........M.TT....", ".....TT.MTTLT...", "....TLTTMTT.....", "......TTM.......", "...TTT..M..TTT..", "..TLLTT.M.TTLLT.", "...TTTTTMTTTTT..", "......TTMTT.....", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "........p.......", ".......PPP......", "........M.......", "........M.......", "........M.......", "........MT..p...", "........MTT.PP..", ".......TM...M...", "......TTM..M....", "........MMMT....", ".....TT.MTTLT...", "....TLTTMTT.....", "......TTM.......", "...TTT..M.TT....", "..TLLTT.MTTLT...", "...TTTTTMTT.....", "......TTM.......", "...TTT..M..TTT..", "..TLLTT.M.TTLLT.", "...TTTTTMTTTTT..", "......TTMTT.....", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
  ["................", "................", "................", "................", "................", "................", "................", "........M.......", "........MT......", "........MTT.....", "........M.......", "........M.......", "....MM..M.......", ".....TM.M.......", "....TLTMM.......", "......TTM..TMT..", "...TTT..M.MMLLT.", "..TLLTT.MMTTTT..", "...TTTTTMTT.....", "...TTTTTM..TTT..", "..TLLTT.M.TTLLT.", "...TTTTTMTTTTT..", "......TTMTT.....", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."]
];
// Überraschung auf der höchsten Stufe: Blumen mit Gesichtern, eigene Ebenen zum Animieren. e = Auge, m = Mund
const GROW_FLOWERS = [[5, 0, ["..PPP..", ".PYYYP.", "PYeYeYP", "PYYYYYP", "PYmYmYP", ".PYmYP.", "..PPP.."]], [1, 7, [".OOO.", "OeYeO", "OYYYO", "OYmYO", ".OOO."]], [10, 10, [".www.", "weYew", "wYYYw", "wYmYw", ".www."]]];
// Weitere Spielpflanzen nach «Samen ernten»: Samen und Keimling wie GROW, ab Stufe 3 eigene Bilder; faces: [x, y, Raster, wippt] wie GROW_FLOWERS
const SPECIES_GROW = {
  cactus: { stages: [
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", ".......MM.......", "......MTMM......", ".....LMTMML.....", "......MTMM......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", ".......MMM......", "......MTMMM.....", ".....LMTMMML....", "......MTMMM.....", "......MTMMM.....", ".....LMTMMML....", "......MTMMM.....", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "......MMMM......", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM.....", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM.....", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM.....", ".....MTMMMM.....", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "......MMMM......", ".....MTMMMM..M..", "....LMTMMMMLMT..", ".....MTMMMM.MML.", ".....MTMMMM.MM..", "....LMTMMMMLMM..", ".....MTMMMMMMM..", ".....MTMMMMMM...", "....LMTMMMML....", ".....MTMMMM.....", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM.....", ".....MTMMMM.....", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", ".......pp.......", "......MMMM......", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM..M..", ".....MTMMMM.MT..", "..M.LMTMMMMLMML.", "..TM.MTMMMM.MM..", ".LMM.MTMMMM.MM..", "..MMLMTMMMMMMM..", "..MM.MTMMMMMM...", "..MMMMTMMMM.....", "...MMMTMMMML....", ".....MTMMMM.....", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM.....", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "......MMMM......", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM.....", ".....MTMMMM..M..", "....LMTMMMMLMT..", "..M..MTMMMM.MML.", "..TM.MTMMMM.MM..", ".LMMLMTMMMMLMM..", "..MM.MTMMMMMMM..", "..MM.MTMMMMMM...", "..MMMMTMMMML....", "...MMMTMMMM.....", ".....MTMMMM.....", "....LMTMMMML....", ".....MTMMMM.....", ".....MTMMMM.....", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."]
  ], faces: [[5, 2, [".PPPP.", "PPYYPP", ".PPPP."], 1], [6, 10, ["eMMe", "MMMM", ".mm."], 0]] },
  sun: { stages: [
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "........M.......", "........M.......", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "........M.......", "........M.......", "........M.......", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "........T.......", ".......TMT......", "........M.......", "........M.......", "........M.......", "........M.......", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "........D.......", ".......TDT......", "......TMMMT.....", "........M.......", "........M.......", "........M.......", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "......YYYY......", ".....YYbbYY.....", "....YYbbbbYY....", ".....YYbbYY.....", "......YYYY......", ".......TMT......", "......TMMMT.....", "........M.......", "........M.......", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "........D.......", ".......TDT......", "......TMMMT.....", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "........M.TTT...", "........MTTL....", "........M.......", "....TTT.M.......", ".....LTTM.......", "........M.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."]
  ], faces: [[3, 0, ["..Y.Y.Y...", ".YYYYYYY..", "YYbbbbbYY.", ".YbebebY..", "YYbbbbbYY.", ".YbmmmbY..", "YYbbbbbYY.", ".YYYYYYY..", "..Y.Y.Y..."], 1]] },
  bonsai: { stages: [
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", ".......TT.......", ".......LT.......", ".......b........", "........b.......", "........b.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "......TTT.......", ".....TLTTT......", ".....TTTTT......", "......MMM.......", "......b.........", ".......b........", ".......b........", "........b.......", "........b.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "..........TTT...", ".........TLTTT..", ".........TTTTT..", "....TTTT..MMM...", "...TLLTTTn......", "...TTTTTT.......", "....MMMM........", "......bn........", ".......bn.......", ".......bn.......", "........bn......", "........bn......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "......TTTTT.....", ".....TLLLTTT....", ".....TTTTTTT....", "......MMMMMTT...", ".........TLTTT..", ".........TTTTT..", "....TTTT.bMMM...", "...TLLTTTn......", "...TTTTTT.......", "....MMMM........", "......bn........", ".......bn.......", ".......bn.......", "........bn......", "........bn......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", ".......TTT......", "......TLTTT.....", "......TTHTTTTT..", ".......MMMTLTTT.", "......TTTTTTHTT.", ".....TLLLnTMMM..", ".....TTTTnTT....", "..TTT.MMMMMTT...", ".TLTTT..bTLTTT..", ".TTTnT...TTTTT..", "..MMMTTT.bMMM...", "...HLLTTTn......", "...TTTTTT.......", "....MMMM........", "......bn........", ".......bn.......", ".......bn.......", "........bn......", "........bn......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", ".......TTT......", "......TLTTT.....", "......TTTTTTTT..", ".......MMMTLTTT.", "......TTTTTTTTT.", ".....TLLLnTMMM..", ".....TTTTnTT....", "..TTT.MMMMMTT...", ".TLTTT..bTLTTT..", ".TTTnT...TTTTT..", "..MMMTTT.bMMM...", "...TLLTTTn......", "...TTTTTT.......", "....MMMM........", "......bn........", ".......bn.......", ".......bn.......", "........bn......", "........bn......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."]
  ], faces: [[2, 16, [".OO.", "OeeO", "OmmO", ".OO."], 1], [11, 9, [".OO.", "OeeO", "OmmO", ".OO."], 1], [7, 1, [".OOO.", "OeOeO", "OOmOO", ".OOO."], 1]] },
  vine: { stages: [
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "........D.......", "........dM......", "........dM......", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "........D.......", ".......Md.......", ".......Md.......", ".......Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "................", "................", "................", "................", "........D.......", ".......Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "................", "................", "................", "........D.......", "........dM......", "........dM......", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "........D.......", ".......Md.......", ".......Md..w....", "........dMTL....", "........dMTTT...", "......w.dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "........dMTL....", "........dMTTT...", ".....w..dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."],
    ["................", "................", "................", "........D.......", ".......Md.......", ".......Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "........dMTL....", "........dMTTT...", "........dM.T....", ".....LTMd.......", "....TTTMd.......", ".....T.Md.......", "..EEEEEEEEEEEEE.", "..EnnnnnnnnnnnE.", "..EEEEEEEEEEEEE.", "...EnnDDnDDnnE..", "...EnnDDDDDnnE..", "....EnnDDDnnE...", "....EnnnDnnnE...", ".....EEEEEEE...."]
  ], faces: [[3, 6, [".www.", "wWWWw", "wWeeW", "wWmWw", ".www."], 1], [10, 2, [".www.", "weWew", "wWmWw", ".www."], 1], [10, 13, [".www.", "weWew", "wWmWw", ".www."], 1]] }
};
const SPECIES = { classic: { stages: GROW, faces: GROW_FLOWERS.map(f => [...f, 1]) } };
for (const [k, v] of Object.entries(SPECIES_GROW)) SPECIES[k] = { stages: [GROW[0], GROW[1], ...v.stages], faces: v.faces };
const SPECIES_KEYS = Object.keys(SPECIES);
const spName = k => (L().sp || I18N.de.sp)[k] || k;
function pixRects(g, ox = 0, oy = 0){
  let r = '';
  g.forEach((row, y) => { for (let x = 0; x < row.length;){ const c = row[x]; if (c === '.'){ x++; continue; } let x2 = x; while (x2 < row.length && row[x2] === c) x2++; r += `<rect x="${x + ox}" y="${y + oy}" width="${x2-x}" height="1" fill="${PIXPAL[c]}"/>`; x = x2; } });
  return r;
}
function pixGrid(g, cls, extra){
  return `<svg class="pix ${cls || ''}" viewBox="0 0 ${g[0].length} ${g.length}" shape-rendering="crispEdges" aria-hidden="true">${pixRects(g)}${extra || ''}</svg>`;
}
const logoSvg = cls => pixGrid(PLANTS[7], cls);   // Logo bleibt die 16×16-Pflanze
// Spielpflanze einer Stufe (Art kind, Standard: die erste); auf Stufe 8 mit Gesichtern, die wippen, blinzeln und singen
function plantSvg(i, cls, kind){
  const s = Math.max(0, Math.min(7, i)), sp = SPECIES[kind] || SPECIES.classic;
  const flowers = s < 7 ? '' : sp.faces.map(([fx, fy, f, sway], k) => {
    let face = '';
    // unter Auge und Mund die Farbe daneben, damit beim Blinzeln kein Loch entsteht
    const petals = f.map(row => [...row].map((c, x) => c === 'e' || c === 'm' ? [...row.slice(0, x)].reverse().find(d => !'.em'.includes(d)) || [...row.slice(x)].find(d => !'.em'.includes(d)) || '.' : c).join(''));
    f.forEach((row, y) => [...row].forEach((c, x) => { if (c === 'e' || c === 'm') face += `<rect class="${c === 'e' ? 'eye' : 'mouth'}" x="${fx + x}" y="${fy + y}" width="1" height="1" fill="${PIXPAL.E}"/>`; }));
    return `<g class="flw f${k % 3}${sway ? '' : ' still'}">${pixRects(petals, fx, fy)}${face}</g>`;
  }).join('');
  return pixGrid(sp.stages[s], 'tall ' + (cls || ''), flowers);
}

/* ---------- Datum & Spielstand ---------- */
const levelOf = xp => LEVELS.reduce((i, v, k) => xp >= v ? k : i, 0);
const dkey = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`; };
const fromKey = k => { const [y,m,d] = k.split('-').map(Number); return new Date(y, m-1, d); };
const day0 = d => { const x = new Date(d); x.setHours(0,0,0,0); return x; };
const fmtDay = (d, opts) => new Date(d).toLocaleDateString(loc(), opts);
function game(){
  if (!state.game){ const y = new Date(); y.setDate(y.getDate()-1); state.game = { xp: 0, level: 0, streak: 0, lastCheck: dkey(y), dayDone: null }; }
  return state.game;
}
function openTasks(){ return state.plants.reduce((n, p) => n + ['water','feed'].filter(t => { const d = due(p, t); return d !== null && d <= 0; }).length, 0); }
// Düngen nur in der Wachstumszeit (März bis September) und nie im Winterquartier, wie in den Pflegetipps
// winterFeed: 'rest' (Pause), 'half' (halb so oft) oder 'normal'; im Winterquartier nie. Wie due_in() in reminders.php.
const isWinter = day => { const m = day.getMonth(); return m >= 9 || m <= 1; };
const winterFeedDefault = (species, family) => { const c = species && careFor(species); return c && WINTER_BLOOM.includes(c.sci) ? 'half' : 'rest'; };
// Draussen nie im Winter (weiche Neutriebe erfrieren), im Winterquartier nie
const feedRest = (p, day) => !!(p.outdoor && (p.inNow || isWinter(day))) || (isWinter(day) && (p.winterFeed || 'rest') === 'rest');
const winterFeedEvery = every => Math.max(2 * every, 28);   // «Sparsam»: halbe Dosis, nicht öfter als alle 4 Wochen
// Besprühen nur in der Heizperiode (Oktober bis März), nicht draussen; zählt ab 1. Oktober. Wie due_in() in reminders.php.
const isHeating = day => { const m = day.getMonth(); return m >= 9 || m <= 2; };
const heatStart = day => new Date(day.getMonth() >= 9 ? day.getFullYear() : day.getFullYear() - 1, 9, 1);
function dueOn(p, t, day){
  let every = t === 'water' ? +p.waterEvery : t === 'feed' ? +p.feedEvery : +p.mistEvery; if (!every) return null;
  const end = day0(day); if (day0(p.created) > end) return null;
  if (t === 'mist' && (!isHeating(end) || (p.outdoor && !p.inNow))) return null;
  if (t === 'feed' && feedRest(p, end)) return null;
  if (t === 'feed' && isWinter(end) && p.winterFeed === 'half') every = winterFeedEvery(every);
  if (t === 'water' && p.outdoor && p.inNow && p.winter === 'cool') every *= 2;   // kühles Winterquartier: halb so oft giessen
  const prior = p.log.filter(l => l.type === t && day0(l.date) <= end).map(l => l.date).sort().pop();
  // Pause (z. B. frisch gepflanzte Kakteen): bis pauseUntil keine Erinnerung, am Tag danach fällig. Wie due_in() in reminders.php.
  if (p.pauseUntil && (!prior || dkey(prior) <= p.pauseUntil)){
    const until = fromKey(p.pauseUntil);
    return end <= until ? null : 1 - Math.round((end - until) / 864e5);
  }
  let from = day0(prior || p.created);
  if (t === 'mist' && from < heatStart(end)) from = heatStart(end);   // Besprühen beginnt jede Heizperiode neu
  let d = every - Math.round((end - from) / 864e5);
  // Nach der Winterpause zählt Düngen ab 1. März, nicht ab dem letzten Mal im Herbst
  if (t === 'feed' && (p.outdoor || (p.winterFeed || 'rest') === 'rest')){ const ss = new Date(end.getFullYear(), 2, 1); if (day0(prior || p.created) < ss) d = Math.max(d, -Math.round((end - ss) / 864e5)); }
  const chk = p.log.filter(l => l.type === 'check' && l.for === t && day0(l.date) <= end && (!prior || l.date >= prior)).sort((a,b) => b.date.localeCompare(a.date))[0];
  if (chk) d = Math.max(d, chk.days - Math.round((end - day0(chk.date)) / 864e5));
  return d;
}
const due = (p, t) => dueOn(p, t, new Date());
// Umtopfen: im Frühling (März bis Mai) den Topf prüfen, wenn das letzte Umtopfen (oder «passt noch») repotYears Jahre her ist.
// Keine Abzüge, zählt nicht zu «Tag geschafft». Wie repot_due() in reminders.php.
const repotDefault = p => p.outdoor && p.winter === 'annual' ? 0 : repotFor(careOf(p));
const isSpring = d => { const m = d.getMonth(); return m >= 2 && m <= 4; };
const repotLast = p => p.log.filter(l => l.type === 'repot' || (l.type === 'check' && l.for === 'repot')).map(l => l.date).sort().pop() || p.created;
function repotYear(p){   // Frühling (Jahr), in dem der Topf wieder dran ist; null = keine Erinnerung
  const n = +p.repotYears; if (!n) return null;
  const t = new Date(repotLast(p)); t.setFullYear(t.getFullYear() + n);
  return t.getMonth() <= 7 ? t.getFullYear() : t.getFullYear() + 1;   // Termin bis Ende August: dieser Frühling, sonst der nächste
}
const repotDue = p => { const y = repotYear(p), now = new Date(); return y !== null && isSpring(now) && y <= now.getFullYear(); };
function dailyCheck(){
  const g = game(), today = day0(new Date()), cur = fromKey(g.lastCheck);
  cur.setDate(cur.getDate() + 1);
  let pen = 0, n = 0;
  while (cur < today){
    const onVac = g.vacation && dkey(cur) <= g.vacation.until;
    if (!onVac && n++ < 60){
      const over = state.plants.reduce((s, p) => s + ['water','feed'].filter(t => { const d = dueOn(p, t, cur); return d !== null && d < 0; }).length, 0);
      if (over){ pen += over * 5; g.streak = 0; } else if (state.plants.length) g.streak++;
      g.best = Math.max(g.best || 0, g.streak);
    }
    g.lastCheck = dkey(cur); cur.setDate(cur.getDate() + 1);
  }
  if (g.vacation && g.vacation.until < dkey(today)) delete g.vacation;
  if (pen){ g.xp = Math.max(0, g.xp - pen); toast(tr('penalty', { n: pen })); }
  save();
}
function checkLevel(quiet){
  const g = game(), lv = levelOf(g.xp), st = plantStage(g);
  const grew = g.base > 0 && st > (g.stage || 0);   // neue Pflanze nach «Samen ernten» wächst eine Stufe
  if (st !== (g.stage || 0)){ g.stage = st; save(); }
  if (lv !== g.level){ const up = lv > g.level; g.level = lv; save(); if (!quiet) celebrate(up ? 'up' : 'down'); return !quiet; }
  if (grew && !quiet){ celebrate('grow'); return true; }
  return false;
}
// Spielpflanze: die erste wächst mit dem Level. Wer Botanik-Legende ist, erntet Samen (harvestSheet()): die ausgewachsene Pflanze
// kommt ins Gewächshaus (game.shelf), eine neue Art wächst mit den Punkten seit dem Ernten (game.base) durch die gleichen Stufen.
const plantStage = g => levelOf(Math.max(0, g.xp - (g.base || 0)));
const plantKind = g => SPECIES[g.kind] ? g.kind : 'classic';
const canHarvest = g => levelOf(g.xp) === 7 && plantStage(g) === 7;

/* ---------- Texte zu Fälligkeiten ---------- */
function dueText(d){
  if (d > 1) return tr('inDays', { n: d });
  if (d === 1) return tr('tomorrowL');
  if (d === 0) return tr('todayL');
  return -d === 1 ? tr('overdue1') : tr('overdueN', { n: -d });
}
const whenText = n => n === 1 ? tr('tomorrowL') : tr('inDays', { n });
const verb = t => tr(t);
const verbL = t => tr(t + 'L');

/* ---------- Speichern & Laden ---------- */
// IndexedDB statt localStorage: kein 5-MB-Limit, Platz für das Foto-Tagebuch.
// Ohne IndexedDB (selten) bleibt localStorage. Alte localStorage-Daten werden beim ersten Start übernommen.
let useLS = false, dbP = null;
function idb(){
  return dbP ||= new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('no idb'));
    const r = indexedDB.open('ileafyou', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const idbGet = (k = KEY) => idb().then(db => new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }));
const idbPut = (v, k = KEY) => idb().then(db => new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = t.onabort = () => rej(t.error); }));
function lsGet(){
  try { let r = localStorage.getItem(KEY); if (!r) for (const k of OLD_KEYS){ r = localStorage.getItem(k); if (r) break; } return r; } catch(e) { return null; }
}
async function load(){
  let r = null, fromLS = false;
  try { r = await idbGet(); } catch(e) { useLS = true; }
  if (!r){ r = lsGet(); fromLS = !!r; }
  try { if (r) state = JSON.parse(r); } catch(e) {}
  normalize();
  if (fromLS && !useLS) idbPut(JSON.stringify(state)).then(() => { try { [KEY, ...OLD_KEYS].forEach(k => localStorage.removeItem(k)); } catch(e) {} }).catch(() => { useLS = true; });
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
// Datenmodell auf den aktuellen Stand bringen (beim Laden und beim Import)
function normalize(){
  if (!state || typeof state !== 'object') state = { plants: [] };
  if (!Array.isArray(state.plants)) state.plants = [];
  state.plants.forEach(p => { if (!p.winterFeed) p.winterFeed = winterFeedDefault(p.species, p.family); });
  state.plants.forEach(p => { if (typeof p.repotYears !== 'number') p.repotYears = repotDefault(p); });
  state.plants.forEach(p => { if (typeof p.mistEvery !== 'number') p.mistEvery = mistFor(careOf(p)); });
  // Draussen-Pflanzen ohne Kälte-Werte (ältere Daten): Vorschlag aus der Pflanzenliste
  state.plants.forEach(p => { if (p.outdoor && (typeof p.minT !== 'number' || !p.winter)){ const [t, w] = coldFor(p.species, p.family, p.name); if (typeof p.minT !== 'number') p.minT = t; p.winter = p.winter || w; } });
  state.plants.forEach(p => { if (!p.icon){ p.icon = EMOJI_KIND[p.emoji] || (p.emoji === '🪴' && /aloe/i.test(p.species || '') ? 'aloe' : 'generic'); } delete p.emoji; });
  migrateSites(); game();
}
function migrateSites(){
  if (!Array.isArray(state.sites) || !state.sites.length) state.sites = [{ id: 'home', name: tr('defaultSite') }];
  state.plants.forEach(p => { if (!state.sites.some(s => s.id === p.siteId)) p.siteId = state.sites[0].id; });
  if (state.site && !state.sites.some(s => s.id === state.site)) state.site = null;
}
// Speichert auf dem Gerät und meldet die Änderung an den Sync (js/account.js)
function save(){ stamp(); saveLocal(); if (typeof onSave === 'function') onSave(); }
/* Änderungszeit pro Pflanze und Protokoll-Eintrag (mod, ms), damit der Sync bei Konflikten die neuere Fassung nimmt
   statt immer die des Geräts. stampReset() merkt sich den Stand nach Laden/Sync, stamp() markiert beim Speichern, was sich geändert hat. */
const seen = new Map();
const fp = o => JSON.stringify(o, (k, v) => k === 'mod' || k === 'log' ? undefined : typeof v === 'string' && v.length > 200 ? v.length + ':' + v.slice(-40) : v);
function stampReset(){ seen.clear(); for (const p of state.plants){ seen.set(p.id, fp(p)); for (const l of p.log || []) seen.set(p.id + '/' + l.id, fp(l)); } }
function stamp(){
  const now = Date.now();
  for (const p of state.plants){
    const k = fp(p), was = seen.get(p.id);
    if (was !== k){ p.mod = now; seen.set(p.id, k); }
    for (const l of p.log || []){ const lk = fp(l), key = p.id + '/' + l.id, lw = seen.get(key); if (lw !== undefined && lw !== lk) l.mod = now; seen.set(key, lk); }
  }
}
function saveLocal(){
  const s = JSON.stringify(state);
  if (!useLS) return void idbPut(s).catch(() => toast(tr('saveFail')));
  try { localStorage.setItem(KEY, s); } catch(e) { toast(tr('saveFail')); }
}

/* ---------- Datensicherung: Export und Import als JSON ---------- */
function exportData(){
  const data = JSON.stringify({ app: 'ileafyou', v: 1, exported: new Date().toISOString(), state });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
  a.download = `ileafyou-${dkey(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast(tr('exp_done'));
}
$('#importIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let next;
  try { const d = JSON.parse(await f.text()); next = d && d.app === 'ileafyou' ? d.state : d; } catch(err) {}
  if (!next || !Array.isArray(next.plants)) return toast(tr('imp_bad'));
  const apply = () => { const keepLang = state.lang; state = next; if (!state.lang) state.lang = keepLang; normalize(); save(); replaced(); applyStatic(); render(); toast(tr('imp_done')); };
  if (!state.plants.length) apply(); else ask(tr('imp_ask'), tr('imp_btn'), apply);
});
const siteName = id => (state.sites.find(s => s.id === id) || {}).name || '';
const inView = p => !state.site || p.siteId === state.site;
const siteTag = p => !state.site && state.sites.length > 1 ? `, ${esc(siteName(p.siteId))}` : '';
const thumb = (p, cls) => p.photo ? `<img class="${cls}" src="${p.photo}" alt="">` : `<div class="${cls} pixbox" aria-hidden="true">${pixGrid(KINDS[p.icon] || KINDS.generic)}</div>`;
const getP = id => state.plants.find(p => p.id === id);

/* ---------- Level, Feiern, Regeln ---------- */
function lvlHtml(){
  const g = game(), lv = levelOf(g.xp), nxt = LEVELS[lv+1], kind = plantKind(g), st = plantStage(g);
  let pct = nxt !== undefined ? Math.max(3, (g.xp - LEVELS[lv]) / (nxt - LEVELS[lv]) * 100) : 100;
  let sub = nxt !== undefined ? tr('xpTo', { xp: g.xp, next: nxt, name: lvName(lv+1) }) : tr('xpMax', { xp: g.xp });
  if (g.base > 0 && nxt === undefined){   // neue Pflanze wächst: Balken und Text zeigen ihre Stufe
    const own = g.xp - g.base, sn = LEVELS[st+1];
    pct = sn !== undefined ? Math.max(3, (own - LEVELS[st]) / (sn - LEVELS[st]) * 100) : 100;
    sub = sn !== undefined ? tr('grow_to', { name: spName(kind), n: st + 1, left: sn - own }) : tr('grow_done', { name: spName(kind) });
  }
  return `${`<button class="lvl" data-action="rules"><span class="em">${plantSvg(st, '', kind)}</span><span class="col"><span class="lhead"><span class="lk">${tr('levelN', { n: lv+1 })}</span><span class="streak">${pix('flame')}<b>${g.streak}</b><small>${g.streak === 1 ? tr('streak1') : tr('streakN')}</small></span></span><span class="ln">${lvName(lv)}</span><span class="xpbar"><i style="width:${Math.round(pct / 10) * 10}%"></i></span><span class="lk">${sub}</span></span></button>`}${harvestHtml(g)}${shelfHtml(g)}`;
}
function harvestHtml(g){
  if (!canHarvest(g)) return '';
  return `<div class="vac nudge"><span>${tr('hv_hint', { name: spName(plantKind(g)) })}</span><span class="nbtn"><button data-action="harvest">${tr('hv_btn')}</button></span></div>`;
}
// Gewächshaus: ausgewachsene Pflanzen früherer Runden, mit Gesichtern
function shelfHtml(g){
  const sh = g.shelf || []; if (!sh.length) return '';
  return `<div class="shelf" aria-label="${esc(tr('hv_shelf'))}"><span class="lk">${tr('hv_shelf')}</span><span class="shp">${sh.map(x => `<span title="${esc(spName(x.kind) + ', ' + fmtDay(fromKey(x.at), { day: 'numeric', month: 'short', year: 'numeric' }))}">${plantSvg(7, '', x.kind)}</span>`).join('')}</span></div>`;
}
function harvestSheet(){
  const g = game(); if (!canHarvest(g)) return;
  const had = new Set([...(g.shelf || []).map(x => x.kind), plantKind(g)]);
  let opts = SPECIES_KEYS.filter(k => !had.has(k)); if (!opts.length) opts = SPECIES_KEYS.filter(k => k !== plantKind(g));
  openCel(`<h2>${tr('hv_h')}</h2><p>${tr('hv_p', { name: spName(plantKind(g)) })}</p>
    <div class="hvopts">${opts.map(k => `<button class="act" data-action="sow" data-kind="${k}">${plantSvg(7, had.has(k) ? '' : 'secret', k)}<span>${spName(k)}</span></button>`).join('')}</div>
    <button class="ghost" data-action="close" style="color:var(--muted)">${tr('cancel')}</button>`);
}
function sow(kind){
  const g = game(); if (!canHarvest(g) || !SPECIES[kind]) return;
  (g.shelf ||= []).push({ kind: plantKind(g), at: dkey(new Date()) });
  g.kind = kind; g.base = g.xp; g.stage = 0; save(); render();
  openCel(`<div class="big">${plantSvg(0, '', kind)}</div><h2>${tr('hv_sown', { name: spName(kind) })}</h2><p>${tr('hv_sownTxt')}</p><button class="primary" data-action="close">${tr('hv_go')}</button>`);
}
function openCel(html, cls){
  $('#cel').className = 'celebrate ' + (cls || '');
  $('#cel').innerHTML = html;
  const dlg = $('#celDlg'); if (dlg.open) dlg.close(); dlg.showModal();
}
function celebrate(kind, extra){
  const g = game(), lv = levelOf(g.xp), nxt = LEVELS[lv+1];
  let big, h, txt, cls = '';
  if (kind === 'up'){ big = plantSvg(plantStage(g), '', plantKind(g)); h = tr('cel_up', { name: lvName(lv) }); txt = nxt !== undefined ? tr('cel_upTxt', { name: lvName(lv+1), xp: nxt }) : tr('cel_max'); }
  else if (kind === 'grow'){ const st = plantStage(g), k = plantKind(g); big = plantSvg(st, '', k); h = tr('cel_grow', { name: spName(k) }); txt = st === 7 ? tr('cel_grownTxt', { name: spName(k) }) : tr('cel_growTxt', { n: st + 1 }); }
  else if (kind === 'down'){ big = plantSvg(plantStage(g), '', plantKind(g)); cls = 'down'; h = tr('cel_down', { name: lvName(lv) }); txt = tr('cel_downTxt'); }
  else if (kind === 'badge'){ const [n, d] = L().b[extra.id]; big = pix(extra.e); h = tr('cel_badge', { name: n }); txt = tr('cel_badgeTxt', { d }); }
  else if (kind === 'day'){ big = pix('medal'); h = tr('cel_day'); txt = tr('cel_dayTxt'); }
  else { big = plantSvg(plantStage(g), '', plantKind(g)); h = tr('rules_h'); txt = `${tr('rules_txt')}<br><br><span class="rlist">${LEVELS.map((xp, k) => `<span>${plantSvg(k, k === 7 && lv < 7 ? 'secret' : '')} ${tr('rules_lvl', { name: lvName(k), xp })}</span>`).join('')}</span>`; }
  openCel(`<div class="big">${big}</div><h2>${h}</h2><p>${txt}</p><button class="primary" data-action="close">${tr('btn_continue')}</button>`, cls);
}

/* ---------- Hauptansicht ---------- */
function render(){
  instHint();
  const weekScroll = document.querySelector('.week')?.scrollLeft;   // Wischposition der Vorschau behalten (beim ersten Mal: heute)
  $('#date').textContent = fmtDay(new Date(), { weekday:'long', day:'numeric', month:'long' });
  const plants = state.plants;
  if (!plants.length){
    $('#app').innerHTML = `<section class="empty"><h2>${tr('empty_h')}</h2><p>${tr('empty_p')}</p><button class="btn" data-action="new">${tr('empty_btn')}</button></section>${footHtml()}`;
    return;
  }
  const vis = plants.filter(inView);
  // «Heute dran» gibt es nicht mehr als eigenen Bereich: fällige Pflanzen stehen oben in «Deine Pflanzen», mit Haken und «Später»
  const all = vis.flatMap(p => ['water','feed'].map(t => ({ p, t, d: due(p, t) }))).filter(x => x.d !== null);
  const next = all.sort((a,b) => a.d - b.d)[0];
  // Nichts zu giessen oder düngen, aber Besprühen fällig: das statt «Alles versorgt» zeigen
  const mistNow = vis.filter(p => { const d = due(p, 'mist'); return d !== null && d <= 0; });
  const calm = next && next.d <= 0 ? '' : `<p class="calm">${mistNow.length ? `<button class="linkbtn inl" data-action="duefilter" data-type="mist">${tr('mist_now', { names: mistNow.map(p => esc(p.name)).join(', ') })}</button>` : tr('allDone')}${next ? tr('nextUp', { name: esc(next.p.name), verb: verbL(next.t), when: dueText(next.d) }) : ''}</p>`;
  const rooms = [...new Set(vis.map(roomOf))];
  if (roomFilter && !rooms.includes(roomFilter)) roomFilter = null;
  const chips = rooms.length > 1 ? `<div class="chips"><button class="chip ${roomFilter ? '' : 'on'}" data-action="room" data-room="">${tr('all')}</button>${rooms.map(r => `<button class="chip ${roomFilter === r ? 'on' : ''}" data-action="room" data-room="${esc(r)}">${esc(r)}</button>`).join('')}</div>` : '';
  const g0 = game(), vac = g0.vacation && g0.vacation.until >= dkey(new Date()) ? `<div class="vac"><span>${tr('vacBanner', { date: fmtDay(fromKey(g0.vacation.until), { weekday:'short', day:'numeric', month:'short' }) })}</span><button data-action="vac">${tr('change')}</button></div>` : '';
  const view = plantView();
  const tools = vis.length ? `<div class="ptools"><input type="search" id="plantQ" value="${esc(plantQuery)}" placeholder="${esc(tr('search_ph'))}" aria-label="${esc(tr('search_ph'))}" autocomplete="off"><div class="seg vseg">${VIEWS.map(v => `<button type="button" data-action="view" data-view="${v}" class="${view === v ? 'on' : ''}" aria-pressed="${view === v}" aria-label="${esc(tr('v_' + v))}" title="${esc(tr('v_' + v))}">${viewSvg(v)}</button>`).join('')}</div></div>` : '';
  const cards = `<div id="plantList">${plantListHtml()}</div>`;
  $('#app').innerHTML = `${lvlHtml()}${sitesBar()}${vac}${demoHtml()}${typeof pushNudgeHtml === 'function' ? pushNudgeHtml() : ''}${repotHtml(vis)}${outdoorHtml()}<section><h2>${tr('h_next')}</h2>${weekHtml()}</section><section><h2>${tr('h_plants')}</h2>${calm}${tools}${vis.length ? legendHtml() : ''}${dueChipsHtml(vis)}${chips}${cards}</section><section><h2>${tr('h_badges')}</h2>${badgesHtml()}</section>${footHtml()}`;
  const wk = $('.week'); if (wk) wk.scrollLeft = weekScroll ?? wk.querySelector('.now').offsetLeft - wk.firstElementChild.offsetLeft;
}
/* ---------- Pflanzenliste: Kacheln oder Liste (pro Gerät gemerkt), Suche beim Tippen ---------- */
let plantQuery = '';
const VIEWS = ['grid', 'list', 'pics'];
/* Signets pro Pflanze (9 × 9 Pixel, Palette PIXPAL): drinnen/draussen, Licht, Wasser */
const SIGN = {
  in:      ["....n....", "...nnn...", "..nnnnn..", ".nnnnnnn.", "nnnnnnnnn", ".bbbbbbb.", ".bbbnbbb.", ".bbbnbbb.", ".bbbnbbb."],
  inout:   ["YY....n..", "YY...nnn.", "....nnnnn", "...nnnnnn", "...bbbbbb", "...bbnbbb", "...bbnbbb", "...bbnbbb", "TTTTTTTTT"],
  out:     ["...TTT...", "..TTTTT..", ".TTTMTTT.", ".TMTTTTT.", ".TTTTTMT.", "..TTTTT..", "....b....", "....b....", "..MMMMM.."]
};
// Licht und Wasser als Skala in drei Stufen: drei Sonnen bzw. drei Tropfen (5 × 5 Pixel), nicht erreichte Stufen grau
const SUN5 = [".YYY.", "YYYYY", "YYYYY", "YYYYY", ".YYY."], DROP5 = ["..W..", ".WWW.", "WWWWW", "WWWWW", ".WWW."];
const meter = (shape, col, n) => shape.map(r => [0, 1, 2].map(i => r.replace(/[A-Za-z]/g, i < n ? col : 'G')).join('.'));
const LIGHT_LV = { shade: 1, partial: 1, bright: 2, sun: 3 }, WATER_LV = { dry: 1, moderate: 2, orchid: 2, moist: 3 };
for (const [k, n] of Object.entries(LIGHT_LV)) SIGN[k] = meter(SUN5, 'Y', n);
for (const [k, n] of Object.entries(WATER_LV)) SIGN[k] = meter(DROP5, 'W', n);
// Erledigen direkt in der Pflanzenliste: Haken (blau giessen, gelb düngen), angetippt = heute erledigt (nochmals = rückgängig),
// Kalender mit «+1» = Erinnerung um einen Tag verschieben, jedes weitere Antippen einen Tag mehr (snoozeOne()). Pixel 9 × 9 bzw. 12 × 11 wie die übrigen Symbole.
const CHECK = [".........", "........X", ".......XX", "X.....XX.", "XX...XX..", ".XX.XX...", "..XXX....", "...X.....", "........."];
const checkPix = c => CHECK.map(r => r.replace(/X/g, c));
const MISTER = ["....w.w.w", ".EEE.w.w.", ".EKEE...w", "..E......", ".WWW.....", "WWwWW....", "WWwWW....", "WWWWW....", ".WWW....."];   // Sprühflasche: besprühen
const POT = ["....T....", "..T.T.T..", "...TTT...", "....T....", "bbbbbbbbb", ".bbbbbbb.", ".bbbbbbb.", "..bbbbb..", "..nnnnn.."];   // Topf mit Trieb: Umtopfen prüfen
const LATER = ["............M.", "........M..MM.", ".......MMM..M.", "........M...M.", "EEEEEEEE...MMM", "ERRRRRRE......", "EKKKKKKE......", "EKEKKEKE......", "EKKKKKKE......", "EKEKKEKE......", "EKKKKKKE......", "EEEEEEEE......"];   // Kalender mit «+1»
const snoozedToday = (p, t) => p.log.filter(l => l.type === 'check' && l.for === t && dkey(l.date) === dkey(new Date())).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
function snoozeOne(id, t){
  const p = getP(id); if (!p) return;
  const s = snoozedToday(p, t);
  if (!s){ logAction(id, 'check', '', { for: t, days: 1 }); return; }
  s.days = (s.days || 1) + 1; save(); refresh();
  toast(tr('check_' + t, { when: whenText(s.days) }));
}
function actsHtml(p){
  if (isPaused(p)) return '';
  let h = '', later = null;
  for (const t of ['water', 'feed']){
    const done = loggedToday(p, t), d = due(p, t);
    if (done && done.xp !== undefined) h += `<button class="chk ${t} on" data-action="unlog" data-type="${t}" data-id="${p.id}" aria-pressed="true" title="${esc(tr('act_undo_' + t))}" aria-label="${esc(tr('act_undo_' + t))}">${pixGrid(checkPix('H'))}</button>`;
    else if (d !== null && d <= 0){ h += `<button class="chk ${t}" data-action="log" data-type="${t}" data-id="${p.id}" aria-pressed="false" title="${esc(typeLabel(t))}" aria-label="${esc(typeLabel(t) + ': ' + p.name)}">${pixGrid(checkPix(t === 'feed' ? 'd' : 'W'))}</button>`; later = later || t; }
  }
  // Besprühen: leichter als Giessen, +2, keine Abzüge
  const dm = due(p, 'mist'), mdone = loggedToday(p, 'mist');
  if (mdone && dm !== null) h += `<button class="chk mist on" data-action="unlog" data-type="mist" data-id="${p.id}" aria-pressed="true" title="${esc(tr('act_undo_mist'))}" aria-label="${esc(tr('act_undo_mist'))}">${pixGrid(MISTER)}</button>`;
  else if (dm !== null && dm <= 0) h += `<button class="chk mist" data-action="log" data-type="mist" data-id="${p.id}" aria-pressed="false" title="${esc(typeLabel('mist'))}" aria-label="${esc(tr('mist') + ': ' + p.name)}">${pixGrid(MISTER)}</button>`;
  // heute schon verschoben: Knopf bleibt, damit man weiter Tage dazugeben kann
  later = later || ['water', 'feed'].find(t => snoozedToday(p, t));
  if (later) h += `<button class="chk lat" data-action="snz1" data-type="${later}" data-id="${p.id}" title="${esc(tr('act_later'))}" aria-label="${esc(tr('act_later') + ': ' + p.name)}">${pixGrid(LATER)}</button>`;
  if (repotDue(p)) h += `<button class="chk repot" data-action="repot" data-id="${p.id}" title="${esc(tr('rp_due'))}" aria-label="${esc(tr('rp_due') + ': ' + p.name)}">${pixGrid(POT)}</button>`;
  return h;
}
// Legende zu den Signets, aufklappbar unter der Suche; offen bleibt sie auch nach dem Neuzeichnen
let legendOpen = false;
function legendHtml(){
  const row = (k, t, m) => `<li><i class="${m ? 'm' : ''}">${pixGrid(SIGN[k])}</i><span>${t}</span></li>`;
  return `<details class="sglegend" ${legendOpen ? 'open' : ''}><summary>${tr('lg_title')}</summary><ul class="sg">
    ${row('in', tr('sg_in'))}${row('inout', tr('sg_inout'))}${row('out', tr('sg_out'))}
    ${row('shade', tr('lg_light1'), 1)}${row('bright', tr('sl_bright'), 1)}${row('sun', tr('sl_sun'), 1)}
    ${row('dry', tr('sw_dry'), 1)}${row('moderate', tr('lg_water2'), 1)}${row('moist', tr('sw_moist'), 1)}
    <li><i class="ck water">${pixGrid(checkPix('W'))}</i><span>${tr('lg_chk_water')}</span></li><li><i class="ck feed">${pixGrid(checkPix('d'))}</i><span>${tr('lg_chk_feed')}</span></li><li><i class="ck">${pixGrid(LATER)}</i><span>${tr('act_later')}</span></li><li><i class="ck mist">${pixGrid(MISTER)}</i><span>${tr('lg_chk_mist')}</span></li><li><i class="ck repot">${pixGrid(POT)}</i><span>${tr('lg_chk_repot')}</span></li></ul></details>`;
}
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('sglegend')) legendOpen = e.target.open; }, true);
// drinnen (Zimmerpflanze), im Sommer draussen (Winterquartier) oder bleibt draussen (winterhart, mit Schutz, einjährig)
function placeOf(p){
  const w = p.outdoor && p.winter ? p.winter : coldFor(p.species, p.family, p.name)[1];
  return w === 'inside' ? (p.outdoor ? 'inout' : 'in') : w === 'cool' ? 'inout' : 'out';
}
function signsHtml(p){
  const c = careRule(p), pl = placeOf(p);
  const ic = (k, label, cls = '') => `<i class="${cls}" title="${esc(label)}">${pixGrid(SIGN[k])}</i>`;
  const all = [ic(pl, tr('sg_' + pl)), ic(c.light, tr('sl_' + c.light), 'm'), ic(c.wat, tr('sw_' + c.wat), 'm')];
  return `<span class="sg" role="img" aria-label="${esc([tr('sg_' + pl), tr('sl_' + c.light), tr('sw_' + c.wat)].join(', '))}">${all.join('')}</span>`;
}
function plantView(){ try { const v = localStorage.getItem('ileafyou.view'); return VIEWS.includes(v) ? v : 'grid'; } catch(e) { return 'grid'; } }
// Symbole für die Ansicht, im Pixelraster wie die übrigen Icons (8 × 8)
const VIEW_ICON = {
  grid: [[0,0,3,3],[5,0,3,3],[0,5,3,3],[5,5,3,3]],
  list: [[0,0,2,2],[3,0,5,2],[0,3,2,2],[3,3,5,2],[0,6,2,2],[3,6,5,2]],
  pics: [[0,0,2,2],[3,0,2,2],[6,0,2,2],[0,3,2,2],[3,3,2,2],[6,3,2,2],[0,6,2,2],[3,6,2,2],[6,6,2,2]]
};
const viewSvg = v => `<svg viewBox="0 0 8 8" width="18" height="18" shape-rendering="crispEdges" aria-hidden="true">${VIEW_ICON[v].map(([x,y,w,h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="currentColor"/>`).join('')}</svg>`;
function roomOf(p){ return (p.location || '').split(',')[0].trim() || tr('noRoom'); }
/* Filter «Heute fällig»: Giessen / Düngen / Besprühen mit Anzahl; ein Tipp zeigt nur diese Pflanzen, nochmals = alle */
let dueFilter = null;
const dueNow = (p, t) => { const d = due(p, t); return d !== null && d <= 0; };
function dueChipsHtml(vis){
  const c = ['water', 'feed', 'mist'].map(t => [t, vis.filter(p => dueNow(p, t)).length]).filter(([, n]) => n);
  if (dueFilter && !c.some(([t]) => t === dueFilter)) dueFilter = null;   // nichts mehr fällig: Filter weg
  if (!c.length) return '';
  return `<div class="chips duechips"><span class="lbl">${tr('due_filter')}</span>${c.map(([t, n]) => `<button class="chip ${t} ${dueFilter === t ? 'on' : ''}" data-action="duefilter" data-type="${t}" aria-pressed="${dueFilter === t}">${verb(t)} ${n}</button>`).join('')}</div>`;
}
function plantListHtml(){
  const vis = state.plants.filter(inView), view = plantView(), q = norm(plantQuery);
  if (!vis.length) return `<div class="calm">${tr('noPlantsHere')}</div>`;
  const hit = p => !q || [p.name, p.species, p.location, siteName(p.siteId), p.family].some(x => norm(x).includes(q));
  // Fälliges (giessen oder düngen) zuerst; heute Verschobenes bleibt oben, damit man weiter «+1» tippen kann
  const soon = p => snoozedToday(p, 'water') || snoozedToday(p, 'feed') ? 0 : Math.min(due(p,'water') ?? 999, due(p,'feed') ?? 999, (due(p,'mist') ?? 999) + 0.5);   // Besprühen knapp nach Giessen/Düngen
  const shown = [...vis].sort((a,b) => soon(a) - soon(b)).filter(p => (!roomFilter || roomOf(p) === roomFilter) && (!dueFilter || dueNow(p, dueFilter)) && hit(p));
  if (!shown.length) return `<div class="calm">${tr('search_none', { q: esc(plantQuery) })}</div>`;
  const status = p => {
    const d = due(p, 'water'), df = due(p, 'feed'), feedNow = df !== null && df <= 0 ? `${verb('feed')} ${dueText(df)}` : '';
    const dm = due(p, 'mist'), mistNow = dm !== null && dm <= 0 ? `${verb('mist')} ${dueText(dm)}` : '';
    if (isPaused(p)) return { d: null, t: tr('paused_until', { date: pauseDate(p) }) };
    if (d === null) return { d: feedNow ? df : null, t: [feedNow, mistNow].filter(Boolean).join(' · ') };
    return { d: Math.min(d, df ?? d), t: `${verb('water')} ${dueText(d)}${feedNow ? ' · ' + feedNow : ''}${mistNow ? ' · ' + mistNow : ''}` };
  };
  const card = p => {
    const { d, t } = status(p);
    let g = d === null ? (t ? `<div class="gl paused">${t}</div>` : '') : '';
    if (d !== null){
      const frac = Math.max(0, Math.min(1, d / +p.waterEvery));
      g = `<div class="gauge ${d <= 0 ? 'dry' : ''}"><i style="width:${d <= 0 ? 100 : Math.max(10, Math.ceil(frac*10)*10)}%"></i></div><div class="gl">${t}</div>`;
    }
    const a = actsHtml(p);
    return `<div class="card"><button class="open" data-action="open" data-id="${p.id}">${thumb(p,'ph')}<div class="b"><div class="n">${esc(p.name)}</div><div class="sp">${esc(p.species || p.location || '\u00a0')}</div>${signsHtml(p)}${g}</div></button>${a ? `<div class="acts">${a}</div>` : ''}</div>`;
  };
  const row = p => {
    const { d, t } = status(p), a = actsHtml(p), late = d !== null && d <= 0 ? 'late' : '';
    return `<div class="prow"><button class="open" data-action="open" data-id="${p.id}">${thumb(p,'thumb')}<div class="t"><div class="n">${esc(p.name)}</div><div class="s">${signsHtml(p)}<span>${esc(p.species || p.location || '')}</span></div>${a && t ? `<div class="due ${late}">${t}</div>` : ''}</div>${!a ? `<div class="due ${late}">${t}</div>` : ''}</button>${a ? `<div class="acts">${a}</div>` : ''}</div>`;
  };
  const pic = p => { const { d } = status(p), a = actsHtml(p); return `<div class="pic ${d !== null && d <= 0 ? 'late' : ''}"><button class="open" data-action="open" data-id="${p.id}" aria-label="${esc(p.name)}" title="${esc(p.name)}">${thumb(p,'ph')}${signsHtml(p)}</button>${a ? `<div class="acts">${a}</div>` : ''}</div>`; };
  const box = ps => view === 'list' ? `<div class="plist">${ps.map(row).join('')}</div>` : view === 'pics' ? `<div class="pics">${ps.map(pic).join('')}</div>` : `<div class="grid">${ps.map(card).join('')}</div>`;
  const grouped = !state.site && state.sites.length > 1;
  return grouped ? state.sites.map(s => { const ps = shown.filter(p => p.siteId === s.id); return ps.length ? `<div class="sitegroup"><h3>${esc(s.name)}</h3>${box(ps)}</div>` : ''; }).join('') : box(shown);
}
document.addEventListener('input', e => { if (e.target.id === 'plantQ'){ plantQuery = e.target.value; $('#plantList').innerHTML = plantListHtml(); } });

// Ferienmodus, Daten, Sprache usw. liegen in den Einstellungen (Zahnrad oben rechts)
function footHtml(){
  return canInstall() ? `<div class="foot"><button data-action="install">${tr('foot_install')}</button></div>` : '';
}

/* ---------- Detailansicht ---------- */
// Pflegetipps aus CARE: über die Art, sonst über einen genau passenden Namen
// Pflegeregel einer Pflanze: Art/Name aus CARE, sonst Familie, sonst Grundregeln (src sagt, woher)
const careOf = p => (p.species && careFor(p.species)) || CARE.find(x => [...Object.values(x.names), ...x.syn].some(n => norm(n) === norm(p.name))) || null;
function careRule(p){
  const c = careOf(p);
  if (c) return { light: c.light, wat: c.wat, fert: c.fert, src: 'care' };
  const [light, wat, fert] = (p.family && CARE_FAMILY[p.family]) || CARE_GENERAL;
  return { light, wat, fert, src: p.family && CARE_FAMILY[p.family] ? 'family' : 'general' };
}
function careHtml(p){
  const c = careRule(p);
  let note = c.src === 'family' ? tr('care_family', { family: esc(p.family) }) : c.src === 'general' ? tr(p.species ? 'care_general' : 'care_none') : '';
  if (c.src === 'general') lookupFamily(p);
  if (note) note = `<p class="hint">${note}</p>`;
  return `<section class="care"><h2>${tr('h_care')} ${signsHtml(p)}</h2>${note}<dl class="facts">
    <dt>${tr('d_light')}</dt><dd>${tr('light_' + c.light)}</dd>
    <dt>${tr('d_waterhow')}</dt><dd>${tr('wat_' + c.wat)}</dd>
    <dt>${tr('d_fert')}</dt><dd>${tr('fert_' + c.fert)}</dd>
    <dt>${tr('d_mist')}</dt><dd>${tr(mistFor(careOf(p)) || +p.mistEvery ? 'mist_yes' : mistNever(careOf(p)) ? 'mist_no' : 'mist_gen')}</dd>
    <dt>${tr('d_repot')}</dt><dd>${tr('rp_signs')} ${tr('rp_how')}${c.fert === 'cactus' || c.fert === 'orchid' ? ' ' + tr('rp_' + c.fert) : ''}</dd></dl><p class="hint">${tr('care_season')}</p></section>`;
}
// Familie einer Art bei GBIF nachschlagen (frei, ohne Schlüssel), damit es Tipps nach Familie gibt. Einmal pro Art und Sitzung.
const familyAsked = new Set();
async function lookupFamily(p){
  const sp = (p.species || '').trim();
  if (!sp || p.family || familyAsked.has(sp) || !navigator.onLine) return;
  familyAsked.add(sp);
  try {
    const r = await fetch('https://api.gbif.org/v1/species/match?kingdom=Plantae&name=' + encodeURIComponent(sp));
    const fam = r.ok ? (await r.json()).family : null;
    const cur = getP(p.id);
    if (fam && cur && !cur.family && (cur.species || '').trim() === sp){ cur.family = fam; save(); if ($('#detailDlg').open && detailId === cur.id) renderDetail(); }
  } catch(e) {}
}
function renderDetail(){
  const p = getP(detailId); if (!p){ $('#detailDlg').close(); return; }
  const dw = due(p,'water'), df = due(p,'feed');
  const fmt = iso => { const d = new Date(iso); return d.toLocaleDateString(loc(),{ day:'numeric', month:'short', year: d.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined }) + ', ' + d.toLocaleTimeString(loc(),{ hour:'2-digit', minute:'2-digit' }); };
  const rhythm = (dd, every, t) => dd === null ? (isPaused(p) && every ? tr('paused_until', { date: pauseDate(p) }) : t === 'feed' && every && feedRest(p, new Date()) ? tr(p.outdoor && p.inNow ? 'feed_quarters' : 'feed_rest') : tr('noReminder')) : `${tr('every', { n: every })}, ${dd < 0 ? `<span class="late">${dueText(dd)}</span>` : tr('nextWhen', { when: dueText(dd) })}`;
  const noteOf = l => l.type === 'check' && l.for ? tr('check_' + l.for, { when: whenText(l.days) })
    : l.type === 'repot' && l.how && l.how.length ? [l.how.map(k => tr('rp_' + k)).join(' · '), l.note].filter(Boolean).join('. ') : l.note;
  const log = [...p.log].sort((a,b) => b.date.localeCompare(a.date));
  $('#detail').innerHTML = `
    <div class="sheethead"><h2>${esc(p.name)}</h2><button class="x" data-action="close" aria-label="${tr('close')}">×</button></div>
    ${thumb(p,'hero')}
    <dl class="facts">
      ${p.species ? `<dt>${tr('d_species')}</dt><dd>${esc(p.species)}</dd>` : ''}
      ${state.sites.length > 1 ? `<dt>${tr('d_site')}</dt><dd>${esc(siteName(p.siteId))}</dd>` : ''}${p.location ? `<dt>${tr('d_place')}</dt><dd>${esc(p.location)}</dd>` : ''}
      <dt>${verb('water')}</dt><dd>${rhythm(dw, p.outdoor && p.inNow && p.winter === 'cool' ? 2 * p.waterEvery : p.waterEvery)}</dd>
      <dt>${verb('feed')}</dt><dd>${rhythm(df, isWinter(new Date()) && p.winterFeed === 'half' && !p.outdoor ? winterFeedEvery(+p.feedEvery) : p.feedEvery, 'feed')}</dd>
      ${+p.mistEvery ? `<dt>${tr('mist')}</dt><dd>${mistRhythm(p)}</dd>` : ''}
      <dt>${tr('d_repot')}</dt><dd>${repotRhythm(p)}</dd>
    </dl>
    ${p.notes ? `<div class="notes">${esc(p.notes)}</div>` : ''}
    ${isPaused(p) ? `<div class="pausebox"><span>${tr('paused_box', { date: pauseDate(p) })}</span><button data-action="unpause" data-id="${p.id}">${tr('pause_end')}</button></div>` : ''}
    <div class="detlinks"><button class="linkbtn" data-action="edit" data-id="${p.id}">${tr('edit')}</button>${isPaused(p) || !(+p.waterEvery || +p.feedEvery) ? '' : `<button class="linkbtn" data-action="pause" data-id="${p.id}">${tr('pause_btn')}</button>`}</div>
    ${careHtml(p)}
    ${outDetailHtml(p)}
    <div class="actions">
      ${['water', 'feed', ...(+p.mistEvery ? ['mist'] : []), 'repot'].map(t => { const on = !!loggedToday(p, t); return `<button class="act ${t === 'repot' ? '' : t} ${on ? 'on' : ''}" data-action="${on ? 'unlog' : t === 'repot' ? 'repot' : 'log'}" data-type="${t}" data-id="${p.id}" aria-pressed="${on}">${typeLabel(t)}<small>${tr(on ? 'doneToday' : 'logNow')}</small></button>`; }).join('')}
      <label class="act" for="diaryIn">${typeLabel('photo')}<small>${tr('photoSub')}</small></label>
    </div>
    <div class="noteadd"><input id="noteIn" placeholder="${esc(tr('notePh'))}"><button data-action="note" data-id="${p.id}">${tr('noteBtn')}</button></div>
    <section><h2>${tr('h_log')}</h2>
      ${log.length ? `<ul class="log">${log.map(l => { const note = noteOf(l); return `<li><span class="dot" style="background:${TYPE_COLORS[l.type]}"></span><div><div class="n">${typeLabel(l.type)}</div>${note ? `<div>${esc(note)}</div>` : ''}${l.img ? `<img class="lphoto" src="${l.img}" alt="${esc(tr('photoOf', { date: fmt(l.date) }))}">${p.photo === l.img ? `<div class="s">${tr('coverNow')}</div>` : `<button class="linkbtn" data-action="cover" data-id="${p.id}" data-lid="${l.id}">${tr('coverSet')}</button>`}` : ''}<div class="when">${fmt(l.date)}</div></div></li>`; }).join('')}</ul>` : `<div class="calm">${tr('noEntries')}</div>`}
    </section>`;
}

/* ---------- Abzeichen ---------- */
const cnt = t => state.plants.reduce((n, p) => n + p.log.filter(l => l.type === t).length, 0);
const bestStreak = () => Math.max(game().best || 0, game().streak);
const BADGES = [
  { id:'p1',  e:'p1', v:() => state.plants.length, goal:1 },
  { id:'p5',  e:'p5', v:() => state.plants.length, goal:5 },
  { id:'p15', e:'p15', v:() => state.plants.length, goal:15 },
  { id:'w25', e:'w25', v:() => cnt('water'), goal:25 },
  { id:'f10', e:'f10', v:() => cnt('feed'), goal:10 },
  { id:'r1',  e:'r1', v:() => cnt('repot'), goal:1 },
  { id:'n5',  e:'n5', v:() => cnt('note'), goal:5 },
  { id:'ph3', e:'ph3', v:() => state.plants.filter(p => p.photo).length, goal:3 },
  { id:'s7',  e:'flame', v:bestStreak, goal:7 },
  { id:'s30', e:'s30', v:bestStreak, goal:30 }
];
function checkBadges(quiet){
  const g = game(); g.badges = g.badges || [];
  const fresh = BADGES.filter(b => b.v() >= b.goal && !g.badges.includes(b.id));
  if (!fresh.length) return false;
  fresh.forEach(b => g.badges.push(b.id)); save(); render();
  if (quiet) return false;
  celebrate('badge', fresh[0]); return true;
}
function badgesHtml(){
  const got = game().badges || [];
  return `<div class="badges">${BADGES.map(b => { const on = got.includes(b.id), v = Math.min(b.v(), b.goal), [n, d] = L().b[b.id];
    return `<div class="badge ${on ? '' : 'locked'}"><div class="be">${pix(b.e)}</div><div class="bn">${n}</div><div class="bp">${d}${on ? '' : `<br>${tr('of', { v, goal: b.goal })}`}</div></div>`; }).join('')}</div>`;
}

/* ---------- Woche & Tag ---------- */
// Aufgaben für Tag i (0 = heute, mit Überfälligem). Wiederholungen werden vorausgerechnet:
// Annahme, die Aufgabe wird am Fälligkeitstag erledigt, dann kommt sie alle n Tage wieder.
// Vergangener Tag: was erledigt wurde (Protokoll) und was fällig war, aber liegen blieb
function pastDay(i){
  const dt = dayDate(i), key = dkey(dt), vis = state.plants.filter(inView);
  const done = vis.flatMap(p => p.log.filter(l => dkey(l.date) === key && l.type !== 'check').map(l => ({ p, l }))).sort((a, b) => a.l.date.localeCompare(b.l.date));
  const missed = vis.flatMap(p => ['water', 'feed'].map(t => ({ p, t, d: dueOn(p, t, dt) }))).filter(x => x.d !== null && x.d <= 0);
  return { done, missed };
}
function dayItems(i){
  return state.plants.filter(inView).flatMap(p => ['water','feed','mist'].map(t => ({ p, t, d: due(p, t), every: +(t === 'water' ? p.waterEvery : t === 'feed' ? p.feedEvery : p.mistEvery) })))
    .filter(x => {
      if (x.d === null) return false;
      if (x.t === 'mist' && !isHeating(dayDate(i))) return false;
      if (i === 0) return x.d <= 0;
      const first = Math.max(x.d, 0);
      return i >= first && (i - first) % x.every === 0;
    });
}
const dayDate = i => { const d = new Date(); d.setDate(d.getDate() + i); return d; };
// Wochenvorschau: Tipp auf einen Tag zeigt die Aufgaben direkt darunter, nochmals tippen schliesst
const WEEK_DAYS = 28, WEEK_PAST = 14;   // vier Wochen voraus, zwei zurück; sieben sichtbar, waagrecht wischen
function weekHtml(){
  // höchstens 6 Punkte pro Tag, sonst 5 und «+n», damit die Felder gleich hoch bleiben
  const dotCap = a => a.length > 6 ? a.slice(0, 5).join('') + `<em>+${a.length - 5}</em>` : a.join('');
  const dots = i => {
    const DC = { feed: 'f', mist: 'm' };
    const ok = d => d.filter(x => ['water', 'feed', 'mist'].includes(x.l.type)).map(x => `<i class="ok ${DC[x.l.type] || ''}"></i>`);   // erledigt = hellgrün
    if (i > 0) return dotCap(dayItems(i).map(x => `<i class="${DC[x.t] || ''}"></i>`));
    if (i === 0) return dotCap([...ok(pastDay(0).done), ...dayItems(0).map(x => `<i class="${DC[x.t] || ''}"></i>`)]);
    const { done, missed } = pastDay(i);   // gefüllt = erledigt, Ring = liegen geblieben
    return dotCap([...ok(done), ...missed.map(() => '<i class="miss"></i>')]);
  };
  const week = `<div class="week">${Array.from({ length: WEEK_PAST + WEEK_DAYS }, (_, k) => k - WEEK_PAST).map(i => { const dt = dayDate(i);
    return `<div class="wd ${i === 0 ? 'now' : ''} ${i < 0 ? 'past' : ''}" ${i === 0 ? `aria-current="date" title="${esc(tr('today'))}"` : ''}><b>${fmtDay(dt, { weekday:'short' })}</b><span class="num">${dt.getDate()}</span><span class="dots">${dots(i)}</span></div>`; }).join('')}</div>`;
  return week + `<div class="hint">${tr('weekHint')}</div>`;   // Details zu einem Tag gibt es nicht mehr: Fälliges steht in «Deine Pflanzen»
}

/* ---------- Erinnerungen einer Pflanze pausieren (pauseUntil = letzter Tag der Pause) ---------- */
const isPaused = p => !!p.pauseUntil && p.pauseUntil >= dkey(new Date());
const pauseDate = p => fmtDay(fromKey(p.pauseUntil), { day: 'numeric', month: 'long' });
function pauseSheet(id){
  const p = getP(id); if (!p) return;
  const until = n => dkey(dayDate(n));
  openCel(`<h2>${tr('pause_h', { name: esc(p.name) })}</h2><p>${tr('pause_p')}</p>
    <div class="snz">${[1, 2, 3].map(w => `<button class="act" data-action="pauseset" data-id="${id}" data-until="${until(w * 7)}">${w === 1 ? tr('pause_week1') : tr('pause_weeks', { n: w })}</button>`).join('')}</div>
    <label for="pauseIn" style="text-align:left">${tr('pause_until')}</label><input type="date" id="pauseIn" value="${until(14)}" min="${until(1)}">
    <button class="primary" data-action="pauseset" data-id="${id}">${tr('pause_save')}</button><button class="ghost" data-action="close" style="color:var(--muted)">${tr('cancel')}</button>`);
}

/* ---------- Umtopfen: im Frühling Topf prüfen, dann eintragen, was gemacht wurde ---------- */
const RP_HOW = ['pot', 'soil', 'roots', 'trim'];   // pot und soil schliessen sich aus
function repotSheet(id){
  const p = getP(id); if (!p) return;
  openCel(`<h2>${tr('rp_h', { name: esc(p.name) })}</h2><p>${tr('rp_p')}</p>
    <div class="chips rpopts">${RP_HOW.map(k => `<button type="button" class="chip" data-action="rphow" data-k="${k}" aria-pressed="false">${tr('rp_' + k)}</button>`).join('')}</div>
    <button class="primary" data-action="rpsave" data-id="${id}">${tr('rp_save')}</button>
    <button class="ghost rpok" data-action="rpok" data-id="${id}">${tr('rp_ok')}</button>
    <details class="rpsigns"><summary>${tr('rp_when')}</summary><p>${tr('rp_signs')} ${tr('rp_how')}</p></details>`);
}
function repotHtml(vis){
  const ps = vis.filter(repotDue); if (!ps.length) return '';
  const names = ps.map(p => `<button class="linkbtn" data-action="repot" data-id="${p.id}">${esc(p.name)}</button>`).join(', ');
  return `<div class="vac rpn"><span>${tr('rp_banner', { names })}</span></div>`;
}
function mistRhythm(p){
  const d = due(p, 'mist'), n = +p.mistEvery;
  if (isPaused(p)) return tr('paused_until', { date: pauseDate(p) });
  if (d === null) return `${tr('every', { n })}, ${tr(p.outdoor && !p.inNow ? 'mist_out' : 'mist_off')}`;
  return `${tr('every', { n })}, ${tr('nextWhen', { when: dueText(Math.max(0, d)) })}`;   // keine «seit n Tagen»: verpasstes Besprühen zählt nicht
}
function repotRhythm(p){
  const n = +p.repotYears, y = repotYear(p); if (!n || y === null) return tr('noReminder');
  const every = n === 1 ? tr('rp_every1') : tr('rp_every', { n });
  return repotDue(p) ? `${every}, <span class="late">${tr('rp_now')}</span>` : `${every}, ${tr('rp_next', { y: Math.max(y, new Date().getFullYear() + (new Date().getMonth() > 4 ? 1 : 0)) })}`;
}

/* ---------- Später, Ferien, Orte ---------- */
function snoozeSheet(id, t){
  const p = getP(id); if (!p) return;
  openCel(`<h2>${tr('snz_h_' + t, { name: esc(p.name) })}</h2><p>${tr('snz_p_' + t)}</p><div class="snz">${[1,2,3].map(n => `<button class="act" data-action="snz" data-id="${id}" data-type="${t}" data-n="${n}">${n === 1 ? tr('tomorrow') : tr('inDaysCap', { n })}</button>`).join('')}</div><button class="ghost" data-action="close" style="color:var(--muted)">${tr('cancel')}</button>`);
}
function vacSheet(){
  const g = game(), on = g.vacation && g.vacation.until >= dkey(new Date());
  const def = on ? g.vacation.until : dkey(dayDate(7));
  openCel(`<h2>${tr('foot_vac')}</h2><p>${tr('vac_p')}</p><label for="vacIn" style="text-align:left">${tr('vac_back')}</label><input type="date" id="vacIn" value="${def}" min="${dkey(new Date())}"><button class="primary" data-action="vacon">${on ? tr('vac_change') : tr('vac_start')}</button>${on ? `<button class="ghost" data-action="vacoff">${tr('vac_end')}</button>` : `<button class="ghost" data-action="close" style="color:var(--muted)">${tr('cancel')}</button>`}`);
}
function sitesBar(){
  const s = state.sites;
  return `<div class="sites">${s.length > 1 ? `<button class="chip ${state.site ? '' : 'on'}" data-action="site" data-sid="">${tr('allSites')}</button>` : ''}${s.map(x => `<button class="chip ${state.site === x.id || s.length === 1 ? 'on' : ''}" data-action="site" data-sid="${x.id}">${esc(x.name)}</button>`).join('')}<button class="chip" data-action="sites">${tr('addSite')}</button></div>`;
}
function siteSheet(){
  openCel(`<h2>${tr('sites_h')}</h2><p>${tr('sites_p')}</p><div class="siteman">${state.sites.map(s => { const n = state.plants.filter(p => p.siteId === s.id).length; return `<div class="siterow"><input class="sitename" data-sid="${s.id}" value="${esc(s.name)}" aria-label="${esc(tr('nameOf', { name: s.name }))}"><button class="del" data-action="sitedel" data-sid="${s.id}" ${n || state.sites.length === 1 ? 'disabled' : ''}>${tr('del')}</button></div><div class="sitegeo">${s.geo ? esc(tr('geo_label', { place: s.geo.name || `${s.geo.lat}, ${s.geo.lon}` })) : ''} <button class="linkbtn" data-action="geosearch" data-sid="${s.id}">${tr('geo_change')}</button></div>`; }).join('')}<label for="newSite">${tr('newSite')}</label><div class="siterow" style="margin-top:0"><input id="newSite" placeholder="${esc(tr('newSitePh'))}"><button data-action="siteadd">${tr('add')}</button></div></div><button class="primary" data-action="close">${tr('done')}</button>`);
}
$('#cel').addEventListener('change', e => {
  if (!e.target.classList.contains('sitename')) return;
  const s = state.sites.find(x => x.id === e.target.dataset.sid), v = e.target.value.trim();
  if (!s) return; if (!v){ e.target.value = s.name; return; }
  s.name = v; save(); render();
});

/* ---------- Beispielgarten ---------- */
/* Beispielgarten gibt es nicht mehr (Entscheid Rubén). Früher geladene Beispielpflanzen erkennt isDemo() am Fingerabdruck
   (Name aus I18N.*.demo.plants, Art aus DEMO_SPECIES, erfasst um :15:00.000) und bietet einmal an, sie zu entfernen. */
const DEMO_SPECIES = ['Monstera deliciosa', 'Ocimum basilicum', 'Citrus limon', 'Phalaenopsis', 'Epipremnum aureum', 'Aloe barbadensis', 'Echinocactus grusonii'];
const DEMO_NAMES = new Set(Object.values(I18N).flatMap(x => (x.demo && x.demo.plants) || []));
const isDemo = p => DEMO_SPECIES.includes(p.species) && DEMO_NAMES.has(p.name) && /:15:00\.000Z$/.test(p.created || '');
function demoHtml(){
  const ds = state.plants.filter(isDemo);
  let keep = false; try { keep = localStorage.getItem('ileafyou.demoKeep') === '1'; } catch(e) {}
  if (!ds.length || keep) return '';
  return `<div class="vac nudge"><span>${tr('demo_found', { n: ds.length, names: esc(ds.map(p => p.name).join(', ')) })}</span><span class="nbtn"><button data-action="demodel">${tr('demo_del')}</button><button data-action="demokeep" class="later">${tr('demo_keep')}</button></span></div>`;
}
function demoDelete(){
  const ds = state.plants.filter(isDemo), ids = new Set(ds.map(p => p.id));
  state.plants = state.plants.filter(p => !ids.has(p.id));
  (state.deleted ||= []).push(...ds.map(p => ({ id: p.id, at: Date.now() })));
  save(); render(); toast(tr('demo_removed', { n: ds.length }));
}

/* ---------- Pflege eintragen ---------- */
function logAction(id, type, note, extra){
  const p = getP(id); if (!p) return;
  const g = game(), today = dkey(new Date()), openBefore = openTasks();
  const already = p.log.some(l => l.type === type && l.xp > 0 && dkey(l.date) === today);
  let pts = 0, why = '';
  if (type === 'water' || type === 'feed'){
    const d = due(p, type);
    if (d === null) pts = 3; else if (d < 0){ pts = 5; why = 'why_late'; } else if (d <= 1){ pts = 10; why = 'why_ontime'; } else { pts = 2; why = 'why_early'; }
  } else pts = type === 'repot' ? 5 : type === 'photo' ? 3 : 2;
  if (already){ pts = 0; why = ''; }
  const entry = { id: uid(), type, date: new Date().toISOString(), note: note || '', xp: pts, ...(extra || {}) };
  p.log.push(entry);
  let bonus = 0;
  if (openBefore > 0 && openTasks() === 0 && g.dayDone !== today){ bonus = 15; g.dayDone = today; entry.xp += bonus; entry.bonus = true; }
  g.xp += entry.xp; save(); refresh();
  toast(`${p.name}: ${typeLabel(type)}${pts ? ` +${pts}${why ? ' (' + tr(why) + ')' : ''}` : ''}`, () => {
    p.log = p.log.filter(l => l.id !== entry.id); g.xp = Math.max(0, g.xp - entry.xp); if (entry.bonus) g.dayDone = null;
    checkLevel(true); save(); refresh();
  });
  if (!checkLevel() && !checkBadges() && bonus) celebrate('day');
}
// Heute schon eingetragen? Gibt den letzten Eintrag des Typs von heute zurück.
function loggedToday(p, type){
  const today = dkey(new Date());
  return p.log.filter(l => l.type === type && dkey(l.date) === today).sort((a, b) => b.date.localeCompare(a.date))[0] || null;
}
// Versehentlich eingetragen: Eintrag von heute samt Punkten (und Tagesbonus) zurücknehmen
function unlogToday(id, type){
  const p = getP(id), entry = p && loggedToday(p, type); if (!entry) return;
  const g = game();
  p.log = p.log.filter(l => l.id !== entry.id);
  g.xp = Math.max(0, g.xp - (entry.xp || 0)); if (entry.bonus) g.dayDone = null;
  checkLevel(true); save(); refresh();
  toast(tr('unlogged', { name: p.name, what: typeLabel(type) }));
}
function refresh(){ render(); if ($('#detailDlg').open) renderDetail(); }

function toast(msg, undo){
  $('#toastMsg').textContent = msg; undoFn = undo || null; $('#toastUndo').hidden = !undo;
  $('#toast').classList.add('show'); clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 4500);
}
$('#toastUndo').addEventListener('click', () => { if (undoFn) undoFn(); undoFn = null; $('#toast').classList.remove('show'); });

/* ---------- Formular ---------- */
function setPhoto(src){
  const b = $('#photoBox'); pendingPhoto = src;
  $('#identifyBtn').hidden = !src || BUILD !== 'pwa'; $('#idResults').innerHTML = '';
  b.style.backgroundImage = src ? `url("${src}")` : ''; b.classList.toggle('has', !!src);
  b.textContent = src ? tr('photo_change') : tr('photo_take');
}
function openForm(id){
  editingId = id || null; const p = id ? getP(id) : null;
  $('#formTitle').textContent = p ? tr('form_edit') : tr('form_new');
  $('#fName').value = p?.name || ''; $('#fSpecies').value = p?.species || ''; $('#fLoc').value = p?.location || '';
  $('#fSite').innerHTML = state.sites.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join('');
  $('#fSite').value = p?.siteId || state.site || state.sites[0].id;
  $('#fWater').value = p ? p.waterEvery : 7; $('#fFeed').value = p ? p.feedEvery : 30; $('#fNotes').value = p?.notes || '';
  pendingIcon = p?.icon || 'generic'; pendingFamily = p?.family || null; renderIconPick();
  setPhoto(p?.photo || null); $('#formDelete').hidden = !p;
  $('#careSug').innerHTML = ''; $('#careHint').hidden = true; $('#dbSug').hidden = true; outForm(p);
  $('#fWinterFeed').innerHTML = ['rest', 'half', 'normal'].map(v => `<option value="${v}">${tr('wf_' + v)}</option>`).join('');
  $('#fWinterFeed').value = p?.winterFeed || 'rest';
  $('#fRepot').value = p ? (p.repotYears ?? 2) : 2;
  $('#fMist').value = p ? (p.mistEvery ?? 0) : 0;
  if ($('#detailDlg').open) $('#detailDlg').close();
  $('#formDlg').showModal(); toTop('#formDlg');
}
// Dialoge starten immer oben, nicht dort, wo zuletzt gescrollt wurde
function toTop(sel){ const d = $(sel); d.scrollTop = 0; d.querySelectorAll('.sheet').forEach(e => e.scrollTop = 0); }
function renderIconPick(){
  $('#iconPick').innerHTML = KIND_KEYS.map(k => `<button type="button" class="ik ${k === pendingIcon ? 'on' : ''}" data-icon="${k}" aria-pressed="${k === pendingIcon}" aria-label="${esc(L().kinds[k])}" title="${esc(L().kinds[k])}">${pixGrid(KINDS[k])}</button>`).join('');
}
$('#iconPick').addEventListener('click', e => { const b = e.target.closest('[data-icon]'); if (!b) return; pendingIcon = b.dataset.icon; renderIconPick(); });
function shrink(file){
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => { const img = new Image(); img.onload = () => {
      const s = Math.min(1, 640 / Math.max(img.width, img.height)); const c = document.createElement('canvas');
      c.width = Math.round(img.width*s); c.height = Math.round(img.height*s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .72));
    }; img.onerror = rej; img.src = r.result; };
    r.onerror = rej; r.readAsDataURL(file);
  });
}
$('#photoIn').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  try { setPhoto(await shrink(f)); } catch { toast(tr('badImage')); }
  e.target.value = '';
});
$('#diaryIn').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !detailId) return;
  try { const img = await shrink(f); const p = getP(detailId); if (p && !p.photo) p.photo = img; logAction(detailId, 'photo', '', { img }); }
  catch { toast(tr('badImage')); }
});
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#fName').value.trim(); if (!name){ $('#fName').focus(); return; }
  const data = { name, species: $('#fSpecies').value.trim(), location: $('#fLoc').value.trim(), siteId: $('#fSite').value,
    waterEvery: Math.max(0, parseInt($('#fWater').value) || 0), feedEvery: Math.max(0, parseInt($('#fFeed').value) || 0),
    notes: $('#fNotes').value.trim(), photo: pendingPhoto, icon: pendingIcon, family: pendingFamily || undefined, winterFeed: $('#fWinterFeed').value, ...outData() };
  data.mistEvery = Math.min(30, Math.max(0, parseInt($('#fMist').value) || 0));
  data.repotYears = data.outdoor && data.winter === 'annual' ? 0 : Math.min(5, Math.max(0, parseInt($('#fRepot').value) || 0));
  if (editingId) Object.assign(getP(editingId), data);
  else state.plants.push({ id: uid(), created: new Date().toISOString(), log: [], ...data });
  save(); $('#formDlg').close(); render(); toast(editingId ? tr('saved') : tr('added', { name })); checkBadges();
});
$('#formDelete').addEventListener('click', () => {
  const p = getP(editingId); if (!p) return;
  ask(tr('del_ask', { name: p.name }), tr('del'), () => {
    state.plants = state.plants.filter(x => x.id !== editingId); (state.deleted ||= []).push({ id: editingId, at: Date.now() }); save(); $('#formDlg').close(); render(); toast(tr('deleted', { name: p.name }));
  });
});
function ask(txt, ok, fn){
  $('#askTxt').textContent = txt; $('#askOk').textContent = ok;
  $('#askOk').onclick = () => { $('#askDlg').close(); fn(); };
  $('#askDlg').showModal();
}

/* ---------- Pflanzenerkennung über api/identify.php (nur PWA-Build) ---------- */
async function identify(){
  if (!pendingPhoto) return;
  const btn = $('#identifyBtn'), out = $('#idResults');
  btn.disabled = true; btn.textContent = tr('f_identifying'); out.innerHTML = '';
  try {
    const blob = await (await fetch(pendingPhoto)).blob();
    const fd = new FormData(); fd.append('image', blob, 'plant.jpg'); fd.append('lang', lang());
    const r = await fetch('api/identify.php', { method: 'POST', body: fd });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || tr('id_status', { n: r.status }));
    const res = (j.results || []).slice(0, 3);
    out.innerHTML = res.length
      ? res.map(x => `<button type="button" class="chip" data-sci="${esc(x.scientific)}" data-common="${esc(x.common || '')}" data-family="${esc(x.family || '')}">${esc(x.common || x.scientific)} <small>${Math.round(x.score * 100)} %</small></button>`).join('')
      : `<span class="hint">${tr('id_none')}</span>`;
  } catch (e) {
    out.innerHTML = `<span class="hint">${esc(tr('id_fail', { msg: e.message }))}</span>`;
  } finally {
    btn.disabled = false; btn.textContent = tr('f_identify');
  }
}
$('#identifyBtn').addEventListener('click', identify);
$('#idResults').addEventListener('click', e => {
  const c = e.target.closest('[data-sci]'); if (!c) return;
  $('#fSpecies').value = c.dataset.sci; pendingFamily = c.dataset.family || null; outPrefill(true);
  if (!$('#fName').value.trim()) $('#fName').value = c.dataset.common || c.dataset.sci;
  $('#idResults').innerHTML = '';
  const care = careFor(c.dataset.sci); if (care) applyCare(care, false);
});

/* ---------- Pflegevorschläge aus CARE (js/care.js) ---------- */
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// Wissenschaftlicher Name (z. B. aus der Erkennung): zuerst Art, sonst Gattung
function careFor(sci){
  const w = norm(sci).replace(/\s+x\s+|\s*×\s*/g, ' ').split(/\s+/), sp = w.slice(0, 2).join(' '), genus = w[0];
  const all = c => [c.sci, ...c.syn].map(x => norm(x).replace(/\s*×\s*/g, ' '));
  return CARE.find(c => all(c).includes(sp)) || CARE.find(c => all(c).includes(genus))
    || CARE.find(c => all(c).some(x => x.split(' ')[0] === genus)) || null;   // andere Art derselben Gattung
}
// Freitext (Name oder Art): Treffer in allen Sprachen, Anfang vor Mitte, aktuelle Sprache zuerst
function careSearch(q){
  q = norm(q); if (q.length < 3) return [];
  const score = c => {
    const own = norm(c.names[lang()]), rest = [c.sci, ...c.syn, ...Object.values(c.names)].map(norm);
    if (own.startsWith(q)) return 0; if (rest.some(x => x.startsWith(q))) return 1;
    if (own.includes(q)) return 2; if (rest.some(x => x.includes(q))) return 3; return 9;
  };
  return CARE.map(c => [score(c), c]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]);
}
function showCareSug(e){
  const hits = careSearch(e.target.value), sp = norm($('#fSpecies').value);
  $('#careSug').innerHTML = hits.filter(c => norm(c.sci) !== sp).map(c => `<button type="button" class="chip" data-care="${esc(c.sci)}">${esc(c.names[lang()])} <small>${esc(c.sci)}</small></button>`).join('');
}
function applyCare(c, setName){
  $('#fSpecies').value = c.sci;
  // Namensfeld ergänzen, wenn leer oder nur ein Suchbegriff für diese Pflanze («Fenster» → «Fensterblatt»)
  const n = norm($('#fName').value);
  if (setName && (!n || [c.sci, ...c.syn, ...Object.values(c.names)].some(x => norm(x).includes(n)))){
    // Den Namen nehmen, den man getippt hat (z. B. «Ohrwaschel» → «Ohrwaschelkaktus»), sonst den üblichen der Sprache
    const own = n && c.syn.find(x => /[a-zäöü]/.test(x) && x[0] === x[0].toUpperCase() && !x.includes(' ') && norm(x).startsWith(n) && !norm(c.sci).startsWith(n));
    $('#fName').value = own || c.names[lang()];
  }
  $('#fWater').value = c.water; $('#fFeed').value = c.feed;
  if (pendingIcon === 'generic' && c.icon !== 'generic'){ pendingIcon = c.icon; renderIconPick(); }
  $('#careSug').innerHTML = ''; outPrefill(true); $('#fWinterFeed').value = winterFeedDefault(c.sci); $('#fRepot').value = repotFor(c); $('#fMist').value = mistFor(c);
  const h = $('#careHint'); h.hidden = false;
  h.textContent = tr('care_hint', { name: c.names[lang()], w: c.water, feed: c.feed ? tr('care_feedN', { n: c.feed }) : tr('care_feed0') });
}
// Auch im Namensfeld (deutscher Name) in der Datenbank suchen, solange noch keine Art eingetragen ist
$('#fName').addEventListener('input', e => { showCareSug(e); if (!$('#fSpecies').value.trim()) dbSearchSoon(e.target.value, true); });
$('#fSpecies').addEventListener('input', e => { pendingFamily = null; showCareSug(e); dbSearchSoon(e.target.value); });   // Art von Hand geändert: Familie passt evtl. nicht mehr

/* ---------- Art in der Datenbank suchen (GBIF, frei, ohne Schlüssel), z. B. wenn die Foto-Erkennung danebenlag ---------- */
const GBIF_LANG = { de: 'deu', en: 'eng', es: 'spa', fr: 'fra' };
let dbTimer = null, dbSeq = 0;
function dbSearchSoon(q, quiet){
  clearTimeout(dbTimer); q = q.trim();
  if (q.length < 3 || BUILD !== 'pwa'){ $('#dbSug').hidden = true; return; }
  dbTimer = setTimeout(() => dbSearch(q, quiet), 450);
}
// quiet: aus dem Namensfeld, dort nur Treffer zeigen (eigene Namen wie «Mein Bäumchen» finden nichts)
const GBIF = 'https://api.gbif.org/v1/species/';
async function gbifSearch(q){
  const res = (await (await fetch(GBIF + 'search?highertaxonKey=6&datasetKey=d7dddbf4-2cf0-4f39-9b2a-bb099caae36c&limit=20&q=' + encodeURIComponent(q))).json()).results || [];
  const out = [], seen = new Set();
  for (const x of res){
    const sci = (x.taxonomicStatus === 'ACCEPTED' ? x.canonicalName : (x.accepted || '').replace(/\s+\(?[A-Z][^]*$/, '')) || x.canonicalName;
    if (!sci || !x.family || !['SPECIES', 'GENUS', 'VARIETY', 'SUBSPECIES'].includes(x.rank) || seen.has(sci)) continue;
    seen.add(sci);
    const v = (x.vernacularNames || []).find(n => n.language === GBIF_LANG[lang()]);
    out.push({ sci, family: x.family, common: v ? v.vernacularName : '' });
  }
  return out;
}
// Wikidata kennt viele Volksnamen (Label und Aliasse); botanischer Name aus P225, Familie und «ist eine Pflanze» über GBIF
async function wikiSearch(q){
  const W = 'https://www.wikidata.org/w/api.php?format=json&origin=*&';
  const s = (await (await fetch(`${W}action=wbsearchentities&type=item&limit=7&language=${lang()}&uselang=${lang()}&search=${encodeURIComponent(q)}`)).json()).search || [];
  if (!s.length) return [];
  const ents = (await (await fetch(`${W}action=wbgetentities&props=claims|labels&languages=${lang()}&ids=${s.map(x => x.id).join('|')}`)).json()).entities || {};
  const taxa = s.map(x => ents[x.id]).filter(e => e && e.claims && e.claims.P225).map(e => ({ sci: e.claims.P225[0].mainsnak.datavalue.value, label: (e.labels && e.labels[lang()] || {}).value || '' }));
  const checked = await Promise.all(taxa.map(async t => {
    const m = await (await fetch(GBIF + 'match?kingdom=Plantae&name=' + encodeURIComponent(t.sci))).json();
    if (m.kingdom !== 'Plantae' || !m.family) return null;
    return { sci: m.canonicalName || t.sci, family: m.family, common: t.label && norm(t.label) !== norm(t.sci) ? t.label : '' };
  }));
  return checked.filter(Boolean);
}
async function dbSearch(q, quiet){
  const seq = ++dbSeq, box = $('#dbSug');
  if (!quiet){ box.hidden = false; box.innerHTML = `<div class="hint">${tr('db_searching')}</div>`; }
  try {
    const [g, w] = await Promise.all([gbifSearch(q).catch(() => null), wikiSearch(q).catch(() => null)]);
    if (seq !== dbSeq) return;   // inzwischen weitergetippt
    if (!g && !w) throw new Error('net');
    // Wikidata zuerst: kennt mehr Volksnamen; doppelte Arten nur einmal
    const seen = new Set(), hits = [];
    for (const h of [...(w || []), ...(g || [])]) if (!seen.has(h.sci)){ seen.add(h.sci); hits.push(h); }
    hits.length = Math.min(hits.length, 6);
    if (quiet && !hits.length){ box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = hits.length
      ? `<div class="hint">${tr('db_hint')}</div><div class="chips">${hits.map(h => `<button type="button" class="chip" data-dbsci="${esc(h.sci)}" data-dbfam="${esc(h.family)}">${esc(h.common || h.sci)} <small>${h.common ? esc(h.sci) + ', ' : ''}${esc(h.family)}</small></button>`).join('')}</div>`
      : `<div class="hint">${tr('db_none')}</div>`;
  } catch(e){ if (seq === dbSeq && !quiet){ box.hidden = false; box.innerHTML = `<div class="hint">${tr('db_fail')}</div>`; } }
}
$('#dbSug').addEventListener('click', e => {
  const b = e.target.closest('[data-dbsci]'); if (!b) return;
  clearTimeout(dbTimer); dbSeq++;
  $('#fSpecies').value = b.dataset.dbsci; pendingFamily = b.dataset.dbfam; $('#dbSug').hidden = true; $('#careSug').innerHTML = '';
  const c = careFor(b.dataset.dbsci);
  if (c) applyCare(c, false);   // in der eigenen Liste: Rhythmus, Symbol und Kälte-Werte übernehmen
  else { outPrefill(true); const h = $('#careHint'); h.hidden = false; h.textContent = tr('db_family', { family: pendingFamily }); }
});
$('#careSug').addEventListener('click', e => { const c = e.target.closest('[data-care]'); if (c) applyCare(CARE.find(x => x.sci === c.dataset.care), true); });

/* ---------- Ereignisse ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-action]'); if (!b) return;
  const { action, id, type } = b.dataset;
  if (action === 'new') openForm();
  else if (action === 'edit') openForm(id);
  else if (action === 'open'){ detailId = id; renderDetail(); $('#detailDlg').showModal(); toTop('#detailDlg'); }
  else if (action === 'log') logAction(id, type);
  else if (action === 'unlog') unlogToday(id, type);
  else if (action === 'view'){ try { localStorage.setItem('ileafyou.view', b.dataset.view); } catch(e) {} render(); }
  else if (action === 'pause') pauseSheet(id);
  else if (action === 'pauseset'){ const p = getP(id), v = b.dataset.until || $('#pauseIn').value; if (!p || !v){ $('#pauseIn')?.focus(); return; } p.pauseUntil = v; save(); $('#celDlg').close(); refresh(); toast(tr('pause_set', { name: p.name, date: pauseDate(p) })); }
  else if (action === 'unpause'){ const p = getP(id); if (p){ delete p.pauseUntil; save(); refresh(); toast(tr('pause_off', { name: p.name })); } }
  else if (action === 'note'){ const v = $('#noteIn').value.trim(); if (!v){ $('#noteIn').focus(); return; } logAction(id, 'note', v); }
  else if (action === 'rules') celebrate('rules');
  else if (action === 'later') snoozeSheet(id, type);
  else if (action === 'snz1') snoozeOne(id, type);
  else if (action === 'harvest') harvestSheet();
  else if (action === 'sow') sow(b.dataset.kind);
  else if (action === 'repot') repotSheet(id);
  else if (action === 'rphow'){
    const on = !b.classList.contains('on'), k = b.dataset.k;
    if (on && (k === 'pot' || k === 'soil')) b.parentNode.querySelectorAll(`[data-k="${k === 'pot' ? 'soil' : 'pot'}"]`).forEach(x => { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  }
  else if (action === 'rpsave'){
    const how = [...document.querySelectorAll('#cel .rpopts .chip.on')].map(x => x.dataset.k);
    if (!how.length){ toast(tr('rp_pick')); return; }
    $('#celDlg').close(); logAction(id, 'repot', '', { how });
  }
  else if (action === 'rpok'){ $('#celDlg').close(); logAction(id, 'check', '', { for: 'repot' }); }
  else if (action === 'snz'){ $('#celDlg').close(); logAction(id, 'check', '', { for: type, days: +b.dataset.n }); }
  else if (action === 'site'){ state.site = b.dataset.sid || null; roomFilter = null; save(); render(); }
  else if (action === 'sites') siteSheet();
  else if (action === 'siteadd'){ const v = $('#newSite').value.trim(); if (!v){ $('#newSite').focus(); return; } state.sites.push({ id: uid(), name: v }); save(); render(); siteSheet(); toast(tr('siteAdded', { name: v })); }
  else if (action === 'sitedel'){ const sid = b.dataset.sid; if (state.plants.some(p => p.siteId === sid) || state.sites.length === 1) return; state.sites = state.sites.filter(x => x.id !== sid); if (state.site === sid) state.site = null; save(); render(); siteSheet(); }
  else if (action === 'room'){ roomFilter = b.dataset.room || null; render(); }
  else if (action === 'duefilter'){ dueFilter = dueFilter === type ? null : type; render(); $('#plantList')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  else if (action === 'vac') vacSheet();
  else if (action === 'vacon'){ const v = $('#vacIn').value; if (!v){ $('#vacIn').focus(); return; } game().vacation = { until: v }; save(); $('#celDlg').close(); render(); toast(tr('vac_on', { date: fmtDay(fromKey(v), { day:'numeric', month:'long' }) })); }
  else if (action === 'vacoff'){ delete game().vacation; save(); $('#celDlg').close(); render(); toast(tr('vac_off')); }
  else if (action === 'cover'){ const p = getP(id), l = p && p.log.find(x => x.id === b.dataset.lid); if (l){ p.photo = l.img; save(); refresh(); toast(tr('cover_done')); } }
  else if (action === 'demodel') demoDelete();
  else if (action === 'demokeep'){ try { localStorage.setItem('ileafyou.demoKeep', '1'); } catch(e) {} render(); }
  else if (action === 'reset') ask(tr('reset_ask'), tr('del'), () => { state = { lang: state.lang, plants: [] }; migrateSites(); game(); save(); replaced(); render(); toast(tr('reset_done')); });
  else if (action === 'install') install();
  else if (action === 'insthide'){ try { localStorage.setItem('ileafyou.instHint', 'off'); } catch(e) {} instHint(); }
  else if (action === 'settings') openSettings();
  else if (action === 'export') exportData();
  else if (action === 'import') $('#importIn').click();
  else if (action === 'close') b.closest('dialog').close();
});
document.addEventListener('change', e => {
  if (e.target.id !== 'langSel') return;
  state.lang = e.target.value; save(); applyStatic(); refresh(); if ($('#setDlg').open) renderSettings();
});
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'noteIn'){ e.preventDefault(); const p = e.target.nextElementSibling; p && p.click(); } });


/* ---------- PWA: Service Worker und Installation (nur eigener Server) ---------- */
if (BUILD === 'pwa' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
// Android/Chrome liefert einen Installationsdialog, iPhone braucht eine Anleitung (Teilen, Zum Home-Bildschirm)
function isStandalone(){ return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }
function isIOS(){ return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function canInstall(){ return BUILD === 'pwa' && !isStandalone() && (!!installEvt || isIOS()); }
async function install(){
  if (installEvt){
    installEvt.prompt();
    const { outcome } = await installEvt.userChoice; installEvt = null; render();
    if (outcome === 'accepted') toast(tr('inst_done'));
    return;
  }
  openCel(`<div class="big">${logoSvg()}</div><h2>${tr('inst_h')}</h2><p>${isIOS() ? tr('inst_ios') : tr('inst_other')}</p><button class="primary" data-action="close">${tr('btn_continue')}</button>`);
}
// Während der Anmeldung nicht render() (würde das Anmeldeformular ersetzen), nur den Hinweis oben auffrischen
const afterInstallChange = () => document.body.classList.contains('authing') ? instHint() : render();
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; afterInstallChange(); });
window.addEventListener('appinstalled', () => { installEvt = null; afterInstallChange(); });
/* Hinweis «als App aufs Handy» oben (auch auf der Anmeldeseite): nur auf Handys, nicht in der installierten App,
   Android nur wenn Chrome die Installation anbietet; × blendet ihn auf dem Gerät aus (localStorage ileafyou.instHint) */
function instHintOn(){
  if (BUILD !== 'pwa' || isStandalone()) return false;
  try { if (localStorage.getItem('ileafyou.instHint') === 'off') return false; } catch(e) {}
  return isIOS() || (/android/i.test(navigator.userAgent) && !!installEvt);
}
function instHint(){
  const el = $('#instHint'); if (!el) return;
  el.innerHTML = instHintOn() ? `<div class="vac nudge insthint">${logoSvg()}<span>${tr(isIOS() ? 'inst_bar_ios' : 'inst_bar')}</span><span class="nbtn">${isIOS() ? '' : `<button data-action="install">${tr('inst_bar_btn')}</button>`}<button data-action="insthide" class="later" aria-label="${esc(tr('close'))}">×</button></span></div>` : '';
}
