let REC=null,listening=false;
const recognition=()=>window.SpeechRecognition||window.webkitSpeechRecognition;
function speak(t){
  stopMic();
  if(!S?.vout||!TTSok)return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(t);
  u.lang='en-IN';u.rate=.95;speechSynthesis.speak(u);
}
function stopMic(){
  const active=REC;
  REC=null;listening=false;
  if(active){try{active.abort();}catch{}}
  $('voiceBtn').textContent='Speak answer';
  $('voiceBtn').setAttribute('aria-pressed','false');
}
function answerMode(typing,focus=false){
  $('answer').readOnly=!typing;
  $('answerLabel').textContent=typing?'Write or edit your answer':'Your spoken answer';
  $('editor').hidden=!typing&&!$('answer').value;
  $('typeBtn').hidden=typing;
  $('voiceBtn').disabled=!recognition();
  if(focus)$('answer').focus();
}
function writeAnswer(){stopMic();answerMode(true,true);status('');}
function toggleMic(){
  if(listening){stopMic();status('Review your answer, then submit.');return;}
  if(!S||S.locked)return;
  const SR=recognition();
  if(!SR){answerMode(true,true);status('Speech recognition unavailable. Type your answer.');return;}
  if(TTSok)speechSynthesis.cancel();
  const base=$('answer').value.trim();
  try{
    const active=new SR();REC=active;listening=true;
    active.lang='en-IN';active.continuous=true;active.interimResults=true;
    answerMode(false);$('voiceBtn').textContent='Stop listening';$('voiceBtn').setAttribute('aria-pressed','true');status('Listening…');
    active.onresult=e=>{
      if(REC!==active)return;
      const phrase=Array.from(e.results,r=>r[0].transcript.trim()).filter(Boolean).join(' ');
      $('answer').value=[base,phrase].filter(Boolean).join(' ');$('editor').hidden=false;saveDraft();
    };
    active.onerror=e=>{
      if(REC!==active)return;
      stopMic();answerMode(true);status(e.error==='not-allowed'?'Microphone permission denied. Type your answer or retry speech.':'Speech input interrupted. Type your answer or retry speech.');
    };
    active.onend=()=>{if(REC===active){stopMic();status('Tap Speak answer to continue, or submit.');}};
    active.start();
  }catch{stopMic();answerMode(true);status('Microphone could not start. Type your answer or retry speech.');}
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseVoice();});
