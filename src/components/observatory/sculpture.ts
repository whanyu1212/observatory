import * as THREE from 'three';

type XYZ = [number, number, number];
export const gold = 0xffcf80, ink = 0x182840, mint = 0x7affec;

/** Rigid inlays travel with their parent. Bake a soft key and rim into vertex
 * colours once, so even the smallest gems and engraved marks share one draw.
 * Leave moving parts and surfaces that need real reflections separate. */
export class Inlay {
  private vertices: number[] = [];
  private colors: number[] = [];
  private indices: number[] = [];

  add(geometry: THREE.BufferGeometry, tint: number, at: XYZ, rotation: XYZ = [0, 0, 0], luminous = false) {
    const offset = this.vertices.length / 3;
    geometry.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation)));
    const { position, normal } = geometry.attributes;
    const color = new THREE.Color(tint);
    for (let i = 0; i < position.count; i++) {
      const diffuse = -.42 * normal.getX(i) + .78 * normal.getY(i) + .44 * normal.getZ(i);
      const light = luminous ? 1 : .36 + .78 * Math.max(0, diffuse) + .28 * Math.max(0, -diffuse);
      this.vertices.push(position.getX(i) + at[0], position.getY(i) + at[1], position.getZ(i) + at[2]);
      this.colors.push(color.r * light, color.g * light, color.b * light);
    }
    if (geometry.index) {
      for (const index of geometry.index.array) this.indices.push(offset + index);
    } else {
      for (let i = 0; i < position.count; i++) this.indices.push(offset + i);
    }
    geometry.dispose();
  }

  box(size: XYZ, tint: number, at: XYZ, rotation?: XYZ, luminous = false) {
    this.add(new THREE.BoxGeometry(...size), tint, at, rotation, luminous);
  }

  jewel(size: XYZ, tint: number, at: XYZ, rotation?: XYZ) {
    this.add(new THREE.OctahedronGeometry(1).scale(...size), tint, at, rotation);
  }

  arc(radius: number, thickness: number, tint: number, at: XYZ, rotation: XYZ, sweep = Math.PI * 2) {
    this.add(new THREE.TorusGeometry(radius, thickness, 4, Math.ceil(sweep * 5), sweep), tint, at, rotation);
  }

  mount(parent: THREE.Object3D) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
    parent.add(mesh);
    return mesh;
  }
}
