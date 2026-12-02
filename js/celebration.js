(function (global) {
  "use strict";

  class CelebrationSky {
    constructor(scene) {
      this.scene = scene;
      this.time = 0;

      this._initStars();
      this._initFloatingEmbers();
      this._initShootingStars();
      this._initFireworks();
    }

    _initStars() {
      const count = 460;
      const positions = new Float32Array(count * 3);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);
      const phases = new Float32Array(count);

      const palette = [
        new THREE.Color(0xffffff),
        new THREE.Color(0xffd6eb),
        new THREE.Color(0xe2c6ff),
        new THREE.Color(0xfff1d6),
      ];

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        positions[i3] = (Math.random() - 0.5) * 26;
        positions[i3 + 1] = (Math.random() - 0.5) * 18;
        positions[i3 + 2] = -2.8 - Math.random() * 11;

        const c = palette[i % palette.length];
        colors[i3] = c.r;
        colors[i3 + 1] = c.g;
        colors[i3 + 2] = c.b;

        sizes[i] = 0.7 + Math.random() * 1.5;
        phases[i] = Math.random() * Math.PI * 2;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

      this.starUniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      const mat = new THREE.ShaderMaterial({
        uniforms: this.starUniforms,
        vertexShader: /* glsl */ `
          attribute float aSize;
          attribute float aPhase;
          attribute vec3 aColor;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vColor = aColor;
            vAlpha = 0.25 + 0.50 * (0.5 + 0.5 * sin(uTime * 1.9 + aPhase));
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (8.5 / max(2.0, -mvPosition.z)), 1.5, 6.8 * uPixelRatio);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            float d2 = dot(uv, uv);
            if (d2 > 0.25) discard;
            float glow = exp(-d2 * 18.0) * smoothstep(0.25, 0.14, d2);
            gl_FragColor = vec4(vColor * glow * vAlpha, 1.0);
          }
        `,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });

      this.starPoints = new THREE.Points(geo, mat);
      this.starPoints.frustumCulled = false;
      this.scene.add(this.starPoints);
    }

    _initFloatingEmbers() {
      const count = 140;
      this.emberCount = count;
      this.emberPos = new Float32Array(count * 3);
      this.emberSpeed = new Float32Array(count);
      this.emberPhase = new Float32Array(count);
      const colors = new Float32Array(count * 3);
      const sizes = new Float32Array(count);

      const palette = [
        [1.0, 0.45, 0.72],
        [1.0, 0.85, 0.58],
        [0.85, 0.70, 1.0],
        [1.0, 0.92, 0.96],
      ];

      for (let i = 0; i < count; i++) {
        const i3 = i * 3;
        this.emberPos[i3] = (Math.random() - 0.5) * 14;
        this.emberPos[i3 + 1] = (Math.random() - 0.5) * 10;
        this.emberPos[i3 + 2] = -3.2 + Math.random() * 4.0;

        this.emberSpeed[i] = 0.14 + Math.random() * 0.22;
        this.emberPhase[i] = Math.random() * Math.PI * 2;

        const c = palette[i % palette.length];
        colors[i3] = c[0];
        colors[i3 + 1] = c[1];
        colors[i3 + 2] = c[2];
        sizes[i] = 1.1 + Math.random() * 1.4;
      }

      const geo = new THREE.BufferGeometry();
      this.emberPosAttr = new THREE.BufferAttribute(this.emberPos, 3);
      this.emberPosAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute("position", this.emberPosAttr);
      geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
      geo.setAttribute("aPhase", new THREE.BufferAttribute(this.emberPhase, 1));

      this.emberUniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      const mat = new THREE.ShaderMaterial({
        uniforms: this.emberUniforms,
        vertexShader: /* glsl */ `
          attribute float aSize;
          attribute float aPhase;
          attribute vec3 aColor;
          uniform float uTime;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vColor = aColor;
            vAlpha = 0.22 + 0.28 * (0.5 + 0.5 * sin(uTime * 2.2 + aPhase));
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (7.5 / max(1.5, -mvPosition.z)), 1.5, 9.0 * uPixelRatio);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            vec2 uv = gl_PointCoord - vec2(0.5);
            float d2 = dot(uv, uv);
            if (d2 > 0.25) discard;
            float glow = (exp(-d2 * 15.0) + 0.35 * exp(-d2 * 4.5)) * smoothstep(0.25, 0.13, d2);
            gl_FragColor = vec4(vColor * glow * vAlpha, 1.0);
          }
        `,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });

      this.emberPoints = new THREE.Points(geo, mat);
      this.emberPoints.frustumCulled = false;
      this.scene.add(this.emberPoints);
    }

    _initShootingStars() {
      // 3 shooting stars, each rendered as a 10-point luminous streak
      this.meteors = [];
      const pointsPerMeteor = 10;
      const total = 3 * pointsPerMeteor;

      this.meteorPos = new Float32Array(total * 3);
      this.meteorAlpha = new Float32Array(total);
      this.meteorSize = new Float32Array(total);
      const colors = new Float32Array(total * 3);

      for (let m = 0; m < 3; m++) {
        this.meteors.push({
          active: false,
          cooldown: 2.5 + m * 3.8,
          x: 0,
          y: 0,
          z: -5,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 1.0,
        });

        for (let k = 0; k < pointsPerMeteor; k++) {
          const idx = m * pointsPerMeteor + k;
          const i3 = idx * 3;
          colors[i3] = 1.0;
          colors[i3 + 1] = k === 0 ? 0.96 : 0.78;
          colors[i3 + 2] = k === 0 ? 1.0 : 0.94;
          this.meteorSize[idx] = Math.max(0.4, 2.2 - k * 0.19);
        }
      }

      const geo = new THREE.BufferGeometry();
      this.meteorPosAttr = new THREE.BufferAttribute(this.meteorPos, 3);
      this.meteorAlphaAttr = new THREE.BufferAttribute(this.meteorAlpha, 1);
      this.meteorPosAttr.setUsage(THREE.DynamicDrawUsage);
      this.meteorAlphaAttr.setUsage(THREE.DynamicDrawUsage);

      geo.setAttribute("position", this.meteorPosAttr);
      geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
      geo.setAttribute("aSize", new THREE.BufferAttribute(this.meteorSize, 1));
      geo.setAttribute("aAlpha", this.meteorAlphaAttr);

      this.meteorUniforms = {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      const mat = new THREE.ShaderMaterial({
        uniforms: this.meteorUniforms,
        vertexShader: /* glsl */ `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aAlpha;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vColor = aColor;
            vAlpha = aAlpha;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_PointSize = clamp(aSize * uPixelRatio * (8.5 / max(2.0, -mvPosition.z)), 0.0, 12.0 * uPixelRatio);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            if (vAlpha <= 0.005) discard;
            vec2 uv = gl_PointCoord - vec2(0.5);
            float d2 = dot(uv, uv);
            if (d2 > 0.25) discard;
            float glow = exp(-d2 * 16.0) * smoothstep(0.25, 0.13, d2);
            gl_FragColor = vec4(vColor * glow * vAlpha, 1.0);
          }
        `,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });

      this.meteorPoints = new THREE.Points(geo, mat);
      this.meteorPoints.frustumCulled = false;
      this.scene.add(this.meteorPoints);
    }

    _initFireworks() {
      this.maxSparks = 1100;
      const n = this.maxSparks;

      this.sparkPos = new Float32Array(n * 3);
      this.sparkVel = new Float32Array(n * 3);
      this.sparkCol = new Float32Array(n * 3);
      this.sparkLife = new Float32Array(n);
      this.sparkMaxLife = new Float32Array(n);
      this.sparkSize = new Float32Array(n);
      this.sparkAlpha = new Float32Array(n);
      this.cursor = 0;

      const geo = new THREE.BufferGeometry();
      this.fwPosAttr = new THREE.BufferAttribute(this.sparkPos, 3);
      this.fwColAttr = new THREE.BufferAttribute(this.sparkCol, 3);
      this.fwSizeAttr = new THREE.BufferAttribute(this.sparkSize, 1);
      this.fwAlphaAttr = new THREE.BufferAttribute(this.sparkAlpha, 1);

      this.fwPosAttr.setUsage(THREE.DynamicDrawUsage);
      this.fwColAttr.setUsage(THREE.DynamicDrawUsage);
      this.fwSizeAttr.setUsage(THREE.DynamicDrawUsage);
      this.fwAlphaAttr.setUsage(THREE.DynamicDrawUsage);

      geo.setAttribute("position", this.fwPosAttr);
      geo.setAttribute("aColor", this.fwColAttr);
      geo.setAttribute("aSize", this.fwSizeAttr);
      geo.setAttribute("aAlpha", this.fwAlphaAttr);

      this.fwUniforms = {
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      };

      const mat = new THREE.ShaderMaterial({
        uniforms: this.fwUniforms,
        vertexShader: /* glsl */ `
          attribute vec3 aColor;
          attribute float aSize;
          attribute float aAlpha;
          uniform float uPixelRatio;
          varying vec3 vColor;
          varying float vAlpha;

          void main() {
            vColor = aColor;
            vAlpha = aAlpha;
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            float dist = max(1.5, -mvPosition.z);
            gl_PointSize = clamp(aSize * uPixelRatio * (9.5 / dist), 0.0, 22.0 * uPixelRatio);
            gl_Position = projectionMatrix * mvPosition;
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec3 vColor;
          varying float vAlpha;
          void main() {
            if (vAlpha <= 0.005) discard;
            vec2 uv = gl_PointCoord - vec2(0.5);
            float d2 = dot(uv, uv);
            if (d2 > 0.25) discard;
            float core = exp(-d2 * 16.0);
            float halo = 0.42 * exp(-d2 * 4.5);
            float mask = smoothstep(0.25, 0.14, d2);
            gl_FragColor = vec4(vColor * (core + halo) * mask * vAlpha, 1.0);
          }
        `,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
      });

      this.fwPoints = new THREE.Points(geo, mat);
      this.fwPoints.frustumCulled = false;
      this.scene.add(this.fwPoints);
    }

    /**
     * Launch a 3D celebratory burst of glowing sparks around (cx, cy, cz).
     */
    launchBurst(cx, cy, cz, count, heartShaped) {
      const num = count || 120;
      const palette = [
        [1.0, 0.37, 0.64], // Rose pink
        [1.0, 0.84, 0.54], // Champagne gold
        [0.85, 0.70, 1.0], // Soft lavender
        [1.0, 0.96, 0.98], // Starlight white
        [1.0, 0.22, 0.42], // Ruby red
      ];

      for (let i = 0; i < num; i++) {
        const idx = this.cursor;
        this.cursor = (this.cursor + 1) % this.maxSparks;
        const i3 = idx * 3;

        this.sparkPos[i3] = cx;
        this.sparkPos[i3 + 1] = cy;
        this.sparkPos[i3 + 2] = cz;

        if (heartShaped) {
          const t = (i / num) * Math.PI * 2;
          const hx = 16 * Math.pow(Math.sin(t), 3);
          const hy =
            13 * Math.cos(t) -
            5 * Math.cos(2 * t) -
            2 * Math.cos(3 * t) -
            Math.cos(4 * t);
          const speed = 0.14 + Math.random() * 0.04;
          this.sparkVel[i3] = hx * speed;
          this.sparkVel[i3 + 1] = hy * speed;
          this.sparkVel[i3 + 2] = (Math.random() - 0.5) * 0.9;
        } else {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const speed = 1.4 + Math.random() * 2.2;
          this.sparkVel[i3] = Math.sin(phi) * Math.cos(theta) * speed;
          this.sparkVel[i3 + 1] = Math.cos(phi) * speed + 0.55;
          this.sparkVel[i3 + 2] = Math.sin(phi) * Math.sin(theta) * speed * 0.65;
        }

        const c = palette[Math.floor(Math.random() * palette.length)];
        this.sparkCol[i3] = c[0];
        this.sparkCol[i3 + 1] = c[1];
        this.sparkCol[i3 + 2] = c[2];

        const maxL = 1.6 + Math.random() * 1.1;
        this.sparkMaxLife[idx] = maxL;
        this.sparkLife[idx] = maxL;
        this.sparkSize[idx] = 1.8 + Math.random() * 2.0;
        this.sparkAlpha[idx] = 1.0;
      }
    }

    /**
     * Launch a gentle multi-burst birthday sky celebration framing the portrait.
     */
    launchFinale(grand) {
      this.launchBurst(-2.65, 2.0, -0.9, 115, false);
      setTimeout(() => {
        this.launchBurst(2.65, 1.9, -0.9, 115, false);
      }, 250);
      if (grand) {
        setTimeout(() => {
          this.launchBurst(0.0, 2.35, -1.1, 140, true);
        }, 540);
        setTimeout(() => {
          this.launchBurst(-2.2, -0.9, -0.8, 100, false);
          this.launchBurst(2.2, -0.9, -0.8, 100, false);
        }, 880);
      }
    }

    setPixelRatio(dpr) {
      this.starUniforms.uPixelRatio.value = dpr;
      this.emberUniforms.uPixelRatio.value = dpr;
      this.meteorUniforms.uPixelRatio.value = dpr;
      this.fwUniforms.uPixelRatio.value = dpr;
    }

    update(dt) {
      const clampedDt = Math.min(dt, 0.05);
      this.time += clampedDt;
      this.starUniforms.uTime.value = this.time;
      this.emberUniforms.uTime.value = this.time;

      // Subtle slow drift on background starfield
      this.starPoints.rotation.y = Math.sin(this.time * 0.04) * 0.05;

      // Update floating upward wish embers
      for (let i = 0; i < this.emberCount; i++) {
        const i3 = i * 3;
        this.emberPos[i3] += Math.sin(this.time * 0.8 + this.emberPhase[i]) * 0.14 * clampedDt;
        this.emberPos[i3 + 1] += this.emberSpeed[i] * clampedDt;
        if (this.emberPos[i3 + 1] > 5.2) {
          this.emberPos[i3 + 1] = -5.2;
          this.emberPos[i3] = (Math.random() - 0.5) * 14;
        }
      }
      this.emberPosAttr.needsUpdate = true;

      // Update shooting stars
      const pointsPerMeteor = 10;
      for (let m = 0; m < this.meteors.length; m++) {
        const met = this.meteors[m];
        if (!met.active) {
          met.cooldown -= clampedDt;
          if (met.cooldown <= 0) {
            met.active = true;
            const fromLeft = Math.random() < 0.5;
            met.x = fromLeft ? -7.5 - Math.random() * 2 : 7.5 + Math.random() * 2;
            met.y = 2.2 + Math.random() * 3.5;
            met.z = -4.5 - Math.random() * 4.5;
            const speedX = (fromLeft ? 1 : -1) * (7.5 + Math.random() * 3.5);
            met.vx = speedX;
            met.vy = -(2.4 + Math.random() * 1.8);
            met.maxLife = 0.85 + Math.random() * 0.35;
            met.life = met.maxLife;
          } else {
            for (let k = 0; k < pointsPerMeteor; k++) {
              this.meteorAlpha[m * pointsPerMeteor + k] = 0;
            }
            continue;
          }
        }

        met.x += met.vx * clampedDt;
        met.y += met.vy * clampedDt;
        met.life -= clampedDt;

        if (met.life <= 0) {
          met.active = false;
          met.cooldown = 4.2 + Math.random() * 5.5;
          for (let k = 0; k < pointsPerMeteor; k++) {
            this.meteorAlpha[m * pointsPerMeteor + k] = 0;
          }
          continue;
        }

        const lifeRatio = met.life / met.maxLife;
        const envelope = Math.sin(lifeRatio * Math.PI);
        for (let k = 0; k < pointsPerMeteor; k++) {
          const idx = m * pointsPerMeteor + k;
          const i3 = idx * 3;
          const lag = k * 0.022;
          this.meteorPos[i3] = met.x - met.vx * lag;
          this.meteorPos[i3 + 1] = met.y - met.vy * lag;
          this.meteorPos[i3 + 2] = met.z;
          this.meteorAlpha[idx] = envelope * (1.0 - k / pointsPerMeteor) * 0.85;
        }
      }
      this.meteorPosAttr.needsUpdate = true;
      this.meteorAlphaAttr.needsUpdate = true;

      // Update firework sparks
      let activeAny = false;
      const drag = Math.exp(-1.55 * clampedDt);
      const gravity = 1.15 * clampedDt;

      for (let i = 0; i < this.maxSparks; i++) {
        const life = this.sparkLife[i];
        if (life <= 0) {
          this.sparkAlpha[i] = 0;
          continue;
        }
        activeAny = true;
        const i3 = i * 3;

        this.sparkVel[i3] *= drag;
        this.sparkVel[i3 + 1] = this.sparkVel[i3 + 1] * drag - gravity;
        this.sparkVel[i3 + 2] *= drag;

        this.sparkPos[i3] += this.sparkVel[i3] * clampedDt;
        this.sparkPos[i3 + 1] += this.sparkVel[i3 + 1] * clampedDt;
        this.sparkPos[i3 + 2] += this.sparkVel[i3 + 2] * clampedDt;

        const nextLife = Math.max(0, life - clampedDt);
        this.sparkLife[i] = nextLife;

        const ratio = nextLife / Math.max(0.01, this.sparkMaxLife[i]);
        const shimmer = 0.78 + 0.22 * Math.sin(this.time * 18.0 + i * 1.7);
        this.sparkAlpha[i] = ratio * ratio * shimmer;
      }

      if (activeAny) {
        this.fwPosAttr.needsUpdate = true;
        this.fwColAttr.needsUpdate = true;
        this.fwSizeAttr.needsUpdate = true;
        this.fwAlphaAttr.needsUpdate = true;
      }
    }
  }

  global.CelebrationSky = CelebrationSky;
})(window);
