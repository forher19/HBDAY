(function () {
  "use strict";

  const NIKKI_PHOTO_PATH = "assets/nikku.jpg";
  const MUSIC_START_SECONDS = 206; // 3 min 26 sec

  const SUBTITLES = [
    "Every light in this sky came together just for you",
    "You are my favorite chapter, my favorite smile, my forever",
    "Happy Birthday to the girl who makes my whole universe shine",
    "With all my love today and always — Rahul ❤️",
  ];

  const REASONS = [
    "Your smile has a quiet magic that turns my hardest days into my favorite memories.",
    "The way your eyes light up when you're happy is my favorite sight in the entire world.",
    "Every ordinary moment feels unforgettable just because I get to share it with you.",
    "You make me feel understood, cherished, and home — wherever we are.",
    "Your kindness, warmth, and gentle heart make everyone around you brighter.",
    "Even from a hundred tiny lights in the sky, I'd recognize your face in an instant.",
    "You are my best friend, my favorite person, and the best part of every tomorrow.",
    "No song, no sky, and no wish could ever capture how much you mean to me, Nikku ❤️",
  ];

  const OPEN_WHEN_MESSAGES = [
    "Close your eyes and picture me holding your hand right now. No matter the distance or the hour, my heart is always right beside yours.",
    "Look up at the stars tonight — every gentle one is sending you a hug from me. Rest easy, my love, tomorrow is brighter with you in it.",
    "Remember that smile right there in these glowing lights? That smile is my favorite thing in the world — and you deserve every reason to keep wearing it.",
    "You are stronger, braver, and more brilliant than you ever realize. Whenever you doubt yourself, borrow my eyes and see how extraordinary you are.",
  ];

  const canvas = document.getElementById("scene-canvas");
  const loadingOverlay = document.getElementById("loading-overlay");
  const errorOverlay = document.getElementById("error-overlay");
  const errorMessage = document.getElementById("error-message");
  const birthdayHeader = document.getElementById("birthday-header");
  const birthdaySubtitle = document.getElementById("birthday-subtitle");
  const wishToast = document.getElementById("wish-toast");
  const controlsBar = document.getElementById("controls-bar");
  const btnReplay = document.getElementById("btn-replay");
  const btnScatter = document.getElementById("btn-scatter");
  const btnScatterLabel = document.getElementById("btn-scatter-label");
  const btnHeart = document.getElementById("btn-heart");
  const btnHeartLabel = document.getElementById("btn-heart-label");
  const btnInfinity = document.getElementById("btn-infinity");
  const btnInfinityLabel = document.getElementById("btn-infinity-label");
  const btnCelebrate = document.getElementById("btn-celebrate");
  const btnWish = document.getElementById("btn-wish");
  const btnNote = document.getElementById("btn-note");
  const noteModal = document.getElementById("note-modal");
  const btnCloseNote = document.getElementById("btn-close-note");
  const tabLetter = document.getElementById("tab-letter");
  const tabReasons = document.getElementById("tab-reasons");
  const tabOpenWhen = document.getElementById("tab-openwhen");
  const panelLetter = document.getElementById("panel-letter");
  const panelReasons = document.getElementById("panel-reasons");
  const panelOpenWhen = document.getElementById("panel-openwhen");
  const reasonCounter = document.getElementById("reason-counter");
  const reasonText = document.getElementById("reason-text");
  const btnPrevReason = document.getElementById("btn-prev-reason");
  const btnNextReason = document.getElementById("btn-next-reason");
  const envelopeBtns = document.querySelectorAll(".envelope-btn");
  const envelopeMessage = document.getElementById("envelope-message");
  const wishModal = document.getElementById("wish-modal");
  const candleFlame = document.getElementById("candle-flame");
  const btnBlowCandle = document.getElementById("btn-blow-candle");
  const btnCloseWish = document.getElementById("btn-close-wish");
  const interactionHint = document.getElementById("interaction-hint");
  const bgMusic = document.getElementById("bg-music");
  const musicPrompt = document.getElementById("music-prompt");

  // Three.js core setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    100
  );

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    depth: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x000000, 1);

  const celebrationSky = new CelebrationSky(scene);
  const interaction = new InteractionController(canvas, camera);

  let particleSystem = null;
  let director = null;
  let baseCamZ = 8.4;
  let rafId = null;
  let lastTime = 0;
  let hintTimer = null;
  let toastTimer = null;
  let subtitleInterval = null;
  let subtitleIdx = 0;
  let musicFadeRaf = null;
  let unlockListenersAttached = false;
  let reasonIndex = 0;
  let lastTapTime = 0;

  function renderReason() {
    reasonCounter.textContent = "Reason " + (reasonIndex + 1) + " of " + REASONS.length;
    reasonText.textContent = "“" + REASONS[reasonIndex] + "”";
  }

  function renderEnvelope(idx) {
    envelopeBtns.forEach((btn, i) => {
      btn.classList.toggle("envelope-btn--active", i === idx);
    });
    envelopeMessage.textContent = "“" + OPEN_WHEN_MESSAGES[idx] + "”";
  }

  function setActiveNoteTab(tab) {
    const tabs = [
      { id: "letter", btn: tabLetter, panel: panelLetter },
      { id: "reasons", btn: tabReasons, panel: panelReasons },
      { id: "openwhen", btn: tabOpenWhen, panel: panelOpenWhen },
    ];
    tabs.forEach((item) => {
      const active = item.id === tab;
      item.btn.classList.toggle("note-tab--active", active);
      item.btn.setAttribute("aria-selected", String(active));
      item.panel.classList.toggle("hidden", !active);
    });
  }

  function startSubtitleCycle() {
    clearInterval(subtitleInterval);
    subtitleIdx = 0;
    birthdaySubtitle.textContent = SUBTITLES[0];
    birthdaySubtitle.classList.remove("fading");

    subtitleInterval = setInterval(() => {
      birthdaySubtitle.classList.add("fading");
      setTimeout(() => {
        subtitleIdx = (subtitleIdx + 1) % SUBTITLES.length;
        birthdaySubtitle.textContent = SUBTITLES[subtitleIdx];
        birthdaySubtitle.classList.remove("fading");
      }, 450);
    }, 5500);
  }

  function fadeMusicTo(targetVolume, durationMs) {
    if (!bgMusic) return;
    if (musicFadeRaf) {
      cancelAnimationFrame(musicFadeRaf);
    }
    const startVol = bgMusic.volume;
    const startTime = performance.now();

    function step(now) {
      const t = Math.min(1, (now - startTime) / Math.max(1, durationMs));
      bgMusic.volume = startVol + (targetVolume - startVol) * t;
      if (t < 1) {
        musicFadeRaf = requestAnimationFrame(step);
      } else {
        musicFadeRaf = null;
      }
    }
    musicFadeRaf = requestAnimationFrame(step);
  }

  function seekMusicToStart() {
    if (!bgMusic || bgMusic.readyState < 1) return;
    const target = Math.min(
      MUSIC_START_SECONDS,
      Math.max(0, (bgMusic.duration || MUSIC_START_SECONDS + 1) - 1)
    );
    if (Math.abs(bgMusic.currentTime - target) > 0.4) {
      bgMusic.currentTime = target;
    }
  }

  function detachUnlockListeners() {
    if (!unlockListenersAttached) return;
    unlockListenersAttached = false;
    window.removeEventListener("pointerdown", handleFirstInteraction, true);
    window.removeEventListener("touchstart", handleFirstInteraction, true);
    window.removeEventListener("keydown", handleFirstInteraction, true);
  }

  function handleFirstInteraction() {
    detachUnlockListeners();
    startMusic(true);
  }

  function attachUnlockListeners() {
    if (unlockListenersAttached) return;
    unlockListenersAttached = true;
    window.addEventListener("pointerdown", handleFirstInteraction, true);
    window.addEventListener("touchstart", handleFirstInteraction, true);
    window.addEventListener("keydown", handleFirstInteraction, true);
  }

  function startMusic(forceFromStart) {
    if (!bgMusic) return;
    if (forceFromStart || bgMusic.currentTime < MUSIC_START_SECONDS - 0.5) {
      seekMusicToStart();
    }
    bgMusic.volume = 0;
    const playPromise = bgMusic.play();
    if (playPromise && typeof playPromise.then === "function") {
      playPromise
        .then(() => {
          seekMusicToStart();
          musicPrompt.classList.add("hidden");
          detachUnlockListeners();
          fadeMusicTo(0.85, 1200);
        })
        .catch(() => {
          musicPrompt.classList.remove("hidden");
          attachUnlockListeners();
        });
    } else {
      musicPrompt.classList.add("hidden");
      fadeMusicTo(0.85, 1200);
    }
  }

  if (bgMusic) {
    bgMusic.addEventListener("loadedmetadata", () => {
      if (bgMusic.paused || bgMusic.currentTime < MUSIC_START_SECONDS - 0.5) {
        seekMusicToStart();
      }
    });

    bgMusic.addEventListener("ended", () => {
      bgMusic.currentTime = MUSIC_START_SECONDS;
      bgMusic.play().catch(() => {});
    });
  }

  function updateViewportLayout() {
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    const aspect = width / height;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);

    camera.aspect = aspect;
    camera.updateProjectionMatrix();

    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const tanHalfFov = Math.tan(fovRad * 0.5);

    const boxW = 4.85;
    const boxH = 6.50;

    const distForH = (boxH * 0.5) / tanHalfFov;
    const distForW = (boxW * 0.5) / (tanHalfFov * Math.max(0.35, aspect));
    baseCamZ = Math.max(distForH, distForW) * 1.15;

    celebrationSky.setPixelRatio(dpr);

    if (particleSystem) {
      particleSystem.uniforms.uPixelRatio.value = dpr;
      particleSystem.uniforms.uViewportHeight.value = height;
      particleSystem.uniforms.uBaseCamZ.value = baseCamZ;
    }
  }

  function updateScatterButtonUI(isScattered) {
    if (isScattered) {
      btnScatter.classList.add("control-pill--active");
      btnScatterLabel.textContent = "Reform";
    } else {
      btnScatter.classList.remove("control-pill--active");
      btnScatterLabel.textContent = "Scatter";
    }
  }

  function updateFormationButtonsUI(isHeart, isInfinity) {
    btnHeart.classList.toggle("control-pill--active", !!isHeart);
    btnHeartLabel.textContent = isHeart ? "Portrait" : "3D Heart";

    btnInfinity.classList.toggle("control-pill--active", !!isInfinity);
    btnInfinityLabel.textContent = isInfinity ? "Portrait" : "Forever ∞";
  }

  interaction.onScatterStateChange = updateScatterButtonUI;

  async function initializeWithImage(img) {
    await PortraitSampler.waitForFonts(650);

    const totalCount = ParticleSystem.getOptimalParticleCount();
    const textCount = Math.round(totalCount * 0.215);
    const portraitCount = totalCount - textCount;

    const portraitData = PortraitSampler.samplePortrait(img, portraitCount, {
      maxWidth: 3.75,
      maxHeight: 3.75,
      centerY: 0.46,
    });

    const textY =
      portraitData.centerY - portraitData.worldHeight * 0.5 - 0.65;
    const textWidth = Math.max(
      2.8,
      Math.min(3.75, portraitData.worldWidth * 1.04)
    );

    const textData = PortraitSampler.sampleText(textCount, {
      targetWidth: textWidth,
      centerY: textY,
    });

    particleSystem = ParticleSystem.create(
      portraitData,
      textData,
      totalCount,
      2.22
    );

    particleSystem.uniforms.uBasePointScale.value =
      9.6 * Math.sqrt(12000 / totalCount);

    scene.add(particleSystem.points);
    updateViewportLayout();

    director = new AnimationDirector(particleSystem, interaction);
    director.onRevealUI = () => {
      birthdayHeader.classList.remove("hidden");
      controlsBar.classList.remove("hidden");
      musicPrompt.classList.add("above-controls");
      interactionHint.classList.remove("hidden");
      startSubtitleCycle();
      celebrationSky.launchFinale(false);

      clearTimeout(hintTimer);
      hintTimer = setTimeout(() => {
        interactionHint.classList.add("hidden");
      }, 6500);
    };

    loadingOverlay.classList.add("hidden");
    lastTime = performance.now();

    if (!rafId) {
      rafId = requestAnimationFrame(animate);
    }
  }

  function animate(now) {
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
    lastTime = now;

    celebrationSky.update(dt);

    if (director && particleSystem) {
      director.update(dt);
      interaction.updateCamera(director.elapsed, baseCamZ, dt);
    }

    renderer.render(scene, camera);
  }

  function showLoadError(reason) {
    loadingOverlay.classList.add("hidden");
    if (reason === "security") {
      errorMessage.innerHTML =
        "Your browser blocked reading pixel data from <code>assets/nikku.jpg</code> over <code>file://</code>. Serve this folder via a local web server (e.g. <code>npx serve</code> or VS Code Live Server).";
    } else {
      errorMessage.innerHTML =
        "Unable to load <code>assets/nikku.jpg</code>. Please ensure the image exists and reload the page.";
    }
    errorOverlay.classList.remove("hidden");
  }

  async function boot() {
    renderReason();
    renderEnvelope(0);
    updateViewportLayout();
    startMusic(true);

    try {
      const img = await PortraitSampler.loadImage(NIKKI_PHOTO_PATH);
      try {
        await initializeWithImage(img);
      } catch (err) {
        if (err && err.name === "SecurityError") {
          showLoadError("security");
        } else {
          console.error(err);
          showLoadError("error");
        }
      }
    } catch (loadErr) {
      console.error(loadErr);
      showLoadError("error");
    }
  }

  // Double-tap / double-click sky to trigger 3D fireworks at that spot
  canvas.addEventListener("pointerdown", () => {
    const now = performance.now();
    if (now - lastTapTime < 320 && director && director.elapsed > 6.5) {
      const wp = interaction.worldPointer;
      celebrationSky.launchBurst(wp.x, wp.y, -0.7, 110, Math.random() < 0.45);
      lastTapTime = 0;
    } else {
      lastTapTime = now;
    }
  });

  musicPrompt.addEventListener("click", () => {
    startMusic(true);
  });

  btnReplay.addEventListener("click", () => {
    if (!director) return;
    clearInterval(subtitleInterval);
    birthdayHeader.classList.add("hidden");
    controlsBar.classList.add("hidden");
    interactionHint.classList.add("hidden");
    noteModal.classList.add("hidden");
    wishModal.classList.add("hidden");
    wishToast.classList.add("hidden");
    updateFormationButtonsUI(false, false);
    director.replay();
    startMusic(true);
  });

  btnScatter.addEventListener("click", () => {
    if (!particleSystem) return;
    interaction.toggleScatter(particleSystem);
  });

  btnHeart.addEventListener("click", () => {
    if (!director) return;
    if (interaction.isScattered) {
      interaction.setScattered(false, particleSystem);
    }
    const active = director.toggleHeartMode();
    updateFormationButtonsUI(active, false);
    if (active) {
      celebrationSky.launchBurst(0, 1.9, -0.8, 95, true);
    }
  });

  btnInfinity.addEventListener("click", () => {
    if (!director) return;
    if (interaction.isScattered) {
      interaction.setScattered(false, particleSystem);
    }
    const active = director.toggleInfinityMode();
    updateFormationButtonsUI(false, active);
    if (active) {
      celebrationSky.launchBurst(-1.6, 1.7, -0.8, 80, false);
      celebrationSky.launchBurst(1.6, 1.7, -0.8, 80, false);
    }
  });

  btnCelebrate.addEventListener("click", () => {
    celebrationSky.launchFinale(true);
  });

  btnWish.addEventListener("click", () => {
    candleFlame.classList.remove("out");
    btnBlowCandle.disabled = false;
    wishModal.classList.remove("hidden");
  });

  btnBlowCandle.addEventListener("click", () => {
    btnBlowCandle.disabled = true;
    candleFlame.classList.add("out");

    setTimeout(() => {
      wishModal.classList.add("hidden");
      celebrationSky.launchFinale(true);
      wishToast.classList.remove("hidden");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        wishToast.classList.add("hidden");
      }, 5200);
    }, 520);
  });

  btnCloseWish.addEventListener("click", () => {
    wishModal.classList.add("hidden");
  });

  wishModal.addEventListener("click", (e) => {
    if (e.target === wishModal) {
      wishModal.classList.add("hidden");
    }
  });

  btnNote.addEventListener("click", () => {
    setActiveNoteTab("letter");
    noteModal.classList.remove("hidden");
  });

  btnCloseNote.addEventListener("click", () => {
    noteModal.classList.add("hidden");
  });

  noteModal.addEventListener("click", (e) => {
    if (e.target === noteModal) {
      noteModal.classList.add("hidden");
    }
  });

  tabLetter.addEventListener("click", () => setActiveNoteTab("letter"));
  tabReasons.addEventListener("click", () => setActiveNoteTab("reasons"));
  tabOpenWhen.addEventListener("click", () => setActiveNoteTab("openwhen"));

  btnPrevReason.addEventListener("click", () => {
    reasonIndex = (reasonIndex - 1 + REASONS.length) % REASONS.length;
    renderReason();
  });

  btnNextReason.addEventListener("click", () => {
    reasonIndex = (reasonIndex + 1) % REASONS.length;
    renderReason();
  });

  envelopeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.getAttribute("data-env")) || 0;
      renderEnvelope(idx);
    });
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      noteModal.classList.add("hidden");
      wishModal.classList.add("hidden");
    }
  });

  window.addEventListener("resize", updateViewportLayout, { passive: true });
  window.addEventListener("orientationchange", () => {
    setTimeout(updateViewportLayout, 120);
  });

  canvas.addEventListener(
    "webglcontextlost",
    (e) => {
      e.preventDefault();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    false
  );

  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      lastTime = performance.now();
      if (!rafId) {
        rafId = requestAnimationFrame(animate);
      }
    },
    false
  );

  boot();
})();
