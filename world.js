// HELLDRIVE — THE FACTORY arena, geometry, colliders, anchors, particles
window.HD = window.HD || {};
HD.world = (function () {
  var W = {
    scene: null, colliders: [], anchors: [], pods: [], movers: [], conveyors: [],
    destructibles: [], particles: [], particleGroup: null, props: [],
    bounds: { min: -46, max: 46, floor: 0, ceil: 40 }
  };

  function tex(kind) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d');
    if (kind === 'metal') {
      g.fillStyle = '#1c2830'; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = '#0c141a'; g.lineWidth = 4;
      g.strokeRect(2, 2, 124, 124);
      for (var i = 16; i < 128; i += 32) {
        g.fillStyle = '#263842'; g.fillRect(i, 6, 28, 4); g.fillRect(i, 118, 28, 4);
        g.fillStyle = '#0e181f'; g.beginPath(); g.arc(i + 14, 14, 2.5, 0, 7); g.fill();
      }
      g.strokeStyle = 'rgba(0,240,255,0.08)'; g.lineWidth = 1;
      for (var j = 0; j < 128; j += 16) { g.beginPath(); g.moveTo(0, j); g.lineTo(128, j); g.stroke(); }
    } else if (kind === 'hazard') {
      g.fillStyle = '#1a1c1e'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#c96a18';
      for (var k = -128; k < 256; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 16, 0); g.lineTo(k - 48, 128); g.lineTo(k - 64, 128); g.fill(); }
    } else if (kind === 'grate') {
      g.fillStyle = '#0b1216'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#263740';
      for (var x = 0; x < 128; x += 16) g.fillRect(x, 0, 6, 128);
      for (var y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 6);
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }

  function mat(opts) { return new THREE.MeshStandardMaterial(opts); }
  var M = {};

  function box(cx, cy, cz, sx, sy, sz, material, opts) {
    opts = opts || {};
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), material);
    mesh.position.set(cx, cy, cz);
    W.scene.add(mesh);
    var col = {
      min: { x: cx - sx / 2, y: cy - sy / 2, z: cz - sz / 2 },
      max: { x: cx + sx / 2, y: cy + sy / 2, z: cz + sz / 2 },
      mesh: mesh, type: opts.type || 'solid', active: true,
      conveyor: opts.conveyor || null, destructible: opts.destructible || false, hp: 40
    };
    W.colliders.push(col);
    if (opts.conveyor) W.conveyors.push(col);
    if (opts.destructible) W.destructibles.push(col);
    return col;
  }

  function glowStrip(cx, cy, cz, sx, sy, sz, color) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz),
      new THREE.MeshBasicMaterial({ color: color }));
    m.position.set(cx, cy, cz); W.scene.add(m); return m;
  }

  function anchor(x, y, z) {
    var g = new THREE.Group(); g.position.set(x, y, z);
    var core = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 18),
      new THREE.MeshBasicMaterial({ color: 0x00aacc }));
    g.add(core); g.add(ring); W.scene.add(g);
    W.anchors.push({ pos: new THREE.Vector3(x, y, z), mesh: g, ring: ring, cooldown: 0 });
  }

  function spawnPod(x, y, z) {
    var g = new THREE.Group(); g.position.set(x, y, z);
    var base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 0.4, 8), M.dark);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
    g.add(base); g.add(ring); W.scene.add(g);
    W.pods.push({ pos: new THREE.Vector3(x, y + 0.4, z), mesh: ring });
  }

  function build(scene) {
    W.scene = scene;
    scene.background = new THREE.Color(0x060d14);
    scene.fog = new THREE.FogExp2(0x07131c, 0.0105);
    scene.add(new THREE.HemisphereLight(0x4a90b0, 0x1b0e08, 0.75));
    var sun = new THREE.DirectionalLight(0x9fd8ff, 0.85);
    sun.position.set(20, 45, 15); scene.add(sun);
    var warm = new THREE.PointLight(0xff5a1f, 1.3, 70);
    warm.position.set(0, 14, -26); scene.add(warm);
    var cool = new THREE.PointLight(0x00d0ff, 1.1, 70);
    cool.position.set(0, 10, 26); scene.add(cool);

    var tMetal = tex('metal'); tMetal.repeat.set(12, 12);
    var tWall = tex('metal'); tWall.repeat.set(8, 4);
    var tHaz = tex('hazard'); tHaz.repeat.set(6, 1);
    var tGrate = tex('grate'); tGrate.repeat.set(4, 4);

    M.floor = mat({ map: tMetal, roughness: 0.75, metalness: 0.45 });
    M.wall = mat({ map: tWall, roughness: 0.7, metalness: 0.5 });
    M.dark = mat({ color: 0x111a20, roughness: 0.8, metalness: 0.5 });
    M.orange = mat({ map: tHaz, roughness: 0.7, metalness: 0.3 });
    M.grate = mat({ map: tGrate, roughness: 0.6, metalness: 0.6 });
    M.panel = mat({ color: 0x2a3a45, roughness: 0.5, metalness: 0.7 });
    M.crusher = mat({ color: 0x7a3418, roughness: 0.55, metalness: 0.7, emissive: 0x220800 });

    // Main floor + outer walls
    box(0, -1, 0, 96, 2, 96, M.floor);
    box(0, 20, -48, 96, 40, 2, M.wall);
    box(0, 20, 48, 96, 40, 2, M.wall);
    box(-48, 20, 0, 2, 40, 96, M.wall);
    box(48, 20, 0, 2, 40, 96, M.wall);
    // Ceiling beams
    for (var i = -36; i <= 36; i += 18) {
      box(i, 38, 0, 2, 2, 96, M.dark);
      glowStrip(i, 36.8, 0, 0.5, 0.2, 90, 0x00aacc);
    }
    // Perimeter hazard trim
    glowStrip(0, 0.2, -46.8, 92, 0.18, 0.2, 0xff5a1f);
    glowStrip(0, 0.2, 46.8, 92, 0.18, 0.2, 0xff5a1f);

    // Central reactor tower (wall-run + vertical landmark)
    box(0, 13, 0, 8, 26, 8, M.wall);
    box(0, 26.4, 0, 10, 1.2, 10, M.orange);
    for (var yy = 5; yy <= 22; yy += 5) {
      glowStrip(0, yy, 4.1, 7.6, 0.25, 0.12, 0x00f0ff);
      glowStrip(0, yy, -4.1, 7.6, 0.25, 0.12, 0x00f0ff);
      glowStrip(4.1, yy, 0, 0.12, 0.25, 7.6, 0x00f0ff);
      glowStrip(-4.1, yy, 0, 0.12, 0.25, 7.6, 0x00f0ff);
    }

    // Four upper platforms + connecting catwalks (3 vertical tiers)
    var tiers = [
      { x: -26, y: 7, z: -26, sx: 16, sz: 16 },
      { x: 26, y: 7, z: 26, sx: 16, sz: 16 },
      { x: 26, y: 7, z: -26, sx: 16, sz: 16 },
      { x: -26, y: 7, z: 26, sx: 16, sz: 16 }
    ];
    tiers.forEach(function (p) {
      box(p.x, p.y - 0.5, p.z, p.sx, 1, p.sz, M.grate);
      glowStrip(p.x, p.y + 0.05, p.z - p.sz / 2, p.sx, 0.12, 0.12, 0x00f0ff);
      // support pillars (wall-run surfaces)
      box(p.x - 8, 3.5, p.z - 8, 2, 7, 2, M.dark);
      box(p.x + 8, 3.5, p.z + 8, 2, 7, 2, M.dark);
    });
    // Catwalks at y=7
    box(0, 6.5, -26, 40, 1, 4, M.grate);
    box(0, 6.5, 26, 40, 1, 4, M.grate);
    box(-26, 6.5, 0, 4, 1, 40, M.grate);
    box(26, 6.5, 0, 4, 1, 40, M.grate);
    // Tier 2 ledges at y=14
    box(-18, 13.5, 0, 6, 1, 20, M.grate);
    box(18, 13.5, 0, 6, 1, 20, M.grate);
    box(0, 13.5, -18, 20, 1, 6, M.grate);
    box(0, 13.5, 18, 20, 1, 6, M.grate);

    // Sloped ramps to tier 1 (approximated by stepped boxes + a visual wedge)
    function ramp(cx, cz, dirX, dirZ) {
      for (var s = 0; s < 7; s++) {
        var h = (s + 1) * 1.0;
        box(cx + dirX * s * 2.4, h / 2 - 0.5, cz + dirZ * s * 2.4,
          dirX ? 2.5 : 5, h, dirX ? 5 : 2.5, M.orange);
      }
    }
    ramp(-40, -10, 1, 0);
    ramp(40, 10, -1, 0);
    ramp(-10, 40, 0, -1);
    ramp(10, -40, 0, 1);

    // Wall-run pillars scattered around the floor
    var pillars = [[-14, -14], [14, -14], [-14, 14], [14, 14], [-34, 0], [34, 0], [0, -34], [0, 34]];
    pillars.forEach(function (p) {
      box(p[0], 6, p[1], 3.2, 12, 3.2, M.wall);
      glowStrip(p[0], 11.4, p[1], 3.4, 0.3, 3.4, 0xff5a1f);
      anchor(p[0], 16, p[1]);
    });

    // Conveyor belts (add momentum)
    var convs = [
      { x: 0, z: -18, vx: 9, vz: 0 },
      { x: 0, z: 18, vx: -9, vz: 0 },
      { x: -18, z: 0, vx: 0, vz: 9 },
      { x: 18, z: 0, vx: 0, vz: -9 }
    ];
    convs.forEach(function (c) {
      var col = box(c.x, 0.15, c.z, 6, 0.3, 30, M.orange, { type: 'conveyor', conveyor: { x: c.vx, z: c.vz } });
      glowStrip(c.x, 0.32, c.z - 14.6, 6, 0.08, 0.3, 0x00f0ff);
    });

    // Moving crushers (timing + parry practice)
    [ [-26, -26], [26, 26] ].forEach(function (p, idx) {
      var col = box(p[0], 9, p[1], 6, 2.5, 6, M.crusher);
      W.movers.push({ col: col, base: 9, amp: 7.5, speed: 1.3 + idx * 0.25, phase: idx * 2.1, sx: 6, sy: 2.5, sz: 6 });
    });

    // Destructible plating (+Energy)
    var plates = [[-8, 0.6, -30], [8, 0.6, -30], [-8, 0.6, 30], [8, 0.6, 30],
                  [-30, 0.6, -8], [-30, 0.6, 8], [30, 0.6, -8], [30, 0.6, 8]];
    plates.forEach(function (p) {
      var col = box(p[0], p[1], p[2], 2.4, 1.2, 2.4, M.panel, { destructible: true });
      glowStrip(p[0], p[1] + 0.62, p[2], 2.4, 0.08, 2.4, 0x00aacc);
    });

    // Grapple anchors across all tiers
    anchor(0, 30, 0);
    anchor(-26, 16, -26); anchor(26, 16, 26); anchor(26, 16, -26); anchor(-26, 16, 26);
    anchor(0, 20, -34); anchor(0, 20, 34); anchor(-34, 20, 0); anchor(34, 20, 0);
    anchor(-12, 22, -12); anchor(12, 22, 12); anchor(-12, 22, 12); anchor(12, 22, -12);

    // Spawn pods (perimeter + upper)
    spawnPod(0, 7, -40); spawnPod(0, 7, 40); spawnPod(-40, 7, 0); spawnPod(40, 7, 0);
    spawnPod(-26, 7, -26); spawnPod(26, 7, 26); spawnPod(26, 7, -26); spawnPod(-26, 7, 26);
    spawnPod(-18, 14, 0); spawnPod(18, 14, 0);

    // Particle pool
    W.particleGroup = new THREE.Group(); scene.add(W.particleGroup);
    var pGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    for (var n = 0; n < 280; n++) {
      var mesh = new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
      mesh.visible = false; W.particleGroup.add(mesh);
      W.particles.push({ mesh: mesh, life: 0, vel: new THREE.Vector3(), gravity: 14 });
    }
  }

  function emit(pos, count, color, speed, size, gravity) {
    var spawned = 0;
    for (var i = 0; i < W.particles.length && spawned < count; i++) {
      var p = W.particles[i];
      if (p.life > 0) continue;
      p.life = 0.35 + Math.random() * 0.55;
      p.maxLife = p.life;
      p.mesh.visible = true;
      p.mesh.position.copy(pos);
      p.mesh.material.color.setHex(color);
      var s = size || 0.18;
      p.mesh.scale.set(s / 0.18, s / 0.18, s / 0.18);
      p.vel.set((Math.random() - 0.5) * 2, (Math.random() - 0.2) * 2, (Math.random() - 0.5) * 2)
        .normalize().multiplyScalar(speed * (0.4 + Math.random() * 0.8));
      p.gravity = gravity === undefined ? 14 : gravity;
      spawned++;
    }
  }

  function update(dt, t) {
    for (var i = 0; i < W.movers.length; i++) {
      var m = W.movers[i];
      var y = m.base + Math.sin(t * m.speed + m.phase) * m.amp;
      m.col.mesh.position.y = y;
      m.col.min.y = y - m.sy / 2; m.col.max.y = y + m.sy / 2;
    }
    for (var a = 0; a < W.anchors.length; a++) {
      var an = W.anchors[a];
      an.mesh.rotation.y += dt * 1.2;
      an.ring.rotation.x = Math.sin(t * 1.5 + a) * 0.4;
      if (an.cooldown > 0) an.cooldown -= dt;
    }
    for (var p = 0; p < W.particles.length; p++) {
      var pt = W.particles[p];
      if (pt.life <= 0) continue;
      pt.life -= dt;
      if (pt.life <= 0) { pt.mesh.visible = false; continue; }
      pt.vel.y -= pt.gravity * dt;
      pt.mesh.position.addScaledVector(pt.vel, dt);
      var f = pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(Math.max(0.05, f * 1.2));
    }
  }

  function damagePlating(col, dmg) {
    if (!col.active) return 0;
    col.hp -= dmg;
    if (col.hp <= 0) {
      col.active = false; col.mesh.visible = false;
      emit(col.mesh.position, 14, 0x00f0ff, 9, 0.22);
      return 3;
    }
    return 1;
  }

  return { build: build, update: update, emit: emit, damagePlating: damagePlating,
           colliders: function () { return W.colliders; },
           conveyors: function () { return W.conveyors; },
           anchors: function () { return W.anchors; },
           pods: function () { return W.pods; },
           particles: function () { return W.particles; } };
})();
