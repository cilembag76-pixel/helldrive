// HELLDRIVE — VEX-09: movement, collision, weapons, energy, style, overdrive
window.HD = window.HD || {};
HD.input = {
  move: { x: 0, y: 0 }, look: { dx: 0, dy: 0 },
  fire: false, alt: false, jump: false, slide: false, dash: false,
  grapple: false, slam: false, melee: false, swap: false, od: false,
  pressed: {}, clearPress: function () { this.pressed = {}; }
};
HD.player = (function () {
  var P = {
    pos: new THREE.Vector3(0, 0, 30), vel: new THREE.Vector3(),
    dir: new THREE.Vector3(0, 0, -1), yaw: 0, pitch: 0,
    energy: 100, overdrive: 0, odEarned: 0,
    styleBank: 0, styleEarned: 0, rankIdx: 0, lastTrick: { id: '', t: -99 },
    lastCategory: '', lastEvent: 0, chain: 0, chainTimer: 0,
    moveHistory: ['run'], weapon: 0,
    dashCharges: 2, dashTimer: 0, iFrames: 0, jumpsLeft: 2,
    sliding: false, slideTimer: 0, height: 1.9,
    wallNormal: null, wallTimer: 0, wallCooldown: 0,
    grappling: false, grapplePoint: null, grappleTimer: 0, grappleEnemy: null,
    slamActive: false, fieldTimer: 0, fieldCenter: new THREE.Vector3(),
    slowTimer: 0, parryWindow: 0, meleeCd: 0,
    wCd: [0, 0, 0, 0], altCd: [0, 0, 0, 0],
    nailTimer: 0, railCharge: 0, railCharging: false,
    recoil: 0, bob: 0, shake: 0, hurt: 0, dead: false,
    projectiles: [], cores: [], beams: [],
    kills: 0, maxRank: 0, time: 0
  };
  var RANKS = ['D', 'C', 'B', 'A', 'S', 'SS', 'SSS'];
  var TITLES = ['DISGUSTING', 'CRUDE', 'BRUTAL', 'AWESOME', 'STYLISH', 'SAVAGE', 'SHOWSTOPPER'];
  var THRESH = [0, 100, 250, 450, 700, 1000, 1400];
  var ENERGY_MULT = [1.0, 1.1, 1.2, 1.35, 1.5, 1.75, 2.0];
  var WNAMES = ['DEADLINE', 'HEARTBREAKER', 'PINHEAD', 'GODSPLITTER'];
  var WCOST = [8, 14, 1.5, 30];
  var camera = null, view = null, scene = null, group = null;

  function init(sc, cam) {
    scene = sc; camera = cam;
    group = new THREE.Group(); scene.add(group);
    view = new THREE.Group(); camera.add(view);
    camera.add(new THREE.PointLight(0x00e0ff, 0.5, 8));
    reset();
  }
  function reset() {
    P.pos.set(0, 0, 34); P.vel.set(0, 0, 0);
    P.yaw = 0; P.pitch = 0;
    P.energy = 100; P.overdrive = 0; P.odEarned = 0;
    P.styleBank = 0; P.styleEarned = 0; P.rankIdx = 0;
    P.lastTrick = { id: '', t: -99 }; P.lastCategory = ''; P.lastEvent = 0;
    P.chain = 0; P.chainTimer = 0; P.moveHistory = ['run']; P.weapon = 0;
    P.dashCharges = 2; P.dashTimer = 0; P.iFrames = 0; P.jumpsLeft = 2;
    P.sliding = false; P.slideTimer = 0; P.height = 1.9;
    P.wallNormal = null; P.wallTimer = 0; P.grappling = false;
    P.slamActive = false; P.fieldTimer = 0; P.slowTimer = 0;
    P.parryWindow = 0; P.meleeCd = 0;
    for (var i = 0; i < 4; i++) { P.wCd[i] = 0; P.altCd[i] = 0; }
    P.recoil = 0; P.shake = 0; P.hurt = 0; P.dead = false;
    P.kills = 0; P.maxRank = 0; P.time = 0;
    clearProjectiles();
    buildView();
  }
  function clearProjectiles() {
    P.projectiles.forEach(function (p) { group.remove(p.mesh); });
    P.cores.forEach(function (c) { group.remove(c.mesh); });
    P.beams.forEach(function (b) { group.remove(b.mesh); });
    P.projectiles = []; P.cores = []; P.beams = [];
  }

  function buildView() {
    while (view.children.length) view.remove(view.children[0]);
    var dark = new THREE.MeshStandardMaterial({ color: 0x162028, metalness: 0.8, roughness: 0.3 });
    var accent = new THREE.MeshBasicMaterial({ color: [0x00f0ff, 0xff6a2a, 0x90ff40, 0xffffff][P.weapon] });
    var body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, P.weapon === 3 ? 0.9 : 0.55), dark);
    var barrel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, P.weapon === 3 ? 0.5 : 0.28), accent);
    barrel.position.set(0, 0.04, -0.42);
    view.add(body); view.add(barrel);
    if (P.weapon === 1) {
      var pump = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.1, 0.35), dark);
      pump.position.set(0, -0.09, -0.2); view.add(pump);
    }
    view.position.set(0.32, -0.26, -0.55);
  }

  // ---------- STYLE ----------
  function toast(txt) { HD.game.toast(txt); }
  function addStyle(cat, id, pts, label) {
    var now = P.time;
    if (P.lastTrick.id === id && now - P.lastTrick.t < 6) pts *= 0.25;
    else if (P.lastCategory !== cat && now - P.lastEvent < 4) pts *= 1.2;
    pts = Math.round(pts);
    P.styleBank += pts; P.styleEarned += pts; P.odEarned += pts;
    P.lastTrick = { id: id, t: now }; P.lastCategory = cat; P.lastEvent = now;
    var oldRank = P.rankIdx, r = 0;
    for (var i = THRESH.length - 1; i >= 0; i--) if (P.styleBank >= THRESH[i]) { r = i; break; }
    P.rankIdx = r;
    if (r > P.maxRank) P.maxRank = r;
    if (r > oldRank) { HD.audio.sfx('rank'); toast(RANKS[r] + ' — ' + TITLES[r]); }
    if (label && pts >= 40) toast(label + ' +' + pts);
    HD.audio.setIntensity(r, P.overdrive > 0);
    if (P.overdrive <= 0 && P.odEarned >= 1200) startOverdrive();
  }
  function startOverdrive() {
    P.overdrive = 12; P.odEarned = 0;
    HD.audio.sfx('od'); HD.audio.setIntensity(P.rankIdx, true);
    document.getElementById('fx').classList.add('od');
    HD.world.emit(P.pos.clone().add(new THREE.Vector3(0, 1, 0)), 40, 0x00f0ff, 16, 0.3);
    toast('OVERDRIVE // UNLEASHED');
  }
  function endOverdrive() {
    P.overdrive = 0;
    document.getElementById('fx').classList.remove('od');
    HD.audio.setIntensity(P.rankIdx, false);
  }
  function chainEvent(name) {
    if (P.chainTimer > 0) P.chain++; else P.chain = 1;
    P.chainTimer = 2.5;
    if (P.moveHistory[P.moveHistory.length - 1] !== name) {
      P.moveHistory.push(name);
      if (P.moveHistory.length > 4) P.moveHistory.shift();
    }
    if (P.chain >= 3) addStyle('MOVEMENT', 'CHAIN' + Math.min(P.chain, 8), 20 + P.chain * 5, '');
  }
  function speedCap() {
    if (P.overdrive > 0) return 38;
    return 22 * (1 + Math.min(6, P.chain) * 0.06);
  }
  function energyMult() {
    return ENERGY_MULT[P.rankIdx] * (1 + Math.min(6, P.chain) * 0.05) * (P.overdrive > 0 ? 1.5 : 1);
  }
  function gainEnergy(base) {
    P.energy = Math.min(100, P.energy + base * energyMult());
  }

  // ---------- COLLISION ----------
  function overlaps(col, cx, cy, cz, r, h) {
    return cx + r > col.min.x && cx - r < col.max.x &&
           cz + r > col.min.z && cz - r < col.max.z &&
           cy + h > col.min.y && cy < col.max.y;
  }
  function moveWithCollision(dt) {
    var r = 0.55, h = P.height;
    var cols = HD.world.colliders();
    // X
    P.pos.x += P.vel.x * dt;
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i]; if (!c.active || c.type === 'conveyor') continue;
      if (overlaps(c, P.pos.x, P.pos.y, P.pos.z, r, h)) {
        if (P.vel.x > 0) P.pos.x = c.min.x - r - 0.001;
        else if (P.vel.x < 0) P.pos.x = c.max.x + r + 0.001;
        P.vel.x = 0;
      }
    }
    // Z
    P.pos.z += P.vel.z * dt;
    for (var j = 0; j < cols.length; j++) {
      var c2 = cols[j]; if (!c2.active || c2.type === 'conveyor') continue;
      if (overlaps(c2, P.pos.x, P.pos.y, P.pos.z, r, h)) {
        if (P.vel.z > 0) P.pos.z = c2.min.z - r - 0.001;
        else if (P.vel.z < 0) P.pos.z = c2.max.z + r + 0.001;
        P.vel.z = 0;
      }
    }
    // Y
    var wasAir = P.pos.y > 0.05;
    P.pos.y += P.vel.y * dt;
    var grounded = false;
    for (var k = 0; k < cols.length; k++) {
      var c3 = cols[k]; if (!c3.active) continue;
      if (overlaps(c3, P.pos.x, P.pos.y, P.pos.z, r, h)) {
        if (P.vel.y <= 0) { P.pos.y = c3.max.y + 0.001; grounded = true; }
        else P.pos.y = c3.min.y - h - 0.001;
        P.vel.y = 0;
      }
    }
    if (P.pos.y <= 0) { P.pos.y = 0; grounded = true; }
    P.pos.x = Math.max(-45, Math.min(45, P.pos.x));
    P.pos.z = Math.max(-45, Math.min(45, P.pos.z));
    if (P.pos.y > 37) { P.pos.y = 37; P.vel.y = Math.min(0, P.vel.y); }
    // conveyor push
    var convs = HD.world.conveyors();
    for (var m = 0; m < convs.length; m++) {
      var cv = convs[m];
      if (Math.abs(P.pos.y - cv.max.y) < 0.35 &&
          P.pos.x > cv.min.x && P.pos.x < cv.max.x &&
          P.pos.z > cv.min.z && P.pos.z < cv.max.z) {
        P.vel.x += cv.conveyor.x * dt * 6;
        P.vel.z += cv.conveyor.z * dt * 6;
      }
    }
    return { grounded: grounded, wasAir: wasAir };
  }
  function probeWall() {
    var dirs = [
      new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1)
    ];
    var cols = HD.world.colliders();
    for (var i = 0; i < dirs.length; i++) {
      var px = P.pos.x + dirs[i].x * 1.15, pz = P.pos.z + dirs[i].z * 1.15;
      for (var j = 0; j < cols.length; j++) {
        var c = cols[j];
        if (!c.active || c.type === 'conveyor') continue;
        if (c.max.y - c.min.y < 4) continue;
        if (px > c.min.x && px < c.max.x && pz > c.min.z && pz < c.max.z &&
            P.pos.y + 1.2 > c.min.y && P.pos.y + 1.2 < c.max.y)
          return dirs[i].clone().negate(); // normal pointing away from wall
      }
    }
    return null;
  }

  // ---------- MOVEMENT ----------
  function updateMovement(dt, ground) {
    var inp = HD.input;
    var cap = speedCap();
    var fwd = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    var right = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));
    var wish = new THREE.Vector3().addScaledVector(fwd, inp.move.y).addScaledVector(right, inp.move.x);
    if (wish.lengthSq() > 1) wish.normalize();
    var speedMul = P.slowTimer > 0 ? 0.8 : 1;

    // timers
    P.dashTimer = Math.max(0, P.dashTimer - dt);
    P.iFrames = Math.max(0, P.iFrames - dt);
    P.wallCooldown = Math.max(0, P.wallCooldown - dt);
    P.slowTimer = Math.max(0, P.slowTimer - dt);
    P.parryWindow = Math.max(0, P.parryWindow - dt);
    P.meleeCd = Math.max(0, P.meleeCd - dt);
    if (P.chainTimer > 0) { P.chainTimer -= dt; if (P.chainTimer <= 0) P.chain = 0; }

    // SLIDE
    if (inp.pressed.slide && !P.sliding && ground.grounded) {
      var hs = Math.hypot(P.vel.x, P.vel.z);
      if (hs >= 9.5) {
        P.sliding = true; P.slideTimer = 0.65; P.height = 1.0;
        var boost = Math.min(1.25, (hs * 1.25) / Math.max(hs, 1));
        P.vel.x *= boost; P.vel.z *= boost;
        P.dashCharges = Math.min(2, P.dashCharges + 1);
        chainEvent('slide'); HD.audio.sfx('slide');
      }
    }
    if (P.sliding) {
      P.slideTimer -= dt;
      var fr = Math.max(0, 1 - 8 * dt / Math.max(1, Math.hypot(P.vel.x, P.vel.z)));
      P.vel.x *= fr; P.vel.z *= fr;
      if (P.slideTimer <= 0 || Math.hypot(P.vel.x, P.vel.z) < 6 || !ground.grounded) {
        P.sliding = false; P.height = 1.9;
      }
    }

    // JUMP / DOUBLE JUMP / WALL JUMP
    if (inp.pressed.jump) {
      if (P.wallNormal) {
        P.vel.addScaledVector(P.wallNormal, 10);
        var hsp = Math.hypot(P.vel.x, P.vel.z) * 1.15;
        var hv = new THREE.Vector3(P.vel.x, 0, P.vel.z).normalize();
        P.vel.x = hv.x * Math.min(hsp, cap); P.vel.z = hv.z * Math.min(hsp, cap);
        P.vel.y = 9.5; P.wallNormal = null; P.wallTimer = 0; P.wallCooldown = 0.25;
        P.jumpsLeft = 2; P.dashCharges = Math.min(2, P.dashCharges + 1);
        chainEvent('walljump'); HD.audio.sfx('jump');
      } else if (ground.grounded) {
        P.vel.y = 9; P.jumpsLeft = 2;
        chainEvent('jump'); HD.audio.sfx('jump');
      } else if (P.jumpsLeft > 0) {
        P.vel.y = 8.5; P.jumpsLeft--;
        P.vel.addScaledVector(wish, 2);
        chainEvent('doublejump'); HD.audio.sfx('jump');
        HD.world.emit(P.pos.clone(), 6, 0x00f0ff, 5, 0.14, 2);
      }
    }

    // AIR DASH
    if (inp.pressed.dash && P.dashCharges > 0) {
      P.dashCharges--; P.dashTimer = 0.18; P.iFrames = 0.14;
      var dd = wish.lengthSq() > 0.01 ? wish : new THREE.Vector3(P.dir.x, 0, P.dir.z).normalize();
      P.vel.x = dd.x * 28; P.vel.z = dd.z * 28; P.vel.y = Math.max(P.vel.y, 0);
      chainEvent('dash'); HD.audio.sfx('dash');
      HD.world.emit(P.pos.clone().add(new THREE.Vector3(0, 1, 0)), 10, 0x00f0ff, 8, 0.16, 2);
    }

    // GROUND SLAM
    if (inp.pressed.slam && !ground.grounded && !P.slamActive) {
      P.slamActive = true; P.vel.y = -32;
      HD.audio.sfx('dash');
    }

    // GRAPPLE
    if (inp.pressed.grapple) {
      if (P.grappling) {
        releaseGrapple();
      } else {
        var best = null, bestScore = 1e9, isEnemy = false;
        var origin = P.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
        var f3 = new THREE.Vector3(P.dir.x, P.dir.y, P.dir.z).normalize();
        HD.world.anchors().forEach(function (a) {
          var to = a.pos.clone().sub(origin), d = to.length();
          if (d < 36 && d > 3 && to.normalize().dot(f3) > 0.25 && d < bestScore) { bestScore = d; best = a.pos.clone(); isEnemy = false; }
        });
        HD.enemies.list().forEach(function (e) {
          var ep = e.pos.clone().add(new THREE.Vector3(0, e.height / 2, 0));
          var to = ep.clone().sub(origin), d = to.length();
          if (d < 32 && d > 2 && to.normalize().dot(f3) > 0.35 && d < bestScore) { bestScore = d; best = ep; isEnemy = true; }
        });
        if (best) {
          P.grappling = true; P.grapplePoint = best; P.grappleTimer = 1.8;
          P.grappleEnemy = isEnemy ? HD.enemies.list().reduce(function (a, b) {
            return a.pos.distanceTo(best) < b.pos.distanceTo(best) ? a : b;
          }) : null;
          chainEvent('grapple'); HD.audio.sfx('grapple');
        }
      }
    }
    if (P.grappling) {
      P.grappleTimer -= dt;
      var gp = P.grapplePoint;
      if (P.grappleEnemy && HD.enemies.list().indexOf(P.grappleEnemy) >= 0)
        gp = P.grappleEnemy.pos.clone().add(new THREE.Vector3(0, P.grappleEnemy.height / 2, 0));
      var toG = gp.clone().sub(P.pos.clone().add(new THREE.Vector3(0, 1, 0)));
      var dG = toG.length();
      if (dG < 3.2 || P.grappleTimer <= 0) releaseGrapple();
      else {
        P.vel.addScaledVector(toG.normalize(), 40 * dt * 3.2);
        P.vel.y += 6 * dt;
        // tether visual
        if (!P.tether) {
          P.tether = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 4),
            new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
          scene.add(P.tether);
        }
        var mid = P.pos.clone().add(new THREE.Vector3(0, 1.2, 0)).add(gp).multiplyScalar(0.5);
        P.tether.position.copy(mid);
        P.tether.scale.set(1, dG, 1);
        P.tether.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), gp.clone().sub(P.pos.clone().add(new THREE.Vector3(0, 1.2, 0))).normalize());
        P.tether.visible = true;
      }
    } else if (P.tether) P.tether.visible = false;

    // WALL-RUN detection
    if (!ground.grounded && !P.sliding && P.wallCooldown <= 0) {
      var wn = probeWall();
      var hsp2 = Math.hypot(P.vel.x, P.vel.z);
      if (wn && hsp2 >= 9 && P.wallTimer < 2.5 && inp.move.y > -0.2) {
        if (!P.wallNormal) chainEvent('wallrun');
        P.wallNormal = wn; P.wallTimer += dt;
        P.vel.y = Math.max(P.vel.y, -1.2);
        // keep velocity along wall
        var along = new THREE.Vector3(-wn.z, 0, wn.x);
        if (P.vel.dot(along) < 0) along.negate();
        P.vel.x = along.x * Math.min(cap, Math.max(hsp2, 14));
        P.vel.z = along.z * Math.min(cap, Math.max(hsp2, 14));
      } else { P.wallNormal = null; if (!wn) P.wallTimer = 0; }
    } else { P.wallNormal = null; }

    // Ground / air acceleration
    if (P.dashTimer <= 0 && !P.grappling && !P.wallNormal) {
      var accel = ground.grounded ? (P.sliding ? 14 : 90) : 42 * speedMul;
      var target = wish.clone().multiplyScalar(cap * speedMul);
      if (P.sliding) {
        P.vel.x += wish.x * accel * dt;
        P.vel.z += wish.z * accel * dt;
      } else {
        var dvx = target.x - P.vel.x, dvz = target.z - P.vel.z;
        var dl = Math.hypot(dvx, dvz);
        if (dl > 0) {
          var step = Math.min(dl, accel * dt);
          P.vel.x += dvx / dl * step; P.vel.z += dvz / dl * step;
        }
      }
      // clamp horizontal to cap unless sliding/dash momentum
      var hs3 = Math.hypot(P.vel.x, P.vel.z);
      if (hs3 > cap && !P.sliding) {
        P.vel.x *= cap / hs3; P.vel.z *= cap / hs3;
      }
    }
    // Gravity
    if (!P.wallNormal && !P.grappling) {
      P.vel.y -= 26 * dt * (P.slamActive ? 1.8 : 1);
    }
    var res = moveWithCollision(dt);

    // Landing
    if (res.grounded && !ground.grounded) {
      P.jumpsLeft = 2; P.wallNormal = null;
      if (P.slamActive) {
        doSlam();
      } else {
        chainEvent('land');
      }
    }
    if (res.grounded) {
      P.slamActive = false; P.wallTimer = 0;
      P.dashCharges = Math.min(2, P.dashCharges + dt * 0.35); // slight ground trickle
    }
    // bob
    var sp = Math.hypot(P.vel.x, P.vel.z);
    P.bob += dt * sp * 0.85;
    P.recoil = Math.max(0, P.recoil - dt * 6);
    P.shake = Math.max(0, P.shake - dt * 3);
    return res;
  }
  function releaseGrapple() {
    if (!P.grappling) return;
    P.grappling = false; P.grappleEnemy = null;
    var h = Math.hypot(P.vel.x, P.vel.z);
    P.vel.x *= 1.15; P.vel.z *= 1.15; P.vel.y = Math.max(P.vel.y, 5);
    P.dashCharges = Math.min(2, P.dashCharges + 1);
    chainEvent('slingshot');
    addStyle('MOVEMENT', 'SLINGSHOT', 45, 'SLINGSHOT');
    HD.audio.sfx('dash');
  }
  function doSlam() {
    P.slamActive = false;
    var radius = Math.min(11, 8 + Math.hypot(P.vel.x, P.vel.z) * 0.1);
    var center = P.pos.clone();
    HD.world.emit(center.clone().add(new THREE.Vector3(0, 0.4, 0)), 34, 0x00f0ff, 15, 0.26);
    HD.audio.sfx('slam'); P.shake = 0.6;
    var hits = 0;
    HD.enemies.list().slice().forEach(function (e) {
      if (e.pos.distanceTo(center) < radius + e.radius) {
        var d = e.pos.clone().sub(center).setY(0).normalize();
        if (HD.enemies.damage(e, 45, e.pos.clone(), false, d, HD.game.callbacks)) {
          onKill(e, false, 'GROUND SLAM');
        } else gainEnergy(10);
        hits++;
      }
    });
    if (hits > 0) addStyle('MOVEMENT', 'SLAM' + Math.min(hits, 5), 50 + hits * 15, hits >= 3 ? 'GROUND SLAM x' + hits : '');
    else addStyle('MOVEMENT', 'SLAM', 25, '');
    chainEvent('slam');
  }

  // ---------- WEAPONS ----------
  function rayTargets(origin, dir, maxDist, spread, curveTarget) {
    // returns closest hit among enemies, player projectiles (cores), colliders
    var best = null, bestT = maxDist;
    var d = dir.clone();
    if (spread) {
      d.x += (Math.random() - 0.5) * spread; d.y += (Math.random() - 0.5) * spread;
      d.z += (Math.random() - 0.5) * spread; d.normalize();
    }
    if (curveTarget) d.copy(curveTarget.clone().sub(origin).normalize());
    // enemies (body + head spheres)
    HD.enemies.list().forEach(function (e) {
      var c = e.pos.clone().add(new THREE.Vector3(0, e.height * 0.55, 0));
      var t = sphereRay(origin, d, c, e.radius * 1.05, bestT);
      if (t !== null && t < bestT) {
        bestT = t; best = { kind: 'enemy', enemy: e, t: t, head: false, dir: d.clone() };
      }
      if (e.headY > 0) {
        var hc = e.pos.clone().add(new THREE.Vector3(0, e.headY, 0));
        var th = sphereRay(origin, d, hc, 0.52, bestT);
        if (th !== null && th < bestT) {
          bestT = th; best = { kind: 'enemy', enemy: e, t: th, head: true, dir: d.clone() };
        }
      }
    });
    // cores (HEARTBREAKER alt targets)
    P.cores.forEach(function (c) {
      var t = sphereRay(origin, d, c.pos, 0.95, bestT);
      if (t !== null && t < bestT) { bestT = t; best = { kind: 'core', core: c, t: t, dir: d.clone() }; }
    });
    // colliders
    var cols = HD.world.colliders();
    for (var i = 0; i < cols.length; i++) {
      var col = cols[i]; if (!col.active) continue;
      var t = boxRay(origin, d, col, bestT);
      if (t !== null && t < bestT) {
        bestT = t; best = { kind: 'world', col: col, t: t, dir: d.clone() };
      }
    }
    return best;
  }
  function sphereRay(o, d, c, r, maxT) {
    var m = o.clone().sub(c), b = m.dot(d), cc = m.dot(m) - r * r;
    var disc = b * b - cc; if (disc < 0) return null;
    var t = -b - Math.sqrt(disc);
    if (t < 0) t = -b + Math.sqrt(disc);
    return (t >= 0 && t < maxT) ? t : null;
  }
  function boxRay(o, d, col, maxT) {
    var tmin = 0, tmax = maxT;
    for (var ax = 0; ax < 3; ax++) {
      var k = ['x', 'y', 'z'][ax], oo = o[k], dd = d[k];
      if (Math.abs(dd) < 1e-6) { if (oo < col.min[k] || oo > col.max[k]) return null; }
      else {
        var t1 = (col.min[k] - oo) / dd, t2 = (col.max[k] - oo) / dd;
        if (t1 > t2) { var tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
        if (tmin > tmax) return null;
      }
    }
    return tmin;
  }
  function originDir() {
    var o = P.pos.clone().add(new THREE.Vector3(0, P.sliding ? 0.8 : 1.62, 0));
    var d = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(P.pitch, P.yaw, 0, 'YXZ')).normalize();
    P.dir.set(d.x, d.y, d.z);
    return { o: o, d: d };
  }
  function muzzle(o, d) { return o.clone().addScaledVector(d, 0.7).add(new THREE.Vector3(0, -0.1, 0)); }
  function spend(cost) {
    if (P.energy < cost) {
      if (cost > 2 && P.energy > 1) { P.energy = 1; return true; } // last-shot rule
      HD.audio.sfx('empty'); return false;
    }
    P.energy -= cost; return true;
  }
  function hitEnemy(e, dmg, hitPos, isHead, fromDir, tag, id) {
    var killed = HD.enemies.damage(e, dmg, hitPos, isHead, fromDir, HD.game.callbacks);
    HD.audio.sfx(isHead ? 'head' : 'hit');
    document.getElementById('cross').classList.add('hit');
    setTimeout(function () { document.getElementById('cross').classList.remove('hit'); }, 90);
    if (isHead) { gainEnergy(4); addStyle('PRECISION', 'HEAD', 50, 'HEADSHOT'); }
    if (killed) onKill(e, isHead, tag || '', id);
    return killed;
  }
  function onKill(e, isHead, prefix, trickId) {
    P.kills++;
    var pay = e.energy + (isHead ? 6 : 0);
    gainEnergy(pay);
    P.dashCharges = Math.min(2, P.dashCharges + 1);
    P.jumpsLeft = Math.max(P.jumpsLeft, 1);
    HD.audio.sfx('kill');
    var cat = 'AGGRESSION';
    var id = trickId || ('KILL_' + e.type);
    var pts = 55;
    var label = prefix || 'ELIMINATED';
    if (prefix === 'RICOCHET') { cat = 'COMBO'; id = 'RICOCHET'; pts = 120; }
    else if (prefix === 'CORE') { cat = 'COMBO'; id = 'CORE'; pts = 110; }
    else if (prefix === 'RAIL') { cat = 'COMBO'; id = 'RAIL'; pts = 90; }
    else if (prefix === 'GROUND SLAM') { cat = 'MOVEMENT'; id = 'SLAM_KILL'; pts = 80; }
    else if (prefix === 'REFLECT') { cat = 'IMPROVISATION'; id = 'REFLECT'; pts = 100; }
    else if (P.sliding) { cat = 'MOVEMENT'; id = 'SLIDE_KILL'; pts = 60; label = 'SLIDE KILL'; }
    else if (P.wallNormal) { cat = 'MOVEMENT'; id = 'WALL_KILL'; pts = 75; label = 'WALL-RUN KILL'; }
    else if (P.grappling || P.chainTimer > 0 && P.moveHistory[P.moveHistory.length - 1] === 'slingshot') {
      cat = 'MOVEMENT'; id = 'GRAPPLE_KILL'; pts = 90; label = 'SLINGSHOT KILL';
    }
    if (P.energy < 20) { cat = 'AGGRESSION'; id = 'DESPERATION'; pts = Math.max(pts, 95); label = 'DESPERATION'; }
    addStyle(cat, id, pts + (isHead ? 30 : 0), label);
    if (HD.game) HD.game.onEnemyKilled(e);
  }
  function firePrimary() {
    var od = P.overdrive > 0;
    var w = P.weapon;
    var o = originDir(), o0 = o.o, d = o.d, m = muzzle(o0, d);
    if (w === 0) {
      if (!spend(WCOST[0])) return;
      P.recoil = 1; P.shake = 0.22; HD.audio.sfx('revolver');
      HD.world.emit(m, 6, 0xffd040, 8, 0.12, 0);
      var r = rayTargets(o0, d, 120, 0.002);
      if (r && r.kind === 'enemy') {
        hitEnemy(r.enemy, 55, o0.clone().addScaledVector(r.dir, r.t), r.head, d.clone().negate(), '');
        if (od) P.energy = Math.min(100, P.energy + 2);
      } else if (r && r.kind === 'core') detonateCore(r.core, WCOST[0]);
      else if (r && r.kind === 'world' && r.col.destructible)
        gainEnergy(HD.world.damagePlating(r.col, 55));
      P.wCd[0] = 0.45;
    } else if (w === 1) {
      if (!spend(WCOST[1])) return;
      P.recoil = 1.3; P.shake = 0.4; HD.audio.sfx('shotgun');
      HD.world.emit(m, 12, 0xff6a2a, 10, 0.18, 0);
      var hitCores = [];
      for (var i = 0; i < 10; i++) {
        var rr = rayTargets(o0, d, 32, 0.085);
        if (!rr) continue;
        if (rr.kind === 'enemy') {
          var hp = o0.clone().addScaledVector(rr.dir, rr.t);
          var killed = hitEnemy(rr.enemy, 9, hp, false, d.clone().negate(), '');
          rr.enemy.vel.addScaledVector(d, 2.5);
        } else if (rr.kind === 'core' && hitCores.indexOf(rr.core) < 0) hitCores.push(rr.core);
        else if (rr.kind === 'world' && rr.col.destructible) gainEnergy(HD.world.damagePlating(rr.col, 9));
      }
      hitCores.forEach(function (c) { detonateCore(c, WCOST[1]); });
      P.wCd[1] = 0.75;
    } else if (w === 2) {
      if (!spend(WCOST[2])) return;
      P.recoil = 0.25; P.nailTimer = 1 / 12;
      var curve = null;
      if (P.fieldTimer > 0) {
        var near = null, nd = 1e9;
        HD.enemies.list().forEach(function (e) {
          var dd = e.pos.distanceTo(P.fieldCenter);
          if (dd < (P.overdrive > 0 ? 22 : 14) && dd < nd) { nd = dd; near = e.pos.clone().add(new THREE.Vector3(0, e.height / 2, 0)); }
        });
        if (near) curve = near;
      }
      HD.audio.sfx('nail');
      var nr = rayTargets(o0, d, 75, 0.006, curve);
      if (nr && nr.kind === 'enemy') hitEnemy(nr.enemy, 11, o0.clone().addScaledVector(nr.dir, nr.t), false, d.clone().negate(), '');
      else if (nr && nr.kind === 'core') detonateCore(nr.core, WCOST[2]);
      else if (nr && nr.kind === 'world' && nr.col.destructible) gainEnergy(HD.world.damagePlating(nr.col, 11));
      if (od) P.energy = Math.min(100, P.energy + 0.2);
      P.wCd[2] = 1 / 12;
    } else if (w === 3) {
      if (!spend(WCOST[3])) return;
      P.recoil = 2; P.shake = 0.9; HD.audio.sfx('rail');
      var pierced = 0;
      // collect all enemies along ray
      var hits = [];
      HD.enemies.list().forEach(function (e) {
        var c = e.pos.clone().add(new THREE.Vector3(0, e.height * 0.55, 0));
        var t = sphereRay(o0, d, c, e.radius * 1.1, 120);
        if (t !== null) hits.push({ e: e, t: t });
        if (e.headY > 0) {
          var th = sphereRay(o0, d, e.pos.clone().add(new THREE.Vector3(0, e.headY, 0)), 0.55, 120);
          if (th !== null) hits.push({ e: e, t: th, head: true });
        }
      });
      hits.sort(function (a, b) { return a.t - b.t; });
      var blockT = 120, seen = {};
      var cols = HD.world.colliders();
      for (var b = 0; b < cols.length; b++) {
        if (!cols[b].active) continue;
        var bt = boxRay(o0, d, cols[b], blockT);
        if (bt !== null) blockT = bt;
      }
      hits.forEach(function (h) {
        if (h.t > blockT || seen[h.e.id]) return;
        seen[h.e.id] = 1; pierced++;
        hitEnemy(h.e, 240, o0.clone().addScaledVector(d, h.t), !!h.head, d.clone().negate(), 'RAIL');
      });
      // cores along line
      P.cores.slice().forEach(function (c) {
        if (sphereRay(o0, d, c.pos, 0.95, blockT) !== null) detonateCore(c, WCOST[3]);
      });
      // beam visual
      var len = Math.min(blockT, 120);
      var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 6),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }));
      beam.position.copy(o0.clone().addScaledVector(d, len / 2));
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
      scene.add(beam);
      P.beams.push({ mesh: beam, life: 0.4 });
      HD.world.emit(o0.clone().addScaledVector(d, Math.min(len, 30)), 14, 0x00f0ff, 8, 0.2, 0);
      if (pierced >= 3) addStyle('COMBO', 'RAIL_PIERCE', 130, 'GODSPLITTER x' + pierced);
      P.wCd[3] = 1.4;
    }
  }
  function fireAlt() {
    var o = originDir(), o0 = o.o, d = o.d, m = muzzle(o0, d);
    var od = P.overdrive > 0;
    if (P.weapon === 0) {
      if (!spend(18) || P.altCd[0] > 0) return;
      P.wCd[0] = 0.45; P.altCd[0] = 0.6; P.recoil = 0.8;
      HD.audio.sfx('ricochet');
      spawnProj('ricochet', m, d, 60, 70, 0xffd040, od ? 6 : 4, 0.25);
    } else if (P.weapon === 1) {
      if (!spend(12) || P.altCd[1] > 0) return;
      P.altCd[1] = 0.8; P.wCd[1] = 0.3; HD.audio.sfx('revolver');
      var cm = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0),
        new THREE.MeshBasicMaterial({ color: 0xff6a2a }));
      cm.position.copy(m); scene.add(cm);
      P.cores.push({ mesh: cm, pos: m.clone(), vel: d.clone().multiplyScalar(22), life: 2.2 });
    } else if (P.weapon === 2) {
      if (!spend(20) || P.altCd[2] > 0) return;
      P.altCd[2] = 4.5; HD.audio.sfx('field');
      P.fieldTimer = 4; P.fieldCenter.copy(o0.clone().addScaledVector(d, 10));
      HD.enemies.reflectAllInField(P);
      addStyle('IMPROVISATION', 'FIELD', 40, 'MAGNETIC FIELD');
    } else if (P.weapon === 3) {
      firePrimary(); // railgun alt = same
    }
  }
  function spawnProj(kind, pos, dir, speed, dmg, color, bounces, radius) {
    var mesh = new THREE.Mesh(new THREE.SphereGeometry(radius || 0.2, 8, 6),
      new THREE.MeshBasicMaterial({ color: color }));
    mesh.position.copy(pos); scene.add(mesh);
    P.projectiles.push({ kind: kind, mesh: mesh, pos: pos.clone(), vel: dir.clone().normalize().multiplyScalar(speed),
      dmg: dmg, bounces: bounces, life: 3.5, radius: radius || 0.2 });
  }
  function detonateCore(core, refund) {
    var idx = P.cores.indexOf(core);
    if (idx < 0) return;
    P.cores.splice(idx, 1); scene.remove(core.mesh);
    P.energy = Math.min(100, P.energy + refund);
    HD.world.emit(core.pos, 32, 0xff6a2a, 16, 0.3);
    HD.world.emit(core.pos, 14, 0xffd040, 12, 0.22);
    HD.audio.sfx('explode'); P.shake = 0.65;
    var kills = 0;
    HD.enemies.list().slice().forEach(function (e) {
      var d = e.pos.distanceTo(core.pos);
      if (d < 9 + e.radius) {
        var dir = e.pos.clone().sub(core.pos).setY(0).normalize();
        var k = HD.enemies.damage(e, 130 * (1 - d / 20), e.pos.clone(), false, dir, HD.game.callbacks);
        if (k) { onKill(e, false, 'CORE', 'CORE'); kills++; }
      }
    });
    // chain other cores
    P.cores.slice().forEach(function (c) {
      if (c.pos.distanceTo(core.pos) < 9) detonateCore(c, 0);
    });
    addStyle('COMBO', 'CORE_DETONATE', 60 + kills * 30, kills >= 2 ? 'CORE COMBO x' + kills : 'CORE DETONATION');
    chainEvent('core');
  }
  function updateProjectiles(dt) {
    var cols = HD.world.colliders();
    for (var i = P.projectiles.length - 1; i >= 0; i--) {
      var p = P.projectiles[i]; p.life -= dt;
      var prev = p.pos.clone(); p.pos.addScaledVector(p.vel, dt);
      var dead = false;
      // OD homing on last bounce
      if (p.kind === 'ricochet' && P.overdrive > 0 && p.bounces <= 1) {
        var best = null, bd = 1e9;
        HD.enemies.list().forEach(function (e) {
          var dd = e.pos.distanceTo(p.pos); if (dd < bd) { bd = dd; best = e; }
        });
        if (best) p.vel.lerp(best.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(p.pos).normalize().multiplyScalar(p.vel.length()), dt * 3);
      }
      // enemy hit
      for (var e = 0; e < HD.enemies.list().length; e++) {
        var en = HD.enemies.list()[e];
        var c = en.pos.clone().add(new THREE.Vector3(0, en.height * 0.55, 0));
        if (p.pos.distanceTo(c) < en.radius + p.radius) {
          hitEnemy(en, p.dmg, p.pos, false, p.vel.clone().negate(), p.kind === 'ricochet' ? 'RICOCHET' : '');
          HD.world.emit(p.pos, 10, 0xffd040, 8, 0.16);
          dead = true; break;
        }
      }
      // core hit
      if (!dead) {
        for (var q = 0; q < P.cores.length; q++) {
          if (p.pos.distanceTo(P.cores[q].pos) < 1.05) { detonateCore(P.cores[q], 0); dead = true; break; }
        }
      }
      // world bounce
      if (!dead) {
        for (var b = 0; b < cols.length; b++) {
          var col = cols[b]; if (!col.active) continue;
          var t = boxRay(prev, p.vel.clone().normalize(), col, p.vel.length() * dt + p.radius);
          if (t !== null) {
            if (p.kind === 'ricochet' && p.bounces > 0) {
              p.bounces--; p.dmg *= 1.15;
              // compute reflection normal from axis of penetration
              var hitP = prev.clone().addScaledVector(p.vel.clone().normalize(), t);
              var nx = 0, ny = 0, nz = 0;
              var eps = 0.12;
              if (Math.abs(hitP.x - col.min.x) < eps || Math.abs(hitP.x - col.max.x) < eps) nx = 1;
              else if (Math.abs(hitP.y - col.min.y) < eps || Math.abs(hitP.y - col.max.y) < eps) ny = 1;
              else nz = 1;
              var v = p.vel.clone();
              if (nx) v.x = -v.x; else if (ny) v.y = -v.y; else v.z = -v.z;
              p.vel.copy(v); p.pos.copy(hitP).addScaledVector(v.clone().normalize(), 0.25);
              HD.audio.sfx('ricochet'); HD.world.emit(hitP, 6, 0xffd040, 6, 0.12);
              if (col.destructible) gainEnergy(HD.world.damagePlating(col, p.dmg));
            } else {
              if (col.destructible) gainEnergy(HD.world.damagePlating(col, p.dmg));
              HD.world.emit(p.pos, 8, 0xffd040, 7, 0.15);
              dead = true;
            }
            break;
          }
        }
      }
      if (p.pos.y < 0.1) { if (p.bounces > 0) { p.vel.y = Math.abs(p.vel.y); p.bounces--; } else dead = true; }
      p.mesh.position.copy(p.pos);
      if (dead || p.life <= 0 || Math.abs(p.pos.x) > 48 || Math.abs(p.pos.z) > 48) {
        scene.remove(p.mesh); P.projectiles.splice(i, 1);
      }
    }
    // cores
    for (var k = P.cores.length - 1; k >= 0; k--) {
      var c = P.cores[k]; c.life -= dt;
      c.vel.y -= 4 * dt; c.pos.addScaledVector(c.vel, dt);
      if (c.pos.y < 0.45) { c.pos.y = 0.45; c.vel.y *= -0.3; c.vel.x *= 0.8; c.vel.z *= 0.8; }
      if (P.fieldTimer > 0) {
        var to = P.fieldCenter.clone().sub(c.pos);
        if (to.length() < (P.overdrive > 0 ? 22 : 14)) c.vel.addScaledVector(to.normalize(), 18 * dt);
      }
      c.mesh.position.copy(c.pos); c.mesh.rotation.x += dt * 6; c.mesh.rotation.y += dt * 4;
      if (c.life <= 0) detonateCore(c, 0);
    }
    // beams
    for (var bm = P.beams.length - 1; bm >= 0; bm--) {
      var b = P.beams[bm]; b.life -= dt;
      b.mesh.material.opacity = Math.max(0, b.life / 0.4);
      if (b.life <= 0) { scene.remove(b.mesh); P.beams.splice(bm, 1); }
    }
    // magnetic field visual
    if (!P.fieldMesh) {
      P.fieldMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true, transparent: true, opacity: 0.22 }));
      scene.add(P.fieldMesh);
    }
    P.fieldMesh.visible = P.fieldTimer > 0;
    if (P.fieldTimer > 0) {
      P.fieldTimer -= dt;
      P.fieldMesh.position.copy(P.fieldCenter);
      P.fieldMesh.scale.setScalar(P.overdrive > 0 ? 22 : 14);
      P.fieldMesh.rotation.y += dt;
    }
  }

  function melee() {
    if (P.meleeCd > 0) return;
    P.meleeCd = 0.5;
    var o = originDir();
    var parried = HD.enemies.tryParry(P, HD.game.callbacks);
    if (parried > 0) {
      gainEnergy(12 * parried);
      addStyle('SURVIVAL', 'PARRY', 70 * parried, 'PARRY x' + parried);
      return;
    }
    P.parryWindow = 0.18;
    HD.audio.sfx('melee'); P.recoil = 0.7;
    var hits = 0;
    HD.enemies.list().slice().forEach(function (e) {
      var to = e.pos.clone().add(new THREE.Vector3(0, e.height / 2, 0)).sub(o.o);
      if (to.length() < 3.8 + e.radius && to.normalize().dot(o.d) > 0.35) {
        var k = HD.enemies.damage(e, 35, e.pos.clone(), false, o.d.clone().negate(), HD.game.callbacks);
        if (k) onKill(e, false, 'JUDGMENT');
        else { gainEnergy(8); addStyle('AGGRESSION', 'MELEE', 20, ''); }
        hits++;
      }
    });
    if (!hits) {
      // break destructible plating
      var r = rayTargets(o.o, o.d, 3.8, 0.01);
      if (r && r.kind === 'world' && r.col.destructible) gainEnergy(HD.world.damagePlating(r.col, 35));
    }
  }

  function damagePlayer(amount, sourcePos, tag) {
    if (P.dead || P.iFrames > 0) return;
    if (tag === 'PARRY' && P.parryWindow > 0) {
      gainEnergy(12);
      addStyle('SURVIVAL', 'PARRY', 70, 'PARRY');
      HD.audio.sfx('parry');
      P.iFrames = 0.25;
      return;
    }
    P.energy -= amount; P.hurt = 1; P.shake = 0.8;
    P.styleBank *= 0.85; P.chain = 0; P.chainTimer = 0;
    HD.audio.sfx('hurt');
    HD.game.damageFlash();
    if (P.energy <= 0) {
      P.energy = 0; P.dead = true;
      HD.audio.sfx('death');
      HD.game.onDeath();
    } else if (P.energy < 20) {
      HD.audio.sfx('empty');
    }
  }

  function update(dt) {
    P.time += dt;
    var inp = HD.input;
    // camera look
    P.yaw -= inp.look.dx * 0.0025;
    P.pitch = Math.max(-1.48, Math.min(1.48, P.pitch - inp.look.dy * 0.0025));
    inp.look.dx = 0; inp.look.dy = 0;
    P.dir.set(-Math.cos(P.pitch) * Math.sin(P.yaw), Math.sin(P.pitch), -Math.cos(P.pitch) * Math.cos(P.yaw)).normalize();

    // weapon switching
    if (inp.pressed.swap) {
      P.weapon = (P.weapon + 1) % 4; buildView();
      HD.audio.sfx('jump');
    }
    for (var k = 0; k < 4; k++) {
      if (inp.pressed['w' + k]) { P.weapon = k; buildView(); HD.audio.sfx('jump'); }
    }
    for (var i = 0; i < 4; i++) { P.wCd[i] = Math.max(0, P.wCd[i] - dt); P.altCd[i] = Math.max(0, P.altCd[i] - dt); }

    // overdrive timer
    if (P.overdrive > 0) {
      P.overdrive -= dt;
      if (P.overdrive <= 0) endOverdrive();
    } else if (inp.pressed.od && P.odEarned >= 1200) startOverdrive();

    // style decay
    if (P.time - P.lastEvent > 3) P.styleBank = Math.max(0, P.styleBank - P.styleBank * 0.08 * dt);
    P.hurt = Math.max(0, P.hurt - dt * 2.5);

    var ground = { grounded: false, wasAir: false };
    if (!P.dead) ground = updateMovement(dt, ground);

    // combat actions
    if (!P.dead) {
      if (inp.pressed.melee) melee();
      if (inp.pressed.alt) fireAlt();
      if (P.weapon === 2) {
        P.nailTimer -= dt;
        if (inp.fire && P.nailTimer <= 0 && P.wCd[2] <= 0) firePrimary();
      } else if (P.weapon === 3) {
        // railgun: hold to charge, release to fire
        if (inp.fire) { P.railCharging = true; P.railCharge = Math.min(1.1, P.railCharge + dt); }
        else if (P.railCharging) {
          P.railCharging = false;
          if (P.railCharge >= 0.3 && P.wCd[3] <= 0) firePrimary();
          P.railCharge = 0;
        }
      } else if (inp.fire && P.wCd[P.weapon] <= 0) firePrimary();
      updateProjectiles(dt);
    }

    // camera transform
    var eye = P.sliding ? 0.82 : 1.62;
    var bobY = Math.sin(P.bob) * 0.045 * Math.min(1, Math.hypot(P.vel.x, P.vel.z) / 12);
    var sh = P.shake * 0.12;
    camera.position.set(
      P.pos.x + (Math.random() - 0.5) * sh,
      P.pos.y + eye + bobY + (Math.random() - 0.5) * sh,
      P.pos.z + (Math.random() - 0.5) * sh);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = P.yaw;
    camera.rotation.x = P.pitch;
    camera.rotation.z = P.wallNormal ? (P.wallNormal.x !== 0 ? 0.1 * Math.sign(P.wallNormal.x) : 0) : 0;
    camera.fov += ((P.overdrive > 0 ? 98 : 90) - camera.fov) * Math.min(1, dt * 6);
    camera.updateProjectionMatrix();
    view.position.set(0.32 + Math.sin(P.bob * 0.5) * 0.01, -0.26 + Math.cos(P.bob) * 0.012 - P.recoil * 0.04, -0.55 + P.recoil * 0.12);
    view.rotation.x = P.recoil * 0.22;
    inp.clearPress();
  }

  return {
    init: init, reset: reset, update: update, damagePlayer: damagePlayer,
    onKill: onKill, addStyle: addStyle, gainEnergy: gainEnergy, toast: toast,
    P: P, RANKS: RANKS, TITLES: TITLES, THRESH: THRESH, WNAMES: WNAMES, WCOST: WCOST
  };
})();
