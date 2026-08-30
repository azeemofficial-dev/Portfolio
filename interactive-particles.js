/* ═══════════════════════════════════════════
   VENGENCE UI INTERACTIVE PARTICLES
   Ported directly from Vengence UI (React/Three.js)
   to Vanilla JavaScript + Three.js
   ═══════════════════════════════════════════ */
(() => {
  if (typeof THREE === "undefined") return;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced) return;

  const canvas = document.getElementById("interactive-particles");
  if (!canvas) return;

  const container = canvas.parentElement; // .poster-stage
  if (!container) return;

  /* ─── TouchTexture Class (Off-screen canvas recording cursor trail) ─── */
  class TouchTexture {
    constructor(radius = 0.18) {
      this.size = 64;
      this.maxAge = 90;
      this.radius = radius * this.size;
      this.trail = [];

      this.canvas = document.createElement("canvas");
      this.canvas.width = this.size;
      this.canvas.height = this.size;
      this.ctx = this.canvas.getContext("2d");
      this.clear();

      this.texture = new THREE.Texture(this.canvas);
      this.texture.minFilter = THREE.LinearFilter;
      this.texture.magFilter = THREE.LinearFilter;
    }

    clear() {
      this.ctx.fillStyle = "black";
      this.ctx.fillRect(0, 0, this.size, this.size);
    }

    addTouch(point) {
      let force = 0;
      const last = this.trail[this.trail.length - 1];
      if (last) {
        const dx = point.x - last.x;
        const dy = point.y - last.y;
        const dd = dx * dx + dy * dy;
        force = Math.min(dd * 10000, 1.0);
      }
      this.trail.push({ x: point.x, y: point.y, age: 0, force: Math.max(force, 0.4) });
    }

    update() {
      this.clear();
      for (let i = this.trail.length - 1; i >= 0; i--) {
        const point = this.trail[i];
        point.age++;
        if (point.age > this.maxAge) {
          this.trail.splice(i, 1);
        } else {
          this.drawPoint(point);
        }
      }
      this.texture.needsUpdate = true;
    }

    drawPoint(point) {
      const pos = {
        x: point.x * this.size,
        y: (1 - point.y) * this.size,
      };

      let intensity = 1.0;
      if (point.age < this.maxAge * 0.2) {
        intensity = point.age / (this.maxAge * 0.2);
      } else {
        intensity = 1.0 - (point.age - this.maxAge * 0.2) / (this.maxAge * 0.8);
      }
      intensity *= point.force;

      const radius = this.radius * intensity;
      const grd = this.ctx.createRadialGradient(
        pos.x, pos.y, radius * 0.1,
        pos.x, pos.y, radius
      );
      grd.addColorStop(0, `rgba(255, 255, 255, ${intensity})`);
      grd.addColorStop(1, "rgba(0, 0, 0, 0)");

      this.ctx.beginPath();
      this.ctx.fillStyle = grd;
      this.ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  /* ─── Shaders (Vengence UI GLSL) ─── */
  const VERTEX_SHADER = `
    precision highp float;

    attribute float pindex;
    attribute vec3 position;
    attribute vec3 offset;
    attribute vec2 uv;
    attribute float angle;

    uniform mat4 modelViewMatrix;
    uniform mat4 projectionMatrix;

    uniform float uTime;
    uniform float uRandom;
    uniform float uDepth;
    uniform float uSize;
    uniform vec2 uTextureSize;
    uniform sampler2D uTexture;
    uniform sampler2D uTouch;

    varying vec2 vPUv;
    varying vec2 vUv;

    // 2D Simplex Noise
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

    float snoise(vec2 v) {
      const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
      vec2 i  = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
      m = m*m; m = m*m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0*a0 + h*h);
      vec3 g;
      g.x  = a0.x  * x0.x  + h.x  * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    float random(float n) {
      return fract(sin(n) * 43758.5453123);
    }

    void main() {
      vUv = uv;
      vec2 puv = offset.xy / uTextureSize;
      vPUv = puv;

      vec4 colA = texture2D(uTexture, puv);

      vec3 displaced = offset;
      displaced.xy += vec2(random(pindex) - 0.5, random(offset.x + pindex) - 0.5) * uRandom;
      float rndz = random(pindex) + snoise(vec2(pindex * 0.1, uTime * 0.1));
      displaced.z += rndz * (random(pindex) * 2.0 * uDepth);

      // Touch displacement from cursor trail
      float t = texture2D(uTouch, puv).r;
      displaced.z += t * 45.0 * rndz;
      displaced.x += cos(angle) * t * 35.0 * rndz;
      displaced.y += sin(angle) * t * 35.0 * rndz;

      float psize = (snoise(vec2(uTime * 0.5, pindex)) + 2.0);
      float grey = colA.r * 0.21 + colA.g * 0.71 + colA.b * 0.07;
      psize *= max(grey, 0.3);
      psize *= uSize;

      vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
      mvPosition.xyz += position * psize;
      vec4 finalPosition = projectionMatrix * mvPosition;

      gl_Position = finalPosition;
    }
  `;

  const FRAGMENT_SHADER = `
    precision highp float;

    uniform sampler2D uTexture;
    uniform vec3 uColor;

    varying vec2 vPUv;
    varying vec2 vUv;

    void main() {
      vec4 colA = texture2D(uTexture, vPUv);
      if (colA.a < 0.08) discard;

      float radius = 0.5;
      float border = 0.45;
      float dist = radius - distance(vUv, vec2(0.5));
      float t = smoothstep(0.0, border, dist);

      // Preserve original particle color with subtle accent tint
      vec3 col = mix(colA.rgb, uColor * (colA.r * 0.3 + colA.g * 0.5 + colA.b * 0.2), 0.25);
      float alpha = t * colA.a;

      gl_FragColor = vec4(col, alpha);
    }
  `;

  /* ─── Main Application Setup ─── */
  const touchTexture = new TouchTexture();

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 10000);
  camera.position.z = 300;

  // Invisible interaction plane for Raycaster
  const hitPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1000, 1000),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  scene.add(hitPlane);

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2(-9999, -9999);

  /* ─── Load Texture & Init Geometry ─── */
  const textureLoader = new THREE.TextureLoader();
  textureLoader.load("assets/aa-cutout.png", (texture) => {
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    const imgWidth = texture.image.width || 300;
    const imgHeight = texture.image.height || 450;

    // Grid size for particles (e.g. 140x210 = ~29,400 particles)
    const gridX = 130;
    const gridY = Math.round(gridX * (imgHeight / imgWidth));
    const numParticles = gridX * gridY;

    // Instanced geometry
    const geometry = new THREE.InstancedBufferGeometry();

    // Quad geometry for each particle (small plane)
    const quadPositions = new THREE.BufferAttribute(
      new Float32Array([
        -0.5,  0.5, 0.0,
         0.5,  0.5, 0.0,
        -0.5, -0.5, 0.0,
         0.5, -0.5, 0.0,
      ]),
      3
    );
    const quadUvs = new THREE.BufferAttribute(
      new Float32Array([
        0.0, 1.0,
        1.0, 1.0,
        0.0, 0.0,
        1.0, 0.0,
      ]),
      2
    );
    const quadIndices = [0, 2, 1, 2, 3, 1];

    geometry.setAttribute("position", quadPositions);
    geometry.setAttribute("uv", quadUvs);
    geometry.setIndex(quadIndices);

    // Instance attributes
    const offsets = new Float32Array(numParticles * 3);
    const angles = new Float32Array(numParticles);
    const pindices = new Float32Array(numParticles);

    // Center particle plane
    const planeW = 160;
    const planeH = planeW * (imgHeight / imgWidth);

    for (let i = 0; i < numParticles; i++) {
      const ix = i % gridX;
      const iy = Math.floor(i / gridX);

      // Offset in world space centered around (0,0)
      const u = ix / (gridX - 1);
      const v = iy / (gridY - 1);

      const x = (u - 0.5) * planeW;
      const y = (v - 0.5) * planeH;
      const z = 0;

      offsets[i * 3 + 0] = x;
      offsets[i * 3 + 1] = y;
      offsets[i * 3 + 2] = z;

      angles[i] = Math.random() * Math.PI * 2;
      pindices[i] = i;
    }

    geometry.setAttribute("offset", new THREE.InstancedBufferAttribute(offsets, 3));
    geometry.setAttribute("angle", new THREE.InstancedBufferAttribute(angles, 1));
    geometry.setAttribute("pindex", new THREE.InstancedBufferAttribute(pindices, 1));

    // Align invisible hit plane size and position with particle plane
    hitPlane.geometry.dispose();
    hitPlane.geometry = new THREE.PlaneGeometry(planeW, planeH);

    // Shader Material
    const material = new THREE.RawShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uRandom: { value: 1.0 },
        uDepth: { value: 4.0 },
        uSize: { value: 1.8 },
        uTextureSize: { value: new THREE.Vector2(planeW, planeH) },
        uTexture: { value: texture },
        uTouch: { value: touchTexture.texture },
        uColor: { value: new THREE.Color(0xdfb15b) }, // Gold theme accent
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      transparent: true,
    });

    const particlesMesh = new THREE.Mesh(geometry, material);
    scene.add(particlesMesh);

    // Position camera to fit particle plane nicely
    function resize() {
      const rect = container.getBoundingClientRect();
      const width = rect.width || 800;
      const height = rect.height || 500;

      renderer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      // Adjust camera Z so plane fits
      const fov = camera.fov * (Math.PI / 180);
      const distanceNeeded = (planeH / 2) / Math.tan(fov / 2);
      camera.position.z = Math.max(distanceNeeded * 1.15, 220);
    }

    resize();
    window.addEventListener("resize", resize);

    /* ─── Raycaster Mouse Tracker ─── */
    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObject(hitPlane);

      if (intersects.length > 0) {
        const uv = intersects[0].uv;
        touchTexture.addTouch(uv);
      }
    }

    container.addEventListener("mousemove", onPointerMove);
    container.addEventListener("touchmove", onPointerMove, { passive: true });

    container.addEventListener("mouseleave", () => {
      mouse.set(-9999, -9999);
    });

    /* ─── Intro Animation & Render Loop ─── */
    const clock = new THREE.Clock();

    // GSAP entrance tween on uRandom (scatter -> assemble)
    if (typeof gsap !== "undefined") {
      material.uniforms.uRandom.value = 35.0;
      gsap.to(material.uniforms.uRandom, {
        value: 0.0,
        duration: 2.2,
        ease: "power2.out",
        delay: 0.5,
      });
    } else {
      material.uniforms.uRandom.value = 0.0;
    }

    canvas.style.opacity = "1";

    function animate() {
      requestAnimationFrame(animate);

      touchTexture.update();
      material.uniforms.uTime.value = clock.getElapsedTime();

      renderer.render(scene, camera);
    }

    animate();
  });
})();
