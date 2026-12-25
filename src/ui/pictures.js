// The pictures in the book, as finished images. The book shows fourteen of them at once: drawn into the page as they are,
// they were 5400 pieces for the browser to look after, made up afresh every time the book opened.
import { pageArt, worn } from "./art.js";

const made = new Map(); // page: { url, img }
let dressed = "";

function picture(id) {
  // (Kit is in some of them, in the paper it wears)
  const now = JSON.stringify(worn());
  if (now !== dressed) {
    dressed = now;
    for (const { url } of made.values()) URL.revokeObjectURL(url);
    made.clear();
  }
  let p = made.get(id);
  if (!p) {
    const svg = pageArt(id).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
    const img = new Image(); // (kept, so that the browser keeps the picture ready)
    p = { url: URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), img };
    img.src = p.url;
    made.set(id, p);
  }
  return p;
}
/** A page's picture for the book. */
export const pagePicture = (id) => `<img class="art" src="${picture(id).url}" alt="" draggable="false">`;

/** Get these pages' pictures ready one at a time, in the moments that are left over. */
export function preparePictures(ids) {
  const idle = globalThis.requestIdleCallback ?? ((f) => setTimeout(f, 40));
  const list = [...ids];
  const next = () => {
    if (!list.length) return;
    picture(list.shift());
    idle(next, { timeout: 500 });
  };
  idle(next, { timeout: 500 });
}
