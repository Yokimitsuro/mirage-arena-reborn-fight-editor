// Draws with the graphics card: triangles with a picture and a color in each corner, and lines.
import { Same } from "./matrix.js";
import { DRAWN } from "../game/motion.js";

const CORNERS = `#version 300 es
layout(location=0) in vec3 at; layout(location=1) in vec2 spot; layout(location=2) in vec4 tint;
uniform mat4 view, place; out vec2 onPicture; out vec4 paint; out vec3 world;
void main() { vec4 there = place * vec4(at, 1.0); world = there.xyz; onPicture = spot; paint = tint; gl_Position = view * there; }`;
const PIXELS = `#version 300 es
precision highp float;
uniform sampler2D picture; uniform vec4 color; uniform float pictured, shaded, least;
in vec2 onPicture; in vec4 paint; in vec3 world; out vec4 seen;
void main() {
  vec4 c = paint * color;
  if (pictured > 0.5) c *= texture(picture, onPicture);
  if (c.a < least) discard;
  if (shaded > 0.0) { vec3 out_ = normalize(cross(dFdx(world), dFdy(world))); c.rgb *= 1.0 - shaded * (0.5 - 0.5 * dot(out_, normalize(vec3(0.35, 0.8, 0.5)))); }
  seen = c;
}`;
// How something joins what is behind it: [of its own, of what is behind, how].
const JOINS = { solid: null, over: ["SRC_ALPHA", "ONE_MINUS_SRC_ALPHA", "FUNC_ADD"], glow: ["SRC_ALPHA", "ONE", "FUNC_ADD"],
  shadow: ["SRC_ALPHA", "ONE", "FUNC_REVERSE_SUBTRACT"] };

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
    this.at = Object.fromEntries(["view", "place", "picture", "color", "pictured", "shaded", "least"].map(name => [name, gl.getUniformLocation(program, name)]));
    this.compressed = gl.getExtension("WEBGL_compressed_texture_s3tc");
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
  }

  // The canvas as large as it is seen. It gives how wide it is for its height.
  fit() {
    const { canvas } = this, share = Math.min(devicePixelRatio || 1, 2);
    const [wide, high] = [canvas.clientWidth, canvas.clientHeight].map(side => Math.max(1, Math.round(side * share)));
    if (canvas.width !== wide || canvas.height !== high) Object.assign(canvas, { width: wide, height: high });
    return wide / high;
  }

  start(view, back = [0, 0, 0, 0]) {
    const { gl } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.depthMask(true);
    gl.clearColor(...back);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(this.at.view, false, view);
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
    for (const [place, size, from] of [[0, 3, 0], [1, 2, 3], [2, 4, 5]]) {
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

  // given: {picture, place, color, join, shaded, least, lines, over (nothing hides it)}
  draw(mesh, given = {}) {
    if (!mesh.count) return;
    const { gl, at } = this, join = JOINS[given.join ?? "solid"];
    gl.uniformMatrix4fv(at.place, false, given.place ?? Same);
    gl.uniform4fv(at.color, given.color ?? [1, 1, 1, 1]);
    gl.uniform1f(at.pictured, given.picture ? 1 : 0);
    gl.uniform1f(at.shaded, given.shaded ?? 0);
    gl.uniform1f(at.least, given.least ?? (join ? 0.004 : 0.35));
    if (given.picture) gl.bindTexture(gl.TEXTURE_2D, given.picture);
    if (join) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl[join[0]], gl[join[1]]);
      gl.blendEquation(gl[join[2]]);
    } else gl.disable(gl.BLEND);
    gl.depthMask(!join);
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
