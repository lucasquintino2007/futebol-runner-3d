/**
 * Atacante jogável, condução da bola nos pés, pulo, carrinho e auras dos power-ups.
 */
(function (App) {
  const { CONFIG, getLaneX, createFootballTexture, createJerseyNumberTexture } = App;

  function buildFootballerRig(palette, scale = 1.0, numberText = '') {
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    const jerseyMat = new THREE.MeshLambertMaterial({ color: palette.jersey });
    const secondaryMat = palette.secondaryJersey
      ? new THREE.MeshLambertMaterial({ color: palette.secondaryJersey })
      : null;
    const trimMat = new THREE.MeshLambertMaterial({ color: palette.jerseyTrim });
    const shortsMat = new THREE.MeshLambertMaterial({ color: palette.shorts });
    const socksMat = new THREE.MeshLambertMaterial({ color: palette.socks });
    const bootsMat = new THREE.MeshLambertMaterial({ color: palette.boots });
    const skinMat = new THREE.MeshLambertMaterial({ color: palette.skin });
    const hairMat = new THREE.MeshLambertMaterial({ color: palette.hair });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.36), jerseyMat);
    torso.position.y = 1.24;
    torso.castShadow = true;
    body.add(torso);

    // Listras secundárias do uniforme (ex.: Barcelona, Argentina, Rubro-Negro)
    if (secondaryMat) {
      if (palette.stripeStyle === 'vertical') {
        for (const sx of [-0.18, 0.18]) {
          const vStripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.76, 0.375), secondaryMat);
          vStripe.position.set(sx, 1.24, 0);
          body.add(vStripe);
        }
      } else {
        for (const sy of [1.05, 1.38]) {
          const hStripe = new THREE.Mesh(new THREE.BoxGeometry(0.695, 0.13, 0.375), secondaryMat);
          hStripe.position.set(0, sy, 0);
          body.add(hStripe);
        }
      }
    }

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.14, 0.38), trimMat);
    stripe.position.y = 1.54;
    body.add(stripe);

    if (numberText) {
      const numTex = createJerseyNumberTexture(numberText, palette.jersey, palette.jerseyTrim);
      const numPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.42, 0.42),
        new THREE.MeshBasicMaterial({ map: numTex })
      );
      numPlate.position.set(0, 1.24, 0.192);
      body.add(numPlate);
    }

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.42), skinMat);
    head.position.y = 1.88;
    head.castShadow = true;
    body.add(head);

    if (palette.hairStyle !== 'bald') {
      if (palette.hairStyle === 'cascao') {
        // Corte característico na frente da cabeça
        const frontHair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.16), hairMat);
        frontHair.position.set(0, 2.08, -0.14);
        body.add(frontHair);
      } else if (palette.hairStyle === 'afro') {
        const afro = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.24, 0.54), hairMat);
        afro.position.set(0, 2.08, 0.02);
        body.add(afro);
      } else {
        const hair = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.45), hairMat);
        hair.position.y = 2.08;
        body.add(hair);

        if (palette.hairStyle === 'long') {
          const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 0.16), hairMat);
          backHair.position.set(0, 1.88, 0.2);
          body.add(backHair);
        }
      }

      if (palette.headbandColor) {
        const bandMat = new THREE.MeshLambertMaterial({ color: palette.headbandColor });
        const headband = new THREE.Mesh(new THREE.BoxGeometry(0.455, 0.08, 0.455), bandMat);
        headband.position.y = 2.0;
        body.add(headband);
      }
    }

    const makeArm = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.44, 1.54, 0);

      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.2), jerseyMat);
      sleeve.position.y = -0.1;
      pivot.add(sleeve);

      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.38, 0.16), skinMat);
      forearm.position.y = -0.38;
      forearm.castShadow = true;
      pivot.add(forearm);

      body.add(pivot);
      return pivot;
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    const makeLeg = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.18, 0.86, 0);

      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.26), shortsMat);
      thigh.position.y = -0.18;
      thigh.castShadow = true;
      pivot.add(thigh);

      const sock = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.38, 0.22), socksMat);
      sock.position.y = -0.54;
      sock.castShadow = true;
      pivot.add(sock);

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.36), bootsMat);
      boot.position.set(0, -0.78, -0.05);
      boot.castShadow = true;
      pivot.add(boot);

      body.add(pivot);
      return pivot;
    };

    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);

    root.scale.setScalar(scale);

    return {
      root,
      body,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
    };
  }

  class PlayerController {
    constructor(scene, sound, initialVisuals = CONFIG.visuals.player) {
      this.scene = scene;
      this.sound = sound;
      this.currentVisuals = initialVisuals;

      this.rig = buildFootballerRig(initialVisuals, 1.0, initialVisuals.number);
      this.scene.add(this.rig.root);

      this.ballRadius = 0.28;
      this.ballGroup = new THREE.Group();
      const ballGeo = new THREE.SphereGeometry(this.ballRadius, 18, 14);
      const ballMat = new THREE.MeshLambertMaterial({ map: createFootballTexture() });
      this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
      this.ballMesh.castShadow = true;
      this.ballGroup.add(this.ballMesh);

      const shadowGeo = new THREE.CircleGeometry(0.32, 16);
      const shadowMat = new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.32,
      });
      this.ballShadow = new THREE.Mesh(shadowGeo, shadowMat);
      this.ballShadow.rotation.x = -Math.PI / 2;
      this.ballShadow.position.y = 0.02;
      this.scene.add(this.ballShadow);
      this.scene.add(this.ballGroup);

      this._createPowerupAuras();
      this.reset();
    }

    /**
     * Troca o uniforme/visual do atacante equipado no Vestiário.
     */
    setAppearance(visuals) {
      this.currentVisuals = visuals;
      const oldRoot = this.rig.root;
      this.scene.remove(oldRoot);

      this.rig = buildFootballerRig(visuals, 1.0, visuals.number);
      this.rig.root.add(this.shieldMesh);
      this.rig.root.add(this.magnetRing);
      this.rig.root.add(this.turboRing);
      this.rig.root.add(this.multiplierRing);
      this.rig.root.position.set(this.x || 0, this.y || 0, 0);
      this.scene.add(this.rig.root);
    }

    _createPowerupAuras() {
      const shieldGeo = new THREE.SphereGeometry(1.18, 16, 12);
      const shieldMat = new THREE.MeshBasicMaterial({
        color: 0x2de2e6,
        wireframe: true,
        transparent: true,
        opacity: 0.55,
      });
      this.shieldMesh = new THREE.Mesh(shieldGeo, shieldMat);
      this.shieldMesh.position.y = 1.05;
      this.shieldMesh.visible = false;
      this.rig.root.add(this.shieldMesh);

      const magnetGeo = new THREE.TorusGeometry(0.82, 0.06, 8, 24);
      const magnetMat = new THREE.MeshBasicMaterial({
        color: 0xff4d6d,
        transparent: true,
        opacity: 0.78,
      });
      this.magnetRing = new THREE.Mesh(magnetGeo, magnetMat);
      this.magnetRing.rotation.x = Math.PI / 2;
      this.magnetRing.position.y = 1.0;
      this.magnetRing.visible = false;
      this.rig.root.add(this.magnetRing);

      const turboGeo = new THREE.TorusGeometry(0.65, 0.08, 8, 20);
      const turboMat = new THREE.MeshBasicMaterial({
        color: 0xffcf33,
        transparent: true,
        opacity: 0.85,
      });
      this.turboRing = new THREE.Mesh(turboGeo, turboMat);
      this.turboRing.rotation.x = Math.PI / 2;
      this.turboRing.position.y = 0.22;
      this.turboRing.visible = false;
      this.rig.root.add(this.turboRing);

      const multGeo = new THREE.TorusGeometry(0.76, 0.06, 8, 22);
      const multMat = new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.85,
      });
      this.multiplierRing = new THREE.Mesh(multGeo, multMat);
      this.multiplierRing.rotation.x = Math.PI / 2;
      this.multiplierRing.position.y = 1.45;
      this.multiplierRing.visible = false;
      this.rig.root.add(this.multiplierRing);
    }

    reset() {
      this.targetLane = 1;
      this.x = getLaneX(1);
      this.y = 0;
      this.vy = 0;
      this.isGrounded = true;

      this.isSliding = false;
      this.slideTimer = 0;
      this.fastFalling = false;

      this.runCycle = 0;
      this.dribbleSide = 1;
      this.lastStepSign = 1;

      this.invulnerableTimer = 0;
      this.stumbleTimer = 0;

      this.queuedJump = 0;
      this.queuedSlide = 0;

      this.rig.root.position.set(this.x, 0, 0);
      this.rig.body.rotation.set(0, 0, 0);
      this.rig.body.position.set(0, 0, 0);
      this.rig.root.visible = true;

      this.ballGroup.position.set(this.x, this.ballRadius, -0.78);
      this.ballGroup.visible = true;
      this.ballShadow.position.set(this.x, 0.02, -0.78);
      this.ballShadow.visible = true;
    }

    moveLeft() {
      if (this.targetLane > 0) {
        this.targetLane -= 1;
        this.sound.playBallTouch(0.85);
      }
    }

    moveRight() {
      if (this.targetLane < CONFIG.lanes.count - 1) {
        this.targetLane += 1;
        this.sound.playBallTouch(0.85);
      }
    }

    jump() {
      if (this.isGrounded) {
        this._executeJump();
      } else {
        this.queuedJump = 0.14;
      }
    }

    _executeJump() {
      this.isGrounded = false;
      this.isSliding = false;
      this.slideTimer = 0;
      this.fastFalling = false;
      this.vy = CONFIG.physics.jumpVelocity;
      this.queuedJump = 0;
      this.sound.playJump();
    }

    slide() {
      if (this.isGrounded) {
        this._executeSlide();
      } else {
        this.fastFalling = true;
        this.vy = Math.min(this.vy, -12);
        this.queuedSlide = 0.25;
      }
    }

    _executeSlide() {
      if (!this.isSliding) {
        this.sound.playSlide();
      }
      this.isSliding = true;
      this.slideTimer = CONFIG.physics.slideDuration;
      this.queuedSlide = 0;
    }

    triggerStumble() {
      this.stumbleTimer = CONFIG.physics.stumbleRecovery;
      this.invulnerableTimer = 1.1;
    }

    update(dt, speed, activePowerups) {
      if (this.queuedJump > 0) this.queuedJump -= dt;
      if (this.queuedSlide > 0) this.queuedSlide -= dt;
      if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
      if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);

      const desiredX = getLaneX(this.targetLane);
      const diffX = desiredX - this.x;
      const stepX = diffX * Math.min(1, CONFIG.lanes.switchSpeed * dt);
      this.x += stepX;

      if (!this.isGrounded) {
        const g = this.fastFalling ? CONFIG.physics.fastFallGravity : CONFIG.physics.gravity;
        this.vy += g * dt;
        this.y += this.vy * dt;

        if (this.y <= 0) {
          this.y = 0;
          this.vy = 0;
          this.isGrounded = true;
          this.fastFalling = false;
          this.sound.playBallTouch(0.5);

          if (this.queuedSlide > 0) {
            this._executeSlide();
          } else if (this.queuedJump > 0) {
            this._executeJump();
          }
        }
      }

      if (this.isSliding) {
        this.slideTimer -= dt;
        if (this.slideTimer <= 0) {
          this.isSliding = false;
        }
      }

      this.runCycle += dt * speed * 0.56;
      const stepSign = Math.sin(this.runCycle) >= 0 ? 1 : -1;
      if (this.isGrounded && !this.isSliding && stepSign !== this.lastStepSign) {
        this.lastStepSign = stepSign;
        this.dribbleSide *= -1;
      }

      this.rig.root.position.set(this.x, this.y, 0);

      if (this.invulnerableTimer > 0) {
        this.rig.root.visible = Math.floor(this.invulnerableTimer * 18) % 2 === 0;
      } else {
        this.rig.root.visible = true;
      }

      const lateralLean = THREE.MathUtils.clamp(-diffX * 0.14, -CONFIG.lanes.leanAngle, CONFIG.lanes.leanAngle);

      if (this.isSliding) {
        this.rig.body.position.y = -0.52;
        this.rig.body.rotation.x = 0.92;
        this.rig.body.rotation.z = lateralLean * 0.5;
        this.rig.leftLeg.rotation.x = -0.85;
        this.rig.rightLeg.rotation.x = 0.25;
        this.rig.leftArm.rotation.x = -0.6;
        this.rig.rightArm.rotation.x = 0.4;
      } else if (!this.isGrounded) {
        this.rig.body.position.y = 0;
        this.rig.body.rotation.x = 0.14;
        this.rig.body.rotation.z = lateralLean;
        this.rig.leftLeg.rotation.x = 0.65;
        this.rig.rightLeg.rotation.x = -0.55;
        this.rig.leftArm.rotation.x = -0.7;
        this.rig.rightArm.rotation.x = -0.5;
      } else {
        const swing = Math.sin(this.runCycle) * 0.95;
        this.rig.body.position.y = Math.abs(Math.cos(this.runCycle)) * 0.08;
        this.rig.body.rotation.x = 0.14;
        this.rig.body.rotation.z = lateralLean;
        this.rig.leftLeg.rotation.x = swing;
        this.rig.rightLeg.rotation.x = -swing;
        this.rig.leftArm.rotation.x = -swing * 0.85;
        this.rig.rightArm.rotation.x = swing * 0.85;
      }

      const ballDribbleOffset = this.isSliding ? 0.18 : Math.sin(this.runCycle * 0.5) * 0.14;
      const ballZ = this.isSliding ? -1.05 : -0.78 - Math.abs(Math.sin(this.runCycle)) * 0.14;
      const ballY = this.ballRadius + (this.isGrounded ? Math.abs(Math.sin(this.runCycle)) * 0.06 : this.y * 0.92 + 0.05);

      this.ballGroup.position.set(this.x + ballDribbleOffset, ballY, ballZ);
      this.ballMesh.rotation.x -= (speed * dt) / this.ballRadius;
      this.ballMesh.rotation.z = -diffX * 0.35;

      this.ballShadow.position.set(this.ballGroup.position.x, 0.02, this.ballGroup.position.z);
      const shadowScale = Math.max(0.45, 1 - this.y * 0.16);
      this.ballShadow.scale.setScalar(shadowScale);

      this.shieldMesh.visible = activePowerups.shield > 0;
      if (this.shieldMesh.visible) {
        this.shieldMesh.rotation.y += dt * 2.4;
      }

      this.magnetRing.visible = activePowerups.magnet > 0;
      if (this.magnetRing.visible) {
        this.magnetRing.rotation.z += dt * 4;
        const pulse = 1 + Math.sin(this.runCycle * 1.5) * 0.08;
        this.magnetRing.scale.setScalar(pulse);
      }

      this.turboRing.visible = activePowerups.turbo > 0;
      if (this.turboRing.visible) {
        this.turboRing.rotation.z -= dt * 8;
        this.turboRing.scale.setScalar(1 + Math.sin(this.runCycle * 2) * 0.12);
      }

      this.multiplierRing.visible = activePowerups.multiplier > 0;
      if (this.multiplierRing.visible) {
        this.multiplierRing.rotation.z += dt * 5;
        this.multiplierRing.scale.setScalar(1 + Math.cos(this.runCycle * 1.8) * 0.1);
      }
    }

    getHitbox() {
      const halfW = 0.36;
      const height = this.isSliding ? 0.85 : 1.75;
      return {
        minX: this.x - halfW,
        maxX: this.x + halfW,
        minY: this.y,
        maxY: this.y + height,
        minZ: -0.35,
        maxZ: 0.35,
      };
    }
  }

  App.buildFootballerRig = buildFootballerRig;
  App.PlayerController = PlayerController;
})(window.FutebolRunner);
