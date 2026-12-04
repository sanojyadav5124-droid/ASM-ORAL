/* Cross-device capability detection. This reports browser-exposed capabilities;
   it does not guarantee that a specific speech or AI model will run well. */
const PlatformInfo={
 detect(){
  const ua=navigator.userAgent||'';
  const touchMac=/Macintosh/.test(ua)&&navigator.maxTouchPoints>1;
  const isIPad=/iPad/.test(ua)||touchMac;
  const isPhone=/iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua);
  const isTablet=isIPad||/Android(?!.*Mobile)/i.test(ua)||/Tablet/i.test(ua);
  const deviceClass=isPhone?'Phone':isTablet?'Tablet':'Computer';
  let platform='Unknown platform';
  if(/iPhone|iPad|iPod/.test(ua)||touchMac)platform='Apple mobile/tablet';
  else if(/Android/i.test(ua))platform='Android';
  else if(/Windows/i.test(ua))platform='Windows';
  else if(/Mac OS|Macintosh/i.test(ua))platform='macOS';
  else if(/Linux/i.test(ua))platform='Linux';
  let browser='Browser not identified';
  if(/Edg\//.test(ua))browser='Microsoft Edge';
  else if(/CriOS|Chrome\//.test(ua))browser='Google Chrome';
  else if(/FxiOS|Firefox\//.test(ua))browser='Mozilla Firefox';
  else if(/Safari\//.test(ua)&&!/Chrome|CriOS|Edg/.test(ua))browser='Apple Safari';
  const standalone=!!(window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true);
  return {deviceClass,platform,browser,standalone,cores:navigator.hardwareConcurrency||'Unknown',memory:navigator.deviceMemory||null,
   secure:!!window.isSecureContext,webgpu:!!navigator.gpu,indexedDB:!!window.indexedDB,
   serviceWorker:!!navigator.serviceWorker,speechRecognition:!!(window.SpeechRecognition||window.webkitSpeechRecognition),
   speechSynthesis:'speechSynthesis'in window,media:!!navigator.mediaDevices?.getUserMedia};
 }
};
