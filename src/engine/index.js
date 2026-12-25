// Papertale's own little engine, straight on WebGL2. It draws one kind of world, folded paper in the light of a sun or
// moon, and is built around doing that with as few calls to the graphics card as it can:
//   scene.js      what hangs on what, and where
//   geometry.js   shapes cut out of paper and card
//   materials.js  what they are made of
//   bucket.js     corners of many pieces gathered into one buffer
//   shaders.js    the paper, air, shadow and glow shaders
//   renderer.js   draws a scene
//   math.js       vectors, colours, matrices
export * from "./math.js";
export * from "./scene.js";
export * from "./geometry.js";
export * from "./materials.js";
export { Bucket, GROUP, flagsOf, groupOf, pour, repour, sheetOf } from "./bucket.js";
export { Renderer } from "./renderer.js";
