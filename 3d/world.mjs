import * as T from 'three';
import { Water } from 'three/addons/objects/Water.js';

const TAU = Math.PI * 2;

function randomSequence(seed = 1928) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function texture(kind) {
  const random = randomSequence(531);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const bases = { stone: '#56504a', wood: '#60402d', slate: '#49535c', ground: '#494b44' };
  ctx.fillStyle = bases[kind];
  ctx.fillRect(0, 0, 512, 512);
  if (kind !== 'wood') {
    const rows = kind === 'slate' ? 12 : 7;
    const columns = kind === 'slate' ? 9 : 4;
    for (let row = 0; row < rows; row++) {
      for (let col = -1; col < columns; col++) {
        const w = 512 / columns, h = 512 / rows;
        const x = col * w + (row % 2) * w / 2;
        const y = row * h;
        ctx.fillStyle = '#262826';
        ctx.fillRect(x, y, w, h);
        const tone = Math.floor(74 + random() * 39);
        const g = ctx.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, `rgb(${tone+21} ${tone+17} ${tone+11})`);
        g.addColorStop(.25, `rgb(${tone+7} ${tone+4} ${tone})`);
        g.addColorStop(1, `rgb(${tone-8} ${tone-9} ${tone-9})`);
        ctx.fillStyle = g;
        ctx.fillRect(x + 3, y + 3, w - 6, h - 6);
      }
    }
  }
  for (let i = 0; i < 8500; i++) {
    const x = random() * 512, y = random() * 512;
    ctx.fillStyle = random() > .5 ? '#ffffff12' : '#00000026';
    ctx.fillRect(x, y, kind === 'wood' ? 10 + random() * 145 : 1 + random() * 6, kind === 'wood' ? 1 : 2);
  }
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function materials() {
  const surface = (kind, roughness) => {
    const map = texture(kind);
    const bumpMap = map.clone();
    bumpMap.colorSpace = T.NoColorSpace;
    return new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .025, roughness });
  };
  return {
    stone: surface('stone', .89), wood: surface('wood', .78), slate: surface('slate', .83),
    ground: surface('ground', .96),
    trim: new T.MeshStandardMaterial({ color: 0x746b5d, roughness: .83 }),
    iron: new T.MeshStandardMaterial({ color: 0x222934, metalness: .77, roughness: .39 }),
    brass: new T.MeshStandardMaterial({ color: 0xa6743f, metalness: .73, roughness: .32 }),
    glass: new T.MeshPhysicalMaterial({ color: 0xc4d7cb, transparent: true, opacity: .30, roughness: .13, metalness: .15, depthWrite: false }),
    glow: new T.MeshBasicMaterial({ color: 0xffbf67 }),
    dark: new T.MeshStandardMaterial({ color: 0x151b21, roughness: .96 }),
  };
}

function mesh(parent, geometry, material, x, y, z, shadows = true) {
  const object = new T.Mesh(geometry, material);
  object.position.set(x, y, z);
  object.castShadow = shadows;
  object.receiveShadow = shadows;
  parent.add(object);
  return object;
}

function box(parent, material, x, y, z, width, height, depth) {
  return mesh(parent, new T.BoxGeometry(width, height, depth), material, x, y, z);
}

function pointedOpening(width, height) {
  const half = width / 2;
  const shape = new T.Shape();
  shape.moveTo(-half, 0);
  shape.lineTo(half, 0);
  shape.lineTo(half, height * .57);
  shape.quadraticCurveTo(half, height * .78, 0, height);
  shape.quadraticCurveTo(-half, height * .78, -half, height * .57);
  shape.closePath();
  return shape;
}

function windowBay(parent, m, x, y, z, width, height, lit = true) {
  mesh(parent, new T.ExtrudeGeometry(pointedOpening(width + .30, height + .21), { depth: .16, bevelEnabled: false }), m.trim, x, y - .13, z);
  mesh(parent, new T.ShapeGeometry(pointedOpening(width, height)), lit ? m.glow : m.dark, x, y, z + .175, false);
  box(parent, m.iron, x, y + height * .38, z + .20, .048, height * .76, .075);
  box(parent, m.iron, x, y + height * .36, z + .21, width, .045, .07);
  box(parent, m.trim, x, y - .07, z + .20, width + .40, .12, .24);
}

function archWall(scene, material, x, z, width, height, radius, spring, depth) {
  const y = spring + radius;
  const shape = new T.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(-radius, 0);
  shape.lineTo(-radius, spring);
  shape.absarc(0, spring, radius, Math.PI, 0, true);
  shape.lineTo(radius, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(width / 2, height);
  shape.lineTo(-width / 2, height);
  shape.closePath();
  mesh(scene, new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), material, x, 0, z);
  return y;
}

function archTrim(scene, material, x, z, radius, spring) {
  for (let i = 0; i < 13; i++) {
    const a = Math.PI * (i + .5) / 13;
    const block = box(scene, material, x + Math.cos(a) * (radius+.14), spring + Math.sin(a)*(radius+.14), z, .32, .27, .29);
    block.rotation.z = a - Math.PI / 2;
  }
  for (const side of [-1, 1]) {
    for (let y = .18; y < spring; y += .32) box(scene, material, x + side*(radius+.12), y, z, .33, .30, .30);
  }
}

function flameMaterial() {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 p; void main(){ p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 p; uniform float time;
    void main(){ float y=p.y; float x=p.x-.5+.08*sin(y*9.+time*8.)*y;
    float f=1.-smoothstep(.06,.34,abs(x)/(1.18-y)); f*=smoothstep(0.,.16,y)*(1.-smoothstep(.66,1.,y));
    vec3 c=mix(vec3(1.,.94,.63),vec3(1.,.29,.035),smoothstep(.20,.82,y)); gl_FragColor=vec4(c,f); }`,
  });
}

function candle(scene, m, fx, x, y, z, strength = 8, shadows = false) {
  const wax = new T.MeshStandardMaterial({ color: 0xdac7a0, roughness: .73 });
  mesh(scene, new T.CylinderGeometry(.055, .063, .19, 10), wax, x, y + .105, z);
  mesh(scene, new T.CylinderGeometry(.04, .13, .045, 12), m.brass, x, y, z);
  const f = new T.Group();
  f.position.set(x, y+.30, z);
  scene.add(f);
  mesh(f, new T.PlaneGeometry(.21,.30), fx.flame, 0, 0, 0, false);
  const light = new T.PointLight(0xffa553, strength, 10, 2);
  light.position.set(x, y+.32, z+.16);
  light.castShadow = shadows;
  light.shadow.mapSize.set(512, 512);
  light.shadow.bias = -.002;
  scene.add(light);
  fx.candles.push({ f, light, strength });
}

function waterNormals() {
  const length = 128;
  const buffer = new Uint8Array(length * length * 4);
  for (let y = 0; y < length; y++) for (let x = 0; x < length; x++) {
    const index = (y * length + x) * 4;
    const u = TAU * x / length, v = TAU * y / length;
    buffer[index] = 128 + 24 * Math.sin(u*3+v*5) + 17 * Math.cos(u*7-v*4);
    buffer[index+1] = 128 + 26 * Math.cos(u*2+v*8) + 14 * Math.sin(u*6-v*5);
    buffer[index+2] = 245;
    buffer[index+3] = 255;
  }
  const map = new T.DataTexture(buffer, length, length);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function mist(scene) {
  // Integrate density along the part of the view ray inside the lake's fog bank.
  const center=new T.Vector3(0,.015,34);
  const half=new T.Vector3(27,.56,17);
  const material=new T.ShaderMaterial({
    uniforms:{time:{value:0},minCorner:{value:center.clone().sub(half)},maxCorner:{value:center.clone().add(half)}},
    transparent:true,depthWrite:false,side:T.BackSide,
    vertexShader:`varying vec3 surface;
      void main(){surface=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(surface,1.);}`,
    fragmentShader:`varying vec3 surface; uniform float time; uniform vec3 minCorner,maxCorner;
      void main(){
        vec3 ray=normalize(surface-cameraPosition);
        vec3 inv=1./(ray+vec3(.00001));
        vec3 a=(minCorner-cameraPosition)*inv;
        vec3 b=(maxCorner-cameraPosition)*inv;
        vec3 nearPlane=min(a,b), farPlane=max(a,b);
        float start=max(0.,max(nearPlane.x,max(nearPlane.y,nearPlane.z)));
        float end=min(farPlane.x,min(farPlane.y,farPlane.z));
        float dt=max(0.,end-start)/14.;
        float sum=0.;
        for(int i=0;i<14;i++){
          vec3 p=cameraPosition+ray*(start+(float(i)+.5)*dt);
          float drift=sin(p.x*.25+p.z*.23-time*.21)*.35+sin(p.z*.83-p.x*.12+time*.13)*.22;
          float y=clamp((p.y-minCorner.y)/(maxCorner.y-minCorner.y),0.,1.);
          float edge=smoothstep(0.,4.,min(p.z-minCorner.z,maxCorner.z-p.z));
          sum+=dt*max(0.,.29+drift)*sin(y*3.14159)*edge*.13;
        }
        gl_FragColor=vec4(.39,.49,.60,min(.54,1.-exp(-sum)));
      }`
  });
  mesh(scene,new T.BoxGeometry(half.x*2,half.y*2,half.z*2),material,center.x,center.y,center.z,false);
  return material;
}

function tower(parent, m, x, base, z, radius, height) {
  mesh(parent, new T.CylinderGeometry(radius, radius * 1.05, height, 12), m.stone, x, base+height/2, z);
  for (const offset of [.4, height-.42, height*.60]) {
    mesh(parent, new T.CylinderGeometry(radius+.14, radius+.14, .17, 12), m.trim, x, base+offset, z);
  }
  const roof = height*.44;
  mesh(parent, new T.ConeGeometry(radius*1.18, roof, 12), m.slate, x, base+height+roof/2, z);
  mesh(parent, new T.CylinderGeometry(.025,.048,.65,8), m.brass, x, base+height+roof+.23, z);
  for (let side = 0; side < 8; side++) {
    const angle = side * TAU / 8;
    const bay = new T.Group();
    bay.position.set(x+Math.sin(angle)*radius*.98, base+height*.7, z+Math.cos(angle)*radius*.98);
    bay.rotation.y = angle;
    parent.add(bay);
    windowBay(bay,m,0,0,0,.42,.94,side % 3 !== 2);
  }
}

function castle(scene, m) {
  for (const [x,z,w,d,h] of [[0,-12,19,12,13],[-13,-13,9,8,9],[14,-14,11,12,10],[4,-31,15,10,17]]) {
    if (x === 0) {
      // The hall occupies the lower storey. Keep its entrance and vault hollow.
      box(scene,m.stone,0,11.5,z,w,3,d);
      for (const side of [-1,1]) box(scene,m.stone,side*7.85,5,z,3.3,10,d);
    } else {
      box(scene,m.stone,x,h/2,z,w,h,d);
    }
    mesh(scene,new T.CylinderGeometry(0,1,1,4,1),m.slate,x,h+2.3,z).scale.set(w*.72,4.8,d*.72);
    scene.children.at(-1).rotation.y = Math.PI/4;
    for (let col = -Math.floor(w/3); col <= Math.floor(w/3); col++) {
      if (x === 0 && Math.abs(col) < 5) continue;
      for (const level of [h*.26,h*.58]) windowBay(scene,m,x+col*1.28,level,z+d/2-.08,.63,1.55,(col+10)%3!==0);
    }
    for (const side of [-1,1]) box(scene,m.trim,x+side*w*.48,h*.49,z+d/2+.10,.37,h*.98,.53);
    box(scene,m.trim,x,h-.26,z+d/2,w+.20,.26,.73);
  }
  for (const data of [[-10,0,-8,2.1,16],[9,0,-8,2.3,18],[3,0,-29,3.3,25],[-16,0,-15,1.7,15],[19,0,-15,1.7,13]]) tower(scene,m,...data);
  const bridge = new T.Group();
  bridge.position.set(-20,0,-1);
  scene.add(bridge);
  for (const x of [-6,-2,2,6]) {
    archWall(bridge,m.stone,x,0,4,4,1.48,.9,2);
    archTrim(bridge,m.trim,x,2,1.48,.9);
  }
  box(bridge,m.trim,0,4.10,1,16.2,.22,2.2);
  for (let i=0; i<21; i++) {
    for (const z of [-.05,2.05]) box(bridge,m.stone,i*.75-7.5,4.35,z,.41,.49,.31);
  }
}

// Local z = -6 at the inner end of the passage meets the lab at z = 8.65.
export const courtyardOffset = new T.Vector3(0,-1,14.65);

function buildPassage(scene,m,fx,collide) {
  const masonry = m.stone.clone();
  masonry.map = m.stone.map.clone();
  masonry.map.repeat.set(.26,.32);
  masonry.bumpMap = m.stone.bumpMap.clone();
  masonry.bumpMap.repeat.copy(masonry.map.repeat);
  archWall(scene,masonry,0,-6,11,7,1.62,3.55,3.94);
  for (const z of [-2.01,-4.11,-5.88]) archTrim(scene,m.trim,0,z,1.62,3.55);

  // Connect the landing to the indoor floor with individually cut flagstones.
  collide(0,.85,-5.09,3.24,.30,1.82);
  for (let row=0;row<5;row++) {
    for (let col=-1;col<=1;col++) {
      box(scene,m.ground,col*1.075,.951,-4.362-row*.364,1.069,.098,.358);
    }
  }
  const carpet = new T.MeshStandardMaterial({color:0x672834,roughness:.93});
  box(scene,carpet,0,1.007,-4.12,1.73,.014,3.74);
  for(const side of [-1,1]) {
    collide(side*3.02,2.55,-3.93,3.66,5.1,4.14);
    box(scene,m.brass,side*.75,1.016,-4.12,.03,.006,3.72);
    box(scene,m.trim,side*1.54,1.13,-4.12,.18,.26,3.76);
    // The inward-opening leaf rests against the left wall.
    const lanterns = side < 0 ? [-5.56] : [-3.21,-5.06];
    for(const z of lanterns) {
      const x = side*1.38;
      box(scene,m.iron,side*1.5,2.35,z,.28,.055,.28);
      box(scene,m.brass,x,2.89,z,.26,.055,.26);
      for(const dx of [-.11,.11]) for(const dz of [-.11,.11])
        box(scene,m.iron,x+dx,2.62,z+dz,.016,.53,.016);
      candle(scene,m,fx,x,2.38,z,5);
    }
  }
  for(const z of [-2.32,-4.11,-5.9]){
    const ornament=box(scene,m.brass,0,1.018,z,.18,.007,.18);
    ornament.rotation.y=Math.PI/4;
  }
}

export function buildLake(scene, m, fx, collide, target, {reflectionSize = 512} = {}) {
  scene.background = new T.Color(0x111c2f);
  scene.fog = new T.FogExp2(0x263851,.017);
  const moon = mesh(scene,new T.SphereGeometry(2.05,24,16),new T.MeshBasicMaterial({color:0xe0dae0,fog:false}),-32,27,-59,false);
  const hemisphere = new T.HemisphereLight(0xb5cee9,0x362c28,2.0);
  scene.add(hemisphere);
  const key = new T.DirectionalLight(0xa8c7ff,1.9);
  key.position.copy(moon.position);
  scene.add(key);
  castle(scene,m);
  const random = randomSequence();
  for (let i=0;i<30;i++) {
    const side = i % 2 ? -1 : 1;
    const x = side*(18+random()*58), z = -37-random()*31;
    const peak = mesh(scene,new T.ConeGeometry(8+random()*14, 8+random()*20, 5), m.dark, x, 0, z, false);
    peak.rotation.y=random()*TAU;
  }
  box(scene,m.ground,0,-.73,-7,52,1.25,33);
  collide(0,-.73,-1,20,1.25,16);
  box(scene,m.stone,0,-.36,10.4,5.0,.72,9.0);
  collide(0,-.36,10.4,5,.72,9);
  for(let i=0;i<21;i++) box(scene,m.wood,0,.022,9.12+i*.27,4.96,.045,.259);
  // Share the landing edge with the last tread. A smooth collision surface
  // keeps the capsule from catching on risers, even on short frames.
  const landingZ = 3.82;
  const stairRun = 2.16;
  const rise = 1;
  const count = 6;
  const tread = stairRun / count;
  for (let index = 0; index < count; index++) {
    const y = rise * (index + 1) / count;
    const z = landingZ + stairRun - (index + .5) * tread;
    box(scene, m.trim, 0, y / 2, z, 5, y, tread);
  }
  const slope = Math.atan2(rise, stairRun);
  const thickness = .12;
  collide(0, rise / 2 - thickness / 2 * Math.cos(slope),
    landingZ + stairRun / 2 - thickness / 2 * Math.sin(slope),
    5, thickness, Math.hypot(stairRun, rise), slope);
  box(scene, m.stone, 0, rise / 2, landingZ - 4, 9, rise, 8);
  collide(0, rise / 2, landingZ - 4, 9, rise, 8);
  buildPassage(scene, m, fx, collide);
  for (const x of [-3.75,3.75]) {
    box(scene,m.stone,x,4.4,-2.2,1.35,8.8,2.1);
    windowBay(scene,m,x,4.7,-1.10,.62,1.41);
    candle(scene,m,fx,x/1.4,2.2,-1.30,30);
  }
  for (const x of [-1.95,1.95]) {
    box(scene,m.wood,x,.41,13.8,.27,.88,.27);
    box(scene,m.iron,x,.77,13.8,.28,.10,.28);
    candle(scene,m,fx,x,.89,13.8,16);
  }

  const door = new T.Group();
  door.position.set(-1.34,1.025,-2.08);
  scene.add(door);
  const panel = box(door,m.wood,1.34,1.245,0,2.68,2.49,.13);
  for (const side of [-1,1]) box(scene,m.wood,side*1.48,2.27,-2.18,.28,2.54,.14);
  for (const face of [-1,1]) {
    for (let i=1;i<9;i++) box(door,m.iron,i*2.68/9,1.26,face*.067,.018,2.52,.012);
    for (const y of [.38,2.08]) box(door,m.iron,1.34,y,face*.083,2.61,.105,.043);
    const handle = mesh(door,new T.TorusGeometry(.113,.022,8,24),m.brass,2.32,1.19,face*.13);
    handle.rotation.y = face*.15;
  }
  const gateBody = collide(0,2.26,-2.08,3.2,2.52,.23);
  target(panel,'推开城堡大门','gate');

  // Invisible shoreline boundaries limit the walkable dock and court.
  for (const x of [-2.64,2.64]) collide(x,.7,9.4,.25,3,11.2);
  for (const x of [-4.42,4.42]) collide(x,2,.9,.28,4,9);

  collide(0,1.2,14.98,5.5,3,.2);


  const lake = new Water(new T.PlaneGeometry(200, 190), {
    textureWidth: reflectionSize, textureHeight: reflectionSize, waterNormals: waterNormals(),
    sunDirection: new T.Vector3(-.53,.63,-.51).normalize(), sunColor: 0xc2d8ff,
    waterColor: 0x15283a, distortionScale: 2.25, size: 1.6, fog: true
  });
  lake.rotation.x = -Math.PI/2;
  lake.position.set(0,-.57,52);
  scene.add(lake);
  const boat = new T.Group();
  const hullShape = new T.Shape();
  hullShape.moveTo(0,2.05);
  hullShape.bezierCurveTo(1.03,1.4,.97,-1.32,.62,-1.19);
  hullShape.quadraticCurveTo(0,-1.47,-.62,-1.19);
  hullShape.bezierCurveTo(-.97,-1.32,-1.03,1.4,0,2.05);
  const hull = mesh(boat,new T.ExtrudeGeometry(hullShape,{depth:.24,bevelEnabled:true,bevelSize:.10,bevelThickness:.11}),m.wood,0,.01,0);
  hull.rotation.x = -Math.PI/2;
  for (const x of [-.69,.69]) box(boat,m.wood,x,.24,.02,.13,.28,2.58);
  for (const z of [-.75,.42]) box(boat,m.wood,0,.27,z,1.24,.11,.41);
  candle(boat,m,fx,0,.34,-1.22,7);
  boat.position.set(1.28,-.50,17);
  boat.rotation.y=Math.PI;
  scene.add(boat);
  return { lake, boat, mist: mist(scene), door, gateBody,  spawn: new T.Vector3(0,1.68,12.8) };
}

function table(scene,m,x,z,w,d) {
  box(scene,m.wood,x,.90,z,w,.16,d);
  box(scene,m.trim,x,.81,z,w,.035,d);
  for (const dx of [-1,1]) for (const dz of [-1,1]) {
    box(scene,m.wood,x+dx*(w/2-.17),.43,z+dz*(d/2-.15),.18,.86,.18);
  }
  for (const dz of [-1,1]) box(scene,m.wood,x,.72,z+dz*(d/2-.09),w-.18,.21,.11);
}

function letterMap(label, color, rune = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = rune ? 256 : 160;
  const ctx = canvas.getContext('2d');
  if (!rune) {
    ctx.fillStyle='#c4a879';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.strokeStyle='#735739';
    ctx.lineWidth=6;
    ctx.strokeRect(13,13,486,134);
  }
  ctx.fillStyle = color;
  ctx.font = rune ? 'bold 54px serif' : 'bold 73px serif';
  ctx.textAlign = 'center';
  if (rune) {
    ctx.shadowColor = '#f8ae47';
    ctx.shadowBlur = 17;
    ctx.fillText('三叉银桦',256,100);
    ctx.fillText('萤火为引',256,177);
  } else {
    ctx.fillText(label,256,106);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function bottle(parent,m,ingredient,index) {
  const profiles = [
    [[0,0],[.14,0],[.165,.05],[.165,.30],[.064,.40],[.064,.51]],
    [[0,0],[.11,0],[.132,.05],[.131,.39],[.053,.45],[.053,.59]],
    [[0,0],[.14,0],[.177,.075],[.175,.24],[.072,.32],[.072,.43]],
    [[0,0],[.13,0],[.15,.07],[.12,.35],[.061,.45],[.061,.57]],
    [[0,0],[.15,0],[.16,.055],[.15,.27],[.08,.31],[.08,.43]]
  ];
  const profile = profiles[index];
  const h = profile.at(-1)[1], neck = profile.at(-1)[0];
  const tint = new T.MeshStandardMaterial({color:ingredient.color,roughness:.31,emissive:ingredient.color,emissiveIntensity:index===2?.29:.035});
  const body = new T.Group();
  body.position.set((index-2)*.48,1.03,-1.06 + Math.abs(index-2)*.042);
  parent.add(body);
  const glass = mesh(body,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),28),m.glass,0,0,0,false);
  const contents = mesh(body,new T.CylinderGeometry(neck*1.48,neck*1.26,.19,20),tint,0,.115,0);
  const cork = mesh(body,new T.CylinderGeometry(neck*.85,neck*.93,.080,14),m.wood,0,h+.014,0);
  mesh(body,new T.TorusGeometry(neck,.012,6,24),m.brass,0,h-.036,0).rotation.x=Math.PI/2;
  const paper = new T.MeshStandardMaterial({map:letterMap(ingredient.name,'#2e241b'),roughness:.90,side:T.DoubleSide});
  mesh(body,new T.PlaneGeometry(.25,.085),paper,0,.23,.169,false);
  if (index===1 || index===2) {
    for (let l=0;l<4;l++) {
      const leaf=mesh(body,new T.SphereGeometry(.065,7,5),tint,Math.sin(l*2)*.044,.16+l*.037,Math.cos(l*2)*.045);
      leaf.scale.set(.38,1.3,.33);
      leaf.rotation.z=(l-1.5)*.66;
    }
  }
  // Rotate inspection around the middle, and pour around the actual lip.
  const halfHeight = h / 2;
  for (const part of body.children) part.position.y -= halfHeight;
  body.position.y = .98 + halfHeight;
  body.userData.bottle = { halfHeight, cork };
  return { body, glass, contents };
}

export function buildLab(scene,m,fx,collide,target,ingredients) {
  scene.background = new T.Color(0x171d28);
  scene.fog = new T.FogExp2(0x1d222c,.033);
  scene.add(new T.HemisphereLight(0xacbbd2,0x51412f,1.45));
  const windowLight = new T.SpotLight(0x9facdc,58,19,Math.PI/4,.75,2);
  windowLight.position.set(-5.65,4.25,-3.6);
  windowLight.target.position.set(-1,.25,0);
  scene.add(windowLight,windowLight.target);

  const floor = m.ground.clone();
  floor.map=floor.map.clone();
  floor.map.repeat.set(5,7);
  floor.bumpMap=floor.bumpMap.clone();
  floor.bumpMap.repeat.copy(floor.map.repeat);
  box(scene,floor,0,-.16,.1,12,.30,17.4);
  collide(0,-.16,.1,12,.30,17.4);
  for (const side of [-1,1]) {
    box(scene,m.stone,side*6,2.65,.1,.5,5.4,17.4);
    box(scene,m.trim,side*5.68,.18,.1,.27,.40,17.4);
    collide(side*6,2.6,.1,.5,5.3,17.4);
    for (const z of [-7.4,-3.8,.15,4.6,8.3]) {
      box(scene,m.trim,side*5.66,2.05,z,.64,4.1,.60);
      box(scene,m.trim,side*5.6,3.32,z,.83,.26,.80);
    }
  }
  const vault = mesh(scene,new T.CylinderGeometry(5.75,5.75,17.3,36,1,true,0,Math.PI),m.stone.clone(),0,3.1,.1);
  vault.setRotationFromMatrix(new T.Matrix4().makeBasis(
    new T.Vector3(0,1,0), new T.Vector3(0,0,1), new T.Vector3(1,0,0)
  ));
  vault.material.side = T.DoubleSide;
  const ceiling = box(scene,m.dark,0,7.9,.1,12,.35,17.4);
  ceiling.castShadow=false;
  for (const z of [-7.3,-3.8,.15,4.6,8.3]) {
    const rib = mesh(scene,new T.TorusGeometry(5.7,.14,7,45,Math.PI),m.trim,0,3.1,z);
    rib.castShadow=false;
  }
  archWall(scene,m.stone,0,8.46,12.4,9.1,1.62,2.55,.19);
  archTrim(scene,m.trim,0,8.43,1.62,2.55);
  for (const side of [-1,1]) collide(side*3.72,2.7,8.55,4.56,5.4,.21);
  archWall(scene,m.stone,0,-6.54,12,7,1.1,2.42,.4);
  archTrim(scene,m.trim,0,-6.07,1.10,2.42);
  for (const x of [-3.55,3.55]) {
    windowBay(scene,m,x,2.64,-6.05,.66,1.63,false);
    collide(x,3,-6.26,4.9,6,.52);
  }
  box(scene,m.stone,0,1.83,-8.55,3.26,3.68,.20);
  collide(0,1.83,-8.55,3.26,3.68,.2);
  for (const x of [-1.62,1.62]) {
    box(scene,m.stone,x,1.83,-7.45,.22,3.68,2.22);
    collide(x,1.83,-7.45,.22,3.68,2.22);
  }
  box(scene,m.wood,0,.79,-7.75,1.5,.12,.48);
  candle(scene,m,fx,.2,.86,-7.78,12);
  const parchment = mesh(scene,new T.PlaneGeometry(.46,.17),new T.MeshStandardMaterial({map:letterMap('巡夜备忘','#3e2a24'),side:T.DoubleSide}),-.19,.87,-7.73);
  parchment.rotation.x=-Math.PI/2;
  target(parchment,'查看藏室的巡夜备忘','note');
  const hiddenDoor = new T.Group();
  hiddenDoor.position.set(-1.08,0,-6.01);
  scene.add(hiddenDoor);
  const panel = mesh(hiddenDoor,new T.ExtrudeGeometry(pointedOpening(2.15,3.38),{depth:.14,bevelEnabled:false}),m.wood,1.08,0,0);
  for (let i=0;i<6;i++) box(hiddenDoor,m.trim,.19+i*.34,1.13,.15,.043,2.16,.04);
  box(hiddenDoor,m.iron,1.08,1.16,.16,2.11,.11,.10);
  box(hiddenDoor,m.brass,1.89,1.29,.23,.19,.12,.13);
  const hiddenBody=collide(0,1.58,-5.98,2.16,3.16,.32);
  target(panel,'推开无名木门','hidden');

  table(scene,m,0,-1.48,4.4,1.45);
  collide(0,.55,-1.48,4.4,1.12,1.45);
  for (const x of [-3.95,3.95]) {
    table(scene,m,x,-3.88,2.6,.85);
    collide(x,.52,-3.88,2.6,1.04,.85);
    for (let i=0;i<4;i++) {
      const y=1.37+i*.44;
      box(scene,m.wood,x,y,-5.51,2.62,.09,.46);
      for (let j=0;j<8;j++) {
        const h=.13+((i*7+j*11)%8)*.023;
        const geometry=new T.CylinderGeometry(.036,.074,h,9);
        const colors=[m.glass,m.brass,m.iron,m.dark];
        mesh(scene,geometry,colors[(i+j)%colors.length],x+(j-3.5)*.29,y+h/2+.04,-5.51);
      }
    }
    for (const sx of [-1,1]) box(scene,m.wood,x+sx*1.30,2.00,-5.49,.12,1.95,.50);
    candle(scene,m,fx,x,1.02,-3.9,12);
  }
  candle(scene,m,fx,-1.96,1.01,-1.57,19,true);
  candle(scene,m,fx,1.91,1.01,-1.72,12);
  candle(scene,m,fx,4.8,1.12,4,17);
  candle(scene,m,fx,-4.7,1.12,3.8,10);
  const hearth = new T.Group();
  hearth.position.set(5.5,0,3.6);
  hearth.rotation.y=-Math.PI/2;
  scene.add(hearth);
  archWall(hearth,m.trim,0,0,2.8,2.3,.92,.81,.30);
  archTrim(hearth,m.trim,0,.34,.92,.81);
  box(hearth,m.dark,0,.74,-.09,1.89,1.5,.18);
  for (let i=0;i<6;i++) candle(hearth,m,fx,(i-2.5)*.22,.13,.33+(.1*(i%2)),i===2?22:0);

  const cauldron = new T.Group();
  cauldron.position.set(0,.99,-1.82);
  scene.add(cauldron);
  const potProfile = [[0,0],[.27,.015],[.40,.13],[.48,.28],[.50,.38],[.465,.52],[.48,.54],[.437,.54],[.413,.39],[.365,.21],[.25,.095],[0,.095]];
  mesh(cauldron,new T.LatheGeometry(potProfile.map(([x,y])=>new T.Vector2(x,y)),52),m.iron,0,0,0);
  mesh(cauldron,new T.TorusGeometry(.456,.035,12,48),m.brass,0,.53,0).rotation.x=Math.PI/2;
  for (const x of [-.48,.48]) mesh(cauldron,new T.TorusGeometry(.105,.024,10,22),m.iron,x,.36,0);
  const fluid = new T.ShaderMaterial({
    uniforms:{time:{value:0}, color:{value:new T.Color('#24374e')}, strength:{value:0}},
    vertexShader: `varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p; uniform float time; uniform vec3 color; uniform float strength;
      void main(){vec2 q=p-.5; float r=length(q); float wave=sin(55.*r-time*7.)*.5+.5;
      float eddy=sin(13.*q.x+8.*q.y+4.*sin(q.y*14.)+time*2.)*.5+.5;
      gl_FragColor=vec4(color*(.52+.33*eddy)+wave*strength*.22*vec3(.48,.7,1.)+.035,1.);}`
  });
  const liquid=mesh(cauldron,new T.CircleGeometry(.419,56),fluid,0,.410,0,false);
  liquid.rotation.x=-Math.PI/2;
  target(liquid,'走近操作台','workbench');
  const rune=mesh(cauldron,new T.PlaneGeometry(.66,.42),new T.MeshBasicMaterial({map:letterMap('', '#fff1a6',true),transparent:true,depthWrite:false,opacity:0}),0,.414,0,false);
  rune.rotation.x=-Math.PI/2;
  const reactionLight=new T.PointLight(0xffd295,0,5,2);
  reactionLight.position.set(0,1.51,-1.82);
  scene.add(reactionLight);
  const streamGeometry=new T.BufferGeometry();
  streamGeometry.setAttribute('position',new T.BufferAttribute(new Float32Array(108),3));
  const stream=new T.Points(streamGeometry,new T.PointsMaterial({color:0xffd289,size:.032}));
  stream.visible=false;
  stream.frustumCulled=false;
  scene.add(stream);
  const bottles=ingredients.map((ingredient,index)=>{
    const model=bottle(scene,m,ingredient,index);
    target(model.body,'检查'+ingredient.name,ingredient.id);
    return model;
  });
  return {bottles,cauldron,liquid,rune,stream,reactionLight,hiddenDoor,hiddenBody,spawn:new T.Vector3(.1,1.66,4.6)};
}

export function world(scene) {
  const m=materials();
  const fx={flame:flameMaterial(),candles:[]};
  const random=randomSequence(45);
  const positions=new Float32Array(240*3);
  for(let i=0;i<positions.length;i+=3) {
    positions[i]=(random()-.5)*11;
    positions[i+1]=.25+random()*5.8;
    positions[i+2]=(random()-.5)*15;
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  const dust=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms:{time:{value:0}},
    vertexShader:`uniform float time; void main(){vec3 p=position+vec3(.12*sin(time*.48+position.z),.12*cos(time*.34+position.x),0.);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(10./-v.z,1.,3.);gl_Position=projectionMatrix*v;}`,
    fragmentShader:`void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(.93,.7,.43,(1.-smoothstep(.05,.5,r))*.52);}`
  }));
  scene.add(dust);
  return {m,fx,dust};
}
