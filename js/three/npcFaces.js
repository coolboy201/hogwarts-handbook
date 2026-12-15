/* Original character heads built in the game's +Z-facing coordinate system. */
(function () {
  const profiles = {
    aileen: {
      skin: 0xd7b09a, flush: 0xb57470, lip: 0xa96a64, iris: 0x493025,
      hair: 0x171619, hairLight: 0x383539, frame: 0xa27e54, glasses: true, roundGlasses: true,
      jawWidth: 0.975, bridge: 0.88, cheek: 1.1, age: 0
    },
    will: {
      skin: 0xd8b59e, flush: 0xae786c, lip: 0xa27268, iris: 0x36271c,
      hair: 0x121216, hairLight: 0x2d2d34, frame: null, glasses: false, roundGlasses: false,
      jawWidth: 1.03, bridge: 1.12, cheek: 0.92, age: 0
    }
  };

  // Cache one diffuse texture per character across the library, forest and hall.
  const photoAssets = { aileen: 'aileen-portrait.webp' };
  const photoTextures = new WeakMap();

  function attachPhotoTexture(THREE, character, material, onReady) {
    const file = photoAssets[character];
    if (!file || typeof document === 'undefined') return;
    if (!photoTextures.has(THREE)) photoTextures.set(THREE, new Map());
    const textures = photoTextures.get(THREE);
    if (!textures.has(character)) {
      const ready = new Promise(function (resolve) {
        new THREE.TextureLoader().load('assets/textures/npc/' + file + '?v=2', function (texture) {
          texture.colorSpace = THREE.SRGBColorSpace;
          texture.anisotropy = 4;
          resolve(texture);
        }, undefined, function () { resolve(null); });
      });
      textures.set(character, ready);
    }
    textures.get(character).then(function (texture) {
      if (!texture) return;
      material.map = texture;
      material.vertexColors = false;
      material.needsUpdate = true;
      onReady();
    });
  }

  function create(THREE, character) {
    const p = profiles[character];
    const head = new THREE.Group();
    head.name = character === 'aileen' ? 'AileenFace' : 'WillFace';
    const { lerp, smoothstep, clamp } = THREE.MathUtils;
    const tint = new THREE.Color(p.skin);
    const flush = new THREE.Color(p.flush);
    const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, envMapIntensity: 0.18 });
    // Fine skin grain complements the diffuse texture under moving lights.
    let seed = character === 'aileen' ? 151 : 367;
    const random = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0) / 4294967296);
    const pores = new Uint8Array(512*256*4);
    for(let i=0;i<pores.length;i+=4){
      const n=random()+random()-1;
      pores[i]=128+84*n;
      pores[i+1]=211+24*n;
      pores[i+2]=128;
      pores[i+3]=255;
    }
    const detail = new THREE.DataTexture(pores,512,256);
    detail.magFilter=THREE.LinearFilter;
    detail.generateMipmaps=true;
    detail.minFilter=THREE.LinearMipmapLinearFilter;
    detail.needsUpdate=true;
    skin.bumpMap=skin.roughnessMap=detail;
    skin.bumpScale=0.00017;
    const plainSkin = new THREE.MeshStandardMaterial({ color: p.skin, roughness: 0.83 });
    const hair = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.78, envMapIntensity: 0.15, side: THREE.DoubleSide
    });
    const tone = new THREE.Color();
    const darkHair = new THREE.Color(p.hair);
    const lightHair = new THREE.Color(p.hairLight);

    // Chin, jaw, cheek, temple and crown rings. Depth is independently profiled.
    const rings = [
      [-0.024, 0.003, 0.015, 0.022], [-0.021,0.022,0.014,0.044], [-0.008, 0.047 * p.jawWidth, -0.007, 0.063],
      [0.018, 0.066 * p.jawWidth, -0.005, 0.077], [0.047, 0.081 * p.jawWidth, -0.004, 0.083],
      [0.087, 0.091, -0.003, 0.085], [0.117, 0.092, -0.006, 0.087],
      [0.155, 0.086, -0.010, 0.089], [0.182, 0.082, -0.014, 0.085],
      [0.208, 0.069, -0.016, 0.074], [0.229, 0.043, -0.019, 0.049],
      [0.239, 0.001, -0.021, 0.002]
    ];

    if (character === 'aileen') {
      // Keep the front profile continuous from the chin into the underside.
      rings[0] = [-0.024, 0.004, 0.011, 0.012];
      rings[1] = [-0.021, 0.022, 0.013, 0.029];
      rings[2] = [-0.008, 0.047 * p.jawWidth, 0.001, 0.058];
    }

    function dimensions(y) {
      const row = rings.findIndex(r => r[0] >= y);
      const b = Math.max(1, row < 0 ? rings.length - 1 : row);
      const left = rings[b - 1], right = rings[b];
      const before = rings[Math.max(0, b - 2)], after = rings[Math.min(rings.length - 1, b + 1)];
      const span = right[0] - left[0];
      const t = clamp((y - left[0]) / span, 0, 1);
      const tt = t * t, ttt = tt * t;
      return [1, 2, 3].map(function (axis) {
        const m0 = (right[axis] - before[axis]) * span / (right[0] - before[0]);
        const m1 = (after[axis] - left[axis]) * span / (after[0] - left[0]);
        return (2 * ttt - 3 * tt + 1) * left[axis] + (ttt - 2 * tt + t) * m0
          + (-2 * ttt + 3 * tt) * right[axis] + (ttt - tt) * m1;
      });
    }

    function blob(x, y, cx, cy, rx, ry) {
      return Math.exp(-(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2));
    }

    function facialRelief(x, y) {
      const a = Math.abs(x);
      return 0.015 * p.bridge * blob(a, y, 0, 0.110, 0.014, 0.044)
        + 0.016 * p.bridge * blob(a, y, 0, 0.082, 0.012, 0.016)
        + 0.009 * blob(a, y, 0.013, 0.078, 0.009, 0.009)
        + 0.008 * p.cheek * blob(a, y, 0.052, 0.087, 0.026, 0.023)
        + 0.006 * blob(a, y, 0.034, 0.145, 0.026, 0.012)
        + 0.006 * blob(a, y, 0, 0.041, 0.033, 0.018)
        + 0.006 * blob(a, y, 0, 0.010, 0.026, 0.015)
        - 0.007 * blob(a, y, 0.035, 0.121, 0.019, 0.013)
        - 0.002 * blob(a, y, 0, 0.059, 0.003, 0.011)
        - 0.002 * blob(a,y,0,0.027,0.020,0.005)
        + 0.0018 * blob(a,y,0.005,0.058,0.003,0.011)
        - 0.003 * blob(a,y,0.020,0.077,0.003,0.007)
        - 0.0014 * blob(a,y,0.031,0.049,0.005,0.006)
        - p.age * 0.0025 * blob(a, y, 0.028 + (0.072 - y) * 0.4, 0.060, 0.0045, 0.016);
    }

    function front(x, y) {
      const [width, center, depth] = dimensions(y);
      const facing = Math.sqrt(Math.max(0, 1 - (x / width) ** 2));
      return center + depth * facing + facialRelief(x, y) * facing;
    }

    function surface(columns, rows, material, point, color) {
      const vertices = [], uv = [], colors = [], indices = [];
      for (let row = 0; row <= rows; row++) {
        for (let col = 0; col <= columns; col++) {
          const u = col / columns, v = row / rows;
          const pt = point(u, v);
          vertices.push(...pt);
          uv.push(u,v);
          if (color) colors.push(...color(pt, u, v));
          if (row && col) {
            const i = row * (columns + 1) + col;
            indices.push(i - columns - 2, i - columns - 1, i, i - columns - 2, i, i - 1);
          }
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
      if (color) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, material);
      head.add(mesh);
      return mesh;
    }

    const face = surface(160, 128, skin, function (u, v) {
      const angle = (u - 0.5) * Math.PI * 2, y = lerp(-0.024, 0.239, v);
      const [width, center, depth] = dimensions(y);
      const x = Math.sin(angle) * width, facing = Math.cos(angle);
      return [x, y, center + depth * facing + facialRelief(x, y) * Math.max(0, facing)];
    }, function ([x, y, z]) {
      const warmth = z > 0 ? 0.22 * blob(Math.abs(x), y, 0.054, 0.078, 0.023, 0.019)
        + 0.12 * blob(x, y, 0, 0.075, 0.022, 0.016) : 0;
      const crease = p.age * (0.10 * blob(Math.abs(x), y, 0.04, 0.102, 0.022, 0.005)
        + 0.07 * blob(Math.abs(x), y, 0.031 + (0.070 - y) * 0.38, 0.063, 0.004, 0.015));
      tone.copy(tint).lerp(flush, warmth + crease);
      if(z>0){
        const a=Math.abs(x);
        tone.multiplyScalar(1 - .16*blob(a,y,.036,.121,.023,.014)
          - .19*blob(a,y,.011,.072,.012,.004)
          - .08*blob(a,y,.013,.033,.021,.005)
          - .09*blob(a,y,.032,.048,.005,.007));
      }
      tone.multiplyScalar(1 + 0.015 * Math.sin(x * 2500 + y * 1650) * Math.cos(y * 2520));
      return [tone.r, tone.g, tone.b];
    });
    face.name = 'ContinuousFace';
    face.castShadow = true;


    function oval(parent, material, x, y, z, w, h, d) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), material);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      parent.add(mesh);
      return mesh;
    }

    // A flattened oval and concha sit at each ear behind the hairline.
    const earInside = new THREE.MeshStandardMaterial({ color: p.flush, roughness: 0.91 });
    for (const side of [-1, 1]) {
      const ear = oval(head, plainSkin, side * 0.088, 0.094, -0.006, 0.016, 0.027, 0.012);
      ear.rotation.z = side * -0.22;
      oval(head, earInside, side * 0.096, 0.095, 0.002, 0.006, 0.014, 0.004);
    }

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.048, 0.085, 18), plainSkin);
    neck.position.set(0, -0.037, -0.009);
    head.add(neck);

    function tube(parent, points, radius, material) {
      const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
      const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, points.length * 2), radius, 6), material);
      parent.add(mesh);
      return mesh;
    }

    const dark = new THREE.MeshStandardMaterial({ color: 0x592d2a, roughness: 0.92 });
    const detailStart = head.children.length;
    for (const side of [-1, 1]) {
      const x = side * 0.010, y = 0.073;
      oval(head, dark, x, y, front(x, y) + 0.001, 0.004, 0.0018, 0.001);
    }

    const lipMat = new THREE.MeshStandardMaterial({ color: p.lip, vertexColors: true, roughness: 0.75 });
    const lipWidth = p.age ? 0.030 : 0.031;
    const mouthY = 0.043;
    function lipSurface(upper) {
      const lip = surface(26, 4, lipMat, function (u, v) {
        const k = u * 2 - 1, x = lipWidth * k;
        const arch = Math.sqrt(Math.max(0, 1 - k * k));
        const cupid = (0.7 + 0.35 * Math.exp(-((Math.abs(k) - 0.27) ** 2) / 0.035));
        const edge = arch * (upper ? 0.0055 * cupid : -0.0064);
        const y = mouthY + (p.roundGlasses ? .005 : .002) * k * k + edge * (upper ? v : 1 - v);
        return [x, y, front(x, y) + arch * (0.0008 + 0.0020 * Math.sin(Math.PI * v))];
      }, function (_, u, v) {
        const shading = upper ? lerp(0.68, 1, v) : lerp(1.12, 0.75, v);
        return [shading, shading, shading];
      });
      // Keep local pivots on the lip seam for small expressions.
      lip.geometry.translate(0, -mouthY, 0);
      lip.position.y = mouthY;
      return lip;
    }
    const upperLip = lipSurface(true), lowerLip = lipSurface(false);
    upperLip.name = 'UpperLip';
    lowerLip.name = 'LowerLip';
    const mouth = surface(36,4,dark,(u,v)=>{
      const k=u*2-1,x=k*lipWidth;
      const y=mouthY+(p.roundGlasses?.005:.002)*k*k;
      return [x,y+(v-.5)*.0015*(1-k*k),front(x,y)+.0012*(1-k*k)];
    });
    const smileParts=[mouth,upperLip,lowerLip].map(mesh=>{
      const pos=mesh.geometry.attributes.position;
      return {pos,base:pos.array.slice(),mesh};
    });
    mouth.name = 'MouthSeam';

    const browMat = new THREE.MeshStandardMaterial({ color: p.hair, roughness: 0.94 });
    const sclera = new THREE.MeshStandardMaterial({ color: 0xd2c4b8, roughness: 0.59, envMapIntensity: 0.10 });
    const irisMat = new THREE.MeshStandardMaterial({ color: p.iris, roughness: 0.49, envMapIntensity: 0.12 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x100b0b, roughness: 0.44 });
    const catchlight = new THREE.MeshBasicMaterial({ color: 0xc2c4be });
    const eyes = [];
    for (const side of [-1, 1]) {
      const cx = side * 0.0355, cy = 0.120;
      const cz = front(cx, cy) + 0.004;
      const opening = new THREE.Group();
      opening.name = side < 0 ? 'LeftEye' : 'RightEye';
      opening.position.set(cx, cy, cz);
      head.add(opening);
      const lidLine = [];
      const eye = surface(22, 6, sclera, function (u, v) {
        const t = u * 2 - 1, a = Math.pow(Math.max(0, 1 - t * t), 0.8);
        const x = t * 0.0173;
        const y = lerp(-0.0045 * a, 0.0057 * a, v) + side * t * 0.0011;
        const z = Math.max(front(cx + x, cy + y) + 0.0009 - cz, -0.002 + 0.0037 * a);
        return [x, y, z];
      });
      opening.add(eye);
      for (let i = 0; i <= 12; i++) {
        const t = i / 6 - 1;
        const a = Math.pow(Math.max(0, 1 - t * t), 0.8);
        const x = t * 0.0173, y = 0.0057 * a + side * t * 0.0011;
        lidLine.push([x, y, Math.max(front(cx + x, cy + y) + 0.0014 - cz, -0.0015 + 0.0037 * a)]);
      }
      tube(opening, lidLine, 0.00078, browMat);
      const fold = [], lower = [];
      for(let j=-9;j<=9;j++){
        const k=j/10, x=cx+k*.0173, a=(1-k*k)**.8;
        const y=cy+.0078*a+side*k*.0011+.001;
        fold.push([x,y,front(x,y)+.00025]);
        const ly=cy-.0045*a+side*k*.0011;
        lower.push([x-cx,ly-cy,Math.max(front(x,ly)+.0009-cz,-.002+.0037*a)]);
      }
      tube(head,fold,.00042,earInside);
      tube(opening,lower,.0008,plainSkin);
      const gaze = new THREE.Group();
      opening.add(gaze);
      oval(gaze, irisMat, 0, 0.0008, 0.0022, 0.0059, 0.00465, 0.0015);
      oval(gaze, pupilMat, 0, 0.0008, 0.0040, 0.00265, 0.00265, 0.0008);
      oval(gaze, catchlight, -0.0013, 0.002, 0.0049, 0.00085, 0.00075, 0.0003);

      const browPoints = [-1, -0.6, -0.1, 0.45, 1].map(function (k) {
        const x = cx + k * 0.022;
        const y = 0.140 + 0.004 * (1 - k * k) + side * k * 0.001;
        return [x, y, front(x, y) + 0.0013];
      });
      const brow = tube(head, browPoints, p.age ? 0.0018 : 0.0014, browMat);
      const bp=brow.geometry.attributes.position;
      for(let j=0;j<bp.count;j++){
        const k=(bp.getX(j)-cx)*side/.022;
        bp.setY(j,bp.getY(j)-.0022*k*k);
      }
      brow.geometry.computeVertexNormals();
      eyes.push({ opening, gaze, brow });
    }

    const moldedFeatures = head.children.slice(detailStart);
    if (character === 'aileen') {
      const pos = face.geometry.attributes.position;
      const closedEyes = [], smileShape = [];
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const eye = z > .033 ? blob(Math.abs(x), y, .036, .120, .025, .017) : 0;
        const corner = z > .04 ? blob(Math.abs(x), y, .028, .052, .014, .015) : 0;
        const center = z > .04 ? blob(x, y, 0, .042, .025, .015) : 0;
        closedEyes.push(0, -(y - .120) * .83 * eye, 0);
        smileShape.push(x * corner * .12, .005 * corner - .003 * center, .001 * corner);
      }
      face.geometry.morphTargetsRelative = true;
      face.geometry.morphAttributes.position = [closedEyes, smileShape]
        .map(values => new THREE.Float32BufferAttribute(values, 3));
      face.updateMorphTargets();
      attachPhotoTexture(THREE, character, skin, function () {
        moldedFeatures.forEach(mesh => { mesh.visible = false; });
        head.userData.photoPortrait = true;
      });
    }

    // Hairline follows the temples and nape. The strands are modeled volumes
    // with darker roots and lighter ridge colors, so they hold up from the side.
    surface(64, 24, hair, function (u, v) {
      const angle = (u - 0.5) * Math.PI * 2;
      const frontWeight = Math.max(0, Math.cos(angle));
      const templeRecession = Math.exp(-((Math.abs(angle) - 0.59) ** 2) / 0.15) * p.age * 0.013;
      const edge = (p.age ? 0.073 : 0.053) + (p.age ? 0.110 : 0.137) * frontWeight
        - 0.008 * Math.cos(angle * 2) * frontWeight + templeRecession
        + (p.age ? 0.004 : 0.008) * Math.sin(angle * 3) * frontWeight;
      const y = lerp(edge, 0.239, v);
      const [width, center, depth] = dimensions(y);
      const ridge = (Math.sin(angle * 18 + y * 38) + 1) * 0.00095;
      return [Math.sin(angle) * (width * 1.07 + ridge), y + 0.004 + 0.010 * v,
        center + Math.cos(angle) * (depth * 1.07 + ridge) + (frontWeight ? 0.005 * frontWeight : 0)];
    }, function (_, u, v) {
      tone.copy(darkHair).lerp(lightHair, 0.19 + 0.10 * Math.sin(u * Math.PI * 36 + v * 5));
      if (p.age) tone.lerp(lightHair, (1 - v) * smoothstep(Math.abs(Math.sin((u - 0.5) * 6.28)), 0.58, 1) * 0.45);
      return [tone.r, tone.g, tone.b];
    });

    function hairLock(points, width, depth, highlight) {
      const curve = new THREE.CatmullRomCurve3(points.map(pt => new THREE.Vector3(...pt)));
      surface(8, 20, hair, function (u, v) {
        const center = curve.getPoint(v);
        const taper = (0.40 + 0.60 * Math.sin(Math.PI * v)) * (1 - Math.pow(v, 6) * 0.96);
        const cross = u * Math.PI * 2;
        return [center.x + Math.cos(cross) * width * taper, center.y, center.z + Math.sin(cross) * depth * taper];
      }, function (_, u, v) {
        tone.copy(darkHair).lerp(lightHair, highlight * Math.sin(Math.PI * u) * (0.7 + 0.3 * v));
        return [tone.r, tone.g, tone.b];
      });
    }

    if (p.roundGlasses) {
      for (let i = 0; i < 11; i++) {
        const arc = (i / 10 - 0.5) * Math.PI;
        const x = Math.sin(arc), back = Math.cos(arc);
        hairLock([[x * 0.053, 0.219, -0.023 - back * 0.063],
          [x * 0.092, 0.131, -0.030 - back * 0.079],
          [x * 0.103, -0.012, -0.041 - back * 0.062],
          [x * 0.110, -0.143 + (i % 3) * 0.017, 0.003 - back * 0.076]],
          0.022, 0.016, 0.34 + i * 0.018);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const offset = i * 0.008;
          hairLock([[0.010, 0.235 - i * 0.005, 0.031], [side * (0.066 + offset * 0.32), 0.199, 0.064 - offset],
            [side * (0.093 + offset * 0.25), 0.132, 0.023 - offset],
            [side * (0.098 + offset * 0.52), -0.020, 0.011 - offset * 1.5],
            [side * (0.102 + offset * 0.68), -0.157 + i * 0.015, 0.039 - offset * 1.3]], 0.020, 0.013, 0.34 + i * 0.07);
        }
        hairLock([[0.009, 0.237, 0.039], [side * 0.038, 0.210, 0.077],
          [side * 0.068, 0.171, 0.070], [side * 0.088, 0.130, 0.041]], 0.016, 0.009, 0.63);
      }
    } else {
      // Short layered black hair: natural textured fringe, sculpted crown volume, neat sideburns & nape
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const w = -0.058 + t * 0.116;
        const lift = 0.012 * Math.sin(t * Math.PI);
        hairLock([[w * 0.88, 0.228 + lift, 0.046],
          [w * 0.96 + 0.006, 0.242 + lift, 0.006],
          [w * 0.94 + 0.008, 0.232 + lift * 0.4, -0.046],
          [w * 0.82, 0.172, -0.088]], 0.014, 0.010, 0.24 + (i % 3) * 0.08);
      }
      // Smooth natural short front fringe (softly layered, slight side part)
      for (let i = 0; i < 11; i++) {
        const t = i / 10;
        const fx = -0.058 + t * 0.116;
        const partBias = (t < 0.38 ? -0.008 : 0.010);
        const drop = 0.174 + 0.006 * Math.cos((t - 0.5) * Math.PI);
        hairLock([[fx * 0.68, 0.230, 0.038],
          [fx * 0.92 + partBias * 0.4, 0.206, 0.074],
          [fx * 1.02 + partBias, drop, 0.084 - Math.abs(fx) * 0.18]], 0.015, 0.007, 0.24 + (i % 3) * 0.06);
      }
      // Clean tapered side locks above ears
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          const zOff = 0.036 - i * 0.028;
          hairLock([[side * 0.072, 0.205, zOff + 0.012],
            [side * 0.094, 0.158, zOff],
            [side * 0.092, 0.108 - i * 0.006, zOff - 0.012]], 0.011, 0.008, 0.22 + i * 0.05);
        }
      }
    }

    if(p.roundGlasses){
      // Fine tapered wisps cross the temple, with separate paths on each side.
      for(const side of [-1,1]){
        for(let j=0;j<12;j++){
          const f=j/12, drift=random()*.008;
          hairLock([[.009,.234,.043],[side*(.022+f*.03),.211+drift,.078-f*.008],
            [side*(.053+f*.023),.169+drift,.078-f*.013],
            [side*(.085+f*.011),.105+drift,.053-f*.016],
            [side*(.096+drift),.015-f*.073,.042+drift],
            [side*(.081+drift),-.072-f*.056,.055-f*.032]],
            .00055+random()*.002,.0008,.36+random()*.44);
        }
      }
    }
    if (p.glasses !== false && p.frame != null) {
      const frame = new THREE.MeshStandardMaterial({
        color: p.frame, roughness: 0.43, metalness: 0.43, envMapIntensity: 0.45
      });
      for (const side of [-1, 1]) {
        const cx = side * 0.038;
        const points = Array.from({ length: 33 }, function (_, i) {
          const a = i / 32 * Math.PI * 2;
          const shape = (n) => p.roundGlasses ? n : Math.sign(n) * Math.pow(Math.abs(n), 0.56);
          return [cx + shape(Math.cos(a)) * 0.030, 0.117 + shape(Math.sin(a)) * (p.roundGlasses ? 0.024 : 0.014),
            0.094 - side * Math.cos(a) * 0.008];
        });
        tube(head, points, p.roundGlasses ? 0.0014 : 0.0017, frame);
        tube(head, [[side * 0.068, 0.121, 0.086], [side * 0.077, 0.120, 0.077],
          [side * 0.093, 0.114, 0.007], [side * 0.095, 0.104, -0.011]], 0.0016, frame);
      }
      tube(head, [[-0.009, 0.120, 0.102], [0, 0.125, 0.104], [0.009, 0.120, 0.102]], 0.0015, frame);
    }

    head.userData.animateFace = function (elapsed, gazeYaw, reducedMotion, expression = 0) {
      const phase = (elapsed + (p.age ? 2.4 : 0.8)) % 5.1;
      const blink = reducedMotion ? 0 : Math.max(0, 1 - Math.abs(phase - 2.3) / 0.115);
      if (head.userData.photoPortrait) {
        face.morphTargetInfluences[0] = blink;
        face.morphTargetInfluences[1] = clamp(expression, 0, 1);
        return;
      }
      eyes.forEach(function ({ opening, gaze, brow }, i) {
        opening.scale.y = 1 - blink * 0.93 - expression * 0.08;
        gaze.position.x = clamp(gazeYaw * 0.008, -0.004, 0.004);
        brow.position.y = expression * (i === 0 ? 0.0025 : 0.0012);
      });
      const strength=clamp(expression,0,1);
      if(head.userData.lastSmile===strength) return;
      head.userData.lastSmile=strength;
      for(const {pos,base,mesh} of smileParts){
        for(let i=0;i<pos.count;i++){
          const x=base[i*3],k=x/lipWidth,arch=1-k*k;
          const v=mesh.geometry.attributes.uv.getY(i);
          const gap=mesh===mouth?v-1:mesh===lowerLip?-1:0;
          const dy=strength*(.005*k*k+.003*gap*arch);
          pos.setY(i,base[i*3+1]+dy);
        }
        pos.needsUpdate=true;
      }
    };

    return head;
  }

  window.HogwartsApp.NPCFaces = { create };
})();
