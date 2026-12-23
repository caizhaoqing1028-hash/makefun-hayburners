// Enamel, brass, straw and sackcloth. The models only carry material names; what a name looks like
// is decided here, with the fine grain drawn on small canvases at start.
import * as THREE from '../../vendor/three.min.js';
import { makeDice } from '../race/dice.js';

function grain(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  draw(canvas.getContext('2d'), size, makeDice(size + 7));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const strawGrain = (g, s, dice) => {
  g.fillStyle = '#c9a550';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 1500; i++) {
    const x = dice() * s;
    const y = dice() * s;
    const a = (dice() - 0.5) * 0.7;
    const l = 14 + dice() * 34;
    const v = dice();
    g.strokeStyle = v < 0.25 ? 'rgba(112,78,26,0.55)' : v < 0.7 ? 'rgba(240,206,116,0.8)' : 'rgba(255,238,176,0.85)';
    g.lineWidth = 1 + dice() * 1.6;
    for (const o of [-s, 0, s]) {
      g.beginPath();
      g.moveTo(x + o, y);
      g.lineTo(x + o + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
  }
};
const weave = (base, dark, light, cell) => (g, s, dice) => {
  g.fillStyle = base;
  g.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += cell) {
    for (let x = 0; x < s; x += cell) {
      g.globalAlpha = 0.25 + dice() * 0.45;
      g.fillStyle = (x / cell + y / cell) % 2 ? dark : light;
      g.fillRect(x, y, cell - 1, cell - 1);
    }
  }
  g.globalAlpha = 1;
};
const planks = (g, s, dice) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 260; i++) {
    const y = dice() * s;
    g.strokeStyle = `rgba(90,60,30,${0.06 + dice() * 0.2})`;
    g.lineWidth = 0.6 + dice() * 2;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(s * 0.3, y + (dice() - 0.5) * 9, s * 0.7, y + (dice() - 0.5) * 9, s, y);
    g.stroke();
  }
};

const lichened = (g, s, dice) => {
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    const r = 1 + dice() * dice() * 13;
    const v = dice();
    g.fillStyle = v < 0.45 ? `rgba(96,84,104,${0.05 + dice() * 0.16})` : v < 0.8 ? `rgba(255,246,236,${0.1 + dice() * 0.25})` : `rgba(206,196,120,${0.1 + dice() * 0.25})`;
    g.beginPath();
    g.ellipse(dice() * s, dice() * s, r, r * (0.5 + dice() * 0.5), dice() * 3, 0, Math.PI * 2);
    g.fill();
  }
};

/** A little light that comes from where you look, so a face under a straw hat is never lost. */
export const eyeLight = { value: 0.3 };

/** Whatever comes between the camera and the player's kart dissolves instead of filling the screen,
 *  and a highlight on steel or enamel stays a highlight: only lamps may burn brighter than paper. */
function shopRules(material) {
  const most = material.emissiveIntensity > 1 ? 12 : 1.35;
  const solid = { value: 0 }; // 1 for the player's own kart, which never dissolves, -1 for a ghost
  material.userData.solid = solid;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.solid = solid;
    shader.uniforms.eyeLight = eyeLight;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float solid, eyeLight;')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      float grainy = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
      if (solid < 0.5 && grainy > (solid < -0.5 ? 0.45 : smoothstep(1.5, 3.3, vViewPosition.z))) discard;`)
      .replace('#include <opaque_fragment>', `outgoingLight += diffuseColor.rgb * eyeLight * max(0.0, dot(normal, normalize(vViewPosition)));
      #include <opaque_fragment>
      gl_FragColor.rgb *= min(1.0, ${most.toFixed(2)} / max(0.001, max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b))));
      if (solid < -0.5) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.8, 0.95, 1.0), 0.5);`);
  };
  material.customProgramCacheKey = () => `shed${most}`;
  return material;
}

export class ShedMaterials {
  constructor() {
    const straw = grain(256, strawGrain);
    straw.repeat.set(2.2, 2.2);
    const sack = grain(128, weave('#e8c691', '#b8925c', '#fff0cf', 4));
    sack.repeat.set(5, 5);
    const cloth = grain(64, weave('#dddddd', '#a9a9a9', '#ffffff', 4));
    cloth.repeat.set(7, 7);
    const wood = grain(256, planks);
    wood.repeat.set(1.3, 1.3);
    const boulder = grain(256, lichened);
    boulder.repeat.set(0.45, 0.45);
    const plain = (color, roughness = 0.7, metalness = 0, more = {}) => ({ color, roughness, metalness, ...more });
    this.recipes = {
      straw: { color: '#ffe9b0', map: straw, roughness: 0.9 },
      sack: { color: '#ffffff', map: sack, roughness: 0.95 },
      twine: plain('#8a5a2c', 0.9),
      wood: { color: '#b98550', map: wood, roughness: 0.8 },
      steel: plain('#c8ced6', 0.28, 0.95),
      brass: plain('#e8b04a', 0.24, 1),
      tin: plain('#cfd8e2', 0.34, 0.9),
      rubber: plain('#25262a', 0.85),
      leather: plain('#6b3a22', 0.6),
      denim: { color: '#3d5f9a', map: cloth, roughness: 0.9 },
      button: plain('#17130f', 0.35),
      blush: plain('#f0805a', 0.8),
      clay: plain('#cf6a3c', 0.75),
      petal: plain('#ffffff', 0.7),
      yolk: plain('#ffc51f', 0.6),
      leaf: plain('#4f9a35', 0.7, 0, { side: THREE.DoubleSide }),
      pumpkin: plain('#ff8a1c', 0.5),
      turnip: plain('#fbf1ea', 0.5),
      turniptop: plain('#c04cb0', 0.5),
      corn: plain('#ffd233', 0.4),
      canpaint: plain('#27c4a8', 0.35, 0.1),
      hazard: plain('#ffb400', 0.45),
      post: { color: '#8a6542', map: wood, roughness: 0.85 },
      bark: { color: '#6a4a30', map: wood, roughness: 0.95 },
      roofred: plain('#b8432c', 0.7),
      slate: plain('#59626e', 0.6),
      limewash: plain('#e9dfca', 0.9),
      stone: plain('#a89f92', 0.9),
      granite: { color: '#a297a6', map: boulder, roughness: 0.95 },
      lichen: { color: '#8d8a4c', map: boulder, roughness: 1 },
      needles: plain('#36584a', 0.95),
      pinebark: { color: '#a8664a', map: wood, roughness: 0.95 },
      windowpane: plain('#27384a', 0.12, 0.4),
      sailcloth: plain('#fbf3e2', 0.9, 0, { side: THREE.DoubleSide }),
      barnred: { color: '#b3321f', map: wood, roughness: 0.85 },
      cream: plain('#eee1c4', 0.75),
      hood: plain('#e23a26', 0.45),
      thatch: { color: '#d9b46a', map: straw, roughness: 0.95 },
      netting: plain('#ffffff', 0.6),
      vine: plain('#7a2f5c', 0.7),
      thorn: plain('#ff9ecb', 0.5),
      brambleleaf: plain('#5b7f2c', 0.7, 0, { side: THREE.DoubleSide }),
      berry: plain('#c2187a', 0.25),
      beeyellow: plain('#ffc400', 0.5),
      jarglass: plain('#ffe9a8', 0.08, 0.1, { transparent: true, opacity: 0.42 }),
      raincloud: plain('#7f8da8', 1),
      wool: plain('#e6dcc8', 1),
      sheepface: plain('#3a302c', 0.8),
      crow: plain('#23242e', 0.45),
      beak: plain('#f0a52a', 0.5),
      lilypad: plain('#2f7f4c', 0.5),
      lilypetal: plain('#ffb3dd', 0.5),
      taillamp: { color: '#ff4a2e', roughness: 0.3, emissive: '#ff2a12', emissiveIntensity: 0.9 },
      honey: plain('#ff9d0a', 0.25, 0, { emissive: '#ff7a00', emissiveIntensity: 0.16 }),
      wing: plain('#eaf4ff', 0.35, 0, { side: THREE.DoubleSide, transparent: true, opacity: 0.72 }),
      sunpetal: plain('#ffc810', 0.6, 0, { side: THREE.DoubleSide, emissive: '#ffa400', emissiveIntensity: 0.42 }),
      seedhead: plain('#4a2c14', 0.9),
      lavender: plain('#8d5be0', 0.8),
      lavenderleaf: plain('#7d9a62', 0.9),
      reedleaf: plain('#5f9a4e', 0.8, 0, { side: THREE.DoubleSide }),
      cattail: plain('#6b3a1c', 0.9),
      willowleaf: plain('#7fae4a', 0.8, 0, { side: THREE.DoubleSide }),
      stonelight: plain('#c9bfae', 0.9),
      windowlit: { color: '#ffdf9a', roughness: 0.4, emissive: '#ffab3d', emissiveIntensity: 2.4 },
      tractorpaint: plain('#2f8f4a', 0.4, 0.1),
      duckhead: plain('#1f7a4a', 0.4),
      startglow: { color: '#ffffff', roughness: 0.4, emissive: '#ff3a1c', emissiveIntensity: 2.5 },
      lanternglow: { color: '#ffe2a0', roughness: 0.4, emissive: '#ffb14a', emissiveIntensity: 3.2 },
      lamp: { color: '#fff4d0', roughness: 0.2, emissive: '#ffdf9a', emissiveIntensity: 1.6 },
    };
    this.cloth = cloth;
    this.made = new Map();
  }

  get(name) {
    if (!this.made.has(name)) this.made.set(name, shopRules(new THREE.MeshStandardMaterial({ ...(this.recipes[name] ?? { color: '#d7c9a8' }), vertexColors: true })));
    return this.made.get(name);
  }

  enamel(colour) {
    const key = `enamel${colour}`;
    if (!this.made.has(key)) this.made.set(key, shopRules(new THREE.MeshPhysicalMaterial({ color: colour, roughness: 0.42, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, vertexColors: true })));
    return this.made.get(key);
  }

  fabric(colour) {
    const key = `fabric${colour}`;
    if (!this.made.has(key)) this.made.set(key, shopRules(new THREE.MeshStandardMaterial({ color: colour, map: this.cloth, roughness: 0.92, vertexColors: true, side: THREE.DoubleSide })));
    return this.made.get(key);
  }

  /** A coat of its own for things that change colour one by one. */
  own(name, colour) {
    const material = this.get(name).clone();
    shopRules(material);
    if (colour) material.color.set(colour);
    return material;
  }

  /** Dresses a loaded model: every mesh gets the material its name asks for. */
  dress(root, special = {}) {
    root.traverse((node) => {
      if (!node.isMesh) return;
      node.material = special[node.material.name] ?? this.get(node.material.name);
      node.castShadow = node.receiveShadow = true;
    });
    return root;
  }
}
