/**
 * Orquestrador principal do Football Runners.
 */
(function (App) {
  const {
    CONFIG,
    SoundManager,
    InputManager,
    StadiumWorld,
    PlayerController,
    ChaserController,
    ObstacleManager,
    CollectibleManager,
  } = App;

  function toCssHex(num) {
    return `#${num.toString(16).padStart(6, '0')}`;
  }

  function buildPlayerSwatchStyle(visuals) {
    const primary = toCssHex(visuals.jersey);
    const trim = toCssHex(visuals.jerseyTrim);
    if (!visuals.secondaryJersey) {
      return `background:${primary};color:${trim};border-color:${trim}`;
    }
    const secondary = toCssHex(visuals.secondaryJersey);
    const dir = visuals.stripeStyle === 'vertical' ? '90deg' : '180deg';
    const bg = `repeating-linear-gradient(${dir}, ${primary} 0 10px, ${secondary} 10px 20px)`;
    return `background:${bg};color:${trim};border-color:${trim};text-shadow:0 1px 3px rgba(0,0,0,0.85)`;
  }

  class FootballRunnerGame {
    constructor(ui) {
      this.ui = ui;
      this.sound = new SoundManager();

      this.state = 'start';
      this.bestScore = this._loadNumber(CONFIG.storageKeys.bestScore, 0);
      this.totalCoins = this._loadNumber(CONFIG.storageKeys.totalCoins, 0);
      this.gameOverPhraseIndex =
        this._loadNumber(CONFIG.storageKeys.gameOverPhraseIndex, 0) %
        CONFIG.gameOverPhrases.length;

      this.ownedPlayers = this._loadStringList(
        CONFIG.storageKeys.ownedPlayers,
        'default_player'
      );
      this.ownedStadiums = this._loadStringList(
        CONFIG.storageKeys.ownedStadiums,
        'default_stadium'
      );

      const savedPlayer = this._loadString(CONFIG.storageKeys.equippedPlayer, 'default_player');
      this.equippedPlayerId = this.ownedPlayers.includes(savedPlayer)
        ? savedPlayer
        : 'default_player';

      const savedStadium = this._loadString(CONFIG.storageKeys.equippedStadium, 'default_stadium');
      this.equippedStadiumId = this.ownedStadiums.includes(savedStadium)
        ? savedStadium
        : 'default_stadium';

      this.score = 0;
      this.distance = 0;
      this.runCoins = 0;
      this.speed = CONFIG.speed.initial;
      this.cameraShake = 0;
      this.gameOverTimer = 0;

      this.powerups = {
        turbo: 0,
        magnet: 0,
        shield: 0,
        multiplier: 0,
      };

      const initialStadium = this._getStadiumItem(this.equippedStadiumId).visuals;
      const initialPlayer = this._getPlayerItem(this.equippedPlayerId).visuals;

      this._initRendererAndScene(initialStadium);
      this.world = new StadiumWorld(this.scene, initialStadium);
      this.player = new PlayerController(this.scene, this.sound, initialPlayer);
      this.chaser = new ChaserController(this.scene);
      this.obstacles = new ObstacleManager(this.scene);
      this.collectibles = new CollectibleManager(this.scene);

      this.input = new InputManager(this.ui.canvas, {
        onLeft: () => this._ifPlaying(() => this.player.moveLeft()),
        onRight: () => this._ifPlaying(() => this.player.moveRight()),
        onJump: () => this._ifPlaying(() => this.player.jump()),
        onSlide: () => this._ifPlaying(() => this.player.slide()),
        onPause: () => this.togglePause(),
      });

      this._bindUI();
      this._refreshMenuRecords();
      this._refreshSoundButton();

      this.lastTime = performance.now();
      this._loop = this._animate.bind(this);
      requestAnimationFrame(this._loop);
    }

    _loadNumber(key, fallback) {
      try {
        const val = Number(localStorage.getItem(key));
        return Number.isFinite(val) ? val : fallback;
      } catch {
        return fallback;
      }
    }

    _saveNumber(key, value) {
      try {
        localStorage.setItem(key, String(Math.floor(value)));
      } catch {
        // Ignora caso storage esteja indisponível
      }
    }

    _loadString(key, fallback) {
      try {
        const val = localStorage.getItem(key);
        return val || fallback;
      } catch {
        return fallback;
      }
    }

    _saveString(key, value) {
      try {
        localStorage.setItem(key, String(value));
      } catch {
        // Ignora caso storage esteja indisponível
      }
    }

    _loadStringList(key, defaultId) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return [defaultId];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [defaultId];
        if (!parsed.includes(defaultId)) parsed.unshift(defaultId);
        return parsed;
      } catch {
        return [defaultId];
      }
    }

    _saveStringList(key, list) {
      try {
        localStorage.setItem(key, JSON.stringify(list));
      } catch {
        // Ignora caso storage esteja indisponível
      }
    }

    _getPlayerItem(id) {
      return (
        CONFIG.shop.players.find((p) => p.id === id) || CONFIG.shop.players[0]
      );
    }

    _getStadiumItem(id) {
      return (
        CONFIG.shop.stadiums.find((s) => s.id === id) || CONFIG.shop.stadiums[0]
      );
    }

    _initRendererAndScene(initialStadium) {
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(initialStadium.skyColor);
      this.scene.fog = new THREE.Fog(initialStadium.fogColor, 48, 138);

      this.camera = new THREE.PerspectiveCamera(
        62,
        window.innerWidth / window.innerHeight,
        0.1,
        200
      );
      this.camera.position.set(0, 4.7, 7.6);
      this.camera.lookAt(0, 1.35, -7);

      this.renderer = new THREE.WebGLRenderer({
        canvas: this.ui.canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      const hemi = new THREE.HemisphereLight(0xdff7ff, 0x134e2a, 0.95);
      this.scene.add(hemi);

      const dir = new THREE.DirectionalLight(0xfff8e7, 1.15);
      dir.position.set(12, 22, 10);
      dir.castShadow = true;
      dir.shadow.mapSize.set(1024, 1024);
      dir.shadow.camera.near = 2;
      dir.shadow.camera.far = 65;
      dir.shadow.camera.left = -16;
      dir.shadow.camera.right = 16;
      dir.shadow.camera.top = 18;
      dir.shadow.camera.bottom = -18;
      this.scene.add(dir);

      window.addEventListener('resize', () => this._handleResize());
      this._handleResize();
    }

    _handleResize() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.baseFov = w < h ? 70 : 60;
      this.camera.fov = this.baseFov;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(w, h);
    }

    _bindUI() {
      const unlockAnd = (fn) => () => {
        this.sound.unlock();
        fn();
      };

      this.ui.btnPlay.addEventListener('click', unlockAnd(() => this.startMatch()));
      this.ui.btnShop.addEventListener('click', unlockAnd(() => this.openShop()));
      this.ui.btnLocker.addEventListener('click', unlockAnd(() => this.openLocker()));

      this.ui.btnRestart.addEventListener('click', unlockAnd(() => this.startMatch()));
      this.ui.btnRestartPause.addEventListener('click', unlockAnd(() => this.startMatch()));
      this.ui.btnResume.addEventListener('click', unlockAnd(() => this.togglePause(false)));
      this.ui.btnMenu.addEventListener('click', unlockAnd(() => this.showMenu()));

      this.ui.btnPause.addEventListener('click', unlockAnd(() => this.togglePause()));
      this.ui.btnSound.addEventListener('click', unlockAnd(() => this._toggleSound()));
      this.ui.btnSoundPause.addEventListener('click', unlockAnd(() => this._toggleSound()));

      this.ui.btnShopBack.addEventListener('click', unlockAnd(() => this.showMenu()));
      this.ui.btnShopToLocker.addEventListener('click', unlockAnd(() => this.openLocker()));
      this.ui.btnLockerBack.addEventListener('click', unlockAnd(() => this.showMenu()));
      this.ui.btnLockerToShop.addEventListener('click', unlockAnd(() => this.openShop()));

      this.ui.screenShop.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-buy-kind]');
        if (!btn) return;
        this.sound.unlock();
        this._buyItem(btn.dataset.buyKind, btn.dataset.buyId);
      });

      this.ui.screenLocker.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-equip-kind]');
        if (!btn) return;
        this.sound.unlock();
        this._equipItem(btn.dataset.equipKind, btn.dataset.equipId);
      });
    }

    _ifPlaying(action) {
      if (this.state === 'playing') {
        action();
      }
    }

    _toggleSound() {
      this.sound.toggleMute();
      this._refreshSoundButton();
    }

    _refreshSoundButton() {
      const muted = this.sound.isMuted();
      this.ui.iconSound.textContent = muted ? '🔇' : '🔊';
      this.ui.btnSoundPause.textContent = muted ? '🔇 SOM: MUDO' : '🔊 SOM: LIGADO';
    }

    _refreshMenuRecords() {
      this.ui.startBestScore.textContent = Math.floor(this.bestScore).toLocaleString('pt-BR');
      this.ui.startTotalCoins.textContent = Math.floor(this.totalCoins).toLocaleString('pt-BR');
    }

    _hideAllOverlays() {
      this.ui.hud.classList.add('hidden');
      this.ui.screenStart.classList.add('hidden');
      this.ui.screenPause.classList.add('hidden');
      this.ui.screenGameOver.classList.add('hidden');
      this.ui.screenShop.classList.add('hidden');
      this.ui.screenLocker.classList.add('hidden');
    }

    showMenu() {
      this.state = 'start';
      this.world.reset();
      this.player.reset();
      this.chaser.reset();
      this.obstacles.reset();
      this.collectibles.reset();

      this._hideAllOverlays();
      this.ui.screenStart.classList.remove('hidden');
      this.ui.vignette.className = '';
      this._refreshMenuRecords();
    }

    // ================= MERCADO DE TRANSFERÊNCIAS =================
    openShop() {
      this.state = 'start';
      this._hideAllOverlays();
      this.ui.shopFeedback.classList.add('hidden');
      this.ui.screenShop.classList.remove('hidden');
      this._renderShop();
    }

    _renderShop() {
      this.ui.shopCoinsBalance.textContent = Math.floor(this.totalCoins).toLocaleString('pt-BR');

      this.ui.shopPlayersGrid.innerHTML = CONFIG.shop.players
        .map((item) => {
          const owned = this.ownedPlayers.includes(item.id);
          const canAfford = this.totalCoins >= item.price;
          const swatchStyle = buildPlayerSwatchStyle(item.visuals);

          const actionHtml = owned
            ? `<button class="item-action owned-badge" type="button" disabled>✓ Adquirido • No Vestiário</button>`
            : `<button class="item-action buy" type="button" data-buy-kind="player" data-buy-id="${item.id}" ${canAfford ? '' : 'disabled'}>
                🪙 ${item.price} moedas
              </button>`;

          return `
            <article class="item-card ${owned ? 'owned' : ''}">
              <div class="item-head">
                <div class="item-swatch" style="${swatchStyle}">
                  #${item.visuals.number}
                </div>
                <div class="item-meta">
                  <div class="item-name">${item.name}</div>
                  <div class="item-sub">${item.subtitle}</div>
                </div>
              </div>
              ${actionHtml}
            </article>
          `;
        })
        .join('');

      this.ui.shopStadiumsGrid.innerHTML = CONFIG.shop.stadiums
        .map((item) => {
          const owned = this.ownedStadiums.includes(item.id);
          const canAfford = this.totalCoins >= item.price;
          const turfCss = item.visuals.turfLight;
          const accentCss = toCssHex(item.visuals.apronColor);

          const actionHtml = owned
            ? `<button class="item-action owned-badge" type="button" disabled>✓ Adquirido • No Vestiário</button>`
            : `<button class="item-action buy" type="button" data-buy-kind="stadium" data-buy-id="${item.id}" ${canAfford ? '' : 'disabled'}>
                🪙 ${item.price} moedas
              </button>`;

          return `
            <article class="item-card ${owned ? 'owned' : ''}">
              <div class="item-head">
                <div class="item-swatch" style="background:linear-gradient(135deg, ${turfCss}, ${accentCss});color:#fff">
                  🏟️
                </div>
                <div class="item-meta">
                  <div class="item-name">${item.name}</div>
                  <div class="item-sub">${item.subtitle}</div>
                </div>
              </div>
              ${actionHtml}
            </article>
          `;
        })
        .join('');
    }

    _buyItem(kind, id) {
      const isPlayer = kind === 'player';
      const item = isPlayer ? this._getPlayerItem(id) : this._getStadiumItem(id);
      const ownedList = isPlayer ? this.ownedPlayers : this.ownedStadiums;
      const storageKey = isPlayer
        ? CONFIG.storageKeys.ownedPlayers
        : CONFIG.storageKeys.ownedStadiums;

      if (!item || ownedList.includes(item.id)) return;

      if (this.totalCoins < item.price) {
        this._showShopFeedback('Moedas insuficientes! Colete mais moedas nas corridas.', true);
        return;
      }

      this.totalCoins -= item.price;
      this._saveNumber(CONFIG.storageKeys.totalCoins, this.totalCoins);

      ownedList.push(item.id);
      this._saveStringList(storageKey, ownedList);

      this.sound.playPowerup();
      this._refreshMenuRecords();
      this._renderShop();

      const msg = isPlayer
        ? `Contratação fechada! ${item.name} foi enviado para o Vestiário.`
        : `Estádio liberado! ${item.name} já pode ser equipado no Vestiário.`;
      this._showShopFeedback(msg, false);
    }

    _showShopFeedback(message, isError) {
      this.ui.shopFeedback.textContent = message;
      this.ui.shopFeedback.classList.toggle('error', Boolean(isError));
      this.ui.shopFeedback.classList.remove('hidden');
    }

    // ================= VESTIÁRIO =================
    openLocker() {
      this.state = 'start';
      this._hideAllOverlays();
      this.ui.screenLocker.classList.remove('hidden');
      this._renderLocker();
    }

    _renderLocker() {
      this.ui.lockerCoinsBalance.textContent = Math.floor(this.totalCoins).toLocaleString('pt-BR');

      const ownedPlayerItems = CONFIG.shop.players.filter((p) =>
        this.ownedPlayers.includes(p.id)
      );
      this.ui.lockerPlayersGrid.innerHTML = ownedPlayerItems
        .map((item) => {
          const equipped = item.id === this.equippedPlayerId;
          const swatchStyle = buildPlayerSwatchStyle(item.visuals);

          const actionHtml = equipped
            ? `<button class="item-action equipped-badge" type="button" disabled>✓ Equipado</button>`
            : `<button class="item-action equip" type="button" data-equip-kind="player" data-equip-id="${item.id}">Equipar Jogador</button>`;

          return `
            <article class="item-card ${equipped ? 'equipped' : 'owned'}">
              <div class="item-head">
                <div class="item-swatch" style="${swatchStyle}">
                  #${item.visuals.number}
                </div>
                <div class="item-meta">
                  <div class="item-name">${item.name}</div>
                  <div class="item-sub">${item.subtitle}</div>
                </div>
              </div>
              ${actionHtml}
            </article>
          `;
        })
        .join('');

      const ownedStadiumItems = CONFIG.shop.stadiums.filter((s) =>
        this.ownedStadiums.includes(s.id)
      );
      this.ui.lockerStadiumsGrid.innerHTML = ownedStadiumItems
        .map((item) => {
          const equipped = item.id === this.equippedStadiumId;
          const turfCss = item.visuals.turfLight;
          const accentCss = toCssHex(item.visuals.apronColor);

          const actionHtml = equipped
            ? `<button class="item-action equipped-badge" type="button" disabled>✓ Equipado</button>`
            : `<button class="item-action equip" type="button" data-equip-kind="stadium" data-equip-id="${item.id}">Equipar Estádio</button>`;

          return `
            <article class="item-card ${equipped ? 'equipped' : 'owned'}">
              <div class="item-head">
                <div class="item-swatch" style="background:linear-gradient(135deg, ${turfCss}, ${accentCss});color:#fff">
                  🏟️
                </div>
                <div class="item-meta">
                  <div class="item-name">${item.name}</div>
                  <div class="item-sub">${item.subtitle}</div>
                </div>
              </div>
              ${actionHtml}
            </article>
          `;
        })
        .join('');
    }

    _equipItem(kind, id) {
      if (kind === 'player' && this.ownedPlayers.includes(id)) {
        this.equippedPlayerId = id;
        this._saveString(CONFIG.storageKeys.equippedPlayer, id);
        this.player.setAppearance(this._getPlayerItem(id).visuals);
      } else if (kind === 'stadium' && this.ownedStadiums.includes(id)) {
        this.equippedStadiumId = id;
        this._saveString(CONFIG.storageKeys.equippedStadium, id);
        const stadiumVisuals = this._getStadiumItem(id).visuals;
        this.scene.background = new THREE.Color(stadiumVisuals.skyColor);
        this.scene.fog = new THREE.Fog(stadiumVisuals.fogColor, 48, 138);
        this.world.setStadiumTheme(stadiumVisuals);
      }

      this.sound.playBallTouch(1.0);
      this._renderLocker();
    }

    startMatch() {
      this.state = 'playing';
      this.score = 0;
      this.distance = 0;
      this.runCoins = 0;
      this.speed = CONFIG.speed.initial;
      this.cameraShake = 0;
      this.powerups = { turbo: 0, magnet: 0, shield: 0, multiplier: 0 };

      this.world.reset();
      this.player.reset();
      this.chaser.reset();
      this.obstacles.reset();
      this.collectibles.reset();

      this._hideAllOverlays();
      this.ui.hud.classList.remove('hidden');
      this.ui.vignette.className = '';

      this.sound.playWhistle('start');
      this._updateHUD();
    }

    togglePause(forceState) {
      if (this.state !== 'playing' && this.state !== 'paused') return;
      const shouldPause = typeof forceState === 'boolean' ? forceState : this.state === 'playing';

      if (shouldPause) {
        this.state = 'paused';
        this.ui.screenPause.classList.remove('hidden');
      } else {
        this.state = 'playing';
        this.lastTime = performance.now();
        this.ui.screenPause.classList.add('hidden');
      }
    }

    _animate(now) {
      requestAnimationFrame(this._loop);

      const rawDt = (now - this.lastTime) / 1000;
      this.lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      if (this.state === 'playing') {
        this._updatePlaying(dt);
      } else if (this.state === 'start') {
        this.world.update(9, dt);
        this.player.update(dt, 9, this.powerups);
        this.chaser.update(dt, 9, this.player);
      } else if (this.state === 'gameover') {
        this.gameOverTimer += dt;
        this.chaser.update(dt, 14, this.player);
        this._updateCamera(dt, 14);
      }

      this.renderer.render(this.scene, this.camera);
    }

    _updatePlaying(dt) {
      for (const key of ['turbo', 'magnet', 'shield', 'multiplier']) {
        if (this.powerups[key] > 0) {
          this.powerups[key] = Math.max(0, this.powerups[key] - dt);
        }
      }

      this.speed = Math.min(CONFIG.speed.max, this.speed + CONFIG.speed.acceleration * dt);
      const effectiveSpeed =
        this.powerups.turbo > 0 ? this.speed * CONFIG.speed.turboMultiplier : this.speed;

      const stepMeters = effectiveSpeed * dt * 0.55;
      this.distance += stepMeters;
      const mult = this.powerups.turbo > 0 ? 2 : 1;
      this.score += stepMeters * CONFIG.speed.scorePerMeter * mult;

      this.world.update(effectiveSpeed, dt);
      this.player.update(dt, effectiveSpeed, this.powerups);
      this.chaser.update(dt, effectiveSpeed, this.player);
      this.obstacles.update(dt, effectiveSpeed, this.distance, this.collectibles);
      this.collectibles.update(dt, effectiveSpeed, this.player, this.powerups, (kind) =>
        this._handleCollect(kind)
      );

      this._checkCollisions();
      this._updateCamera(dt, effectiveSpeed);
      this._updateHUD();
    }

    _handleCollect(kind) {
      if (kind === 'coin') {
        const coinValue = this.powerups.multiplier > 0 ? 2 : 1;
        this.runCoins += coinValue;
        const scoreMult = this.powerups.turbo > 0 ? 2 : 1;
        this.score += CONFIG.speed.coinScore * coinValue * scoreMult;
        this.sound.playCoin();
      } else if (kind === 'turbo') {
        this.powerups.turbo = CONFIG.powerups.turboDuration;
        this.sound.playPowerup();
        this.cameraShake = 0.16;
      } else if (kind === 'magnet') {
        this.powerups.magnet = CONFIG.powerups.magnetDuration;
        this.sound.playPowerup();
      } else if (kind === 'shield') {
        this.powerups.shield = CONFIG.powerups.shieldDuration;
        this.sound.playPowerup();
      } else if (kind === 'multiplier') {
        this.powerups.multiplier = CONFIG.powerups.multiplierDuration;
        this.sound.playPowerup();
      }
    }

    _checkCollisions() {
      const pBox = this.player.getHitbox();

      for (const obs of this.obstacles.obstacles) {
        if (obs.hit || obs.smashed) continue;

        const oMinX = obs.x - obs.halfW;
        const oMaxX = obs.x + obs.halfW;
        const oMinZ = obs.z - obs.halfZ;
        const oMaxZ = obs.z + obs.halfZ;

        const overlapX = Math.min(pBox.maxX, oMaxX) - Math.max(pBox.minX, oMinX);
        const overlapY = Math.min(pBox.maxY, obs.maxY) - Math.max(pBox.minY, obs.minY);
        const overlapZ = Math.min(pBox.maxZ, oMaxZ) - Math.max(pBox.minZ, oMinZ);

        if (overlapX <= 0 || overlapY <= 0 || overlapZ <= 0) continue;

        if (this.powerups.turbo > 0) {
          this.obstacles.smashObstacle(obs, this.player.x);
          this.sound.playBallTouch(1.2);
          this.cameraShake = 0.15;
          continue;
        }

        if (this.player.invulnerableTimer > 0) {
          continue;
        }

        if (this.powerups.shield > 0) {
          this.powerups.shield = 0;
          this.obstacles.smashObstacle(obs, this.player.x);
          this.player.invulnerableTimer = 1.2;
          this.sound.playStumble();
          this.cameraShake = 0.24;
          continue;
        }

        const isSideGraze = overlapX < 0.34;
        const isTopGraze = obs.kind === 'low' && overlapY < 0.22;

        if ((isSideGraze || isTopGraze) && this.player.stumbleTimer <= 0) {
          obs.hit = true;
          this.player.triggerStumble();
          this.sound.playStumble();
          this.cameraShake = 0.28;
          continue;
        }

        this._triggerGameOver();
        break;
      }
    }

    _triggerGameOver() {
      this.state = 'gameover';
      this.gameOverTimer = 0;
      this.cameraShake = 0.45;

      this.chaser.triggerTackle();
      this.sound.playTackle();

      const finalScore = Math.floor(this.score);
      const isNewRecord = finalScore > this.bestScore;
      if (isNewRecord) {
        this.bestScore = finalScore;
        this._saveNumber(CONFIG.storageKeys.bestScore, this.bestScore);
      }

      this.totalCoins += this.runCoins;
      this._saveNumber(CONFIG.storageKeys.totalCoins, this.totalCoins);

      // Alterna sequencialmente entre as 3 frases oficiais sem repetir a anterior
      const phrases = CONFIG.gameOverPhrases;
      const phrase = phrases[this.gameOverPhraseIndex % phrases.length];
      this.gameOverPhraseIndex = (this.gameOverPhraseIndex + 1) % phrases.length;
      this._saveNumber(CONFIG.storageKeys.gameOverPhraseIndex, this.gameOverPhraseIndex);

      this.ui.finalScore.textContent = finalScore.toLocaleString('pt-BR');
      this.ui.finalDistance.textContent = `${Math.floor(this.distance)} m`;
      this.ui.finalCoins.textContent = String(this.runCoins);
      this.ui.finalBest.textContent = Math.floor(this.bestScore).toLocaleString('pt-BR');
      this.ui.gameoverReason.textContent = phrase;
      this.ui.newRecordBadge.classList.toggle('hidden', !isNewRecord);

      setTimeout(() => {
        if (this.state === 'gameover') {
          this.ui.hud.classList.add('hidden');
          this.ui.screenGameOver.classList.remove('hidden');
          this.ui.vignette.className = '';
        }
      }, 620);
    }

    _updateCamera(dt, effectiveSpeed) {
      const targetX = this.player.x * 0.62;
      const targetY = 4.65 + this.player.y * 0.42;
      const targetZ = this.powerups.turbo > 0 ? 8.15 : 7.55;

      this.camera.position.x += (targetX - this.camera.position.x) * Math.min(1, 9 * dt);
      this.camera.position.y += (targetY - this.camera.position.y) * Math.min(1, 7 * dt);
      this.camera.position.z += (targetZ - this.camera.position.z) * Math.min(1, 6 * dt);

      if (this.cameraShake > 0) {
        this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake * 0.7;
      }

      const speedBoostFov = THREE.MathUtils.clamp((effectiveSpeed - CONFIG.speed.initial) * 0.32, 0, 12);
      const desiredFov = this.baseFov + speedBoostFov;
      if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
        this.camera.fov += (desiredFov - this.camera.fov) * Math.min(1, 6 * dt);
        this.camera.updateProjectionMatrix();
      }

      this.camera.lookAt(this.player.x * 0.45, 1.3 + this.player.y * 0.35, -7.5);
    }

    _updateHUD() {
      this.ui.hudScore.textContent = Math.floor(this.score).toLocaleString('pt-BR');
      this.ui.hudDistance.textContent = `${Math.floor(this.distance)} m`;
      this.ui.hudCoins.textContent = String(this.runCoins);

      const turboActive = this.powerups.turbo > 0;
      const mult2xActive = this.powerups.multiplier > 0;
      this.ui.hudMultiplier.classList.toggle('hidden', !turboActive && !mult2xActive);
      this.ui.hudMultiplier.textContent = mult2xActive ? '2x MOEDAS' : 'x2 PONTOS';

      const danger = this.player.stumbleTimer > 0;
      this.ui.dangerBanner.classList.toggle('hidden', !danger);

      if (danger) {
        this.ui.vignette.className = 'danger';
      } else if (turboActive) {
        this.ui.vignette.className = 'turbo';
      } else {
        this.ui.vignette.className = '';
      }

      const chips = [];
      if (this.powerups.turbo > 0) {
        const pct = (this.powerups.turbo / CONFIG.powerups.turboDuration) * 100;
        chips.push(
          `<div class="powerup-chip"><span>⚡ Turbo</span><div class="powerup-progress"><div class="powerup-progress-fill" style="width:${pct.toFixed(0)}%;background:#ffcf33"></div></div></div>`
        );
      }
      if (this.powerups.magnet > 0) {
        const pct = (this.powerups.magnet / CONFIG.powerups.magnetDuration) * 100;
        chips.push(
          `<div class="powerup-chip"><span>🧲 Imã</span><div class="powerup-progress"><div class="powerup-progress-fill" style="width:${pct.toFixed(0)}%;background:#ff4d6d"></div></div></div>`
        );
      }
      if (this.powerups.shield > 0) {
        const pct = (this.powerups.shield / CONFIG.powerups.shieldDuration) * 100;
        chips.push(
          `<div class="powerup-chip"><span>🛡️ Escudo</span><div class="powerup-progress"><div class="powerup-progress-fill" style="width:${pct.toFixed(0)}%;background:#2de2e6"></div></div></div>`
        );
      }
      if (this.powerups.multiplier > 0) {
        const pct = (this.powerups.multiplier / CONFIG.powerups.multiplierDuration) * 100;
        chips.push(
          `<div class="powerup-chip"><span>✖️2 Multiplicador 2x</span><div class="powerup-progress"><div class="powerup-progress-fill" style="width:${pct.toFixed(0)}%;background:#c084fc"></div></div></div>`
        );
      }
      this.ui.activePowerups.innerHTML = chips.join('');
    }
  }

  App.FootballRunnerGame = FootballRunnerGame;
})(window.FutebolRunner);
