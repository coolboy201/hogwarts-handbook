/* ============================================================
   js/three/glbLoader.js — 轻量零依赖 glTF 2.0 (.glb) 加载器
   支持网格、PBR 材质、KHR_materials_emissive_strength、透明玻璃、UV、node.extras、
   node.matrix、节点层级与关键帧动画（适配 Three.js r160 离线构建与移动端）
   ============================================================ */
(function () {
  window.HogwartsApp = window.HogwartsApp || {};

  const COMPONENT_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const TYPE_COUNTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };

  function readAccessor(gltf, binBuffer, accIndex) {
    const acc = gltf.accessors[accIndex];
    const bv = gltf.bufferViews[acc.bufferView];
    const compSize = COMPONENT_BYTES[acc.componentType] || 4;
    const numComp = TYPE_COUNTS[acc.type] || 1;
    const count = acc.count;
    const byteOffset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const byteStride = bv.byteStride || (compSize * numComp);

    let TypedArr = Float32Array;
    if (acc.componentType === 5123) TypedArr = Uint16Array;
    else if (acc.componentType === 5125) TypedArr = Uint32Array;
    else if (acc.componentType === 5121) TypedArr = Uint8Array;
    else if (acc.componentType === 5122) TypedArr = Int16Array;

    if (byteStride === compSize * numComp && byteOffset % compSize === 0) {
      return {
        array: new TypedArr(binBuffer, byteOffset, count * numComp),
        itemSize: numComp,
        count: count
      };
    }

    const out = new TypedArr(count * numComp);
    const dv = new DataView(binBuffer);
    for (let i = 0; i < count; i++) {
      const base = byteOffset + i * byteStride;
      for (let c = 0; c < numComp; c++) {
        const off = base + c * compSize;
        if (acc.componentType === 5126) out[i * numComp + c] = dv.getFloat32(off, true);
        else if (acc.componentType === 5123) out[i * numComp + c] = dv.getUint16(off, true);
        else if (acc.componentType === 5125) out[i * numComp + c] = dv.getUint32(off, true);
        else if (acc.componentType === 5121) out[i * numComp + c] = dv.getUint8(off);
        else if (acc.componentType === 5122) out[i * numComp + c] = dv.getInt16(off, true);
      }
    }
    return { array: out, itemSize: numComp, count: count };
  }

  function parseGLB(THREE, arrayBuffer) {
    const dv = new DataView(arrayBuffer);
    if (dv.byteLength < 20) throw new Error('GLB 文件过短');
    const magic = dv.getUint32(0, true);
    if (magic !== 0x46546C67) throw new Error('无效的 GLB 文件头');

    let offset = 12;
    let gltf = null;
    let binBuffer = null;

    while (offset + 8 <= dv.byteLength) {
      const chunkLen = dv.getUint32(offset, true);
      const chunkType = dv.getUint32(offset + 4, true);
      offset += 8;
      if (chunkType === 0x4E4F534A) {
        const jsonBytes = new Uint8Array(arrayBuffer, offset, chunkLen);
        let jsonStr = '';
        if (typeof TextDecoder !== 'undefined') {
          jsonStr = new TextDecoder('utf-8').decode(jsonBytes);
        } else {
          for (let i = 0; i < jsonBytes.length; i++) jsonStr += String.fromCharCode(jsonBytes[i]);
        }
        gltf = JSON.parse(jsonStr);
      } else if (chunkType === 0x004E4942) {
        binBuffer = arrayBuffer.slice(offset, offset + chunkLen);
      }
      offset += chunkLen;
    }

    if (!gltf || !binBuffer) throw new Error('GLB 缺少 JSON 或 BIN 数据块');

    // 1. 构建 PBR 材质（保留材质名、透明度、发光强度与原始 baseColorFactor 标记）
    const materials = (gltf.materials || []).map(function (m) {
      const pbr = m.pbrMetallicRoughness || {};
      const hasBase = Array.isArray(pbr.baseColorFactor);
      const base = hasBase ? pbr.baseColorFactor : [0.75, 0.75, 0.75, 1];
      const mat = new THREE.MeshStandardMaterial({
        name: m.name || '',
        color: new THREE.Color(base[0], base[1], base[2]),
        roughness: typeof pbr.roughnessFactor === 'number' ? pbr.roughnessFactor : 0.75,
        metalness: typeof pbr.metallicFactor === 'number' ? pbr.metallicFactor : 0.06,
        side: m.doubleSided ? THREE.DoubleSide : THREE.FrontSide
      });
      mat.userData = mat.userData || {};
      mat.userData.hasBaseColorFactor = hasBase;

      if (m.alphaMode === 'BLEND' || base[3] < 0.99) {
        mat.transparent = true;
        mat.opacity = typeof base[3] === 'number' ? base[3] : 0.45;
        mat.depthWrite = false;
      } else if (m.alphaMode === 'MASK') {
        mat.alphaTest = typeof m.alphaCutoff === 'number' ? m.alphaCutoff : 0.5;
      }

      if (m.emissiveFactor) {
        mat.emissive = new THREE.Color(m.emissiveFactor[0], m.emissiveFactor[1], m.emissiveFactor[2]);
        const emExt = m.extensions && m.extensions.KHR_materials_emissive_strength;
        if (emExt && typeof emExt.emissiveStrength === 'number') {
          mat.emissiveIntensity = Math.min(3.0, emExt.emissiveStrength);
        }
      }
      return mat;
    });
    const fallbackMat = new THREE.MeshStandardMaterial({ color: 0x555555, roughness: 0.8 });

    // 2. 缓存共享网格几何体（多个节点实例化复用同一 mesh 时只构建一次 BufferGeometry，大幅降低移动端内存与首屏耗时）
    const meshPrimCache = (gltf.meshes || []).map(function (meshDef) {
      return (meshDef.primitives || []).map(function (prim) {
        const geo = new THREE.BufferGeometry();
        if (prim.attributes && typeof prim.attributes.POSITION === 'number') {
          const pos = readAccessor(gltf, binBuffer, prim.attributes.POSITION);
          geo.setAttribute('position', new THREE.BufferAttribute(pos.array, pos.itemSize));
        }
        if (prim.attributes && typeof prim.attributes.NORMAL === 'number') {
          const norm = readAccessor(gltf, binBuffer, prim.attributes.NORMAL);
          geo.setAttribute('normal', new THREE.BufferAttribute(norm.array, norm.itemSize));
        } else {
          geo.computeVertexNormals();
        }
        if (prim.attributes && typeof prim.attributes.TEXCOORD_0 === 'number') {
          const uv = readAccessor(gltf, binBuffer, prim.attributes.TEXCOORD_0);
          geo.setAttribute('uv', new THREE.BufferAttribute(uv.array, uv.itemSize));
        }
        if (typeof prim.indices === 'number') {
          const idx = readAccessor(gltf, binBuffer, prim.indices);
          geo.setIndex(new THREE.BufferAttribute(idx.array, 1));
        }
        const mat = typeof prim.material === 'number' && materials[prim.material]
          ? materials[prim.material]
          : fallbackMat;
        return { geometry: geo, material: mat };
      });
    });

    function buildMeshGroup(meshIdx, meshDef) {
      const g = new THREE.Group();
      g.name = (meshDef && meshDef.name) || ('mesh_' + meshIdx);
      const cached = meshPrimCache[meshIdx] || [];
      for (let i = 0; i < cached.length; i++) {
        const mesh = new THREE.Mesh(cached[i].geometry, cached[i].material);
        g.add(mesh);
      }
      return g;
    }

    // 3. 构建节点树（支持 TRS、matrix 与 extras）
    const nodeObjs = (gltf.nodes || []).map(function (n, idx) {
      const obj = new THREE.Group();
      obj.name = n.name || ('node_' + idx);
      if (n.extras) {
        obj.userData = obj.userData || {};
        obj.userData.gltfExtras = n.extras;
      }
      if (Array.isArray(n.matrix) && n.matrix.length === 16 && THREE.Matrix4) {
        const m4 = new THREE.Matrix4();
        m4.fromArray(n.matrix);
        m4.decompose(obj.position, obj.quaternion, obj.scale);
      } else {
        if (n.translation) obj.position.set(n.translation[0], n.translation[1], n.translation[2]);
        if (n.rotation) obj.quaternion.set(n.rotation[0], n.rotation[1], n.rotation[2], n.rotation[3]);
        if (n.scale) obj.scale.set(n.scale[0], n.scale[1], n.scale[2]);
      }
      if (typeof n.mesh === 'number' && gltf.meshes && gltf.meshes[n.mesh]) {
        const meshGroup = buildMeshGroup(n.mesh, gltf.meshes[n.mesh]);
        obj.add(meshGroup);
      }
      return obj;
    });

    (gltf.nodes || []).forEach(function (n, idx) {
      if (Array.isArray(n.children)) {
        n.children.forEach(function (cIdx) {
          if (nodeObjs[cIdx]) nodeObjs[idx].add(nodeObjs[cIdx]);
        });
      }
    });

    const rootScene = new THREE.Group();
    rootScene.name = 'GLBRoot';
    const sceneDef = (gltf.scenes && gltf.scenes[gltf.scene || 0]) || null;
    if (sceneDef && Array.isArray(sceneDef.nodes)) {
      sceneDef.nodes.forEach(function (nIdx) {
        if (nodeObjs[nIdx]) rootScene.add(nodeObjs[nIdx]);
      });
    } else if (nodeObjs.length > 0) {
      rootScene.add(nodeObjs[0]);
    }

    // 4. 解析关键帧动画为 THREE.AnimationClip
    const animations = (gltf.animations || []).map(function (anim, aIdx) {
      const tracks = [];
      (anim.channels || []).forEach(function (ch) {
        if (!ch.target || typeof ch.target.node !== 'number') return;
        const targetNode = nodeObjs[ch.target.node];
        if (!targetNode) return;
        const sampler = anim.samplers[ch.sampler];
        if (!sampler) return;

        const times = readAccessor(gltf, binBuffer, sampler.input).array;
        const values = readAccessor(gltf, binBuffer, sampler.output).array;
        const path = ch.target.path;

        if (path === 'translation') {
          tracks.push(new THREE.VectorKeyframeTrack(targetNode.name + '.position', times, values));
        } else if (path === 'rotation') {
          tracks.push(new THREE.QuaternionKeyframeTrack(targetNode.name + '.quaternion', times, values));
        } else if (path === 'scale') {
          tracks.push(new THREE.VectorKeyframeTrack(targetNode.name + '.scale', times, values));
        }
      });
      return new THREE.AnimationClip(anim.name || ('Clip_' + aIdx), -1, tracks);
    });

    return { scene: rootScene, animations: animations, nodes: nodeObjs, materials: materials };
  }

  function loadGLB(THREE, url) {
    if (typeof window.fetch !== 'function') {
      return Promise.reject(new Error('当前环境不支持 fetch'));
    }
    return window.fetch(url).then(function (resp) {
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      return resp.arrayBuffer();
    }).then(function (buf) {
      return parseGLB(THREE, buf);
    });
  }

  window.HogwartsApp.GLBLoader = {
    load: loadGLB,
    parse: parseGLB
  };
})();
