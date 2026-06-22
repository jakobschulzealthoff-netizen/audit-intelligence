import * as THREE from "./assets/vendor/three.module.min.js";

const canvas = document.querySelector("#spine-canvas");

if (canvas && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const clock = new THREE.Clock();
  const spine = new THREE.Group();
  const vertebrae = [];
  const energyNodes = [];
  const rings = [];

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;

  scene.add(spine);
  camera.position.set(0, 12.5, 10.8);

  const metal = new THREE.MeshPhysicalMaterial({
    color: 0x9db3b0,
    metalness: 0.82,
    roughness: 0.18,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    transmission: 0.08,
    thickness: 0.35,
    envMapIntensity: 1.4
  });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x122b28, metalness: 0.92, roughness: 0.2 });
  const discMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x183d38,
    emissive: 0x0e5149,
    emissiveIntensity: 0.7,
    metalness: 0.65,
    roughness: 0.24,
    transparent: true,
    opacity: 0.92
  });
  const cyanMaterial = new THREE.MeshBasicMaterial({ color: 0x72f1df, transparent: true, opacity: 0.42 });
  const limeMaterial = new THREE.MeshBasicMaterial({ color: 0xc9f36b, transparent: true, opacity: 0.66 });

  const bodyGeometry = new THREE.SphereGeometry(0.58, 28, 18);
  const archGeometry = new THREE.TorusGeometry(0.48, 0.105, 10, 24, Math.PI * 1.55);
  const processGeometry = new THREE.CapsuleGeometry(0.085, 0.62, 5, 10);
  const shortProcessGeometry = new THREE.CapsuleGeometry(0.07, 0.36, 5, 10);
  const discGeometry = new THREE.CylinderGeometry(0.53, 0.56, 0.095, 28);

  function createVertebra(index, count) {
    const t = index / (count - 1);
    const group = new THREE.Group();
    const regionScale = t < 0.18 ? 0.72 + t * 1.4 : t > 0.76 ? 1.14 + (t - 0.76) * 0.82 : 0.98 + Math.sin(t * Math.PI) * 0.15;
    const curveX = Math.sin(t * Math.PI * 2.25) * 0.24;
    const curveZ = Math.sin(t * Math.PI * 1.7 + 0.4) * 0.2;

    group.position.set(curveX, 15.2 - t * 30.4, curveZ);
    group.scale.setScalar(regionScale);
    group.rotation.y = Math.sin(t * Math.PI * 3.2) * 0.08;
    group.rotation.z = Math.sin(t * Math.PI * 2.25) * -0.035;

    const body = new THREE.Mesh(bodyGeometry, metal);
    body.scale.set(1.12, 0.34, 0.72);
    body.castShadow = true;
    group.add(body);

    const inner = new THREE.Mesh(bodyGeometry, darkMetal);
    inner.scale.set(0.72, 0.22, 0.5);
    inner.position.z = -0.22;
    group.add(inner);

    const arch = new THREE.Mesh(archGeometry, metal);
    arch.rotation.x = Math.PI / 2;
    arch.rotation.z = Math.PI * 0.73;
    arch.position.z = -0.34;
    group.add(arch);

    [-1, 1].forEach((side) => {
      const transverse = new THREE.Mesh(processGeometry, metal);
      transverse.position.set(side * 0.62, 0.02, -0.14);
      transverse.rotation.z = side * Math.PI / 2.25;
      transverse.rotation.x = side * 0.12;
      group.add(transverse);

      const facet = new THREE.Mesh(shortProcessGeometry, metal);
      facet.position.set(side * 0.35, 0.18, -0.43);
      facet.rotation.z = side * 0.55;
      group.add(facet);
    });

    const spinous = new THREE.Mesh(processGeometry, metal);
    spinous.scale.set(0.86, 1.12, 0.86);
    spinous.position.set(0, -0.02, -0.72);
    spinous.rotation.x = Math.PI / 2.35;
    group.add(spinous);

    const disc = new THREE.Mesh(discGeometry, discMaterial.clone());
    disc.position.y = -0.39;
    group.add(disc);
    energyNodes.push(disc);

    group.userData = { phase: index * 0.31, baseY: group.position.y, baseX: curveX };
    vertebrae.push(group);
    spine.add(group);
  }

  const vertebraCount = 0;
  for (let index = 0; index < vertebraCount; index += 1) createVertebra(index, vertebraCount);

  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 16, -0.12),
    new THREE.Vector3(0.2, 8, 0.02),
    new THREE.Vector3(-0.18, 0, -0.06),
    new THREE.Vector3(0.2, -8, 0.02),
    new THREE.Vector3(0, -16, -0.1)
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 220, 0.022, 10, false), cyanMaterial);
  spine.add(cord);

  const core = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 220, 0.007, 8, false), limeMaterial);
  spine.add(core);

  const ringGeometry = new THREE.TorusGeometry(1.38, 0.018, 8, 96);
  [10.8, 5.2, 0, -5.4, -10.8].forEach((y, index) => {
    const ring = new THREE.Mesh(ringGeometry, index % 2 ? limeMaterial.clone() : cyanMaterial.clone());
    ring.position.set(Math.sin(index) * 0.1, y, 0);
    ring.rotation.x = Math.PI / 2.25;
    ring.rotation.y = index * 0.34;
    ring.material.opacity = 0.18;
    ring.userData.phase = index;
    rings.push(ring);
    spine.add(ring);
  });

  const particleCount = 380;
  const particlePositions = new Float32Array(particleCount * 3);
  for (let index = 0; index < particleCount; index += 1) {
    const radius = 1.3 + Math.random() * 2.8;
    const angle = Math.random() * Math.PI * 2;
    particlePositions[index * 3] = Math.cos(angle) * radius;
    particlePositions[index * 3 + 1] = 16 - Math.random() * 32;
    particlePositions[index * 3 + 2] = Math.sin(angle) * radius - 0.5;
  }
  const particlesGeometry = new THREE.BufferGeometry();
  particlesGeometry.setAttribute("position", new THREE.BufferAttribute(particlePositions, 3));
  const particles = new THREE.Points(particlesGeometry, new THREE.PointsMaterial({ color: 0x72f1df, size: 0.025, transparent: true, opacity: 0.34 }));
  spine.add(particles);

  scene.add(new THREE.HemisphereLight(0xaafdf0, 0x04110f, 1.25));
  const keyLight = new THREE.DirectionalLight(0xf5ffff, 4.8);
  keyLight.position.set(4, 5, 8);
  scene.add(keyLight);
  const cyanLight = new THREE.PointLight(0x54ffe7, 28, 15, 1.6);
  cyanLight.position.set(-3.2, 2, 4);
  scene.add(cyanLight);
  const limeLight = new THREE.PointLight(0xc9f36b, 18, 12, 1.8);
  limeLight.position.set(3, -5, 3);
  scene.add(limeLight);

  let scrollProgress = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let lastCameraY = camera.position.y;

  function resize() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * renderer.getPixelRatio()) || canvas.height !== Math.round(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
  }

  function readScroll() {
    const range = document.documentElement.scrollHeight - window.innerHeight;
    scrollProgress = range > 0 ? Math.min(Math.max(window.scrollY / range, 0), 1) : 0;
  }

  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("pointermove", (event) => {
    targetPointerX = (event.clientX / window.innerWidth - 0.5) * 2;
    targetPointerY = (event.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  window.addEventListener("resize", resize, { passive: true });

  readScroll();
  resize();

  function render() {
    const elapsed = clock.getElapsedTime();
    const targetCameraY = THREE.MathUtils.lerp(13.2, -13.2, scrollProgress);
    lastCameraY = THREE.MathUtils.lerp(lastCameraY, targetCameraY, 0.055);
    pointerX = THREE.MathUtils.lerp(pointerX, targetPointerX, 0.035);
    pointerY = THREE.MathUtils.lerp(pointerY, targetPointerY, 0.035);

    camera.position.y = lastCameraY + pointerY * 0.18;
    camera.position.x = pointerX * 0.42;
    camera.position.z = window.innerWidth < 720 ? 12.8 : 10.8;
    camera.lookAt(0, lastCameraY, 0);

    spine.rotation.y = pointerX * 0.1 + Math.sin(elapsed * 0.18) * 0.045;
    particles.rotation.y = elapsed * 0.025;

    vertebrae.forEach((vertebra, index) => {
      const distance = Math.abs(vertebra.position.y - lastCameraY);
      const influence = Math.max(0, 1 - distance / 4.2);
      vertebra.rotation.y = Math.sin(elapsed * 0.62 + vertebra.userData.phase) * 0.035 + pointerX * influence * 0.11;
      vertebra.position.x = vertebra.userData.baseX + Math.sin(elapsed * 0.48 + index * 0.22) * 0.012;
    });

    energyNodes.forEach((node, index) => {
      const wave = (elapsed * 2.1 - index * 0.17) % 7;
      node.material.emissiveIntensity = 0.48 + Math.max(0, 1 - Math.abs(wave - 3.5)) * 2.2;
    });

    rings.forEach((ring) => {
      const distance = Math.abs(ring.position.y - lastCameraY);
      ring.material.opacity = 0.12 + Math.max(0, 1 - distance / 5) * 0.58;
      ring.rotation.z = elapsed * (0.14 + ring.userData.phase * 0.015) * (ring.userData.phase % 2 ? -1 : 1);
    });

    renderer.render(scene, camera);
    requestAnimationFrame(render);
  }

  requestAnimationFrame(render);
} else {
  document.documentElement.classList.add("spine-static");
}
