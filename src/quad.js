/* Altair X4. Metres, +Y up, -Z forward. */
(() => {
  'use strict';
  window.createQuad = function createQuad(T) {
    const model = new T.Group();
    model.name = 'Altair X4';
    const hull = {p: [], c: []}, lights = {p: [], c: []}, rotors = [];
    const colors = new Map(), tau = Math.PI * 2;
    const white = 0xf6f7f5, silver = 0xc3d0db, gray = 0x7d919e,
          gunmetal = 0x445260, graphite = 0x252e3a, black = 0x111823,
          rubber = 0x080f19, lime = 0xc3ff30, lit = 0xceff40;
    function rgb(hex) {
      if (!colors.has(hex)) colors.set(hex, new T.Color(hex).toArray());
      return colors.get(hex);
    }
    function face(buf, color, ...points) {
      const col = rgb(color);
      for (let i=1; i<points.length-1; i++) {
        buf.p.push(...points[0], ...points[i], ...points[i+1]);
        buf.c.push(...col, ...col, ...col);
      }
    }
    function mesh(buf, mat, alpha=false) {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(buf.p,3));
      geo.setAttribute('color', new T.Float32BufferAttribute(buf.c,alpha ? 4 : 3));
      if (!alpha) geo.computeVertexNormals();
      return new T.Mesh(geo,mat);
    }
    // Closed meshes assembled from successive octagonal or round cross sections.
    // The local Z axis runs along the part, from its first section to its last.
    const xyz = (x,y,z) => [x,y,z];
    const up = (cx,cz) => (x,y,z) => [cx+x,z,cz-y];
    const forward = (cx,cy) => (x,y,z) => [cx-x,cy+y,-z];
    function loft(rings, buf=hull) {
      const last = rings.length-1;
      face(buf,rings[0].color,...rings[0].points.slice().reverse());
      for (let j=0; j<last; j++) {
        const a = rings[j].points, b = rings[j+1].points;
        for (let k=0; k<a.length; k++) {
          const n=(k+1)%a.length;
          face(buf,rings[j].color,a[k],a[n],b[n],b[k]);
        }
      }
      face(buf,rings[last].color,...rings[last].points);
    }
    // Each row is [z, half-width, lower edge, upper edge, chamfer, colour].
    function shell(rows, frame=xyz, buf=hull) {
      loft(rows.map(([z,w,l,h,r,color]) => {
        const p = (x,y)=>frame(x,y,z);
        const c = Math.min(r, w*.95, (h-l)*.49);
        return {color,points:[p(c-w,l),p(w-c,l),p(w,l+c),p(w,h-c),
          p(w-c,h),p(c-w,h),p(-w,h-c),p(-w,l+c)]};
      }),buf);
    }
    function lathe(rows, frame, segments=16, buf=hull) {
      loft(rows.map(([z,r,color]) => ({color,points:Array.from({length:segments},
        (_,k)=>frame(r*Math.cos(k*tau/segments),r*Math.sin(k*tau/segments),z))})),buf);
    }
    function block(x,y,z,w,h,d,c,bevel=.004,buf=hull) {
      shell([[-d/2,w/2,-h/2,h/2,bevel,c],[d/2,w/2,-h/2,h/2,bevel,c]],
        (a,b,f)=>[x+a,y+b,z+f],buf);
    }

    // Magnesium chassis and the split moulded fairing.
    shell([[-.59,.188,-.04,.066,.029,graphite],[-.493,.303,-.125,.11,.06,graphite],
      [-.23,.352,-.158,.122,.075,gunmetal],[.228,.34,-.16,.114,.064,graphite],
      [.461,.32,-.137,.088,.048,black],[.535,.248,-.095,.071,.034,rubber]]);
    shell([[-.42,.235,-.123,-.033,.025,black],[-.28,.268,-.183,-.038,.052,graphite],
      [.25,.26,-.175,-.059,.035,black],[.419,.196,-.138,-.061,.026,black]]);
    shell([[-.604,.179,.027,.093,.028,silver],[-.509,.285,.044,.154,.043,white],
      [-.3,.353,.054,.213,.069,white],[-.237,.356,.049,.223,.071,white]]);
    shell([[-.226,.355,.047,.224,.069,white],[.112,.355,.043,.249,.077,white],
      [.342,.344,.026,.228,.078,white],[.469,.321,.015,.187,.063,silver],
      [.546,.267,.013,.141,.04,white]]);
    // The battery lock and two raised shoulders of the upper cover.
    const top = (x,y,z)=>[x,y+.239-.088*(z-.23),z];
    shell([[.103,.1,-.008,.004,.004,silver],[.159,.115,-.009,.014,.006,graphite],
      [.294,.115,-.007,.014,.006,graphite],[.333,.093,-.012,.003,.004,gray]],top);
    for(let i=0;i<4;i++) {
      const z=.173+i*.031;
      shell([[z,.063,.014,.019,.002,gunmetal],[z+.011,.063,.014,.019,.002,gunmetal]],top);
    }
    for (const s of [-1,1]) {
      shell([[-.445,.029,-.05,.011,.014,white],[-.25,.056,-.03,.026,.016,white],
        [.1,.059,-.02,.024,.016,white],[.336,.048,-.027,.007,.012,white]],
        (x,y,z)=>[s*(.202+.025*z)+x,y+(z<.1 ? .241+.11*z : .261-.091*z),z]);
      for (let i=0; i<5; i++) {
        const z= -.125 + i*.047;
        block(s*.352,.002,z,.017,.041,.025,black);
      }
      // Marker at each shoulder, visible from high camera angles.
      shell([[.321,.037,-.008,.004,.003,lime],[.439,.031,-.01,.003,.003,lime]],
        (x,y,z)=>[s*.184+x,y+.235-.325*(z-.321),z]);
    }
    // Wide, deeply inset rear signal panel with milled cooling fins.
    shell([[.479,.278,-.107,.11,.038,graphite],[.544,.264,-.098,.114,.031,gunmetal],
      [.563,.244,-.092,.101,.027,black],[.572,.219,-.08,.085,.023,rubber]]);
    block(0,.036,.574,.406,.062,.007,0x405121,.016);
    block(0,.037,.578,.378,.037,.005,lit,.014,lights);
    block(0,.04,.581,.348,.013,.003,0xf0ffb3,.005,lights);
    for (let i=-5; i<=5; i++) block(i*.031,-.036,.574,.013,.039,.006,graphite,.003);
    for (const s of [-1,1]) {
      block(s*.192,-.036,.574,.022,.021,.007,gunmetal,.007);
      block(s*.192,-.036,.579,.009,.009,.004,black,.003);
    }

    // Stabilised front camera, lens, and paired obstacle sensors.
    block(0,-.153,-.471,.202,.144,.158,graphite,.04);
    shell([[.411,.122,-.259,-.1,.035,gunmetal],[.584,.121,-.255,-.099,.034,black],
      [.607,.094,-.25,-.11,.03,graphite]],(x,y,z)=>[-x,y,-z]);
    lathe([[.594,.082,gunmetal],[.622,.082,silver],[.628,.077,black],[.652,.074,graphite],
      [.661,.068,black],[.665,.056,0x1e455d],[.67,.04,0x0b1c34]],forward(0,-.18),24);
    for (const s of [-1,1]) {
      lathe([[.57,.046,black],[.606,.046,gray],[.61,.036,black],[.613,.03,0x172736]],
        forward(s*.118,.008),12);
    }

    // Splayed struts with graphite skid rails and rubber soles.
    for(const s of [-1,1]) {
      for (const side of [-1,1]) {
        const leg = (x,y,h)=>[s*(.252-h*.62)+x,h,side*(.21-h*.34)-y];
        shell([[-.389,.03,-.033,.034,.01,graphite],[-.309,.031,-.047,.048,.012,gunmetal],
          [-.134,.043,-.063,.068,.015,graphite],[-.048,.053,-.067,.073,.017,graphite]],leg);
        shell([[-.304,.034,-.047,.05,.01,silver],[-.259,.037,-.053,.055,.013,white],
          [-.143,.047,-.067,.071,.02,white]],leg);
        block(s*.488,-.407,side*.327,.074,.026,.124,rubber,.009);
      }
      shell([[-.458,.032,-.367,-.341,.01,gunmetal],[-.387,.04,-.399,-.349,.014,graphite],
        [.377,.04,-.399,-.349,.014,gunmetal],[.461,.032,-.376,-.344,.011,graphite]],
        (x,y,z)=>[s*.488+x,y,z]);
    }

    const bladeMat = new T.MeshBasicMaterial({vertexColors:true,transparent:true,
      depthWrite:false,side:T.DoubleSide});
    bladeMat.forceSinglePass = true;
    const trailMat = bladeMat.clone();
    const rotorParts = new Map();
    function makeRotor(sign) {
      if (rotorParts.has(sign)) return rotorParts.get(sign);
      const blade={p:[],c:[]}, trail={p:[],c:[]};
      // Transparent sectors following each blade mimic its swept exposure.
      function arc(r1,r2,a1,a2,alpha1,alpha2,color) {
        const samples = Math.ceil((a2-a1)*24);
        const p=(r,a)=>[r*Math.cos(a),0,sign*r*Math.sin(a)];
        const c=rgb(color);
        for(let i=0;i<samples;i++) {
          const a=a1+(a2-a1)*i/samples, b=a1+(a2-a1)*(i+1)/samples;
          const v=alpha1+(alpha2-alpha1)*i/samples, w=alpha1+(alpha2-alpha1)*(i+1)/samples;
          trail.p.push(...p(r1,a),...p(r2,a),...p(r2,b),...p(r1,a),...p(r2,b),...p(r1,b));
          trail.c.push(...c,v,...c,v,...c,w,...c,v,...c,w,...c,w);
        }
      }
      arc(.063,.469,0,tau,.132,.132,0x192331);
      arc(.464,.475,0,tau,.29,.29,0x1f2c39);
      arc(.422,.431,0,tau,.19,.19,0xe2edec);
      for(const q of [-1,1]) {
        const p=(x,z)=>[q*x,.001,q*sign*z];
        const strips=[[.022,-.021,.024],[.137,-.04,.044],[.33,-.027,.053],
          [.411,-.014,.054],[.428,-.012,.053],[.458,-.007,.048],[.473,.002,.033]];
        for(let i=1;i<strips.length;i++) {
          const [a,b,c]=strips[i-1],[x,y,z]=strips[i];
          face(blade,i===4 ? silver : i===6 ? lime : rubber,p(a,b),p(a,c),p(x,z),p(x,y));
        }
        const start=q===1 ? .052 : Math.PI+.052;
        arc(.068,.467,start,start+1.24,.42,0,0x111926);
        arc(.068,.467,start-.25,start,0,.26,0x121c25);
        arc(.415,.425,start,start+.97,.43,0,silver);
        arc(.461,.474,start,start+.71,.39,0,lime);
      }
      const parts = [mesh(blade,bladeMat),mesh(trail,trailMat,true)];
      rotorParts.set(sign,parts);
      return parts;
    }

    for (const s of [-1,1]) for (const side of [-1,1]) {
      const rear = side===1;
      const x = s*(rear ? .883 : .933), z = rear ? .66 : -.71;
      const h = rear ? .099 : .158;
      const ox=.226*s, oz=side*.16;
      const len=Math.hypot(x-ox,z-oz), dx=(x-ox)/len, dz=(z-oz)/len;
      const arm=(a,b,t)=>[ox+dx*t+dz*a,b-.014+(h-.024)*t/len,oz+dz*t-dx*a];
      shell([[0,.126,-.081,.061,.033,graphite],[.22,.114,-.065,.057,.029,gunmetal],
        [len-.171,.075,-.059,.04,.018,graphite],[len,.089,-.051,.045,.02,black]],arm);
      shell([[.057,.128,-.015,.083,.037,silver],[.21,.117,-.026,.092,.032,white],
        [len-.207,.086,-.023,.074,.024,white],[len-.169,.085,-.027,.066,.021,silver]],arm);
      shell([[len-.158,.085,-.047,.063,.017,lime],[len-.119,.085,-.047,.063,.017,lime]],arm);
      shell([[len-.109,.091,-.064,.061,.017,graphite],[len-.045,.105,-.061,.065,.028,graphite]],arm);
      // Machined motor pods with recessed navigation lights and locking caps.
      const hub=up(x,z);
      lathe([[h-.166,.062,black],[h-.141,.095,gunmetal],[h-.115,.105,graphite],
        [h-.073,.107,black],[h-.06,.123,graphite],[h-.016,.122,white],
        [h+.012,.117,silver],[h+.024,.106,black],[h+.04,.099,gunmetal],
        [h+.078,.095,graphite],[h+.089,.086,black],[h+.095,.049,black],
        [h+.114,.047,graphite],[h+.135,.041,gunmetal],[h+.15,.032,silver]],hub,20);
      lathe([[h-.131,.102,lit],[h-.099,.109,lit]],hub,20,lights);
      lathe([[h+.049,.099,black],[h+.057,.099,black]],hub,20);
      const direction=s*side;
      const disk = new T.Group();
      disk.position.set(x,h+.114,z);
      disk.rotation.y=rear ? .15*s : -.51*s;
      const [blade,trail] = makeRotor(direction);
      disk.add(blade.clone(),trail.clone());
      model.add(disk);
      rotors.push({disk,direction,frequency:18.7+(rear ? 1.6 : 0)+(s*.27)});
    }

    const shellMesh=mesh(hull,new T.MeshStandardMaterial({vertexColors:true,
      roughness:.56,metalness:.073}));
    const indicators=mesh(lights,new T.MeshBasicMaterial({vertexColors:true}));
    shellMesh.name='Airframe';
    indicators.name='Navigation lights';
    model.add(shellMesh,indicators);
    function spin(dt,power,time) {
      const rpm = Math.max(0,power);
      const blur = Math.min(1,rpm*1.6);
      bladeMat.opacity=1-.52*blur;
      trailMat.opacity=blur;
      for(const {disk,direction,frequency} of rotors) {
        disk.rotation.y += direction*frequency*dt*rpm;
        disk.children[1].visible=blur>0;
      }
    }
    spin(0,1,0);
    return {model,spin};
  };
})();
