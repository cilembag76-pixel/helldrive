// HELLDRIVE — Enemy roster, AI, telegraphs, projectiles
window.HD = window.HD || {};
HD.enemies = (function () {
  var list = [], projectiles = [], scene = null, group = null, nextId = 1;
  var PROJ_GEO = new THREE.SphereGeometry(0.28, 8, 6);
  var SPEC = {
    HOUND:    { hp: 70,  speed: 14, radius: 0.95, height: 1.6, head: 1.1, energy: 18, color: 0xff3a2a },
    WATCHER:  { hp: 90,  speed: 5,  radius: 1.05, height: 2.0, head: 0.0, energy: 22, color: 0x00d8ff },
    BRUTE:    { hp: 340, speed: 6,  radius: 1.75, height: 3.4, head: 2.4, energy: 35, color: 0xff6a1f },
    MIMIC:    { hp: 160, speed: 12, radius: 1.0,  height: 2.1, head: 1.5, energy: 28, color: 0xff30c0 },
    EXECUTOR: { hp: 600, speed: 11, radius: 1.25, height: 3.0, head: 2.2, energy: 50, color: 0xffffff },
    CHOIR:    { hp: 420, speed: 4,  radius: 1.5,  height: 3.2, head: 1.2, energy: 45, color: 0xd040ff }
  };

  function init(sc) {
    scene = sc; group = new THREE.Group(); scene.add(group);
  }
  function clear() {
    for (var i = 0; i < list.length; i++) group.remove(list[i].mesh);
    for (var j = 0; j < projectiles.length; j++) group.remove(projectiles[j].mesh);
    list = []; projectiles = [];
  }

  function makeMesh(type) {
    var g = new THREE.Group();
    var dark = new THREE.MeshStandardMaterial({ color: 0x1a242b, metalness: 0.7, roughness: 0.45 });
    var plate = new THREE.MeshStandardMaterial({ color: 0x384a56, metalness: 0.65, roughness: 0.5 });
    var glow = new THREE.MeshBasicMaterial({ color: SPEC[type].color });
    function part(geo, mat, x, y, z, rx, ry, rz) {
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; if (rz) m.rotation.z = rz;
      g.add(m); return m;
    }
    if (type === 'HOUND') {
      part(new THREE.BoxGeometry(1.1, 0.7, 2.0), dark, 0, 0.9, 0);
      part(new THREE.BoxGeometry(0.9, 0.55, 0.8), plate, 0, 1.15, 0.9);
      part(new THREE.BoxGeometry(0.25, 0.18, 0.12), glow, -0.24, 1.25, 1.32);
      part(new THREE.BoxGeometry(0.25, 0.18, 0.12), glow, 0.24, 1.25, 1.32);
      [[-0.45, -0.7], [0.45, -0.7], [-0.45, 0.7], [0.45, 0.7]].forEach(function (p) {
        part(new THREE.BoxGeometry(0.24, 0.9, 0.24), plate, p[0], 0.45, p[1]);
      });
    } else if (type === 'WATCHER') {
      part(new THREE.OctahedronGeometry(0.85, 0), plate, 0, 0, 0);
      part(new THREE.TorusGeometry(1.15, 0.08, 6, 16), glow, 0, 0, 0, Math.PI / 2);
      part(new THREE.SphereGeometry(0.3, 8, 6), glow, 0, 0, 0.85);
    } else if (type === 'BRUTE') {
      part(new THREE.BoxGeometry(2.4, 2.0, 1.5), dark, 0, 1.8, 0);
      part(new THREE.BoxGeometry(2.6, 1.3, 0.45), plate, 0, 2.0, 0.9); // front shield
      part(new THREE.BoxGeometry(1.0, 0.8, 0.9), plate, 0, 3.0, 0.2);
      part(new THREE.BoxGeometry(0.7, 0.16, 0.12), glow, 0, 3.1, 0.65);
      part(new THREE.BoxGeometry(0.9, 1.4, 0.9), dark, -1.5, 1.6, 0);
      part(new THREE.BoxGeometry(0.9, 1.4, 0.9), dark, 1.5, 1.6, 0);
      part(new THREE.BoxGeometry(0.8, 1.2, 0.8), dark, -0.65, 0.6, 0);
      part(new THREE.BoxGeometry(0.8, 1.2, 0.8), dark, 0.65, 0.6, 0);
    } else if (type === 'MIMIC') {
      part(new THREE.BoxGeometry(0.8, 1.2, 0.55), dark, 0, 1.3, 0);
      part(new THREE.BoxGeometry(0.55, 0.55, 0.55), plate, 0, 2.15, 0);
      part(new THREE.BoxGeometry(0.4, 0.1, 0.1), glow, 0, 2.2, 0.3);
      part(new THREE.BoxGeometry(0.22, 1.0, 0.22), glow, -0.55, 1.25, 0);
      part(new THREE.BoxGeometry(0.22, 1.0, 0.22), glow, 0.55, 1.25, 0);
      part(new THREE.BoxGeometry(0.25, 0.9, 0.25), dark, -0.24, 0.45, 0);
      part(new THREE.BoxGeometry(0.25, 0.9, 0.25), dark, 0.24, 0.45, 0);
    } else if (type === 'EXECUTOR') {
      part(new THREE.BoxGeometry(1.4, 1.8, 0.9), dark, 0, 1.7, 0);
      part(new THREE.BoxGeometry(0.8, 0.75, 0.8), plate, 0, 2.9, 0);
      part(new THREE.BoxGeometry(0.65, 0.16, 0.12), glow, 0, 2.95, 0.45);
      part(new THREE.BoxGeometry(1.9, 0.4, 1.1), plate, 0, 2.45, 0);
      part(new THREE.BoxGeometry(0.14, 2.2, 0.34), glow, -1.15, 1.45, 0.4, 0, 0, 0.2);
      part(new THREE.BoxGeometry(0.14, 2.2, 0.34), glow, 1.15, 1.45, 0.4, 0, 0, -0.2);
      part(new THREE.BoxGeometry(0.45, 1.2, 0.45), dark, -0.4, 0.6, 0);
      part(new THREE.BoxGeometry(0.45, 1.2, 0.45), dark, 0.4, 0.6, 0);
    } else if (type === 'CHOIR') {
      part(new THREE.IcosahedronGeometry(1.0, 0), plate, 0, 0, 0);
      part(new THREE.TorusGeometry(1.6, 0.09, 6, 20), glow, 0, 0, 0, Math.PI / 2.4);
      part(new THREE.TorusGeometry(1.35, 0.07, 6, 20), glow, 0, 0, 0, -Math.PI / 3);
      part(new THREE.SphereGeometry(0.42, 8, 6), glow, 0, 0, 0.75);
    }
    return g;
  }

  function spawn(type, pos, cb) {
    var s = SPEC[type];
    var hp = s.hp;
    if (HD.game && HD.game.diff === 0) hp *= 0.8;
    if (HD.player && HD.player.P.overdrive > 0) hp *= 0.75; // OVERDRIVE fragility
    var e = {
      id: nextId++, type: type, hp: hp, maxHp: hp,
      pos: pos.clone(), vel: new THREE.Vector3(),
      radius: s.radius, height: s.height, headY: s.head,
      speed: s.speed, energy: s.energy, color: s.color,
      mesh: makeMesh(type), state: 'idle', timer: 0.5 + Math.random(),
      cooldown: 1 + Math.random(), flash: 0, stun: 0,
      face: new THREE.Vector3(0, 0, 1), addsSpawned: 0, baseY: pos.y,
      strafe: Math.random() < 0.5 ? 1 : -1, mimicAbilities: [], ghost: 0
    };
    e.mesh.position.copy(e.pos);
    group.add(e.mesh); list.push(e);
    HD.world.emit(e.pos, 10, 0xff5a1f, 6, 0.18);
    if (cb && cb.onSpawn) cb.onSpawn(e);
    return e;
  }

  function fireProjectile(from, dir, speed, dmg, color, radius, aoe) {
    var m = new THREE.Mesh(PROJ_GEO, new THREE.MeshBasicMaterial({ color: color }));
    m.position.copy(from); m.scale.setScalar((radius || 0.28) / 0.28);
    group.add(m);
    projectiles.push({ mesh: m, pos: from.clone(), vel: dir.clone().normalize().multiplyScalar(speed),
      dmg: dmg, life: 4, reflected: false, aoe: aoe || 0, color: color });
  }

  function damage(e, amount, hitPos, isHead, fromDir, cb) {
    if (e.hp <= 0) return false;
    var dmg = amount;
    // BRUTE front armor
    if (e.type === 'BRUTE' && fromDir) {
      var toAttacker = fromDir.clone().setY(0).normalize();
      if (toAttacker.dot(e.face) > 0.5) dmg *= 0.5;
    }
    if (HD.player && HD.player.P.overdrive > 0) dmg *= 1.15;
    e.hp -= dmg; e.flash = 0.1;
    HD.world.emit(hitPos || e.pos, isHead ? 10 : 5, isHead ? 0xffd040 : 0xff6a2a, 7, 0.14);
    if (e.hp <= 0) {
      HD.world.emit(e.pos, 24, e.color, 13, 0.25);
      HD.world.emit(e.pos, 10, 0x00f0ff, 9, 0.2);
      group.remove(e.mesh);
      var idx = list.indexOf(e); if (idx >= 0) list.splice(idx, 1);
      return true;
    }
    // knockback
    if (fromDir && e.type !== 'BRUTE' && e.type !== 'EXECUTOR' && e.type !== 'CHOIR')
      e.vel.addScaledVector(fromDir, e.type === 'HOUND' ? 6 : 3);
    return false;
  }

  function occluded(a, b) {
    var dir = b.clone().sub(a), dist = dir.length(); dir.normalize();
    var cols = HD.world.colliders();
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i]; if (!c.active || c.type === 'conveyor') continue;
      // ray-AABB slab test
      var tmin = 0, tmax = dist, hit = true;
      for (var ax = 0; ax < 3; ax++) {
        var k = ['x', 'y', 'z'][ax], o = a[k], d = dir[k];
        if (Math.abs(d) < 1e-6) { if (o < c.min[k] || o > c.max[k]) { hit = false; break; } }
        else {
          var t1 = (c.min[k] - o) / d, t2 = (c.max[k] - o) / d;
          if (t1 > t2) { var tmp = t1; t1 = t2; t2 = tmp; }
          tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
          if (tmin > tmax) { hit = false; break; }
        }
      }
      if (hit && tmin < dist - 0.6) return true;
    }
    return false;
  }

  function update(dt, player, cb) {
    var od = player.overdrive > 0;
    var aggro = od ? 1.2 : (HD.game && HD.game.diff === 2 ? 1.3 : HD.game && HD.game.diff === 0 ? 0.8 : 1);
    var target = player.pos.clone().add(new THREE.Vector3(0, 1.1, 0));
    var toPlayer = new THREE.Vector3();

    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      e.timer -= dt; e.cooldown -= dt; e.flash = Math.max(0, e.flash - dt);
      if (e.stun > 0) { e.stun -= dt; e.vel.multiplyScalar(0.85); e.pos.addScaledVector(e.vel, dt); e.mesh.position.copy(e.pos); continue; }
      toPlayer.copy(target).sub(e.pos);
      var dist = toPlayer.length();
      var flat = new THREE.Vector3(toPlayer.x, 0, toPlayer.z);
      var fdist = flat.length();
      if (fdist > 0.01) e.face.copy(flat).normalize();
      var hasLOS = !occluded(e.pos.clone().add(new THREE.Vector3(0, 0.8, 0)), target);
      e.mesh.rotation.y = Math.atan2(e.face.x, e.face.z);
      // flash feedback
      var emissiveBoost = e.flash > 0;

      if (e.type === 'HOUND') {
        if (e.state === 'telegraph') {
          e.vel.multiplyScalar(0.8);
          if (e.timer <= 0) {
            e.state = 'leap'; e.timer = 0.5;
            e.vel.copy(flat.normalize()).multiplyScalar(24).setY(9);
          }
        } else if (e.state === 'leap') {
          e.vel.y -= 26 * dt;
          if (dist < e.radius + 1.0 && cb.damagePlayer) cb.damagePlayer(22, e.pos);
          if (e.timer <= 0 || e.pos.y < 0.6) { e.state = 'idle'; e.cooldown = 1.4 / aggro; }
        } else {
          e.vel.x = e.face.x * e.speed; e.vel.z = e.face.z * e.speed;
          if (fdist < 12 && e.cooldown <= 0 && hasLOS) { e.state = 'telegraph'; e.timer = 0.35 / aggro; }
        }
        if (dist < e.radius + 0.8 && e.state !== 'leap' && e.cooldown <= 0) {
          cb.damagePlayer(18, e.pos); e.cooldown = 1.1 / aggro;
        }
      } else if (e.type === 'WATCHER') {
        var desiredY = Math.max(6, Math.min(12, player.pos.y + 7));
        e.vel.y = (desiredY - e.pos.y) * 2.2;
        var side = new THREE.Vector3(-e.face.z, 0, e.face.x).multiplyScalar(e.strafe * 4);
        e.vel.x = e.face.x * (fdist > 20 ? 5 : -2) + side.x;
        e.vel.z = e.face.z * (fdist > 20 ? 5 : -2) + side.z;
        if (e.state === 'charge') {
          e.vel.multiplyScalar(0.35);
          if (e.timer <= 0) {
            e.state = 'idle'; e.cooldown = 2.4 / aggro;
            if (hasLOS) {
              var d = toPlayer.clone().normalize();
              fireProjectile(e.pos.clone().addScaledVector(d, 1.2), d, 32 * aggro, 18, 0xff2244, 0.32, 0);
              HD.audio.sfx('laser');
            }
          }
        } else if (e.cooldown <= 0 && hasLOS && fdist < 42) {
          e.state = 'charge'; e.timer = 0.95 / aggro;
        }
      } else if (e.type === 'BRUTE') {
        e.vel.x = e.face.x * e.speed; e.vel.z = e.face.z * e.speed;
        if (e.state === 'slamWind') {
          e.vel.multiplyScalar(0.2);
          if (e.timer <= 0) {
            e.state = 'idle'; e.cooldown = 2.6 / aggro;
            HD.world.emit(e.pos, 22, 0xff6a1f, 11, 0.28);
            HD.audio.sfx('explode');
            if (dist < 7.5) cb.damagePlayer(30, e.pos);
          }
        } else if (e.cooldown <= 0 && fdist < 9) {
          e.state = 'slamWind'; e.timer = 0.6 / aggro;
        } else if (e.cooldown <= 0 && hasLOS && fdist > 9 && fdist < 40) {
          e.cooldown = 3.2 / aggro;
          var md = toPlayer.clone().normalize();
          fireProjectile(e.pos.clone().add(new THREE.Vector3(0, 2.8, 0)), md, 18 * aggro, 22, 0xff8a20, 0.45, 4.5);
          HD.audio.sfx('revolver');
        }
      } else if (e.type === 'MIMIC') {
        var copy = player.moveHistory.length ? player.moveHistory[player.moveHistory.length - 1] : 'run';
        if (e.state === 'ghost') {
          e.vel.multiplyScalar(0.7);
          if (e.timer <= 0) {
            e.state = 'copy'; e.timer = 0.45; e.ghost = 1;
            // Feint punish: if player switched abilities, mimic overshoots
            if (player.moveHistory.length > 1 && player.moveHistory[player.moveHistory.length - 2] !== copy) {
              e.vel.copy(e.face).multiplyScalar(34);
            } else e.vel.copy(e.face).multiplyScalar(24);
            for (var n = -1; n <= 1; n++) {
              var nd = toPlayer.clone().normalize(); nd.applyAxisAngle(new THREE.Vector3(0, 1, 0), n * 0.09);
              fireProjectile(e.pos.clone().add(new THREE.Vector3(0, 1.6, 0)), nd, 28 * aggro, 8, 0xff30c0, 0.2, 0);
            }
          }
        } else if (e.state === 'copy') {
          e.vel.y -= 18 * dt;
          if (e.timer <= 0) { e.state = 'idle'; e.cooldown = 1.9 / aggro; }
        } else {
          e.vel.x = e.face.x * e.speed; e.vel.z = e.face.z * e.speed;
          var sideM = new THREE.Vector3(-e.face.z, 0, e.face.x).multiplyScalar(e.strafe * 5);
          e.vel.x += sideM.x; e.vel.z += sideM.z;
          if (e.cooldown <= 0 && hasLOS && fdist < 30) { e.state = 'ghost'; e.timer = 0.25; }
        }
        // wall overshoot stun
        if (e.state === 'copy') {
          var test = e.pos.clone().addScaledVector(e.vel, dt);
          if (test.x < -45 || test.x > 45 || test.z < -45 || test.z > 45) {
            e.stun = 1.2; e.state = 'idle'; e.cooldown = 1.5; e.vel.set(0, 0, 0);
            HD.world.emit(e.pos, 12, 0xff30c0, 8, 0.2);
          }
        }
      } else if (e.type === 'EXECUTOR') {
        if (e.hp < e.maxHp * 0.5 && e.addsSpawned === 0) {
          e.addsSpawned = 1;
          spawn('HOUND', e.pos.clone().add(new THREE.Vector3(3, 0, 0)), cb);
          spawn('HOUND', e.pos.clone().add(new THREE.Vector3(-3, 0, 0)), cb);
          HD.audio.sfx('spawn');
        }
        if (e.state === 'dashWind') {
          e.vel.multiplyScalar(0.3);
          if (e.timer <= 0) { e.state = 'dash'; e.timer = 0.5; e.vel.copy(e.face).multiplyScalar(26 * aggro); }
        } else if (e.state === 'dash') {
          if (dist < e.radius + 1.2 && e.cooldown <= 0) { cb.damagePlayer(28, e.pos); e.cooldown = 1.5; }
          if (e.timer <= 0) { e.state = 'idle'; e.cooldown = 1.9 / aggro; }
        } else {
          e.vel.x = e.face.x * e.speed; e.vel.z = e.face.z * e.speed;
          if (e.cooldown <= 0 && fdist < 22 && hasLOS) { e.state = 'dashWind'; e.timer = 0.45 / aggro; }
        }
      } else if (e.type === 'CHOIR') {
        var hoverY = Math.max(7, Math.min(14, player.pos.y + 8));
        e.vel.y = (hoverY - e.pos.y) * 1.8;
        var drift = new THREE.Vector3(-e.face.z, 0, e.face.x).multiplyScalar(e.strafe * 3.5);
        e.vel.x = drift.x + (fdist > 26 ? e.face.x * 3 : -e.face.x * 2);
        e.vel.z = drift.z + (fdist > 26 ? e.face.z * 3 : -e.face.z * 2);
        if (fdist < 12) player.slowTimer = Math.max(player.slowTimer, 0.25);
        if (e.state === 'chant') {
          e.vel.multiplyScalar(0.4);
          if (e.timer <= 0) {
            e.state = 'idle'; e.timer = 3.4 / aggro;
            var adds = list.filter(function (x) { return x.type === 'HOUND' || x.type === 'WATCHER'; }).length;
            if (adds < 4) {
              var t = Math.random() < 0.6 ? 'HOUND' : 'WATCHER';
              var off = new THREE.Vector3((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 8);
              var np = e.pos.clone().add(off); np.y = Math.max(0.5, Math.min(np.y, 8));
              spawn(t, np, cb); HD.audio.sfx('spawn');
            }
          }
        } else if (e.timer <= 0) {
          e.state = 'chant'; e.timer = 0.8 / aggro; HD.audio.sfx('spawn');
        }
      }

      // Integrate with simple separation from other enemies
      for (var j = 0; j < list.length; j++) {
        if (j === i) continue;
        var o = list[j], dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z;
        var d2 = dx * dx + dz * dz, minD = e.radius + o.radius + 0.3;
        if (d2 > 0.001 && d2 < minD * minD) {
          var f = (minD - Math.sqrt(d2)) / minD * 12;
          e.vel.x += dx / Math.sqrt(d2) * f * dt;
          e.vel.z += dz / Math.sqrt(d2) * f * dt;
        }
      }
      // Gravity for ground enemies
      if (e.type === 'HOUND' || e.type === 'MIMIC' || e.type === 'EXECUTOR' || e.type === 'BRUTE') e.vel.y -= 26 * dt;
      e.pos.addScaledVector(e.vel, dt);
      if (e.pos.y < e.height / 2) { e.pos.y = e.height / 2; e.vel.y = 0; }
      e.pos.x = Math.max(-44, Math.min(44, e.pos.x));
      e.pos.z = Math.max(-44, Math.min(44, e.pos.z));
      e.pos.y = Math.min(36, e.pos.y);
      e.mesh.position.copy(e.pos);
      if (emissiveBoost) e.mesh.scale.setScalar(1.06); else e.mesh.scale.setScalar(1);
    }

    // Enemy projectiles
    var fld = player.fieldTimer > 0 ? player.fieldCenter : null;
    var fldR = od ? 22 : 14;
    for (var p = projectiles.length - 1; p >= 0; p--) {
      var pr = projectiles[p];
      pr.life -= dt;
      if (fld && !pr.reflected && pr.pos.distanceTo(fld) < fldR) {
        pr.reflected = true;
        pr.mesh.material.color.setHex(0x00f0ff);
        var nearest = null, nd2 = 1e9;
        for (var q = 0; q < list.length; q++) {
          var d3 = list[q].pos.distanceToSquared(pr.pos);
          if (d3 < nd2) { nd2 = d3; nearest = list[q]; }
        }
        if (nearest) pr.vel.copy(nearest.pos.clone().add(new THREE.Vector3(0, 1, 0)).sub(pr.pos)).normalize().multiplyScalar(pr.vel.length() * 1.5);
        else pr.vel.negate().multiplyScalar(1.5);
        HD.audio.sfx('parry');
      }
      pr.pos.addScaledVector(pr.vel, dt);
      pr.mesh.position.copy(pr.pos);
      var hit = false;
      if (pr.reflected) {
        for (var r = 0; r < list.length; r++) {
          if (pr.pos.distanceTo(list[r].pos.clone().add(new THREE.Vector3(0, list[r].height / 2, 0))) < list[r].radius + 0.5) {
            var killed = damage(list[r], pr.dmg * 2, pr.pos, false, pr.vel.clone().negate(), cb);
            if (killed && cb && cb.onReflectKill) cb.onReflectKill(list[r]);
            hit = true; break;
          }
        }
      } else if (pr.pos.distanceTo(target) < 1.2 && cb.damagePlayer) {
        cb.damagePlayer(pr.dmg, pr.pos, 'PARRY'); hit = true;
      }
      if (occluded(pr.pos.clone().sub(pr.vel.clone().normalize().multiplyScalar(0.4)), pr.pos)) hit = true;
      if (hit || pr.life <= 0 || Math.abs(pr.pos.x) > 47 || Math.abs(pr.pos.z) > 47 || pr.pos.y < 0) {
        if (pr.aoe > 0 && hit) {
          HD.world.emit(pr.pos, 16, pr.color, 10, 0.24);
          HD.audio.sfx('explode');
          if (!pr.reflected && pr.pos.distanceTo(target) < pr.aoe) cb.damagePlayer(pr.dmg * 0.7, pr.pos);
        }
        group.remove(pr.mesh); projectiles.splice(p, 1);
      }
    }
  }

  // Parry: reflect enemy projectiles within 4.5u in front of player
  function tryParry(player, cb) {
    var count = 0;
    var fwd = player.dir.clone();
    for (var i = projectiles.length - 1; i >= 0; i--) {
      var pr = projectiles[i];
      if (pr.reflected) continue;
      var to = pr.pos.clone().sub(player.pos.clone().add(new THREE.Vector3(0, 1.2, 0)));
      if (to.length() < 5.5 && to.normalize().dot(fwd) > 0.35) {
        pr.reflected = true;
        pr.mesh.material.color.setHex(0x00f0ff);
        var best = null, bd = 1e9;
        for (var k = 0; k < list.length; k++) {
          var d = list[k].pos.distanceToSquared(pr.pos);
          if (d < bd) { bd = d; best = list[k]; }
        }
        if (best) pr.vel.copy(best.pos.clone().sub(pr.pos).normalize()).multiplyScalar(pr.vel.length() * 2);
        else pr.vel.negate().multiplyScalar(2);
        count++;
      }
    }
    // parry melee/leaping enemies in front
    for (var e = 0; e < list.length; e++) {
      var en = list[e];
      var tv = en.pos.clone().sub(player.pos);
      if (tv.length() < 5.5 && tv.normalize().dot(fwd) > 0.3 && (en.state === 'leap' || en.state === 'dash' || en.state === 'dashWind')) {
        en.stun = 1.5; en.state = 'idle'; en.vel.set(0, 0, 0);
        if (en.type === 'EXECUTOR') en.stun = 2.5;
        count++;
      }
    }
    if (count > 0) { HD.audio.sfx('parry'); if (cb && cb.onParry) cb.onParry(count); }
    return count;
  }

  // Magnetic field pulls loose enemy projectiles even outside strict parry
  function reflectAllInField(player) {
    if (player.fieldTimer <= 0) return;
    var center = player.fieldCenter, R = player.overdrive > 0 ? 22 : 14;
    for (var i = 0; i < projectiles.length; i++) {
      var pr = projectiles[i];
      if (!pr.reflected && pr.pos.distanceTo(center) < R) {
        pr.reflected = true;
        pr.mesh.material.color.setHex(0x00f0ff);
        pr.vel.negate().multiplyScalar(1.5);
      }
    }
  }

  return {
    init: init, clear: clear, spawn: spawn, damage: damage, update: update,
    tryParry: tryParry, reflectAllInField: reflectAllInField, occluded: occluded,
    list: function () { return list; }, projectiles: function () { return projectiles; },
    spec: SPEC
  };
})();
