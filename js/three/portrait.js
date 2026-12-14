// Portrait landmarks in source pixels. Two coincident lip edges part with the mandible.
window.HogwartsApp.buildPortrait = function(T, head, hair, cavity, enamel) {
  const map = new T.TextureLoader().load('./assets/models/portrait.jpg');
  map.colorSpace = T.SRGBColorSpace;
  const skin = new T.MeshStandardMaterial({map, color:0x666062, roughness:1,metalness:.15, side:T.DoubleSide});
  const gauss = x => Math.exp(-x*x);
  const jawPivot = new T.Group(), hairSwayGroup = new T.Group();
  head.add(jawPivot,hairSwayGroup);
  jawPivot.position.set(0,.09,.02);
  function oval(parent,mat,x,y,z,a,b,c) {
    const obj = new T.Mesh(new T.SphereGeometry(1,24,16),mat);
    obj.position.set(x,y,z); obj.scale.set(a,b,c);parent.add(obj);return obj;
  }
  oval(head,hair,0,.136,-.03,.112,.139,.11);
  oval(head,hair,0,.078,-.072,.117,.145,.083);
  cavity = new T.MeshBasicMaterial({color:0x30161a,side:T.DoubleSide});
  const teeth = oval(head,new T.MeshBasicMaterial({color:0xb39883}),0,.056,.119,.016,.0015,.002);
  const verts=[],uv=[],indices=[], channels=['jaw','lipPucker','lipSpread','lipPress','brow','blink','gazeX','gazeY'];
  const shapes=channels.map(()=>[]);
  const N=64;
  for(let j=0;j<=73;j++){
    const v=j<=54?10+j*3:172+(j-55)*3;
    for(let i=0;i<=N;i++){
      const u=i/N*2-1, x=u*.099*Math.sqrt(Math.max(.04,1-Math.pow(Math.max(0,v-144)/86,2)));
      const a=Math.abs(x), eye=gauss((a-.038)/.022), lip=gauss(x/.031);
      const y=(223-v)*.00114 + .002*lip;
      const aperture=Math.max(0,1-(x/.033)**2);
      const chin=gauss(x/.052)*Math.min(1,(v-172)/30);
      const z=.012+.092*Math.sqrt(1-u*u)*Math.sqrt(Math.max(.17,1-((v-114)/128)**2))
        +.014*eye*gauss((v-77)/12)-.009*eye*gauss((v-95)/10)
        +.011*eye*gauss((v-121)/19)+.032*gauss(x/.014)*gauss((v-116)/34)
        +.022*gauss(x/.021)*gauss((v-136)/10)+.024*gauss(x/.049)*gauss((v-172)/24)
        +.034*gauss(x/.054)*gauss((v-206)/19);
      verts.push(x,y,z);
      const px=189+u*(u<0?79:64)+8*gauss(x/.023)*gauss((v-132)/29);
      uv.push(px/376,1-v/360);
      const m=lip*gauss((v-172)/21), e=eye*gauss((v-94)/6);
      shapes[0].push(0,j>54?-.017*aperture-.011*chin:.002*aperture*gauss((v-172)/14),j>54?-.005*chin:0);
      shapes[1].push(-x*.52*m,0,.006*m);
      shapes[2].push(x*.32*m,0,0);
      shapes[3].push(-x*.1*m,(v-172)*.00042*m,-.002*m);
      shapes[4].push(-x*.06*eye*gauss((v-76)/10),-.006*eye*gauss((v-76)/10),0);
      shapes[5].push(0,(v-94)*.00112*eye*gauss((v-94)/10),0);
      shapes[6].push(.012*e,0,0); shapes[7].push(0,-.009*e,0);
      const k=j*(N+1)+i;
      if(i&&j&&j!==55) indices.push(k-N-2,k-1,k,k-N-2,k,k-N-1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  // Bridge both moving lip edges so the cheeks stay sealed at every angle.
  const start=indices.length;
  for(let i=1;i<=N;i++){
    const k=55*(N+1)+i;
    indices.push(k-N-2,k-1,k,k-N-2,k,k-N-1);
  }
  geo.addGroup(0,start,0);geo.addGroup(start,indices.length-start,1);
  geo.setIndex(indices);geo.computeVertexNormals();
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=shapes.map((data,i)=>{
    const attr=new T.Float32BufferAttribute(data,3);attr.name=channels[i];return attr;
  });
  const face=new T.Mesh(geo,[skin,cavity]);face.name='Severus';head.add(face);
  // Swept locks from the parting to the collar.
  const locks=new T.MeshLambertMaterial({color:0x1c1a23,vertexColors:true});
  for(const s of [-1,1]){
    oval(hairSwayGroup,hair,s*.095,.115,-.032,.034,.135,.09);
    for(let i=0;i<13;i++){
      const f=i/12;
      const path=new T.CatmullRomCurve3([
        new T.Vector3(-.012,.258,.062-f*.11),
        new T.Vector3(s*(.061+.028*f),.237,.073-f*.126),
        new T.Vector3(s*(.079+.069*f),.147,.076-f*.154),
        new T.Vector3(s*(.092+.055*f),.062,.078-f*.167),
        new T.Vector3(s*(.073+.053*f),.002+.018*Math.sin(i*4),.045-f*.131)
      ]);
      const lock=new T.TubeGeometry(path,24,.013+.003*Math.sin(i),10,false);
      const pos=lock.attributes.position, shades=[];
      for(let k=0;k<pos.count;k++){
        const t=Math.floor(k/11)/24, center=path.getPointAt(t);
        const r=1-.94*t**6;
        pos.setXYZ(k,center.x+(pos.getX(k)-center.x)*r,center.y+(pos.getY(k)-center.y)*r,center.z+(pos.getZ(k)-center.z)*r);
        const l=.42+.23*Math.cos((k%11)*Math.PI+i)+.22*Math.sin(i*6.7);
        shades.push(l,l,l);
      }
      lock.setAttribute('color',new T.Float32BufferAttribute(shades,3));
      hairSwayGroup.add(new T.Mesh(lock,locks));
    }
  }
  function applyFace(p){
    channels.forEach((key,i)=>face.morphTargetInfluences[i]=p[key]||0);
    const open=p.jaw||0;
    jawPivot.rotation.x=.18*open;
    teeth.visible=open>.42;
    teeth.position.set(0,.058,.119+.006*(p.lipPucker||0));
    teeth.scale.x=.013*(1-.4*(p.lipPucker||0));
    hairSwayGroup.rotation.z=p.hairSwayZ||0;
    hairSwayGroup.rotation.x=p.hairSwayX||0;
  }
  return {applyFace,jawPivot,hairSwayGroup};
};
