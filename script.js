/* =====================================================
   SETTINGS — folder ke naam aur kitni image/video hain
   Folders: selfi/  memory/  videos/   (sab small letters)
   ===================================================== */
const EXTS = ["png", "jpg", "jpeg", "webp"]; // png pehle try hoga
const AUTO_NEXT = true; // true = video khatam hote hi agli video apne aap upar slide ho jaaye, false = band

const range = (f, a, b) => Array.from({ length: b - a + 1 }, (_, i) => ({ f, n: a + i }));
function mixAll(...arrs) { // sab folders ki images baari baari se milao
  const out = [], max = Math.max(...arrs.map(a => a.length));
  for (let i = 0; i < max; i++) arrs.forEach(a => a[i] && out.push(a[i]));
  return out;
}

const selfi  = range("selfi", 1, 29);   // selfi/1.png ... 29.png
const memory = range("memory", 1, 14);  // memory/1.png ... 14.png
const vpics  = range("videos", 1, 4);   // videos/1.png ... 4.png (page 2 ka poster)

const PAGES = {
  selfie:   { poster: selfi.slice(0, 10), grid: selfi, preview: [1, 2] },
  videos:   { poster: vpics, reels: [1, 2, 3, 4, 5, 6, 7] },            // videos/1.mp4 ... 7.mp4
  memories: { poster: memory.slice(0, 6), grid: memory },
  mix:      { poster: mixAll(selfi.slice(0, 4), memory.slice(0, 3), vpics.slice(0, 3)),
              grid: mixAll(selfi.slice(0, 8), memory.slice(0, 8), vpics),
              reels: [1, 2, 3] }
};

// Shayari: "folder/number": "shayari"
const SHAYARI = {
  "selfi/2":  "हुस्न की तारीफ़ में क्या लिखूँ तेरे बारे में,\nचाँद भी ठहर जाए तुझे एक नज़र देखने के लिए",
  "selfi/5":  "चाँद भी शरमा जाए तुझे देखकर,\nतू जो मुस्कुराए तो सुबह हो जाए।",
  "selfi/8":  "चांदी सोना एक तरफ, तेरा होना एक तरफ,\n एक तरफ तेरी आंखें, जादू टोना एक तरफ।",
  "selfi/11": "तेरे बिना हर लम्हा अधूरा सा लगता है,\nतू पास हो तो हर पल पूरा सा लगता है।",
  "selfi/14": "हज़ारों चेहरों में बस तू ही खास है,\nमेरी हर दुआ में तेरा ही एहसास है।",
  "memory/3": "कुछ यादें वक़्त के साथ भी पुरानी नहीं होतीं,\nवो दिल में रहती हैं, कहानी बनकर।",
  "memory/9": "तेरा चेहरा कितना सुहाना लगता है,\nतेरे आगे चाँद पुराना लगता है"
};

/* =====================================================
   Neeche ka code samajhna zaroori nahi — bas chalne do
   ===================================================== */
const $ = id => document.getElementById(id);
const P = PAGES[document.body.dataset.page] || {};

// image load karo; png na mile to jpg/jpeg/webp try karo
function loadImage(img, f, n, onMissing) {
  let i = 0;
  img.onerror = () => {
    i++;
    if (i < EXTS.length) img.src = `${f}/${n}.${EXTS[i]}`;
    else onMissing();
  };
  img.src = `${f}/${n}.${EXTS[0]}`;
}

/* ---------- POSTER ---------- */
function buildPoster(list) {
  const box = $("poster");
  if (!box || !list) return;
  const track = document.createElement("div");
  track.className = "track";
  track.style.setProperty("--dur", list.length * 5 + "s"); // speed: 5 = tez, 8 = dheere
  for (let pass = 0; pass < 2; pass++) { // 2 baar, taaki loop beech mein na tute
    list.forEach(({ f, n }) => {
      const img = new Image();
      img.alt = "";
      img.dataset.k = f + n;
      loadImage(img, f, n, () =>
        track.querySelectorAll(`[data-k="${f}${n}"]`).forEach(e => e.remove()));
      track.appendChild(img);
    });
  }
  box.appendChild(track);
}

/* ---------- PHOTO GRID ---------- */
const reveal = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("show"); reveal.unobserve(e.target); }
  });
}, { threshold: 0.1 });

function buildGrid(list) {
  const grid = $("grid");
  if (!grid || !list) return;
  list.forEach(({ f, n }) => {
    const card = document.createElement("figure");
    card.className = "card";
    const img = new Image();
    img.alt = `Photo ${n}`;
    img.loading = "lazy";
    img.decoding = "async";
    img.onload = () => card.classList.add("ok");
    loadImage(img, f, n, () => { // image nahi mili to container dikhta rahe
      img.remove();
      card.insertAdjacentHTML("afterbegin", `<span class="ph">♡<br>Photo ${n}<br>yahan aayegi</span>`);
    });
    card.appendChild(img);
    const text = SHAYARI[`${f}/${n}`];
    if (text) {
      const cap = document.createElement("figcaption");
      cap.className = "shayari";
      cap.textContent = text;
      card.appendChild(cap);
    }
    card.onclick = () => img.complete && img.naturalWidth && openLightbox(img.src, text || "");
    grid.appendChild(card);
    reveal.observe(card);
  });
}

/* ---------- VIDEO ---------- */
// awaaz: ek baar tap ke baad sab videos sound ke saath chalenge
let soundOn = false;
function setSound(on) {
  soundOn = on;
  document.querySelectorAll(".vbox video").forEach(v => (v.muted = !on));
  document.querySelectorAll(".mute").forEach(b => (b.textContent = on ? "🔊" : "🔇"));
}
function playSafe(v) { // sound se na chale to mute karke chala do
  v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
}

// screen par aate hi chalega, jaate hi ruk jaayega
const player = new IntersectionObserver(entries => {
  entries.forEach(e => {
    const v = e.target.querySelector("video");
    if (!v) return;
    if (e.isIntersecting) playSafe(v);
    else v.pause();
  });
}, { threshold: 0.6 });

function makeVideo(n, kind, last) { // kind: "reel" (full screen) ya "tile" (chhota)
  const box = document.createElement("div");
  box.className = `vbox ${kind}`;

  const v = document.createElement("video");
  v.muted = !soundOn; v.loop = !(kind === "reel" && AUTO_NEXT && !last); v.playsInline = true; v.preload = "metadata";
  v.setAttribute("playsinline", "");

  const mute = document.createElement("button");
  mute.className = "mute";
  mute.textContent = "🔇";
  mute.setAttribute("aria-label", "Awaaz on/off");
  mute.onclick = e => { e.stopPropagation(); setSound(!soundOn); };

  v.onerror = () => { // video file nahi mili to container dikhta rahe
    v.remove(); mute.remove();
    box.classList.add("empty");
    box.insertAdjacentHTML("afterbegin", `<span class="ph">▶<br>Video ${n}<br>yahan aayegi</span>`);
  };
  v.src = `videos/${n}.mp4`;

  box.onclick = () => (v.paused ? v.play().catch(() => {}) : v.pause()); // touch par play/pause
  box.append(v, mute);
  if (kind === "reel" && !last) { // swipe ka ishara + video khatam hone par agli video
    v.onended = () => AUTO_NEXT && box.nextElementSibling?.scrollIntoView({ behavior: "smooth" });
    const hint = document.createElement("div");
    hint.className = "hint";
    hint.innerHTML = "<b>⌃</b>Upar swipe karo";
    box.appendChild(hint);
  }
  player.observe(box);
  return box;
}

/* ---------- LIGHTBOX (image par tap karo to badi dikhe) ---------- */
const lb = document.createElement("div");
lb.className = "lightbox";
lb.hidden = true;
lb.innerHTML = "<img alt=''><p></p>";
lb.onclick = () => (lb.hidden = true);
document.body.appendChild(lb);
function openLightbox(src, caption) {
  lb.querySelector("img").src = src;
  lb.querySelector("p").textContent = caption;
  lb.hidden = false;
}
document.addEventListener("keydown", e => e.key === "Escape" && (lb.hidden = true));

/* ---------- START ---------- */
buildPoster(P.poster);
buildGrid(P.grid);
if (P.reels && $("reels")) {
  document.documentElement.classList.add("snap");
  P.reels.forEach((n, i) => $("reels").appendChild(makeVideo(n, "reel", i === P.reels.length - 1)));
  // browser bina tap ke sound allow nahi karta, isliye ek baar ka tap
  const gate = document.createElement("button");
  gate.className = "gate";
  gate.innerHTML = "<span>🔊</span>Sound ke saath dekhne ke liye<br>yahan tap karo<br><small>phir upar swipe karke agli video dekho</small>";
  gate.onclick = () => { setSound(true); gate.remove(); };
  document.body.appendChild(gate);
}
if (P.preview && $("preview")) P.preview.forEach(n => $("preview").appendChild(makeVideo(n, "tile")));
