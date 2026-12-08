// One monochrome layer per exhibit. The engraved strip follows the lathed glass face.
export function makeInscriptions(gl, records) {
  const width = 384, height = 48;
  const sheet = document.createElement('canvas');
  sheet.width = width;
  sheet.height = height * records.length;
  const pen = sheet.getContext('2d', {willReadFrequently:true});
  const mask = new Uint8Array(sheet.width * sheet.height);
  if (pen) {
    pen.fillStyle = '#fff';
    pen.textBaseline = 'middle';
    records.forEach(({name}, index) => {
      const y = index * height + height / 2;
      pen.font = '29px Georgia, serif';
      pen.textAlign = 'left';
      pen.fillText(name, 16, y, 286);
      pen.font = '17px monospace';
      pen.textAlign = 'right';
      pen.fillText(String(index + 1).padStart(3, '0'), width - 14, y);
    });
    const pixels = pen.getImageData(0, 0, sheet.width, sheet.height).data;
    for (let i = 0; i < mask.length; i++) mask[i] = pixels[i * 4 + 3];
  }
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
  const levels = 1 + Math.floor(Math.log2(width));
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.R8, width, height, records.length);
  gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, width, height, records.length, gl.RED, gl.UNSIGNED_BYTE, mask);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
  return texture;
}
