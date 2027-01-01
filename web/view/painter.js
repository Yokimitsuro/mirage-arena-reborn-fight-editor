// Draws with the graphics card: triangles with a picture and a color in each corner, and lines.
import { Same } from "./matrix.js";
import { DRAWN } from "../game/motion.js";

const CORNERS = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec2 spot; layout(location=2) in vec4 tint; layout(location=3) in vec3 way;
uniform mat4 view, place; uniform vec2 slide, reach; uniform vec3 across, upright; uniform float shines; out vec2 onPicture; out vec4 paint; out float clear;
void main() {
  gl_Position = view * place * vec4(at, 1.0);
  paint = tint;
  clear = reach.x == reach.y ? 1.0 : clamp((gl_Position.w - reach.y) / (reach.x - reach.y), 0.0, 1.0);
  onPicture = spot + slide;
  if (shines > 0.5) { vec3 faces = normalize(mat3(place) * way); onPicture = 0.5 + 0.5 * vec2(dot(faces, across), dot(faces, upright)); }
}`;
const PIXELS = `#version 300 es
precision highp float;
uniform sampler2D picture, other; uniform vec4 color; uniform vec3 fog; uniform float pictured, share, solid, least;
in vec2 onPicture; in vec4 paint; in float clear; out vec4 seen;
void main() {
  vec4 c = paint * color;
  if (pictured > 0.5) c *= share > 0.0 ? mix(texture(picture, onPicture), texture(other, onPicture), share) : texture(picture, onPicture);
  if (c.a <= least) discard;
  seen = vec4(mix(fog, c.rgb, clear), max(c.a, solid));
}`;
// How something joins what is behind it: [of what is behind, how, how much of the page it hides].
const JOINS = { solid: null, over: ["ONE_MINUS_SRC_ALPHA", "FUNC_ADD", "ONE"], glow: ["ONE", "FUNC_ADD", "ZERO"], shadow: ["ONE", "FUNC_REVERSE_SUBTRACT", "ZERO"] };
const LEAST = 63 / 255;                    // Less than this of something solid is not there.

export class Painter {
  constructor(canvas, given = {}) {
    this.canvas = canvas;
    this.gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: Boolean(given.kept) });
    if (!this.gl) throw new Error("WebGL 2");
    const gl = this.gl, program = gl.createProgram();
    for (const [kind, source] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, PIXELS]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    gl.useProgram(program);
    this.at = Object.fromEntries(["view", "place", "picture", "other", "share", "color", "pictured", "solid", "least", "slide", "across", "upright", "shines", "fog", "reach"].map(name => [name, gl.getUniformLocation(program, name)]));
    gl.uniform1i(this.at.other, 1);
    this.compressed = gl.getExtension("WEBGL_compressed_texture_s3tc");
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.cullFace(gl.BACK);
  }

  // The canvas as large as it is seen. It gives how wide it is for its height.
  fit() {
    const { canvas } = this, share = Math.min(devicePixelRatio || 1, 2);
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight].map(side => Math.max(1, Math.round(side * share)));
    if (canvas.width !== wide || canvas.height !== high) Object.assign(canvas, { width: wide, height: high });
    return wide / high;
  }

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

  picture({ width, height, pixels }, given = {}) {
    const { gl } = this, made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, pixels instanceof Uint8Array ? pixels : new Uint8Array(pixels.buffer));
    return this.smooth(made, given.edge);
  }

  image(source) {                 // One that the browser has read.
    const { gl } = this, made = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    return this.smooth(made, true);
  }

  smooth(made, edge = false) {
    const { gl } = this;
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    if (edge) for (const way of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, way, gl.CLAMP_TO_EDGE);
    return made;
  }

  mesh(corners, count = corners.length / DRAWN) {
    const { gl } = this, made = { buffer: gl.createBuffer(), array: gl.createVertexArray(), count };
    gl.bindVertexArray(made.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, made.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.DYNAMIC_DRAW);
    for (const [place, size, from] of [[0, 3, 0], [1, 2, 3], [2, 4, 5], [3, 3, 9]]) {
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, size, gl.FLOAT, false, DRAWN * 4, from * 4);
    }
    return made;
  }

  change(mesh, corners, count = corners.length / DRAWN) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, corners, gl.DYNAMIC_DRAW);
    mesh.count = count;
  }

  // What comes from now on is seen through this air (air.js), or through none. nearer: how much
  // less than what there is from the camera counts.
  air(air, nearer = 0) {
    this.gl.uniform3fv(this.at.fog, air?.fog ?? [0, 0, 0]);
    this.gl.uniform2fv(this.at.reach, air ? [air.from + nearer, air.to + nearer] : [0, 0]);
  }

  // given: {picture, other, share (of the other one), place, color, join, least, slide, shines, lines,
  // both (its two faces are seen), mirrored (its faces go round the other way), hides (what is behind it), over (nothing hides it)}
  draw(mesh, given = {}) {
    if (!mesh.count) return;
    const { gl, at } = this, join = JOINS[given.join ?? "solid"];
    gl.uniformMatrix4fv(at.place, false, given.place ?? Same);
    gl.uniform4fv(at.color, given.color ?? [1, 1, 1, 1]);
    gl.uniform1f(at.pictured, given.picture ? 1 : 0);
    gl.uniform1f(at.solid, join ? 0 : 1);
    gl.uniform1f(at.least, join ? 0 : given.least ?? LEAST);
    gl.uniform2fv(at.slide, given.slide ?? [0, 0]);
    gl.uniform1f(at.shines, given.shines ? 1 : 0);
    gl.uniform1f(at.share, given.other ? given.share : 0);
    if (given.other) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, given.other);
      gl.activeTexture(gl.TEXTURE0);
    }
    if (given.picture) gl.bindTexture(gl.TEXTURE_2D, given.picture);
    if (join) {
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl[join[0]], gl[join[2]], join[2] === "ONE" ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
      gl.blendEquationSeparate(gl[join[1]], gl.FUNC_ADD);
    } else gl.disable(gl.BLEND);
    gl[given.both ?? true ? "disable" : "enable"](gl.CULL_FACE);
    gl.frontFace(given.mirrored ? gl.CW : gl.CCW);
    gl.depthMask(given.hides ?? !join);
    gl[given.over ? "disable" : "enable"](gl.DEPTH_TEST);
    gl.bindVertexArray(mesh.array);
    gl.drawArrays(given.lines ? gl.LINES : gl.TRIANGLES, 0, mesh.count);
  }

  forget(mesh) {
    this.gl.deleteBuffer(mesh.buffer);
    this.gl.deleteVertexArray(mesh.array);
  }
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
