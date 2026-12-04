let cameraStream=null;
let cameraRequest=0;
function stopCamera(){
  cameraRequest++;
  if(cameraStream)cameraStream.getTracks().forEach(track=>track.stop());
  cameraStream=null;
  $('cameraView').srcObject=null;
  $('cameraView').hidden=true;
  $('cameraToggle').textContent='Enable camera';
  $('cameraToggle').setAttribute('aria-pressed','false');
  $('cameraMessage').textContent='';
}
$('cameraToggle').onclick=async()=>{
  if(cameraStream||$('cameraToggle').getAttribute('aria-pressed')==='true'){stopCamera();return;}
  const request=++cameraRequest;
  const toggle=$('cameraToggle');
  toggle.setAttribute('aria-pressed','true');
  toggle.textContent='Cancel camera';
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:480}}});
    if(request!==cameraRequest){stream.getTracks().forEach(track=>track.stop());return;}
    cameraStream=stream;
    const video=$('cameraView');
    video.srcObject=stream;
    video.hidden=false;
    stream.getVideoTracks()[0].onended=()=>{if(cameraStream===stream)stopCamera();};
    await video.play();
    if(request===cameraRequest)toggle.textContent='Turn camera off';
  }catch(error){
    if(request!==cameraRequest)return;
    stopCamera();
    $('cameraMessage').textContent=error.name==='NotAllowedError'?'Camera access was denied. You can continue the oral.':'Camera unavailable. Check your device permissions or continue the oral.';
  }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopCamera();});
window.addEventListener('pagehide',stopCamera);
