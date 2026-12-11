/**
 * Texturas procedurais para o gramado em 3 pistas, bola de futebol,
 * placas de publicidade e número da camisa.
 */
(function (App) {
  const { CONFIG } = App;

  function applyColorSpace(tex) {
    if (THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    return tex;
  }

  function createTurfTexture(stadiumTheme = CONFIG.visuals.stadium) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const { turfLight, turfDark, lineColor } = stadiumTheme;
    const bands = 4;
    const bandH = canvas.height / bands;

    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? turfLight : turfDark;
      ctx.fillRect(0, i * bandH, canvas.width, bandH);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    for (let i = 0; i < 450; i++) {
      const x = Math.random() * canvas.width;
      const y = Math.random() * canvas.height;
      ctx.fillRect(x, y, 2, 5);
    }

    ctx.fillStyle = lineColor;
    ctx.fillRect(22, 0, 10, canvas.height);
    ctx.fillRect(canvas.width - 32, 0, 10, canvas.height);

    const usableW = canvas.width - 64;
    const lane1X = 32 + usableW / 3;
    const lane2X = 32 + (usableW * 2) / 3;

    ctx.fillStyle = 'rgba(240, 255, 244, 0.55)';
    const dashCount = 8;
    const dashStep = canvas.height / dashCount;
    for (let i = 0; i < dashCount; i++) {
      ctx.fillRect(lane1X - 3, i * dashStep + 8, 6, dashStep * 0.55);
      ctx.fillRect(lane2X - 3, i * dashStep + 8, 6, dashStep * 0.55);
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(22, canvas.height * 0.5 - 3, canvas.width - 44, 6);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return applyColorSpace(tex);
  }

  function createFootballTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;

    const spots = [
      [32, 32], [96, 32], [160, 32], [224, 32],
      [64, 96], [128, 96], [192, 96], [0, 96], [256, 96],
    ];

    ctx.fillStyle = '#111827';
    for (const [cx, cy] of spots) {
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const r = 17;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    return applyColorSpace(new THREE.CanvasTexture(canvas));
  }

  function createAdBoardTexture(text, bg, fg = '#ffffff') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = fg;
    ctx.font = '900 44px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

    return applyColorSpace(new THREE.CanvasTexture(canvas));
  }

  function createJerseyNumberTexture(numberText, bgHex, fgHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = `#${bgHex.toString(16).padStart(6, '0')}`;
    ctx.fillRect(0, 0, 128, 128);

    ctx.fillStyle = `#${fgHex.toString(16).padStart(6, '0')}`;
    ctx.font = '900 72px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(numberText, 64, 68);

    return applyColorSpace(new THREE.CanvasTexture(canvas));
  }

  App.createTurfTexture = createTurfTexture;
  App.createFootballTexture = createFootballTexture;
  App.createAdBoardTexture = createAdBoardTexture;
  App.createJerseyNumberTexture = createJerseyNumberTexture;
})(window.FutebolRunner);
