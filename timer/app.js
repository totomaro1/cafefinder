const $ = id => document.getElementById(id);
let duration = 30, remaining = 30, running = false, startedAt = 0, timerId = 0, sounded = false, audioCtx = null;
const display = $('display'), status = $('status'), progress = $('progress'), startLabel = $('startLabel'), playSymbol = document.querySelector('.play-symbol');
const fmt = value => { const sign = value < 0 ? '-' : ''; value = Math.abs(value); const h = Math.floor(value/3600), m = Math.floor(value%3600/60), s = value%60; return sign + [h,m,s].map(v=>String(v).padStart(2,'0')).join(':'); };
function paint(){
  const elapsed = running ? (performance.now()-startedAt)/1000 : duration-remaining;
  const left = duration-elapsed, over = left <= 0;
  const shown = left >= 0 ? Math.ceil(left) : Math.floor(left);
  display.textContent = fmt(shown);
  display.classList.toggle('expired', over);
  status.textContent = over ? '시간 초과!' : running ? '진행 중' : '대기 중';
  $('speech').textContent = over ? '시간이 끝났어!' : running ? '조금만 더 힘내!' : '준비됐어!';
  progress.style.width = `${Math.max(0,Math.min(1,left/duration))*100}%`;
  startLabel.textContent = running ? '정지' : remaining < duration && remaining > 0 ? '계속' : '시작';
  playSymbol.textContent = running ? 'Ⅱ' : '▶';
  if(over && !sounded){ sounded = true; playSelectedSound(); }
}
function tick(){ if(!running) return; paint(); timerId = window.setTimeout(tick,50); }
function toggle(){
  if(running){ remaining = Math.max(0,duration-(performance.now()-startedAt)/1000); running=false; clearTimeout(timerId); paint(); return; }
  if(remaining <= 0){ remaining=duration; sounded=false; }
  startedAt = performance.now()-(duration-remaining)*1000; running=true; sounded=false; paint(); tick();
}
function reset(autoStart=false){ running=false; clearTimeout(timerId); remaining=duration; sounded=false; paint(); if(autoStart) toggle(); }
function playSelectedSound(){
  const type=$('sound').value; if(type==='none') return;
  try{
    audioCtx=audioCtx||new(window.AudioContext||window.webkitAudioContext)();
    const patterns={beep:[[880,.18]],soft:[[660,.12],[880,.2]],alert:[[880,.12],[660,.12],[880,.12],[660,.24]]}; let t=audioCtx.currentTime+.02;
    for(const [freq,dur] of patterns[type]||[]){const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sine';o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.12,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+dur+.02);t+=dur+.08;}
  }catch(e){console.warn('알림음을 재생할 수 없습니다.',e);}
}
$('start').addEventListener('click',toggle);
$('reset').addEventListener('click',()=>reset(true));
$('settings').addEventListener('click',()=>{$('secondsInput').value=duration;$('settingsDialog').showModal();});
$('settingsForm').addEventListener('submit',e=>{
  if(e.submitter?.id==='applySettings'){
    const value=Number($('secondsInput').value);
    if(!Number.isInteger(value)||value<1||value>86400){e.preventDefault();$('secondsInput').setCustomValidity('1~86400 사이의 정수를 입력해 주세요.');$('secondsInput').reportValidity();$('secondsInput').setCustomValidity('');return;}
    duration=value;reset(false);
  }
});
$('pin').addEventListener('change',()=>{$('notice').textContent='웹앱에서는 Windows 창의 항상 위 설정을 직접 제어할 수 없어요.';window.setTimeout(()=>$('notice').textContent='',3500);});
if('serviceWorker' in navigator && location.protocol!=='file:') window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(console.error));
window.addEventListener('appinstalled',()=>{$('notice').textContent='설치 완료! 앱 아이콘으로 실행해 보세요.';});
paint();
