let recognition, listening=false, lastIdx=-1, lastHash='';

function hash(s){ let h=0; for(let i=0;i<s.length;i++) h=((h<<5)-h)+s.charCodeAt(i)|0; return String(h); }

export function initASR(onWords){
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if(!SR){ alert('SpeechRecognition not supported. Use Google Chrome.'); return null; }
  recognition = new SR();
  recognition.lang='en-US'; recognition.continuous=true; recognition.interimResults=true;

  recognition.onresult = (e)=>{
    let text='', idx=-1;
    for(let i=e.resultIndex;i<e.results.length;i++){
      const r=e.results[i];
      if(r.isFinal){ text=r[0].transcript.trim().toLowerCase(); idx=i; }
    }
    if(!text || idx<=lastIdx) return;
    const h = hash(text); if(h===lastHash) return;
    lastIdx=idx; lastHash=h;
    onWords(text.split(/\s+/));
  };
  recognition.onend = ()=>{ if(listening) startASR(); };
  recognition.onerror = (err)=> console.warn('ASR error', err);
  return recognition;
}
export function startASR(){ if(!recognition) return; listening=true; try{recognition.start();}catch{} }
export function stopASR(){ listening=false; try{recognition.stop();}catch{} }