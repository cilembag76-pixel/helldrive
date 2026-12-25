// HELLDRIVE — Bootstrap, input, wave director, HUD
window.HD = window.HD || {};
HD.game = (function () {
  var renderer, scene, camera, clock, running = false, paused = false, started = false;
  var diff = 1, wave = 1, pending = [], spawnTimer = 0, waveBreak = 0, t = 0;
  var dmgAlpha = 0, toastTimer = 0, isTouch = false;
  var WAVES = [
    ['HOUND', 'HOUND', 'HOUND', 'HOUND', 'WATCHER', 'WATCHER'],
    ['HOUND', 'HOUND', 'WATCHER', 'WATCHER', 'BRUTE', 'BRUTE', 'MIMIC'],
    ['HOUND', 'HOUND', 'HOUND', 'WATCHER', 'WATCHER', 'BRUTE', 'MIMIC', 'CHOIR'],
    ['HOUND', 'HOUND', 'WATCHER', 'WATCHER', 'BRUTE', 'BRUTE', 'MIMIC', 'MIMIC', 'EXECUTOR'],
    ['HOUND', 'HOUND', 'HOUND', 'WATCHER', 'WATCHER', 'BRUTE', 'MIMIC', 'CHOIR', 'EXECUTOR']
  ];
  var callbacks = {
    damagePlayer: function (amt, src, tag) { HD.player.damagePlayer(amt, src, tag); },
    spawnEnemy: function (e) { /* hooks */ },
    onReflectKill: function (e) { HD.player.onKill(e, false, 'REFLECT', 'REFLECT'); },
    onParry: function (n) { HD.player.gainEnergy(12 * n); }
  };

  function init() {
    var canvas = document.getElementById('gl');
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = THREE.sRGBEncoding;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(90, window.innerWidth / window.innerHeight, 0.05, 220);
    scene.add(camera);
    HD.world.build(scene);
    HD.enemies.init(scene);
    HD.player.init(scene, camera);
    clock = new THREE.Clock();
    isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    if (isTouch) document.getElementById('touch').classList.add('on');
    bindInput();
    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    requestAnimationFrame(loop);
  }

  function toast(txt) {
    var el = document.getElementById('toast');
    el.textContent = txt; el.style.opacity = '1'; toastTimer = 1.35;
  }
  function damageFlash() { dmgAlpha = 0.85; }
  function onEnemyKilled(e) {
    if (HD.player.P.overdrive > 0) HD.player.P.overdrive = Math.min(18, HD.player.P.overdrive + 2);
  }
  function onDeath() {
    running = false;
    HD.audio.sfx('death');
    if (document.pointerLockElement) document.exitPointerLock();
    var s = document.getElementById('screen'), c = document.getElementById('card');
    c.innerHTML = '<div id="endTitle">UNIT 09: OFFLINE</div>' +
      '<div id="endStats">WAVE ' + wave + ' · KILLS ' + HD.player.P.kills +
      '<br>PEAK STYLE: ' + HD.player.RANKS[HD.player.P.maxRank] + ' — ' + HD.player.TITLES[HD.player.P.maxRank] +
      '<br>STYLE EARNED: ' + HD.player.P.styleEarned +
      '<br><br>"YOU WERE BUILT TO KILL. YOU WERE NOT BUILT TO STOP."</div>' +
      '<button id="restartBtn">REINITIALIZE</button>';
    s.classList.remove('hidden');
    document.getElementById('restartBtn').onclick = function () { startGame(true); };
  }
  function onVictory() {
    running = false;
    if (document.pointerLockElement) document.exitPointerLock();
    var s = document.getElementById('screen'), c = document.getElementById('card');
    c.innerHTML = '<div id="endTitle" style="color:#00f0ff;text-shadow:0 0 18px #00f0ff">SHOWSTOPPER</div>' +
      '<div id="endStats">THE FACTORY CLEARED · WAVE 5<br>KILLS ' + HD.player.P.kills +
      '<br>PEAK STYLE: ' + HD.player.RANKS[HD.player.P.maxRank] + ' — ' + HD.player.TITLES[HD.player.P.maxRank] +
      '<br>STYLE EARNED: ' + HD.player.P.styleEarned +
      '<br><br>UNIT 09: OPERATIONAL.</div>' +
      '<button id="restartBtn">RUN IT AGAIN</button>';
    s.classList.remove('hidden');
    document.getElementById('restartBtn').onclick = function () { startGame(true); };
  }

  function startWave(n) {
    wave = n; waveBreak = 0;
    var def = WAVES[Math.min(n - 1, WAVES.length - 1)];
    pending = def.map(function (type, i) { return { type: type, at: i * 0.55 }; });
    spawnTimer = 0;
    document.getElementById('waveInfo').textContent = 'WAVE ' + wave + ' · ' + HD.player.P.kills + ' KILLS';
    toast('WAVE ' + wave + ' // HOSTILES');
    HD.audio.setIntensity(HD.player.P.rankIdx, HD.player.P.overdrive > 0);
  }
  function updateWaves(dt) {
    if (!running) return;
    spawnTimer += dt;
    while (pending.length && pending[0].at <= spawnTimer && HD.enemies.list().length < 10) {
      var next = pending.shift();
      var pods = HD.world.pods();
      var best = pods[0], bd = -1;
      for (var i = 0; i < pods.length; i++) {
        var d = pods[i].pos.distanceTo(HD.player.P.pos);
        if (d > bd) { bd = d; best = pods[i]; }
      }
      HD.enemies.spawn(next.type, best.pos.clone(), callbacks);
      HD.audio.sfx('spawn');
      best.mesh.rotation.z += dt * 2;
    }
    if (!pending.length && HD.enemies.list().length === 0) {
      if (waveBreak <= 0) {
        waveBreak = 2.8;
        HD.player.gainEnergy(20);
        toast('WAVE CLEAR // +20 ENERGY');
      } else {
        waveBreak -= dt;
        if (waveBreak <= 0) {
          if (wave >= WAVES.length) onVictory();
          else startWave(wave + 1);
        }
      }
    }
  }

  function startGame(restart) {
    HD.audio.init();
    if (restart) {
      HD.player.reset();
      HD.enemies.clear();
      wave = 1; waveBreak = 0; spawnTimer = 0;
    }
    started = true; running = true; paused = false;
    document.getElementById('screen').classList.add('hidden');
    document.getElementById('hud').classList.add('on');
    if (isTouch) document.getElementById('touch').classList.add('on');
    document.getElementById('hint').textContent = isTouch
      ? 'STAY MOVING · KILL TO REFILL ENERGY · PARRY WITH JUDGE'
      : 'CLICK TO LOCK MOUSE · STAY MOVING · F TO PARRY · SHIFT TO DASH';
    startWave(1);
    if (!isTouch && renderer.domElement.requestPointerLock) {
      try { renderer.domElement.requestPointerLock(); } catch (e) {}
    }
  }

  // ---------- INPUT ----------
  var keys = {};
  function bindInput() {
    var inp = HD.input;
    document.addEventListener('keydown', function (e) {
      var k = e.code;
      if (!keys[k]) {
        if (k === 'Space') inp.pressed.jump = true;
        if (k === 'KeyC' || k === 'ControlLeft') inp.pressed.slide = true;
        if (k === 'ShiftLeft' || k === 'ShiftRight') inp.pressed.dash = true;
        if (k === 'KeyE') inp.pressed.grapple = true;
        if (k === 'KeyQ') inp.pressed.slam = true;
        if (k === 'KeyF') inp.pressed.melee = true;
        if (k === 'KeyO') inp.pressed.od = true;
        if (k === 'Tab') { inp.pressed.swap = true; e.preventDefault(); }
        if (k === 'Digit1') inp.pressed.w0 = true;
        if (k === 'Digit2') inp.pressed.w1 = true;
        if (k === 'Digit3') inp.pressed.w2 = true;
        if (k === 'Digit4') inp.pressed.w3 = true;
        if (k === 'Escape' && started && running) {
          running = false; paused = true;
          if (document.pointerLockElement) document.exitPointerLock();
          var s = document.getElementById('screen'), c = document.getElementById('card');
          c.innerHTML = '<div id="title" style="font-size:38px">PAUSED</div>' +
            '<div id="desc">VEX-09 is idling. Idling is dangerous.</div>' +
            '<div style="height:18px"></div><button id="startBtn">RESUME</button>';
          s.classList.remove('hidden');
          document.getElementById('startBtn').onclick = function () {
            s.classList.add('hidden'); running = true; paused = false;
            if (!isTouch && renderer.domElement.requestPointerLock) renderer.domElement.requestPointerLock();
          };
        }
      }
      keys[k] = true;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(k) >= 0) e.preventDefault();
    });
    document.addEventListener('keyup', function (e) { keys[e.code] = false; });
    document.addEventListener('mousemove', function (e) {
      if (document.pointerLockElement === renderer.domElement) {
        inp.look.dx += e.movementX; inp.look.dy += e.movementY;
      }
    });
    renderer.domElement.addEventListener('mousedown', function (e) {
      if (!started) return;
      if (!document.pointerLockElement && !isTouch && renderer.domElement.requestPointerLock)
        renderer.domElement.requestPointerLock();
      if (e.button === 0) { inp.fire = true; inp.pressed.fire = true; }
      if (e.button === 2) inp.pressed.alt = true;
    });
    document.addEventListener('mouseup', function (e) { if (e.button === 0) inp.fire = false; });
    renderer.domElement.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    renderer.domElement.addEventListener('wheel', function (e) {
      inp.pressed.swap = true; e.preventDefault();
    }, { passive: false });

    // Touch joystick
    var stickBase = document.getElementById('stickBase'), knob = document.getElementById('stickKnob');
    var stickId = null, lookId = null, lastX = 0, lastY = 0;
    inp.joyActive = false;
    function updateStick(x, y) {
      inp.joyActive = true;
      var r = stickBase.getBoundingClientRect();
      var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = x - cx, dy = y - cy, max = r.width * 0.42;
      var len = Math.hypot(dx, dy);
      if (len > max) { dx = dx / len * max; dy = dy / len * max; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      inp.move.x = dx / max; inp.move.y = -dy / max;
    }
    stickBase.addEventListener('touchstart', function (e) {
      e.preventDefault(); var tt = e.changedTouches[0]; stickId = tt.identifier;
      updateStick(tt.clientX, tt.clientY);
    }, { passive: false });
    document.addEventListener('touchmove', function (e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var tt = e.changedTouches[i];
        if (tt.identifier === stickId) { updateStick(tt.clientX, tt.clientY); e.preventDefault(); }
        else if (tt.identifier === lookId) {
          inp.look.dx += (tt.clientX - lastX) * 1.5;
          inp.look.dy += (tt.clientY - lastY) * 1.5;
          lastX = tt.clientX; lastY = tt.clientY; e.preventDefault();
        }
      }
    }, { passive: false });
    function endTouch(e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var tt = e.changedTouches[i];
        if (tt.identifier === stickId) {
          stickId = null; inp.joyActive = false; inp.move.x = 0; inp.move.y = 0;
          knob.style.transform = 'translate(0,0)';
        }
        if (tt.identifier === lookId) lookId = null;
      }
    }
    document.addEventListener('touchend', endTouch);
    document.addEventListener('touchcancel', endTouch);
    // Look anywhere on the right side / open area
    document.getElementById('gl').addEventListener('touchstart', function (e) {
      if (!started || !running) return;
      var tt = e.changedTouches[0];
      if (lookId === null) { lookId = tt.identifier; lastX = tt.clientX; lastY = tt.clientY; }
      e.preventDefault();
    }, { passive: false });
    // Buttons
    var btnMap = {
      btnFire: 'fire', btnAlt: 'alt', btnJump: 'jump', btnSlide: 'slide',
      btnDash: 'dash', btnGrapple: 'grapple', btnSlam: 'slam',
      btnMelee: 'melee', btnSwap: 'swap', btnOd: 'od'
    };
    Object.keys(btnMap).forEach(function (id) {
      var el = document.getElementById(id), act = btnMap[id];
      if (!el) return;
      el.addEventListener('touchstart', function (e) {
        e.preventDefault(); e.stopPropagation();
        el.classList.add('down');
        if (act === 'fire' || act === 'alt') inp[act] = true;
        inp.pressed[act] = true;
      }, { passive: false });
      function up(e) {
        e.preventDefault(); el.classList.remove('down');
        if (act === 'fire' || act === 'alt') inp[act] = false;
      }
      el.addEventListener('touchend', up, { passive: false });
      el.addEventListener('touchcancel', up, { passive: false });
      // also allow mouse click for desktop testing
      el.addEventListener('mousedown', function (e) {
        e.preventDefault();
        if (act === 'fire' || act === 'alt') inp[act] = true;
        inp.pressed[act] = true;
      });
      el.addEventListener('mouseup', function (e) {
        if (act === 'fire' || act === 'alt') inp[act] = false;
      });
    });
    // Difficulty & start
    var modeBtns = document.querySelectorAll('#modeRow button');
    for (var i = 0; i < modeBtns.length; i++) {
      modeBtns[i].onclick = function () {
        diff = parseInt(this.getAttribute('data-diff'), 10);
        for (var j = 0; j < modeBtns.length; j++) modeBtns[j].classList.remove('sel');
        this.classList.add('sel');
      };
    }
    document.getElementById('startBtn').onclick = function () { startGame(false); };
  }

  function updateHUD(dt) {
    var P = HD.player.P;
    var en = document.getElementById('energyNum'), ef = document.getElementById('energyFill');
    en.textContent = Math.ceil(P.energy);
    ef.style.width = Math.max(0, P.energy) + '%';
    var low = P.energy < 20;
    en.classList.toggle('low', low); ef.classList.toggle('low', low);
    var rk = document.getElementById('rank');
    rk.textContent = HD.player.RANKS[P.rankIdx];
    rk.classList.toggle('sss', P.rankIdx >= 6);
    document.getElementById('bank').textContent = Math.floor(P.styleBank) + ' PTS';
    var next = P.rankIdx < 6 ? HD.player.THRESH[P.rankIdx + 1] : 1400;
    var prev = HD.player.THRESH[P.rankIdx];
    document.getElementById('styleFill').style.width = Math.min(100, (P.styleBank - prev) / (next - prev) * 100) + '%';
    document.getElementById('chain').textContent = P.chain >= 2 ? 'CHAIN x' + P.chain : '';
    var odBox = document.getElementById('odBox');
    document.getElementById('odNum').textContent = P.overdrive > 0 ? 'ACTIVE ' + P.overdrive.toFixed(1) + 's'
      : Math.min(100, Math.floor(P.odEarned / 12)) + '%';
    document.getElementById('odFill').style.width = (P.overdrive > 0 ? 100 : Math.min(100, P.odEarned / 12)) + '%';
    odBox.classList.toggle('ready', P.overdrive > 0 || P.odEarned >= 1200);
    document.getElementById('waveInfo').textContent = 'WAVE ' + wave + ' · ' + P.kills + ' KILLS';
    var slots = document.querySelectorAll('.wslot');
    for (var i = 0; i < slots.length; i++) slots[i].classList.toggle('active', i === P.weapon);
    dmgAlpha = Math.max(0, dmgAlpha - dt * 2.2);
    document.getElementById('dmg').style.opacity = dmgAlpha;
    if (toastTimer > 0) {
      toastTimer -= dt;
      if (toastTimer <= 0) document.getElementById('toast').style.opacity = '0';
    }
  }

  function keyboardMove() {
    if (HD.input.joyActive) return;
    var x = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
    var y = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
    var l = Math.hypot(x, y);
    HD.input.move.x = l ? x / l : 0;
    HD.input.move.y = l ? y / l : 0;
  }
  function loop() {
    requestAnimationFrame(loop);
    var dt = Math.min(0.05, clock.getDelta());
    if (running) {
      keyboardMove();
      t += dt;
      HD.world.update(dt, t);
      HD.player.update(dt);
      HD.enemies.update(dt, HD.player.P, callbacks);
      updateWaves(dt);
      updateHUD(dt);
    }
    renderer.render(scene, camera);
  }

  return {
    init: init, toast: toast, damageFlash: damageFlash, onEnemyKilled: onEnemyKilled,
    onDeath: onDeath, callbacks: callbacks,
    get diff() { return diff; }, get wave() { return wave; }
  };
})();
window.addEventListener('load', function () { HD.game.init(); });
