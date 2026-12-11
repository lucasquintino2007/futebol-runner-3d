/**
 * Obstáculos de treinamento de futebol e gerador de padrões sempre transponíveis.
 */
(function (App) {
  const { CONFIG, getLaneX, createFootballTexture } = App;

  class ObstacleManager {
    constructor(scene) {
      this.scene = scene;
      this.obstacles = [];
      this.nextSpawnZ = -48;
      this.shared = this._createSharedAssets();
    }

    _createSharedAssets() {
      const ballTex = createFootballTexture();
      return {
        coneMat: new THREE.MeshLambertMaterial({ color: 0xff6b1a }),
        whiteMat: new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
        yellowMat: new THREE.MeshLambertMaterial({ color: 0xfacc15 }),
        redMat: new THREE.MeshLambertMaterial({ color: 0xe11d48 }),
        blueMat: new THREE.MeshLambertMaterial({ color: 0x0284c7 }),
        darkMat: new THREE.MeshLambertMaterial({ color: 0x1e293b }),
        metalMat: new THREE.MeshLambertMaterial({ color: 0xcbd5e1 }),
        netMat: new THREE.MeshBasicMaterial({
          color: 0xffffff,
          wireframe: true,
          transparent: true,
          opacity: 0.42,
        }),
        ballMat: new THREE.MeshLambertMaterial({ map: ballTex }),
      };
    }

    reset() {
      for (const obs of this.obstacles) {
        this.scene.remove(obs.mesh);
      }
      this.obstacles = [];
      this.nextSpawnZ = -46;
    }

    update(dt, speed, distance, collectibleManager) {
      const moveZ = speed * dt;

      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obs = this.obstacles[i];
        const extraZ = obs.movingSpeed ? obs.movingSpeed * dt : 0;
        obs.z += moveZ + extraZ;

        if (obs.lateralSpeed) {
          obs.x += obs.lateralSpeed * dt;
          const limit = CONFIG.lanes.width * 1.05;
          if (obs.x > limit || obs.x < -limit) {
            obs.lateralSpeed *= -1;
            obs.x = THREE.MathUtils.clamp(obs.x, -limit, limit);
          }
        }

        if (obs.smashed) {
          obs.smashVelY -= 32 * dt;
          obs.mesh.position.y += obs.smashVelY * dt;
          obs.mesh.position.x += obs.smashVelX * dt;
          obs.mesh.rotation.z += obs.smashSpin * dt;
          obs.mesh.rotation.x += obs.smashSpin * 0.6 * dt;
        }

        obs.mesh.position.x = obs.smashed ? obs.mesh.position.x : obs.x;
        obs.mesh.position.z = obs.z;

        if (obs.wheels) {
          for (const w of obs.wheels) {
            w.rotation.x += (moveZ + extraZ) * 1.8;
          }
        }

        if (obs.z > CONFIG.spawner.despawnBehind || obs.mesh.position.y < -6) {
          this.scene.remove(obs.mesh);
          this.obstacles.splice(i, 1);
        }
      }

      this.nextSpawnZ += moveZ;

      while (this.nextSpawnZ > -CONFIG.spawner.spawnDistance) {
        const difficulty = Math.min(1, distance / 1400);
        const pattern = this._spawnPattern(this.nextSpawnZ, difficulty);
        collectibleManager?.spawnForPattern(this.nextSpawnZ, pattern, difficulty);

        const speedFactor = THREE.MathUtils.clamp((speed - CONFIG.speed.initial) / 22, 0, 1);
        const gap = THREE.MathUtils.lerp(
          CONFIG.spawner.minPatternGap,
          CONFIG.spawner.maxPatternGap,
          speedFactor
        );
        this.nextSpawnZ -= gap;
      }
    }

    _spawnPattern(zPos, difficulty) {
      const lanes = [0, 1, 2];
      const shuffled = [...lanes].sort(() => Math.random() - 0.5);
      const chosen = [];

      const roll = Math.random();

      if (roll < 0.25) {
        const type = Math.random() < 0.5 ? 'cones' : 'hurdle';
        this._createObstacle(type, shuffled[0], zPos);
        chosen.push({ lane: shuffled[0], type });

        if (Math.random() < 0.45 + difficulty * 0.3) {
          const type2 = Math.random() < 0.5 ? 'cones' : 'hurdle';
          this._createObstacle(type2, shuffled[1], zPos);
          chosen.push({ lane: shuffled[1], type: type2 });
        }
      } else if (roll < 0.46) {
        this._createObstacle('overhead', shuffled[0], zPos);
        chosen.push({ lane: shuffled[0], type: 'overhead' });

        const secondType = Math.random() < 0.55 ? 'mannequins' : 'cones';
        this._createObstacle(secondType, shuffled[1], zPos);
        chosen.push({ lane: shuffled[1], type: secondType });
      } else if (roll < 0.72) {
        const blockCount = Math.random() < 0.45 + difficulty * 0.35 ? 2 : 1;
        for (let i = 0; i < blockCount; i++) {
          const t = Math.random() < 0.55 ? 'mannequins' : 'goal';
          this._createObstacle(t, shuffled[i], zPos);
          chosen.push({ lane: shuffled[i], type: t });
        }
        if (blockCount === 2 && Math.random() < 0.35 + difficulty * 0.25) {
          const extraType = Math.random() < 0.5 ? 'hurdle' : 'overhead';
          this._createObstacle(extraType, shuffled[2], zPos);
          chosen.push({ lane: shuffled[2], type: extraType });
        }
      } else {
        const moveLateral = difficulty > 0.35 && Math.random() < 0.35;
        this._createObstacle('cart', shuffled[0], zPos, moveLateral);
        chosen.push({ lane: shuffled[0], type: 'cart' });

        if (Math.random() < 0.55) {
          const sideType = Math.random() < 0.5 ? 'cones' : 'overhead';
          this._createObstacle(sideType, shuffled[1], zPos);
          chosen.push({ lane: shuffled[1], type: sideType });
        }
      }

      return chosen;
    }

    _createObstacle(type, lane, zPos, lateralMove = false) {
      const x = getLaneX(lane);
      const mesh = new THREE.Group();
      let halfW = 0.95;
      let minY = 0;
      let maxY = 1.0;
      let halfZ = 0.55;
      let kind = 'full';
      let movingSpeed = 0;
      let lateralSpeed = 0;
      let wheels = null;

      if (type === 'cones') {
        kind = 'low';
        halfW = 1.05;
        maxY = 0.68;
        halfZ = 0.42;

        for (const offsetX of [-0.65, 0, 0.65]) {
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.24, 0.66, 10),
            this.shared.coneMat
          );
          cone.position.set(offsetX, 0.33, 0);
          cone.castShadow = true;
          mesh.add(cone);

          const stripe = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.16, 0.14, 10),
            this.shared.whiteMat
          );
          stripe.position.set(offsetX, 0.35, 0);
          mesh.add(stripe);

          const base = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.06, 0.46),
            this.shared.coneMat
          );
          base.position.set(offsetX, 0.03, 0);
          mesh.add(base);
        }
      } else if (type === 'hurdle') {
        kind = 'low';
        halfW = 1.08;
        maxY = 0.74;
        halfZ = 0.34;

        for (const sx of [-0.95, 0.95]) {
          const leg = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 0.72, 0.45),
            this.shared.darkMat
          );
          leg.position.set(sx, 0.36, 0);
          leg.castShadow = true;
          mesh.add(leg);
        }
        const bar = new THREE.Mesh(
          new THREE.BoxGeometry(2.05, 0.16, 0.14),
          this.shared.yellowMat
        );
        bar.position.y = 0.68;
        bar.castShadow = true;
        mesh.add(bar);
      } else if (type === 'overhead') {
        kind = 'high';
        halfW = 1.12;
        minY = 1.08;
        maxY = 2.35;
        halfZ = 0.42;

        for (const sx of [-1.22, 1.22]) {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 2.3, 8),
            this.shared.whiteMat
          );
          post.position.set(sx, 1.15, 0);
          post.castShadow = true;
          mesh.add(post);
        }

        const beam = new THREE.Mesh(
          new THREE.BoxGeometry(2.55, 0.52, 0.34),
          this.shared.redMat
        );
        beam.position.y = 1.42;
        beam.castShadow = true;
        mesh.add(beam);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(2.56, 0.12, 0.36),
          this.shared.yellowMat
        );
        trim.position.y = 1.2;
        mesh.add(trim);
      } else if (type === 'mannequins') {
        kind = 'full';
        halfW = 1.02;
        maxY = 2.05;
        halfZ = 0.45;

        for (const sx of [-0.52, 0.52]) {
          const stand = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.34, 0.12, 10),
            this.shared.darkMat
          );
          stand.position.set(sx, 0.06, 0);
          mesh.add(stand);

          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.75, 8),
            this.shared.metalMat
          );
          pole.position.set(sx, 0.45, 0);
          mesh.add(pole);

          const torso = new THREE.Mesh(
            new THREE.BoxGeometry(0.68, 0.95, 0.24),
            this.shared.blueMat
          );
          torso.position.set(sx, 1.22, 0);
          torso.castShadow = true;
          mesh.add(torso);

          const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.2, 10, 8),
            this.shared.yellowMat
          );
          head.position.set(sx, 1.88, 0);
          head.castShadow = true;
          mesh.add(head);
        }
      } else if (type === 'goal') {
        kind = 'full';
        halfW = 1.15;
        maxY = 2.25;
        halfZ = 0.95;

        for (const sx of [-1.15, 1.15]) {
          const frontPost = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8),
            this.shared.whiteMat
          );
          frontPost.position.set(sx, 1.1, 0.7);
          frontPost.castShadow = true;
          mesh.add(frontPost);

          const backPost = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 2.1, 8),
            this.shared.whiteMat
          );
          backPost.position.set(sx, 1.05, -0.7);
          mesh.add(backPost);
        }

        const crossbar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, 2.38, 8),
          this.shared.whiteMat
        );
        crossbar.rotation.z = Math.PI / 2;
        crossbar.position.set(0, 2.2, 0.7);
        crossbar.castShadow = true;
        mesh.add(crossbar);

        const netBox = new THREE.Mesh(
          new THREE.BoxGeometry(2.26, 2.1, 1.4),
          this.shared.netMat
        );
        netBox.position.set(0, 1.05, 0);
        mesh.add(netBox);
      } else if (type === 'cart') {
        kind = 'full';
        halfW = 1.02;
        maxY = 1.68;
        halfZ = 1.45;
        movingSpeed = CONFIG.spawner.movingCartSpeed;
        if (lateralMove) {
          lateralSpeed = (Math.random() < 0.5 ? -1 : 1) * 3.1;
        }

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(1.95, 0.25, 2.7),
          this.shared.darkMat
        );
        base.position.y = 0.32;
        base.castShadow = true;
        mesh.add(base);

        const cage = new THREE.Mesh(
          new THREE.BoxGeometry(1.85, 1.15, 2.55),
          this.shared.netMat
        );
        cage.position.y = 1.02;
        mesh.add(cage);

        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(1.92, 0.12, 2.64),
          this.shared.yellowMat
        );
        rim.position.y = 1.6;
        mesh.add(rim);

        const ballGeo = new THREE.SphereGeometry(0.25, 10, 8);
        for (let bx = -0.5; bx <= 0.5; bx += 0.5) {
          for (let bz = -0.7; bz <= 0.7; bz += 0.7) {
            const b = new THREE.Mesh(ballGeo, this.shared.ballMat);
            b.position.set(bx, 0.72 + ((Math.abs(bx + bz) * 10) % 2) * 0.28, bz);
            mesh.add(b);
          }
        }

        wheels = [];
        const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10);
        for (const wx of [-0.88, 0.88]) {
          for (const wz of [-1.05, 1.05]) {
            const w = new THREE.Mesh(wheelGeo, this.shared.redMat);
            w.rotation.z = Math.PI / 2;
            w.position.set(wx, 0.2, wz);
            mesh.add(w);
            wheels.push(w);
          }
        }
      }

      mesh.position.set(x, 0, zPos);
      this.scene.add(mesh);

      this.obstacles.push({
        type,
        kind,
        lane,
        x,
        z: zPos,
        halfW,
        minY,
        maxY,
        halfZ,
        movingSpeed,
        lateralSpeed,
        wheels,
        mesh,
        hit: false,
        smashed: false,
        smashVelY: 0,
        smashVelX: 0,
        smashSpin: 0,
      });
    }

    smashObstacle(obs, playerX) {
      obs.smashed = true;
      obs.hit = true;
      obs.smashVelY = 12;
      obs.smashVelX = (obs.x >= playerX ? 1 : -1) * (8 + Math.random() * 6);
      obs.smashSpin = (Math.random() < 0.5 ? -1 : 1) * 9;
    }
  }

  App.ObstacleManager = ObstacleManager;
})(window.FutebolRunner);
