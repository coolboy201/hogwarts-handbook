/* Aileen. All section heights and frame controls share the same portrait plane.
   The UV sheet is unwrapped in angle, with extra resolution on the face. */
(function () {
  const app = window.HogwartsApp = window.HogwartsApp || {};
  const PI = Math.PI;
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const mix = (a, b, t) => a + (b - a) * t;
  function smooth(a, b, x) {
    const f = clamp((x - a) / (b - a));
    return f * f * (3 - 2 * f);
  }
  const bell = x => Math.exp(-x * x);
  // Height, silhouette limits, facial plane, side and rear depth in mm.
  const profile = [
    [-48, 406, 409, -11, -12, -13],
    [-39, 323, 496,  19, -13, -44],
    [-18, 269, 561,  39, -14, -65],
    [ 21, 224, 612,  55, -13, -86],
    [ 83, 179, 671,  68, -12,-102],
    [147, 148, 713,  74, -12,-112],
    [213, 115, 738,  75, -12,-118],
    [303,  84, 758,  74, -10,-120],
    [379,  72, 772,  77,  -9,-120],
    [435,  82, 772,  78,  -8,-119],
    [505, 117, 755,  76,  -7,-117],
    [554, 139, 733,  74,  -6,-113],
    [615, 149, 720,  76,  -4,-106],
    [678, 152, 717,  78,  -3, -95],
    [725, 161, 711,  78,  -2, -81],
    [764, 174, 701,  79,   0, -67],
    [795, 188, 687,  79,   2, -54],
    [827, 208, 663,  78,   6, -43],
    [862, 235, 635,  77,  11, -29],
    [899, 270, 600,  75,  19, -10],
    [930, 300, 568,  78,  29,  10],
    [955, 329, 534,  77,  40,  26],
    [977, 365, 493,  73,  51,  42],
    [990, 395, 457,  66,  57,  54],
    [994, 424, 427,  61,  60,  59]
  ];
  const top = profile[0][0], bottom = profile[profile.length - 1][0];
  function section(y) {
    let i = 1;
    while (i < profile.length - 1 && y > profile[i][0]) i++;
    const l = profile[i-1], r = profile[i];
    const a = profile[Math.max(0,i-2)], b = profile[Math.min(profile.length-1,i+1)];
    const span = r[0]-l[0], t = clamp((y-l[0])/span), q = t*t, f = q*t;
    return [1,2,3,4,5].map(k => {
      const m = (r[k]-a[k])*span/(r[0]-a[0]), n = (b[k]-l[k])*span/(b[0]-l[0]);
      return (2*f-3*q+1)*l[k] + (f-2*q+t)*m + (3*q-2*f)*r[k] + (f-q)*n;
    });
  }
  // Perspective correction keeps the outline, eyes and smile registered at portrait distance.
  const unit = 0.000255;
  function position(x, y, z) {
    const scale = unit*(1 - (z-75)/920);
    return [(x-432)*scale, 0.097-(y-548)*scale, z*.001];
  }
  const eyes = [[303,548,61, .21], [594,574,61,-.085]];
  function depth(x, y) {
    const g = (a,b,w,h) => bell((x-a)/w)*bell((y-b)/h);
    const dx = x - 447 + .055 * (y - 620);
    const a = Math.abs(dx);
    let d = 8.4 * g(451,584,44,123) + 11.5 * g(447,657,40,78)
      + 9.8 * g(444,690,53,48) + 3.4 * g(443,713,34,37)
      + 6.6 * bell((a-54)/27)*bell((y-706)/27)
      - 2.0 * bell((a-40)/14)*bell((y-730)/8)
      - 1.6 * g(441,750,12,21) + 3.8 * g(440,794,121,59)
      + 2.6 * g(430,932,96,53) - .6 * g(436,888,64,19);
    for(const [cx,cy,w,tilt] of eyes) {
      const dy = y-cy-(x-cx)*tilt;
      d += 4.0*g(cx,cy-101,100,33) - 6.7*g(cx,cy,91,58)
        + 4.4*bell((x-cx)/53)*bell(dy/29)
        + 1.0*bell((x-cx)/54)*bell((dy+20)/8)
        + 6.7*g(cx+(cx<420?-37:35),cy+104,96,85);
    }
    // Recessed tooth arc, upper lip and rolled lower lip follow different curves.
    const t = (x-439)/142, span = Math.max(0,1-t*t);
    const upper = 778+6*t+25*span, lower = upper+33*span;
    d += smooth(0,.28,span)*(2.2*bell((y-upper+10)/10) + 3.0*bell((y-lower-13)/14)
      - 1.3*smooth(upper-7,upper+8,y)*smooth(lower+5,lower-8,y))
      - 2.3*bell((a-141)/19)*bell((y-778)/20);
    d += smooth(330,165,y)*(3.1*bell((Math.abs(x-430)-85)/70)-2.1*bell((x-430)/11));
    d += smooth(320,174,y)*.36*Math.sin((Math.abs(x-430)+.68*y)*.13);
    return d;
  }
  // Frame coordinates also define the narrow excluded bands in the diffuse atlas.
  const rims = [
    [[181,556],[191,528],[214,505],[260,497],[316,498],[368,507],[397,527],[412,552],[417,578],[409,613],[391,648],[360,672],[306,679],[259,674],[221,656],[197,623],[185,590]],
    [[494,581],[505,553],[532,531],[566,523],[626,526],[676,537],[698,553],[712,583],[708,621],[691,662],[663,691],[621,700],[570,696],[534,682],[509,650],[498,617]]
  ];
  const bridge = [[411,551],[433,552],[456,553],[476,556],[499,561]];
  // Texture detail stays at portrait contrast even in the hall's bright candle pools.
  // Retain directional shading and scene fog, and compress excess irradiance once.
  function portraitMaterial(T, settings) {
    const mat = new T.MeshStandardMaterial({roughness:.9, metalness:0, toneMapped:false, ...settings});
    mat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 irradianceRatio = totalDiffuse / max(diffuseColor.rgb, vec3(0.0004));
        vec3 fill = vec3(0.44) + 0.97 * irradianceRatio / (0.65 + irradianceRatio);
        outgoingLight = diffuseColor.rgb * fill + min(totalSpecular * 0.12, vec3(0.006));
        #include <opaque_fragment>
      `);
    };
    return mat;
  }
  const assets = new WeakMap();
  function loadTexture(T) {
    if (!assets.has(T)) assets.set(T, new Promise(resolve => {
      new T.TextureLoader().load('assets/textures/npc/aileen-smile.webp?v=3', tex => {
        tex.colorSpace = T.SRGBColorSpace;
        tex.anisotropy = 4;
        resolve(tex);
      }, undefined, () => { assets.delete(T); resolve(null); });
    }));
    return assets.get(T);
  }
  function sculpt(T) {
    const vertices=[], uvs=[], indices=[], blink=[], smile=[];
    // Extra front columns for the lid edges and lip arc. The back has a separate UV budget.
    const columns=208, rows=208;
    for(let j=0;j<=rows;j++) {
      const v=.5-.5*Math.cos(PI*j/rows);
      const y=mix(top,bottom,v);
      const [left,right,fore,side,back]=section(y);
      for(let i=0;i<=columns;i++) {
        const u=i/columns, f=u-.5;
        const azimuth=PI*(Math.abs(f)<=.375 ? f/.75 : Math.sign(f)*(.5+(Math.abs(f)-.375)*4));
        const s=Math.sin(azimuth), c=Math.cos(azimuth);
        const x=mix(left,right,.5+.5*s);
        const z = c>0 ? side+(fore-side)*c*(1+.27*s*s)+depth(x,y)*c : side+(side-back)*c;
        vertices.push(...position(x,y,z));
        uvs.push(u,1-v);
        if(i && j) {
          const k=j*(columns+1)+i;
          indices.push(k-columns-2,k-1,k, k-columns-2,k,k-columns-1);
        }
        let lid=0, cheek=0, puff=0;
        if(c>0) {
          for(const [cx,cy,w,tilt] of eyes) {
            const t=(x-cx)/w;
            const dy=y-cy-tilt*(x-cx);
            const spread=8+19*Math.sqrt(Math.max(0,1-t*t));
            const a=smooth(1.18,.73,Math.abs(t));
            // Both lid edges converge below the pupil, then relax back to the photographed smile.
            const b=smooth(spread+35,spread,Math.abs(dy));
            lid+=(dy-7)*.965*a*b;
            puff+=a*bell((dy-39)/22);
            cheek+=bell((x-cx)/74)*bell((y-cy-112)/65);
          }
        }
        blink.push(0,lid*unit,0);
        const dx=x-440;
        const corner=c>0 ? bell((Math.abs(dx)-136)/52)*bell((y-782)/54) : 0;
        const mid=c>0 ? bell(dx/101)*bell((y-851)/29) : 0;
        smile.push(Math.sign(dx)*.0019*corner,.0028*corner+.0019*cheek+.0010*puff-.0015*mid,.0017*cheek);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.morphTargetsRelative=true;
    geo.morphAttributes.position=[blink,smile].map((a,i)=>{
      const attr=new T.Float32BufferAttribute(a,3);
      attr.name=i===0?'blink':'smile';
      return attr;
    });
    return geo;
  }
  function oval(T, parent, material, pos, radii) {
    const obj=new T.Mesh(new T.SphereGeometry(1,24,16),material);
    obj.position.set(...pos);
    obj.scale.set(...radii);
    parent.add(obj);
    return obj;
  }
  function spectacles(T, head) {
    const pair=new T.Group();
    pair.name='RoseGoldFrames';
    head.add(pair);
    const rose=new T.MeshStandardMaterial({
      color:0xecada5, roughness:.29, metalness:.38, emissive:0x482322, toneMapped:false
    });
    const trim=new T.MeshStandardMaterial({
      color:0xe6b990, roughness:.24, metalness:.57, emissive:0x3a2018, toneMapped:false
    });
    const pads=new T.MeshStandardMaterial({
      color:0xfbdac3, transparent:true, opacity:.44, depthWrite:false, roughness:.37
    });
    const glass=new T.MeshPhongMaterial({
      color:0xb7daf5, transparent:true, opacity:.035, depthWrite:false,
      specular:0xe5efff, shininess:60, side:T.DoubleSide, toneMapped:false
    });
    const V=(...p)=>new T.Vector3(...p);
    function tube(points,r,mat=trim,loop=false) {
      const path=new T.CatmullRomCurve3(points,loop);
      const mesh=new T.Mesh(new T.TubeGeometry(path,loop?100:26,r,8,loop),mat);
      pair.add(mesh);
      return path;
    }
    function framePoint(x,y) {
      const z=92 - 16*((x-448)/270)**2 - (y-550)*.019;
      return V(...position(x,y,z));
    }
    for(let i=0;i<2;i++) {
      const side=i?1:-1;
      const edge=tube(rims[i].map(p=>framePoint(...p)),.00089,rose,true);
      const lens=edge.getPoints(72);
      const center=framePoint(i?601:301,i?608:581);
      center.z+=.001;
      const indices=[],verts=center.toArray();
      lens.forEach((v,k)=>{verts.push(...v.toArray()); if(k)indices.push(0,k,k+1);});
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      pair.add(new T.Mesh(geo,glass));
      const hinge=framePoint(i?712:181,i?599:554);
      const end=V(...position(i?742:137,i?601:548,75));
      const earY=i?.090:.100;
      tube([hinge,end],.00122);
      tube([end,V(side*.081,earY,.059),V(side*.084,earY+.003,.027),
        V(side*.083,earY,.001),V(side*.079,earY-.015,-.016)],.00096,rose);
      oval(T,pair,trim,end.toArray(),[.00165,.00175,.0016]);
      const padX=i?499:407,padY=i?602:590;
      tube([framePoint(padX,padY-18),V(...position(padX-side*9,padY-12,87)),
        V(...position(padX,padY,83))],.00046);
      const pad=oval(T,pair,pads,position(padX,padY,82),[.0015,.0047,.0022]);
      pad.rotation.z=.36*side;
    }
    tube(bridge.map(([x,y],i)=>V(...position(x,y,92+Math.sin(PI*i/4)*2.6))),.00072);
    return pair;
  }

  // Tied hair, loose strands and the fine hair at the temples share a single buffer.
  function hairAndNeck(T, head) {
    const hair=portraitMaterial(T,{color:0xffffff,vertexColors:true,roughness:.77,side:T.DoubleSide});
    const neck=portraitMaterial(T,{vertexColors:true});
    const nape=new T.Mesh(new T.CylinderGeometry(.040,.048,.115,48,12,true),neck);
    const points=nape.geometry.attributes.position;
    const tones=[];
    const dark=new T.Color(0x754333),sun=new T.Color(0xc98d76);
    for(let i=0;i<points.count;i++) {
      const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
      const f=smooth(.053,-.046,y), base=smooth(-.014,-.057,y);
      const muscle=bell((Math.abs(x)-.027-.23*y)/.006);
      points.setXYZ(i,x*(.94+.27*base*base),y,z*(.97+.09*base)+.002*muscle);
      const strength=clamp(.89*f-.35*base*base+.06*muscle+.17*x/.048);
      const tone=dark.clone().lerp(sun,strength);
      tones.push(tone.r,tone.g,tone.b);
    }
    nape.geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    nape.geometry.computeVertexNormals();
    nape.position.set(0,-.036,-.010);
    nape.scale.z=.94;
    head.add(nape);
    const earSkin=portraitMaterial(T,{vertexColors:true});

    for(const s of [-1,1]){
      const ear=oval(T,head,earSkin,[s*.077,.082-s*.004,-.005],[.010,.024,.012]);
      ear.rotation.z=-s*.21;
      const pos=ear.geometry.attributes.position, colors=[];
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
        const hollow=bell((y-.05)/.68)*bell((z-.03)/.55);
        const helix=bell((Math.hypot(y,z)-.78)/.16);
        const lip=bell((y+.05)/.2)*bell((z-.48)/.21);
        pos.setX(i,x*(1-.57*hollow+.18*helix+.22*lip));
        const c=dark.clone().lerp(sun,clamp(.38-.48*hollow+.28*helix+.22*lip+.08*s));
        colors.push(c.r,c.g,c.b);
      }
      ear.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      ear.geometry.computeVertexNormals();
    }
    const positions=[],indices=[],colors=[];
    let seed=41;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const low=new T.Color(0x100b10), high=new T.Color(0x3b2b29), tint=new T.Color();
    function lock(points, width, depth, fade, hue, sides=6, rows=22) {
      const curve=new T.CatmullRomCurve3(points.map(point=>new T.Vector3(...point)));
      const frames=curve.computeFrenetFrames(rows,false);
      for(let i=0;i<=rows;i++){
        const t=i/rows, center=curve.getPointAt(t);
        const rad=(.24+.76*smooth(0,.25,t))*(1-.996*smooth(fade,1,t));
        for(let k=0;k<=sides;k++){
          const a=2*PI*k/sides;
          const p=center.clone().addScaledVector(frames.normals[i],width*rad*Math.cos(a))
            .addScaledVector(frames.binormals[i],depth*rad*Math.sin(a));
          positions.push(p.x,p.y,p.z);
          const shine=clamp(hue+.095*Math.sin(a*3+t*3)+.065*Math.sin(a*7-t*4));
          tint.copy(low).lerp(high,shine);
          colors.push(tint.r,tint.g,tint.b);
          if(i&&k){
            const q=positions.length/3-1;
            indices.push(q-sides-2,q-sides-1,q,q-sides-2,q,q-1);
          }
        }
      }
    }
    // Back of the cranium converges into a low tie, with separate masses below it.
    for(let j=0;j<34;j++){
      const a=(j/33-.5)*PI, x=Math.sin(a), z=Math.cos(a);
      lock([[x*.061,.215,-.017-z*.055],[x*.092,.153,-.025-z*.093],
        [x*.084,.100,-.026-z*.090],[x*.068,.057,-.038-z*.061],
        [x*.025,.028,-.083-z*.014],[x*.010,.017,-.092]],.009,.009,.64,.05+.13*rnd(),7);
    }
    for(let j=0;j<30;j++){
      const a=j/30*2*PI, x=Math.sin(a),z=Math.cos(a);
      lock([[x*.014,.042,-.086+z*.013],[x*.021,.012,-.090+z*.017],
        [.008+x*.035,-.036,-.105+z*.030],[.015+x*.040,-.105,-.104+z*.025],
        [.026+x*.032,-.174,-.085+z*.018],[.030+x*.031,-.230+rnd()*.066,-.080+z*.030]],
        .009,.010,.47,.09+.19*rnd());
    }
    for(const s of [-1,1]){
      // The swept outer sections cover the temples, with a softer asymmetric silhouette.
      for(let j=0;j<17;j++){
        const f=j/16,d=.004*rnd();
        lock([[s*(.018+.014*f),.242,-.004+.038*f],
          [s*(.065+.003*f),.209,.016+.021*f],
          [s*(.084+.002*f),.165,.019*f+.006],
          [s*(.093+d-.010*f),.126,.013+.017*f],
          [s*(.086-.006*f),.099,-.002+.022*f],
          [s*.074,.089,-.038+.021*f],[s*.037,.042,-.075]],
          .005+d*.47,.005,.50,.066+.21*rnd(),6);
      }
      for(let j=0;j<12;j++){
        const f=j/11;
        lock([[s*.035,.235,.021],[s*.078,.184,.035-.024*f],
          [s*.088,.138,.021-.029*f],[s*.086,.106,.014-.027*f],
          [s*.075,.096,-.023-.015*f],[s*.062,.074,-.054]],.004,.004,.57,.08+.12*rnd());
      }
      // The narrow locks beside the glasses hang independently from the cheeks.
      for(let j=0;j<19;j++){
        const f=rnd(),dy=rnd()*.018;
        const path=[[s*.060,.195,.038],[s*(.087+.006*f),.158,.037],
          [s*(.090+.009*f),.117,.032+.010*f],
          [s*(.087+.010*f),.067,.031+.015*f],
          [s*(.076+.011*f),.038,.035+.014*f],
          [s*(.056+.019*f),-.004+dy,.035+.012*f],
          [s*(.044+.018*f),-.033+dy,.026+.014*f]];
        lock(path,(j<4?.00054:.00015)+rnd()*.00014,.00019,.33,.04+.39*rnd(),4,26);
      }
      for(let j=0;j<20;j++){
        const f=rnd();
        lock([[s*.008,.253,.022],[s*(.028+f*.012),.260-f*.011,.009],
          [s*(.050+.013*f),.238-.014*f,.016],
          [s*(.081+.009*f),.179,.015],[s*(.089+f*.009),.132,.020]],
          .000085+rnd()*.00024,.00015,.29,.035+.23*rnd(),4,16);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const locks=new T.Mesh(geo,hair);
    locks.name='TiedHair';
    head.add(locks);
  }
  const geometryCache=new WeakMap();
  function create(T, fallback) {
    const head=new T.Group();
    head.name='AileenFace';
    head.userData.animateFace=()=>{};
    // Keep a complete NPC available on slow connections, without flashing the
    // procedural head during a normal cached load. Late maps can still take over.
    let original;
    function showFallback() {
      if (original) return;
      original=fallback();
      original.name='FallbackHead';
      head.add(original);
      head.userData.animateFace=original.userData.animateFace;
      head.userData.photoPortrait=false;
      head.dispatchEvent({type:'portraitready'});
    }
    const timer=setTimeout(showFallback,550);
    head.userData.ready=loadTexture(T).then(map=>{
      clearTimeout(timer);
      if (!map) {
        showFallback();
        return false;
      }
      if (original) {
        head.remove(original);
        const disposed=new Set();
        original.traverse(obj=>{
          for (const resource of [obj.geometry,obj.material,obj.material?.bumpMap]) {
            if (resource && !disposed.has(resource)) { resource.dispose(); disposed.add(resource); }
          }
        });
        original=null;
      }
      if(!geometryCache.has(T))geometryCache.set(T,sculpt(T));
      const face=new T.Mesh(geometryCache.get(T),portraitMaterial(T,{map}));
      face.name='ContinuousFace';
      face.castShadow=true;
      head.add(face);
      hairAndNeck(T,head);
      spectacles(T,head);
      head.userData.photoPortrait=true;
      head.userData.animateFace=(elapsed,yaw,reducedMotion,expression=0)=>{
        const time=(elapsed+.36)%4.82;
        face.morphTargetInfluences[0]=reducedMotion?0:smooth(0,.088,time-2.10)*smooth(.23,.088,time-2.10);
        face.morphTargetInfluences[1]=clamp(expression);
      };
      head.dispatchEvent({type:'portraitready'});
      return true;
    });
    return head;
  }
  app.AileenPortrait={create};
})();
