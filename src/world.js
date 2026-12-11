/**
 * Constrói e recicla os segmentos infinitos do estádio de futebol,
 * suportando troca dinâmica de tema/estádio equipado no Vestiário.
 */
(function (App) {
  const { CONFIG, createAdBoardTexture, createTurfTexture } = App;

  class StadiumWorld {
    constructor(scene, initialTheme = null) {
      this.scene = scene;
      this.segments = [];
      this.segmentLength = CONFIG.visuals.stadium.segmentLength;
      this.segmentCount = CONFIG.visuals.stadium.segmentCount;
      this.totalLength = this.segmentLength * this.segmentCount;

      this.setStadiumTheme(initialTheme || CONFIG.shop.stadiums[0].visuals);
    }

    setStadiumTheme(theme) {
      // Remove segmentos anteriores ao trocar de estádio
      for (const seg of this.segments) {
        this.scene.remove(seg);
      }
      this.segments = [];

      if (this.turfTexture) this.turfTexture.dispose();
      if (this.adTextures) {
        for (const t of this.adTextures) t.dispose();
      }

      this.theme = theme;
      this.turfTexture = createTurfTexture(theme);
      this.adTextures = (theme.ads || []).map((ad) =>
        createAdBoardTexture(ad.text, ad.bg, ad.fg)
      );

      if (this.adTextures.length === 0) {
        this.adTextures = [
          createAdBoardTexture('FOOTBALL RUNNERS', '#0f5132', '#ffcf33'),
        ];
      }

      this._initSegments();
    }

    _initSegments() {
      const pitchWidth = CONFIG.lanes.width * CONFIG.lanes.count + 2.2;
      const turfMat = new THREE.MeshLambertMaterial({ map: this.turfTexture });
      const apronMat = new THREE.MeshLambertMaterial({ color: this.theme.apronColor ?? 0x134e2a });
      const concreteMat = new THREE.MeshLambertMaterial({ color: this.theme.standColorB ?? 0x1f2937 });
      const standMat = new THREE.MeshLambertMaterial({ color: this.theme.standColorA ?? 0x111827 });
      const poleMat = new THREE.MeshLambertMaterial({ color: this.theme.poleColor ?? 0x9ca3af });
      const lightPanelMat = new THREE.MeshBasicMaterial({ color: this.theme.lampColor ?? 0xfff7d6 });
      const flagMat = new THREE.MeshLambertMaterial({ color: this.theme.flagColor ?? 0xfacc15 });

      const crowdColors = this.theme.crowdColors || [0xef4444, 0x22c55e, 0x3b82f6, 0xfacc15, 0xf8fafc, 0xf97316];
      const crowdGeo = new THREE.BoxGeometry(0.45, 0.55, 0.45);
      const crowdMats = crowdColors.map((c) => new THREE.MeshLambertMaterial({ color: c }));

      const turfGeo = new THREE.PlaneGeometry(pitchWidth, this.segmentLength);
      const apronGeo = new THREE.PlaneGeometry(pitchWidth + 14, this.segmentLength);
      const boardGeo = new THREE.BoxGeometry(0.35, 1.05, this.segmentLength * 0.44);
      const standStepGeo = new THREE.BoxGeometry(3.2, 1.3, this.segmentLength);

      for (let i = 0; i < this.segmentCount; i++) {
        const group = new THREE.Group();

        const turf = new THREE.Mesh(turfGeo, turfMat);
        turf.rotation.x = -Math.PI / 2;
        turf.receiveShadow = true;
        group.add(turf);

        const apron = new THREE.Mesh(apronGeo, apronMat);
        apron.rotation.x = -Math.PI / 2;
        apron.position.y = -0.03;
        apron.receiveShadow = true;
        group.add(apron);

        const boardOffsetX = pitchWidth / 2 + 1.0;
        for (const side of [-1, 1]) {
          for (let b = 0; b < 2; b++) {
            const adTex = this.adTextures[(i + b + (side > 0 ? 1 : 0)) % this.adTextures.length];
            const adMat = new THREE.MeshBasicMaterial({ map: adTex });
            const board = new THREE.Mesh(boardGeo, adMat);
            board.position.set(
              side * boardOffsetX,
              0.52,
              (b === 0 ? -0.25 : 0.25) * this.segmentLength
            );
            group.add(board);
          }

          for (let tier = 0; tier < 3; tier++) {
            const stand = new THREE.Mesh(standStepGeo, tier % 2 === 0 ? standMat : concreteMat);
            stand.position.set(side * (boardOffsetX + 2.8 + tier * 2.4), 0.8 + tier * 1.25, 0);
            group.add(stand);

            for (let f = -14; f <= 14; f += 3.5) {
              if ((Math.abs(f + tier + i) % 7) < 1.2) continue;
              const mat = crowdMats[Math.abs(Math.floor(f * 3 + tier + i)) % crowdMats.length];
              const fan = new THREE.Mesh(crowdGeo, mat);
              fan.position.set(
                side * (boardOffsetX + 2.5 + tier * 2.4),
                1.65 + tier * 1.25,
                f + ((tier % 2) * 1.1)
              );
              group.add(fan);
            }
          }

          const flagPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.35, 6), poleMat);
          flagPost.position.set(side * (pitchWidth / 2 + 0.15), 0.67, 0);
          group.add(flagPost);

          const pennant = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.04), flagMat);
          pennant.position.set(side * (pitchWidth / 2 + 0.32), 1.18, 0);
          group.add(pennant);
        }

        if (i % 2 === 0) {
          for (const side of [-1, 1]) {
            const towerX = side * (boardOffsetX + 9.2);
            const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 16, 8), poleMat);
            pole.position.set(towerX, 8, 0);
            group.add(pole);

            const head = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.5, 3.6), concreteMat);
            head.position.set(towerX - side * 0.4, 15.8, 0);
            head.rotation.z = side * 0.35;
            group.add(head);

            const lamp = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.15), lightPanelMat);
            lamp.position.set(towerX - side * 1.32, 15.45, 0);
            lamp.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
            group.add(lamp);
          }
        }

        group.position.z = -i * this.segmentLength;
        this.scene.add(group);
        this.segments.push(group);
      }
    }

    update(speed, dt) {
      const moveZ = speed * dt;
      for (const seg of this.segments) {
        seg.position.z += moveZ;
        if (seg.position.z > this.segmentLength * 1.15) {
          seg.position.z -= this.totalLength;
        }
      }
    }

    reset() {
      for (let i = 0; i < this.segments.length; i++) {
        this.segments[i].position.z = -i * this.segmentLength;
      }
    }
  }

  App.StadiumWorld = StadiumWorld;
})(window.FutebolRunner);
