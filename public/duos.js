/* JIMPHIeld Day — Dynamic Duos: sparkles, reveals, Duo-Matic, confetti */
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sparkle sky ---------- */
  var canvas = document.getElementById("sparkles");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var stars = [], bursts = [], W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var COLORS = ["#ffffff", "#ffd23f", "#ff8cc6", "#8ff0ff"];

  function resize() {
    if (!canvas) return;
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(90, (W * H) / 14000));
    stars = [];
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W, y: Math.random() * H,
        r: 0.8 + Math.random() * 2.2,
        p: Math.random() * Math.PI * 2,
        s: 0.6 + Math.random() * 1.6,
        c: COLORS[i % COLORS.length],
        big: Math.random() < 0.18
      });
    }
  }

  function twinkle(x, y, r, a, c) {
    ctx.globalAlpha = a;
    ctx.fillStyle = c;
    ctx.beginPath();
    // four-point star
    ctx.moveTo(x, y - r * 2.6);
    ctx.quadraticCurveTo(x, y, x + r * 2.6, y);
    ctx.quadraticCurveTo(x, y, x, y + r * 2.6);
    ctx.quadraticCurveTo(x, y, x - r * 2.6, y);
    ctx.quadraticCurveTo(x, y, x, y - r * 2.6);
    ctx.fill();
  }

  function frame(t) {
    ctx.clearRect(0, 0, W, H);
    var time = t / 1000;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(time * s.s + s.p)), 3);
      if (s.big) twinkle(s.x, s.y, s.r, a, s.c);
      else { ctx.globalAlpha = a; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 0.7, 0, 6.283); ctx.fill(); }
    }
    for (var j = bursts.length - 1; j >= 0; j--) {
      var b = bursts[j];
      b.x += b.vx; b.y += b.vy; b.vy += b.g; b.vx *= 0.985; b.life -= 1; b.rot += b.vr;
      if (b.life <= 0 || b.y > H + 40) { bursts.splice(j, 1); continue; }
      var al = Math.min(1, b.life / 30);
      if (b.kind === "star") twinkle(b.x, b.y, b.r, al, b.c);
      else {
        ctx.save(); ctx.globalAlpha = al; ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = b.c; ctx.fillRect(-b.r, -b.r * 0.5, b.r * 2, b.r); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  function burst(x, y, n, opts) {
    if (!ctx || reduce) return;
    opts = opts || {};
    for (var i = 0; i < n; i++) {
      var ang = opts.up ? (-Math.PI / 2 + (Math.random() - 0.5) * 1.6) : Math.random() * Math.PI * 2;
      var sp = (opts.speed || 4) * (0.4 + Math.random());
      bursts.push({
        x: x, y: y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        g: opts.gravity == null ? 0.12 : opts.gravity,
        r: opts.kind === "star" ? 1.2 + Math.random() * 1.6 : 3 + Math.random() * 4,
        c: ["#ff3e9a", "#12c8e8", "#ffd23f", "#ffffff", "#8a2be2"][i % 5],
        life: 50 + Math.random() * (opts.life || 60),
        kind: opts.kind || (Math.random() < 0.35 ? "star" : "rect"),
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3
      });
    }
  }
  window.duoBurst = burst;

  if (ctx) {
    resize();
    window.addEventListener("resize", resize);
    if (!reduce) requestAnimationFrame(frame);
    else stars.forEach(function (s) { twinkle(s.x, s.y, s.r * 0.6, 0.6, s.c); });
  }

  /* cursor sparkle trail (mouse only) */
  if (ctx && !reduce && window.matchMedia("(pointer: fine)").matches) {
    var last = 0;
    window.addEventListener("mousemove", function (e) {
      var now = performance.now();
      if (now - last < 40) return;
      last = now;
      burst(e.clientX, e.clientY, 2, { kind: "star", speed: 1.2, gravity: 0.03, life: 20 });
    });
  }

  /* tap the ampersand for a burst */
  var amp = document.querySelector(".duo-hero .amp");
  if (amp) amp.addEventListener("click", function () {
    var r = amp.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, 70, { speed: 7 });
  });

  /* ---------- Scroll reveal ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- Duo-Matic 3000 ---------- */
  var DUOS = [
    ["Peanut Butter", "Jelly"], ["Tarzan", "Jane"], ["Shaq", "Kobe"], ["Dory", "Nemo"],
    ["Lady Gaga", "Bradley Cooper"], ["Larry David", "Jerry Seinfeld"], ["Cat", "Mouse"],
    ["Edward", "Bella"], ["Batman", "Robin"], ["Mario", "Luigi"], ["Bert", "Ernie"],
    ["Thelma", "Louise"], ["SpongeBob", "Patrick"], ["Lilo", "Stitch"], ["Sonny", "Cher"],
    ["Kenan", "Kel"], ["Timon", "Pumbaa"], ["Salt", "Pepper"], ["Mac", "Cheese"],
    ["Woody", "Buzz"], ["Shrek", "Donkey"], ["Wayne", "Garth"], ["Bill", "Ted"],
    ["Mulder", "Scully"], ["Sherlock", "Watson"], ["Ross", "Rachel"], ["Danny", "Sandy"],
    ["Jack", "Rose"], ["Mickey", "Minnie"], ["Bonnie", "Clyde"], ["Han Solo", "Chewbacca"],
    ["Elsa", "Anna"], ["Ketchup", "Mustard"], ["Milk", "Cookies"], ["Rick", "Morty"],
    ["Beyoncé", "Jay-Z"], ["Kim", "Kanye (in 2014)"], ["Simba", "Nala"], ["Lady", "the Tramp"],
    ["Sully", "Mike"], ["Cheech", "Chong"], ["Key", "Peele"], ["Ben", "Jerry"],
    ["A Hot Dog", "A Bun"], ["The Iceberg", "The Titanic"], ["Your Ex", "Their New Partner"],
    ["Tom", "Jerry"], ["Fred", "Wilma"], ["Mary-Kate", "Ashley"], ["Barbie", "Ken"]
  ];
  var reelA = document.getElementById("reel-a");
  var reelB = document.getElementById("reel-b");
  var spin = document.getElementById("spin");
  var lastPick = -1;

  function pick() {
    var i;
    do { i = Math.floor(Math.random() * DUOS.length); } while (i === lastPick);
    lastPick = i;
    return DUOS[i];
  }

  if (spin && reelA && reelB) {
    spin.addEventListener("click", function () {
      if (spin.disabled) return;
      var final = pick();
      if (reduce) { reelA.textContent = final[0]; reelB.textContent = final[1]; return; }
      spin.disabled = true;
      var label = spin.textContent;
      spin.textContent = "Spinning…";
      reelA.classList.add("spinning"); reelB.classList.add("spinning");
      reelA.classList.remove("landed"); reelB.classList.remove("landed");
      var ticks = 0;
      var iv = setInterval(function () {
        ticks++;
        if (ticks < 14) reelA.textContent = DUOS[Math.floor(Math.random() * DUOS.length)][0];
        else if (ticks === 14) { reelA.textContent = final[0]; reelA.classList.remove("spinning"); reelA.classList.add("landed"); }
        reelB.textContent = DUOS[Math.floor(Math.random() * DUOS.length)][1];
        if (ticks >= 22) {
          clearInterval(iv);
          reelB.textContent = final[1];
          reelB.classList.remove("spinning"); reelB.classList.add("landed");
          spin.disabled = false;
          spin.textContent = label;
          var r = reelB.parentNode.getBoundingClientRect();
          burst(r.left + r.width / 2, r.top + r.height / 2, 45, { speed: 6, up: true });
        }
      }, 80);
    });
  }

  /* ---------- Confetti when an RSVP lands ---------- */
  var rsvp = document.getElementById("rsvp");
  if (rsvp && "MutationObserver" in window) {
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        for (var j = 0; j < muts[i].addedNodes.length; j++) {
          var n = muts[i].addedNodes[j];
          if (n.nodeType === 1 && n.classList && n.classList.contains("rsvp-done")) {
            var r = n.getBoundingClientRect();
            var cx = r.left + r.width / 2, cy = Math.max(60, r.top + 40);
            burst(cx - 120, cy, 60, { speed: 8, up: true });
            burst(cx + 120, cy, 60, { speed: 8, up: true });
            return;
          }
        }
      }
    }).observe(rsvp, { childList: true, subtree: true });
  }
})();
