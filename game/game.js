// Cat Catch — a tiny browser game built from one prompt:
// "Make a tiny browser game where a cat catches falling fish and dodges
//  bombs, with a score, three lives, and a game-over screen."
// Controls: Arrow keys / A D / mouse / touch. Space or click to start.
// ?auto=1  -> autopilot plays by itself (for the demo video).
// ?shot=start|play|end -> deterministic staged states for screenshots.
(function () {
  "use strict";
  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var W = 960, H = 540;
  var params = new URLSearchParams(location.search);
  var AUTO = params.get("auto") === "1";
  var SHOT = params.get("shot") || "";

  // ---------- state ----------
  var state = "title"; // title | play | over
  var score = 0, lives = 3, best = 0;
  try { best = Number(localStorage.getItem("catcatch-best") || 0) || 0; } catch (e) {}
  var time = 0, spawnT = 0, caught = 0;
  var cat = { x: W / 2, y: H - 64, w: 92, h: 56, vx: 0, face: 1 };
  var items = [];   // falling fish / bombs
  var parts = [];   // particles
  var floats = [];  // floating "+1" texts
  var clouds = [];
  var keys = {};
  var pointerX = null;
  var seed = 12345;
  function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }

  for (var i = 0; i < 5; i++) {
    clouds.push({ x: rnd() * W, y: 30 + rnd() * 110, s: 0.6 + rnd() * 0.9, v: 6 + rnd() * 10 });
  }

  // ---------- input ----------
  addEventListener("keydown", function (e) {
    keys[e.key] = true;
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); pressAction(); }
    if ((e.key === "r" || e.key === "R") && state === "over") startGame();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") e.preventDefault();
  });
  addEventListener("keyup", function (e) { keys[e.key] = false; });
  canvas.addEventListener("pointermove", function (e) {
    var r = canvas.getBoundingClientRect();
    pointerX = (e.clientX - r.left) * (W / r.width);
  });
  canvas.addEventListener("pointerdown", function (e) {
    var r = canvas.getBoundingClientRect();
    pointerX = (e.clientX - r.left) * (W / r.width);
    pressAction();
  });
  function pressAction() {
    if (state === "title") startGame();
    else if (state === "over") startGame();
  }

  function startGame() {
    state = "play"; score = 0; lives = 3; time = 0; spawnT = 0; caught = 0;
    items = []; parts = []; floats = [];
    cat.x = W / 2; cat.vx = 0;
  }

  // ---------- spawning ----------
  function difficulty() { return 1 + Math.min(1.6, time / 45); }
  function spawnItem() {
    var d = difficulty();
    var roll = Math.random();
    var kind = "fish";
    if (roll < 0.24) kind = "bomb";
    else if (roll < 0.34) kind = "gold";
    var it = {
      kind: kind,
      x: 40 + Math.random() * (W - 80),
      y: -30,
      vy: (95 + Math.random() * 70) * d,
      vx: (Math.random() - 0.5) * 40,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 2.2,
      size: kind === "gold" ? 20 : kind === "bomb" ? 17 : 19,
      wob: Math.random() * Math.PI * 2,
    };
    items.push(it);
  }

  // ---------- particles ----------
  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 160;
      parts.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.55 + Math.random() * 0.25, max: 0.8, color: color, r: 2 + Math.random() * 3.5 });
    }
  }
  function addFloat(x, y, text, color) {
    floats.push({ x: x, y: y, text: text, color: color, life: 0.9, max: 0.9 });
  }

  // ---------- autopilot ----------
  function autopilot(dt) {
    // Chase the nearest fish, dodge the nearest bomb above the cat.
    var target = null, bomb = null, bestD = 1e9;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      var d = Math.abs(it.x - cat.x) + (cat.y - it.y) * 0.4;
      if (it.kind === "bomb") {
        if (it.y > cat.y - 260 && Math.abs(it.x - cat.x) < 110) bomb = it;
      } else if (d < bestD) { bestD = d; target = it; }
    }
    var want = cat.x;
    if (bomb) want = cat.x + (bomb.x >= cat.x ? -170 : 170);
    else if (target) want = target.x;
    want = Math.max(56, Math.min(W - 56, want));
    var dx = want - cat.x;
    cat.vx = Math.max(-640, Math.min(640, dx * 11));
  }

  // ---------- update ----------
  function update(dt) {
    time += dt;
    for (var c = 0; c < clouds.length; c++) {
      clouds[c].x += clouds[c].v * dt;
      if (clouds[c].x > W + 90) { clouds[c].x = -90; clouds[c].y = 30 + Math.random() * 110; }
    }
    if (state !== "play") return;

    // cat movement
    if (AUTO) autopilot(dt);
    else {
      var move = 0;
      if (keys["ArrowLeft"] || keys["a"] || keys["A"]) move -= 1;
      if (keys["ArrowRight"] || keys["d"] || keys["D"]) move += 1;
      if (move !== 0) {
        cat.vx = move * 520; cat.face = move; pointerX = null;
      } else if (pointerX !== null) {
        var dx = pointerX - cat.x;
        cat.vx = Math.max(-620, Math.min(620, dx * 10));
        if (Math.abs(dx) > 4) cat.face = dx > 0 ? 1 : -1;
      } else {
        cat.vx *= Math.pow(0.0001, dt); // friction
        if (Math.abs(cat.vx) < 8) cat.vx = 0;
      }
    }
    cat.x += cat.vx * dt;
    cat.x = Math.max(52, Math.min(W - 52, cat.x));

    // spawn
    spawnT -= dt;
    if (spawnT <= 0) {
      spawnItem();
      if (Math.random() < 0.25) spawnItem();
      spawnT = Math.max(0.22, 0.55 / difficulty());
    }

    // items
    var catchY = cat.y - 6;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      it.y += it.vy * dt;
      it.x += it.vx * dt + Math.sin(time * 3 + it.wob) * 14 * dt;
      it.rot += it.vr * dt;
      if (it.y > H + 40) { items.splice(i, 1); continue; }
      // caught by the cat? (basket zone on the cat's back)
      if (it.y > catchY - 14 && it.y < catchY + 30 && Math.abs(it.x - cat.x) < 58) {
        if (it.kind === "bomb") {
          lives -= 1;
          burst(it.x, it.y, "#ff5a4e", 26);
          burst(it.x, it.y, "#3a3a3a", 14);
          addFloat(it.x, it.y - 18, "-1 ❤", "#ff5a4e");
          items.splice(i, 1);
          if (lives <= 0) { gameOver(); return; }
        } else {
          var pts = it.kind === "gold" ? 5 : 1;
          score += pts; caught += 1;
          burst(it.x, it.y, it.kind === "gold" ? "#ffd23e" : "#5ac8fa", it.kind === "gold" ? 22 : 14);
          addFloat(it.x, it.y - 18, "+" + pts, it.kind === "gold" ? "#ffd23e" : "#ffffff");
          items.splice(i, 1);
        }
      }
    }

    // particles & floats
    for (var p = parts.length - 1; p >= 0; p--) {
      var pt = parts[p];
      pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 260 * dt;
      if (pt.life <= 0) parts.splice(p, 1);
    }
    for (var f = floats.length - 1; f >= 0; f--) {
      floats[f].life -= dt; floats[f].y -= 46 * dt;
      if (floats[f].life <= 0) floats.splice(f, 1);
    }
  }

  function gameOver() {
    state = "over";
    if (score > best) {
      best = score;
      try { localStorage.setItem("catcatch-best", String(best)); } catch (e) {}
    }
    if (AUTO) setTimeout(startGame, 2600); // keep the demo rolling
  }

  // ---------- drawing ----------
  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#7ec8f2"); g.addColorStop(0.62, "#a8dcf5"); g.addColorStop(0.63, "#8fd07a"); g.addColorStop(1, "#6db35e");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sun
    ctx.fillStyle = "#fff3b0";
    ctx.beginPath(); ctx.arc(846, 74, 40, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,243,176,0.35)";
    ctx.beginPath(); ctx.arc(846, 74, 58, 0, Math.PI * 2); ctx.fill();
    // clouds
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (var i = 0; i < clouds.length; i++) {
      var c = clouds[i], s = c.s;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 22 * s, 0, Math.PI * 2);
      ctx.arc(c.x + 22 * s, c.y - 8 * s, 18 * s, 0, Math.PI * 2);
      ctx.arc(c.x + 44 * s, c.y, 20 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // ground tufts
    ctx.strokeStyle = "rgba(46,110,46,0.55)"; ctx.lineWidth = 3; ctx.lineCap = "round";
    for (var x = 24; x < W; x += 72) {
      ctx.beginPath();
      ctx.moveTo(x, H - 8); ctx.lineTo(x + 5, H - 20);
      ctx.moveTo(x + 12, H - 8); ctx.lineTo(x + 14, H - 22);
      ctx.stroke();
    }
  }

  function drawCat() {
    var x = cat.x, y = cat.y, bob = state === "play" ? Math.sin(time * 10) * 1.5 : 0;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(cat.face, 1);
    // tail
    ctx.strokeStyle = "#f59e42"; ctx.lineWidth = 11; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-34, 6);
    ctx.quadraticCurveTo(-58, -6, -52, -30 + Math.sin(time * 6) * 5);
    ctx.stroke();
    // body
    ctx.fillStyle = "#f59e42";
    ctx.beginPath(); ctx.ellipse(0, 4, 42, 26, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffcf99";
    ctx.beginPath(); ctx.ellipse(4, 12, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
    // stripes
    ctx.strokeStyle = "#d97f26"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-18, -14); ctx.lineTo(-14, -2); ctx.moveTo(-4, -18); ctx.lineTo(0, -6); ctx.moveTo(10, -16); ctx.lineTo(14, -4); ctx.stroke();
    // head
    ctx.fillStyle = "#f59e42";
    ctx.beginPath(); ctx.arc(24, -22, 26, 0, Math.PI * 2); ctx.fill();
    // ears
    ctx.beginPath(); ctx.moveTo(6, -38); ctx.lineTo(10, -58); ctx.lineTo(22, -42); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(30, -44); ctx.lineTo(40, -60); ctx.lineTo(46, -40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ff9db1";
    ctx.beginPath(); ctx.moveTo(10, -42); ctx.lineTo(12, -52); ctx.lineTo(19, -43); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(33, -45); ctx.lineTo(39, -53); ctx.lineTo(43, -42); ctx.closePath(); ctx.fill();
    // face
    ctx.fillStyle = "#2b2b2b";
    ctx.beginPath(); ctx.arc(32, -26, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(16, -26, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff7d9c";
    ctx.beginPath(); ctx.moveTo(22, -18); ctx.lineTo(28, -18); ctx.lineTo(25, -13); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(43,43,43,0.7)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(2, -20); ctx.lineTo(-14, -24); ctx.moveTo(2, -16); ctx.lineTo(-14, -14); ctx.stroke();
    // legs
    ctx.fillStyle = "#f59e42";
    roundRect(-34, 22, 20, 12, 6); ctx.fill();
    roundRect(12, 22, 20, 12, 6); ctx.fill();
    // basket on the back (the catch zone)
    ctx.fillStyle = "#b07a3f";
    ctx.beginPath(); ctx.moveTo(-30, -8); ctx.lineTo(6, -8); ctx.lineTo(2, -26); ctx.lineTo(-26, -26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8a5a28";
    ctx.fillRect(-30, -10, 36, 4);
    ctx.strokeStyle = "#8a5a28"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-20, -8); ctx.lineTo(-18, -26); ctx.moveTo(-8, -8); ctx.lineTo(-8, -26); ctx.moveTo(2, -8); ctx.lineTo(0, -26); ctx.stroke();
    ctx.restore();
  }

  function drawFish(it) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(Math.sin(it.wob + time * 2) * 0.25);
    var gold = it.kind === "gold";
    var body = gold ? "#ffd23e" : "#4aa8e0";
    var belly = gold ? "#ffedb0" : "#bfe6fb";
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-30, -11); ctx.lineTo(-30, 11); ctx.closePath(); ctx.fill();
    ctx.fillStyle = belly;
    ctx.beginPath(); ctx.ellipse(2, 4, 12, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22303c";
    ctx.beginPath(); ctx.arc(10, -3, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(34,48,60,0.5)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(12, 2, 4, -0.4, 1.2); ctx.stroke();
    if (gold) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.beginPath(); ctx.arc(-4, -8, 2, 0, Math.PI * 2); ctx.arc(6, -10, 1.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function drawBomb(it) {
    ctx.save();
    ctx.translate(it.x, it.y);
    ctx.rotate(it.rot);
    ctx.fillStyle = "#2e2e38";
    ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath(); ctx.arc(-5, -6, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#8a5a28"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, -12); ctx.quadraticCurveTo(16, -22, 22, -18); ctx.stroke();
    var s = 3 + Math.sin(time * 18) * 1.5;
    ctx.fillStyle = "#ffb02e";
    ctx.beginPath(); ctx.arc(23, -18, Math.max(1.5, s), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff5a4e";
    ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("!", 0, 1);
    ctx.restore();
  }

  function drawHUD() {
    ctx.textBaseline = "alphabetic";
    // score pill
    ctx.fillStyle = "rgba(20,30,48,0.55)";
    roundRect(14, 12, 218, 44, 22); ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = "800 24px system-ui, sans-serif"; ctx.textAlign = "left";
    ctx.fillText("SCORE  " + score, 30, 42);
    // hearts
    for (var i = 0; i < 3; i++) {
      var hx = W - 44 - i * 40, hy = 34;
      ctx.fillStyle = i < lives ? "#ff5a6e" : "rgba(255,255,255,0.3)";
      ctx.beginPath();
      ctx.moveTo(hx, hy + 8);
      ctx.bezierCurveTo(hx - 13, hy - 4, hx - 7, hy - 14, hx, hy - 5);
      ctx.bezierCurveTo(hx + 7, hy - 14, hx + 13, hy - 4, hx, hy + 8);
      ctx.fill();
    }
    if (best > 0) {
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      ctx.font = "700 15px system-ui, sans-serif"; ctx.textAlign = "right";
      ctx.fillText("BEST " + best, W - 18, 72);
    }
  }

  function centerText(text, y, size, color, weight) {
    ctx.fillStyle = color;
    ctx.font = (weight || 800) + " " + size + "px system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, W / 2, y);
  }

  function drawTitle() {
    ctx.fillStyle = "rgba(18,28,52,0.45)"; ctx.fillRect(0, 0, W, H);
    centerText("CAT CATCH", 148, 84, "#ffffff", 900);
    centerText("one prompt · one game", 205, 24, "#ffd23e", 700);
    centerText("Catch the fish. Dodge the bombs.", 300, 30, "#ffffff", 700);
    centerText("3 lives · golden fish = 5 points", 340, 22, "rgba(255,255,255,0.85)", 600);
    var pulse = 0.75 + Math.sin(time * 4) * 0.25;
    ctx.globalAlpha = pulse;
    centerText(AUTO ? "▶ autopilot playing…" : "▶ click or press SPACE to play", 430, 26, "#ffffff", 800);
    ctx.globalAlpha = 1;
    // mini preview fish
    ctx.save(); ctx.translate(W / 2 - 90, 480); ctx.rotate(-0.3); ctx.scale(1.4, 1.4);
    ctx.fillStyle = "#4aa8e0"; ctx.beginPath(); ctx.ellipse(0, 0, 19, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-30, -11); ctx.lineTo(-30, 11); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.save(); ctx.translate(W / 2 + 90, 480); ctx.rotate(0.3); ctx.scale(1.4, 1.4);
    ctx.fillStyle = "#2e2e38"; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff5a4e"; ctx.font = "bold 13px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("!", 0, 1);
    ctx.restore();
  }

  function drawOver() {
    ctx.fillStyle = "rgba(18,28,52,0.55)"; ctx.fillRect(0, 0, W, H);
    centerText("GAME OVER", 180, 76, "#ffffff", 900);
    centerText("Score  " + score + "   ·   Best  " + best, 260, 30, "#ffd23e", 800);
    centerText("You caught " + caught + " fish", 305, 22, "rgba(255,255,255,0.9)", 600);
    var pulse = 0.75 + Math.sin(time * 4) * 0.25;
    ctx.globalAlpha = pulse;
    centerText(AUTO ? "▶ playing again…" : "▶ press R or click to play again", 400, 26, "#ffffff", 800);
    ctx.globalAlpha = 1;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    drawBackground();
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind === "bomb") drawBomb(items[i]); else drawFish(items[i]);
    }
    drawCat();
    for (var p = 0; p < parts.length; p++) {
      var pt = parts[p];
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = "800 20px system-ui, sans-serif"; ctx.textAlign = "center";
    for (var f = 0; f < floats.length; f++) {
      var fl = floats[f];
      ctx.globalAlpha = Math.max(0, fl.life / fl.max);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, fl.x, fl.y);
    }
    ctx.globalAlpha = 1;
    drawHUD();
    if (state === "title") drawTitle();
    else if (state === "over") drawOver();
  }

  // ---------- staged states ----------
  function applyShot() {
    if (SHOT === "start") { state = "title"; }
    else if (SHOT === "play") {
      startGame();
      // a lively mid-game frame
      for (var i = 0; i < 6; i++) spawnItem();
      items[0].y = 150; items[1].y = 220; items[2].y = 90;
      score = 12; lives = 3;
    } else if (SHOT === "end") {
      startGame(); score = 27; caught = 21; gameOver();
    }
  }

  // ---------- loop ----------
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  applyShot();
  if (AUTO && state === "title") startGame();
  requestAnimationFrame(frame);

  // debug hook (harmless): lets the video recorder inspect state
  window.__catcatch = function () { return { state: state, score: score, lives: lives }; };
})();
