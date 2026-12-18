/* Invitation-only birthday links and the interactive still tour for devices without WebGL. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const museum = byId('museum'), gate = byId('gate'), sequence = byId('openingSequence');
  const params = new URLSearchParams(location.search);
  const tr = (en, zh) => document.documentElement.lang.startsWith('zh') ? zh : en;
  const rooms = [
    ['Arrival', '生日序章', 'Rayan, a bundle of balloons and a gift', 'RAYAN、漂浮的气球和礼物'],
    ['The Birthday Table', '生日之桌', 'A frog-topped birthday cake with five candles', '青蛙生日蛋糕和五支蜡烛'],
    ['Make a Wish', '星光愿望', 'A sleeping frog surrounded by golden stars', '金色星星环绕的睡梦小青蛙']
  ];
  const selector = id => Math.max(0, ['birthday01', 'birthday02', 'birthday03'].indexOf(id));
  const canEnter = () => !museum.classList.contains('is-hidden') && gate.classList.contains('is-hidden');
  const dialog = document.createElement('dialog');
  dialog.id = 'birthdayStill';
  dialog.setAttribute('aria-labelledby','bdayRoomName');
  dialog.innerHTML = `
    <div class="bd-page">
      <header><div><strong>RAYAN</strong><span id="bdayMode"></span></div>
        <button type="button" id="bdayClose"></button>
      </header>
      <div class="bd-title"><h2 id="bdayRoomName"></h2>
        <select id="bdaySelect" aria-label="Birthday room / 生日展厅"></select>
      </div>
      <div id="bdayView">
        <div id="bdayStage">
          <img id="bdayScene" alt="" draggable="false">
          <div class="bd-glow" aria-hidden="true"></div>
          <button id="bdayCake" type="button"><i></i><i></i><i></i><i></i><i></i></button>
        </div>
        <div id="bdayMessage" role="status"></div>
      </div>
      <footer>
        <button type="button" id="bdayBack"></button>
        <button type="button" id="bdayLight"></button>
        <button type="button" id="bdayNext"></button>
      </footer>
    </div>`;
  document.body.append(dialog);
  const view = byId('bdayView'), stage = byId('bdayStage'), scene = byId('bdayScene');
  const cake = byId('bdayCake'), candles = byId('bdayLight'), message = byId('bdayMessage');
  const select = byId('bdaySelect'), close = byId('bdayClose');
  let room = 0, lit = false, savedOverflow = '';
  // Frame the clean central area of the 1365 x 900 in-engine renders on every screen.
  function fit(){
    if (!dialog.open) return;
    const width = Math.max(view.clientWidth / 1100, view.clientHeight / 503);
    stage.style.width = (1365 * width) + 'px';
  }
  if (window.ResizeObserver) new ResizeObserver(fit).observe(view);
  window.addEventListener('resize', fit);
  function updateCake(){
    const label = lit ? tr('Blow out candles', '许愿 · 吹蜡烛') : tr('Light candles', '点亮蜡烛');
    cake.setAttribute('aria-label',label);
    candles.textContent = label;
    view.classList.toggle('lit',lit);
  }
  function celebrate(){
    if (room !== 1) return;
    lit = !lit;
    updateCake();
    message.textContent = lit ? tr('Make a wish!', '许个愿吧！') : tr('Happy birthday, RAYAN!', 'RAYAN，生日快乐！');
    view.querySelectorAll('.bd-paper').forEach(piece=>piece.remove());
    if(lit || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors=['#f6ce7e','#9cca92','#f7b1b7','#d2bfea','#f4ecd5'];
    for(let n=0;n<58;n++){
      const piece=document.createElement('i');
      piece.className='bd-paper';
      piece.style.cssText='left:'+Math.random()*100+'%;background:'+colors[n%5];
      view.append(piece);
      if(!piece.animate){piece.remove();continue;}
      const fall=piece.animate([{transform:'translateY(-16px) rotate(0deg)'},{transform:'translate('+((Math.random()-.5)*120)+'px,'+(view.clientHeight+30)+'px) rotate(620deg)'}],{duration:1600+Math.random()*1500,delay:Math.random()*750,easing:'ease-in'});
      fall.onfinish=()=>piece.remove();
    }
  }
  function render(index){
    room=index;
    lit=false;
    message.textContent='';
    view.querySelectorAll('.bd-paper').forEach(p=>p.remove());
    dialog.dataset.room=String(room+1);
    const r=rooms[room];
    byId('bdayRoomName').textContent=tr(r[0],r[1]);
    select.selectedIndex=room;
    scene.alt=tr(r[2],r[3]);
    scene.src='assets/birthday/birthday0'+(room+1)+'.png';
    cake.hidden=candles.hidden=room!==1;
    byId('bdayBack').disabled=room===0;
    byId('bdayNext').textContent=room===2 ? tr('Finish tour','结束参观') : tr('Next room →','下一厅 →');
    updateCake();
    fit();
  }
  function openStill(id){
    if(!canEnter() || dialog.open) return;
    byId('bdayMode').textContent=tr('Birthday · Light view','生日特别展 · 轻量模式');
    close.textContent=tr('Close ×','关闭 ×');
    byId('bdayBack').textContent=tr('← Previous','← 上一厅');
    select.replaceChildren(...rooms.map((r,i)=>new Option('B0'+(i+1)+' · '+tr(r[0],r[1]),i)));
    savedOverflow=document.body.style.overflow;
    document.body.style.overflow='hidden';
    dialog.showModal();
    render(selector(id));
  }
  function finish(){dialog.close();}
  dialog.addEventListener('close',()=>{
    document.body.style.overflow=savedOverflow;
    byId('birthdayIntro').scrollIntoView({block:'center',behavior:'instant'});
    byId('birthdayOpen').focus({preventScroll:true});
  });
  scene.addEventListener('error',()=>{message.textContent=tr('Unable to load this view. Please reload.', '画面未能加载，请刷新重试。')});
  close.onclick=finish;
  byId('bdayBack').onclick=()=>{if(room>0)render(room-1);};
  byId('bdayNext').onclick=()=>room===2?finish():render(room+1);
  cake.onclick=candles.onclick=celebrate;
  select.onchange=()=>render(select.selectedIndex);
  byId('birthdayLightOpen').onclick=()=>openStill('birthday01');
  window.rayanBirthdayStill=openStill;

  // A link selects a room. Only the normal ticket flow can grant entry.
  if(params.get('tour')!=='birthday') return;
  const arrival = ['1','2','3'].includes(params.get('room')) ? Number(params.get('room'))-1 : 0;
  const subtitle=gate.querySelector('.subtitle');
  subtitle.dataset.en='BIRTHDAY SPECIAL · '+rooms[arrival][0].toUpperCase();
  subtitle.dataset.zh='生日特别展 · '+rooms[arrival][1];
  subtitle.textContent=tr(subtitle.dataset.en,subtitle.dataset.zh);
  const intro=gate.querySelector('#gateMessage');
  intro.dataset.en='Enter your curator code to preview the birthday exhibition.';
  intro.dataset.zh='输入策展人入场码，直达生日特别展。';
  intro.textContent=tr(intro.dataset.en,intro.dataset.zh);
  gate.classList.add('bd-ticket');
  const caption=document.createElement('span');
  caption.dataset.en='PRIVATE BIRTHDAY PREVIEW';
  caption.dataset.zh='生日特别展 · 私人预览';
  caption.textContent=tr(caption.dataset.en,caption.dataset.zh);
  byId('scheduleText').after(caption);
  function enter(){
    if(!canEnter() || !sequence.classList.contains('is-hidden')) return;
    watcher.disconnect();
    const id='birthday0'+(arrival+1);
    if(params.get('view')==='light'||typeof window.rayanOpen3D!=='function') openStill(id);
    else window.rayanOpen3D('birthday',id);
  }
  const watcher=new MutationObserver(enter);
  [museum,sequence].forEach(element=>watcher.observe(element,{attributes:true,attributeFilter:['class']}));
  enter();
})();
