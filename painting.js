/* Solmara's stage. All distances below are CSS pixels, time is in seconds. */
const art = (() => {
  const canvas = document.querySelector('#paint');
  const layer = () => document.createElement('canvas').getContext('2d');
  const screen = canvas.getContext('2d',{alpha:false}), buffer = layer(), mask = layer();
  let c = screen, w, h, px, vertical, unit, t, mx, my, spin, flip, reduced;
  const tau = 2 * Math.PI, {sin,cos,pow,min,max,abs} = Math;
  const clamp = x => max(0,min(1,x));
  function smooth(a,b,x){
    const f = clamp((x-a)/(b-a));
    return f*f*(3-2*f);
  }
  const img = {};
  const ready = Promise.all(['sea','muse','helios','cloud','hands','night','sail'].map(key=>{
    const element = img[key] = new Image();
    element.src = key+'.webp';
    return element.decode();
  }));
  // Stable samples avoid random sparkle and re-seeding when the view is resized.
  let seed = 83;
  function rand(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const dust=Array.from({length:450},()=>[rand(),rand(),rand(),rand()]);
  const grain=layer();
  grain.canvas.width=grain.canvas.height=160;
  const noise=grain.createImageData(160,160);
  for(let i=0;i<noise.data.length;i+=4){
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=rand()*255;
    noise.data[i+3]=255;
  }
  grain.putImageData(noise,0,0);
  document.querySelector('#grain').style.backgroundImage='url('+grain.canvas.toDataURL()+')';
  let maskPixels, thresholds;
  function resize(){
    w=canvas.clientWidth; h=canvas.clientHeight; vertical=w<=h;
    unit=min(w,h);
    px=min(2, devicePixelRatio||1, Math.sqrt(3400000/(w*h)));
    for(const ctx of [screen,buffer]){
      ctx.canvas.width=Math.round(w*px);ctx.canvas.height=Math.round(h*px);
      ctx.setTransform(px,0,0,px,0,0);
    }
    mask.canvas.width=Math.ceil(w/2);mask.canvas.height=Math.ceil(h/2);
    maskPixels=mask.createImageData(mask.canvas.width,mask.canvas.height);
    thresholds=null;
  }
  // Build the four grainy travelling edges once per transition. Composite
  // in a separate layer so the ink can expose only part of the next painting.
  function seedWipe(index){
    const {width:W,height:H}=mask.canvas;
    const data=new Float32Array(W*H);
    for(let y=0,k=0;y<H;y++){
      for(let x=0;x<W;x++,k++){
        let u=x/W, v=y/H, value;
        if(index===0){
          value=Math.hypot(u-.5,(v-.38)*.8)*1.3;
        }else if(index===1){
          value=abs(u-.5)*1.76+abs(v-.5)*.19;
        }else if(index===2){
          value=Math.hypot((u-(vertical?.5:.32))*.96,v-(vertical?.64:.50))*1.08;
        }else{
          value=v*.92+.08*cos(5*u);
        }
        data[k]=(value+.019*sin(u*25+v*9)+.01*sin(47*v-17*u)+.09*(rand()+rand()-1)+.12)/1.27;
      }
    }
    thresholds={data,index};
  }
  function wipe(index,f){
    if(thresholds?.index!==index)seedWipe(index);
    const a=maskPixels.data, field=thresholds.data;
    for(let i=0;i<field.length;i++){
      a[i*4+3]=(f*1.12-.02-field[i])*4000;
    }
    mask.putImageData(maskPixels,0,0);
    buffer.globalCompositeOperation='destination-in';
    buffer.drawImage(mask.canvas,0,0,w,h);
    buffer.globalCompositeOperation='source-over';
    screen.drawImage(buffer.canvas,0,0,w,h);
  }
  function spot(id,x,y,size){
    const el=document.getElementById(id);
    Object.assign(el.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px'});
  }
  function fill(col){
    c.fillStyle=col;c.fillRect(0,0,w,h);
  }
  function circle(x,y,r,col,line=0){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(line){c.strokeStyle=col;c.lineWidth=line;c.stroke()}
    else{c.fillStyle=col;c.fill()}
  }
  function gradient(x,y,r,colors){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function shade(from,to,colors,horizontal=false){
    const g=horizontal?c.createLinearGradient(from,0,to,0):c.createLinearGradient(0,from,0,to);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    fill(g);
  }
  function stroke(x,y,X,Y,col,weight=1){
    c.strokeStyle=col;c.lineWidth=weight;
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  function star(x,y,r,col){
    c.save();c.translate(x,y);c.scale(r,r);
    c.beginPath();c.moveTo(0,-1);
    c.quadraticCurveTo(.07,-.07,1,0);c.quadraticCurveTo(.07,.07,0,1);
    c.quadraticCurveTo(-.07,.07,-1,0);c.quadraticCurveTo(-.07,-.07,0,-1);
    c.fillStyle=col;c.fill();c.restore();
  }
  function pic(im,x,y,width){
    c.drawImage(im,x,y,width,width*im.height/im.width);
  }
  function particles(amount,bright=false){
    c.save();
    for(let i=0;i<amount;i++){
      const [u,v,s,a]=dust[i];
      const x=u*w+sin(t*.24+15*a)*9+s*mx*13, y=v*h+cos(t*.2+12*a)*11+s*my*13;
      const flicker=sin(a*t*2+100*s);
      c.globalAlpha=(bright?.66:.38)+.27*flicker;
      if(s>.91) star(x,y,1+s*3+flicker,'#fff3bd');
      else circle(x,y,.35+1.05*s,bright?'#ffeab4':'#ffffee');
    }
    c.restore();
  }
  function orbit(x,y,r,angle,ink,strength=1){
    c.save();c.translate(x,y);c.rotate(angle);
    for(let i=1;i<6;i++){
      c.globalAlpha=(.62-i*.075)*strength;
      const R=r*[0,.34,.47,.66,.86,1.25][i];
      c.setLineDash(i===2?[1,5]:[]);
      circle(0,0,R,ink,.83);
      c.setLineDash([]);
      c.rotate(3.3+i*angle*.23);
      c.globalAlpha=.93*strength;
      circle(0,R,2.5,ink);
      star(R,0,3.6+i,ink);
      if(i%2===0)circle(0,-R,4,ink,1);
    }
    for(let i=0;i<120;i++){
      c.rotate(tau/120);
      c.globalAlpha=(i%5===0?.75:.43)*strength;
      stroke(0,.34*r,0,r*(i%5===0?.309:.328),ink,.82);
    }
    c.restore();
  }
  function coin(x,y,r,theta=0){
    c.save();c.translate(x,y);
    const facing=cos(theta);
    c.scale(max(.025,abs(facing)),1);
    circle(0,r*.035,r*.98,'#8c4011');
    if(facing>=0){
      c.drawImage(img.helios,-r,-r,2*r,2*r);
    }else{
      circle(0,0,r,gradient(-.3*r,-.5*r,r*1.6,['#feefb1','#d0913e','#6a2c01']));
      circle(0,0,.91*r,'#573009',r*.017);
      circle(0,0,.83*r,'#ffe5a0',r*.016);
      circle(0,0,.75*r,'#1e3154');
      c.save();c.rotate(-.42);
      circle(0,0,r*.53,'#ffda83');
      circle(r*.23,-r*.12,r*.47,'#1e3154');
      star(.26*r,0,r*.18,'#f7c96a');
      star(.1*r,-r*.35,.07*r,'#ffe6ab');
      c.restore();
    }
    c.restore();
  }
  function dawn(f){
    const mw=vertical?max(.86*w,.485*h):max(.545*w,.64*h);
    const left=(vertical?.215:.512)*w,top=(vertical?.555:.268)*h;
    const cx=left+.026*mw-.037*unit,cy=top+.014*mw-.076*unit;
    const zoom=1+pow(f,2)*2.9;
    const dx=(w*.5-cx)*f+mx*9,dy=(h*.5-cy)*f+my*7;
    c.save();c.translate(cx+dx,cy+dy);c.scale(zoom,zoom);c.translate(-cx,-cy);
    const width=max(w*1.046,h*1.78);
    // Keep the tiny temple and coastal horizon visible on portrait screens.
    c.save();
    c.translate(w*.5,h*.5);c.scale(1+f*.11,1+f*.11);c.translate(-w*.5,-h*.5);
    c.drawImage(img.sea,vertical?-38-mx*7:(w-width)*.5-mx*8,-h*.02-my*6,width,h*1.06);
    shade(0,h*.84,['#001b6a55','#00198811','#03288c05']);
    c.restore();
    particles(65);
    const wing=vertical?w*.42:.285*w;
    pic(img.cloud,w-wing*.72+sin(t*.09)*w*.015,-.015*h+my*4,wing);
    orbit(cx,cy,unit*.537,.32+t*.024+f*.55,'#ffebaf');
    const r=unit*.058;
    circle(cx,cy,r*3.2,gradient(cx,cy,r*3.2,['#ffe999cf','#ffda622f','#ffde7000']));
    c.save();c.translate(cx,cy);c.rotate(-.008*sin(t*.58)+f*.13);
    pic(img.muse,left-cx,top-cy,mw);
    c.restore();c.restore();
    spot('sun',cx+dx,cy+dy,r*2.5);
    if(!vertical){
      const wash=c.createRadialGradient(.16*w,.595*h,0,.16*w,.595*h,.29*w);
      wash.addColorStop(0,'#00226db0');wash.addColorStop(.63,'#07318630');wash.addColorStop(1,'#00228300');
      fill(wash);
    }
    shade(.76*h,h,['#01133700','#010d33a8']);
  }
  function morning(f){
    const x=w*.5,y=h*.486;
    const size=vertical?min(.129*w,.112*h):min(.077*w,.133*h);
    fill(gradient(x,y,max(w*.65,h*.73),['#fffef3','#fff8e6','#e1c695']));
    const expansion=pow(abs(f),1.6);
    orbit(x,y,unit*(.63+expansion*.6),-t*.031+f*.68,'#a36524',.68);
    const distance=expansion*w*.46;
    const aw=vertical?w*1.48:w*1.085;
    const ah=aw*img.hands.height/img.hands.width;
    for(const right of [0,1]){
      c.save();c.translate(x+(right?1:-1)*distance+mx*6,y+sin(t*.84+right*3)*4+my*5);
      c.rotate((right?1:-1)*.11*expansion);
      c.drawImage(img.hands,img.hands.width*.5*right,0,img.hands.width*.5,img.hands.height,aw*(right-1)*.5,-.45*ah,aw/2,ah);
      c.restore();
    }
    spot('coin',x,y,size*2.2);
  }
  // The same sun changes position and size continuously across three paintings.
  function follow(p){
    const first=smooth(.04,.88,p),second=smooth(1.1,1.89,p);
    const mw=vertical?max(.86*w,.485*h):max(.545*w,.64*h);
    const cx=(vertical?.215:.512)*w+.026*mw-.037*unit+mx*9;
    const cy=(vertical?.555:.268)*h+.014*mw-.076*unit+my*7;
    const x=cx+(w*.5-cx)*first-(vertical?0:.185*w)*second;
    const y=cy+(h*.486-cy)*first+(vertical?.16:.014)*h*second;
    const middle=vertical?min(.129*w,.112*h):min(.077*w,.133*h);
    const r=unit*.058*(1-first)+middle*(first-second)+.077*unit*second+.099*unit*sin(first*Math.PI);
    c.save();c.translate(x,y);c.rotate((first-second)*.026*sin(t*.72));
    for(let n=0;n<48;n++){
      c.rotate(tau/48);
      stroke(0,r*1.06,0,r*(n%4===0?1.64:n%2===0?1.41:1.25),first>.6?'#bf852edd':'#ffe9a7',n%4===0?1.45:.85);
    }
    coin(0,0,r,Math.PI*flip*(1-second)*first+tau*(first+second));
    star(-r*.7,-r*.67,r*(.21+.09*sin(t*1.8)),'#fffad4');
    c.restore();
  }
  // Each brass band is projected from a circle in a separate orbital plane.
  // Draw its far half behind the sun and its near half in front.
  function armillary(x,y,r,phase,amount){
    c.save();c.translate(x,y);c.rotate(-.29);
    const bands=[[1,.37,.1],[.94,.62,1.65],[.85,.34,2.55],[.7,.4,.78],[.57,.67,2.01]];
    const brass=c.createLinearGradient(-r,-r*.35,r,r*.5);
    ['#603213','#ffc655','#ffffd9','#b05e14','#ffdb71','#fffec5','#944009','#ffc659'].forEach((col,i)=>brass.addColorStop(i/7,col));
    for(let front=0;front<2;front++){
      if(front){
        c.save(); c.globalAlpha*=amount;
        const R=r*.25;
        circle(0,0,R*2,gradient(0,0,R*2,['#ffde99af','#ffd57844','#ffcc3300']));
        coin(0,0,R);
        c.restore();
      }
      for(const [scale,tilt,angle] of (front?[...bands].reverse():bands)){
        const radius=r*scale, a=angle+spin*(1.1-scale*.42)+phase*scale;
        const b=tilt+.25*sin(phase+angle+spin);
        const start=front?0:Math.PI;
        c.save();c.rotate(a);c.globalAlpha*=front?1:.76;
        function line(color,width){
          c.lineWidth=width; c.strokeStyle=color;
          c.beginPath();c.ellipse(0,0,radius,radius*b,0,start,start+Math.PI);c.stroke();
        }
        line('#613401',r*.047);
        line(brass,r*.043);
        line('#ffeda8',r*.004);
        for(let k=0;k<60;k++){
          const ang=start+k*Math.PI/60;
          const X=cos(ang),Y=sin(ang)*b;
          const R=radius+(k%5===0?.043:.022)*r;
          stroke(X*radius,Y*radius,X*R,Y*R,'#ffdd86',max(.7,r*.003));
        }
        const u=(phase*3+angle*4+spin*.44+tau*8)%tau;
        if((sin(u)>0)===Boolean(front)){
          const X=radius*cos(u),Y=radius*b*sin(u),R=r*(.031+.036*scale);
          circle(X,Y,R,gradient(X-R*.38,Y-R*.43,R*1.6,['#fffde2','#e7a937','#592106']));
          star(X-.45*R,Y-.44*R,R*.63,'#fff6c7');
        }
        c.restore();
      }
    }
    c.restore();
  }
  function noon(f){
    const x=w*(vertical?.5:.315),y=h*(vertical?.646:.5);
    const r=vertical?min(w*.36,h*.20):min(w*.247,h*.354);
    fill(gradient(x,y,max(w*.92,h),['#3caae1','#0062c9','#022077']));
    const cloud=img.cloud;
    pic(cloud,-w*.25-w*f,h*.72+sin(t*.3)*6,w*.64);
    pic(cloud,w*.78+w*f,-h*.04+cos(t*.3)*8,min(w*.39,h*.57));
    if(!vertical)pic(cloud,w*.72+w*f,h*.79+sin(t*.2)*7,w*.43);
    particles(132);
    orbit(x,y,r*1.45,.9+t*.07,'#fff2ce',.6);
    const appear=smooth(-.55,-.06,f);
    c.save();
    c.translate(x,y);
    const size=.35+.65*appear+Math.pow(max(0,f),2)*5;
    c.scale(size,size);
    armillary(0,0,r,t*.11+f*4+mx*.1,smooth(-.29,0,f));
    c.restore();
    spot('sphere',x,y,2*r);
    shade(h*.77,h,['#012f9200','#00205895']);
  }
  function dusk(f){
    const width=max(w*1.04,h*1.78*(vertical?.78:1));
    const off=(width-w)*(vertical?.636:.5);
    const sun=width*.496-off;
    c.save();
    c.translate(sun+mx*7,h*.61+my*5);
    const size=1+.75*abs(f);
    c.scale(size,size);
    c.drawImage(img.sail,-width*.496,-h*.64,width,h*1.04);
    circle(0,0,unit*.32,gradient(0,0,unit*.32,['#ffd25572','#ff932121','#ff962900']));
    c.save();c.globalAlpha=.76;
    for(let i=0;i<80;i++){
      const [u,v,a,q]=dust[i];
      const X=(u-.5)*w*.44,y=h*(.12+v*.29);
      c.globalAlpha=(.5+.5*sin(t*2+q*35))*(1-abs(u-.5)*2);
      stroke(X,y,X+unit*.011*a,y,'#fff0aa',.55+v*1.5);
    }
    c.restore();
    for(let i=0;i<7;i++){
      const [u,v,s,q]=dust[i];
      const bx=(w*(.02+u*.14)+t*5)%(w*.7)-.27*w;
      const by=-h*(.08+.175*v+.02*sin(t+q*15));
      const wing=sin(t*3+q*7);
      c.save();c.translate(bx,by);c.scale(.58+s,.58+s);
      c.beginPath();c.moveTo(-10,wing*5);
      c.quadraticCurveTo(-5,-2,0,1);c.quadraticCurveTo(4,-2,10,wing*5);
      c.quadraticCurveTo(4,-1,0,3);c.closePath();c.fillStyle='#472012';c.fill();
      c.restore();
    }
    c.restore();
    shade(0,w*(vertical?.88:.62),['#150e24a3','#2d092865','#42100b00'],true);
    shade(.65*h,h,['#040e2600','#080a28ab']);
  }
  const constellations=[
    {name:'Lyra',legend:'A lyre hangs in the northern sky. In the old story, even the stones listened when Orpheus played it.',
      points:[[-.18,-.88],[.19,-.7],[-.1,-.53],[.52,-.11],[.32,.71],[-.33,.31]],edges:[[0,1],[1,2],[2,0],[2,3],[3,4],[4,5],[5,2]]},
    {name:'Cygnus',legend:'A swan flies down the Milky Way. Deneb marks the tail, and Albireo the tip of its long beak.',
      points:[[.46,-.77],[.14,-.32],[-.16,.13],[-.6,.8],[-.34,-.49],[-.85,-.5],[.55,.12],[.96,.29]],edges:[[0,1],[1,2],[2,3],[5,4],[4,1],[1,6],[6,7]]},
    {name:'Orion',legend:'Three close stars form a hunter’s belt. Our sailors watch him climb the eastern sky as winter returns.',
      points:[[-.52,-.66],[.08,-.92],[.51,-.58],[.19,0],[0,.08],[-.2,.16],[-.48,.77],[.48,.63]],edges:[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[5,6],[3,7]]}
  ];
  let map=0, traceStart=0;
  function trace(n){
    map=n;
    traceStart=t;
  }
  function night(f){
    const width=max(w*1.05,h*1.20);
    c.drawImage(img.night,vertical?-width*.03:(w-width)/2,-h*.04,width,h*1.05);
    shade(0,w*.56,['#00032277','#00032a00'],true);
    shade(.7*h,h,['#00052600','#020634b8']);
    particles(448,true);
    const x=w*(vertical?.53:.707),y=h*(vertical?.657:.465);
    const radius=vertical?min(w*.39,h*.199):min(w*.208,h*.33);
    spot('constellation',x,y,2*radius);
    c.save();c.translate(x+mx*10,y+my*8);
    c.scale(1+abs(f),1+abs(f));
    c.rotate(.04*sin(t*.24)+f*.36);
    orbit(0,0,1.27*radius,-t*.019,'#f9e7bd',.32);
    const {points,edges}=constellations[map];
    const progress=reduced?1:clamp((t-traceStart)*.56)*smooth(-.57,-.03,f);
    edges.forEach(([a,b],i)=>{
      const k=smooth(i-.3,i+1,progress*edges.length);
      if(!k)return;
      const [X,Y]=points[a], [U,V]=points[b];
      stroke(X*radius,Y*radius,(X+(U-X)*k)*radius,(Y+(V-Y)*k)*radius,'#f7ebc2',1.3);
    });
    points.forEach(([u,v],i)=>{
      const X=u*radius,Y=v*radius;
      const R=10+sin(t*2+i)*2+(i===0?6:0);
      circle(X,Y,R*3.1,gradient(X,Y,R*3.1,['#fffccc','#8cbbff3f','#4aadee00']));
      star(X,Y,R,'#fffff5');
      circle(X,Y,3,'#fff');
    });
    c.restore();
  }
  const scenes=[dawn,morning,noon,dusk,night];
  function draw(state){
    ({t,mx,my,spin,flip,reduced}=state);
    const p=state.p, i=Math.floor(p), fraction=p-i;
    const amount=smooth(.18,.82,fraction);
    c=screen;
    if(amount<1)scenes[i](fraction);
    if(amount>0){
      if(amount<1)c=buffer;
      scenes[i+1](fraction-1);
      if(amount<1)wipe(i,amount);
      c=screen;
    }
    if(p<2){
      c.save();c.globalAlpha=1-smooth(1.71,2,p);
      follow(p);
      c.restore();
    }
  }
  return {ready,resize,draw,trace,constellations};
})();
