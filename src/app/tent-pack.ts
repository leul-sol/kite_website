import { BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TubeGeometry, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

function phase(progress: number, start: number, end: number) {
  const t = Math.min(1, Math.max(0, (progress - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

export function createTentPack() {
  const group = new Group();
  const pack = new Group();
  const flap = new Group();
  const roll = new Group();
  const poles = new Group();
  group.add(pack, roll, poles);
  pack.position.set(-1.23, 0, 0.28);
  pack.rotation.y = -0.22;

  const cloth = new MeshStandardMaterial({ color: "#414c3e", roughness: 0.95 });
  const pocket = new MeshStandardMaterial({ color: "#566144", roughness: 0.9 });
  const binding = new MeshStandardMaterial({ color: "#222c26", roughness: 0.92 });
  const strap = new MeshStandardMaterial({ color: "#a57b44", roughness: 0.86 });
  const bedding = new MeshStandardMaterial({ color: "#6e7750", roughness: 0.94 });
  const metal = new MeshStandardMaterial({ color: "#757a70", roughness: 0.42, metalness: 0.52 });

  function box(parent: Group, material: MeshStandardMaterial, w: number, h: number, d: number,
    x: number, y: number, z: number, radius = 0.025) {
    const geometry = radius === 0 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, radius);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function loop(points: [number, number, number][], radius: number) {
    const path = new CatmullRomCurve3(points.map(point => new Vector3(...point)));
    pack.add(new Mesh(new TubeGeometry(path, 16, radius, 6, false), binding));
  }

  // Separate panels keep the opening hollow when the lid lifts.
  box(pack, binding, 0.54, 0.075, 0.36, 0, 0.055, 0);
  box(pack, cloth, 0.54, 0.47, 0.105, 0, 0.27, -0.12, 0.05);
  box(pack, cloth, 0.50, 0.37, 0.11, 0, 0.228, 0.12, 0.05);
  for (const side of [-1, 1]) {
    box(pack, cloth, 0.085, 0.43, 0.30, side * 0.225, 0.252, 0, 0.04);
    box(pack, pocket, 0.063, 0.20, 0.20, side * 0.254, 0.155, 0.021, 0.031);
    loop([[side * 0.13, 0.426, -0.166], [side * 0.249, 0.372, -0.31],
      [side * 0.309, 0.19, -0.349], [side * 0.214, 0.071, -0.142]], 0.022);
    box(pack, strap, 0.037, 0.35, 0.032, side * 0.14, 0.26, 0.173, 0);
    box(pack, binding, 0.056, 0.047, 0.028, side * 0.14, 0.32, 0.197);
  }
  loop([[-0.067, 0.47, -0.141], [-0.043, 0.53, -0.17], [0.043, 0.53, -0.17], [0.067, 0.47, -0.141]], 0.012);
  box(pack, pocket, 0.33, 0.178, 0.09, 0, 0.157, 0.192, 0.044);
  box(pack, binding, 0.28, 0.012, 0.017, 0, 0.212, 0.234, 0);
  flap.position.set(0, 0.463, -0.145);
  box(flap, pocket, 0.54, 0.09, 0.35, 0, 0.016, 0.165, 0.044);
  box(flap, binding, 0.53, 0.038, 0.071, 0, 0.007, 0.329);
  pack.add(flap);

  // The pack fades with the campsite, while the gear keeps its own opaque materials.
  const packMaterials = new Map<MeshStandardMaterial, MeshStandardMaterial>();
  pack.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const original = object.material as MeshStandardMaterial;
    let material = packMaterials.get(original);
    if (!material) {
      material = original.clone();
      packMaterials.set(original, material);
    }
    object.material = material;
  });

  function rod(parent: Group, material: MeshStandardMaterial, radius: number, length: number,
    along: number, vertical: number, depth: number) {
    const mesh = new Mesh(new CylinderGeometry(radius, radius, length, 14), material);
    mesh.rotation.z = Math.PI / 2;
    mesh.position.set(along, vertical, depth);
    parent.add(mesh);
  }

  rod(roll, bedding, 0.103, 0.435, 0, 0, 0);
  rod(roll, cloth, 0.087, 0.452, 0, 0, 0);
  for (const edge of [-0.142, 0.142]) rod(roll, strap, 0.107, 0.036, edge, 0, 0);
  for (const offset of [-0.029, 0, 0.029]) {
    rod(poles, binding, 0.014, 0.47, 0, offset, offset * 0.55);
    for (const end of [-0.19, 0.19]) rod(poles, metal, 0.015, 0.035, end, offset, offset * 0.55);
  }
  rod(poles, strap, 0.05, 0.038, 0, 0, 0);

  function placePiece(piece: Group, travel: number, destinationX: number, destinationZ: number, restY: number, spin: number) {
    piece.position.set(-1.23 + (destinationX + 1.23) * travel,
      0.36 + (restY - 0.36) * travel + 0.63 * Math.sin(Math.PI * travel),
      0.3 + (destinationZ - 0.3) * travel);
    piece.rotation.set(0, -0.18 + spin * travel, 0.39 * Math.sin(Math.PI * travel));
  }

  return {
    group,
    draw(unpack: number, pitch: number, sceneFade: number) {
      const opening = phase(unpack, 0, 0.29);
      const matOut = phase(unpack, 0.18, 0.64);
      const polesOut = phase(unpack, 0.43, 1);
      flap.rotation.x = -1.65 * opening;
      const packFade = phase(sceneFade, 0.36, 0.92);
      pack.visible = packFade < 1;
      packMaterials.forEach(material => {
        material.opacity = 1 - packFade;
        material.transparent = packFade > 0;
        material.depthWrite = packFade === 0;
      });
      const unroll = phase(pitch, 0, 0.21);
      const unbundle = phase(pitch, 0.07, 0.28);
      roll.visible = matOut > 0 && unroll < 1;
      poles.visible = polesOut > 0 && unbundle < 1;
      placePiece(roll, matOut, 0.09, -0.08, 0.108 - 0.054 * unroll, 0.16);
      placePiece(poles, polesOut, 0.33, 0.51, 0.05, -0.35);
      roll.scale.set(1 + 0.18 * unroll, 1 - 0.96 * unroll, 1 - 0.88 * unroll);
      poles.scale.setScalar(1 - 0.62 * unbundle);
    },
    dispose() {
      group.traverse(object => { if (object instanceof Mesh) object.geometry.dispose(); });
      packMaterials.forEach(material => material.dispose());
      for (const material of [cloth, pocket, binding, strap, bedding, metal]) material.dispose();
    },
  };
}
