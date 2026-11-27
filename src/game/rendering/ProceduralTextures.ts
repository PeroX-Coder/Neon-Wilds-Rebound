import * as THREE from 'three';

export interface ProceduralTexturePack {
  grassMap: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  neonGridMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  crystalBump: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTexturePack(maxAnisotropy: number): ProceduralTexturePack {
  const grassMap = buildGrassTexture(maxAnisotropy);
  const stoneBump = buildStoneBumpTexture(maxAnisotropy);
  const neonGridMap = buildNeonGridTexture(maxAnisotropy);
  const woodMap = buildWoodTexture(maxAnisotropy);
  const crystalBump = buildCrystalBumpTexture(maxAnisotropy);
  const contactShadowMap = buildContactShadowTexture();

  return {
    grassMap,
    stoneBump,
    neonGridMap,
    woodMap,
    crystalBump,
    contactShadowMap,
    dispose: () => {
      grassMap.dispose();
      stoneBump.dispose();
      neonGridMap.dispose();
      woodMap.dispose();
      crystalBump.dispose();
      contactShadowMap.dispose();
    },
  };
}

function configureRepeat(tex: THREE.CanvasTexture, repeat: number, aniso: number, isSrgb: boolean): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = Math.min(8, Math.max(1, aniso));
  tex.colorSpace = isSrgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildGrassTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2B9E78';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 520; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 256;
    const py = Math.abs(y) * 256;
    ctx.fillStyle = i % 3 === 0 ? '#42C899' : i % 3 === 1 ? '#228363' : '#58DFAF';
    ctx.beginPath();
    ctx.arc(px, py, 2.5 + (i % 4), 0, Math.PI * 2);
    ctx.fill();
  }
  // Crisp stylized grass blades & tile seam
  ctx.strokeStyle = 'rgba(18, 72, 54, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 252, 252);
  return configureRepeat(new THREE.CanvasTexture(c), 2, aniso, true);
}

function buildStoneBumpTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7C7C7C';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 280; i++) {
    const px = Math.abs((Math.sin(i * 31.7) * 9123.1) % 1) * 256;
    const py = Math.abs((Math.sin(i * 17.3) * 7411.7) % 1) * 256;
    const shade = 90 + (i % 75);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(px, py, 10 + (i % 14), 8 + (i % 12));
  }
  ctx.strokeStyle = '#484848';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.strokeRect(132, 4, 120, 120);
  ctx.strokeRect(4, 132, 120, 120);
  ctx.strokeRect(132, 132, 120, 120);
  return configureRepeat(new THREE.CanvasTexture(c), 2, aniso, false);
}

function buildNeonGridTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1E1F44';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#35E9FF';
  ctx.lineWidth = 3;
  for (let g = 0; g <= 256; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(256, g);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 115, 200, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(32, 32, 192, 192);
  return configureRepeat(new THREE.CanvasTexture(c), 2, aniso, true);
}

function buildWoodTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#B57245';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#A16036' : '#C38052';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#5F351D';
    ctx.fillRect(0, y + 30, 256, 2);
  }
  return configureRepeat(new THREE.CanvasTexture(c), 2, aniso, true);
}

function buildCrystalBumpTexture(aniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 40; i++) {
    const x1 = ((i * 73) % 256);
    const y1 = ((i * 137) % 256);
    const shade = 110 + (i * 19) % 120;
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 + 48, y1 + 18);
    ctx.lineTo(x1 + 22, y1 + 52);
    ctx.closePath();
    ctx.fill();
  }
  return configureRepeat(new THREE.CanvasTexture(c), 2, aniso, false);
}

function buildContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(10, 10, 28, 0.72)');
  grad.addColorStop(0.55, 'rgba(10, 10, 28, 0.32)');
  grad.addColorStop(1, 'rgba(10, 10, 28, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createSkyDome(topColorHex: string, bottomColorHex: string): THREE.Mesh {
  const geo = new THREE.SphereGeometry(420, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(topColorHex) },
      uBottomColor: { value: new THREE.Color(bottomColorHex) },
    },
    vertexShader: `
      varying vec3 vLocalDir;
      void main() {
        vLocalDir = normalize(position);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      varying vec3 vLocalDir;
      void main() {
        float h = clamp(vLocalDir.y * 0.85 + 0.32, 0.0, 1.0);
        vec3 col = mix(uBottomColor, uTopColor, smoothstep(0.0, 1.0, h));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10;
  mesh.frustumCulled = false;
  return mesh;
}
