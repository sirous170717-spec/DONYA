import express from 'express';
import helmet from 'helmet';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';

const app=express();
const PORT=process.env.PORT||3000;
const ADMIN_PASSWORD=process.env.ADMIN_PASSWORD||'';
const TOKEN_SECRET=process.env.TOKEN_SECRET||'';
const ALLOWED_ORIGIN=process.env.ALLOWED_ORIGIN||'*';
const DATA_DIR=process.env.DATA_DIR||'/var/data';
const UPLOAD_DIR=path.join(DATA_DIR,'uploads');
const DB_FILE=path.join(DATA_DIR,'gifts.json');
if(!ADMIN_PASSWORD||ADMIN_PASSWORD.length<12||!TOKEN_SECRET||TOKEN_SECRET.length<32){console.error('Set ADMIN_PASSWORD (12+ chars) and TOKEN_SECRET (32+ chars) environment variables.');process.exit(1);}
await fs.mkdir(UPLOAD_DIR,{recursive:true});
try{await fs.access(DB_FILE)}catch{await fs.writeFile(DB_FILE,'[]','utf8');}
app.disable('x-powered-by');app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));
app.use((req,res,next)=>{const origin=req.headers.origin;if(ALLOWED_ORIGIN==='*'||origin===ALLOWED_ORIGIN){res.setHeader('Access-Control-Allow-Origin',ALLOWED_ORIGIN==='*'?'*':origin);res.setHeader('Vary','Origin');}res.setHeader('Access-Control-Allow-Headers','Content-Type, Authorization');res.setHeader('Access-Control-Allow-Methods','GET, POST, OPTIONS');if(req.method==='OPTIONS')return res.sendStatus(204);next();});
app.use(express.json({limit:'10kb'}));
const upload=multer({storage:multer.diskStorage({destination:UPLOAD_DIR,filename:(req,file,cb)=>cb(null,crypto.randomUUID()+path.extname(file.originalname).toLowerCase())}),limits:{fileSize:12*1024*1024,files:1},fileFilter:(req,file,cb)=>{if(!file.mimetype.startsWith('audio/'))return cb(new Error('فقط فایل صوتی مجاز است.'));cb(null,true);}});
const publicLimiter=rateLimit({windowMs:15*60*1000,limit:8,standardHeaders:true,legacyHeaders:false});
const loginLimiter=rateLimit({windowMs:15*60*1000,limit:5,standardHeaders:true,legacyHeaders:false});
const b64=x=>Buffer.from(x).toString('base64url');
function makeToken(){const payload=b64(JSON.stringify({role:'admin',exp:Date.now()+8*60*60*1000}));const sig=crypto.createHmac('sha256',TOKEN_SECRET).update(payload).digest('base64url');return payload+'.'+sig;}
function auth(req,res,next){try{const token=(req.headers.authorization||'').replace(/^Bearer\s+/i,'');const [payload,sig]=token.split('.');const expected=crypto.createHmac('sha256',TOKEN_SECRET).update(payload||'').digest();const actual=Buffer.from(sig||'','base64url');if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected))throw Error();const data=JSON.parse(Buffer.from(payload,'base64url').toString());if(data.role!=='admin'||data.exp<Date.now())throw Error();next();}catch{return res.status(401).json({error:'اجازه دسترسی ندارید؛ دوباره وارد شوید.'});}}
async function readGifts(){return JSON.parse(await fs.readFile(DB_FILE,'utf8'));}
async function writeGifts(gifts){const tmp=DB_FILE+'.tmp';await fs.writeFile(tmp,JSON.stringify(gifts,null,2));await fs.rename(tmp,DB_FILE);}
app.get('/health',(req,res)=>res.json({ok:true,service:'DONYA gifts'}));
app.get('/api/gifts/names',async(req,res)=>{try{const gifts=await readGifts();res.setHeader('Cache-Control','no-store');res.json({gifts:gifts.map(g=>({sender:g.sender}))});}catch{res.status(500).json({error:'خطای دریافت اطلاعات'});}});
app.post('/api/gifts',publicLimiter,upload.single('file'),async(req,res)=>{try{const sender=String(req.body.sender||'').trim().slice(0,40);const type=String(req.body.type||'');if(!sender||!['text','audio','music'].includes(type))return res.status(400).json({error:'اطلاعات هدیه کامل نیست.'});let message='';let fileName='';if(type==='text'){message=String(req.body.message||'').trim().slice(0,1500);if(!message)return res.status(400).json({error:'متن پیام خالی است.'});if(req.file)await fs.unlink(req.file.path).catch(()=>{});}else{if(!req.file)return res.status(400).json({error:'فایل صوتی را انتخاب کن.'});fileName=path.basename(req.file.filename);}
const gifts=await readGifts();if(gifts.length>=2000)return res.status(429).json({error:'ظرفیت ثبت هدیه تکمیل شده است.'});const gift={id:crypto.randomUUID(),sender,type,message,fileName,createdAt:new Date().toISOString()};gifts.push(gift);await writeGifts(gifts);res.status(201).json({ok:true});}catch(err){if(req.file)await fs.unlink(req.file.path).catch(()=>{});res.status(500).json({error:'ثبت هدیه انجام نشد.'});}});
app.post('/api/admin/login',loginLimiter,(req,res)=>{const supplied=Buffer.from(String(req.body.password||''));const expected=Buffer.from(ADMIN_PASSWORD);if(supplied.length!==expected.length||!crypto.timingSafeEqual(supplied,expected))return res.status(401).json({error:'رمز مدیریت درست نیست.'});res.setHeader('Cache-Control','no-store');res.json({token:makeToken()});});
app.get('/api/admin/gifts',auth,async(req,res)=>{try{const gifts=await readGifts();res.setHeader('Cache-Control','no-store');res.json({gifts:gifts.map(g=>({...g,fileUrl:g.fileName?'/api/admin/audio/'+encodeURIComponent(g.fileName):null}))});}catch{res.status(500).json({error:'خطای دریافت هدیه‌ها'});}});
app.get('/api/admin/audio/:name',auth,async(req,res)=>{const name=path.basename(req.params.name);if(!/^[a-f0-9-]+\.(mp3|wav|ogg|m4a|aac|webm|mp4)$/i.test(name))return res.sendStatus(404);const file=path.join(UPLOAD_DIR,name);try{await fs.access(file);res.setHeader('Cache-Control','no-store');res.sendFile(file);}catch{res.sendStatus(404);}});
app.use((err,req,res,next)=>{if(err instanceof multer.MulterError)return res.status(400).json({error:err.code==='LIMIT_FILE_SIZE'?'حجم فایل باید کمتر از ۱۲ مگابایت باشد.':'فایل قابل قبول نیست.'});res.status(400).json({error:err.message||'درخواست نامعتبر است.'});});
app.listen(PORT,()=>console.log('DONYA gifts API listening on '+PORT));
