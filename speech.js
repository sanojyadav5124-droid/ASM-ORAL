const SpeechEngine={
 recognition:null,listening:false,starting:false,mode:'local',lang:'en-US',supported:!!(window.SpeechRecognition||window.webkitSpeechRecognition),
 get constructorAPI(){return window.SpeechRecognition||window.webkitSpeechRecognition},
 async availability(){const C=this.constructorAPI;if(!C||typeof C.available!=='function'||!('processLocally' in C.prototype))return 'unsupported';return C.available({langs:[this.lang],processLocally:true});},
 async install(){const C=this.constructorAPI;if(typeof C?.install!=='function')throw Error('Language pack installation unavailable');return C.install({langs:[this.lang],processLocally:true});},
 init(onText,onState){this.abort();const C=this.constructorAPI;if(!C)return false;const r=new C();r.lang=this.lang;r.continuous=true;r.interimResults=true;
 if(this.mode==='local'){if(!('processLocally' in r))return false;r.processLocally=true;}
 this.recognition=r;const current=()=>this.recognition===r;
 r.onstart=()=>{if(current()){this.starting=false;this.listening=true;onState('Listening');}};
 r.onend=()=>{if(current()){this.starting=false;this.listening=false;onState('Stopped — review transcript');}};
 r.onerror=e=>{if(current()){this.starting=false;this.listening=false;onState('Speech error: '+e.error+' — type or retry');}};
 r.onresult=e=>{if(!current())return;let f='',i='';for(let n=e.resultIndex;n<e.results.length;n++){const t=e.results[n][0].transcript;if(e.results[n].isFinal)f+=t+' ';else i+=t;}onText(f,i);};return true;},
 start(){if(this.recognition&&!this.listening&&!this.starting){this.starting=true;try{this.recognition.start()}catch(e){this.starting=false;throw e;}}},
 stop(){if(this.recognition&&(this.listening||this.starting))this.recognition.stop()},
 abort(){const r=this.recognition;this.recognition=null;this.listening=false;this.starting=false;try{r?.abort()}catch{}},
};
const VoiceSettings={uri:'',rate:.94,volume:1};
function localVoices(){return window.speechSynthesis?.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang))||[];}
function speak(text){const voices=localVoices();const voice=voices.find(v=>v.voiceURI===VoiceSettings.uri)||voices.find(v=>v.lang==='en-IN')||voices[0];if(!voice)return false;speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;u.rate=VoiceSettings.rate;u.volume=VoiceSettings.volume;speechSynthesis.speak(u);return true;}
