// The engine's scene graph: things that hang on other things. An object keeps its place, turn and size as plain
// numbers; its matrices are only worked out again when one of those numbers (or a matrix above it) has changed, so a
// page full of still paper costs almost nothing to walk through.
import { Color, Euler, Matrix4, Vector3 } from "./math.js";

export class Object3D {
  constructor() {
    this.parent = null;
    this.children = [];
    this.position = new Vector3();
    this.rotation = new Euler();
    this.scale = new Vector3(1, 1, 1);
    this.visible = true;
    this.castShadow = false;
    this.receiveShadow = false;
    this.renderOrder = 0; // (of see-through things: later ones are drawn over earlier ones)
    this.unseen = false; // stays in the scene but isn't drawn by itself (its paper is in a batch)
    this.userData = {};
    this.matrix = new Matrix4();
    this.matrixWorld = new Matrix4();
    this.version = 0; // goes up whenever matrixWorld changes
    this.was = [0, 0, 0, 0, 0, 0, 1, 1, 1]; // the numbers `matrix` was made from
    this.on = null; // the parent, and its version, that matrixWorld was made with
    this.onVersion = -1;
  }
  add(...list) {
    for (const o of list) {
      o.parent?.remove(o);
      o.parent = this;
      this.children.push(o);
    }
    return this;
  }
  remove(o) {
    const i = this.children.indexOf(o);
    if (i < 0) return this;
    this.children.splice(i, 1);
    o.parent = null;
    return this;
  }
  clear() {
    for (const o of this.children) o.parent = null;
    this.children.length = 0;
    return this;
  }
  /** Bring this object's own matrices up to date (its parent's must be). */
  updateMatrix() {
    const p = this.position,
      r = this.rotation,
      s = this.scale,
      w = this.was,
      on = this.parent;
    let fresh = this.on !== on || (on !== null && this.onVersion !== on.version) || this.version === 0;
    if (
      p.x !== w[0] ||
      p.y !== w[1] ||
      p.z !== w[2] ||
      r.x !== w[3] ||
      r.y !== w[4] ||
      r.z !== w[5] ||
      s.x !== w[6] ||
      s.y !== w[7] ||
      s.z !== w[8]
    ) {
      w[0] = p.x;
      w[1] = p.y;
      w[2] = p.z;
      w[3] = r.x;
      w[4] = r.y;
      w[5] = r.z;
      w[6] = s.x;
      w[7] = s.y;
      w[8] = s.z;
      this.matrix.place(p, r, s);
      fresh = true;
    }
    if (!fresh) return;
    if (on) {
      this.matrixWorld.multiplyAffine(on.matrixWorld, this.matrix);
      this.onVersion = on.version;
    } else this.matrixWorld.copy(this.matrix);
    this.on = on;
    this.version++;
  }
  updateWorldMatrix(up, down) {
    if (up) this.parent?.updateWorldMatrix(true, false);
    this.updateMatrix();
    if (down) for (const c of this.children) c.updateWorldMatrix(false, true);
  }
  getWorldPosition(v) {
    this.updateWorldMatrix(true, false);
    const e = this.matrixWorld.elements;
    return v.set(e[12], e[13], e[14]);
  }
  traverse(f) {
    f(this);
    for (const c of this.children) c.traverse(f);
  }
  /** A copy that shares the geometry and the materials. */
  clone(deep = true) {
    const o = this.blank();
    o.position.copy(this.position);
    o.rotation.copy(this.rotation);
    o.scale.copy(this.scale);
    o.visible = this.visible;
    o.castShadow = this.castShadow;
    o.receiveShadow = this.receiveShadow;
    o.renderOrder = this.renderOrder;
    o.unseen = this.unseen;
    o.userData = { ...this.userData };
    if (deep) for (const c of this.children) o.add(c.clone(true));
    return o;
  }
  blank() {
    return new this.constructor();
  }
}

export class Group extends Object3D {}

export class Mesh extends Object3D {
  constructor(geometry, material) {
    super();
    this.geometry = geometry;
    this.material = material;
    this.drawn = null; // what the renderer keeps about it
  }
  blank() {
    return new Mesh(this.geometry, Array.isArray(this.material) ? this.material.slice() : this.material);
  }
}
Mesh.prototype.isMesh = true;

/** Many copies of one small piece in one draw, each with its own matrix and colour. */
export class InstancedMesh extends Mesh {
  constructor(geometry, material, max) {
    super(geometry, material);
    this.max = max;
    this.count = max;
    this.data = new Float32Array(max * 16); // three rows of the matrix, then the colour
    this.data.fill(1);
    this.isInstancedMesh = true;
  }
  setMatrixAt(i, m) {
    const e = m.elements,
      d = this.data,
      o = i * 16;
    for (let r = 0; r < 3; r++) {
      d[o + r * 4] = e[r];
      d[o + r * 4 + 1] = e[r + 4];
      d[o + r * 4 + 2] = e[r + 8];
      d[o + r * 4 + 3] = e[r + 12];
    }
  }
  setColorAt(i, c) {
    c.toArray(this.data, i * 16 + 12);
  }
}

/** A soft picture that always faces the camera. */
export class Sprite extends Object3D {
  constructor(material) {
    super();
    this.material = material;
  }
  blank() {
    return new Sprite(this.material);
  }
}
Sprite.prototype.isSprite = true;

/** Sprites of one size at the corners of a geometry (the stars). */
export class Points extends Object3D {
  constructor(geometry, material) {
    super();
    this.geometry = geometry;
    this.material = material;
  }
}
Points.prototype.isPoints = true;

/** The scene, with the light and the air everything in it stands in. */
export class Scene extends Object3D {
  constructor() {
    super();
    this.exposure = 1;
    /** Light from the open sky above and thrown back by the ground below. */
    this.hemi = { color: new Color(), groundColor: new Color(), intensity: 1 };
    /** The sun or moon. Its shadows cover a box `width` x `height` around `target`, `far` deep. */
    this.sun = {
      color: new Color(),
      intensity: 1,
      position: new Vector3(0, 1, 0),
      target: new Vector3(),
      castShadow: true,
      shadow: { size: 1024, width: 52, height: 32, near: 1, far: 90, bias: -0.0006, normalBias: 0.025, radius: 0.75 },
    };
    this.fog = { color: new Color(), density: 0 };
    /** The light on the unlit paper of the backdrop, and the air between its layers. */
    this.air = { light: new Color(), mist: new Color() };
    /** How strongly glows light the paper round them, how deep the shade of passing clouds is (0..1), and how far they
     *  have drifted. */
    this.lamps = { strength: 1, clouds: 0, drift: 0 };
    /** The ink wash over what is `painted`: how grey (k), and `n` spills of it, each a disc and the hole in it as
     * (x, y, radius, -), in pixels of the canvas from its lower left. */
    this.wash = { k: 0, n: 0, soft: 1, blank: 0, spills: new Float32Array(24), tint: new Color(1, 1, 1) };
    /** The picture in black and white: how much (k), and how far the two have changed places. */
    this.noir = { k: 0, turned: 0 };
  }
}

export class Camera {
  constructor(fov, aspect, near, far) {
    Object.assign(this, { fov, aspect, near, far });
    this.position = new Vector3();
    this.view = new Matrix4();
    this.projection = new Matrix4();
    this.viewProjection = new Matrix4();
    this.updateProjection();
  }
  updateProjection() {
    this.projection.perspective(this.fov, this.aspect, this.near, this.far);
    this.viewProjection.multiplyMatrices(this.projection, this.view);
  }
  lookAt(x, y, z) {
    this.view.lookAt(this.position, x, y, z);
    this.viewProjection.multiplyMatrices(this.projection, this.view);
  }
}
