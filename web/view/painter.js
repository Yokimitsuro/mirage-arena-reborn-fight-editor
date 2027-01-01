// Draws with the graphics card: triangles with a picture and a color in each corner, and lines.
import { DRAWN } from "../game/pose.js";
import { Same } from "./matrix.js";
import { CORNERS, GIVEN, PIXELS } from "./shaders.js";

// How something joins what is behind it: [of what is behind, how, how much of the page it hides].
const JOINS = {
  solid: null,
  over: ["ONE_MINUS_SRC_ALPHA", "FUNC_ADD", "ONE"],
  glow: ["ONE", "FUNC_ADD", "ZERO"],
  shadow: ["ONE", "FUNC_REVERSE_SUBTRACT", "ZERO"],
};
const LEAST = 63 / 255;                    // Less than this of something solid is not there.
const NUMBER = 4;                          // Bytes.
// What each corner has: [its place in the card's program, how many numbers, from which].
const IN_CORNER = [[0, 3, 0], [1, 2, 3], [2, 4, 5], [3, 3, 9]];

export class Painter {
  // given.kept: the drawing stays there to be copied.
  constructor(canvas, given = {}) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext("webgl2", {
      antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: Boolean(given.kept),
    });
    if (!gl) throw new Error("WebGL 2");
    const program = programOf(gl);
    gl.useProgram(program);
    this.at = Object.fromEntries(GIVEN.map(name => [name, gl.getUniformLocation(program, name)]));
    gl.uniform1i(this.at.other, 1);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.cullFace(gl.BACK);
  }
  end() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  // The canvas as large as it is seen. It gives how wide it is for its height.
  fit() {
    const { canvas } = this, share = Math.min(devicePixelRatio || 1, 2);
    const [width, height] = [canvas.clientWidth, canvas.clientHeight].map(side => Math.max(1, Math.round(side * share)));
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height });
    return width / height;
  }

  // ---- pictures

  picture({ width, height, pixels }, given = {}) {
    const { gl } = this, made = gl.createTexture(), bytes = pixels instanceof Uint8Array ? pixels : new Uint8Array(pixels.buffer);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    return this.smooth(made, given.edge);
  }
  image(source) {                          // One that the browser has read.
    const { gl } = this, made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return this.smooth(made, true);
  }
  smooth(made, edge = false) {
    const { gl } = this;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (edge) {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    }
    return made;
  }

  // ---- shapes: corners of DRAWN numbers, as game/pose.js gives them

  mesh(corners) {
    const { gl } = this, made = { buffer: gl.createBuffer(), array: gl.createVertexArray(), count: 0 };
    gl.bindVertexArray(made.array);
    this.change(made, corners);
    for (const [place, size, from] of IN_CORNER) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, DRAWN * NUMBER, from * NUMBER);
    }
    return made;
  }
  change(mesh, corners) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.DYNAMIC_DRAW);
    mesh.count = corners.length / DRAWN;
  }
  forget(mesh) {
    this.gl.deleteBuffer(mesh.buffer);
    this.gl.deleteVertexArray(mesh.array);
  }

  // ---- drawing

  // view: what a camera sees (matrix.js), whose right and up are the others.
  start(view, { right, up }, back = [0, 0, 0, 0]) {
    const { gl } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.depthMask(true);
    gl.clearColor(...back);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.at.view, false, view);
    gl.uniform3fv(this.at.across, right.map(one => -one));
    gl.uniform3fv(this.at.upright, up);
  }

  // What comes from now on is seen through this air (game/air.js), or through none. nearer: how much
  // less than what there is from the camera counts.
  air(air, nearer = 0) {
    this.gl.uniform3fv(this.at.fog, air?.fog ?? [0, 0, 0]);
    this.gl.uniform2fv(this.at.reach, air ? [air.from + nearer, air.to + nearer] : [0, 0]);
  }

  // given: {picture, other, share (of the other one), place, color, join, least, slide, shines, lines,
  // both (its two faces are seen), mirrored (its faces go round the other way), hides (what is behind
  // it), over (nothing hides it)}
  draw(mesh, given = {}) {
    if (!mesh.count) return;
    const { gl, at } = this, join = JOINS[given.join ?? "solid"];
    gl.uniformMatrix4fv(at.place, false, given.place ?? Same);
    gl.uniform4fv(at.color, given.color ?? [1, 1, 1, 1]);
    gl.uniform1f(at.solid, join ? 0 : 1);
    gl.uniform1f(at.least, join ? 0 : given.least ?? LEAST);
    gl.uniform2fv(at.slide, given.slide ?? [0, 0]);
    gl.uniform1f(at.shines, given.shines ? 1 : 0);
    this.takePictures(given);
    this.joinBy(join);
    gl[given.both ?? true ? "disable" : "enable"](gl.CULL_FACE);
    gl.frontFace(given.mirrored ? gl.CW : gl.CCW);
    gl.depthMask(given.hides ?? !join);
    gl[given.over ? "disable" : "enable"](gl.DEPTH_TEST);
    gl.bindVertexArray(mesh.array);
    gl.drawArrays(given.lines ? gl.LINES : gl.TRIANGLES, 0, mesh.count);
  }
  takePictures({ picture, other, share }) {
    const { gl, at } = this;
    gl.uniform1f(at.pictured, picture ? 1 : 0);
    gl.uniform1f(at.share, other ? share : 0);
    if (other) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, other);
      gl.activeTexture(gl.TEXTURE0);
    }
    if (picture) gl.bindTexture(gl.TEXTURE_2D, picture);
  }
  joinBy(join) {
    const { gl } = this;
    if (!join) {
      gl.disable(gl.BLEND);
      return;
    }
    const [behind, how, hidden] = join;
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl[behind], gl[hidden], hidden === "ONE" ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.blendEquationSeparate(gl[how], gl.FUNC_ADD);
  }
}

function programOf(gl) {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, PIXELS]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

// Lines as corners: [[from, to, color]].
export function linesOf(rows) {
  const out = new Float32Array(rows.length * 2 * DRAWN);
  rows.forEach(([from, to, color], i) => {
    out.set([...from, 0, 0, ...color], i * 2 * DRAWN);
    out.set([...to, 0, 0, ...color], (i * 2 + 1) * DRAWN);
  });
  return out;
}
