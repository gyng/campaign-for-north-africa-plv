// Steam over something hot: a sheet that faces you, with wisps that rise, curl and thin out.
import * as THREE from "three";

export function steam(wide: number, tall: number, strength = 0.5) {
  const time = { value: 0 };
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time, strength: { value: strength }, size: { value: new THREE.Vector2(wide, tall) } },
    vertexShader: `
      uniform vec2 size;
      varying vec2 at;
      void main() {
        at = vec2(position.x, position.y + 0.5);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        // From straight above it would be a line, so it leans with the camera.
        up = normalize(mix(vec3(0.0, 1.0, 0.0), up, 0.5));
        vec3 p = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz + right * at.x * size.x + up * at.y * size.y;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `
      uniform float time, strength;
      varying vec2 at;
      float h2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
      float cloud(vec2 p) { return n2(p) * 0.55 + n2(p * 2.1 + 5.0) * 0.3 + n2(p * 4.3 + 9.0) * 0.15; }
      void main() {
        float y = at.y;
        vec2 p = vec2(at.x, y);
        // The higher it gets, the more the air in the room pushes it about.
        p.x += (n2(vec2(y * 2.2 - time * 0.33, 3.0)) - 0.5) * 0.55 * y;
        p.x += (n2(vec2(y * 5.0 - time * 0.6, 8.0)) - 0.5) * 0.16 * y;
        float body = cloud(vec2(p.x * 5.0, y * 1.7 - time * 0.3) + cloud(vec2(p.x * 3.0, y * 2.0 - time * 0.2)) * 1.3);
        // Thin sheets, folded: bright where the noise crosses its middle.
        float fold = max(0.0, 1.0 - abs(body - 0.5) * 7.0);
        float wisp = fold * fold + smoothstep(0.42, 0.75, body) * 0.5;
        float side = 1.0 - smoothstep(0.1, 0.5, abs(p.x) / (0.6 + 0.4 * y));
        float ends = smoothstep(0.0, 0.16, y) * (1.0 - smoothstep(0.35, 1.0, y));
        float gust = 0.7 + 0.3 * n2(vec2(time * 0.4, 1.0));
        gl_FragColor = vec4(vec3(0.95, 0.93, 0.89), wisp * side * ends * gust * strength);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
  // The sheet is placed in the shader, so its own box says nothing about where it is.
  mesh.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, tall / 2, 0), Math.max(wide, tall));
  mesh.renderOrder = 5;
  mesh.onBeforeRender = () => {
    time.value = (performance.now() / 1000) % 3600;
  };
  return mesh;
}
