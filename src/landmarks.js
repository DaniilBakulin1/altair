(() => {
  'use strict';
  window.createLandmarks = function createLandmarks(T,scene) {
    // All static parts of an object share one vertex-coloured mesh.
    const material = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    const cache = new Map(), palette = new Map(), motion = [];
    const tau = 2*Math.PI;
    let pos, rgb, face=0;
    function mesh(key,draw) {
      if (!cache.has(key)) {
        pos=[]; rgb=[]; face=0;
        draw();
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
        g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
        g.computeVertexNormals();
        cache.set(key,g);
        pos=rgb=null;
      }
      return new T.Mesh(cache.get(key),material);
    }
    function place(obj,x,y,z,rot=0,s=1) {
      obj.position.set(x,y,z);
      obj.rotation.y=rot;
      obj.scale.setScalar(s);
      scene.add(obj);
      return obj;
    }
    function vertex([x,y,z],col) {
      if (!palette.has(col)) palette.set(col,new T.Color(col));
      const c=palette.get(col);
      rgb.push(c.r,c.g,c.b);
      if (face===1) pos.push(z,y,-x);
      else if (face===2) pos.push(-x,y,-z);
      else if (face===3) pos.push(-z,y,x);
      else pos.push(x,y,z);
    }
    function tri(a,b,c,k) {vertex(a,k);vertex(b,k);vertex(c,k)}
    function quad(a,b,c,d,k) {tri(a,b,c,k);tri(a,c,d,k)}
    function beam(p,q,w,d,k) {
      // The rectangular cross section is perpendicular to the beam.
      const dir = new T.Vector3().fromArray(q).sub(new T.Vector3().fromArray(p)).normalize();
      const u = new T.Vector3(dir.z,0,-dir.x);
      if (!u.lengthSq()) u.x=1;
      u.normalize().multiplyScalar(w/2);
      const v = new T.Vector3().crossVectors(u,dir).normalize().multiplyScalar(d/2);
      function end(r) {
        const pt=(a,b)=>[r[0]+a*u.x+b*v.x,r[1]+b*v.y,r[2]+a*u.z+b*v.z];
        return [pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1)];
      }
      const a=end(p), b=end(q);
      quad(a[0],a[1],a[2],a[3],k);
      quad(b[3],b[2],b[1],b[0],k);
      for(let i=0;i<4;i++){const j=(i+1)%4; quad(a[i],b[i],b[j],a[j],k)}
    }
    function box(x,y,z,w,h,d,k) {beam([x,y-h/2,z],[x,y+h/2,z],w,d,k)}
    function taper(x,y,z,a,b,h,n,k) {
      const pt=(i,r,v)=>[x+r*Math.cos(i*tau/n),y+v,z+r*Math.sin(i*tau/n)];
      for(let i=0;i<n;i++) {
        const p=pt(i,a,0),q=pt(i,b,h),r=pt(i+1,b,h),s=pt(i+1,a,0);
        quad(p,q,r,s,k);
        tri([x,y+h,z],r,q,k);
        tri([x,y,z],p,s,k);
      }
    }

    const dark=0x422f2b, wood=0x875338, sunWood=0xb87240, metal=0x344351;
    const cream=0xffebc1, roof=0xe45125, ridge=0xff793b, slate=0x6a7074;
    function glass(x,y,z,w,h) {
      // Sky glint above the dark treeline in the window.
      const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2;
      quad([l,b,z],[r,b,z],[r,t,z],[l,t,z],0x143246);
      quad([l,y-h*.09,z+.006],[r,y+h*.14,z+.006],[r,t,z+.006],[l,t,z+.006],0x315977);
    }
    function lookout() {
      const span=y=>2.03-.055*y;
      for(const s of [-1,1]) for(const t of [-1,1]) {
        box(s*2.03,-.08,t*2.03,.61,.92,.61,slate);
        box(s*2,.46,t*2,.35,.27,.35,metal);
        beam([s*2.03,.55,t*2.03],[s*1.53,9,t*1.53],.285,.285,wood);
        beam([s*1.6,7.36,t*1.6],[s*2.51,8.94,t*2.51],.17,.17,wood);
      }
      for(face=0;face<4;face++){
        for(let i=0;i<3;i++) {
          const y=.67+2.75*i,a=span(y),b=span(y+2.75);
          box(0,y,a,2*a+.21,.21,.23,dark);
          for(const s of [-1,1])
            beam([-s*(a-.04),y+.07,a+s*.062],[s*(b-.04),y+2.72,b+s*.062],.13,.174,s>0?sunWood:wood);
        }
        box(0,8.81,1.58,4.78,.31,.23,dark);
        // Open gallery and guard rails, leaving a gap at the top stair.
        const end=face===1?1.31:2.55, start=-2.55;
        for(const y of [9.58,10.06])
          box((start+end)/2,y,2.55,end-start,.093,.092,y>10?cream:wood);
        for(let i=0;i<=(face===1?4:5);i++)
          box(start+i*(end-start)/(face===1?4:5),9.62,2.55,.09,.91,.09,wood);

        box(0,9.78,1.845,3.7,1.08,.14,sunWood);
        box(0,10.27,1.91,3.84,.13,.17,cream);
        glass(0,10.98,1.863,3.64,1.36);
        for(let i=-2;i<=2;i++) box(i*.906,10.99,1.89,.1,1.46,.103,cream);
        box(0,11.7,1.875,3.88,.18,.18,cream);
        box(0,11.84,2.21,4.53,.14,.14,dark);
        tri([-2.36,11.91,2.36],[2.36,11.91,2.36],[0,13.16,0],roof);
        beam([-2.36,11.91,2.36],[0,13.16,0],.075,.07,ridge);
      }
      face=0;
      box(0,9.05,0,5.32,.27,5.32,wood);
      box(0,11.79,0,4.44,.15,4.44,wood);
      box(1.34,10.33,1.97,.75,2.27,.12,dark);
      glass(1.34,10.97,2.04,.59,1.19);
      // Three flights of alternating stairs on the east side.
      for(let i=0;i<3;i++) {
        const s=i%2===0?1:-1,y=3.06*i;
        const x=2.61-i*.125;
        box(x,y-.05,s*2.06,1.08,.17,.76,wood);
        for(const dx of [-.365,.365])
          beam([x+dx,y-.08,s*1.73],[x+dx,y+2.98,-s*1.73],.103,.18,dark);
        for(let j=0;j<15;j++){
          const z=s*(1.73-3.46*(j+.5)/15),h=y+3.06*(j+1)/15;
          box(x,h,z,.88,.083,.25,sunWood);
          if(j%5===0) box(x+.43,h+.36,z,.059,.79,.069,dark);
        }
        beam([x+.43,y+.89,s*1.73],[x+.43,y+3.95,-s*1.73],.074,.089,wood);
      }
      taper(-1.26,12.08,.25,.055,.033,2.41,7,metal);
      box(-1.26,14.18,.25,.69,.041,.045,metal);
      box(-1.26,14.51,.25,.105,.15,.105,roof);
    }

    function chalet() {
      box(0,-.08,0,4.76,.81,5.83,slate);
      box(0,1.41,0,4.6,2.22,5.65,wood);
      for(face=0;face<4;face++){
        const w=face%2?5.65:4.6,z=face%2?2.3:2.825;
        for(let i=0;i<9;i++)
          box(0,.45+i*.236,z,w+.29,.209,.118,i%2?0xa66034:sunWood);
        for(const s of [-1,1]){
          const x=s*(face%2?1.36:1.425),ww=face%2?1.42:1.03;
          box(x,1.55,z+.086,ww+.2,1.24,.088,cream);
          glass(x,1.55,z+.14,ww,1.06);
          box(x,1.55,z+.153,.054,1.1,.04,cream);
          box(x,1.72,z+.153,ww,.056,.04,cream);
          box(x,.934,z+.146,ww+.31,.09,.22,dark);
        }
        if(!(face%2)) {
          tri([-2.3,2.48,z],[2.3,2.48,z],[0,3.92,z],wood);
          box(0,2.99,z+.03,.75,.534,.1,cream);
          glass(0,2.99,z+.091,.61,.42);
          for(const s of [-1,1])
            beam([0,4,z+.274],[s*2.69,2.36,z+.274],.18,.15,cream);
        }
      }
      face=0;
      box(0,1.32,2.92,1.065,2.08,.14,dark);
      box(0,1.3,3,.872,1.95,.067,0x34615a);
      glass(0,1.769,3.04,.607,.631);
      box(.315,1.2,3.071,.078,.096,.071,cream);
      box(0,.23,3.227,1.54,.21,.53,wood);
      box(0,.027,3.672,1.82,.199,.39,slate);
      for(const s of [-1,1]){
        beam([0,4.01,0],[s*2.72,2.35,0],6.34,.173,roof);
        box(s*2.7,2.31,0,.1,.158,6.35,dark);
        for(let j=-3;j<=3;j++)
          beam([0,4.115,j*.909],[s*2.69,2.48,j*.909],.046,.048,0xc84120);
      }
      box(0,4.079,0,.21,.15,6.42,ridge);
      box(1.38,3.61,-1.22,.55,1.46,.614,0x994833);
      box(1.38,4.365,-1.22,.68,.131,.72,cream);
      box(1.38,4.48,-1.22,.54,.103,.58,metal);
    }

    function envelope(color) {
      // Twelve sewn gores. The outer arc of each panel swells past the seam.
      const profile=[
        [.81,2.06],[.87,2.51],[1.44,3.54],[2.67,4.97],[3.75,6.35],
        [4.34,7.65],[4.5,8.85],[4.31,9.98],[3.76,11.12],
        [2.91,12.06],[1.75,12.74],[.8,13.01]
      ];
      const cloth=[new T.Color(color),new T.Color(0xffefcf)];
      const shaded=cloth.map(c=>c.clone().multiplyScalar(.85));
      const hem=new T.Color(color).multiplyScalar(.61);
      function pt(i,j) {
        const a=tau*i/36, [r,y]=profile[j], rr=i%3?r:r*.953;
        return [rr*Math.cos(a),y,rr*Math.sin(a)];
      }
      for(let i=0;i<36;i++){
        const idx=Math.floor(i/3)%2;
        for(let j=0;j<profile.length-1;j++){
          const tint=j===0?hem:j===10?color:i%3===1?cloth[idx]:shaded[idx];
          quad(pt(i,j),pt(i,j+1),pt(i+1,j+1),pt(i+1,j),tint);
        }
        tri(pt(i,11),[0,13.13,0],pt(i+1,11),hem);
        tri(pt(i+1,0),[0,2.06,0],pt(i,0),dark);
      }
      box(0,.388,0,1.21,.776,1.21,0xc17b35);
      box(0,.755,0,1.33,.16,1.33,dark);
      box(0,.066,0,1.236,.13,1.236,wood);
      box(0,1.14,0,.49,.28,.49,metal);
      taper(0,1.27,0,.122,.203,.773,7,0xffbc41);
      for(const s of [-1,1]) for(const t of [-1,1]){
        beam([s*.58,.792,t*.58],[s*.549,2.17,t*.549],.051,.051,metal);
        box(s*.586,.39,t*.586,.084,.712,.084,dark);
      }
    }
    const white=0xf9fcff;
    function shaft() {
      taper(0,-.7,0,1.03,.96,1.09,14,slate);
      taper(0,.36,0,.689,.292,23.64,14,white);
      taper(0,.4,0,.7,.681,1.25,14,0x829ba6);
      box(0,24,-.26,1.06,1.062,2.45,white);
      box(0,24.02,-1.511,.862,.68,.118,metal);
      box(0,24.563,-1.074,.167,.195,.189,roof);
    }
    function blades() {
      // Swept blade planforms with a distinct safety stripe at the tip.
      const shape=[[.42,-.106,.102],[1.74,-.47,.236],[7.89,-.061,.226],[8.95,.061,.274],[10,.179,.291]];
      for(let n=0;n<3;n++) {
        const a=n*tau/3,c=Math.cos(a),s=Math.sin(a);
        const point=(i,j,z)=>[shape[i][j]*c-shape[i][0]*s,shape[i][j]*s+shape[i][0]*c,z];
        for(let i=0;i<shape.length-1;i++){
          const k=i===2?0xf24123:white;
          for(const d of [-.058,.058])
            quad(point(i,1,d),point(i,2,d),point(i+1,2,d),point(i+1,1,d),k);
          for(const j of [1,2])
            quad(point(i,j,.058),point(i+1,j,.058),point(i+1,j,-.058),point(i,j,-.058),k);
        }
        quad(point(4,1,-.058),point(4,2,-.058),point(4,2,.058),point(4,1,.058),white);
      }
      for(let i=0;i<12;i++){
        const pt=(j,r,z)=>[r*Math.cos(tau*j/12),r*Math.sin(tau*j/12),z];
        quad(pt(i,.57,-.255),pt(i+1,.57,-.255),pt(i+1,.57,.181),pt(i,.57,.181),white);
        tri(pt(i,.57,.181),pt(i+1,.57,.181),[0,0,.737],white);
        tri(pt(i+1,.57,-.255),pt(i,.57,-.255),[0,0,-.255],white);
      }
    }

    return {
      tower(x,y,z,rot,s) {return place(mesh('tower',lookout),x,y,z,rot,s)},
      cabin(x,y,z,rot,s) {return place(mesh('cabin',chalet),x,y,z,rot,s)},
      balloon(x,y,z,rot=0,s=1,color=0xff4a17) {
        const tint=new T.Color(color);
        const obj=place(mesh('balloon'+tint.getHex(),()=>envelope(tint)),x,y,z,rot,s);
        const phase=x*.37+z*.213;
        motion.push(t=>{
          obj.position.y=y+s*(.57*Math.sin(t*.23+phase)+.12*Math.sin(t*.46+phase));
          obj.rotation.y=rot+.11*Math.sin(t*.17+phase);
        });
        return obj;
      },
      turbine(x,y,z,rot=0,s=1) {
        const obj=place(mesh('shaft',shaft),x,y,z,rot,s);
        const rotor=mesh('blades',blades);
        rotor.position.set(0,24,1.17);
        obj.add(rotor);
        const phase=x*.45-z*.19,speed=.48+.056*Math.sin(phase);
        motion.push(t=>{rotor.rotation.z=phase-t*speed});
        return obj;
      },
      update(time) {for(const move of motion) move(time)}
    };
  };
})();
