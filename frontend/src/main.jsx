import React, {useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Mic,Volume2,ShieldCheck,Users,History,AlertTriangle,CheckCircle2,Wallet,Languages,Activity,Plus,Phone,ArrowRight,LoaderCircle} from 'lucide-react';
import './style.css';

const API='/api';
const LANGS=[['en-IN','English'],['hi-IN','हिन्दी'],['kn-IN','ಕನ್ನಡ'],['ta-IN','தமிழ்'],['te-IN','తెలుగు'],['ml-IN','മലയാളം'],['mr-IN','मराठी']];
const COPY={
'en-IN':{greet:'Namaste! I am Vaani.',sub:'Your voice-first payment companion.',hint:'Try saying: “Pay 500 rupees to Rahul Sharma”',listen:'Tap to speak',listening:'Listening…',ready:'Ready to listen',noise:'If the room is noisy, move closer to your phone and speak slowly.',contacts:'Saved people',history:'Recent activity',privacy:'Your UPI PIN is never spoken or stored.',amount:'Amount',recipient:'Recipient',confirm:'To authorize, say the full phrase shown below.',cancel:'Cancel payment',pay:'Confirm with voice',success:'Demo payment successful',demo:'SIMULATED — no money moved'},
'hi-IN':{greet:'नमस्ते! मैं वाणी हूँ।',sub:'आपकी आवाज़ से भुगतान सहायक।',hint:'कहें: राहुल शर्मा को 500 रुपये भेजें',listen:'बोलने के लिए दबाएँ',listening:'सुन रही हूँ…',ready:'सुनने के लिए तैयार',noise:'शोर होने पर फ़ोन के पास आकर धीरे बोलें।',contacts:'सहेजे गए लोग',history:'हाल की गतिविधि',privacy:'आपका UPI PIN कभी बोला या सेव नहीं किया जाता।',amount:'राशि',recipient:'प्राप्तकर्ता',confirm:'भुगतान के लिए नीचे दिया गया पूरा वाक्य बोलें।',cancel:'भुगतान रद्द करें',pay:'आवाज़ से पुष्टि करें',success:'डेमो भुगतान सफल',demo:'केवल सिमुलेशन — पैसे नहीं भेजे गए'},
'kn-IN':{greet:'ನಮಸ್ಕಾರ! ನಾನು ವಾಣಿ.',sub:'ನಿಮ್ಮ ಧ್ವನಿ ಆಧಾರಿತ ಪಾವತಿ ಸಹಾಯಕ.',hint:'ಹೀಗೆ ಹೇಳಿ: ರಾಹುಲ್ ಶರ್ಮಾಗೆ 500 ರೂಪಾಯಿ ಪಾವತಿಸಿ',listen:'ಮಾತನಾಡಲು ಒತ್ತಿರಿ',listening:'ಕೇಳುತ್ತಿದ್ದೇನೆ…',ready:'ಕೇಳಲು ಸಿದ್ಧ',noise:'ಶಬ್ದವಿದ್ದರೆ ಫೋನ್ ಹತ್ತಿರ ಬಂದು ನಿಧಾನವಾಗಿ ಮಾತನಾಡಿ.',contacts:'ಉಳಿಸಿದ ಸಂಪರ್ಕಗಳು',history:'ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ',privacy:'ನಿಮ್ಮ UPI PIN ಅನ್ನು ಕೇಳುವುದಿಲ್ಲ ಅಥವಾ ಸಂಗ್ರಹಿಸುವುದಿಲ್ಲ.',amount:'ಮೊತ್ತ',recipient:'ಸ್ವೀಕರಿಸುವವರು',confirm:'ದೃಢೀಕರಿಸಲು ಕೆಳಗಿನ ಪೂರ್ಣ ವಾಕ್ಯವನ್ನು ಹೇಳಿ.',cancel:'ರದ್ದುಮಾಡಿ',pay:'ಧ್ವನಿಯಿಂದ ದೃಢೀಕರಿಸಿ',success:'ಡೆಮೋ ಪಾವತಿ ಯಶಸ್ವಿ',demo:'ಸಿಮ್ಯುಲೇಶನ್ — ಹಣ ವರ್ಗಾಯಿಸಿಲ್ಲ'},
}
COPY['ta-IN']={greet:'வணக்கம்! நான் வாணி.',sub:'உங்கள் குரல் வழி பண உதவியாளர்.',hint:'சொல்லுங்கள்: ராகுல் ஷர்மாவுக்கு 500 ரூபாய் அனுப்பு',listen:'பேச அழுத்தவும்',listening:'கேட்கிறேன்…',ready:'கேட்கத் தயார்',noise:'சத்தம் இருந்தால் கைப்பேசிக்கு அருகில் மெதுவாகப் பேசுங்கள்.',contacts:'சேமித்தவர்கள்',history:'சமீபத்திய செயல்கள்',privacy:'உங்கள் UPI PIN கேட்கப்படாது அல்லது சேமிக்கப்படாது.',amount:'தொகை',recipient:'பெறுநர்',confirm:'கீழே உள்ள முழு உறுதிப்படுத்தல் வாக்கியத்தைச் சொல்லுங்கள்.',cancel:'கட்டணத்தை ரத்துசெய்',pay:'குரல் மூலம் உறுதிப்படுத்து',success:'டெமோ கட்டணம் வெற்றி',demo:'சோதனை மட்டும் — பணம் அனுப்பப்படவில்லை'};
COPY['te-IN']={greet:'నమస్కారం! నేను వాణిని.',sub:'మీ వాయిస్ చెల్లింపు సహాయకురాలు.',hint:'ఇలా చెప్పండి: రాహుల్ శర్మకు 500 రూపాయలు పంపు',listen:'మాట్లాడటానికి నొక్కండి',listening:'వింటున్నాను…',ready:'వినడానికి సిద్ధంగా ఉంది',noise:'శబ్దం ఉంటే ఫోన్ దగ్గరగా వచ్చి నెమ్మదిగా మాట్లాడండి.',contacts:'సేవ్ చేసిన వ్యక్తులు',history:'ఇటీవలి లావాదేవీలు',privacy:'మీ UPI PIN అడగబడదు లేదా నిల్వ చేయబడదు.',amount:'మొత్తం',recipient:'గ్రహీత',confirm:'క్రింద ఉన్న పూర్తి నిర్ధారణ వాక్యాన్ని చెప్పండి.',cancel:'చెల్లింపును రద్దు చేయండి',pay:'వాయిస్‌తో నిర్ధారించండి',success:'డెమో చెల్లింపు విజయవంతం',demo:'సిమ్యులేషన్ మాత్రమే — డబ్బు బదిలీ కాలేదు'};
COPY['ml-IN']={greet:'നമസ്കാരം! ഞാൻ വാണിയാണ്.',sub:'നിങ്ങളുടെ ശബ്ദത്തിലൂടെയുള്ള പേയ്‌മെന്റ് സഹായി.',hint:'പറയുക: രാഹുൽ ശർമ്മയ്ക്ക് 500 രൂപ അയയ്ക്കൂ',listen:'സംസാരിക്കാൻ അമർത്തുക',listening:'കേൾക്കുന്നു…',ready:'കേൾക്കാൻ തയ്യാറാണ്',noise:'ശബ്ദമുണ്ടെങ്കിൽ ഫോണിനടുത്ത് വന്ന് പതുക്കെ സംസാരിക്കുക.',contacts:'സേവ് ചെയ്ത ആളുകൾ',history:'സമീപകാല പ്രവർത്തനം',privacy:'നിങ്ങളുടെ UPI PIN ചോദിക്കുകയോ സൂക്ഷിക്കുകയോ ചെയ്യില്ല.',amount:'തുക',recipient:'സ്വീകർത്താവ്',confirm:'താഴെയുള്ള പൂർണ്ണ സ്ഥിരീകരണ വാചകം പറയുക.',cancel:'പേയ്‌മെന്റ് റദ്ദാക്കുക',pay:'ശബ്ദം ഉപയോഗിച്ച് സ്ഥിരീകരിക്കുക',success:'ഡെമോ പേയ്‌മെന്റ് വിജയിച്ചു',demo:'സിമുലേഷൻ മാത്രം — പണം കൈമാറിയിട്ടില്ല'};
COPY['mr-IN']={greet:'नमस्कार! मी वाणी आहे.',sub:'तुमची आवाजावर आधारित पेमेंट सहाय्यक.',hint:'असे सांगा: राहुल शर्माला 500 रुपये पाठवा',listen:'बोलण्यासाठी दाबा',listening:'ऐकत आहे…',ready:'ऐकण्यासाठी तयार',noise:'आवाज असल्यास फोनजवळ येऊन हळू बोला.',contacts:'जतन केलेले लोक',history:'अलीकडील व्यवहार',privacy:'तुमचा UPI PIN विचारला किंवा साठवला जात नाही.',amount:'रक्कम',recipient:'प्राप्तकर्ता',confirm:'खालील पूर्ण पुष्टी वाक्य बोला.',cancel:'पेमेंट रद्द करा',pay:'आवाजाने पुष्टी करा',success:'डेमो पेमेंट यशस्वी',demo:'फक्त सिम्युलेशन — पैसे पाठवले नाहीत'};
const CONFIRM={ 'en-IN':(a,n)=>`Confirm payment of ${a} rupees to ${n}`, 'hi-IN':(a,n)=>`${n} को ${a} रुपये का भुगतान करने की पुष्टि करें`, 'kn-IN':(a,n)=>`${n} ಅವರಿಗೆ ${a} ರೂಪಾಯಿ ಪಾವತಿಯನ್ನು ದೃಢೀಕರಿಸಿ`, 'ta-IN':(a,n)=>`${n} க்கு ${a} ரூபாய் பணம் செலுத்துவதை உறுதிப்படுத்தவும்`, 'te-IN':(a,n)=>`${n} కు ${a} రూపాయల చెల్లింపును నిర్ధారించండి`, 'ml-IN':(a,n)=>`${n} ന് ${a} രൂപ പണമടയ്ക്കുന്നത് സ്ഥിരീകരിക്കുക`, 'mr-IN':(a,n)=>`${n} यांना ${a} रुपये देयकाची पुष्टी करा` };
const fallback={greet:'Hello! I am Vaani.',sub:'Your voice-first payment companion.',hint:'Try: “Pay 500 rupees to Rahul Sharma”',listen:'Tap to speak',listening:'Listening…',ready:'Ready to listen',noise:'In a noisy room, move closer and speak slowly.',contacts:'Saved people',history:'Recent activity',privacy:'Your UPI PIN is never spoken or stored.',amount:'Amount',recipient:'Recipient',confirm:'Say the complete confirmation phrase below.',cancel:'Cancel payment',pay:'Confirm with voice',success:'Demo payment successful',demo:'SIMULATED — no money moved'};
const formatAmount=value=>Number(value).toFixed(Number.isInteger(Number(value))?0:2);

const normalizeSpeech=value=>String(value||'').normalize('NFKC').toLocaleLowerCase().replace(/[.,!?;:'"“”‘’()₹]/g,' ').replace(/\s+/g,' ').trim();
const asciiSpeechDigits=value=>Array.from(String(value||'')).map(ch=>{const cp=ch.codePointAt(0);for(const base of [0x0966,0x0CE6,0x0BE6,0x0C66,0x0D66])if(cp>=base&&cp<=base+9)return String(cp-base);return ch;}).join('');
const localizedFiveHundred={
 'en-IN':['five hundred','five hundred rupees'],
 'hi-IN':['पाँच सौ','पांच सौ','पाचशे'],
 'kn-IN':['ಐದು ನೂರು','ಐನೂರು'],
 'ta-IN':['ஐநூறு','ஐந்து நூறு'],
 'te-IN':['ఐదు వందలు','ఐదువందలు'],
 'ml-IN':['അഞ്ഞൂറ്','അഞ്ഞൂറു'],
 'mr-IN':['पाचशे','पाचशे रुपये']
};
const localizedIntent={
 'en-IN':['confirm','confirmed','yes','go ahead','i agree','i confirm','pay now'],
 'hi-IN':['पुष्टि','पुष्ट करें','हाँ','हां','भुगतान करें','भेजें','करें'],
 'kn-IN':['ದೃಢೀಕರಿಸಿ','ಹೌದು','ಪಾವತಿಸಿ','ಮಾಡಿ'],
 'ta-IN':['உறுதிப்படுத்து','ஆம்','செலுத்து','சரி'],
 'te-IN':['నిర్ధారించు','అవును','చెల్లించు','సరే'],
 'ml-IN':['സ്ഥിരീകരിക്കുക','അതെ','അടയ്ക്കുക','ശരി'],
 'mr-IN':['पुष्टी','होय','देयक करा','ठीक आहे']
};
const recipientAliases={
 'Rahul Sharma':['rahul sharma','राहुल शर्मा','ರಾಹುಲ್ ಶರ್ಮಾ','ராகுல் சர்மா','రాహుల్ శర్మ','രാഹുൽ ശർമ്മ','राहुल शर्मा']
};
function validateSpokenConfirmation(heard,draft,language){
 const raw=normalizeSpeech(asciiSpeechDigits(heard));
 const amount=Number(draft.amount);
 const digitAmounts=(raw.match(/\d+(?:[.,]\d{1,2})?/g)||[]).map(v=>Number(v.replace(',','.')));
 const aliases=localizedFiveHundred[language]||[];
 if(Math.abs(amount-500)<0.001&&aliases.some(v=>raw.includes(normalizeSpeech(v))))digitAmounts.push(500);
 const hasAmount=digitAmounts.some(v=>Number.isFinite(v)&&Math.abs(v-amount)<0.001);
 const name=normalizeSpeech(draft.recipient);
 const known=recipientAliases[draft.recipient]||[draft.recipient];
 const hasRecipient=known.some(v=>v&&raw.includes(normalizeSpeech(v)));
 const hasIntent=(localizedIntent[language]||localizedIntent['en-IN']).some(v=>raw.includes(normalizeSpeech(v)));
 return {ok:hasIntent&&hasAmount&&hasRecipient,hasIntent,hasAmount,hasRecipient};
}

const speak=(text,lang)=>{if(!('speechSynthesis'in window))return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang=lang;u.rate=.88;u.pitch=1;window.speechSynthesis.speak(u)};
function App(){
 const [lang,setLang]=useState('en-IN'),[contacts,setContacts]=useState([]),[history,setHistory]=useState([]),[listening,setListening]=useState(false),[busy,setBusy]=useState(false),[draft,setDraft]=useState(null),[result,setResult]=useState(null),[message,setMessage]=useState(''),[transcript,setTranscript]=useState(''),[noise,setNoise]=useState(false),[tab,setTab]=useState('home');
 const [newName,setNewName]=useState(''),[newUpi,setNewUpi]=useState(''),[newPhone,setNewPhone]=useState(''),[typedConfirmation,setTypedConfirmation]=useState(''),[ap2Mandate,setAp2Mandate]=useState(null);const recognition=useRef(null);const audioStream=useRef(null);const idempotency=useRef('');
 const t=COPY[lang]||fallback;
 async function request(path,options={}){const res=await fetch(API+path,{headers:{'Content-Type':'application/json'},...options});const data=await res.json();if(!res.ok)throw new Error(data.detail||'Something went wrong');return data;}
 async function refresh(){try{setContacts(await request('/contacts'));setHistory(await request('/transactions'));}catch(e){setMessage('Cannot reach the local payment service. Please refresh the page.');}}
 useEffect(()=>{refresh();return()=>{window.speechSynthesis?.cancel();audioStream.current?.getTracks().forEach(x=>x.stop());};},[]);
 function parseCommand(raw){
   const toAsciiDigits=value=>Array.from(value).map(ch=>{const cp=ch.codePointAt(0);for(const base of [0x0966,0x0CE6,0x0BE6,0x0C66,0x0D66])if(cp>=base&&cp<=base+9)return String(cp-base);return ch;}).join('');
   const text=toAsciiDigits(raw.trim());
   const amountMatch=text.match(/(?:₹|rs\.?\s*)?([\d]+(?:\.[\d]{1,2})?)(?:\s*(?:rupees?|rs|रुपये|ರೂಪಾಯಿ|ரூபாய்|రూపాయలు|രൂപ))?/i);
   const amount=amountMatch?Number(amountMatch[1]):null;
   let recipient=text;
   if(amountMatch) recipient=text.replace(amountMatch[0]," ");
   recipient=recipient.replace(/\b(pay|send|transfer|to|please|rupees?|rs|only|for|பணம்|அனுப்பு|పంపు|పంపండి|भेजें|भेजो|रुपये|ರೂಪಾಯಿ|ಪಾವತಿಸಿ|ಕಳುಹಿಸಿ|ಕೊಡಿ|അയക്കൂ|നൽകൂ)\b/gi," ");
   recipient=recipient.replace(/[,:]/g," ").replace(/\s+/g," ").trim();
   const match=contacts.find(c=>recipient.toLowerCase().includes(c.name.toLowerCase())||text.toLowerCase().includes(c.name.toLowerCase()));
   if(match) return {amount,recipient:match.name};
   const phone=recipient.match(/(?:\+91[ -]?)?[6-9]\d{9}/);
   const upi=recipient.match(/[A-Za-z0-9._-]{2,256}@[A-Za-z0-9.-]{2,64}/);
   const destination=phone?phone[0].replace(/\D/g,""):upi?upi[0]:recipient;
   return {amount,recipient:destination,method:phone?"phone":upi?"upi":undefined};
 }
 async function prepare(raw,confidence=1){setBusy(true);setMessage('');setResult(null);try{const parsed=parseCommand(raw);if(!parsed.amount||parsed.amount<=0)throw new Error('I could not identify the amount. Please say an amount, for example 500 rupees.');if(!parsed.recipient||parsed.recipient.length<2)throw new Error('Say a saved recipient name, a 10-digit mobile number, or a UPI ID.');const d=await request('/prepare',{method:'POST',body:JSON.stringify({...parsed,language:lang,confidence})});setDraft(d);setTypedConfirmation('');setTranscript(raw);setTab('home');speak(d.spoken_summary,lang);}catch(e){setMessage(e.message);speak(e.message,lang);}finally{setBusy(false);}}
 async function startListening(){setMessage('');setNoise(false);setDraft(null);setResult(null);const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){setMessage('Speech recognition is not available in this browser. Use current Chrome or Edge, or type your request.');return;}
 if(Speech.available){try{const availability=await Speech.available({langs:[lang],quality:'command'});if(availability==='unavailable'){setMessage(`This browser does not currently offer speech recognition for ${LANGS.find(x=>x[0]===lang)?.[1]||lang}. Try another browser or use typed payment.`);return;}}catch(e){/* Older browser implementation: attempt recognition and handle its error. */}}
 try{audioStream.current=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});}catch(e){setMessage('Microphone permission is needed. You can still use the text payment option.');return;}
 const r=new Speech();recognition.current=r;r.lang=lang;r.continuous=false;r.interimResults=true;r.maxAlternatives=5;let final='';setListening(true);r.onresult=(event)=>{let interim='';for(let i=event.resultIndex;i<event.results.length;i++){if(event.results[i].isFinal){final+=event.results[i][0].transcript;const conf=event.results[i][0].confidence||0.8;setTranscript(final);prepare(final,conf);stopListening();return;}else interim+=event.results[i][0].transcript;}setTranscript(interim);};r.onerror=(e)=>{setListening(false);audioStream.current?.getTracks().forEach(x=>x.stop());if(e.error==='no-speech')setMessage('I did not hear you. Please try again in a quieter place.');else if(e.error==='language-not-supported')setMessage(`Your browser speech service does not support ${LANGS.find(x=>x[0]===lang)?.[1]||lang} on this device. Use typed payment or try another browser.`);else if(e.error==='not-allowed')setMessage('Microphone access was blocked. Allow microphone access in your browser site settings.');else setMessage(`Speech recognition error (${e.error||'unknown'}). Check your connection, microphone and browser language support.`);};r.onend=()=>{setListening(false);audioStream.current?.getTracks().forEach(x=>x.stop());};r.start();}
 function stopListening(){try{recognition.current?.stop();}catch{}setListening(false);audioStream.current?.getTracks().forEach(x=>x.stop());}
 async function confirmPayment(phrase){if(!draft)return;setBusy(true);setAp2Mandate(null);try{const authorization=await request('/ap2/authorize',{method:'POST',body:JSON.stringify({payment_token:draft.token,user_consent:true,spoken_confirmation:phrase||typedConfirmation,consent_method:'explicit-voice-or-typed-confirmation'})});setAp2Mandate(authorization);const data=await request('/pay',{method:'POST',body:JSON.stringify({payment_token:draft.token,spoken_confirmation:phrase||typedConfirmation,idempotency_key:crypto.randomUUID()})});setResult(data);setDraft(null);setTypedConfirmation('');await refresh();speak(`${t.success}. ${data.amount} rupees to ${data.recipient}. ${t.demo}`,lang);}catch(e){setMessage(e.message);speak(e.message,lang);}finally{setBusy(false);}}
 async function cancelPayment(){if(!draft)return;setBusy(true);try{await request('/cancel',{method:'POST',body:JSON.stringify({payment_token:draft.token})});setDraft(null);setTypedConfirmation('');setMessage('Payment cancelled. No money was moved.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
 function voiceConfirm(){if(!draft)return;const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){setMessage('Voice confirmation is unavailable. Use the full confirmation phrase in the text box.');return;}const r=new Speech();r.lang=lang;r.continuous=false;r.interimResults=false;r.maxAlternatives=5;recognition.current=r;setListening(true);r.onresult=(e)=>{const alternatives=Array.from(e.results[0]||[]).map(x=>x.transcript);const heard=alternatives.find(v=>validateSpokenConfirmation(v,draft,lang).ok)||alternatives[0]||'';setTranscript(heard);const check=validateSpokenConfirmation(heard,draft,lang);if(check.ok){const canonical='Confirm payment of '+formatAmount(draft.amount)+' rupees to '+draft.recipient;confirmPayment(canonical);}else{const missing=[!check.hasIntent?'confirmation intent':null,!check.hasAmount?'amount':null,!check.hasRecipient?'recipient':null].filter(Boolean).join(', ');setMessage('I heard “'+heard+'”. Could not verify '+missing+'. No payment was made. Please repeat the full confirmation or type it.');speak('The confirmation did not match. No payment was made. Please repeat or type the confirmation.',lang);}setListening(false);};r.onerror=(e)=>{setListening(false);if(e.error==='language-not-supported')setMessage('Voice confirmation for '+(LANGS.find(x=>x[0]===lang)?.[1]||lang)+' is not supported by this browser. Use typed confirmation.');else setMessage('Confirmation was unclear. No payment was made. Please try again or type the phrase.');};r.onend=()=>setListening(false);r.start();}
 async function addContact(e){e.preventDefault();try{if(!newPhone.trim()&&!newUpi.trim())throw new Error('Enter either a mobile number or a UPI ID.');await request('/contacts',{method:'POST',body:JSON.stringify({name:newName,phone:newPhone.trim()||undefined,upi_id:newUpi.trim()||undefined})});setNewName('');setNewUpi('');setNewPhone('');setMessage('Contact saved. It is marked unverified in this demo.');refresh();}catch(e){setMessage(e.message);}}
 const [manual,setManual]=useState('');
 return <div className="app">
<header className="top">
<div className="brand">
<div className="logo">வ</div>
<div>
<b>VaaniPay <span>AI</span>
</b>
<small>Payments made simple by voice</small>
</div>
</div>
<div className="top-right">
<span className="demo-pill">
<i/> DEMO MODE</span>
<select value={lang} onChange={e=>setLang(e.target.value)} aria-label="Choose language">{LANGS.map(([v,n])=>
<option key={v} value={v}>{n}</option>)}</select>
</div>
</header>
 <main>
<section className="welcome">
<div>
<div className="eyebrow">
<ShieldCheck size={14}/> ACCESSIBLE • SECURE • VOICE FIRST</div>
<h1>{t.greet}</h1>
<p>{t.sub}</p>
</div>
<div className="welcome-icon">
<Volume2 size={28}/>
</div>
</section>
 <nav className="tabs">
<button className={tab==='home'?'active':''} onClick={()=>setTab('home')}>
<Wallet size={17}/> Pay</button>
<button className={tab==='contacts'?'active':''} onClick={()=>setTab('contacts')}>
<Users size={17}/> {t.contacts}</button>
<button className={tab==='history'?'active':''} onClick={()=>setTab('history')}>
<History size={17}/> {t.history}</button>
</nav>
 {tab==='home'&&<>
<section className="voice-card">
<div className={`pulse ${listening?'live':''}`}>
<div className="pulse-inner">
<Mic size={35}/>
</div>
</div>
<h2>{listening?t.listening:t.ready}</h2>
<p>{transcript||t.hint}</p>
<button className="listen-btn" onClick={listening?stopListening:startListening} disabled={busy}>{busy?<LoaderCircle className="spin"/>:listening?<Activity/>:<Mic/>}{listening?'Stop listening':t.listen}</button>
<div className="noise-note">
<Activity size={15}/>{t.noise}</div>
</section>
 <section className="manual">
<label htmlFor="command">Or type a payment request</label>
<div className="manual-row">
<input id="command" value={manual} onChange={e=>setManual(e.target.value)} placeholder="Pay 500 rupees to Rahul Sharma"/>
<button onClick={()=>{prepare(manual,1);setManual('');}} disabled={!manual.trim()||busy}>
<ArrowRight/>
</button>
</div>
</section>
 {message&&<div className="alert">
<AlertTriangle size={18}/>
<span>{message}</span>
<button onClick={()=>setMessage('')}>×</button>
</div>}
 {draft&&<section className="confirm-card">
<div className="section-title">
<ShieldCheck/>
<div>
<b>Review payment</b>
<small>Nothing is paid until confirmation is complete</small>
</div>
</div>
<div className="amount">₹{Number(draft.amount).toLocaleString('en-IN')}</div>
<div className="detail">
<span>{t.recipient}</span>
<b>{draft.recipient}</b>
</div>
<div className="detail">
<span>{draft.method==='phone'?'Mobile number':'UPI ID'}</span>
<b>{draft.destination||draft.upi_id}</b>
</div>
<div className="detail">
<span>Account reference</span>
<b>{draft.masked_account}</b>
</div>
<div className="warning">
<ShieldCheck size={17}/> Check the recipient and amount carefully. Never speak your UPI PIN.</div>
<div className="warning"><ShieldCheck size={17}/> AP2-inspired payment intent: a consent-gated mandate will be recorded after you confirm. Demo authorization only.</div>
<div className="phrase">
<small>{t.confirm}</small>
<b>“{CONFIRM[lang](formatAmount(draft.amount),draft.recipient)}”</b>
</div>
<input aria-label="Type the full confirmation phrase" value={typedConfirmation} onChange={e=>setTypedConfirmation(e.target.value)} placeholder={CONFIRM[lang](formatAmount(draft.amount),draft.recipient)} />
<button className="confirm-btn" onClick={()=>confirmPayment()} disabled={busy||!typedConfirmation.trim()}>Confirm typed phrase</button>
<button className="confirm-btn" onClick={voiceConfirm} disabled={busy||listening}>
<Mic size={18}/>{listening?'Listening for confirmation':t.pay}</button>
<button className="cancel-btn" onClick={cancelPayment} disabled={busy}> {t.cancel}</button>
</section>}
 {result&&<section className="success-card">
<CheckCircle2 size={38}/>
<h2>{t.success}</h2>
<b>₹{result.amount} → {result.recipient}</b>
<p>{result.message}</p>
{ap2Mandate&&<div className="detail"><span>AP2-inspired mandate</span><b>{ap2Mandate.mandate.mandate_id}</b><small>{ap2Mandate.status} · SHA-256 {ap2Mandate.payload_sha256.slice(0,16)}…</small></div>}
<small>Reference: {result.transaction_id}</small>
<button onClick={()=>setResult(null)}>Done</button>
</section>}</>}
 {tab==='contacts'&&<section className="panel">
<div className="section-title">
<Users/>
<div>
<b>Saved recipients</b>
<small>Save a contact by mobile number or UPI ID</small>
</div>
</div>{contacts.map(c=>
<div className="contact" key={c.id}>
<div className="avatar">{c.name[0]}</div>
<div className="contact-info">
<b>{c.name}</b>
<small>{c.destination||c.upi_id||c.phone} · {c.method|| (c.phone?'phone':'upi')}</small>
</div>
<span className={c.verified?'verified':'unverified'}>{c.verified?'Demo verified':'Needs verification'}</span>
</div>)}<form className="add-form" onSubmit={addContact}>
<h3>
<Plus size={17}/> Add recipient</h3>
<input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Full name" required/>
<input value={newPhone} onChange={e=>setNewPhone(e.target.value)} placeholder="10-digit mobile number" inputMode="numeric"/>
<input value={newUpi} onChange={e=>setNewUpi(e.target.value)} placeholder="UPI ID (name@bank)"/>
<button type="submit">Save contact</button>
<small>New contacts are marked unverified. Demo payment to a direct phone number or UPI ID is format-checked only; recipient ownership is not verified.</small>
</form>{message&&<div className="alert">{message}</div>}</section>}
 {tab==='history'&&<section className="panel">
<div className="section-title">
<History/>
<div>
<b>Payment activity</b>
<small>Recent simulated transactions</small>
</div>
</div>{history.length===0?<div className="empty">
<Wallet size={32}/>
<b>No payments yet</b>
<p>Your completed demo payments will appear here.</p>
</div>:history.map(tx=>
<div className="transaction" key={tx.id}>
<div>
<b>{tx.recipient}</b>
<small>{new Date(tx.created_at).toLocaleString()}</small>
<small>{tx.id}</small>
</div>
<div className="tx-amount">₹{tx.amount.toLocaleString('en-IN')}<small>{tx.status}</small>
</div>
</div>)}</section>}
 <section className="trust">
<div>
<ShieldCheck/>
<span>
<b>Safety first</b>
<small>{t.privacy}</small>
</span>
</div>
<div>
<Phone/>
<span>
<b>Designed for everyone</b>
<small>Large controls, spoken prompts and seven language options.</small>
</span>
</div>
</section>
</main>
 <footer>VaaniPay AI · Prototype for demonstration only · Not a banking application</footer>
</div>
}

createRoot(document.getElementById('root')).render(<App/>);
