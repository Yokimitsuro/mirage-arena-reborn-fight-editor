// What the graphics card does with each corner and with each pixel.
export const CORNERS = `#version 300 es
layout(location=0) in vec3 at;
layout(location=1) in vec2 spot;
layout(location=2) in vec4 tint;
layout(location=3) in vec3 way;
uniform mat4 view, place;
uniform vec2 slide, reach;
uniform vec3 across, upright;
uniform float shines;
out vec2 onPicture;
out vec4 paint;
out float clear;
void main() {
  gl_Position = view * place * vec4(at, 1.0);
  paint = tint;
  clear = reach.x == reach.y ? 1.0 : clamp((gl_Position.w - reach.y) / (reach.x - reach.y), 0.0, 1.0);
  onPicture = spot + slide;
  if (shines > 0.5) {
    vec3 faces = normalize(mat3(place) * way);
    onPicture = 0.5 + 0.5 * vec2(dot(faces, across), dot(faces, upright));
  }
}`;

export const PIXELS = `#version 300 es
precision highp float;
uniform sampler2D picture, other;
uniform vec4 color;
uniform vec3 fog;
uniform float pictured, share, solid, least;
in vec2 onPicture;
in vec4 paint;
in float clear;
out vec4 seen;
void main() {
  vec4 c = paint * color;
  if (pictured > 0.5) {
    vec4 own = texture(picture, onPicture);
    c *= share > 0.0 ? mix(own, texture(other, onPicture), share) : own;
  }
  if (c.a <= least) discard;
  seen = vec4(mix(fog, c.rgb, clear), max(c.a, solid));
}`;

export const GIVEN = ["view", "place", "picture", "other", "share", "color", "pictured", "solid", "least", "slide", "across",
  "upright", "shines", "fog", "reach"];
