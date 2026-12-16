function createSingleGateModel(THREE) {
  const root = new THREE.Group();
  root.name = "single-gate";

  const shell = new THREE.MeshStandardMaterial({ color: 0x294558, metalness: 0.58, roughness: 0.3 });
  const trim = new THREE.MeshStandardMaterial({ color: 0x111d29, metalness: 0.48, roughness: 0.36 });
  const steel = new THREE.MeshStandardMaterial({ color: 0x9ab6c5, metalness: 0.74, roughness: 0.24 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x77ecd7, emissive: 0x074b47, emissiveIntensity: 0.38,
    transparent: true, opacity: 0.58, roughness: 0.16, depthWrite: false
  });

  function roundedPrism(width, length, depth, radius) {
    const x = width / 2;
    const z = length / 2;
    const outline = new THREE.Shape();
    outline.moveTo(-x + radius, -z);
    outline.lineTo(x - radius, -z);
    outline.quadraticCurveTo(x, -z, x, -z + radius);
    outline.lineTo(x, z - radius);
    outline.quadraticCurveTo(x, z, x - radius, z);
    outline.lineTo(-x + radius, z);
    outline.quadraticCurveTo(-x, z, -x, z - radius);
    outline.lineTo(-x, -z + radius);
    outline.quadraticCurveTo(-x, -z, -x + radius, -z);
    const geometry = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false, curveSegments: 6 });
    return geometry.rotateX(-Math.PI / 2);
  }

  function addMesh(geometry, material, x, y, z, parent = root) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const base = roundedPrism(0.46, 2.34, 0.08, 0.16);
  const housing = roundedPrism(0.40, 2.12, 0.75, 0.17);
  const cap = roundedPrism(0.42, 2.18, 0.11, 0.17);
  const trimLine = new THREE.BoxGeometry(0.018, 0.024, 1.65);
  for (const x of [-0.77, 0.77]) {
    addMesh(base, trim, x, 0, 0);
    addMesh(housing, shell, x, 0.08, 0);
    addMesh(cap, trim, x, 0.83, 0);
    addMesh(trimLine, steel, x * 1.24, 0.82, 0);
  }

  const readerCase = roundedPrism(0.27, 0.34, 0.055, 0.05);
  const readerGlow = new THREE.MeshStandardMaterial({ color: 0x23b9aa, emissive: 0x0f807f, emissiveIntensity: 0.65 });
  addMesh(readerCase, steel, 0.77, 0.94, 0.68);
  addMesh(new THREE.BoxGeometry(0.18, 0.015, 0.22), readerGlow, 0.77, 1, 0.68);

  function makeLeaf(side) {
    const pivot = new THREE.Group();
    pivot.position.x = side * 0.55;
    addMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 12), steel, 0, 0.44, 0, pivot);
    const panel = new THREE.Shape();
    panel.moveTo(0.03, 0.12);
    panel.lineTo(0.43, 0.12);
    panel.quadraticCurveTo(0.52, 0.13, 0.52, 0.23);
    panel.lineTo(0.52, 0.55);
    panel.quadraticCurveTo(0.51, 0.61, 0.45, 0.63);
    panel.lineTo(0.03, 0.77);
    panel.closePath();
    const leaf = new THREE.ExtrudeGeometry(panel, { depth: 0.025, bevelEnabled: false, curveSegments: 8 });
    const wing = addMesh(leaf, glass, 0, 0, -0.0125, pivot);
    wing.scale.x = -side;
    root.add(pivot);
    return pivot;
  }

  function makeSignal(z) {
    const mats = {};
    const lamp = new THREE.BoxGeometry(0.10, 0.022, 0.12);
    const colors = [[1, 0x34d399], [2, 0xf87171]];
    colors.forEach(([bit, color], index) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: color, emissiveIntensity: 0 });
      addMesh(lamp, mat, -0.77 + (index === 0 ? -0.06 : 0.06), 0.947, z);
      mats[bit] = mat;
    });
    return { mats };
  }

  const padMaterial = new THREE.MeshStandardMaterial({
    color: 0x0284c7, emissive: 0x0284c7, emissiveIntensity: 0.28,
    transparent: true, opacity: 0.2, depthWrite: false
  });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 1.20), padMaterial);
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.008;
  root.add(pad);

  const beamMaterial = new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.22 });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 1.12, 8), beamMaterial);
  beam.rotation.z = Math.PI / 2;
  beam.position.y = 0.40;
  root.add(beam);

  return {
    root,
    doors: { 1: { leftPivot: makeLeaf(-1), rightPivot: makeLeaf(1), angle: 0, targetAngle: 0 } },
    leds: { 1: makeSignal(0.91), 2: makeSignal(-0.91) },
    safety: { 1: { mesh: pad, mat: padMaterial } },
    beams: [beam]
  };
}
