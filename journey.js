(() => {
  const $=id=>document.getElementById(id);
  const stage=$('stage'), scenes=[...document.querySelectorAll('.scene')];
  const links=[...document.querySelectorAll('[data-jump]')];
  const menu=$('index'), sphere=$('sphere');
  const clamp=x=>Math.max(0,Math.min(4,x));
  const state={p:0,t:0,mx:0,my:0,spin:0,flip:0,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
  let height,chapter=-1,desired=0,aimX=0,aimY=0,aimSpin=0,side=0,map=0;
  let last=0,ready=false,drag=null,raf=0,scrollEnd,trip=null;
  function invalidate(){
    if(!raf&&ready&&!document.hidden)raf=requestAnimationFrame(frame);
  }
  function motion(){
    document.body.classList.toggle('calm',state.reduced);
    $('motion').setAttribute('aria-pressed',state.reduced);
    invalidate();
  }
  $('motion').onclick=()=>{state.reduced=!state.reduced;motion()};
  motion();
  function resize(){
    const before=height;
    height=Math.max(1,(document.documentElement.scrollHeight-innerHeight)/4);
    if(ready && before && before!==height){
      // Preserve the position in the story, even if the browser clamps scrollY.
      scrollTo(0,desired*height);
    } else if(!ready) {
      desired=clamp(scrollY/height);
    }
    art.resize();
    if(ready)art.draw(state);
    invalidate();
  }
  const two=n=>String(n).padStart(2,'0');
  function showMap(delta=0){
    map=(map+delta+art.constellations.length)%art.constellations.length;
    const item=art.constellations[map];
    $('name').textContent=item.name;
    $('legend').textContent=item.legend;
    art.trace(map);invalidate();
  }
  $('prev').onclick=()=>showMap(-1);
  $('next').onclick=()=>showMap(1);
  $('constellation').onclick=()=>showMap();
  function visit(i){
    chapter=i;
    scenes.forEach((s,k)=>s.inert=k!==i);
    stage.classList.toggle('paper',i===1);
    for(const link of links){
      if(+link.dataset.jump===i&&!link.classList.contains('brand'))link.setAttribute('aria-current','step');
      else link.removeAttribute('aria-current');
    }
    $('hint').textContent=i===4?'Return to dawn':i===0?'Scroll to explore':'Next chapter';
    $('advance').classList.toggle('replay',i===4);
    $('current').textContent=two(i+1);
    if(i===4)showMap();
  }
  function captions(p){
    const i=Math.round(p);
    if(i!==chapter)visit(i);
    const f=p-i;
    const a=Math.max(0,Math.min(1,(Math.abs(f)-.05)/.33));
    const s=scenes[i];
    s.style.opacity=1-a*a*(3-2*a);
    for(const text of s.querySelectorAll('.copy,.lower')){
      text.style.translate='0 '+(-f*20)+'vh';
    }
  }
  function frame(now){
    raf=0;
    const dt=Math.min(.052,(now-last)/1000||.016);
    if(!state.reduced&&Math.abs(state.p-desired)<.001&&!trip&&!drag&&dt<.03&&Math.abs(state.spin-aimSpin)<.001&&Math.abs(state.flip-side)<.001){invalidate();return}
    last=now;
    if(trip){
      const ratio=Math.min(1,(now-trip.start)/trip.duration);
      state.p=trip.from+(trip.to-trip.from)*(ratio*ratio*(3-2*ratio));
      scrollTo(0,state.p*height);
      desired=state.p;
      if(ratio===1)trip=null;
    }
    const decay=(x,y,rate)=>{
      if(state.reduced||Math.abs(y-x)<.0006)return y;
      return x+(y-x)*(1-Math.exp(-dt*rate));
    };
    state.p=decay(state.p,state.reduced?Math.round(desired):desired,10);
    state.mx=decay(state.mx,state.reduced?0:aimX,4);
    state.my=decay(state.my,state.reduced?0:aimY,4);
    state.spin=decay(state.spin,aimSpin,drag?18:7);
    state.flip=decay(state.flip,side,6);
    if(!state.reduced)state.t+=dt;
    captions(state.p);
    art.draw(state);
    if(!stage.classList.contains('painted'))stage.classList.add('painted');
    if(!state.reduced||trip)invalidate();
  }
  function go(index){
    const target=clamp(index);
    if(menu.open)menu.close();
    clearTimeout(scrollEnd);
    if(state.reduced||Math.abs(target-state.p)<.002){
      trip=null;
      desired=state.p=target;
      scrollTo(0,target*height);
    }else{
      const distance=Math.abs(state.p-target);
      trip={from:state.p,to:target,duration:Math.min(3400,460+1130*distance),start:performance.now()};
    }
    invalidate();
  }
  for(const link of links)link.onclick=()=>go(+link.dataset.jump);
  $('advance').onclick=()=>go(chapter===4?0:chapter+1);
  $('menu').onclick=()=>menu.showModal();
  $('close').onclick=()=>menu.close();
  menu.addEventListener('click',e=>{if(e.clientX<menu.getBoundingClientRect().left)menu.close()});
  function interrupt(){
    if(trip){trip=null;desired=clamp(scrollY/height)}
    clearTimeout(scrollEnd);
  }
  window.addEventListener('wheel',interrupt,{passive:true});
  window.addEventListener('touchstart',interrupt,{passive:true});
  window.addEventListener('scroll',()=>{
    if(trip||menu.open||!height)return;
    const previous=desired;
    desired=clamp(scrollY/height);
    clearTimeout(scrollEnd);
    // Complete a partial wipe after wheel or touch input comes to rest.
    const fraction=desired%1;
    let stop=Math.round(desired);
    if(fraction>.14 && fraction<.86){
      stop=desired>previous?Math.ceil(desired):Math.floor(desired);
    }
    if(!state.reduced&&Math.abs(stop-desired)>.003){
      scrollEnd=setTimeout(()=>go(stop),680);
    }
    invalidate();
  },{passive:true});
  window.addEventListener('keydown',e=>{
    if(menu.open||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key===' '&&e.target.closest('button'))return;
    if(e.target===sphere&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();aimSpin+=(e.key==='ArrowLeft'?-1:1)*.5;invalidate();return;
    }
    const offset=trip?trip.to:chapter;
    const keys={ArrowDown:offset+1,ArrowRight:offset+1,PageDown:offset+1,' ':offset+(e.shiftKey?-1:1),
      ArrowUp:offset-1,ArrowLeft:offset-1,PageUp:offset-1,Home:0,End:4};
    if(Object.hasOwn(keys,e.key)){
      e.preventDefault();
      if(!e.repeat)go(keys[e.key]);
    }
  });
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&!state.reduced){
      aimX=e.clientX/innerWidth*2-1;aimY=e.clientY/innerHeight*2-1;
    }
    if(drag&&e.pointerId===drag.id){
      if(Math.abs(e.clientX-drag.x)>4)moved=true;
      aimSpin=drag.from+(e.clientX-drag.x)*.014;
      invalidate();
    }
  });
  let moved=false;
  sphere.onpointerdown=e=>{
    moved=false;
    sphere.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,from:aimSpin,x:e.clientX};
  };
  sphere.onlostpointercapture=()=>drag=null;
  sphere.onclick=e=>{if(!moved||!e.detail){aimSpin+=.5;invalidate()}};
  $('coin').onclick=$('flip').onclick=()=>{
    side=1-side;
    $('coin').setAttribute('aria-pressed',!!side);
    $('deity').textContent=side?'Selene':'Helios';
    $('myth').textContent=side?'When her brother rests, Selene lifts a silver crescent above the water and takes the night watch.':'Each morning, Helios takes the reins of a golden chariot and draws the sun across the sky.';
    invalidate();
  };
  // Two filtered noise bands suggest wind and waves. Nothing plays until requested.
  let audio,gain,sound=false;
  function shoreline(){
    audio=new AudioContext();
    gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
    const src=audio.createBuffer(1,audio.sampleRate*4,audio.sampleRate);
    const samples=src.getChannelData(0);
    for(let k=0;k<samples.length;k++)samples[k]=Math.random()*2-1;
    for(const [hz,rate,level] of [[340,.112,.14],[1560,.158,.045]]){
      const wind=audio.createBufferSource(),filter=audio.createBiquadFilter(),amp=audio.createGain();
      const rise=audio.createOscillator(),depth=audio.createGain();
      wind.buffer=src;wind.loop=true;filter.frequency.value=hz;
      rise.frequency.value=rate;depth.gain.value=level*.65;amp.gain.value=level;
      rise.connect(depth).connect(amp.gain);wind.connect(filter).connect(amp).connect(gain);
      rise.start();wind.start();
    }
  }
  $('sound').onclick=async()=>{
    try{
      if(!audio)shoreline();
      await audio.resume();
      sound=!sound;
      gain.gain.setTargetAtTime(sound?.81:0,audio.currentTime,.17);
      $('sound-state').textContent=sound?'on':'off';
      $('sound').setAttribute('aria-pressed',sound);
    }catch{$('sound').hidden=true;$('sound').style.display='none'}
  };
  document.addEventListener('visibilitychange',()=>{
    if(audio){if(document.hidden)audio.suspend();else if(sound)audio.resume()}
    invalidate();
  });
  addEventListener('resize',resize);
  window.addEventListener('pageshow',resize);
  resize();
  art.ready.then(()=>{
    resize();state.p=desired;ready=true;invalidate();
    if(!state.reduced&&state.p<.01){
      document.querySelector('.dawn .copy').animate([{opacity:0,translate:'0 28px'},{opacity:1,translate:'0 0'}],
        {duration:960,easing:'cubic-bezier(.18,.75,.2,1)'});
    }
    invalidate();
  }).catch(()=>{
    const message=document.createElement('button');
    message.textContent='Reload the paintings';
    message.className='round';
    message.style.cssText='position:absolute;left:25%;bottom:16%;width:auto;padding:1em;border-radius:24px;aspect-ratio:auto;z-index:5;background:#092681';
    message.onclick=()=>location.reload();stage.append(message);
  });
})();
