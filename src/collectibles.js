/**
 * Moedas douradas e power-ups temáticos de futebol.
 */
(function (App) {
  const { CONFIG, getLaneX } = App;

  class CollectibleManager {
    constructor(scene) {
      this.scene = scene;
      this.items = [];
      this.lastPowerupTime = -99;
      this.elapsedTime = 0;

      this.shared = {
        coinGeo: new THREE.CylinderGeometry(0.36, 0.36, 0.1, 14),
        coinMat: new THREE.MeshLambertMaterial({ color: 0xffcf33, emissive: 0x4a3200 }),
        turboMat: new THREE.MeshLambertMaterial({ color: 0xfacc15, emissive: 0x6b4800 }),
        magnetMat: new THREE.MeshLambertMaterial({ color: 0xf43f5e, emissive: 0x5c0a1a }),
        shieldMat: new THREE.MeshLambertMaterial({ color: 0x2de2e6, emissive: 0x064f54 }),
        multiplierMat: new THREE.MeshLambertMaterial({ color: 0xa855f7, emissive: 0x3b0764 }),
        haloMat: new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.4,
        }),
      };
    }

    reset() {
      for (const item of this.items) {
        this.scene.remove(item.mesh);
      }
      this.items = [];
      this.lastPowerupTime = -99;
      this.elapsedTime = 0;
    }

    spawnForPattern(zPos, obstaclesInPattern) {
      if (Math.random() > CONFIG.spawner.coinChance) return;

      const byLane = new Map();
      for (const obs of obstaclesInPattern) {
        byLane.set(obs.lane, obs.type);
      }

      const freeLanes = [0, 1, 2].filter((l) => !byLane.has(l));
      const lowLanes = [0, 1, 2].filter((l) => {
        const t = byLane.get(l);
        return t === 'cones' || t === 'hurdle';
      });
      const highLanes = [0, 1, 2].filter((l) => byLane.get(l) === 'overhead');

      if (lowLanes.length > 0 && Math.random() < 0.55) {
        const lane = lowLanes[Math.floor(Math.random() * lowLanes.length)];
        this._spawnJumpArc(lane, zPos);
      } else if (highLanes.length > 0 && Math.random() < 0.65) {
        const lane = highLanes[Math.floor(Math.random() * highLanes.length)];
        this._spawnLine(lane, zPos, 0.52, 5);
      } else if (freeLanes.length > 0) {
        const lane = freeLanes[Math.floor(Math.random() * freeLanes.length)];
        if (freeLanes.length >= 2 && Math.random() < 0.35) {
          this._spawnDiagonal(freeLanes[0], freeLanes[1], zPos);
        } else {
          this._spawnLine(lane, zPos, 0.85, 5);
        }
      }

      const canSpawnPowerup = this.elapsedTime - this.lastPowerupTime >= CONFIG.spawner.powerupCooldown;
      if (canSpawnPowerup && Math.random() < CONFIG.spawner.powerupChance) {
        const targetLane =
          freeLanes.length > 0
            ? freeLanes[Math.floor(Math.random() * freeLanes.length)]
            : lowLanes[0];

        if (targetLane !== undefined) {
          const y = byLane.has(targetLane) ? 2.75 : 1.05;
          const kinds = ['turbo', 'magnet', 'shield', 'multiplier'];
          const pKind = kinds[Math.floor(Math.random() * kinds.length)];
          this._spawnPowerup(pKind, targetLane, zPos - 5.5, y);
          this.lastPowerupTime = this.elapsedTime;
        }
      }
    }

    _spawnLine(lane, centerZ, y, count) {
      const x = getLaneX(lane);
      const step = 2.2;
      const startZ = centerZ - ((count - 1) * step) / 2;
      for (let i = 0; i < count; i++) {
        this._createCoin(x, y, startZ + i * step);
      }
    }

    _spawnJumpArc(lane, centerZ) {
      const x = getLaneX(lane);
      // Alinhado à parábola real do pulo (pico em player.y ≈ 2.89) sobre obstáculos baixos
      const offsets = [-5.0, -2.5, 0, 2.5, 5.0];
      const heights = [2.25, 2.9, 3.25, 2.9, 2.25];
      for (let i = 0; i < offsets.length; i++) {
        this._createCoin(x, heights[i], centerZ + offsets[i]);
      }
    }

    _spawnDiagonal(fromLane, toLane, centerZ) {
      const x1 = getLaneX(fromLane);
      const x2 = getLaneX(toLane);
      const count = 5;
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1);
        const x = THREE.MathUtils.lerp(x1, x2, t);
        this._createCoin(x, 0.85, centerZ - 4 + i * 2.0);
      }
    }

    _createCoin(x, y, z) {
      const mesh = new THREE.Mesh(this.shared.coinGeo, this.shared.coinMat);
      mesh.rotation.z = Math.PI / 2;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      this.scene.add(mesh);

      this.items.push({
        kind: 'coin',
        x,
        y,
        z,
        baseY: y,
        mesh,
      });
    }

    _spawnPowerup(kind, lane, z, y) {
      const x = getLaneX(lane);
      const group = new THREE.Group();

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.06, 8, 20),
        this.shared.haloMat
      );
      group.add(ring);

      if (kind === 'turbo') {
        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.34), this.shared.turboMat);
        sole.position.y = -0.08;
        group.add(sole);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.3), this.shared.turboMat);
        upper.position.set(-0.08, 0.08, 0);
        group.add(upper);
      } else if (kind === 'magnet') {
        const uShape = new THREE.Mesh(
          new THREE.TorusGeometry(0.3, 0.1, 8, 16, Math.PI),
          this.shared.magnetMat
        );
        uShape.rotation.z = Math.PI;
        group.add(uShape);
      } else if (kind === 'multiplier') {
        // Duas moedas cruzadas roxo/dourado simbolizando Multiplicador 2x
        const coinA = new THREE.Mesh(this.shared.coinGeo, this.shared.multiplierMat);
        coinA.rotation.z = Math.PI / 2;
        coinA.position.x = -0.14;
        group.add(coinA);
        const coinB = new THREE.Mesh(this.shared.coinGeo, this.shared.coinMat);
        coinB.rotation.z = Math.PI / 2;
        coinB.position.x = 0.14;
        group.add(coinB);
      } else {
        const shield = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.38, 0),
          this.shared.shieldMat
        );
        group.add(shield);
      }

      group.position.set(x, y, z);
      this.scene.add(group);

      this.items.push({
        kind,
        x,
        y,
        z,
        baseY: y,
        mesh: group,
      });
    }

    update(dt, speed, player, activePowerups, onCollect) {
      this.elapsedTime += dt;
      const moveZ = speed * dt;
      const magnetActive = activePowerups.magnet > 0;
      const playerCenterY = player.y + (player.isSliding ? 0.5 : 1.0);

      const collectMinY = player.y - 0.55;
      const collectMaxY = player.y + (player.isSliding ? 1.15 : 1.98);
      const collectZ = 1.15 + moveZ * 0.7;

      for (let i = this.items.length - 1; i >= 0; i--) {
        const item = this.items[i];
        item.z += moveZ;

        if (item.kind === 'coin' && magnetActive) {
          const dx = player.x - item.x;
          const dy = playerCenterY - item.y;
          const dz = 0 - item.z;
          const dist = Math.hypot(dx, dy, dz);
          if (dist < CONFIG.powerups.magnetRadius && dist > 0.05) {
            const pull = Math.min(1, 13 * dt);
            item.x += dx * pull;
            item.y += dy * pull;
            item.z += dz * pull;
          }
        }

        item.mesh.rotation.y += dt * (item.kind === 'coin' ? 3.8 : 2.6);
        const bob = Math.sin(this.elapsedTime * 4.5 + i) * 0.09;
        item.mesh.position.set(item.x, item.y + bob, item.z);

        const dx = Math.abs(player.x - item.x);
        const dz = Math.abs(0 - item.z);
        const hitY = item.y >= collectMinY && item.y <= collectMaxY;

        if (dx < 1.1 && hitY && dz < collectZ) {
          this.scene.remove(item.mesh);
          this.items.splice(i, 1);
          onCollect(item.kind);
          continue;
        }

        if (item.z > CONFIG.spawner.despawnBehind) {
          this.scene.remove(item.mesh);
          this.items.splice(i, 1);
        }
      }
    }
  }

  App.CollectibleManager = CollectibleManager;
})(window.FutebolRunner);
