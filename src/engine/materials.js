// What things are made of. A material is a plain description; the renderer turns it into numbers in a vertex or in
// the slot texture (renderer.js), so changing a colour or an opacity never costs a shader switch.
import { Color, Vector2 } from "./math.js";

export const FRONT = 0,
  DOUBLE = 1;

class Material {
  constructor(o) {
    this.color = new Color();
    this.map = null;
    this.side = FRONT;
    this.vertexColors = false;
    this.transparent = false;
    this.opacity = 1;
    this.additive = false; // adds its light to what is behind it instead of covering it
    this.depthWrite = true;
    this.fog = true;
    this.painted = false; // part of the picture of the page: the ink wash takes its colour (scene.wash)
    this.onGround = false; // laid on the ground: drawn as if a hair nearer, so it doesn't flicker with it
    this.set(o);
  }
  set(o = {}) {
    for (const k in o) {
      if (!(k in this) && !(k in DEFAULTS)) throw new Error(`Materials have no "${k}"`);
      if (this[k] instanceof Color) this[k].set(o[k]);
      else this[k] = o[k];
    }
  }
  clone() {
    return new this.constructor(this);
  }
  dispose() {}
}
const DEFAULTS = { emissive: 1, emissiveIntensity: 1, emissiveMap: 1, roughness: 1, metalness: 1, flatShading: 1 };

/** Paper in the light: takes the sun, the sky and shadows, and can glow by itself. */
export class LitMaterial extends Material {
  constructor(o) {
    super();
    this.emissive = new Color(0);
    this.emissiveIntensity = 1;
    this.emissiveMap = null; // (the same picture as `map`, or none)
    this.roughness = 1;
    this.metalness = 0;
    this.flatShading = false;
    this.set(o);
  }
}
LitMaterial.prototype.isLit = true;

/** Its own colour, whatever the light. */
export class UnlitMaterial extends Material {}

/** Unlit paper seen through air: the hour's light on it, fading into mist with distance (`haze`) and low down. */
export class AirMaterial {
  constructor(haze, y0, y1) {
    Object.assign(this, { haze, y0, y1, side: DOUBLE, vertexColors: true, transparent: false, map: null });
  }
  dispose() {}
}
AirMaterial.prototype.isAir = true;

/** For sprites and points: a soft picture in one colour. */
export class SpriteMaterial extends Material {
  constructor(o) {
    super();
    this.size = 1; // (points only) in the world
    this.reach = 3; // how much wider than the glow itself its light falls on the page (0: it lights nothing)
    this.set(o);
  }
}

/** The big sheets of paper, by number (from 1). */
export const sheets = [];
let sources = 0;
/** A picture drawn on a canvas. Copies share the picture and only differ in how it lies (`offset`, `repeat`). */
export class Texture {
  constructor(image, { repeat = false, anisotropy = 1, sheet = 0 } = {}) {
    this.source = { id: ++sources, image, version: 1, gpu: null, wrap: repeat, anisotropy };
    this.offset = new Vector2(0, 0);
    this.repeat = new Vector2(1, 1);
    // 1, 2, 3: it is one of the big sheets all paper is cut from, which share a texture (renderer.js)
    this.sheet = sheet;
    if (sheet) sheets[sheet] = this;
  }
  get image() {
    return this.source.image;
  }
  /** The canvas was drawn on again. */
  changed() {
    this.source.version++;
  }
  clone() {
    const t = new Texture(null);
    t.source = this.source;
    t.sheet = this.sheet;
    return t;
  }
  dispose() {
    this.source.gpu?.free();
    this.source.gpu = null;
  }
}
Texture.prototype.isTexture = true;
