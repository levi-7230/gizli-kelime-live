import express from 'express';
import http from 'node:http';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const app = express();
app.use(express.json({ limit: '32kb' }));
app.use(express.static('public'));
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });
const PORT = Number(process.env.PORT || 10000);
const CREATOR = (process.env.TIKTOK_USERNAME || 'user54319464346545444').replace(/^@/, '');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || 'change-this-token';

// Starter question bank. Replace/add entries in this array; answers are normalized for Turkish letters.
const questions = [
 {level:'KOLAY',q:'Dört tekerleği vardır, insanları taşır. Nedir?',a:'ARABA'},
 {level:'KOLAY',q:'Gökyüzünde gündüz gördüğümüz, dünyamızı aydınlatan nedir?',a:'GÜNEŞ'},
 {level:'ORTA',q:'Kışın yağan, beyaz ve soğuk yağış nedir?',a:'KAR'},
 {level:'KOLAY',q:'Miyav diye ses çıkaran evcil hayvan nedir?',a:'KEDİ'},
 {level:'ZOR',q:'Dünyanın en büyük okyanusunun adı nedir?',a:'PASİFİK OKYANUSU'},
 {level:'ORTA',q:'Bir yılda kaç ay vardır?',a:'12'},
 {level:'KOLAY',q:'Kitap okumak için kullanılan, harflerden oluşan şey nedir?',a:'KELİME'},
 {level:'ORTA',q:'Türkiye Cumhuriyeti hangi yılda ilan edildi?',a:'1923'},
 {level:'ZOR',q:'Işığın boşluktaki hızı yaklaşık saniyede kaç kilometredir?',a:'300000'},
 {level:'KOLAY',q:'Bal yapan böcek nedir?',a:'ARI'},
 {level:'ORTA',q:'Dünya’nın doğal uydusunun adı nedir?',a:'AY'},
 {level:'ZOR',q:'Periyodik tabloda O harfi hangi elementi gösterir?',a:'OKSİJEN'},
 {level:'KOLAY',q:'Yağmurdan korunmak için açtığımız eşya nedir?',a:'ŞEMSİYE'},
 {level:'ORTA',q:'Bir üçgenin kaç kenarı vardır?',a:'3'},
 {level:'ZOR',q:'İnsan vücudundaki en büyük organ hangisidir?',a:'DERİ'},
 {level:'KOLAY',q:'Süt veren çiftlik hayvanı nedir?',a:'İNEK'},
 {level:'ORTA',q:'Türkiye’nin başkenti neresidir?',a:'ANKARA'},
 {level:'ZOR',q:'Suyun kimyasal formülü nedir?',a:'H2O'},
 {level:'KOLAY',q:'Zamanı gösteren duvar eşyası nedir?',a:'SAAT'},
 {level:'ORTA',q:'Güneş sisteminde Güneş’e en yakın gezegen hangisidir?',a:'MERKÜR'}
];
let qIndex = 0, question = null, solved = false, countdown = null, live = null;
let scores = new Map(), recent = [], liveStatus = 'Bağlı değil';
const clients = new Set();
function norm(s='') { return String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').toLocaleUpperCase('tr-TR').replace(/İ/g,'I').replace(/[^A-Z0-9]/g,''); }
function avatarFrom(user) {
  if (!user || typeof user !== 'object') return '';
  const candidates = [];
  const walk = (o, depth=0) => { if (!o || typeof o !== 'object' || depth>4) return; for (const [k,v] of Object.entries(o)) { if (typeof v === 'string' && /^https?:\/\//i.test(v) && /(avatar|profile|picture|head|image)/i.test(k)) candidates.push(v); else if (Array.isArray(v)) { for (const x of v) if (typeof x==='string' && /^https?:\/\//i.test(x)) candidates.push(x); } else if (v && typeof v==='object') walk(v,depth+1); } };
  walk(user); return candidates[0] || '';
}
function publicState() { return {type:'state',question,solved,leaderboard:[...scores.values()].sort((a,b)=>b.points-a.points).slice(0,20),recent:recent.slice(-8),liveStatus,creator:CREATOR}; }
function broadcast(obj=publicState()) { const s=JSON.stringify(obj); for (const c of clients) if(c.readyState===1) c.send(s); }
function emitEvent(type, data) { broadcast({type,...data}); broadcast(); }
function setQuestion(index) { clearTimeout(countdown); qIndex = (index + questions.length) % questions.length; question = {...questions[qIndex],number:qIndex+1,total:questions.length}; solved=false; broadcast(); }
function nextQuestion() { setQuestion(qIndex+1); }
function award({name,uid,avatar,answer,source='tiktok'}) {
  if (!question || solved || norm(answer)!==norm(question.a)) return false;
  solved=true; const key=String(uid || name || 'izleyici'); const old=scores.get(key)||{id:key,name:name||'İzleyici',avatar:'',points:0};
  old.name=name||old.name; old.avatar=avatar||old.avatar; old.points+=10; scores.set(key,old);
  const winner={name:old.name,avatar:old.avatar,points:10,total:old.points,answer:question.a,source};
  recent.push({name:old.name,answer,correct:true}); if(recent.length>30) recent.shift();
  emitEvent('winner', {winner}); countdown=setTimeout(nextQuestion,5000); return true;
}
function processComment(data) {
  const user=data?.user||{}; const name=user.nickname || user.displayId || user.uniqueId || 'İzleyici';
  const uid=user.id || user.displayId || name; const comment=String(data?.content ?? data?.comment ?? '').trim();
  if(!comment) return;
  const item={name,comment,avatar:avatarFrom(user),at:Date.now()}; recent.push({name,answer:comment,correct:false}); if(recent.length>30) recent.shift();
  if(!solved && question && norm(comment)===norm(question.a)) award({name,uid,avatar:item.avatar,answer:comment});
  else broadcast({type:'comment',item});
}
async function connectTikTok() {
  if(live) { try { await live.disconnect(); } catch {} live=null; }
  liveStatus='Bağlanıyor…'; broadcast();
  live=new TikTokLiveConnection(CREATOR);
  live.on(WebcastEvent.CHAT, processComment);
  live.on(ControlEvent.ERROR, ({info,exception})=>{liveStatus='Bağlantı hatası: '+(info||exception?.message||'Bilinmeyen hata');broadcast();});
  try { await live.connect(); liveStatus='Canlı yayına bağlı'; broadcast(); }
  catch(e) { liveStatus='Bağlanamadı: '+e.message; broadcast(); }
}
function authorized(req,res,next) { if(req.headers['x-admin-token']!==ADMIN_TOKEN) return res.status(401).json({error:'Yönetici anahtarı gerekli'}); next(); }
app.get('/health',(_,res)=>res.json({ok:true}));
app.get('/api/state',(_,res)=>res.json(publicState()));
app.post('/api/connect',authorized,async(_,res)=>{ await connectTikTok(); res.json({ok:true,status:liveStatus}); });
app.post('/api/next',authorized,(_,res)=>{ nextQuestion(); res.json({ok:true}); });
app.post('/api/end',authorized,(_,res)=>{ clearTimeout(countdown); solved=true; broadcast({type:'ended',leaderboard:[...scores.values()].sort((a,b)=>b.points-a.points)}); res.json({ok:true}); });
app.post('/api/reset',authorized,(_,res)=>{ clearTimeout(countdown); scores=new Map(); setQuestion(0); res.json({ok:true}); });
app.post('/api/test-comment',authorized,(req,res)=>{ processComment({content:req.body.comment,user:{nickname:req.body.name||'Deneme İzleyici',displayId:req.body.name||'deneme',id:'demo-'+(req.body.name||'deneme'),avatarThumb:req.body.avatar||''}}); res.json({ok:true}); });
wss.on('connection',ws=>{ clients.add(ws); ws.send(JSON.stringify(publicState())); ws.on('close',()=>clients.delete(ws)); });
setQuestion(0);
server.listen(PORT,'0.0.0.0',()=>console.log(`Gizli Kelime server listening on ${PORT}; TikTok @${CREATOR}`));
