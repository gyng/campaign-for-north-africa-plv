// The few lines of WebGL that the flags on the page share. They have small canvases of their own, without three.js.

export function link(gl: WebGLRenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [kind, text] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(kind);
    if (!shader) return null;
    gl.shaderSource(shader, text);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  return program;
}

/** Something that each point has, `size` numbers of it. Returns how to change it. */
export function part(gl: WebGLRenderingContext, program: WebGLProgram, name: string, size: number) {
  const buffer = gl.createBuffer();
  const where = gl.getAttribLocation(program, name);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.enableVertexAttribArray(where);
  gl.vertexAttribPointer(where, size, gl.FLOAT, false, 0, 0);
  return (data: Float32Array) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  };
}

/** A net of `wide` by `high` points: puts its places from 0 to 1 in `spot`. Returns how many corners to draw. */
export function net(gl: WebGLRenderingContext, program: WebGLProgram, wide: number, high: number) {
  const [spots, faces]: number[][] = [[], []];
  for (let j = 0; j < high; j++)
    for (let i = 0; i < wide; i++) {
      spots.push(i / (wide - 1), j / (high - 1));
      const at = j * wide + i;
      if (i + 1 < wide && j + 1 < high) faces.push(at, at + 1, at + wide, at + wide, at + 1, at + wide + 1);
    }
  part(gl, program, "spot", 2)(new Float32Array(spots));
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(faces), gl.STATIC_DRAW);
  return faces.length;
}

export function dye(gl: WebGLRenderingContext, picture: HTMLImageElement) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}
