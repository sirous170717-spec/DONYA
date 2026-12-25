const photos={
 one:["assets/one-01.jpg","assets/one-02.jpg","assets/one-03.jpg","assets/one-04.jpg","assets/one-05.jpg","assets/one-06.jpg","assets/one-07.jpg","assets/one-08.jpg","assets/one-09.jpg"],
 two:["assets/two-01.jpg","assets/two-02.jpg","assets/two-03.jpg"],
 three:["assets/three-01.jpg"],
 four:["assets/four-01.jpg"]
};
const captions={one:"اولین قاب‌های قصه‌ی دنیا 💗",two:"قدم‌های تازه و خنده‌های شیرین 🌸",three:"قصه‌ی قشنگ دنیا ادامه دارد 🌷",four:"چهار سال پر از خاطره و عشق 👑"};
const gallery=document.getElementById("gallery"), caption=document.getElementById("galleryCaption");
function showGroup(group){
 gallery.innerHTML="";
 (photos[group]||[]).forEach((src,i)=>{
   const card=document.createElement("button");card.className="photo";card.type="button";card.setAttribute("aria-label","نمایش عکس خاطره");
   const img=document.createElement("img");img.src=src;img.alt="خاطره‌ای از دنیا";img.loading="lazy";
   card.appendChild(img);card.addEventListener("click",()=>{const overlay=document.createElement("div");overlay.className="lightbox";overlay.innerHTML=`<button aria-label="بستن">×</button><img src="${src}" alt="خاطره‌ای از دنیا">`;Object.assign(overlay.style,{position:"fixed",inset:"0",background:"#24171ddd",zIndex:"30",display:"grid",placeItems:"center",padding:"22px"});const big=overlay.querySelector("img");Object.assign(big.style,{maxWidth:"min(92vw,700px)",maxHeight:"82vh",objectFit:"contain",border:"7px solid white",borderRadius:"5px"});const close=overlay.querySelector("button");Object.assign(close.style,{position:"absolute",top:"15px",right:"20px",fontSize:"34px",color:"white",background:"transparent",border:"0"});overlay.addEventListener("click",e=>{if(e.target===overlay||e.target===close)overlay.remove()});document.body.appendChild(overlay)});
   gallery.appendChild(card);
 });
 caption.textContent=captions[group];
 document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.group===group));
}
document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>showGroup(t.dataset.group)));
showGroup("one");
document.getElementById("enterBtn").addEventListener("click",()=>{
 const name=document.getElementById("visitorName").value.trim();
 const msg=name?`خوش اومدی ${name} جان! درهای قصر به روی تو بازه ✨`:"به قصر دنیای کوچولو خوش اومدی! ✨";
 const btn=document.getElementById("enterBtn");btn.innerHTML="خوش اومدی! ♡";btn.setAttribute("aria-label",msg);
 document.getElementById("story").scrollIntoView({behavior:"smooth"});
});
document.getElementById("confettiBtn").addEventListener("click",()=>{
 const box=document.getElementById("confetti");box.innerHTML="";
 for(let i=0;i<42;i++){const s=document.createElement("i");s.textContent=["✦","✧","✿","♡"][Math.floor(Math.random()*4)];s.style.left=Math.random()*100+"%";s.style.animationDelay=Math.random()*.8+"s";s.style.fontSize=(12+Math.random()*18)+"px";box.appendChild(s)}
 setTimeout(()=>box.innerHTML="",4000);
});
document.querySelectorAll("#starGarden button").forEach((b,i)=>b.addEventListener("click",()=>{
 document.getElementById("gardenFeedback").textContent=["آرزوی اولت به سوی دنیا پرواز کرد ✨","یک ستاره‌ی دیگر برای لبخند دنیا 🌟","امیدواریم این آرزو قشنگ برآورده شود 💗","باغ آرزوها روشن‌تر شد ✨","یک دنیا خوشبختی برای دنیا 👑"][i];
 b.textContent="★";b.style.color="#d6a64f";
}));
/* Original, gentle chime loop. Audio starts only after the visitor taps the music control. */
let audioCtx=null,osc=null,gain=null,musicOn=false,timer=null,step=0;
const notes=[523.25,659.25,783.99,659.25,587.33,698.46,880,698.46];
function playNote(){
 if(!musicOn||!audioCtx)return;
 const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type="sine";o.frequency.value=notes[step++%notes.length];g.gain.setValueAtTime(.0001,audioCtx.currentTime);g.gain.exponentialRampToValueAtTime(.035,audioCtx.currentTime+.08);g.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+.9);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+1);
}
document.getElementById("musicToggle").addEventListener("click",async()=>{
 const button=document.getElementById("musicToggle");
 if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();
 if(audioCtx.state==="suspended")await audioCtx.resume();
 musicOn=!musicOn;button.innerHTML=musicOn?"♫ <span>موسیقی روشن</span>":"♫ <span>موسیقی</span>";
 if(musicOn){playNote();timer=setInterval(playNote,850)}else{clearInterval(timer)}
});

// Secure guest gifts: public endpoint returns sender names only; private content requires admin token.
const API=(window.DONYA_API_BASE||'').replace(/\/$/,'');
const giftForm=document.getElementById('giftForm');
const giftType=document.getElementById('giftType');
const messageWrap=document.getElementById('giftMessageWrap');
const fileWrap=document.getElementById('giftFileWrap');
const giftStatus=document.getElementById('giftStatus');
const publicNames=document.getElementById('publicGiftNames');
let adminToken=sessionStorage.getItem('donyaAdminToken')||'';
function apiReady(){return API && !API.includes('YOUR-DONYA-SERVER');}
function giftFields(){const fileMode=giftType.value!=='text';messageWrap.hidden=fileMode;fileWrap.hidden=!fileMode;document.getElementById('giftMessage').required=!fileMode;document.getElementById('giftFile').required=fileMode;}
giftType.addEventListener('change',giftFields);giftFields();
async function loadPublicGiftNames(){
 if(!apiReady()){publicNames.innerHTML='<p>برای فعال‌شدن ثبت هدیه، سرور سایت باید یک‌بار راه‌اندازی شود.</p>';return;}
 try{const r=await fetch(API+'/api/gifts/names');if(!r.ok)throw Error();const data=await r.json();publicNames.innerHTML='';if(!data.gifts.length){publicNames.innerHTML='<p>هنوز هدیه‌ای ثبت نشده؛ اولین هدیه می‌تواند مال تو باشد! 💗</p>';return;}data.gifts.forEach(g=>{const el=document.createElement('span');el.className='public-gift-name';el.textContent='🎁 '+g.sender;publicNames.appendChild(el);});}
 catch{publicNames.innerHTML='<p>فعلاً ارتباط با بخش هدیه‌ها برقرار نشد.</p>';}
}
loadPublicGiftNames();
giftForm.addEventListener('submit',async e=>{
 e.preventDefault();if(!apiReady()){giftStatus.textContent='بخش هدیه‌ها هنوز به سرور متصل نشده است.';return;}
 const submit=document.getElementById('giftSubmit');submit.disabled=true;giftStatus.textContent='در حال ثبت هدیه...';
 try{const fd=new FormData();fd.append('sender',document.getElementById('giftSender').value.trim());fd.append('type',giftType.value);if(giftType.value==='text')fd.append('message',document.getElementById('giftMessage').value.trim());else fd.append('file',document.getElementById('giftFile').files[0]);
 const r=await fetch(API+'/api/gifts',{method:'POST',body:fd});const d=await r.json();if(!r.ok)throw Error(d.error||'ثبت هدیه انجام نشد.');giftForm.reset();giftFields();giftStatus.textContent='هدیه‌ات با موفقیت برای دنیا ثبت شد. ممنون از مهربونیت! 💗';loadPublicGiftNames();}
 catch(err){giftStatus.textContent=err.message||'خطا در ثبت هدیه.';}finally{submit.disabled=false;}
});
const adminLoginForm=document.getElementById('adminLoginForm');
adminLoginForm.addEventListener('submit',async e=>{e.preventDefault();const status=document.getElementById('adminStatus');if(!apiReady()){status.textContent='سرور هنوز راه‌اندازی نشده است.';return;}status.textContent='در حال بررسی...';try{const r=await fetch(API+'/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:document.getElementById('adminPassword').value})});const d=await r.json();if(!r.ok)throw Error(d.error||'رمز نادرست است.');adminToken=d.token;sessionStorage.setItem('donyaAdminToken',adminToken);status.textContent='ورود موفق بود.';document.getElementById('adminPanel').hidden=false;document.getElementById('adminLoginForm').closest('details').open=false;loadPrivateGifts();}catch(err){status.textContent=err.message;}});
async function loadPrivateGifts(){const box=document.getElementById('privateGiftList');box.textContent='در حال دریافت هدیه‌ها...';try{const r=await fetch(API+'/api/admin/gifts',{headers:{Authorization:'Bearer '+adminToken}});if(r.status===401)throw Error('نشست مدیر منقضی شده؛ دوباره وارد شو.');const d=await r.json();box.innerHTML='';if(!d.gifts.length){box.textContent='هنوز هدیه‌ای دریافت نشده است.';return;}d.gifts.forEach(g=>{const card=document.createElement('article');card.className='private-gift';const title=document.createElement('h4');title.textContent='🎁 '+g.sender+' · '+(g.type==='text'?'پیام متنی':g.type==='audio'?'پیام صوتی':'موسیقی');const date=document.createElement('small');date.textContent=new Date(g.createdAt).toLocaleString('fa-IR');card.append(title,date);if(g.type==='text'){const msg=document.createElement('p');msg.textContent=g.message;card.appendChild(msg);}else{const audio=document.createElement('audio');audio.controls=true;audio.src=API+g.fileUrl;card.appendChild(audio);}box.appendChild(card);});}catch(err){box.textContent=err.message;}}
document.getElementById('adminLogout').addEventListener('click',()=>{adminToken='';sessionStorage.removeItem('donyaAdminToken');document.getElementById('adminPanel').hidden=true;document.getElementById('adminPassword').value='';});
if(adminToken){document.getElementById('adminPanel').hidden=false;loadPrivateGifts();}
