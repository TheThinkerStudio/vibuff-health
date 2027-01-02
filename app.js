/* VIBUFF — zero-build, responsive fitness tracker.
   Production: Supabase Auth REST + PostgREST with RLS. Demo: localStorage only.
   Never include a service_role / secret key in this client-side code. */
(function () {
'use strict';
const cfg = window.VITALFIT_CONFIG || {};
const isConfigured = /^https:\/\/[^\s]+\.supabase\.co\/?$/.test((cfg.supabaseUrl || '').trim()) && (cfg.supabaseAnonKey || '').trim().length > 15;
const BASE = (cfg.supabaseUrl || '').replace(/\/$/, '');
const PUBLIC_KEY = cfg.supabaseAnonKey || '';
// Link trong email đăng nhập mở trang /vibuff/, trang đó chuyển tiếp vào app và giữ nguyên phần sau dấu #.
const AUTH_REDIRECT = 'https://thethinkerstudio.github.io/vibuff/';
// Thư mục của trang quản lý (kho vibuff): shop-config.js, privacy.html, ảnh sản phẩm.
const SITE_DIR = '/vibuff/';
const SESSION_KEY = 'vitalfit_session_v1';
const DEMO_KEY = 'vitalfit_local_demo_v1';
const TABLES = ['body_measurements','workout_entries','nutrition_entries','wellness_entries'];
const state = {
  mode: 'live', user: null, page: 'dashboard', authTab: 'login', recovery: false,
  profile: null, admin: false, mobileMore: false, programDay: 1, videoExercise: null,
  records: {body_measurements:[],workout_entries:[],nutrition_entries:[],wellness_entries:[]},
  coachList: [], coachUserId: null, coachRecords: null, pending: false
};
const $ = s => document.querySelector(s);
const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n = v => v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v);
const nf = (v, d=1) => v==null || Number.isNaN(Number(v)) ? '—' : Number(v).toLocaleString('vi-VN',{maximumFractionDigits:d});
const today = () => {let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const daysAgo = k => {const d=new Date();d.setDate(d.getDate()-k);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const dateNice = d => {if(!d)return '—';let a=String(d).slice(0,10).split('-');return a.length===3?`${a[2]}/${a[1]}/${a[0]}`:esc(d)};
const makeId = () => typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'demo-'+Date.now()+'-'+Math.floor(Math.random()*10000);
const icons = {
 activity:'<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>',
 dashboard:'<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
 dumbbell:'<path d="m6.5 6.5 11 11m-14-12 2-2 4 4-2 2-4-4Zm13 13 2-2 4 4-2 2-4-4Zm-13-9 5-5m4 13 5-5"/>',
 trending:'<polyline points="3 17 9 11 13 15 21 7"/><polyline points="15 7 21 7 21 13"/>',
 meal:'<path d="M4 3v7a3 3 0 0 0 6 0V3M7 3v18m11-18v18m0-18c-3 2-5 5-5 9h5"/>',
 heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
 users:'<path d="M16 20v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m15-18a4 4 0 0 1 0 8m7 10v-2a4 4 0 0 0-3-3.87"/><circle cx="8.5" cy="7" r="4"/>',
 arrow:'<path d="M5 12h14m-7-7 7 7-7 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 camera:'<path d="M4 7h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="4"/>',
 chevron:'<path d="m9 18 6-6-6-6"/>',
 chevronDown:'<path d="m6 9 6 6 6-6"/>',
 check:'<path d="m5 12 4 4L19 6"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 droplet:'<path d="M12 2c-3 4-7 8-7 12a7 7 0 0 0 14 0c0-4-4-8-7-12Z"/>',
 moon:'<path d="M20 15.2A8.5 8.5 0 0 1 8.8 4 8.6 8.6 0 1 0 20 15.2Z"/>',
 weight:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7a4 4 0 0 1 8 0m-4 3v4"/>',
 logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 close:'<path d="M18 6 6 18M6 6l12 12"/>',
 shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
 download:'<path d="M12 3v12m-4-4 4 4 4-4M5 17v3h14v-3"/>',
 trash:'<path d="M3 6h18m-2-1-1 16H6L5 5m4-2h6m-6 6v8m6-8v8"/>',
 external:'<path d="M14 4h6v6m0-6-9 9M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5"/>',
 flame:'<path d="M12 22c5 0 8-3.7 8-8 0-3-1.5-5-3-7-.5 3-2 4-3 4C14 6 11 3 10 2 10 7 4 10 4 15a8 8 0 0 0 8 7Z"/>',
 info:'<circle cx="12" cy="12" r="10"/><path d="M12 10v6m0-10h.01"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4.5 4.5"/>',
 rotate:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5"/>',
 chart:'<path d="M3 3v18h18M7 16l4-5 4 2 5-8"/>'
};
const I = (name, cls='') => `<svg class="icon ${esc(cls)}" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${icons[name]||icons.activity}</svg>`;
const nav = [
  ['dashboard','Tổng quan','dashboard'],['workouts','Lịch tập','dumbbell'],['progress','Số đo & tiến độ','trending'],
  ['nutrition','Dinh dưỡng','meal'],['wellness','Sức khỏe','heart'],['profile','Hồ sơ cá nhân','user']
];
const program = [
  {name:'PULL · Độ rộng lưng',focus:'Lats · Lưng trên · Tay trước',ex:[['Lat Pulldown','3 × 8–12'],['Neutral-grip Seated Row','3 × 10–12'],['Straight-arm Pulldown','3 × 12–15'],['Face Pull nhẹ','3 × 12–15'],['Incline Dumbbell Curl','2 × 10–12']]},
  {name:'PUSH · Ngực & vai',focus:'Ưu tiên chuyển động vai không đau',ex:[['Machine Chest Press','3 × 8–12'],['Incline Dumbbell Press','3 × 8–12'],['Cable Lateral Raise nhẹ','3 × 12–15'],['Rope Triceps Pushdown','3 × 10–15'],['Band External Rotation','2 × 12–15']]},
  {name:'LOWER · Chân & core',focus:'Sức mạnh chân · Ổn định thân người',ex:[['Goblet Squat','3 × 8–12'],['Romanian Deadlift','3 × 8–12'],['Leg Curl','3 × 10–15'],['Standing Calf Raise','3 × 12–15'],['Dead Bug','3 × 10 / bên']]},
  {name:'PULL · Độ dày lưng',focus:'Lưng giữa · Vai sau',ex:[['Chest-supported Row','3 × 8–12'],['Assisted Pull-up','3 × 6–10'],['Rear Delt Fly','3 × 12–15'],['Cable Row','2 × 10–12'],['Hammer Curl','3 × 10–12']]},
  {name:'UPPER · V-Taper',focus:'Vai giữa · Xô · Kiểm soát bả vai',ex:[['Neutral-grip Lat Pulldown','3 × 10–12'],['Machine Chest Press','2 × 10–12'],['Single-arm Cable Lateral Raise','3 × 12–15'],['Reverse Pec Deck','3 × 12–15'],['Wall Slide','2 × 12']]},
  {name:'LOWER · Chân & tư thế',focus:'Chân · Core · Mobility',ex:[['Leg Press','3 × 10–12'],['Split Squat','3 × 8–10 / bên'],['Seated Leg Curl','3 × 12'],['Pallof Press','3 × 12 / bên'],['Thoracic Extension','2 × 10']]}
];

const femaleProgram = [
{name:'LOWER · Glutes & legs',focus:'Mông · Đùi trước',ex:[['Barbell Hip Thrust','3 × 8–12'],['Goblet Squat','3 × 8–12'],['Leg Press','3 × 10–12'],['Machine Hip Abduction','2 × 12–15']]},
{name:'UPPER · Back & arms',focus:'Lưng · Tay · Tư thế',ex:program[0].ex.slice(0,4)},
{name:'LOWER · Posterior chain',focus:'Mông · Đùi sau',ex:[['Romanian Deadlift','3 × 8–12'],['Bulgarian Split Squat','3 × 8–10'],['Leg Curl','3 × 10–15'],['Glute Bridge','2 × 12–15']]},
{name:'UPPER · Push & posture',focus:'Ngực · Vai · Tay sau',ex:program[1].ex.slice(0,4)},
{name:'CORE · Stability',focus:'Core · Vận động nhẹ',ex:[['Dead Bug','3 × 10 / bên'],['Pallof Press','3 × 12 / bên'],['Wall Slide','2 × 12']]},
{name:'FULL BODY · Technique',focus:'Toàn thân · Tạ nhẹ',ex:[['Goblet Squat','2 × 10'],['Cable Row','2 × 12'],['Glute Bridge','2 × 12'],['Machine Chest Press','2 × 10']]}
];
const videoLibrary = {'Romanian Deadlift':['_oyxCn2iSjU',0],'Barbell Hip Thrust':['3ryh7PNhz3E',126],'Glute Bridge':['3ryh7PNhz3E',283],'Bulgarian Split Squat':['3ryh7PNhz3E',376],'Machine Hip Abduction':['3ryh7PNhz3E',500]};
function videoPanel(title){const v=videoLibrary[title];const search='https://www.youtube.com/results?search_query='+encodeURIComponent(title+' exercise proper form');return `<section class="video-panel"><h3>${esc(title)} · VIDEO GUIDE</h3>${v?`<iframe title="${esc(title)}" src="https://www.youtube-nocookie.com/embed/${v[0]}?start=${v[1]}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><a href="https://www.youtube.com/watch?v=${v[0]}&t=${v[1]}s" target="_blank" rel="noopener">Mở YouTube nếu không phát được</a>`:`<p>Chưa có video được chọn. Tìm video đúng bài và dán liên kết YouTube để xem tại đây.</p><a href="${search}" target="_blank" rel="noopener">Tìm video hướng dẫn</a><div class="video-input"><input class="input" id="custom-video" placeholder="https://www.youtube.com/watch?v=..." aria-label="Liên kết YouTube"><button class="btn btn-accent" data-load-video>Phát video</button></div><div id="custom-player"></div>`}</section>`}
// --- Transport & auth ---
let refreshPromise = null;
function sessionRead(){try{return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')}catch{return null}}
function sessionSave(s){localStorage.setItem(SESSION_KEY,JSON.stringify(s))}
function errMsg(e){return e&&e.message?e.message:'Có lỗi xảy ra. Vui lòng thử lại.'}
async function request(url, method='GET', body=null, token=null, prefer=null){
  const h={'apikey':PUBLIC_KEY,'Content-Type':'application/json'};
  if(token)h.Authorization=`Bearer ${token}`;
  if(prefer)h.Prefer=prefer;
  let response;
  try{response=await fetch(url,{method,headers:h,body:body==null?undefined:JSON.stringify(body)})}
  catch{throw new Error('Không kết nối được máy chủ. Kiểm tra internet hoặc cấu hình Supabase.')}
  const raw=await response.text();let data=null;
  try{data=raw?JSON.parse(raw):null}catch{data=raw}
  if(!response.ok)throw new Error(data?.msg||data?.error_description||data?.message||data?.error||`Máy chủ trả về lỗi ${response.status}`);
  return data;
}
async function refreshSession(){
  if(refreshPromise)return refreshPromise;
  refreshPromise=(async()=>{
    const s=sessionRead();if(!s?.refresh_token)throw new Error('Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.');
    const data=await request(`${BASE}/auth/v1/token?grant_type=refresh_token`,'POST',{refresh_token:s.refresh_token});
    sessionSave({...data,expires_at:Math.floor(Date.now()/1000)+Number(data.expires_in||3600)});
    return data.access_token;
  })();
  try{return await refreshPromise}finally{refreshPromise=null}
}
async function token(){
  const s=sessionRead();if(!s?.access_token)throw new Error('Bạn cần đăng nhập để sử dụng.');
  if((s.expires_at||0)<Math.floor(Date.now()/1000)+60)return refreshSession();
  return s.access_token;
}
async function login(email,password){
  const data=await request(`${BASE}/auth/v1/token?grant_type=password`,'POST',{email,password});
  sessionSave({...data,expires_at:Math.floor(Date.now()/1000)+Number(data.expires_in||3600)});
  return data.user;
}
async function signup(email,password,full_name){return request(`${BASE}/auth/v1/signup?redirect_to=${encodeURIComponent(AUTH_REDIRECT)}`,'POST',{email,password,data:{full_name}})}
async function sendPasswordReset(email){return request(`${BASE}/auth/v1/recover?redirect_to=${encodeURIComponent(AUTH_REDIRECT)}`,'POST',{email})}
async function setNewPassword(password){return request(`${BASE}/auth/v1/user`,'PUT',{password},await token())}
async function logout(){
  if(state.mode==='live'&&isConfigured&&sessionRead()){try{await request(`${BASE}/auth/v1/logout`,'POST',{},await token())}catch{/* local logout always */}}
  localStorage.removeItem(SESSION_KEY);TABLES.forEach(t=>state.records[t]=[]);state.user=null;state.profile=null;state.admin=false;state.coachRecords=null;state.coachList=[];state.mode='live';state.page='dashboard';state.recovery=false;render();
}
async function tableGet(table, filters={},order='created_at.desc'){
  const p=new URLSearchParams();p.set('select','*');for(const [k,v] of Object.entries(filters))p.set(k,v);
  if(order)p.set('order',order);
  return request(`${BASE}/rest/v1/${table}?${p}`, 'GET',null,await token());
}
async function tableInsert(table,body){return request(`${BASE}/rest/v1/${table}`,'POST',body,await token(),'return=representation')}
async function tablePatch(table,field,value,body){
  const p=new URLSearchParams();p.set(field,`eq.${value}`);
  return request(`${BASE}/rest/v1/${table}?${p}`,'PATCH',body,await token(),'return=representation');
}
async function tableDelete(table,id){const p=new URLSearchParams();p.set('id',`eq.${id}`);return request(`${BASE}/rest/v1/${table}?${p}`,'DELETE',null,await token())}
async function enterLive(){
  const s=sessionRead();if(!s) return false;
  try{
    const user=await request(`${BASE}/auth/v1/user`,'GET',null,await token());
    if(!user?.id)throw new Error('Không thể xác minh tài khoản.');
    state.mode='live';state.user=user;
    await reloadData();return true;
  }catch(e){localStorage.removeItem(SESSION_KEY);state.user=null;state.profile=null;state.admin=false;state.recovery=false;toast(errMsg(e),true);return false}
}
async function reloadData(){
  if(state.mode==='demo'){loadDemo();return}
  const u=state.user.id;
  const results=await Promise.all([
    tableGet('profiles',{user_id:`eq.${u}`},null),
    ...TABLES.map(t=>tableGet(t,{user_id:`eq.${u}`}, t==='body_measurements'?'measured_on.desc,created_at.desc':'logged_on.desc,created_at.desc')),
    tableGet('app_admins',{user_id:`eq.${u}`},null)
  ]);
  state.profile=results[0]?.[0]||null;
  TABLES.forEach((t,i)=>{state.records[t]=results[i+1]||[]});
  state.admin=results[5]?.length>0;
  if(state.admin)await reloadCoach();
}
async function reloadCoach(){
  if(!state.admin||state.mode!=='live')return;
  state.coachList=(await tableGet('profiles',{share_with_coach:'eq.true'},'display_name.asc')).filter(p=>p.user_id!==state.user.id);
  if(!state.coachList.some(p=>p.user_id===state.coachUserId))state.coachUserId=state.coachList[0]?.user_id||null;
  await selectCoach(state.coachUserId,false);
}
async function selectCoach(id,shouldRender=true){
  state.coachUserId=id;
  if(!id){state.coachRecords=null}
  else if(state.mode==='live'){
    const [measure,workout]=await Promise.all([
      tableGet('body_measurements',{user_id:`eq.${id}`},'measured_on.desc'),
      tableGet('workout_entries',{user_id:`eq.${id}`},'logged_on.desc')
    ]);
    state.coachRecords={measurements:measure,workouts:workout};
  }
  if(shouldRender)render();
}
function demoSeed(){
  const measurements=[42,35,28,21,14,7,0].map((v,i)=>({id:makeId(),user_id:'demo-user',measured_on:daysAgo(v),weight_kg:Number((76.7-i*.24+(i%2)*.11).toFixed(1)),waist_cm:Number((85.6-i*.32).toFixed(1)),chest_cm:99+i*.1,arm_cm:33.5+i*.1,hip_cm:95,shoulder_cm:114+i*.2,thigh_cm:54.5+i*.1,calf_cm:36.5,body_fat_pct:null,note:''}));
  const workoutEntries=[1,2,3,5,7,8,10,12,14,15,17,19].map((v,i)=>({id:makeId(),user_id:'demo-user',logged_on:daysAgo(v),exercise:['Lat Pulldown','Machine Chest Press','Goblet Squat','Cable Row'][i%4],program_day:(i%6)+1,sets:3,reps:12,weight_kg:25+(i%5)*5,minutes:50,note:''}));
  const wellness=[0,1,2,3,4,5].map((v,i)=>({id:makeId(),user_id:'demo-user',logged_on:daysAgo(v),sleep_hours:Number((6.5+(i%3)*.4).toFixed(1)),water_ml:1900+i*120,steps:6200+i*400,mood:'Tốt'}));
  const nutrition=[{id:makeId(),user_id:'demo-user',logged_on:today(),food_name:'Cơm + ức gà + rau',meal_type:'Trưa',calories:620,protein_g:48,carbs_g:70,fat_g:15}];
  return {profile:{user_id:'demo-user',display_name:'Minh Anh',age_years:24,height_cm:175,target_weight_kg:73,goal:'V-Taper & giảm mỡ',share_with_coach:false},body_measurements:measurements,workout_entries:workoutEntries,nutrition_entries:nutrition,wellness_entries:wellness};
}
function loadDemo(){
  let d=null;try{d=JSON.parse(localStorage.getItem(DEMO_KEY)||'null')}catch{}
  if(!d?.profile){d=demoSeed();localStorage.setItem(DEMO_KEY,JSON.stringify(d))}
  state.profile=d.profile;TABLES.forEach(t=>state.records[t]=Array.isArray(d[t])?d[t]:[]);
}
function saveDemo(){const payload={profile:state.profile};TABLES.forEach(t=>payload[t]=state.records[t]);localStorage.setItem(DEMO_KEY,JSON.stringify(payload))}
function startDemo(){state.mode='demo';state.user={id:'demo-user',email:'demo@vitalfit.local'};state.admin=false;state.page='dashboard';loadDemo();render();toast('Đang ở chế độ trải nghiệm: chỉ lưu trên thiết bị này.')}

// --- Display helpers ---
function toast(message,isError=false){
  const root=$('#toast');if(!root)return;
  const node=document.createElement('div');node.className=`toast-message${isError?' error':''}`;node.textContent=message;root.appendChild(node);setTimeout(()=>node.remove(),4500);
}
function field(label,name,type='text',value='',extra='',required=false){
  return `<label class="input-group"><span class="field-label">${esc(label)}</span><input class="input" name="${esc(name)}" type="${esc(type)}" value="${esc(value==null?'':value)}" ${extra} ${required?'required':''}></label>`;
}
function selectField(label,name,options,value=''){
  return `<label class="input-group"><span class="field-label">${esc(label)}</span><select class="select" name="${esc(name)}">${options.map(o=>{const v=Array.isArray(o)?o[0]:o;const t=Array.isArray(o)?o[1]:o;return `<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`}).join('')}</select></label>`;
}
function empty(message='Chưa có dữ liệu. Hãy thêm mục đầu tiên của bạn.'){
  return `<div class="empty-state">${I('chart')}<p>${esc(message)}</p></div>`;
}
function sorted(table,dateKey){return [...state.records[table]].sort((a,b)=>String(b[dateKey]||'').localeCompare(String(a[dateKey]||'')))}
function latestBody(){const rows=sorted('body_measurements','measured_on'),out={...(rows[0]||{})};for(const k of ['weight_kg','waist_cm','chest_cm','arm_cm','hip_cm','body_fat_pct'])out[k]=rows.find(r=>n(r[k])!==null)?.[k]??null;out.measured_on=rows.find(r=>n(r.weight_kg)!==null)?.measured_on||null;return out}
function firstBody(){const rows=sorted('body_measurements','measured_on').reverse(),out={...(rows[0]||{})};for(const k of ['weight_kg','waist_cm','chest_cm','arm_cm','hip_cm','body_fat_pct'])out[k]=rows.find(r=>n(r[k])!==null)?.[k]??null;return out}
function sevenDayWorkouts(){return new Set(state.records.workout_entries.filter(x=>x.logged_on>=daysAgo(6)).map(x=>x.logged_on)).size}
function latestWellness(){return sorted('wellness_entries','logged_on')[0]||{}}
function sumForToday(key){return state.records.nutrition_entries.filter(x=>x.logged_on===today()).reduce((a,b)=>a+Number(b[key]||0),0)}
function lineChart(entries, xKey, yKey, unit='',height=230){
  let points=[...entries].filter(r=>n(r[yKey])!=null).sort((a,b)=>String(a[xKey]).localeCompare(String(b[xKey]))).slice(-14);
  if(!points.length)return empty('Hãy nhập số đo đầu tiên để xem biểu đồ theo thời gian.');
  const w=640,h=height,left=46,right=17,top=19,bottom=39,innerW=w-left-right,innerH=h-top-bottom;
  const ys=points.map(p=>Number(p[yKey]));let lo=Math.min(...ys),hi=Math.max(...ys);
  const pad=Math.max(.4,(hi-lo)*.33);lo-=pad;hi+=pad;
  const coords=points.map((p,i)=>({x:left+(points.length===1?innerW/2:i*innerW/(points.length-1)),y:top+(hi-Number(p[yKey]))/(hi-lo)*innerH,v:Number(p[yKey])}));
  const d=coords.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const fill=d+` L ${coords[coords.length-1].x.toFixed(1)} ${h-bottom} L ${coords[0].x.toFixed(1)} ${h-bottom} Z`;
  const grid=[0,.33,.66,1].map(t=>`<line class="chart-gridline" x1="${left}" x2="${w-right}" y1="${top+t*innerH}" y2="${top+t*innerH}"/><text class="chart-axis" x="${left-11}" y="${top+t*innerH+4}" text-anchor="end">${nf(hi-(hi-lo)*t,1)}</text>`).join('');
  const labelIndexes=[0,Math.floor((points.length-1)/2),points.length-1].filter((i,pos,a)=>a.indexOf(i)===pos);
  const label=labelIndexes.map(i=>`<text class="chart-axis" x="${coords[i].x}" y="${h-10}" text-anchor="middle">${dateNice(points[i][xKey]).slice(0,5)}</text>`).join('');
  return `<svg class="vf-chart" role="img" aria-label="Biểu đồ ${esc(yKey)}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#91c3a1" stop-opacity=".32"/><stop offset="100%" stop-color="#91c3a1" stop-opacity=".01"/></linearGradient></defs>${grid}<path fill="url(#weightGrad)" d="${fill}"/><path class="chart-line" d="${d}"/>${coords.map(p=>`<circle class="chart-dot" cx="${p.x}" cy="${p.y}" r="4.5"><title>${nf(p.v)} ${esc(unit)}</title></circle>`).join('')}${label}</svg>`;
}
const del = (table,id) => `<button type="button" class="tiny-delete" data-action="delete" data-table="${esc(table)}" data-id="${esc(id)}" aria-label="Xóa mục này" title="Xóa mục này">${I('trash','sm')}</button>`;
function recordsTable(headers,rows){return `<div class="table-scroll"><table class="data-table"><thead><tr>${headers.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`}
function recordEmptyOrTable(rows,headers){return rows.length?recordsTable(headers,rows):empty()}
function pageHeader(title,subtitle,action=''){
  return `<div class="topbar"><div><div class="page-eyebrow">VIBUFF / ${esc(title)}</div><h1>${esc(title)}</h1><p class="topbar-subtitle">${esc(subtitle)}</p></div><div class="top-actions"><span class="date-chip">${I('calendar','sm')}${dateNice(today())}</span>${action}</div></div>`;
}
function pageLayout(){
  const name=esc(state.profile?.display_name||'Thành viên');
  const active=state.page;
  const navBtn=([key,label,ico])=>`<button class="nav-item ${key===active?'active':''}" data-nav="${key}">${I(ico)}<span>${esc(label)}</span></button>`;
  return `<div class="shell"><aside class="sidebar"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VI<span class="brand-strong" style="color:#39ff99">BUFF</span></span></div><div class="sidebar-label">Không gian của bạn</div><nav>${nav.map(navBtn).join('')}${state.admin?navBtn(['coach','Huấn luyện viên','users']):''}</nav><div class="sidebar-bottom"><div class="side-tip"><span class="tag dark">${I('flame','sm')} SMALL STEPS</span><h4>Mạnh hơn một chút mỗi ngày.</h4><p>Ghi lại buổi tập hôm nay để thấy sự thay đổi sau 90 ngày.</p></div><div class="side-user"><div class="avatar">${esc(name.trim().charAt(0).toUpperCase())}</div><div style="min-width:0;flex:1"><strong>${name}</strong><span>${state.mode==='demo'?'Dữ liệu demo trên máy':state.admin?'Quản trị viên':'Tài khoản cá nhân'}</span></div><button class="btn btn-sm btn-icon btn-ghost" data-action="logout" aria-label="Đăng xuất">${I('logout','sm')}</button></div></div></aside><main class="main"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px"><div class="mobile-brand"><span class="brand-mark">${I('activity','sm')}</span>VIBUFF</div>${state.mode==='demo'?'<span class="tag gold">CHẾ ĐỘ DEMO</span>':''}</div>${getPage()}<div class="site-footer">VIBUFF · Nhật ký sức khỏe cá nhân · Không thay thế tư vấn y tế</div></main><nav class="bottom-nav" aria-label="Điều hướng di động">${[['dashboard','Tổng quan','dashboard'],['workouts','Tập luyện','dumbbell'],['progress','Tiến độ','trending'],['nutrition','Ăn uống','meal']].map(([key,label,ico])=>`<button data-nav="${key}" class="${key===active?'active':''}">${I(ico)}<span>${label}</span></button>`).join('')}<button data-action="mobile-more" class="${['profile','wellness','coach'].includes(active)?'active':''}">${I('menu')}<span>Thêm</span></button></nav>${state.mobileMore?`<div class="mobile-more" data-action="close-more"><div class="mobile-more-box"><strong>Danh mục khác</strong>${[['wellness','Sức khỏe','heart'],['profile','Hồ sơ','user'],...(state.admin?[['coach','Huấn luyện viên','users']]:[])].map(([k,t,i])=>`<button data-nav="${k}">${I(i)}${t}</button>`).join('')}<button data-action="logout">${I('logout')} Đăng xuất</button><button data-action="close-more">${I('close')} Đóng</button></div></div>`:''}</div>`;
}
function renderAuth(){
  if(state.authTab==='otp')return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span>VI<span class="brand-strong">BUFF</span></div><div class="auth-hero"><div class="auth-eyebrow">SECURE YOUR ACCOUNT</div><h1>Xác thực <em>email.</em></h1><p>Nhập mã được gửi đến hộp thư của bạn.</p></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} XÁC NHẬN EMAIL</span><h2>Nhập mã OTP</h2><p>Kiểm tra hộp thư đến hoặc Spam. Nếu chưa nhận được mã, hãy gửi lại.</p><form id="otp-form" class="auth-form">${field('Email','email','email',state.otpEmail||'','autocomplete="email"',true)}${field('Mã OTP','otp','text','','inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" minlength="6" maxlength="10"',true)}<button class="btn btn-primary full" type="submit">Xác nhận email</button></form><form id="otp-resend-form" class="auth-form" style="margin-top:16px">${field('Email nhận lại mã','email','email',state.otpEmail||'','autocomplete="email"',true)}<button class="btn btn-ghost full" type="submit">Gửi lại mã OTP</button></form><button class="btn btn-text" data-auth-tab="login">Quay lại đăng nhập</button></div></section></div>`;

  const tab=state.authTab, sign=tab==='signup', reset=tab==='reset';
  const notice=!isConfigured?`<div class="auth-notice">${I('info','sm')} Website chưa kết nối cơ sở dữ liệu. Điền Supabase URL và publishable/anon key trong <strong>config.js</strong> để sử dụng tài khoản thật.</div>`:'';
  return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VI<span class="brand-strong">BUFF</span></span></div><div class="auth-hero"><div class="auth-eyebrow">YOUR FITNESS. YOUR JOURNEY.</div><h1>Một nơi cho mọi <em>tiến bộ</em> của bạn.</h1><p>Ghi lại từng buổi tập, theo dõi số đo và chăm sóc sức khỏe dài hạn — trên mọi thiết bị.</p></div><div class="auth-foot"><div class="auth-mini"><strong>01</strong><span>Không gian riêng cho mỗi tài khoản</span></div><div class="auth-mini"><strong>90 ngày</strong><span>Nhìn rõ sự tiến bộ từng tuần</span></div></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} KHÔNG GIAN RIÊNG CỦA BẠN</span><h2>${reset?'Lấy lại mật khẩu':sign?'Tạo tài khoản mới':'Chào mừng trở lại'}</h2><p>${reset?'Nhập email đã đăng ký để nhận đường dẫn đặt mật khẩu mới.':sign?'Bắt đầu xây dựng nhật ký tập luyện dành riêng cho bạn.':'Đăng nhập để tiếp tục hành trình tốt hơn mỗi ngày.'}</p>${notice}${reset?`<form id="reset-form" class="auth-form">${field('Email đăng ký','email','email','','autocomplete="email"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>Gửi email khôi phục ${I('arrow','sm')}</button></form><button class="btn btn-text" data-auth-tab="login">Quay lại đăng nhập</button>`:`<div class="auth-tabs"><button class="${!sign?'active':''}" data-auth-tab="login">Đăng nhập</button><button class="${sign?'active':''}" data-auth-tab="signup">Đăng ký</button></div><form id="auth-form" class="auth-form">${sign?field('Tên hiển thị','full_name','text','','maxlength="60"',true):''}${field('Email','email','email','','autocomplete="email"',true)}${field('Mật khẩu','password','password','','minlength="8" autocomplete="'+(sign?'new-password':'current-password')+'"',true)}<button class="btn btn-primary full" type="submit" ${!isConfigured?'disabled':''}>${sign?'Tạo tài khoản':'Đăng nhập'} ${I('arrow','sm')}</button></form>${!sign?'<button class="btn btn-text" data-auth-tab="reset">Quên mật khẩu?</button>':''}<button type="button" class="btn btn-ghost full" style="margin-top:12px;white-space:normal" data-auth-tab="otp">Nhập mã OTP / Gửi lại mã</button><p class="small muted" style="margin-top:8px">V3.6.1 · Xác thực email bằng OTP</p>`}</div></section></div>`;
}
function renderRecovery(){
  return `<div class="auth-shell"><section class="auth-left"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VI<span class="brand-strong">BUFF</span></span></div><div class="auth-hero"><div class="auth-eyebrow">ACCOUNT RECOVERY</div><h1>Bảo mật dữ liệu <em>của bạn</em> trước tiên.</h1><p>Đặt mật khẩu mới để tiếp tục sử dụng tài khoản cá nhân.</p></div></section><section class="auth-right"><div class="auth-card"><span class="tag">${I('shield','sm')} BẢO MẬT TÀI KHOẢN</span><h2>Đặt mật khẩu mới</h2><p>Chọn mật khẩu tối thiểu 8 ký tự.</p><form id="new-password-form" class="auth-form">${field('Mật khẩu mới','password','password','','minlength="8" autocomplete="new-password"',true)}<button class="btn btn-primary" type="submit">Cập nhật mật khẩu ${I('check','sm')}</button></form></div></section></div>`;
}
function dashboardPage(){
 const current=latestBody(),first=firstBody(),well=latestWellness(),delta=n(current.weight_kg)!=null&&n(first.weight_kg)!=null?Number(current.weight_kg)-Number(first.weight_kg):null;
 const workouts=sorted('workout_entries','logged_on');
 const body=sorted('body_measurements','measured_on');
 return `${pageHeader('Tổng quan','Theo dõi sức khỏe và hành trình tập luyện của bạn.',`<button class="btn btn-primary btn-sm" data-nav="workouts">${I('plus','sm')} <span class="btn-label">Ghi buổi tập</span></button>`)}<section class="hero"><div class="hero-copy"><div class="hero-kicker">YOUR DAILY MOMENTUM</div><h2>Xin chào, ${esc((state.profile?.display_name||'bạn').split(' ')[0])}!<br>Tiếp tục giữ phong độ nhé.</h2><p>Mỗi buổi tập và mỗi lần ghi số đo đều đưa bạn gần mục tiêu hơn.</p></div><div class="hero-stat"><small>BUỔI TẬP 7 NGÀY</small><strong>${sevenDayWorkouts()}<i>/${trainingDays()}</i></strong><small>Tiến bộ bắt đầu từ sự đều đặn</small></div></section><section class="stat-grid"><div class="card stat-card"><div class="card-heading">Cân nặng hiện tại <span class="stat-icon">${I('weight')}</span></div><strong>${nf(current.weight_kg)} <span style="font-size:14px;color:#9caba3">kg</span></strong><small>${current.measured_on?'Đo ngày '+dateNice(current.measured_on):'Chưa cập nhật'}</small></div><div class="card stat-card"><div class="card-heading">Thay đổi cân nặng <span class="stat-icon">${I('trending')}</span></div><strong>${delta!=null?(delta>0?'+':'')+nf(delta):'—'} <span style="font-size:14px;color:#9caba3">kg</span></strong><small>So với số đo đầu tiên</small></div><div class="card stat-card"><div class="card-heading">Ngày tập (7 ngày) <span class="stat-icon">${I('dumbbell')}</span></div><strong>${sevenDayWorkouts()} <span style="font-size:14px;color:#9caba3">ngày</span></strong><small>${workouts.length} bài tập đã ghi trong lịch sử</small></div><div class="card stat-card"><div class="card-heading">Giấc ngủ gần nhất <span class="stat-icon">${I('moon')}</span></div><strong>${nf(well.sleep_hours)} <span style="font-size:14px;color:#9caba3">giờ</span></strong><small>${well.logged_on?'Cập nhật '+dateNice(well.logged_on):'Chưa có dữ liệu'}</small></div></section><section class="stack"><div class="card"><div class="section-head"><div><h3>Hoạt động gần đây</h3><p>Những buổi tập bạn đã hoàn thành</p></div><button class="btn btn-text btn-sm" data-nav="workouts">Xem tất cả ${I('chevron','sm')}</button></div><div class="activity-list">${workouts.slice(0,5).map(w=>`<div class="activity-item"><span class="activity-icon">${I('dumbbell','sm')}</span><div class="activity-text"><strong>${esc(w.exercise)}</strong><small>${dateNice(w.logged_on)} · ${nf(w.sets,0)} hiệp × ${nf(w.reps,0)} lần</small></div><span class="activity-number">${nf(w.weight_kg)} kg</span></div>`).join('')||empty('Chưa có buổi tập nào.')}</div></div></section><section class="quick-grid"><div class="card quick-card"><div><span class="tag">NHẬT KÝ</span><h3>Bữa ăn mỗi ngày</h3><p>Theo dõi năng lượng và protein đã nạp, không cần app riêng.</p><button class="btn btn-text btn-sm" data-nav="nutrition">Mở dinh dưỡng ${I('arrow','sm')}</button></div><div class="quick-circle">${I('meal','lg')}</div></div><div class="card quick-card"><div><span class="tag">THÓI QUEN</span><h3>Giấc ngủ & sức khỏe</h3><p>Lưu nước uống, bước chân và giấc ngủ mỗi ngày.</p><button class="btn btn-text btn-sm" data-nav="wellness">Cập nhật sức khỏe ${I('arrow','sm')}</button></div><div class="quick-circle">${I('heart','lg')}</div></div></section>`;
}
function windowVitalMale(){return program}
function workoutsPage(){
 const track=state.profile?.training_track==='female'?'female':'male'; const program=track==='female'?femaleProgram:windowVitalMale();
 const day=program[state.programDay-1],rows=sorted('workout_entries','logged_on');
 const options=program.flatMap(p=>p.ex.map(e=>e[0]));
 return `${pageHeader('Lịch tập','Giáo án tham khảo 6 buổi/tuần và nhật ký mức tạ.')}<div class="content-grid"><div class="stack"><section class="card"><div class="card-head"><h3>${track==='female'?'GLUTES & FULL BODY':'V-TAPER & STRENGTH'} · 6 BUỔI</h3><div class="track-switch"><button data-track="male" class="${track==='male'?'active':''}">NAM / V-TAPER</button><button data-track="female" class="${track==='female'?'active':''}">NỮ / FULL BODY</button></div><p>Chọn theo mục tiêu; cả hai giáo án đều dành cho mọi giới.</p><p>Chọn ngày để xem gợi ý bài tập; ngày thứ 7 dành cho nghỉ ngơi hoặc vận động nhẹ.</p></div><div class="pill-tabs">${program.map((_,i)=>`<button data-program-day="${i+1}" class="${i+1===state.programDay?'active':''}">Buổi ${i+1}</button>`).join('')}</div><div class="program-header"><div><span class="tag dark">DAY ${state.programDay} / 6</span><h3>${esc(day.name)}</h3><p>${esc(day.focus)}</p></div>${I('dumbbell','lg')}</div><div class="exercise-list">${day.ex.map(([title,rep],i)=>`<div class="exercise-item"><div class="exercise-count">${String(i+1).padStart(2,'0')}</div><div class="exercise-info"><strong>${esc(title)}</strong><small>${esc(rep)} · Nghỉ 60–120 giây</small></div><button class="btn btn-ghost btn-sm" data-video="${esc(title)}">Xem video</button></div>`).join('')}</div>${state.videoExercise?videoPanel(state.videoExercise):''}<p class="form-note">Gợi ý chung, không phải chương trình y tế cá nhân. Nếu đau vai, ngừng động tác gây đau và điều chỉnh với chuyên gia phù hợp.</p></section><section class="card"><div class="section-head"><div><h3>Lịch sử luyện tập</h3><p>Lưu số hiệp, số lần và mức tạ của từng bài.</p></div><span class="pill">${rows.length} bản ghi</span></div>${recordEmptyOrTable(rows.slice(0,35).map(w=>`<tr><td>${dateNice(w.logged_on)}</td><td><strong>${esc(w.exercise)}</strong></td><td>${nf(w.sets,0)} × ${nf(w.reps,0)}</td><td>${nf(w.weight_kg)} kg</td><td>${del('workout_entries',w.id)}</td></tr>`),['Ngày','Bài tập','Sets × Reps','Tạ',''])}</section></div><section class="card"><div class="card-head"><h3>Ghi lại bài tập</h3><p>Mỗi dòng ghi một bài tập. Bạn có thể thêm nhiều bài vào cùng một ngày.</p></div><form id="workout-form" class="form-grid">${field('Ngày tập','logged_on','date',today(),'max="'+today()+'"',true)}${selectField('Buổi trong lịch','program_day',program.map((d,i)=>[i+1,'Buổi '+(i+1)]),state.programDay)}<label class="input-group span-all"><span class="field-label">Tên bài tập</span><input class="input" name="exercise" list="exercise-list" maxlength="150" placeholder="Ví dụ: Lat Pulldown" required><datalist id="exercise-list">${[...new Set(options)].map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label>${field('Số hiệp','sets','number','3','min="1" max="30" step="1"',true)}${field('Số lần / hiệp','reps','number','12','min="1" max="200" step="1"',true)}${field('Mức tạ (kg)','weight_kg','number','','min="0" max="1000" step="0.5"')}${field('Phút tập (tùy chọn)','minutes','number','','min="0" max="600" step="1"')}<label class="input-group span-all"><span class="field-label">Ghi chú</span><textarea name="note" class="textarea" maxlength="1000" placeholder="Cảm giác, mức nặng, kỹ thuật…"></textarea></label><button type="submit" class="btn btn-primary full span-all">${I('plus','sm')} Lưu bài tập</button></form></section></div>`;
}
function progressPage(){
 const rows=sorted('body_measurements','measured_on'),c=latestBody(),f=firstBody();
 return `${pageHeader('Số đo & tiến độ','Theo dõi thay đổi cơ thể theo ngày, tuần hoặc tháng.',`<button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} <span class="btn-label">Xuất dữ liệu</span></button>`)}<div class="content-grid"><div class="stack"><section class="card"><div class="section-head"><div><h3>Thay đổi cân nặng</h3><p>Đường xu hướng 14 lần đo gần nhất</p></div><span class="pill">${rows.length} lần đo</span></div><div class="progress-summary"><div><span>Ban đầu</span><strong>${nf(f.weight_kg)} kg</strong></div><div><span>Hiện tại</span><strong>${nf(c.weight_kg)} kg</strong></div><div><span>Mục tiêu</span><strong>${nf(state.profile?.target_weight_kg)} kg</strong></div></div><div class="chart-wrap">${lineChart(rows,'measured_on','weight_kg','kg')}</div></section><section class="card"><div class="section-head"><div><h3>Lịch sử chỉ số</h3><p>Ghi theo thời gian để xem sự thay đổi thực tế.</p></div></div>${recordEmptyOrTable(rows.map(r=>`<tr><td>${dateNice(r.measured_on)}</td><td><strong>${nf(r.weight_kg)}</strong></td><td>${nf(r.waist_cm)}</td><td>${nf(r.chest_cm)}</td><td>${nf(r.arm_cm)}</td><td>${del('body_measurements',r.id)}</td></tr>`),['Ngày','Kg','Eo (cm)','Ngực (cm)','Tay (cm)',''])}</section></div><section class="card"><div class="card-head"><h3>Cập nhật số đo</h3><p>Không bắt buộc điền tất cả các ô. Nên đo trong điều kiện tương tự để dễ so sánh.</p></div><form id="measurement-form" class="form-grid">${field('Ngày đo','measured_on','date',today(),'max="'+today()+'"',true)}${field('Cân nặng (kg)','weight_kg','number','','min="20" max="400" step="0.1"')}${field('Vòng eo (cm)','waist_cm','number','','min="30" max="250" step="0.1"')}${field('Vòng ngực (cm)','chest_cm','number','','min="30" max="250" step="0.1"')}${field('Vòng mông (cm)','hip_cm','number','','min="30" max="250" step="0.1"')}${field('Bắp tay (cm)','arm_cm','number','','min="15" max="100" step="0.1"')}${field('Mỡ cơ thể (%)','body_fat_pct','number','','min="1" max="70" step="0.1"')}<label class="input-group span-all"><span class="field-label">Ghi chú</span><textarea class="textarea" name="note" maxlength="1000" placeholder="Thời điểm đo hoặc thay đổi đáng chú ý…"></textarea></label><button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu chỉ số mới</button></form></section></div>`;
}
function nutritionPage(){
 const rows=sorted('nutrition_entries','logged_on');let cals=sumForToday('calories'),proteins=sumForToday('protein_g'),carbs=sumForToday('carbs_g'),fat=sumForToday('fat_g');
 return `${pageHeader('Dinh dưỡng','Ghi lại các bữa ăn và ước tính lượng dinh dưỡng.')}<div class="content-grid"><div class="stack"><section class="card"><div class="section-head"><div><h3>Tổng dinh dưỡng hôm nay</h3><p>${dateNice(today())} · Các con số do bạn nhập, không tự ước tính.</p></div><span class="tag">DAILY INTAKE</span></div><div class="macro-tiles"><div class="macro-tile"><small>Năng lượng</small><strong>${nf(cals,0)}</strong><small>kcal</small></div><div class="macro-tile"><small>Protein</small><strong>${nf(proteins,0)}</strong><small>g</small></div><div class="macro-tile"><small>Carbs</small><strong>${nf(carbs,0)}</strong><small>g</small></div><div class="macro-tile"><small>Chất béo</small><strong>${nf(fat,0)}</strong><small>g</small></div></div>${[['Protein','protein',proteins,Math.max(proteins+carbs+fat,1)],['Carbohydrate','carbs',carbs,Math.max(proteins+carbs+fat,1)],['Chất béo','fat',fat,Math.max(proteins+carbs+fat,1)]].map(([title,cls,value,maximum])=>`<div class="macro-row"><span>${title}</span><strong>${nf(value,0)} g</strong></div><div class="macro-bar"><div class="macro-fill ${cls}" style="width:${Math.min(100,value/maximum*100)}%"></div></div>`).join('')}<p class="form-note">Biểu đồ thể hiện tỷ lệ macro đã nhập, không phải mức mục tiêu khuyến nghị.</p></section><section class="card"><div class="section-head"><div><h3>Nhật ký bữa ăn</h3><p>Thực phẩm và các số liệu bạn đã lưu.</p></div><span class="pill">${rows.length} mục</span></div>${recordEmptyOrTable(rows.slice(0,50).map(r=>`<tr><td>${dateNice(r.logged_on)}</td><td><strong>${esc(r.food_name)}</strong><div class="small muted">${esc(r.meal_type)}</div></td><td>${nf(r.calories,0)}</td><td>${nf(r.protein_g,0)}g</td><td>${del('nutrition_entries',r.id)}</td></tr>`),['Ngày','Món','Kcal','Protein',''])}</section></div><section class="card"><div class="card-head"><h3>Thêm bữa ăn</h3><p>Nhập số dinh dưỡng từ nhãn thực phẩm hoặc công cụ bạn tin cậy.</p></div><form id="nutrition-form" class="form-grid">${field('Ngày','logged_on','date',today(),'max="'+today()+'"',true)}${selectField('Bữa ăn','meal_type',['Sáng','Trưa','Tối','Phụ','Khác'])}<div class="span-all">${field('Tên món hoặc khẩu phần','food_name','text','','maxlength="150" placeholder="Ví dụ: 200g ức gà + cơm"',true)}</div>${field('Kcal','calories','number','','min="0" max="15000" step="0.1"')}${field('Protein (g)','protein_g','number','','min="0" max="1000" step="0.1"')}${field('Carbs (g)','carbs_g','number','','min="0" max="1000" step="0.1"')}${field('Chất béo (g)','fat_g','number','','min="0" max="1000" step="0.1"')}<button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu bữa ăn</button></form></section></div>`;
}
function wellnessPage(){
 const rows=sorted('wellness_entries','logged_on'),w=latestWellness();
 return `${pageHeader('Sức khỏe','Các thói quen hằng ngày hỗ trợ phục hồi và sinh hoạt.')}<div class="content-grid"><div class="stack"><section class="card"><div class="card-head"><h3>Sức khỏe gần nhất</h3><p>Nhật ký gần đây nhất: ${dateNice(w.logged_on)}</p></div><div class="wellness-grid"><div class="wellness-metric">${I('moon')}<strong>${nf(w.sleep_hours)} h</strong><p>Giấc ngủ</p></div><div class="wellness-metric">${I('droplet')}<strong>${nf(w.water_ml,0)} ml</strong><p>Nước uống</p></div><div class="wellness-metric">${I('activity')}<strong>${nf(w.steps,0)}</strong><p>Bước chân</p></div></div></section><section class="card"><div class="section-head"><div><h3>Lịch sử sức khỏe</h3><p>Giấc ngủ, nước, bước chân và cảm nhận.</p></div></div>${recordEmptyOrTable(rows.slice(0,35).map(r=>`<tr><td>${dateNice(r.logged_on)}</td><td><strong>${nf(r.sleep_hours)} h</strong></td><td>${nf(r.water_ml,0)} ml</td><td>${nf(r.steps,0)}</td><td>${esc(r.mood)}</td><td>${del('wellness_entries',r.id)}</td></tr>`),['Ngày','Ngủ','Nước','Bước','Cảm nhận',''])}</section></div><section class="card"><div class="card-head"><h3>Ghi nhật ký hằng ngày</h3><p>Không cần điền mọi chỉ số. Chỉ ghi số bạn thực sự theo dõi.</p></div><form id="wellness-form" class="form-grid">${field('Ngày','logged_on','date',today(),'max="'+today()+'"',true)}${selectField('Tâm trạng','mood',['Rất tốt','Tốt','Ổn','Mệt','Căng thẳng'],'Ổn')}${field('Ngủ (giờ)','sleep_hours','number','','min="0" max="24" step="0.1"')}${field('Nước (ml)','water_ml','number','','min="0" max="15000" step="50"')}${field('Bước chân','steps','number','','min="0" max="150000" step="1"')}<button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu sức khỏe</button></form><div class="divider"></div><div class="alert">${I('info','sm')} Ghi chép mang tính tự theo dõi và không thay thế cho việc khám, chẩn đoán hoặc điều trị y tế.</div></section></div>`;
}
function profilePage(){
 const p=state.profile||{};
 return `${pageHeader('Hồ sơ cá nhân','Cập nhật thông tin mục tiêu và quyền riêng tư.',`<button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} <span class="btn-label">Xuất dữ liệu</span></button>`)}<div class="content-grid"><div class="stack"><section class="card"><div class="section-head"><div><h3>Thông tin cá nhân</h3><p>Chỉ bạn mới có quyền chỉnh sửa hồ sơ của mình.</p></div><span class="tag">${I('shield','sm')} PRIVATE</span></div><form id="profile-form" class="form-grid">${field('Tên hiển thị','display_name','text',p.display_name||'','maxlength="60"',true)}${field('Chiều cao (cm)','height_cm','number',p.height_cm,'min="50" max="260" step="0.1"')}${field('Mục tiêu cân nặng (kg)','target_weight_kg','number',p.target_weight_kg,'min="20" max="400" step="0.1"')}<div class="span-all">${selectField('Mục tiêu của bạn','goal',['Tăng cơ & cải thiện sức khỏe','Giảm mỡ','V-Taper & giảm mỡ','Duy trì sức khỏe','Phát triển sức mạnh','Khác'],p.goal||'Tăng cơ & cải thiện sức khỏe')}</div><button class="btn btn-primary full span-all" type="submit">${I('check','sm')} Lưu hồ sơ</button></form></section><section class="card"><div class="card-head"><h3>Quyền riêng tư & chia sẻ</h3><p>Thông tin liên quan sức khỏe thuộc về bạn.</p></div><div class="settings-section"><div class="toggle-line"><div><h4>Cho phép huấn luyện viên xem tiến độ</h4><p class="hint">Chỉ quản trị viên được cấp quyền, và chỉ đọc số đo cơ thể cùng nhật ký tập. Không chia sẻ bữa ăn hoặc nhật ký ngủ.</p></div><input type="checkbox" id="coach-share" class="switch" role="switch" ${p.share_with_coach?'checked':''} ${state.mode==='demo'?'disabled':''} aria-label="Chia sẻ số đo với huấn luyện viên"></div>${state.mode==='demo'?'<p class="hint">Chức năng chia sẻ chỉ hoạt động sau khi kết nối Supabase và đăng nhập thật.</p>':''}</div><div class="divider"></div><div class="settings-section"><h4>Xuất dữ liệu cá nhân</h4><p class="hint">Tải về một tệp JSON chứa hồ sơ và các nhật ký của chính bạn.</p><button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} Xuất tệp JSON</button></div></section></div><section class="card"><div class="card-head"><h3>Trạng thái tài khoản</h3><p>Cách bạn đăng nhập và nơi dữ liệu được lưu.</p></div><div class="stack"><div><span class="field-label">Email</span><p style="margin-top:5px">${esc(state.user?.email||'')}</p></div><div><span class="field-label">Lưu dữ liệu</span><p style="margin-top:5px">${state.mode==='demo'?'Trình duyệt hiện tại (localStorage)':'Supabase Database + phân quyền RLS'}</p></div><div><span class="field-label">Quyền tài khoản</span><p style="margin-top:5px">${state.admin?'Quản trị viên / huấn luyện viên':'Thành viên cá nhân'}</p></div><div class="alert warning">${I('info','sm')} ${state.mode==='demo'?'Dữ liệu demo không đồng bộ lên máy khác. Tránh nhập dữ liệu sức khỏe nhạy cảm vào chế độ này.':'Dữ liệu của bạn được lưu trên dịch vụ Supabase; hãy bật xác nhận email và sử dụng mật khẩu mạnh. Xuất dữ liệu định kỳ để lưu bản sao.'}</div><button class="btn btn-ghost" data-action="logout">${I('logout','sm')} ${state.mode==='demo'?'Thoát bản demo':'Đăng xuất'}</button>${state.mode==='demo'?`<button class="btn btn-danger" data-action="reset-demo">${I('trash','sm')} Đặt lại dữ liệu mẫu</button>`:''}</div></section></div>`;
}
function coachPage(){
 if(!state.admin)return dashboardPage();
 const selected=state.coachList.find(p=>p.user_id===state.coachUserId),data=state.coachRecords;
 return `${pageHeader('Huấn luyện viên','Chỉ xem thành viên đã tự nguyện bật chia sẻ số đo và lịch tập.',`<button class="btn btn-ghost btn-sm" data-action="refresh-coach">${I('rotate','sm')} <span class="btn-label">Làm mới</span></button>`)}<div class="content-grid"><section class="card"><div class="section-head"><div><h3>Thành viên đồng ý chia sẻ</h3><p>Truy cập chỉ đọc, không chỉnh sửa nhật ký của người khác.</p></div><span class="pill">${state.coachList.length} người</span></div><div class="coach-list">${state.coachList.map(p=>`<button class="coach-user ${p.user_id===state.coachUserId?'active':''}" data-coach-user="${esc(p.user_id)}"><span class="avatar">${esc((p.display_name||'?').charAt(0))}</span><span class="coach-name">${esc(p.display_name)}</span>${I('chevron','sm')}</button>`).join('')||empty('Chưa có thành viên nào bật chia sẻ. Quyền truy cập mặc định luôn bị tắt.')}</div></section><div class="stack">${selected&&data?`<section class="card"><div class="card-head"><h3>Tiến độ · ${esc(selected.display_name)}</h3><p>${esc(selected.goal)} · Đã đồng ý chia sẻ</p></div><div class="chart-wrap">${lineChart(data.measurements,'measured_on','weight_kg','kg')}</div><div class="divider"></div><div class="progress-summary"><div><span>Số lần đo</span><strong>${data.measurements.length}</strong></div><div><span>Bài đã tập</span><strong>${data.workouts.length}</strong></div><div><span>Mục tiêu (kg)</span><strong>${nf(selected.target_weight_kg)}</strong></div></div></section><section class="card"><div class="card-head"><h3>Buổi tập gần đây</h3></div>${data.workouts.length?data.workouts.slice(0,5).map(w=>`<div class="activity-item" style="margin-bottom:11px"><span class="activity-icon">${I('dumbbell','sm')}</span><div class="activity-text"><strong>${esc(w.exercise)}</strong><small>${dateNice(w.logged_on)}</small></div><span class="activity-number">${nf(w.weight_kg)} kg</span></div>`).join(''):empty('Thành viên này chưa có lịch tập.')}</section>`:`<section class="card">${empty('Chọn một thành viên để xem tiến độ đã được cho phép.')}</section>`}<div class="alert">${I('shield','sm')} Thành viên có thể tắt quyền chia sẻ bất kỳ lúc nào. Cơ sở dữ liệu kiểm tra quyền ở mỗi truy vấn.</div></div></div>`;
}
function getPage(){switch(state.page){case 'workouts':return workoutsPage();case 'progress':return progressPage();case 'nutrition':return nutritionPage();case 'wellness':return wellnessPage();case 'profile':return profilePage();case 'coach':return coachPage();default:return dashboardPage()}}
function render(){document.title=`${{dashboard:'Tổng quan',workouts:'Lịch tập',progress:'Tiến độ',nutrition:'Dinh dưỡng',wellness:'Sức khỏe',profile:'Hồ sơ',coach:'Huấn luyện viên'}[state.page]||'Đăng nhập'} · Vibuff`;$('#app').innerHTML=state.recovery?renderRecovery():state.user?pageLayout():renderAuth();document.querySelectorAll('.v3-exrow.completed .input').forEach(el=>el.disabled=true)}

// --- Actions ---
function values(form){return Object.fromEntries(new FormData(form).entries())}
function numericFields(payload,keys){for(const k of keys)payload[k]=n(payload[k]);return payload}
function asRecord(formId,data){
 switch(formId){
  case 'measurement-form':return numericFields({measured_on:data.measured_on,weight_kg:data.weight_kg,waist_cm:data.waist_cm,chest_cm:data.chest_cm,hip_cm:data.hip_cm,arm_cm:data.arm_cm,body_fat_pct:data.body_fat_pct,note:data.note||''},['weight_kg','waist_cm','chest_cm','hip_cm','arm_cm','body_fat_pct']);
  case 'workout-form':return numericFields({logged_on:data.logged_on,exercise:data.exercise.trim(),program_day:data.program_day,sets:data.sets,reps:data.reps,weight_kg:data.weight_kg,minutes:data.minutes,note:data.note||''},['program_day','sets','reps','weight_kg','minutes']);
  case 'nutrition-form':return numericFields({logged_on:data.logged_on,food_name:data.food_name.trim(),meal_type:data.meal_type,calories:data.calories,protein_g:data.protein_g,carbs_g:data.carbs_g,fat_g:data.fat_g},['calories','protein_g','carbs_g','fat_g']);
  case 'wellness-form':return numericFields({logged_on:data.logged_on,mood:data.mood,sleep_hours:data.sleep_hours,water_ml:data.water_ml,steps:data.steps},['sleep_hours','water_ml','steps']);
  default:return data;
 }
}
function tableByForm(form){return ({'measurement-form':'body_measurements','workout-form':'workout_entries','nutrition-form':'nutrition_entries','wellness-form':'wellness_entries'})[form]}
async function handleSave(formId,data){
 if(formId==='profile-form'){
  const payload=numericFields({display_name:(data.display_name||'').trim(),height_cm:data.height_cm,target_weight_kg:data.target_weight_kg,goal:data.goal},['height_cm','target_weight_kg']);
  if(!payload.display_name)throw new Error('Hãy nhập tên hiển thị.');
  if(state.mode==='demo'){state.profile={...state.profile,...payload};saveDemo()}
  else {const response=await tablePatch('profiles','user_id',state.user.id,payload);state.profile=response?.[0]||{...state.profile,...payload}}
  state.programDay=1;toast('Đã cập nhật hồ sơ.');render();return;
 }
 const table=tableByForm(formId);if(!table) return;
 const payload=asRecord(formId,data);
 if(table==='body_measurements'&&Object.keys(payload).filter(k=>!['measured_on','note'].includes(k)).every(k=>payload[k]==null))throw new Error('Hãy nhập ít nhất một số đo.');
 if(table==='wellness_entries'&&payload.sleep_hours==null&&payload.water_ml==null&&payload.steps==null)throw new Error('Hãy nhập ít nhất một chỉ số sức khỏe.');
 if(table==='nutrition_entries'&&['calories','protein_g','carbs_g','fat_g'].every(k=>payload[k]==null))throw new Error('Hãy nhập ít nhất một chỉ số dinh dưỡng.');
 payload.user_id=state.user.id;
 if(state.mode==='demo'){
  state.records[table].unshift({...payload,id:makeId(),created_at:new Date().toISOString()});saveDemo();
 } else {
  const result=await tableInsert(table,payload);state.records[table].unshift(...(result||[]));
 }
 toast('Đã lưu thành công.');render();
}
async function handleDelete(table,id){
 if(!TABLES.includes(table))return;
 if(!window.confirm('Xóa mục này khỏi nhật ký? Thao tác không thể hoàn tác.'))return;
 if(state.mode==='demo'){state.records[table]=state.records[table].filter(x=>String(x.id)!==String(id));saveDemo()}
 else {await tableDelete(table,id);state.records[table]=state.records[table].filter(x=>String(x.id)!==String(id))}
 if(table==='nutrition_entries')v81drop(id);
 toast('Đã xóa bản ghi.');render();
}
async function toggleSharing(value){
 if(state.mode!=='live')return;
 const response=await tablePatch('profiles','user_id',state.user.id,{share_with_coach:Boolean(value)});
 state.profile=response?.[0]||{...state.profile,share_with_coach:Boolean(value)};
 toast(value?'Đã bật quyền chia sẻ tiến độ.':'Đã tắt quyền chia sẻ tiến độ.');render();
}
function downloadData(){
 const data={exported_at:new Date().toISOString(),application:'Vibuff',profile:state.profile};TABLES.forEach(t=>data[t]=state.records[t]);
 const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'});
 const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=`vibuff-${today()}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);
 toast('Đã tạo tệp sao lưu dữ liệu cá nhân.');
}
function busyOn(button,doing){if(button){button.disabled=doing;if(doing){button.dataset.oldText=button.innerHTML;button.textContent='Đang xử lý…'}else if(button.dataset.oldText){button.innerHTML=button.dataset.oldText;delete button.dataset.oldText}}}
document.addEventListener('click',async e=>{
 const navElement=e.target.closest('[data-nav]');if(navElement){state.page=navElement.dataset.nav;state.mobileMore=false;render();window.scrollTo(0,0);return}
 const tab=e.target.closest('[data-auth-tab]');if(tab){state.authTab=tab.dataset.authTab;render();return}
 const track=e.target.closest('[data-track]');if(track){try{const payload={training_track:track.dataset.track};if(state.mode==='demo'){state.profile={...state.profile,...payload};saveDemo()}else{await tablePatch('profiles','user_id',state.user.id,payload);state.profile={...state.profile,...payload}}state.programDay=1;state.videoExercise=null;render()}catch(err){toast(errMsg(err),true)}return}
 const vid=e.target.closest('[data-video]');if(vid){state.videoExercise=vid.dataset.video;render();document.querySelector('.video-panel')?.scrollIntoView({behavior:'smooth',block:'nearest'});return}
 if(e.target.closest('[data-load-video]')){try{const u=new URL($('#custom-video').value);let id=['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)?(u.searchParams.get('v')||u.pathname.split('/').pop()):u.hostname==='youtu.be'?u.pathname.slice(1):'';if(!/^[A-Za-z0-9_-]{11}$/.test(id))throw Error('Liên kết YouTube không hợp lệ');$('#custom-player').innerHTML=`<iframe title="Video hướng dẫn" src="https://www.youtube-nocookie.com/embed/${id}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe><a href="https://www.youtube.com/watch?v=${id}" target="_blank" rel="noopener">Mở YouTube nếu không phát được</a>`}catch(err){toast(errMsg(err),true)}return}
 const day=e.target.closest('[data-program-day]');if(day){state.programDay=Number(day.dataset.programDay);state.videoExercise=null;render();return}
 const coach=e.target.closest('[data-coach-user]');if(coach){try{await selectCoach(coach.dataset.coachUser)}catch(err){toast(errMsg(err),true)}return}
 const action=e.target.closest('[data-action]');if(!action)return;
 const what=action.dataset.action;
 try{
  if(what==='demo')startDemo();
  else if(what==='logout')await logout();
  else if(what==='mobile-more'){state.mobileMore=true;render()}
  else if(what==='close-more'){if(e.target===action||action.tagName==='BUTTON'){state.mobileMore=false;render()}}
  else if(what==='export')downloadData();
  else if(what==='delete')await handleDelete(action.dataset.table,action.dataset.id);
  else if(what==='refresh-coach'){await reloadCoach();render();toast('Đã cập nhật danh sách được chia sẻ.')}
  else if(what==='reset-demo'){if(window.confirm('Xóa toàn bộ dữ liệu demo và tạo lại dữ liệu mẫu?')){v81wipe();localStorage.removeItem(DEMO_KEY);loadDemo();render();toast('Đã làm mới dữ liệu demo.')}}
 }catch(err){toast(errMsg(err),true)}
});
document.addEventListener('change',async e=>{
 if(e.target.id==='coach-share'){
  const check=e.target;check.disabled=true;
  try{await toggleSharing(check.checked)}catch(err){check.checked=!check.checked;toast(errMsg(err),true)}finally{check.disabled=false}
 }
});
document.addEventListener('submit',async e=>{
 const f=e.target;if(!(f instanceof HTMLFormElement))return;
 e.preventDefault();if(state.pending)return;
 const submit=f.querySelector('[type="submit"]'),data=values(f);
 state.pending=true;busyOn(submit,true);
 try{
  if(f.id==='otp-form'){
   if(!isConfigured)throw new Error('Chưa kết nối Supabase.');
   const email=data.email.trim(), code=data.otp.trim();
   if(!/^\d{6,10}$/.test(code))throw new Error('Mã OTP không hợp lệ.');
   const result=await request(`${BASE}/auth/v1/verify`,'POST',{email,token:code,type:'email'});
   if(!result?.access_token || !result?.refresh_token)throw new Error('Chưa nhận được phiên đăng nhập. Hãy thử đăng nhập lại.');
   sessionSave({...result,expires_at:Math.floor(Date.now()/1000)+Number(result.expires_in||3600)});
   state.authTab='login';state.otpEmail='';
   if(await enterLive()){state.page='dashboard';render();toast('Xác nhận email thành công.');}else render();
  } else if(f.id==='otp-resend-form'){
   if(!isConfigured)throw new Error('Chưa kết nối Supabase.');
   if(Date.now()<(state.otpNextSend||0))throw new Error('Vui lòng đợi ít nhất 60 giây trước khi gửi lại.');
   const email=data.email.trim();
   await request(`${BASE}/auth/v1/resend?redirect_to=${encodeURIComponent(AUTH_REDIRECT)}`,'POST',{email,type:'signup'});
   state.otpEmail=email;state.otpNextSend=Date.now()+60000;render();toast('Nếu tài khoản đang chờ xác nhận, mã mới sẽ được gửi.');
  } else if(f.id==='reset-form'){
   await sendPasswordReset(data.email.trim());state.authTab='login';render();toast('Nếu email đã đăng ký, đường dẫn đặt lại mật khẩu sẽ được gửi đến hộp thư.');
  } else if(f.id==='new-password-form'){
   await setNewPassword(data.password);state.recovery=false;state.page='dashboard';render();toast('Mật khẩu mới đã được cập nhật.');
  } else if(f.id==='auth-form'){
   if(!isConfigured)throw new Error('Cần kết nối Supabase trong config.js để đăng nhập thật.');
   if(state.authTab==='signup'){
    const result=await signup(data.email.trim(),data.password,data.full_name.trim());
    if(result?.access_token){sessionSave({...result,expires_at:Math.floor(Date.now()/1000)+Number(result.expires_in||3600)});await enterLive();render();toast('Tài khoản đã được tạo.');}
    else {state.otpEmail=data.email.trim();state.otpNextSend=Date.now()+60000;state.authTab='otp';render();toast('Kiểm tra email và nhập mã OTP để xác nhận.');}
   } else {await login(data.email.trim(),data.password);if(await enterLive()){state.page='dashboard';render();toast('Đăng nhập thành công.')}}
  } else await handleSave(f.id,data);
 }catch(err){if(f.id==='auth-form' && state.authTab==='login' && /email not confirmed|email_not_confirmed/i.test(errMsg(err))){state.otpEmail=data.email.trim();state.authTab='otp';render();toast('Email chưa xác nhận. Nhập mã hoặc gửi lại mã OTP.');}else toast(errMsg(err),true)}
 finally{state.pending=false;busyOn(submit,false)}
});
// V3: adult male training, food presets, self-selected targets.
const V3 = {months:3, metric:'weight_kg', day:today(), drafts:{}};
const V3metrics=[['weight_kg','Cân nặng','kg','target_weight_kg',20,400],['waist_cm','Vòng eo','cm','target_waist_cm',30,250],['chest_cm','Vòng ngực','cm','target_chest_cm',30,250],['arm_cm','Vòng tay','cm','target_arm_cm',15,100],['hip_cm','Vòng mông','cm','target_hip_cm',30,250],['body_fat_pct','Mỡ cơ thể','%','target_body_fat_pct',10,50]];
function lastMetric(k){return sorted('body_measurements','measured_on').find(r=>n(r[k])!==null)?.[k]??null}
function v3goal(){return state.profile?.goal||'Tăng cơ & cải thiện sức khỏe'}
function v3mode(){let g=v3goal();return g.includes('V-Taper')?'v':g==='Giảm mỡ'?'cut':g.includes('sức mạnh')?'strength':g==='Duy trì sức khỏe'||g==='Khác'?'health':'gain'}
function v3body(){let w=n(lastMetric('weight_kg')),h=n(state.profile?.height_cm);return {w,h,bmi:w&&h?w/(h/100)**2:null}}
function v3targets(){const p=state.profile||{};const b=v3body(),mode=v3mode(),suggest=b.w&&b.bmi>=25&&['cut','v'].includes(mode)?Math.round(b.w*0.95*10)/10:null;return `<section class="card v3-section"><div class="section-head"><div><h3>Mục tiêu hình thể cá nhân</h3><p>Không có số đo lý tưởng chung cho mọi nam giới. Tự đặt mục tiêu thực tế; để trống nếu chưa biết.</p></div><span class="tag">BODY GOALS</span></div><form id="v3-targets" class="form-grid">${field('Tuổi (18+)','age_years','number',p.age_years,'min="18" max="100" step="1"')}${field('Thời hạn (tháng)','goal_months','number',p.goal_months||6,'min="1" max="12" step="1"')}${V3metrics.map(([k,t,u,pk,min,max])=>field('Mục tiêu '+t.toLowerCase()+' ('+u+')',pk,'number',p[pk],`min="${min}" max="${max}" step="0.1"`)).join('')}<button class="btn btn-primary span-all" type="submit">${I('check','sm')} Lưu mục tiêu cơ thể</button></form>${suggest?`<div class="alert">Mốc cân nặng ban đầu để cân nhắc: ${nf(suggest)} kg (giảm khoảng 5% nếu phù hợp; không phải cân nặng lý tưởng). <button type="button" class="btn btn-ghost btn-sm" data-v3-suggest="${suggest}">Dùng mốc này</button></div>`:''}<p class="form-note">Không tự suy ra tỷ lệ mỡ từ BMI. Nhập kết quả đo bằng cùng phương pháp; mục tiêu mỡ chỉ là lựa chọn cá nhân, không phải chẩn đoán.</p></section>`}
function v3range(){const d=new Date();d.setMonth(d.getMonth()-V3.months);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function v3chart(rows,k,target,unit){const a=rows.filter(r=>n(r[k])!==null).sort((a,b)=>a.measured_on.localeCompare(b.measured_on));if(!a.length)return empty('Chưa có số đo trong khoảng thời gian đã chọn.');const nums=a.map(r=>Number(r[k]));if(n(target)!==null)nums.push(Number(target));let min=Math.min(...nums),max=Math.max(...nums),pad=Math.max(1,(max-min)*.18);min-=pad;max+=pad;const t0=Date.parse(v3range()),t1=Date.parse(today()),x=r=>55+535*Math.max(0,Math.min(1,(Date.parse(r.measured_on)-t0)/Math.max(1,t1-t0))),y=v=>20+145*(max-Number(v))/(max-min);return `<svg class="vf-chart" role="img" aria-label="Biểu đồ số đo thực tế và mục tiêu" viewBox="0 0 640 210">${[0,.25,.5,.75,1].map(t=>`<line x1="55" x2="590" y1="${20+145*t}" y2="${20+145*t}" stroke="#244535"/><text x="48" y="${24+145*t}" fill="#a8c5b5" text-anchor="end" font-size="11">${nf(max-(max-min)*t)}</text>`).join('')}${n(target)!==null?`<line x1="55" x2="590" y1="${y(target)}" y2="${y(target)}" stroke="#f0c76b" stroke-dasharray="7 5" stroke-width="2"/>`:''}<polyline points="${a.map(r=>`${x(r)},${y(r[k])}`).join(' ')}" fill="none" stroke="#36f192" stroke-width="3"/>${a.map(r=>`<circle cx="${x(r)}" cy="${y(r[k])}" r="3.5" fill="#36f192"><title>${dateNice(r.measured_on)}: ${nf(r[k])} ${unit}</title></circle>`).join('')}<text x="55" y="190" fill="#a8c5b5" font-size="12">${dateNice(v3range())}</text><text x="590" y="190" fill="#a8c5b5" text-anchor="end" font-size="12">${dateNice(today())}</text></svg>`}
function goalDirectionClass(v){if(v===null)return 'neutral';const d=roundGoal(v);return d>0?'up':d<0?'down':'neutral'}
function goalDeltaLabel(v,u){if(v===null)return 'Theo dõi';const d=roundGoal(v),unit=u==='%'?'điểm %':u;return d===0?`Duy trì 0 ${unit}`:`${d>0?'Cần tăng':'Cần giảm'} ${Math.abs(d)} ${unit}`}
function bodyGoalChip(v,u){if(v===null)return `<span class="goal-chip neutral">Theo dõi thực tế</span>`;const d=roundGoal(v),unit=u==='%'?'điểm %':u;return `<span class="goal-chip ${goalDirectionClass(d)}">${d===0?'Duy trì':d>0?'Tăng':'Giảm'} ${d===0?'0':nf(Math.abs(d))} ${unit}</span>`}
function v3comparison(){const draft=v32draft(),a=autoGoal(draft,state.profile||{});return `<section class="card v3-section"><div class="section-head"><div><span class="tag">MALE BODY TRACKER</span><h3>LỘ TRÌNH HÌNH THỂ · ${esc(v3goal())}</h3><p>Bắt đầu ${dateNice(a.date)} · Theo ${trainingDays()} buổi/tuần · Thời hạn đang chọn ${V3.months} tháng</p></div></div>${goalFigurePanel(a,V3.months)}<p class="form-note">${esc(a.note)}</p>${goalSources()}</section>`;}
const V3ex={
 'Lat Pulldown':['JGeRYIZdojU','Lưng xô','pull','Kéo khuỷu tay xuống, không giật người.'],
 'Seated Cable Row':['sP_4vybjVJs','Lưng giữa','pull','Giữ thân ổn định, kéo tay về gần eo.'],
 'Machine Chest Press':['CIykDiF4sfg','Ngực','push','Điều chỉnh ghế, đẩy trong biên độ không đau.'],
 'Seated Lateral Raise':['xDrYB81QXmY','Vai giữa','raise','Tạ nhẹ, nâng có kiểm soát, dừng nếu đau vai.'],
 'Goblet Squat':['zBV3ceGyAxw','Đùi & mông','squat','Giữ bàn chân ổn định, gối theo hướng mũi chân.'],
 'Romanian Deadlift':['zU-f6DMCdAI','Đùi sau & mông','hinge','Đẩy hông ra sau, giữ tạ sát chân.'],
 'Leg Press':['p5dCqF7wWUw','Đùi & mông','squat','Lưng áp đệm, không khóa gối.'],
 'Leg Curl':['QjNFk4F5dAs','Đùi sau','hinge','Điều chỉnh đệm, gập gối có kiểm soát.'],
 'Plank':['q4rDeHYMcIg','Core','core','Giữ thân thẳng, thở đều.'],
 'Treadmill Walking':['HxsFneJFM2c','Cardio','walk','Đi bộ tốc độ nói chuyện được, dùng khóa an toàn.'],
 'Stationary Bike':['NwwDBARCGgo','Cardio','walk','Chỉnh yên phù hợp, đạp ở mức vừa sức.']};
const equipment={
 pull:'<rect x="3" y="3" width="4" height="24" rx="1"/><rect x="25" y="3" width="4" height="24" rx="1"/><rect x="6" y="3" width="20" height="4" rx="1"/><path d="M15 7h2v6h-2zM9 13h14v3H9z"/><rect x="9" y="22" width="14" height="4" rx="1"/>',
 push:'<rect x="4" y="3" width="4" height="25" rx="1"/><rect x="9" y="6" width="7" height="13" rx="2"/><rect x="10" y="21" width="13" height="4" rx="1"/><rect x="14" y="25" width="4" height="5"/><path d="M21 7h4v10h-4zM17 8h5v3h-5zM23 13h6v4h-6z"/>',
 raise:'<rect x="3" y="9" width="6" height="14" rx="2"/><rect x="23" y="9" width="6" height="14" rx="2"/><rect x="8" y="14" width="16" height="4" rx="1"/><rect x="1" y="12" width="3" height="8" rx="1"/><rect x="28" y="12" width="3" height="8" rx="1"/>',
 squat:'<path d="M10 12V8a6 6 0 0 1 12 0v4h-3V8a3 3 0 0 0-6 0v4z"/><path d="M10 11h12l5 9c2 5-2 9-11 9S3 25 5 20z"/>',
 hinge:'<rect x="2" y="14" width="28" height="4" rx="1"/><rect x="4" y="7" width="6" height="18" rx="2"/><rect x="22" y="7" width="6" height="18" rx="2"/>',
 core:'<rect x="3" y="7" width="25" height="19" rx="4"/><path d="M7 7v19M11 7v19" stroke="#17402b" stroke-width="1.5"/>',
 walk:'<path d="M3 24h24l3 4H2zM22 4h4v20h-4zM17 3h13v5H17z"/><circle cx="6" cy="28" r="2"/><circle cx="26" cy="28" r="2"/>',
 bike:'<circle cx="9" cy="23" r="7"/><circle cx="25" cy="23" r="5"/><path d="M9 23l6-14h4l6 14h-4L15 13l-3 10zM12 6h9v3h-9zM23 4h6v3h-3v11h-3z"/>',
 press:'<path d="M3 27h27v3H3zM5 26l13-20 3 2L9 27zM15 18l10-14 4 3-10 14z"/><rect x="5" y="17" width="7" height="9" rx="1"/>',
 row:'<rect x="3" y="3" width="5" height="25" rx="1"/><rect x="6" y="24" width="23" height="4" rx="1"/><rect x="18" y="19" width="10" height="4" rx="1"/><path d="M7 8h3v10h7v3H7z"/>',
 curl:'<rect x="4" y="16" width="19" height="5" rx="1"/><rect x="6" y="21" width="4" height="8"/><rect x="19" y="21" width="4" height="8"/><path d="M24 15h3v10h-3z"/><rect x="22" y="11" width="8" height="5" rx="2"/>',
 band:'<path fill-rule="evenodd" d="M16 2a10 10 0 0 1 10 10v8a10 10 0 0 1-20 0v-8A10 10 0 0 1 16 2zm0 4a6 6 0 0 0-6 6v8a6 6 0 0 0 12 0v-8a6 6 0 0 0-6-6z"/>'};
const alternatives={
 'Lat Pulldown':['Band Lat Pulldown','Dây kháng lực neo cao','pull','Dùng điểm neo chắc chắn; kéo khuỷu xuống.','band'],
 'Seated Cable Row':['One-arm Dumbbell Row','Tạ đơn + ghế','pull','Giữ lưng ổn định; thực hiện mỗi bên.','raise'],
 'Machine Chest Press':['Dumbbell Floor Press','Tạ đơn + thảm','push','Nằm sàn, đẩy tạ trong biên độ không đau.','raise'],
 'Seated Lateral Raise':['Band Lateral Raise','Dây kháng lực','raise','Đứng trên dây; nâng nhẹ, không đau.','band'],
 'Goblet Squat':['Bodyweight Squat','Không cần tạ','squat','Giữ chân vững, xuống trong biên độ thoải mái.','core'],
 'Romanian Deadlift':['Dumbbell Hip Hinge','Tạ đơn','hinge','Đẩy hông ra sau, giữ lưng ổn định.','raise'],
 'Leg Press':['Reverse Lunge','Tạ đơn hoặc không tạ','squat','Bước lùi có kiểm soát, có thể vịn.','raise'],
 'Leg Curl':['Sliding Leg Curl','Khăn trượt + sàn','hinge','Giữ hông ổn định, gập gối chậm.','core'],
 'Plank':['Dead Bug Hold','Thảm tập','core','Giữ bụng ổn định và thở đều.','core'],
 'Treadmill Walking':['Outdoor Brisk Walk','Giày đi bộ','walk','Đi tốc độ nói chuyện được.','walk'],
 'Stationary Bike':['Outdoor Easy Cycling','Xe đạp','walk','Chọn đường an toàn, tốc độ vừa.','bike']};
for(const [title,a] of Object.entries(alternatives))V3ex[a[0]]=[null,V3ex[title][1],a[2],a[3]];
function v3icon(title){const a=Object.values(alternatives).find(x=>x[0]===title);const k=a?.[4]||({'Seated Cable Row':'row','Leg Press':'press','Leg Curl':'curl','Stationary Bike':'bike'}[title])||V3ex[title]?.[2]||'raise';return `<svg class="v3-exicon" width="48" height="48" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${equipment[k]||equipment.raise}</svg>`}
function trainingDays(){const d=Number(state.profile?.training_days);return Number.isInteger(d)&&d>=1&&d<=6?d:3}
function v3plan(){const mode=v3mode(),b=v3body(),begin=state.profile?.training_level!=='experienced',days=trainingDays(),low=begin||b.bmi===null||b.bmi>=30||b.bmi<18.5;const upper=['Lat Pulldown','Machine Chest Press','Seated Cable Row','Seated Lateral Raise'],lower=['Goblet Squat','Romanian Deadlift','Leg Press','Leg Curl','Plank'],a=['Goblet Squat','Machine Chest Press','Lat Pulldown','Plank'],c=['Leg Press','Seated Cable Row','Romanian Deadlift','Plank'];let base=days<=3||low||mode==='strength'||mode==='health'||mode==='cut'?[['Toàn thân A',a],['Toàn thân B',c],['Toàn thân C',['Goblet Squat','Machine Chest Press','Seated Cable Row','Seated Lateral Raise']]]:[['Lưng & vai',mode==='v'?upper.filter(x=>x!=='Machine Chest Press'):upper],['Chân & core',lower],['Ngực & lưng',upper],['Chân & core',lower.slice(1)]];let sessions=[];if(days===1)sessions=[['Toàn thân',['Goblet Squat','Machine Chest Press','Lat Pulldown','Romanian Deadlift','Plank']]];else if(days===2)sessions=[['Toàn thân A',a],['Toàn thân B',c]];else if(days===3)sessions=base.slice(0,3);else {sessions=base.slice(0,Math.min(days,base.length));while(sessions.length<days){const extra=mode==='v'&&!low&&sessions.length===4?['V-Taper nhẹ',['Lat Pulldown','Seated Lateral Raise','Plank']]:['Cardio & phục hồi',['Plank']];sessions.push(extra)}}return sessions.map(([name,ex])=>({name,ex:[...ex,b.bmi>=30?'Stationary Bike':'Treadmill Walking'],sets:low?2:3,reps:mode==='strength'&&!low?6:10,cardio:low?15:mode==='cut'||mode==='v'?25:20}))}
function v3video(title){const v=V3ex[title];if(!v)return '';const search='https://www.youtube.com/results?search_query='+encodeURIComponent(title+' proper form short tutorial');return `<section class="video-panel v3-section"><h3>${esc(title)} · VIDEO GUIDE</h3><p>${esc(v[3])}</p>${v[0]?`<iframe title="${esc(title)}" src="https://www.youtube-nocookie.com/embed/${v[0]}?end=300&rel=0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><p class="form-note">Đoạn phát giới hạn 5 phút; tùy quyền nhúng của YouTube.</p><a href="https://www.youtube.com/watch?v=${v[0]}" target="_blank" rel="noopener noreferrer">Mở YouTube</a>`:`<p>Chưa có video thay thế được kiểm chứng.</p><a href="${search}" target="_blank" rel="noopener noreferrer">Tìm hướng dẫn ngắn trên YouTube</a>`}</section>`}
function v3done(title){const alt=alternatives[title]?.[0];return state.records.workout_entries.find(r=>r.logged_on===V3.day&&Number(r.program_day)===state.programDay&&(r.exercise===title||r.exercise===alt)&&r.note==='V3 checklist')}
function v3draft(title){return V3.drafts[`${state.user?.id}|${V3.day}|${state.programDay}|${title}`]||{}}
function preset(label,name,vals,selected,unit='',disabled=false,placeholder=false){const list=[...new Set([...vals,...(n(selected)!==null?[Number(selected)]:[])])].sort((a,b)=>a-b);return `<label class="input-group"><span class="field-label">${esc(label)}</span><select class="select" name="${name}" ${disabled?'disabled':''}>${placeholder?`<option value="" ${n(selected)===null?'selected':''}>Chọn mức thực tế</option>`:''}${list.map(v=>`<option value="${v}" ${n(selected)!==null&&Number(selected)===v?'selected':''}>${nf(v)}${unit?' '+unit:''}</option>`).join('')}</select></label>`}
function weightChoices(title){const max=title==='Leg Press'?250:/Machine|Cable|Pulldown|Leg Curl/.test(title)&&!title.startsWith('Band')?150:title==='Romanian Deadlift'?200:/Lateral Raise/.test(title)?30:60;return [0,...Array.from({length:max/2.5},(_,i)=>(i+1)*2.5)];}
function v31lift(){const rows=sorted('workout_entries','logged_on').filter(r=>n(r.weight_kg)!==null),opts=[...new Set(rows.map(r=>r.exercise))],sel=opts.includes(state.v3Lift)?state.v3Lift:opts[0],all=rows.filter(r=>r.exercise===sel),filtered=all.filter(r=>r.logged_on>=v3range()&&r.logged_on<=today()),chron=[...filtered].reverse(),last=chron.at(-1),first=chron[0];return `<section class="card v3-section"><div class="section-head"><div><span class="tag">STRENGTH TRACKER</span><h3>Tiến độ mức tạ</h3><p>So sánh mức tạ đã ghi trong ${V3.months} tháng. Chỉ so sánh cùng bài, cùng thiết bị và cách tính tạ.</p></div></div>${opts.length?`${selectField('Chọn bài tập','v3-lift',opts,sel)}<div class="v3-metrics"><div class="v3-metric"><small>Đầu kỳ</small><strong>${nf(first?.weight_kg)} kg</strong></div><div class="v3-metric"><small>Gần nhất trong kỳ</small><strong>${nf(last?.weight_kg)} kg</strong></div><div class="v3-metric"><small>Thay đổi trong kỳ</small><strong>${chron.length>1?nf(Number(last.weight_kg)-Number(first.weight_kg))+' kg':'—'}</strong></div></div><div class="chart-wrap">${lineChart(filtered,'logged_on','weight_kg','kg')}</div>`:empty('Chưa có mức tạ. Chọn tạ và tích bài tập để xem tiến độ.')}</section>`}
function v3workouts(){const plan=v3plan();if(state.programDay>plan.length)state.programDay=1;const day=plan[state.programDay-1],rows=sorted('workout_entries','logged_on'),done=day.ex.filter(x=>v3done(x)).length;return `${pageHeader('Lịch tập','Chọn buổi, chọn thông số thực tế và tích hoàn thành.')}<section class="card v3-section"><div class="section-head"><div><span class="tag">${esc(v3goal())}</span><h3>${plan.length} buổi / tuần</h3><p>Tạ nhẹ lúc bắt đầu, còn dư 2–3 lần lặp đúng kỹ thuật.</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Đổi lịch & mục tiêu</button></div><p class="form-note">Không tập tạ cùng nhóm cơ nặng liên tiếp; xen kẽ ngày nghỉ. ${day.cardio?`Cardio ${day.cardio} phút mức vừa, tăng dần theo khả năng. `:''}Dừng khi đau hoặc chóng mặt.</p><label class="input-group v3-date"><span class="field-label">Ngày tập</span><input id="v3-date" class="input" type="date" max="${today()}" value="${V3.day}"></label><div class="pill-tabs">${plan.map((p,i)=>`<button data-program-day="${i+1}" class="${i+1===state.programDay?'active':''}">Buổi ${i+1}</button>`).join('')}</div><div class="program-header"><div><h3>${esc(day.name)}</h3><p>${done}/${day.ex.length} bài hoàn thành</p></div><strong>${Math.round(done/day.ex.length*100)}%</strong></div><div class="macro-bar"><div class="macro-fill protein" style="width:${done/day.ex.length*100}%"></div></div><div class="v3-worklist">${day.ex.map(base=>{const r=v3done(base),alt=alternatives[base],baseDraft=v3draft(base),title=r?.exercise||(baseDraft.alternative&&alt?alt[0]:base),v=V3ex[title],d=v3draft(title),last=rows.find(q=>q.exercise===title&&q.logged_on<V3.day&&n(q.weight_kg)!==null),cardio=v[2]==='walk',plank=v[2]==='core',pre=v82pre(base,title,day);return `<div class="v3-exrow ${r?'completed':''}" data-v3-ex="${esc(title)}" data-base-ex="${esc(base)}"><div class="v3-extop">${v3icon(title)}<div><strong>${esc(title)}</strong><small>${esc(v[1])} · Gợi ý: ${cardio?day.cardio+' phút':plank?'2 × 30 giây':v82txt(base,day)}</small><small>${esc(v[3])}</small></div><button class="btn btn-ghost btn-sm" data-video="${esc(title)}">Xem video</button></div>${alt?`<div class="v31-alt"><small>Không có thiết bị? ${esc(alt[0])} · ${esc(alt[1])}</small><button type="button" class="btn btn-ghost btn-sm" data-alt-base="${esc(base)}" ${r?'disabled':''}>${title===base?'Dùng bài thay thế':'Về bài chính'}</button></div>`:''}<div class="v3-exfields">${cardio||plank?preset(cardio?'Phút':'Giây / hiệp','duration',cardio?[5,10,15,20,25,30,35,40,45,60,90,120]:[10,15,20,25,30,40,45,60,90,120],r?(cardio?r.minutes:r.reps):d.duration??(cardio?day.cardio:30),cardio?'phút':'giây',!!r):preset('Tạ thực tế (kg)','weight',weightChoices(title),r?.weight_kg??d.weight??(last?pre.w??last.weight_kg:null)??(title==='Bodyweight Squat'?0:''),'kg',!!r,true)}${cardio?'':preset('Hiệp','sets',[1,2,3,4,5,6],r?.sets??d.sets??(plank?2:pre.sets),'hiệp',!!r)}${cardio||plank?'':preset('Rep / hiệp','reps',[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,25,30],r?.reps??d.reps??pre.r,'rep',!!r)}<label class="v3-check"><input type="checkbox" data-v3-check ${r?'checked':''}> <span>${r?'Đã lưu':'Hoàn thành'}</span></label></div>${!cardio&&!plank?`<small class="muted">Tạ lần trước: ${nf(last?.weight_kg)} kg · Bước 2,5 kg; 0 nếu không tạ. Giới hạn danh sách không phải mức tạ khuyến nghị.</small>`:''}${r?'<small class="muted">Bỏ tích để xóa bản ghi này và chỉnh lại.</small>':''}</div>`}).join('')}</div>${state.videoExercise?v3video(state.videoExercise):''}</section><section class="card v3-section"><div class="section-head"><div><h3>Nhật ký bài tập</h3><p>Tiến độ mức tạ xem ở Tổng quan.</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Xem tiến độ</button></div>${recordEmptyOrTable(rows.slice(0,50).map(w=>`<tr><td>${dateNice(w.logged_on)}</td><td>${esc(w.exercise)}</td><td>${nf(w.sets,0)} × ${nf(w.reps,0)}</td><td>${nf(w.weight_kg)} kg / ${nf(w.minutes,0)} phút</td><td>${del('workout_entries',w.id)}</td></tr>`),['Ngày','Bài tập','Hiệp × reps (Plank: giây)','Tạ / thời gian',''])}</section>`}
const V3foods=[['Cơm trắng chín','100 g',130,2.7,28.2,.3,'Trưa'],['Ức gà chín không da','100 g',165,31,0,3.6,'Trưa'],['Trứng luộc','1 quả ~50 g',78,6.3,.6,5.3,'Sáng'],['Chuối','1 quả ~118 g',105,1.3,27,.4,'Phụ'],['Yến mạch khô','40 g',156,6,27,3,'Sáng'],['Khoai lang nướng','130 g',117,2,27,.2,'Tối'],['Cá hồi chín','100 g',206,22,0,12,'Tối'],['Đậu phụ cứng','100 g',144,17,3,9,'Tối'],['Sữa tươi nguyên kem','244 ml',149,8,12,8,'Phụ'],['Bông cải xanh luộc','100 g',35,2.4,7,.4,'Trưa'],['Bánh mì nguyên cám','32 g',79,4,13,1,'Sáng'],['Dầu ăn','5 g',45,0,0,5,'Khác'],['Cơm gà rau (150g cơm + 150g gà + 100g rau + 5g dầu)','1 phần',523,53,49,11,'Trưa'],['Trứng + yến mạch + chuối (2 trứng + 40g yến mạch + 1 chuối)','1 phần',417,20,55,14,'Sáng'],['Cá hồi + khoai + rau (150g cá + 130g khoai + 100g rau)','1 phần',461,37,34,19,'Tối'],['Cơm gà phần lớn (250g cơm + 200g gà + 100g rau + 5g dầu)','1 phần',735,71,78,13,'Trưa'],['Sữa + chuối','1 ly sữa + 1 chuối',254,9,39,8,'Phụ'],['Cơm đậu phụ rau (150g cơm + 150g đậu + 100g rau + 5g dầu)','1 phần',491,32,54,19,'Tối']];
function v3foodCard(){let ids=v3mode()==='gain'||v3mode()==='strength'?[13,15,14,16]:[13,12,14,3];return `<section class="card v3-section"><div class="section-head"><div><span class="tag">MEAL LIBRARY</span><h3>Gợi ý bữa ăn · ${esc(v3goal())}</h3><p>Chọn món để điền sẵn kcal và macro; chỉnh khẩu phần hoặc số liệu theo nhãn. Không cần tự tính.</p></div></div><div class="v3-food-grid">${ids.map(i=>{let f=V3foods[i];return `<button type="button" class="v3-food" data-v3-food="${i}">${I('meal')}<strong>${esc(f[0])}</strong><small>${esc(f[6])} · ${esc(f[1])}</small><b>${f[2]} kcal · ${f[3]}g P</b><span>+ Chọn bữa này</span></button>`}).join('')}</div><div class="form-grid" style="margin-top:16px">${selectField('Thư viện món / khẩu phần','v3-food-select',[['','Chọn món ăn'],...V3foods.map((f,i)=>[i,`${f[0]} · ${f[1]} · ${f[2]} kcal`])])}${field('Số khẩu phần','v3-portions','number',1,'min="0.1" max="10" step="0.1"')}</div><p class="form-note">Ước tính từ khẩu phần thông dụng; dầu, nước sốt, cách nấu và nhãn thực phẩm có thể thay đổi đáng kể. Gợi ý món, không phải thực đơn đủ nhu cầu cả ngày. <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener">Tham khảo USDA FoodData Central</a>.</p></section>`}
function v3fillFood(i){if(i===''||!V3foods[Number(i)])return;const f=V3foods[Number(i)],s=$('[name="v3-food-select"]'),portion=$('[name="v3-portions"]'),form=$('#nutrition-form');if(!form)return;s.value=String(i);let q=Number(portion.value);if(!Number.isFinite(q)||q<.1||q>10)return;const inputs=form.elements;inputs.food_name.value=`${f[0]} (${q} × ${f[1]})`.slice(0,150);inputs.meal_type.value=f[6];['calories','protein_g','carbs_g','fat_g'].forEach((k,j)=>inputs[k].value=(f[2+j]*q).toFixed(1));}
function v3wellness(){const b=v3body(),age=n(state.profile?.age_years),sleep=age>=65?'7–8':age>=61?'7–9':'7–9';const target=b.w?Math.round(Math.max(1500,Math.min(3500,b.w*30))/50)*50:null;const r=state.records.wellness_entries.find(x=>x.logged_on===today())||{};return `<section class="card v3-section"><div class="section-head"><div><h3>Mục tiêu phục hồi mỗi ngày</h3><p>Nam trưởng thành · ${b.w?nf(b.w)+' kg':'Hãy nhập cân nặng ở Tổng quan'} · ${age?age+' tuổi':'Chưa nhập tuổi'}</p></div><span class="tag">RECOVERY</span></div><div class="v3-metrics"><div class="v3-metric">${I('droplet')}<small>Nước uống · mốc khởi đầu tham khảo</small><strong>${target?nf(target,0)+' ml':'—'}</strong><span>Hôm nay: ${nf(r.water_ml,0)} ml</span><span>Còn đến mốc: ${target&&n(r.water_ml)!==null?nf(Math.max(0,target-r.water_ml),0)+' ml':'—'}</span></div><div class="v3-metric">${I('moon')}<small>Giấc ngủ mỗi đêm</small><strong>${sleep} giờ</strong><span>Hôm nay: ${nf(r.sleep_hours)} giờ</span><span>Đến 7 giờ: ${n(r.sleep_hours)!==null?nf(Math.max(0,7-r.sleep_hours))+' giờ':'—'}</span></div></div><p class="form-note">Mốc nước 30 ml/kg, giới hạn hiển thị 1,5–3,5 L, chỉ là ước tính khởi đầu cho nước uống, không phải đơn thuốc. Nhu cầu phụ thuộc mồ hôi, thời tiết, thức ăn, đồ uống và bệnh lý; uống theo khát, không ép uống. Người có chỉ định hạn chế dịch cần theo bác sĩ. Mốc tổng nước tham khảo cho nam trưởng thành là 3,7 L/ngày từ tất cả nguồn. Giấc ngủ phụ thuộc tuổi, không tính theo kg. <a href="https://www.cdc.gov/sleep/about/index.html" target="_blank" rel="noopener">CDC</a> · <a href="https://www.nationalacademies.org/read/10925/chapter/6" target="_blank" rel="noopener">NASEM</a>.</p></section>`}
function v31renderKeepSetup(){const f=$('#v31-setup'),draft=f?values(f):null;render();const next=$('#v31-setup');if(draft&&next)for(const [k,v] of Object.entries(draft))if(next.elements[k]){if(next.elements[k].type==='checkbox')next.elements[k].checked=v==='on';else next.elements[k].value=v;}v32refresh();}
const goalOptions=['Tăng cơ & cải thiện sức khỏe','Giảm mỡ','V-Taper & giảm mỡ','Duy trì sức khỏe','Phát triển sức mạnh'];
// V3.2: fixed, automatically suggested planning milestones; not clinical predictions.
// V3.5: persist a dated baseline in the existing text auto_goal_key. No schema change.
const goalPeriods=[1,3,6,9,12];
const roundGoal=x=>Math.round(x*10)/10;
function goalNumber(x,min,max){const v=n(x);return v!==null&&Number.isFinite(v)&&v>=min&&v<=max?v:null;}
function goalBaseline(data){return {height_cm:goalNumber(data.height_cm,50,260),age_years:goalNumber(data.age_years,18,100),...Object.fromEntries(V3metrics.map(([k,t,u,pk,min,max])=>[k,goalNumber(data[k],k==='body_fat_pct'?1:min,k==='body_fat_pct'?70:max)]))};}
function autoGoal(data,p={}){
 const current=goalBaseline(data),goal=data.goal||goalOptions[0],months=goalPeriods.includes(Number(data.goal_months))?Number(data.goal_months):6;
 let previous=null;try{if(typeof p.auto_goal_key==='string'&&p.auto_goal_key.startsWith('v35|'))previous=JSON.parse(p.auto_goal_key.slice(4));}catch(e){}
 const renew=data.renew_goal==='on'||!previous||previous.goal!==goal||previous.months!==months||!previous.base||!previous.date;
 const baseline=renew?{goal,months,date:today(),base:current}:{...previous,base:{...previous.base}};
 // Add newly measured metrics without resetting existing baseline values. A changed core input requires explicit reset.
 if(!renew)for(const k of Object.keys(current))if(baseline.base[k]==null&&current[k]!=null)baseline.base[k]=current[k];
 const b=goalBaseline(baseline.base),h=b.height_cm,w=b.weight_kg,age=b.age_years,waist=b.waist_cm;
 const bmi=h&&w?w/(h/100)**2:null,ratio=h&&waist?waist/h:null;
 const eligible=age!==null&&age>=20&&age<65&&bmi!==null&&bmi>=18.5&&bmi<35&&ratio!==null&&ratio>=.4;
 const cut=goal==='Giảm mỡ'||goal==='V-Taper & giảm mỡ',gain=goal==='Tăng cơ & cải thiện sức khỏe',maintain=goal==='Duy trì sức khỏe'||goal==='Phát triển sức mạnh';
 const canCut=eligible&&cut&&bmi>=25&&ratio>=.5;
 const canGain=eligible&&gain&&bmi>=18.5&&bmi<23&&ratio<.5;
 const waistRef=eligible?Math.floor((h*.5-.1)*10)/10:null;
 const horizon=Math.min(6,months);
 // Weight: lower end of NIDDK 5–10% over 6 months; avoid accelerating for a shorter deadline.
 // Waist: NICE < half height; the 3cm initial cap is a pragmatic review checkpoint, not a clinical rate.
 function at(month){const t=Math.min(month,horizon),f=t/6;const v=Object.fromEntries(V3metrics.map(m=>[m[3],null]));
  if(canCut){v.target_weight_kg=roundGoal(Math.max(18.5*(h/100)**2,w*(1-.05*f)));v.target_waist_cm=roundGoal(waist-Math.min(Math.max(0,waist-waistRef),3)*f);}
  else if(canGain){v.target_weight_kg=roundGoal(Math.min(23*(h/100)**2,w*(1+.02*f)));v.target_waist_cm=waist;}
  else if(eligible&&ratio<.5&&(maintain||cut)){v.target_weight_kg=w;v.target_waist_cm=waist;}
  return v;
 }
 const key='v35|'+JSON.stringify(baseline),values=at(months),pending=renew||key!==p.auto_goal_key;
 let note=canCut?'Giảm cân: mốc ban đầu 5% trong 6 tháng (NIDDK); vòng eo: ngưỡng dưới 1/2 chiều cao (NICE), mốc giảm tối đa 3 cm trong 6 tháng là quy ước theo dõi thận trọng của ứng dụng.':canGain?'Tăng cân: mốc thử 2% trong 6 tháng do ứng dụng chọn, thận trọng hơn khuyến nghị dinh dưỡng thể hình; không đồng nghĩa tăng toàn bộ cơ. Theo dõi eo và điều chỉnh.':eligible?'Ưu tiên theo dõi hoặc duy trì; không tự ép thay đổi cân nặng khi chưa có căn cứ phù hợp.':'Chưa đủ điều kiện để tự đặt mốc tăng/giảm (tuổi 20–64, BMI 18,5–<35 và số đo eo hợp lệ). Kiểm tra số đo hoặc hỏi chuyên gia.';
 note+=' Mốc 1/3 tháng là nội suy kế hoạch; sau 6 tháng hoặc hết thời hạn đã chọn, giữ mốc và đánh giá lại, không tự kéo dài giảm cân. Ngực, tay, mông, % mỡ: ghi số đo thật và đánh giá theo xu hướng, không có công thức y tế dự đoán chính xác.';
 return {values,key,renew,pending,note,bmi,ratio,waistThreshold:eligible?h/2:null,base:b,current,date:baseline.date,at,months};
}
function goalDelta(v,u){if(v===null)return '<span class="goal-neutral">Đo lại / theo dõi</span>';const d=roundGoal(v);return `<span class="goal-delta ${d>0?'goal-up':d<0?'goal-down':'goal-neutral'}">${d>0?'+':''}${nf(d)} ${u==='%'?'điểm %':u}${d===0?' · Duy trì':''}</span>`;}
function goalMilestoneTable(data,a){const metrics=[['height_cm','Chiều cao','cm',null],...V3metrics];return `<div class="goal-table-scroll" tabindex="0" aria-label="Bảng mục tiêu 1, 3, 6, 9, 12 tháng"><table class="goal-table"><thead><tr><th>Chỉ số</th><th>Ban đầu</th><th>Hiện tại</th>${goalPeriods.map(m=>`<th class="${m===V3.months?'goal-period-active':''}">${m} tháng</th>`).join('')}</tr></thead><tbody>${metrics.map(([k,title,u,pk])=>{const b=a.base[k],cur=a.current[k];return `<tr><th scope="row">${title}<small>${u}</small></th><td>${b===null?'Chưa đo':nf(b)}</td><td><strong>${cur===null?'Chưa đo':nf(cur)}</strong></td>${goalPeriods.map(m=>{const t=pk?a.at(m)[pk]:b,delta=t!==null&&cur!==null?roundGoal(t-cur):null;return `<td class="${m===V3.months?'goal-period-active':''}">${t!==null?`<strong>${nf(t)} ${u}</strong>${goalDelta(delta,u)}`:`<span class="goal-neutral">${cur===null?'Chưa đo':'Theo dõi'}</span>`}</td>`}).join('')}</tr>`}).join('')}</tbody></table></div>`;}
function goalSources(){return '<p class="form-note goal-sources">Tham khảo: <a href="https://www.niddk.nih.gov/health-information/weight-management/choosing-a-safe-successful-weight-loss-program" target="_blank" rel="noopener noreferrer">NIDDK</a> · <a href="https://www.nice.org.uk/guidance/ng246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity" target="_blank" rel="noopener noreferrer">NICE</a> · <a href="https://pubmed.ncbi.nlm.nih.gov/31247944/" target="_blank" rel="noopener noreferrer">Nghiên cứu dinh dưỡng thể hình</a>. Không phải chỉ định y khoa. Màu thể hiện hướng thay đổi, không phải tốt/xấu.</p>';}
function v32draft(){const p=state.profile||{};return {...Object.fromEntries(V3metrics.map(m=>[m[0],lastMetric(m[0])])),height_cm:p.height_cm,age_years:p.age_years,goal:p.goal||goalOptions[0],goal_months:p.goal_months||6};}
function v32preview(data){const a=autoGoal(data,state.profile||{});return goalFigurePanel(a,Number(data.goal_months)||V3.months,true)+`<p class="form-note">${esc(a.note)}</p>${goalSources()}`;}
function v32refresh(){const f=$('#v31-setup'),el=$('#v32-preview');if(f&&el)el.innerHTML=v32preview(values(f));}
function v32heightCard(){return `<div class="v3-metric"><small>Chiều cao</small><strong>${nf(state.profile?.height_cm)} cm</strong><span>Chỉ số tham chiếu</span><span>Không đặt mục tiêu thay đổi</span></div>`;}
function v31setup(){const p=state.profile||{},selectedGoal=goalOptions.includes(p.goal)?p.goal:goalOptions[0];return `<section class="card v3-section v31-setup" id="goal-setup"><div class="section-head"><div><span class="tag">STEP 01 · BODY SETUP</span><h2>ĐẶT MỤC TIÊU CỦA BẠN</h2><p>Điền thông tin, chọn một trong 5 mục tiêu, rồi lưu một lần cho tất cả.</p></div></div><form id="v31-setup" class="form-grid"><h3 class="span-all v31-sub">01 · Thông tin cá nhân</h3>${field('Tên hiển thị','display_name','text',p.display_name||'','maxlength="60"',true)}${field('Tuổi (18+)','age_years','number',p.age_years,'min="18" max="100" step="1"')}${selectField('Trình độ','training_level',[['beginner','Mới bắt đầu / tập lại'],['experienced','Đã tập quen']],p.training_level||'beginner')}${selectField('Số buổi / tuần','training_days',[1,2,3,4,5,6].map(x=>[x,x+' buổi']),trainingDays())}${selectField('Mục tiêu','goal',goalOptions,selectedGoal)}${selectField('Thời hạn mục tiêu','goal_months',[1,3,6,9,12].map(x=>[x,x+' tháng']),p.goal_months||6)}<h3 class="span-all v31-sub">02 · Số đo hiện tại</h3><p class="span-all form-note">Chỉ nhập số đo hiện tại. Hệ thống sẽ dự tính các mốc cần thay đổi theo mục tiêu, không bắt bạn nhập số đo mong muốn thủ công.</p>${field('Chiều cao (cm)','height_cm','number',p.height_cm,'min="50" max="260" step="0.1"')}${ALLM.map(([k,t,u,pk,min,max])=>field(t+' ('+u+')',k,'number',lastMetric(k),`min="${k==='body_fat_pct'?1:min}" max="${k==='body_fat_pct'?70:max}" step="0.1"`)).join('')}<button class="btn btn-primary full span-all" type="submit">${I('check','sm')} LƯU TẤT CẢ THÔNG TIN</button></form></section>`}
function v31profileSummary(){const p=state.profile||{};return `<section class="card v3-section"><div class="section-head"><div><span class="tag">CURRENT STATUS</span><h3>${esc(p.display_name||'Thành viên')}</h3><p>${nf(p.age_years,0)} tuổi · ${nf(p.height_cm)} cm · ${trainingDays()} buổi/tuần · ${esc(v3goal())}</p></div><button class="btn btn-ghost btn-sm" data-nav="dashboard">Chỉnh tại Tổng quan</button></div><div class="v3-metrics">${v32heightCard()}${ALLM.map(([k,t,u,pk])=>{const valid=sorted('body_measurements','measured_on').filter(r=>n(r[k])!==null),last=valid[0],first=valid.at(-1);return `<div class="v3-metric"><small>${t}</small><strong>${nf(last?.[k])} ${u}</strong><span>Ban đầu: ${nf(first?.[k])} ${u}</span><span>Thay đổi thực tế: ${goalDelta(valid.length>1?Number(last[k])-Number(first[k]):null,u)}</span><span>Mục tiêu: ${n(p[pk])===null?'Theo dõi thực tế':nf(p[pk])+' '+u}</span></div>`}).join('')}</div></section>`}
async function v31save(data){const keys=['height_cm','age_years','training_days','goal_months'],payload=numericFields(Object.fromEntries(keys.map(k=>[k,data[k]])),keys);payload.display_name=(data.display_name||'').trim();payload.goal=data.goal;payload.training_level=data.training_level;if(!payload.display_name)throw Error('Nhập tên hiển thị.');const auto=autoGoal(data,state.profile||{});Object.assign(payload,auto.values,{auto_goal_key:auto.key});const measurements={};for(const [k] of V3metrics){const v=n(data[k]);if(v!==null&&v!==n(lastMetric(k)))measurements[k]=v}const extra={};for(const [k] of V37metrics){const v=n(data[k]);if(v!==null&&v!==n(lastMetric(k)))extra[k]=v}if(state.mode==='demo'){state.profile={...state.profile,...payload};if(Object.keys(measurements).length||Object.keys(extra).length)state.records.body_measurements.unshift({...measurements,...extra,id:makeId(),user_id:state.user.id,measured_on:today(),created_at:new Date().toISOString(),note:'Cập nhật từ Tổng quan'});saveDemo()}else{await request(`${BASE}/rest/v1/rpc/save_vitalfit_setup`,'POST',{p_profile:payload,p_measurements:measurements,p_date:today()},await token());await v37saveExtra(extra);await reloadData()}state.programDay=v78day();state.videoExercise=null;render();toast('Đã lưu tất cả thông tin.')}
document.addEventListener('click',e=>{const t=e.target.closest('[data-alt-base]');if(!t||t.disabled)return;const base=t.dataset.altBase,key=`${state.user?.id}|${V3.day}|${state.programDay}|${base}`;V3.drafts[key]={...(V3.drafts[key]||{}),alternative:!V3.drafts[key]?.alternative};state.videoExercise=null;render()});
// Integrate with the existing render and database functions; no replacement of OTP/auth.
const oldDashboard=dashboardPage,oldProgress=progressPage,oldNutrition=nutritionPage,oldWellness=wellnessPage,oldProfile=profilePage,oldSave=handleSave;
function insertAfterHeader(html,block){const pos=html.indexOf('</div></div>');return pos<0?block+html:html.slice(0,pos+12)+block+html.slice(pos+12)}
dashboardPage=function(){const html=oldDashboard(),end=html.indexOf('</section>',html.indexOf('<section class="hero">'))+10;return html.slice(0,end)+v31setup()+v3comparison()+html.slice(end)};
progressPage=function(){const html=oldProgress(),a=html.indexOf('<div class="content-grid">'),b=html.indexOf('<section class="card"><div class="section-head"><div><h3>Lịch sử chỉ số'),c=html.indexOf('</section>',b)+10;return html.slice(0,a)+v3comparison()+html.slice(b,c)};
nutritionPage=function(){return insertAfterHeader(oldNutrition().replace('Các con số do bạn nhập, không tự ước tính.','Số liệu đã lưu, gồm ước tính từ món mẫu.'),v3foodCard())};
wellnessPage=function(){return insertAfterHeader(oldWellness(),v3wellness())};
profilePage=function(){let html=oldProfile();const a=html.indexOf('<section class="card"><div class="section-head">'),b=html.indexOf('<section class="card"><div class="card-head"><h3>Quyền riêng tư',a);if(a>=0&&b>a)html=html.slice(0,a)+html.slice(b);return insertAfterHeader(html,v31profileSummary())};
workoutsPage=v3workouts;
handleSave=async function(formId,data){if(formId==='v31-setup')return v31save(data);if(!['v3-targets','v3-training'].includes(formId))return oldSave(formId,data);let payload=formId==='v3-training'?{training_level:data.training_level}:numericFields(Object.fromEntries(['age_years','goal_months',...V3metrics.map(x=>x[3])].map(k=>[k,data[k]])),['age_years','goal_months',...V3metrics.map(x=>x[3])]);if(state.mode==='demo'){state.profile={...state.profile,...payload};saveDemo()}else{const r=await tablePatch('profiles','user_id',state.user.id,payload);state.profile=r?.[0]||{...state.profile,...payload}}state.programDay=1;render();toast('Đã lưu hồ sơ.')};
document.addEventListener('click',e=>{let m=e.target.closest('[data-v3-month]'),k=e.target.closest('[data-v3-metric]'),f=e.target.closest('[data-v3-food]'),g=e.target.closest('[data-v3-suggest]');if(g){$('#v3-targets [name=target_weight_kg]').value=g.dataset.v3Suggest}else if(m){V3.months=Number(m.dataset.v3Month);v31renderKeepSetup()}else if(k){V3.metric=k.dataset.v3Metric;v31renderKeepSetup()}else if(f){v3fillFood(f.dataset.v3Food);$('#nutrition-form')?.scrollIntoView({behavior:'smooth',block:'nearest'})}});
document.addEventListener('input',e=>{const row=e.target.closest('[data-v3-ex]');if(row&&e.target.name){const key=`${state.user?.id}|${V3.day}|${state.programDay}|${row.dataset.v3Ex}`;V3.drafts[key]={...(V3.drafts[key]||{}),[e.target.name]:e.target.value}}if(e.target.name==='v3-portions')v3fillFood($('[name="v3-food-select"]')?.value)});
document.addEventListener('change',async e=>{if(e.target.closest('[data-v3-ex]')&&e.target.matches('select')){const row=e.target.closest('[data-v3-ex]'),key=`${state.user?.id}|${V3.day}|${state.programDay}|${row.dataset.v3Ex}`;V3.drafts[key]={...(V3.drafts[key]||{}),[e.target.name]:e.target.value};}if(e.target.id==='v3-date'){if(e.target.value&&e.target.value<=today()){V3.day=e.target.value;render()}return}if(e.target.name==='v3-food-select'){v3fillFood(e.target.value);return}if(e.target.name==='v3-lift'){state.v3Lift=e.target.value;v31renderKeepSetup();return}if(!e.target.matches('[data-v3-check]'))return;const cb=e.target,row=cb.closest('[data-v3-ex]'),title=row.dataset.v3Ex,day=V3.day,existing=v3done(row.dataset.baseEx||title);if(state.pending){cb.checked=!!existing;return}state.pending=true;cb.disabled=true;try{if(cb.checked&&!existing){const kind=V3ex[title][2],val=k=>n(row.querySelector(`[name="${k}"]`)?.value),valid=(v,min,max,integer=false)=>v!==null&&v>=min&&v<=max&&(!integer||Number.isInteger(v));const payload={user_id:state.user.id,logged_on:day,program_day:state.programDay,exercise:title,note:'V3 checklist',sets:null,reps:null,weight_kg:null,minutes:null};if(kind==='walk'){if(!valid(val('duration'),1,600,true))throw Error('Nhập số phút hợp lệ.');payload.minutes=val('duration')}else{payload.sets=val('sets');payload.reps=kind==='core'?val('duration'):val('reps');if(!valid(payload.sets,1,30,true)||!valid(payload.reps,1,200,true))throw Error('Nhập hiệp và reps/giây hợp lệ.');if(kind!=='core'){payload.weight_kg=val('weight');if(!valid(payload.weight_kg,0,1000))throw Error('Nhập mức tạ thực tế (0 nếu không tạ).')}}if(state.mode==='demo'){state.records.workout_entries.unshift({...payload,id:makeId(),created_at:new Date().toISOString()});saveDemo()}else{let r=await tableInsert('workout_entries',payload);if(!r?.length)throw Error('Chưa nhận được bản ghi từ máy chủ.');state.records.workout_entries.unshift(...r)}toast('Đã lưu bài hoàn thành.')}else if(!cb.checked&&existing){if(state.mode==='demo'){state.records.workout_entries=state.records.workout_entries.filter(x=>x.id!==existing.id);saveDemo()}else{await tableDelete('workout_entries',existing.id);state.records.workout_entries=state.records.workout_entries.filter(x=>x.id!==existing.id)}toast('Đã bỏ hoàn thành.')}render()}catch(err){cb.checked=!!existing;toast(errMsg(err),true)}finally{state.pending=false;cb.disabled=false}});

document.addEventListener('input',e=>{if(e.target.closest('#v31-setup'))v32refresh()});
document.addEventListener('change',e=>{if(e.target.closest('#v31-setup'))v32refresh()});
// ===== V3.8: số đo thêm vai/đùi/bắp chân, bảng tăng-giảm theo mục tiêu & chiều cao, giáo án máy theo mục tiêu =====
const V37metrics=[['shoulder_cm','Vòng vai','cm',null,60,220],['thigh_cm','Vòng đùi','cm',null,30,110],['calf_cm','Bắp chân','cm',null,20,70]];
const ALLM=[...V3metrics,...V37metrics];
const V38={edit:false,prefs:null};
const V37fx=window.localStorage?window.localStorage:null;
function v37prefsKey(){return 'vf38_prefs_'+(state.user?.id||'x')}
function v37prefs(){if(V38.prefs&&V38.prefs.k===v37prefsKey())return V38.prefs.v;let v={saved:false,risk:false,avoid:[]};try{v={...v,...JSON.parse(V37fx.getItem(v37prefsKey())||'{}')}}catch(e){}V38.prefs={k:v37prefsKey(),v};return v}
function v37setPrefs(p){const v={...v37prefs(),...p};V38.prefs={k:v37prefsKey(),v};try{V37fx.setItem(v37prefsKey(),JSON.stringify(v))}catch(e){}}
function v37extraFromRows(){const o={};for(const [k] of V37metrics)o[k]=n(lastMetric(k));return o}
function v38data(){return {...v32draft(),...v37extraFromRows()}}
function v38mode(g){return g&&g.includes('V-Taper')?'v':g==='Giảm mỡ'?'cut':g&&g.includes('sức mạnh')?'strength':g==='Duy trì sức khỏe'||g==='Khác'?'health':'gain'}
// ---- Chỉ số tham chiếu ----
function v37ratios(d){const H=n(d.height_cm),w=n(d.waist_cm),hp=n(d.hip_cm),sh=n(d.shoulder_cm),wt=n(d.weight_kg),out=[];
 if(H&&wt){const b=wt/(H/100)**2;out.push(['BMI',nf(b,1),(b<18.5?'Thiếu cân':b<23?'Bình thường':b<25?'Thừa cân':'Béo phì')+' (chuẩn Bộ Y tế VN: thừa cân ≥23, béo phì ≥25). BMI không phân biệt cơ và mỡ.'])}
 if(w&&H){const r=w/H;out.push(['Eo / chiều cao',nf(r,2),r<.5?'Dưới 0,5 (ngưỡng tham chiếu NICE).':r<.6?'0,5–0,59: nguy cơ tăng (NICE).':'≥0,6: nguy cơ cao (NICE).'])}
 if(w&&hp){const r=w/hp;out.push(['Eo / mông',nf(r,2),r>=.9?'≥0,90: béo bụng theo WHO (nam).':'Dưới 0,90 (ngưỡng WHO cho nam).'])}
 if(sh&&w)out.push(['Vai / eo',nf(sh/w,2),'Tỉ lệ chữ V để tự theo dõi, không phải chỉ số y tế.']);
 return out.length?`<div class="vf37-ratios">${out.map(([t,v,s])=>`<div class="vf37-ratio"><span>${t}</span><strong>${v}</strong><small>${s}</small></div>`).join('')}</div>`:''}
// ---- Cần tăng/giảm gì để đạt mục tiêu (theo chiều cao) ----
const V38cap={gain:.5,cut:.5,v:.48,health:.5,strength:.5};
const V38grow={gain:{shoulder_cm:.64,chest_cm:.56,arm_cm:.2,thigh_cm:.33,calf_cm:.22},v:{shoulder_cm:.64,chest_cm:.56,arm_cm:.19},strength:{thigh_cm:.33},cut:{},health:{}};
const V38desc={gain:'Tăng cơ: tăng vai, ngực, tay, chân; giữ eo trong ngưỡng an toàn.',cut:'Giảm mỡ: giảm cân và vòng eo, giữ các số đo cơ để không mất sức mạnh.',v:'V-Taper: eo nhỏ lại, vai/ngực/tay rộng ra để thân trên hình chữ V.',health:'Duy trì: giữ các số đo ổn định, chỉ giảm eo nếu vượt ngưỡng.',strength:'Sức mạnh: giữ cân nặng, tăng nhẹ đùi; eo trong ngưỡng an toàn.'};
const V38rows=[['waist_cm','Vòng eo'],['shoulder_cm','Vòng vai'],['chest_cm','Vòng ngực'],['arm_cm','Bắp tay'],['hip_cm','Vòng mông'],['thigh_cm','Vòng đùi'],['calf_cm','Bắp chân']];
const V38tip={waist_cm:['Giảm mỡ bụng: thâm hụt calo nhẹ + cardio 20–25 phút (Lịch tập).','Giữ vòng eo ổn định.'],shoulder_cm:['Shoulder Press Machine, Machine Lateral Raise, Reverse Pec Deck.','Giữ.'],chest_cm:['Incline Machine Press, Machine Chest Press, Pec Deck Fly.','Giữ.'],arm_cm:['Preacher Curl Machine, Triceps Pushdown.','Giữ.'],hip_cm:['Hip Thrust Machine, Hip Abduction.','Giữ.'],thigh_cm:['Leg Press, Hack Squat Machine, Leg Extension.','Giữ.'],calf_cm:['Standing Calf Raise, Seated Calf Raise.','Giữ.']};
const V38step={gain:{shoulder_cm:2.5,chest_cm:2.5,arm_cm:1.5,thigh_cm:2,calf_cm:1,hip_cm:1},strength:{shoulder_cm:1,chest_cm:1,arm_cm:.5,thigh_cm:2,calf_cm:.5,hip_cm:.5},v:{shoulder_cm:3,chest_cm:2,arm_cm:1.5,thigh_cm:1,calf_cm:1},cut:{},health:{}};
const V38prop={cut:{hip_cm:-.6,chest_cm:-.3,thigh_cm:-.4,arm_cm:-.1},v:{hip_cm:-.4}};
const V38maxdrop={hip_cm:6,chest_cm:3,thigh_cm:3,arm_cm:1};
const V38dec={hip_cm:'Giảm theo mỡ toàn thân: thâm hụt calo nhẹ + cardio, vẫn tập mông bằng Hip Thrust Machine.',chest_cm:'Giảm nhẹ theo mỡ; vẫn tập ngực để giữ cơ.',thigh_cm:'Giảm nhẹ theo mỡ; vẫn tập Leg Press để giữ cơ.',arm_cm:'Gần như giữ cơ; chỉ giảm phần mỡ.'};
const V38keep={waist_cm:'Đã dưới ngưỡng an toàn: giữ eo, tăng cơ bằng tập tạ và ăn đủ protein.',default:'Giữ ổn định để duy trì.',cut:'Ít đổi khi giảm mỡ: tiếp tục tập tạ để giữ cơ.'};
function v38targets(d){const H=goalNumber(d.height_cm,50,260);if(!H)return null;let mode=v38mode(d.goal||v3goal());const bw=n(d.weight_kg),bmi=bw?bw/(H/100)**2:null,low=bmi!==null&&bmi<18.5;if(low)mode='gain';const cur=k=>n(d[k]),t={},months=Number(d.goal_months)||6,sc=Math.min(2,Math.max(.5,months/6));
 const w=cur('waist_cm');let finalWaist=null;if(w!==null){finalWaist=Math.round(V38cap[mode]*H*10)/10;t.waist_cm=low?w:Math.round(Math.max(Math.min(w,finalWaist),w-3*sc)*10)/10}
 const wt=t.waist_cm??w,wd=w!==null?Math.max(0,w-t.waist_cm):0;
 for(const [k] of V38rows){if(k==='waist_cm')continue;const c=cur(k);if(c===null)continue;let x=c;const st=V38step[mode][k],r=V38grow[mode][k],p=V38prop[mode]?.[k];
  if(st){x=c+st*sc;if(r)x=Math.max(x,r*H);if(mode==='v'&&k==='shoulder_cm'&&wt)x=Math.max(x,1.4*wt)}
  if(p&&wd>0)x=c+Math.max(p*wd,-V38maxdrop[k]);
  t[k]=Math.round(x*10)/10}
 return {H,mode,t,months,low,finalWaist}}
function v38gap(d){const age=n(d.age_years);if(age!==null&&age<18)return '<div class="alert">Ứng dụng dành cho người từ 18 tuổi. Ở độ tuổi đang phát triển, không nên đặt mục tiêu số đo hay giảm cân theo công thức; hãy hỏi bác sĩ hoặc huấn luyện viên có chuyên môn.</div>';const g=v38targets(d);if(!g)return '<p class="form-note">Nhập chiều cao để tính số đo mục tiêu.</p>';
 const {H,mode,t,months,low,finalWaist}=g,cur=k=>n(d[k]);let up=[],down=[];
 const body=V38rows.map(([k,label])=>{const c=cur(k);if(c===null)return `<tr><td>${label}</td><td colspan="3"><span class="goal-neutral">Chưa đo</span></td></tr>`;const x=t[k],dl=Math.round((x-c)*10)/10;if(dl>0)up.push(label.toLowerCase());if(dl<0)down.push(label.toLowerCase());
  return `<tr><td>${label}</td><td>${nf(c)} cm</td><td><strong>${nf(x)} cm</strong></td><td class="${dl>0?'vf38-up':dl<0?'vf38-down':''}">${dl>0?'Cần tăng '+nf(dl):dl<0?'Cần giảm '+nf(-dl):'Giữ'}${dl?' cm':''}<small>${esc(dl>0?V38tip[k][0]:dl<0?(k==='waist_cm'?V38tip[k][0]:V38dec[k]||'Giảm nhẹ theo mỡ toàn thân.'):(k==='waist_cm'?V38keep.waist_cm:mode==='cut'?V38keep.cut:V38keep.default))}${k==='waist_cm'&&dl<-3?' Đi từng chặng, khoảng 3 cm mỗi 6 tháng, rồi đo lại.':''}</small></td></tr>`}).join('');
 let wrow='';try{const a=autoGoal(d,state.profile||{}),cw=n(d.weight_kg);let tw=a.at(a.months).target_weight_kg,stale=false;if(low)tw=null;if(tw!==null&&tw!==undefined&&cw&&Math.abs(tw-cw)/cw>.1){tw=null;stale=true}let wnote='Mốc '+a.months+' tháng (NIDDK 5%/6 tháng, tối đa theo lộ trình).',tw2=tw;if(mode==='gain'&&cw!==null&&(tw2===null||tw2===undefined||Math.abs(tw2-cw)<.05)){const cap=24*(H/100)**2,g=Math.min(cw*(1+.0075*a.months),cap);if(g>cw+.2){tw2=Math.round(g*10)/10;wnote='Tăng khoảng 0,75%/tháng để hạn chế tăng mỡ (tham khảo thực hành thể hình), dừng ở BMI 24.'}}if(stale)wrow='<tr><td>Cân nặng</td><td colspan="3"><span class="goal-neutral">Mục tiêu cân nặng cũ lệch quá xa so với cân hiện tại. Bật “tạo lại mục tiêu” trong form để tính lại.</span></td></tr>';if(tw2!==null&&tw2!==undefined&&cw!==null){const dl=roundGoal(tw2-cw);wrow=`<tr><td>Cân nặng</td><td>${nf(cw)} kg</td><td><strong>${nf(tw2)} kg</strong></td><td class="${dl>0?'vf38-up':dl<0?'vf38-down':''}">${dl>0?'Cần tăng '+nf(dl):dl<0?'Cần giảm '+nf(-dl):'Giữ'}${dl?' kg':''}<small>${esc(wnote)}</small></td></tr>`}}catch(e){}
 return `<div class="vf38-gap">${low?'<div class="alert">BMI dưới 18,5: không đặt mục tiêu giảm cân hay giảm eo. Ưu tiên ăn đủ năng lượng, tăng cân từ từ và nên gặp bác sĩ hoặc chuyên gia dinh dưỡng.</div>':''}<p><strong>Chiều cao ${nf(H)} cm.</strong> ${V38desc[mode]}</p>${(up.length||down.length)?`<p class="vf38-sum">${up.length?'<b class="vf38-up">Cần tăng:</b> '+up.join(', ')+'. ':''}${down.length?'<b class="vf38-down">Cần giảm:</b> '+down.join(', ')+'.':''}</p>`:'<p class="vf38-sum">Nhập thêm số đo để biết cần tăng hoặc giảm chỗ nào.</p>'}<div class="table-scroll"><table class="data-table vf38-table"><thead><tr><th>Số đo</th><th>Hiện tại</th><th>Mục tiêu</th><th>Cần làm</th></tr></thead><tbody>${wrow}${body}</tbody></table></div>${v37ratios(d)}<p class="form-note">Đích cuối vòng eo ≤ ${nf(finalWaist??V38cap[mode]*H)} cm (${nf(V38cap[mode]*100,0)}% chiều cao; NICE: dưới 0,5); mỗi chặng giảm tối đa khoảng 3 cm/6 tháng. Mức tăng/giảm các số đo còn lại là kế hoạch thận trọng cho khoảng ${months} tháng (ứng dụng tự đặt từ tỉ lệ theo chiều cao và mức thay đổi thực tế khi tập đều), không phải chuẩn y khoa; số đo cơ đổi chậm nên đo lại mỗi 4 tuần.</p></div>`}
v3comparison=function(){const d=v38data();return `<section class="card v3-section"><div class="section-head"><div><span class="tag">BODY TARGET</span><h3>SỐ ĐO MỤC TIÊU · ${esc(v3goal())}</h3><p>Theo ${trainingDays()} buổi/tuần · thời hạn ${esc(String(d.goal_months))} tháng</p></div></div>${v38gap(d)}${goalSources()}</section>`};
v32preview=function(data){return v38gap(data)+goalSources()};
// ---- Trang Số đo & tiến độ ----
function v37howto(){return `<details class="vf37-how"><summary>Cách đo đúng (thước dây mềm, đứng thẳng, thả lỏng)</summary><ul><li><b>Vai:</b> vòng ngang phần rộng nhất của hai cơ delta.</li><li><b>Ngực:</b> ngang núm vú, thở ra bình thường.</li><li><b>Eo:</b> điểm giữa xương sườn cuối và mào chậu (cách đo WHO/NICE).</li><li><b>Mông:</b> phần rộng nhất.</li><li><b>Bắp tay:</b> giữa mỏm vai và khuỷu, tay thả lỏng.</li><li><b>Đùi:</b> giữa nếp bẹn và xương bánh chè.</li><li><b>Bắp chân:</b> chỗ to nhất, đứng đều hai chân.</li></ul><p class="form-note">Đo cùng một bên, cùng giờ, cùng thước. Đo 2 lần, chênh &gt;1 cm thì đo lại.</p></details>`}
progressPage=function(){
 const rows=sorted('body_measurements','measured_on'),mk=ALLM.some(m=>m[0]===V3.metric)?V3.metric:'weight_kg',m=ALLM.find(x=>x[0]===mk),a=autoGoal(v32draft(),state.profile||{}),tgt=m[3]?n(state.profile?.[m[3]]):null,sel=rows.filter(r=>r.measured_on>=v3range());
 const f=(l,name,min,max)=>field(l,name,'number','',`min="${min}" max="${max}" step="0.1"`);
 const hist=rows.map(r=>`<tr><td>${dateNice(r.measured_on)}</td><td><strong>${nf(r.weight_kg)}</strong></td><td>${nf(r.shoulder_cm)}</td><td>${nf(r.chest_cm)}</td><td>${nf(r.waist_cm)}</td><td>${nf(r.hip_cm)}</td><td>${nf(r.arm_cm)}</td><td>${nf(r.thigh_cm)}</td><td>${nf(r.calf_cm)}</td><td>${nf(r.body_fat_pct)}</td><td>${del('body_measurements',r.id)}</td></tr>`);
 return `${pageHeader('Số đo & tiến độ','Theo dõi thay đổi cơ thể theo thời gian.',`<button class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} <span class="btn-label">Xuất dữ liệu</span></button>`)}${v3comparison()}<section class="card v3-section"><div class="section-head"><div><h3>Biểu đồ ${esc(m[1].toLowerCase())}</h3><p>${sel.length} lần đo trong ${V3.months} tháng</p></div></div><div class="pill-tabs">${ALLM.map(x=>`<button type="button" data-v3-metric="${x[0]}" class="${x[0]===mk?'active':''}">${x[1]}</button>`).join('')}</div><div class="pill-tabs">${goalPeriods.map(k=>`<button type="button" data-v3-month="${k}" class="${k===V3.months?'active':''}">${k} tháng</button>`).join('')}</div>${v39chart(sel,mk,tgt,m[2])}</section>${v39forecast()}<section class="card"><div class="section-head"><div><h3>Lịch sử chỉ số</h3><p>Kéo ngang để xem đủ cột.</p></div></div>${recordEmptyOrTable(hist,['Ngày','Kg','Vai','Ngực','Eo','Mông','Tay','Đùi','B.chân','Mỡ %',''])}</section><section class="card"><div class="card-head"><h3>Cập nhật số đo</h3><p>Không bắt buộc điền hết.</p></div>${v37howto()}<form id="measurement-form" class="form-grid">${field('Ngày đo','measured_on','date',today(),'max="'+today()+'"',true)}${f('Cân nặng (kg)','weight_kg',20,400)}${f('Vòng vai (cm)','shoulder_cm',60,220)}${f('Vòng ngực (cm)','chest_cm',30,250)}${f('Vòng eo (cm)','waist_cm',30,250)}${f('Vòng mông (cm)','hip_cm',30,250)}${f('Bắp tay (cm)','arm_cm',15,100)}${f('Vòng đùi (cm)','thigh_cm',30,110)}${f('Bắp chân (cm)','calf_cm',20,70)}${f('Mỡ cơ thể (%)','body_fat_pct',1,70)}<label class="input-group span-all"><span class="field-label">Ghi chú</span><textarea class="textarea" name="note" maxlength="1000" placeholder="Thời điểm đo, thay đổi đáng chú ý…"></textarea></label><button class="btn btn-primary full span-all" type="submit">${I('plus','sm')} Lưu chỉ số mới</button></form></section><details class="card vf37-how"><summary>Bảng mốc 1 – 12 tháng (cân nặng, vòng eo)</summary>${goalMilestoneTable(v32draft(),a)}</details>`};
const _asRecord=asRecord;
asRecord=function(formId,data){const r=_asRecord(formId,data);if(formId==='measurement-form')for(const [k,t,u,pk,min,max] of V37metrics){const v=n(data[k]);if(v!==null&&(v<min||v>max))throw Error(`${t} cần trong khoảng ${min}–${max} cm.`);r[k]=v}return r};
async function v37saveExtra(extra){if(!Object.keys(extra).length)return;for(const [k,t,u,pk,min,max] of V37metrics)if(k in extra&&(extra[k]<min||extra[k]>max))throw Error(`${t} cần trong khoảng ${min}–${max} cm.`);
 try{const rows=await tableGet('body_measurements',{user_id:'eq.'+state.user.id,measured_on:'eq.'+today()},'created_at.desc');let ok=false;
  if(rows&&rows.length){try{const r=await tablePatch('body_measurements','id',rows[0].id,extra);ok=Array.isArray(r)?r.length>0:!!r}catch(e){if(/column|schema|PGRST204/i.test(errMsg(e)))throw e}}
  if(!ok)await tableInsert('body_measurements',{user_id:state.user.id,measured_on:today(),note:'Cập nhật từ Tổng quan',...extra})}
 catch(e){if(/column|schema cache|PGRST204|shoulder_cm|thigh_cm|calf_cm/i.test(errMsg(e)))throw Error('Supabase chưa nhận cột số đo mới. Chạy lại file supabase-v37-body-measurements.sql (có dòng làm mới schema) rồi thử lại.');throw e}}
// ---- An toàn: điền 1 lần, lưu và ẩn ----
const V37avoid={shoulder:['Đau vai',['Shoulder Press Machine','Machine Lateral Raise','Seated Lateral Raise','Face Pull']],knee:['Đau gối',['Leg Press','Hack Squat Machine','Leg Extension','Goblet Squat']],back:['Đau lưng dưới',['Romanian Deadlift','Hip Thrust Machine']]};
const V37swap={'Shoulder Press Machine':'Reverse Pec Deck','Machine Lateral Raise':'Reverse Pec Deck','Seated Lateral Raise':'Reverse Pec Deck','Face Pull':'Seated Cable Row','Leg Press':'Seated Leg Curl','Hack Squat Machine':'Seated Leg Curl','Leg Extension':'Seated Calf Raise','Goblet Squat':'Seated Leg Curl','Romanian Deadlift':'Seated Leg Curl','Hip Thrust Machine':'Seated Leg Curl'};
function v37needsClearance(){return !!v37prefs().risk}
function v37safetyCard(){const p=v37prefs();
 if(p.saved&&!V38.edit)return `<p class="form-note vf38-safe">An toàn: đã lưu${p.risk?' · <b>nên hỏi bác sĩ trước khi tăng cường độ</b> (giáo án đang ở mức nhẹ)':''}${p.avoid.length?' · đã đổi bài cho: '+p.avoid.map(k=>V37avoid[k][0].toLowerCase()).join(', '):''} · <button type="button" class="vf38-link" data-v38-edit>Sửa</button></p>`;
 return `<section class="card v3-section"><div class="section-head"><div><span class="tag">SAFETY</span><h3>An toàn trước khi tập</h3><p>Chọn nếu đúng với bạn, lưu một lần. Chỉ lưu trên thiết bị này (rút gọn theo PAR-Q+).</p></div></div><form id="vf37-prefs" class="vf37-parq"><label class="vf37-q"><input type="checkbox" name="risk_heart" ${p.risk?'checked':''}> <span>Bệnh tim/huyết áp, đau ngực hoặc chóng mặt khi vận động, hoặc có bệnh mạn tính/đang dùng thuốc</span></label><div class="vf37-opts">${Object.entries(V37avoid).map(([k,[t]])=>`<label><input type="checkbox" name="avoid_${k}" ${p.avoid.includes(k)?'checked':''}> ${t}</label>`).join('')}</div><button class="btn btn-primary" type="submit">${I('check','sm')} Lưu</button></form></section>`}
function v37coverage(plan){const groups=[['Ngực',/Ngực/],['Lưng',/Lưng/],['Vai',/Vai/],['Tay',/Tay/],['Đùi & mông',/Đùi|Mông|mông/],['Bắp chân',/Bắp chân/],['Core',/Core/]],cnt=g=>plan.filter(d=>d.ex.some(t=>g[1].test((V3ex[t]||[])[1]||''))).length;
 return `<div class="vf37-cov">${groups.map(g=>{const c=cnt(g);return `<span class="vf37-chip ${c>=2?'ok':'low'}">${g[0]}: ${c} buổi/tuần</span>`}).join('')}</div><p class="form-note">WHO (2020): tập tăng cơ cho các nhóm cơ lớn ít nhất 2 ngày/tuần. Chỉ báo đỏ = nhóm cơ chưa đủ 2 buổi (có thể do bạn chọn ít buổi/tuần).</p>`}
// ---- Thư viện bài tập (ưu tiên máy). Video: chỉ gắn video ngắn qua bộ lọc YouTube dưới 4 phút ----
Object.assign(V3ex,{
 'Incline Machine Press':[null,'Ngực trên','push','Chỉnh ghế để tay cầm ngang ngực trên, đẩy ra trước không nhún vai.'],
 'Pec Deck Fly':[null,'Ngực','push','Khuỷu hơi gập, ép hai tay lại, hạ chậm; không kéo tay quá sau lưng.'],
 'Shoulder Press Machine':[null,'Vai','push','Lưng áp đệm, đẩy thẳng lên, không khóa khuỷu; dừng nếu đau vai.'],
 'Machine Lateral Raise':[null,'Vai giữa','raise','Khuỷu dẫn động, nâng đến ngang vai, hạ chậm.'],
 'Reverse Pec Deck':[null,'Vai sau','pull','Ngực áp đệm, kéo tay ra sau bằng vai sau, không dùng lưng.'],
 'Face Pull':[null,'Vai sau','pull','Kéo dây về mặt, khuỷu cao, bả vai kéo nhẹ ra sau.'],
 'Assisted Pull-up Machine':[null,'Lưng xô','pull','Chọn mức trợ lực để làm đủ reps, kéo khuỷu xuống, không đu người.'],
 'Straight-arm Pulldown':[null,'Lưng xô','pull','Tay gần thẳng, ép dây xuống đùi bằng xô, thân ổn định.'],
 'Chest-supported Row Machine':[null,'Lưng giữa','pull','Ngực áp đệm, kéo khuỷu ra sau, bóp bả vai 1 giây.'],
 'Hack Squat Machine':[null,'Đùi & mông','squat','Lưng và hông áp đệm, gối theo hướng mũi chân, không khóa gối.'],
 'Leg Extension':[null,'Đùi trước','squat','Đệm sát cổ chân, duỗi gối có kiểm soát, không khóa gối.'],
 'Seated Leg Curl':[null,'Đùi sau','hinge','Chỉnh đệm sát bắp chân, gập gối có kiểm soát.'],
 'Hip Thrust Machine':[null,'Mông','hinge','Siết mông ở đỉnh, cằm hơi cúi, không ưỡn lưng.'],
 'Hip Abduction Machine':[null,'Mông','squat','Lưng áp đệm, đẩy gối ra ngoài chậm, không bật.'],
 'Standing Calf Raise':[null,'Bắp chân','squat','Nhón gót hết biên độ, hạ chậm 2–3 giây.'],
 'Seated Calf Raise':[null,'Bắp chân','squat','Đệm đặt trên đùi, nhón gót hết biên độ, dừng ngắn ở đỉnh.'],
 'Preacher Curl Machine':[null,'Tay trước','curl','Cánh tay áp đệm, gập khuỷu chậm, không vung người.'],
 'Triceps Pushdown':[null,'Tay sau','push','Khuỷu sát thân, duỗi hết tay, không nhún vai.'],
 'Cable Crunch':['3qjoXDTuyOE','Core','raise','Cuộn thân bằng bụng, hông cố định, thở ra khi gập.'],
 'Elliptical Trainer':[null,'Cardio','walk','Giữ nhịp vừa sức nói chuyện được, bám tay vịn nhẹ.'],
 'Rowing Machine':[null,'Cardio','walk','Đẩy chân trước, rồi kéo tay; lưng thẳng, nhịp đều.'],
 'Incline Treadmill Walk':[null,'Cardio','walk','Độ dốc 4–8%, đi nhanh, không bám chặt tay vịn.']});
// ---- Video ngắn theo mục tiêu ----
v3video=function(title){const v=V3ex[title];if(!v)return '';const tag={gain:'hypertrophy',cut:'fat loss workout',v:'v taper wide back',health:'beginner',strength:'strength training'}[v3mode()],link='https://www.youtube.com/results?search_query='+encodeURIComponent(`${title} ${tag} form`)+'&sp=EgIYAQ%3D%3D';
 return `<section class="video-panel v3-section"><h3>${esc(title)} · VIDEO NGẮN</h3><p>${esc(v[3])}</p>${v[0]?`<iframe title="${esc(title)}" src="https://www.youtube-nocookie.com/embed/${v[0]}?end=240&rel=0" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`:''}<a href="${link}" target="_blank" rel="noopener noreferrer">Xem video ngắn (dưới 4 phút) phù hợp mục tiêu “${esc(v3goal())}”</a></section>`};
const _v3workouts=v3workouts;
v3workouts=function(){let html=_v3workouts();const plan=v3plan(),at=(html=html.replace(/(<button data-program-day="(\d+)" class="[^"]*">)Buổi \d+/g,(m,p,i)=>p+esc((plan[Number(i)-1]||{}).name||'Buổi '+i)).replace(/\d+ buổi \/ tuần/,plan.length+' buổi / tuần').replace('Hiệp × reps (Plank: giây)','Hiệp × reps'),html.indexOf('<section class="card v3-section">'));return at<0?html:html.slice(0,at)+v37safetyCard()+html.slice(at)+`<section class="card v3-section"><div class="section-head"><div><span class="tag">PROGRAM CHECK</span><h3>Độ phủ nhóm cơ trong tuần</h3></div></div>${v37coverage(plan)}</section>`};
workoutsPage=v3workouts;
// ---- Năng lượng & protein ----
function v37energy(){const b=v3body(),age=n(state.profile?.age_years),h=n(state.profile?.height_cm);if(!b.w||!h||!age)return '<p class="form-note">Nhập tuổi, chiều cao, cân nặng để xem mức năng lượng và protein tham khảo.</p>';
 const {bmr,tdee,target}=v82kcal(b,h,age),adj=target-tdee,p1=1.6*b.w,p2=2.2*b.w;
 return `<div class="vf37-ratios"><div class="vf37-ratio"><span>BMR (Mifflin–St Jeor)</span><strong>${nf(bmr,0)} kcal</strong><small>Năng lượng khi nghỉ.</small></div><div class="vf37-ratio"><span>Duy trì ~${nf(tdee,0)} kcal</span><strong>${nf(tdee+adj,0)} kcal/ngày</strong><small>${adj<0?'Giảm khoảng 15–20% so với mức giữ cân.':adj>0?'Dư nhẹ tối đa 300 kcal hoặc 10%.':'Giữ cân bằng năng lượng.'}</small></div><div class="vf37-ratio"><span>Protein</span><strong>${nf(p1,0)}–${nf(p2,0)} g/ngày</strong><small>1,6–2,2 g/kg khi tập tạ. Bệnh thận: hỏi bác sĩ.</small></div></div><p class="form-note">Ước tính, sai số lớn giữa từng người; theo dõi cân nặng 2–3 tuần rồi chỉnh. Không dùng cho người dưới 18 tuổi, phụ nữ mang thai hoặc người có bệnh chuyển hóa.</p>`}
const _v3wellness=v3wellness;
v3wellness=function(){return _v3wellness()+`<section class="card v3-section"><div class="section-head"><div><span class="tag">ENERGY</span><h3>Năng lượng & protein tham khảo</h3></div></div>${v37energy()}</section>`};
document.addEventListener('submit',e=>{const f=e.target;if(f.id!=='vf37-prefs')return;e.stopImmediatePropagation();e.preventDefault();const d=values(f);v37setPrefs({saved:true,risk:!!d.risk_heart,avoid:Object.keys(V37avoid).filter(k=>d['avoid_'+k])});V38.edit=false;state.programDay=v78day();render();toast('Đã lưu. Phần an toàn được ẩn gọn.')},true);
document.addEventListener('click',e=>{if(e.target.closest('[data-v38-edit]')){V38.edit=true;render()}});

// ===== V3.9: video trong từng bài, giáo án theo nhóm cơ, tính calo nhanh, dự báo số đo =====
const V39vid={'Incline Machine Press':'LiDArz1R2NU','Pec Deck Fly':'CRroep849bU','Shoulder Press Machine':'Gkk-6q7Rq-s','Machine Lateral Raise':'wRe2-fwSE_Y','Reverse Pec Deck':'huj_cVzUYqM','Face Pull':'0OSH-u5SkPg','Assisted Pull-up Machine':'gnElpp3Fm50','Straight-arm Pulldown':'L9Aav-0_pg0','Chest-supported Row Machine':'09wri23R4SU','Hack Squat Machine':'hglQExHCM9Q','Leg Extension':'Tae3aeJe5Ks','Seated Leg Curl':'t9sTSr-JYSs','Hip Thrust Machine':'UVucPKyQVLU','Hip Abduction Machine':'5O_Y9l__iao','Standing Calf Raise':'SorIB5_zO9A','Seated Calf Raise':'smyXy_dhXo8','Preacher Curl Machine':'g7hiWfUH6i8','Triceps Pushdown':'xMCrTS_IPwg','Ab Crunch Machine':'zDSvdyyxH4w','Pallof Press':'Sl9VXaRTQmg','Cable Woodchop':'RXYuGHyJ6xY','Elliptical Trainer':'dBMotc3AiVc','Rowing Machine':'XF_3ppHjQLI','Incline Treadmill Walk':'NAsObfFJXvE'};
Object.assign(V3ex,{
 'Ab Crunch Machine':[null,'Core','push','Ngồi thẳng, cuộn thân bằng cơ bụng, thở ra khi gập, không kéo bằng tay.'],
 'Pallof Press':[null,'Core','pull','Đứng nghiêng cáp, đẩy tay ra trước và chống xoay thân; giữ 1–2 giây.'],
 'Cable Woodchop':[null,'Core','pull','Xoay từ thân, tay thẳng như dây; hông và chân ổn định, kiểm soát chiều về.']});
for(const [k,id] of Object.entries(V39vid))if(V3ex[k])V3ex[k][0]=id;
for(const k of Object.keys(alternatives))delete alternatives[k];
// ---- Video xem ngay trong từng bài (mở/đóng tại chỗ, không tải lại trang) ----
function v39player(title){const v=V3ex[title];if(!v||!v[0])return `<div class="vf39-vid"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(title+' form')}&sp=EgIYAQ%3D%3D" target="_blank" rel="noopener noreferrer">Tìm video ngắn cho “${esc(title)}” trên YouTube</a></div>`;
 return `<div class="vf39-vid"><div class="vf39-frame"><iframe title="${esc(title)}" loading="lazy" src="https://www.youtube-nocookie.com/embed/${v[0]}?rel=0&playsinline=1&end=240" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div><small class="muted">Phát tối đa 4 phút. Video không chạy? <a href="https://www.youtube.com/watch?v=${v[0]}" target="_blank" rel="noopener noreferrer">Mở trên YouTube</a>.</small></div>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-video]');if(!b)return;const row=b.closest('.v3-exrow');if(!row)return;e.stopImmediatePropagation();e.preventDefault();
 const old=row.querySelector('.vf39-vid');if(old){old.remove();b.textContent='Xem video';return}
 row.insertAdjacentHTML('beforeend',v39player(row.dataset.v3Ex));b.textContent='Ẩn video'},true);
// ---- Giáo án theo nhóm cơ: ưu tiên máy, không có bài nằm sàn ----
const V39grp={
 chest:['Ngực & vai',['Incline Machine Press','Machine Chest Press','Pec Deck Fly','Shoulder Press Machine','Machine Lateral Raise']],
 lats:['Lưng xô',['Lat Pulldown','Assisted Pull-up Machine','Straight-arm Pulldown','Seated Cable Row','Reverse Pec Deck']],
 legs:['Chân & bắp chân',['Hack Squat Machine','Leg Press','Leg Extension','Seated Leg Curl','Standing Calf Raise']],
 arms:['Vai & tay',['Shoulder Press Machine','Machine Lateral Raise','Face Pull','Preacher Curl Machine','Triceps Pushdown']],
 glute:['Mông & đùi sau',['Hip Thrust Machine','Leg Press','Seated Leg Curl','Hip Abduction Machine','Seated Calf Raise']],
 back2:['Lưng giữa & vai sau',['Chest-supported Row Machine','Seated Cable Row','Reverse Pec Deck','Face Pull','Preacher Curl Machine']],
 core:['Core & cardio',['Ab Crunch Machine','Pallof Press','Cable Woodchop']],
 vchest:['Vai & ngực trên',['Machine Lateral Raise','Shoulder Press Machine','Incline Machine Press','Pec Deck Fly','Triceps Pushdown']],
 vlats:['Lưng xô & vai sau',['Lat Pulldown','Assisted Pull-up Machine','Straight-arm Pulldown','Reverse Pec Deck','Face Pull']],
 f1:['Ngực, vai & tay',['Machine Chest Press','Shoulder Press Machine','Machine Lateral Raise','Triceps Pushdown','Preacher Curl Machine']],
 f2:['Lưng, chân & core',['Lat Pulldown','Leg Press','Seated Cable Row','Seated Leg Curl','Ab Crunch Machine']],
 full:['Toàn thân: ngực, lưng, chân',['Machine Chest Press','Lat Pulldown','Leg Press','Shoulder Press Machine','Ab Crunch Machine']]};
const V39std=['chest','lats','legs','arms','glute','core'],V39order={gain:V39std,cut:V39std,health:V39std,strength:V39std,v:['vlats','vchest','legs','arms','back2','core']};
const V39core=['Ab Crunch Machine','Pallof Press','Cable Woodchop'],V38cardio=['Treadmill Walking','Elliptical Trainer','Stationary Bike','Rowing Machine','Incline Treadmill Walk'];
v3plan=function(){const mode=v3mode(),b=v3body(),begin=state.profile?.training_level!=='experienced',days=trainingDays(),cl=v37needsClearance(),low=begin||cl||b.bmi===null||b.bmi>=30||b.bmi<18.5,fat=mode==='cut'||mode==='v';
 const keys=days===1?['full']:days===2?['f1','f2']:V39order[mode].slice(0,days),bad=new Set(v37prefs().avoid.flatMap(k=>V37avoid[k]?V37avoid[k][1]:[]));
 return keys.map((k,i)=>{const [name,all]=V39grp[k];let ex=all.slice(0,k==='core'?3:low?4:5);if(k!=='core'){const c=V39core[i%3];if(!ex.includes(c))ex.push(c)}
  const list=[];for(const t of ex){const r=bad.has(t)?V37swap[t]:t;if(r&&!list.includes(r))list.push(r)}
  const cardio=b.bmi>=30?'Stationary Bike':V38cardio[(fat?i+1:i%2)%V38cardio.length];
  return {name,ex:[...list,cardio],sets:cl||low?2:mode==='strength'?4:3,reps:mode==='strength'&&!low&&!cl?6:mode==='cut'&&!low&&!cl?12:10,cardio:cl?10:low?15:fat?25:20}})};
// ---- Dinh dưỡng: chọn món quen thuộc để tự tính kcal / macro ----
const V39foods=[
 ['Tinh bột','Cơm trắng','1 chén ~150 g',195,4.1,42.3,.5],['Tinh bột','Bún tươi chín','1 chén ~150 g',165,3,36,.3],['Tinh bột','Khoai lang luộc','1 củ vừa ~130 g',117,2,27,.2],['Tinh bột','Bắp luộc','1 trái vừa ~150 g',130,4.5,29,1.7],['Tinh bột','Yến mạch khô','40 g',156,6,27,3],['Tinh bột','Bánh mì nguyên cám','1 lát ~32 g',79,4,13,1],['Tinh bột','Bánh mì không (ổ nhỏ)','1 ổ ~65 g',170,6,33,1.5],['Tinh bột','Mì gói (nấu cả gói)','1 gói ~75 g',350,8,50,14],['Tinh bột','Phở bò (ước tính)','1 tô vừa',430,24,55,10],
 ['Đạm','Trứng gà luộc','1 quả ~50 g',78,6.3,.6,5.3],['Đạm','Trứng gà chiên / ốp la','1 quả (có dầu)',95,6.3,.4,7.4],['Đạm','Ức gà chín không da','100 g',165,31,0,3.6],['Đạm','Đùi gà chín bỏ da','100 g',190,26,0,9],['Đạm','Thịt heo nạc chín','100 g',206,26,0,10.5],['Đạm','Thịt bò nạc chín','100 g',200,29,0,9],['Đạm','Cá hồi chín','100 g',206,22,0,12],['Đạm','Cá phi lê trắng chín (tra, basa)','100 g',120,22,0,3],['Đạm','Tôm luộc','100 g',99,24,.2,.3],['Đạm','Đậu phụ cứng','100 g',144,17,3,9],['Đạm','Sữa chua không đường','1 hộp 100 g',61,3.5,4.7,3.3],['Đạm','Whey protein (xem nhãn)','1 muỗng ~30 g',120,24,3,1.5],
 ['Rau củ','Bông cải xanh luộc','100 g',35,2.4,7,.4],['Rau củ','Rau xanh luộc (cải, rau muống)','1 chén ~100 g',22,2.2,3.5,.3],['Rau củ','Cà chua','1 quả vừa ~120 g',22,1.1,4.8,.2],['Rau củ','Dưa leo','1 quả ~100 g',15,.7,3.6,.1],['Rau củ','Cà rốt','1 củ vừa ~60 g',25,.6,5.8,.1],
 ['Trái cây','Chuối','1 quả ~118 g',105,1.3,27,.4],['Trái cây','Táo','1 quả vừa ~180 g',95,.5,25,.3],['Trái cây','Cam','1 quả ~130 g',62,1.2,15.4,.2],['Trái cây','Thanh long','100 g',60,1.2,13,.4],['Trái cây','Dưa hấu','200 g',60,1.2,15,.3],['Trái cây','Xoài','100 g',60,.8,15,.4],['Trái cây','Bơ','1/2 trái ~100 g',160,2,8.5,14.7],
 ['Béo & khác','Dầu ăn','1 muỗng cà phê ~5 g',45,0,0,5],['Béo & khác','Đậu phộng rang','1 nắm ~30 g',176,7.2,5.9,14.9],['Béo & khác','Bơ đậu phộng','1 muỗng canh ~16 g',94,4,3.2,8],['Béo & khác','Mật ong / đường','1 muỗng cà phê ~7 g',21,0,5.7,0],
 ['Đồ uống','Nước lọc','1 ly 250 ml',0,0,0,0],['Đồ uống','Trà / cà phê đen không đường','1 ly',2,0,0,0],['Đồ uống','Sữa tươi không đường','1 hộp 180 ml',110,6,9,6],['Đồ uống','Sữa tươi có đường','1 hộp 180 ml',140,5.4,18,5.2],['Đồ uống','Sữa đậu nành ít đường','1 hộp 200 ml',100,6,9,4],['Đồ uống','Nước dừa tươi','1 trái ~300 ml',60,0.7,15,0.6],['Đồ uống','Nước cam ép (không thêm đường)','1 ly 250 ml',112,1.7,26,0.5],['Đồ uống','Cà phê sữa đá (ước tính)','1 ly ~250 ml',140,2,22,4.5],['Đồ uống','Nước tăng lực','1 lon 250 ml',110,0,27,0],['Đồ uống','Nước ngọt có gas','1 lon 330 ml',139,0,35,0],['Đồ uống','Bia','1 lon 330 ml',145,1.6,13,0],['Đồ uống','Trà sữa trân châu (ước tính)','1 ly 500 ml',400,3,70,12]];
const V39={cat:null,qty:{}};
function v39energy(){const b=v3body(),age=n(state.profile?.age_years),h=n(state.profile?.height_cm);if(!b.w||!h||!age)return null;return {...v82kcal(b,h,age),p1:1.6*b.w,p2:2.2*b.w}}
function v39todayTotals(){const t={k:0,p:0,c:0,f:0};for(const r of (state.records.nutrition_entries||[]))if(r.logged_on===today()){t.k+=n(r.calories)||0;t.p+=n(r.protein_g)||0;t.c+=n(r.carbs_g)||0;t.f+=n(r.fat_g)||0}return t}
function v39sum(){const t={k:0,p:0,c:0,f:0},items=[];V39foods.forEach((f,i)=>{const q=Number(V39.qty[i])||0;if(q>0){t.k+=f[3]*q;t.p+=f[4]*q;t.c+=f[5]*q;t.f+=f[6]*q;items.push(`${q} × ${f[1]}`)}});return {...t,items}}
function v39sumHTML(){const s=v39sum(),e=v39energy(),td=v39todayTotals();return `<div class="vf39-total"><div><strong>${nf(s.k,0)} kcal</strong><small>${nf(s.p,0)} g đạm · ${nf(s.c,0)} g bột đường · ${nf(s.f,0)} g béo</small></div><div class="vf39-acts"><button type="button" class="btn btn-primary btn-sm" data-vf39-fill ${s.k>0?'':'disabled'}>Điền vào bữa ăn</button><button type="button" class="btn btn-ghost btn-sm" data-vf39-clear ${s.k>0?'':'disabled'}>Xóa</button></div></div>${s.items.length?`<p class="form-note">${esc(s.items.join(' · '))}</p>`:''}<p class="form-note">${e?`Mục tiêu tham khảo ~${nf(e.target,0)} kcal và ${nf(e.p1,0)}–${nf(e.p2,0)} g đạm mỗi ngày. `:'Nhập tuổi, chiều cao, cân nặng ở Hồ sơ để có mục tiêu kcal. '}Hôm nay đã ghi: ${nf(td.k,0)} kcal · ${nf(td.p,0)} g đạm.</p>`}
v3foodCard=function(){const cats=[...new Set(V39foods.map(f=>f[0]))],act=V39.cat&&cats.includes(V39.cat)?V39.cat:cats[0];
 return `<section class="card v3-section" id="vf39-food"><div class="section-head"><div><span class="tag">TÍNH CALO NHANH</span><h3>Chọn món bạn đã ăn</h3><p>Không cần biết calo: chọn món, chỉnh số lượng (1 quả, 1 chén…), app tự cộng rồi điền vào bữa ăn.</p></div></div><div class="pill-tabs">${cats.map(c=>`<button type="button" data-vf39-cat="${esc(c)}" class="${c===act?'active':''}">${esc(c)}</button>`).join('')}</div><div class="vf39-list">${V39foods.map((f,i)=>`<div class="vf39-food" data-cat="${esc(f[0])}" ${f[0]===act?'':'hidden'}><div><strong>${esc(f[1])}</strong><small>${esc(f[2])} · ${f[3]} kcal · ${f[4]} g đạm</small></div><div class="vf39-step"><button type="button" data-vf39-dec="${i}" aria-label="Giảm ${esc(f[1])}">−</button><input type="number" inputmode="decimal" min="0" max="20" step="0.5" value="${V39.qty[i]||0}" data-vf39-q="${i}" aria-label="Số lượng ${esc(f[1])}"><button type="button" data-vf39-inc="${i}" aria-label="Tăng ${esc(f[1])}">+</button></div></div>`).join('')}</div><div id="vf39-sum">${v39sumHTML()}</div><p class="form-note">Số liệu là giá trị trung bình cho khẩu phần thông dụng, đối chiếu tham khảo từ USDA FoodData Central và bảng thành phần thực phẩm; cách nấu, dầu mỡ, nước sốt có thể lệch nhiều (món ghi “ước tính” lệch lớn nhất). Dùng nhãn thực phẩm nếu có. <a href="https://fdc.nal.usda.gov/" target="_blank" rel="noopener noreferrer">USDA FoodData Central</a>.</p></section>`};
function v39setQty(i,q){q=Math.max(0,Math.min(20,Math.round(q*2)/2));V39.qty[i]=q;const inp=document.querySelector(`[data-vf39-q="${i}"]`);if(inp)inp.value=q;const el=$('#vf39-sum');if(el)el.innerHTML=v39sumHTML()}
document.addEventListener('click',e=>{const c=e.target.closest('[data-vf39-cat]'),d=e.target.closest('[data-vf39-dec]'),u=e.target.closest('[data-vf39-inc]'),fl=e.target.closest('[data-vf39-fill]'),cl=e.target.closest('[data-vf39-clear]');
 if(c){V39.cat=c.dataset.vf39Cat;document.querySelectorAll('[data-vf39-cat]').forEach(b=>b.classList.toggle('active',b===c));document.querySelectorAll('.vf39-food').forEach(r=>{r.hidden=r.dataset.cat!==V39.cat})}
 else if(d)v39setQty(Number(d.dataset.vf39Dec),(Number(V39.qty[d.dataset.vf39Dec])||0)-.5);
 else if(u)v39setQty(Number(u.dataset.vf39Inc),(Number(V39.qty[u.dataset.vf39Inc])||0)+.5);
 else if(cl){V39.qty={};document.querySelectorAll('[data-vf39-q]').forEach(i=>i.value=0);const el=$('#vf39-sum');if(el)el.innerHTML=v39sumHTML()}
 else if(fl){const s=v39sum(),f=$('#nutrition-form');if(!f||s.k<=0)return;f.elements.food_name.value=s.items.join(', ').slice(0,150);f.elements.calories.value=s.k.toFixed(1);f.elements.protein_g.value=s.p.toFixed(1);f.elements.carbs_g.value=s.c.toFixed(1);f.elements.fat_g.value=s.f.toFixed(1);const h=new Date().getHours();if(f.elements.meal_type)f.elements.meal_type.value=h<10?'Sáng':h<14?'Trưa':h<17?'Phụ':'Tối';f.scrollIntoView({behavior:'smooth',block:'center'});toast('Đã điền vào form. Kiểm tra rồi bấm lưu.')}});
document.addEventListener('input',e=>{const q=e.target.dataset?.vf39Q;if(q!==undefined){V39.qty[q]=Math.max(0,Math.min(20,Number(e.target.value)||0));const el=$('#vf39-sum');if(el)el.innerHTML=v39sumHTML()}});
// ---- Dự báo số đo theo chiều cao, giải phẫu và liệu trình ----
const V39sites=[['shoulder_cm','Vòng vai',4,.64],['chest_cm','Vòng ngực',4,.56],['arm_cm','Bắp tay',2.5,.2],['hip_cm','Vòng mông',1.5,null],['thigh_cm','Vòng đùi',3,.33],['calf_cm','Bắp chân',1,.22]];
const V39mult={gain:{up:1,low:1},v:{up:1,low:.5},strength:{up:.6,low:.6},cut:{up:.25,low:.25},health:{up:.35,low:.35}};
const V39drop={hip_cm:.6,chest_cm:.3,thigh_cm:.4,arm_cm:.1,calf_cm:.1};
function v39model(d,months){const H=goalNumber(d.height_cm,100,260);if(!H)return null;const w0=goalNumber(d.weight_kg,20,400),wa0=goalNumber(d.waist_cm,30,250),bmi0=w0?w0/(H/100)**2:null;
 let mode=v38mode(d.goal||v3goal());if(bmi0!==null&&bmi0<18.5)mode='gain';
 const days=trainingDays(),exp=state.profile?.training_level==='experienced',tf=Math.min(1.33,Math.max(.5,days/3))*(exp?.5:1),fat=mode==='cut'||mode==='v',m2=H/100,floorWaist=V38cap[mode]*H;
 function dW(m){if(w0===null)return 0;if(fat){const r=bmi0>=25?.016:bmi0>=23?.01:.005;let max=Math.max(0,w0-20.5*m2*m2);if(wa0!==null)max=Math.min(max,Math.max(0,wa0-floorWaist));return -Math.min(w0*r*m,max)}
  if(mode==='gain'){let max=Math.max(0,(24.5-bmi0)*m2*m2);if(wa0!==null)max=Math.min(max,Math.max(0,(.5*H-wa0)/.4));return Math.min(w0*.0075*m,max)}return 0}
 const dWa=m=>{const w=dW(m);return w<0?w:.4*w},mu=V39mult[mode];
 function center(k,m){if(k==='weight_kg')return w0===null?null:w0+dW(m);if(k==='waist_cm')return wa0===null?null:wa0+dWa(m);
  const s=V39sites.find(x=>x[0]===k),cur=goalNumber(d[k],15,250);if(!s||cur===null)return null;const up=['shoulder_cm','chest_cm','arm_cm'].includes(k)?mu.up:mu.low;
  const gain=s[2]*tf*up*(1-Math.exp(-m/8))/(1-Math.exp(-1.5)),cap=s[3]?Math.max(cur,s[3]*H):1e9,drop=wa0!==null&&V39drop[k]?V39drop[k]*Math.max(0,-dWa(m)):0;return Math.min(cur+gain,cap)-drop}
 const base=k=>center(k,0);
 function at(k,m){const c=center(k,m),b=base(k);if(c===null||b===null)return null;const dl=c-b,a=b+dl*.6,z=b+dl*1.3;return {c,lo:Math.min(a,z),hi:Math.max(a,z)}}
 return {H,mode,days,exp,tf,months,at,base,fat,floorWaist}}
const V39lab={weight_kg:['Cân nặng','kg'],waist_cm:['Vòng eo','cm'],shoulder_cm:['Vòng vai','cm'],chest_cm:['Vòng ngực','cm'],arm_cm:['Bắp tay','cm'],hip_cm:['Vòng mông','cm'],thigh_cm:['Vòng đùi','cm'],calf_cm:['Bắp chân','cm']};
function v39forecast(){const d=v38data(),age=n(d.age_years);if(age!==null&&age<18)return '';const M=model=>model;const months=V3.months,md=v39model(d,months);
 if(!md)return `<section class="card v3-section"><div class="section-head"><div><span class="tag">FORECAST</span><h3>Dự báo số đo theo liệu trình</h3></div></div><p class="form-note">Nhập chiều cao (Tổng quan) để dự báo.</p></section>`;
 const cps=goalPeriods.filter(m=>m<=months),keys=['weight_kg','waist_cm','shoulder_cm','chest_cm','arm_cm','hip_cm','thigh_cm','calf_cm'];
 const ref=k=>{const s=V39sites.find(x=>x[0]===k);if(k==='waist_cm')return `≤ ${nf(V38cap[md.mode]*md.H)}`;return s&&s[3]?nf(s[3]*md.H):'—'};
 const rows=keys.map(k=>{const b=md.base(k),[t,u]=V39lab[k];if(b===null)return `<tr><th scope="row">${t}<small>${u}</small></th><td colspan="${cps.length+2}"><span class="goal-neutral">Chưa đo, nhập ở form bên dưới</span></td></tr>`;
  return `<tr><th scope="row">${t}<small>${u}</small></th><td><strong>${nf(b)}</strong></td>${cps.map(m=>{const a=md.at(k,m);return `<td class="${m===months?'goal-period-active':''}"><strong>${nf(a.c)}</strong><small>${nf(a.lo)}–${nf(a.hi)}</small></td>`}).join('')}<td>${ref(k)}</td></tr>`}).join('');
 const sh=md.at('shoulder_cm',months),wa=md.at('waist_cm',months),ch=md.at('chest_cm',months),b0=k=>md.base(k);
 const ratio=[['Vai / eo',b0('shoulder_cm')&&b0('waist_cm')?b0('shoulder_cm')/b0('waist_cm'):null,sh&&wa?sh.c/wa.c:null,'Tham chiếu thẩm mỹ: 1,4–1,6 (tỉ lệ vàng 1,618). Không phải chỉ số y tế.'],['Ngực / eo',b0('chest_cm')&&b0('waist_cm')?b0('chest_cm')/b0('waist_cm'):null,ch&&wa?ch.c/wa.c:null,'Tham chiếu thẩm mỹ: khoảng 1,2–1,4.'],['Eo / chiều cao',b0('waist_cm')?b0('waist_cm')/md.H:null,wa?wa.c/md.H:null,'Dưới 0,5 là ngưỡng sức khỏe (NICE).']].filter(r=>r[1]!==null&&r[2]!==null);
 return `<section class="card v3-section"><div class="section-head"><div><span class="tag">FORECAST</span><h3>Dự báo số đo nếu tập đúng liệu trình</h3><p>Chiều cao ${nf(md.H)} cm là mốc cố định; ${md.days} buổi/tuần · ${md.exp?'đã tập lâu':'người mới/trung bình'} · mục tiêu ${esc(v3goal())}.</p></div></div>
 <div class="table-scroll"><table class="data-table vf39-table"><thead><tr><th>Số đo</th><th>Hiện tại</th>${cps.map(m=>`<th class="${m===months?'goal-period-active':''}">${m} tháng</th>`).join('')}<th>Theo chiều cao</th></tr></thead><tbody>${rows}</tbody></table></div>
 ${ratio.length?`<div class="vf37-ratios vf38-gap">${ratio.map(r=>`<div class="vf37-ratio"><span>${r[0]}</span><strong>${nf(r[1],2)} → ${nf(r[2],2)}</strong><small>${r[3]}</small></div>`).join('')}</div>`:''}
 <details class="vf37-how"><summary>Dự báo này dựa trên giả định nào?</summary><ul><li><b>Cố định:</b> chiều cao không đổi; số đo cơ được giới hạn bởi tỉ lệ tham chiếu theo chiều cao (vai ${nf(.64*md.H)}, ngực ${nf(.56*md.H)}, tay ${nf(.2*md.H)}, đùi ${nf(.33*md.H)}, bắp chân ${nf(.22*md.H)} cm) nên không tăng vô hạn.</li><li><b>Cân nặng:</b> ${md.fat?'giảm 0,5–1,6% cân nặng/tháng tùy BMI, dừng khi vòng eo chạm mốc an toàn hoặc BMI chạm 20,5':md.mode==='gain'?'tăng khoảng 0,75%/tháng, dừng khi BMI 24,5 hoặc eo chạm 0,5 chiều cao':'giữ ổn định'}.</li><li><b>Vòng eo:</b> giảm ~1 cm mỗi 1 kg giảm cân, tăng ~0,4 cm mỗi 1 kg tăng cân (quy ước thực hành, thay đổi rất nhiều giữa từng người).</li><li><b>Cơ:</b> mức tăng/năm của người mới tập (vai và ngực ~4, tay ~2,5, đùi ~3, bắp chân ~1 cm), nhân hệ số theo số buổi/tuần, kinh nghiệm và mục tiêu, giảm dần theo thời gian (tăng nhanh những tháng đầu). Giảm mỡ kéo theo giảm nhẹ mông, ngực, đùi, tay.</li><li><b>Điều kiện:</b> tập đều đúng liệu trình, đủ đạm (1,6–2,2 g/kg), ngủ đủ. Khoảng nhỏ dưới mỗi số là vùng dao động (60–130% mức thay đổi).</li></ul><p class="form-note">Đây là mô hình ước tính của ứng dụng dựa trên quy ước thể hình phổ biến, chưa được kiểm chứng trên cá nhân bạn và không phải dự đoán y khoa. Hãy đo lại mỗi 4 tuần và dùng số đo thật để hiệu chỉnh. Bệnh lý, thuốc, tuổi và di truyền có thể làm kết quả khác nhiều.</p></details></section>`}
function v39addMonths(iso,m){const d=new Date(iso+'T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+m);return d.toISOString().slice(0,10)}
function v39chart(rows,k,target,unit){const hist=rows.filter(r=>n(r[k])!==null).sort((a,b)=>a.measured_on.localeCompare(b.measured_on)),md=v39model(v38data(),V3.months),ok=md&&(k==='weight_kg'||k==='waist_cm'||V39sites.some(s=>s[0]===k))&&md.base(k)!==null;
 if(!hist.length&&!ok)return `<div class="chart-wrap">${empty('Chưa có số đo trong khoảng thời gian đã chọn.')}</div>`;
 const pts=[];if(ok)for(let m=0;m<=V3.months;m++){const a=md.at(k,m);pts.push({m,date:v39addMonths(today(),m),...a})}
 const nums=hist.map(r=>Number(r[k]));if(n(target)!==null)nums.push(Number(target));pts.forEach(p=>nums.push(p.lo,p.hi));let min=Math.min(...nums),max=Math.max(...nums),pad=Math.max(1,(max-min)*.18);min-=pad;max+=pad;
 const W=innerWidth<=720?360:640,t0=Date.parse(v3range()),t1=Date.parse(v39addMonths(today(),V3.months)),x=ds=>55+(W-105)*Math.max(0,Math.min(1,(Date.parse(ds)-t0)/Math.max(1,t1-t0))),y=v=>20+145*(max-Number(v))/(max-min),tx=x(today());
 const band=pts.length>1?`<polygon points="${pts.map(p=>`${x(p.date)},${y(p.hi)}`).join(' ')} ${pts.slice().reverse().map(p=>`${x(p.date)},${y(p.lo)}`).join(' ')}" fill="#36f192" fill-opacity=".14"/><polyline points="${pts.map(p=>`${x(p.date)},${y(p.c)}`).join(' ')}" fill="none" stroke="#7de3ff" stroke-width="2.5" stroke-dasharray="6 4"/>`:'';
 return `<div class="chart-wrap"><svg class="vf-chart" role="img" aria-label="Biểu đồ số đo thực tế và dự báo" viewBox="0 0 ${W} 210" style="aspect-ratio:${W}/210">${[0,.25,.5,.75,1].map(t=>`<line x1="55" x2="${W-50}" y1="${20+145*t}" y2="${20+145*t}" stroke="#244535"/><text x="48" y="${24+145*t}" fill="#a8c5b5" text-anchor="end" font-size="${W<640?15:12}">${nf(max-(max-min)*t)}</text>`).join('')}${n(target)!==null?`<line x1="55" x2="${W-50}" y1="${y(target)}" y2="${y(target)}" stroke="#f0c76b" stroke-dasharray="7 5" stroke-width="2"/>`:''}${pts.length?`<line x1="${tx}" x2="${tx}" y1="20" y2="165" stroke="#527b66" stroke-dasharray="2 4"/>`:''}${band}${hist.length?`<polyline points="${hist.map(r=>`${x(r.measured_on)},${y(r[k])}`).join(' ')}" fill="none" stroke="#36f192" stroke-width="3"/>${hist.map(r=>`<circle cx="${x(r.measured_on)}" cy="${y(r[k])}" r="3.5" fill="#36f192"><title>${dateNice(r.measured_on)}: ${nf(r[k])} ${unit}</title></circle>`).join('')}`:''}<text x="55" y="190" fill="#a8c5b5" font-size="${W<640?15:12}">${dateNice(v3range())}</text><text x="${W-50}" y="190" fill="#a8c5b5" text-anchor="end" font-size="${W<640?15:12}">${dateNice(v39addMonths(today(),V3.months))}</text></svg><p class="form-note">Xanh đặc: số đo thật · nét đứt xanh lam và vùng mờ: dự báo ${ok?'theo liệu trình':'(không có dự báo cho chỉ số này)'}${n(target)!==null?' · vàng: mục tiêu cá nhân':''}.</p></div>`}

// ===== V4.1 · Bố cục theo chuẩn app gym phổ biến: Hôm nay → Tập → Tiến độ → Ăn uống → Hồ sơ =====
// Lớp giao diện mới, chỉ đọc dữ liệu đã có; không đổi bảng Supabase, xác thực hay cách lưu.
nav[0][1]='Hôm nay';nav[1][1]='Tập luyện';nav[2][1]='Tiến độ';nav[4][1]='Hồi phục';nav[5][1]='Hồ sơ & mục tiêu';
Object.assign(icons,{
 timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6"/>',
 trophy:'<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4Zm0 2H4v1a3 3 0 0 0 3 3m10-4h3v1a3 3 0 0 1-3 3"/>',
 play:'<path d="M7 4v16l13-8Z"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
});
const V4={rest:90,timerEnd:0,timerId:null,openSession:null};
const v4wd=['CN','T2','T3','T4','T5','T6','T7'];
function v4iso(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function v4week(){const d=new Date(),k=(d.getDay()+6)%7;d.setDate(d.getDate()-k);return Array.from({length:7},(_,i)=>{const x=new Date(d);x.setDate(d.getDate()+i);return v4iso(x)})}
function v4trainedDays(){return new Set(state.records.workout_entries.map(x=>String(x.logged_on).slice(0,10)))}
function v4dayLabel(iso){const d=new Date(iso+'T00:00:00');return `${['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'][d.getDay()]}, ${dateNice(iso).slice(0,5)}`}
function v4setupDone(){const p=state.profile||{};return n(p.height_cm)!==null&&n(p.age_years)!==null&&n(lastMetric('weight_kg'))!==null}
function v4plan(){try{return v3plan()}catch(e){return []}}
// Buổi tiếp theo: buổi đang dở hôm nay, nếu không thì buổi kế sau buổi gần nhất (giống "Next workout" của các app tập).
function v4nextDay(){const plan=v4plan();if(!plan.length)return 1;const rows=sorted('workout_entries','logged_on').filter(r=>n(r.program_day)!==null);const t=rows.find(r=>r.logged_on===today());if(t)return Math.min(plan.length,Math.max(1,Number(t.program_day)));const last=rows[0];return last?(Number(last.program_day)%plan.length)+1:1}
function v4targets(){const b=v3body(),age=n(state.profile?.age_years),h=n(state.profile?.height_cm),out={kcal:null,protein:null,water:b.w?Math.round(Math.max(1500,Math.min(3500,b.w*30))/50)*50:null,sleep:7};
 if(b.w&&h&&age){out.kcal=Math.round(v82kcal(b,h,age).target/10)*10}
 if(b.w)out.protein=v82protein(b,h);return out}
function v4ring(value,goal,label,unit,cls,nav){const v=n(value)||0,g=n(goal),pct=g?Math.min(1,v/g):0,r=34,c=2*Math.PI*r;if(!pct)cls+=' empty';return `<button type="button" class="v4-ring ${cls}" data-nav="${nav}"><svg viewBox="0 0 84 84" aria-hidden="true"><circle class="v4-ring-bg" cx="42" cy="42" r="${r}"/><circle class="v4-ring-fg" cx="42" cy="42" r="${r}" stroke-dasharray="${(c*pct).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 42 42)"/></svg><span class="v4-ring-val">${g?Math.round(pct*100)+'%':'—'}</span><strong>${label}</strong><small>${nf(v,0)}${g?' / '+nf(g,0):''} ${unit}</small></button>`}
function v4spark(k){const pts=sorted('body_measurements','measured_on').filter(r=>n(r[k])!==null).slice(0,10).reverse();if(pts.length<2)return '';const ys=pts.map(r=>Number(r[k])),lo=Math.min(...ys),hi=Math.max(...ys),sp=hi-lo||1;return `<svg class="v4-spark" viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true"><polyline points="${ys.map((y,i)=>`${(i*120/(ys.length-1)).toFixed(1)},${(32-(y-lo)/sp*28).toFixed(1)}`).join(' ')}"/></svg>`}
function v4sessions(rows=state.records.workout_entries){const plan=v4plan(),map=new Map();for(const r of rows){const d=String(r.logged_on).slice(0,10);if(!map.has(d))map.set(d,[]);map.get(d).push(r)}
 return [...map.entries()].sort((a,b)=>b[0].localeCompare(a[0])).map(([date,items])=>{const pd=n((items.find(x=>n(x.program_day)!==null)||items[0]).program_day),vol=items.reduce((s,x)=>s+(n(x.weight_kg)||0)*(n(x.sets)||0)*(n(x.reps)||0),0),sets=items.reduce((s,x)=>s+(n(x.sets)||0),0),mins=items.reduce((s,x)=>s+(n(x.minutes)||0),0);return {date,items,name:v74name(items,pd?plan[pd-1]:null),pd,vol,sets,mins}})}
// Tên buổi trong lịch sử: chỉ dùng tên trong giáo án hiện tại khi các bài đã ghi đúng là của buổi đó.
// Buổi tập theo giáo án cũ được gọi theo nhóm cơ đã tập, vì program_day chỉ là số thứ tự.
function v74list(g){const t=g.join(', ').toLowerCase();return t&&t[0].toUpperCase()+t.slice(1)}
function v74name(items,day){if(items.some(x=>x.note===V73note)&&items.every(x=>x.note===V73note||n(x.program_day)===null))return V73note;
 const done=[...new Set(items.map(x=>x.exercise).filter(v74strength))];
 if(day){const own=new Set(day.ex.flatMap(b=>[b,alternatives[b]?.[0]])),hit=done.filter(x=>own.has(x)).length;if(hit===done.length&&(!done.length||hit*2>=day.ex.length-1))return day.name}
 const g=v74groups(done);if(!g.length)return done.length||!items.length?'Buổi tập tự do':'Cardio';
 return g.length>=6?'Toàn thân':v74list(g)}
function v4prs(){const best={};for(const r of state.records.workout_entries){const w=n(r.weight_kg);if(!w)continue;const b=best[r.exercise];if(!b||w>b.w||(w===b.w&&r.logged_on<b.date))best[r.exercise]={w,date:r.logged_on,reps:n(r.reps)}}return best}
function v4sessionCard(s,prs,withDelete){const prHits=s.items.filter(x=>{const p=prs[x.exercise];return p&&p.date===x.logged_on&&n(x.weight_kg)===p.w}).length;
 return `<details class="v4-session" ${V4.openSession===s.date?'open':''} data-v4-session="${esc(s.date)}"><summary><span class="v4-session-date"><b>${v4wd[new Date(s.date+'T00:00:00').getDay()]}</b><small>${dateNice(s.date).slice(0,5)}</small></span><span class="v4-session-main"><strong>${esc(s.name)}</strong><small>${s.items.length} bài · ${s.sets} hiệp${s.vol?' · '+nf(s.vol,0)+' kg khối lượng':''}${s.mins?' · '+nf(s.mins,0)+' phút':''}</small></span>${prHits?`<span class="v4-pr">${I('trophy','sm')} ${prHits} PR</span>`:''}${I('chevronDown','sm v4-caret')}</summary><ul>${s.items.map(x=>{const p=prs[x.exercise],isPr=p&&p.date===x.logged_on&&n(x.weight_kg)===p.w;return `<li><span>${esc(x.exercise)}${isPr?' <em class="v4-pr-dot">PR</em>':''}</span><span class="muted">${n(x.minutes)&&!n(x.sets)?nf(x.minutes,0)+' phút':n(x.minutes)&&!n(x.reps)?`${nf(x.sets,0)} hiệp · ${nf(x.minutes,0)} phút`:`${nf(x.sets,0)} × ${nf(x.reps,0)}${n(x.weight_kg)!==null?' · '+nf(x.weight_kg)+' kg':''}`}</span>${withDelete?del('workout_entries',x.id):''}</li>`}).join('')}</ul></details>`}
function v4weekCard(){const week=v4week(),done=v4trainedDays(),cnt=week.filter(d=>done.has(d)).length,goal=trainingDays(),month=[...done].filter(d=>d>=daysAgo(29)).length;
 return `<section class="card v4-week"><div class="section-head"><div><h3>Tuần này</h3><p>${cnt>=goal?'Đã đạt mục tiêu tuần, giữ nhịp nhé!':`Còn ${goal-cnt} buổi để đạt ${goal} buổi/tuần`}</p></div><span class="v4-count">${cnt}<i>/${goal}</i></span></div><div class="v4-days">${week.map(d=>`<div class="v4-day ${done.has(d)?'done':''} ${d===today()?'today':''} ${d>today()?'future':''}"><small>${v4wd[new Date(d+'T00:00:00').getDay()]}</small><span>${done.has(d)?I('check','sm'):Number(d.slice(8))}</span></div>`).join('')}</div><div class="v4-week-foot"><span>${I('flame','sm')} ${month} ngày tập trong 30 ngày</span><span>${I('dumbbell','sm')} ${v4sessions().length} buổi đã ghi</span></div></section>`}
function v4nextCard(){const plan=v4plan();if(!plan.length)return '';const k=v4nextDay(),day=plan[k-1],todayRows=state.records.workout_entries.filter(r=>r.logged_on===today()&&Number(r.program_day)===k),started=todayRows.length>0,doneN=new Set(todayRows.map(r=>r.exercise)).size,total=day.ex.length;
 return `<section class="card v4-next"><div class="v4-next-top"><span class="tag">${I('target','sm')} ${started?'ĐANG TẬP HÔM NAY':'BUỔI TIẾP THEO'} · BUỔI ${k}/${plan.length}</span><span class="muted small">${v82range(day,0,day.ex.length)}${day.cardio?` · cardio ${day.cardio} phút`:''}</span></div><h2>${esc(day.name)}</h2><div class="v4-ex-chips">${day.ex.map((t,i)=>`<span><b>${i+1}</b>${esc(t)}</span>`).join('')}</div>${started?`<div class="v4-progress"><div style="width:${Math.round(doneN/total*100)}%"></div></div><p class="small muted">${doneN}/${total} bài đã xong</p>`:''}<div class="v4-next-actions"><button class="btn btn-primary" data-v4-start="${k}">${I('play','sm')} ${started?'Tiếp tục buổi tập':'Bắt đầu buổi tập'}</button><button class="btn btn-ghost" data-nav="workouts">Xem cả giáo án</button></div></section>`}
function v4goalStrip(){const p=state.profile||{},tw=n(p.target_weight_kg),cw=n(lastMetric('weight_kg'));return `<div class="v4-goal-strip"><span>${I('target','sm')} <b>${esc(v3goal())}</b></span><span>${trainingDays()} buổi/tuần</span><span>${esc(String(p.goal_months||6))} tháng</span>${tw&&cw?`<span>Cân mục tiêu ${nf(tw)} kg (${cw>tw?'còn '+nf(cw-tw):cw<tw?'còn +'+nf(tw-cw):'đã đạt'}${cw!==tw?' kg':''})</span>`:''}<button class="btn btn-text btn-sm" data-v4-goto="profile">Chỉnh mục tiêu ${I('chevron','sm')}</button></div>`}
dashboardPage=function(){
 const name=esc((state.profile?.display_name||'bạn').trim().split(' ').pop()),t=v4targets(),w=latestWellness(),wToday=w.logged_on===today()?w:{},cur=latestBody(),first=firstBody(),dw=n(cur.weight_kg)!==null&&n(first.weight_kg)!==null?Number(cur.weight_kg)-Number(first.weight_kg):null,dwa=n(cur.waist_cm)!==null&&n(first.waist_cm)!==null?Number(cur.waist_cm)-Number(first.waist_cm):null,prs=v4prs(),prList=Object.entries(prs).sort((a,b)=>b[1].date.localeCompare(a[1].date)).slice(0,5),sess=v4sessions().slice(0,4);
 const onboarding=!v4setupDone();
 return `${pageHeader('Hôm nay',`${v4dayLabel(today())} · Chào ${name}, sẵn sàng tập chưa?`,`<button class="btn btn-primary btn-sm" data-v4-start="${v4nextDay()}">${I('play','sm')} <span class="btn-label">Bắt đầu tập</span></button>`)}
 ${onboarding?`<div class="v4-onboard">${I('info','sm')}<span><b>Bước 1:</b> nhập chiều cao, tuổi và cân nặng để app tạo giáo án, mục tiêu calo và protein riêng cho bạn.</span></div>${v31setup()}`:v4goalStrip()}
 <div class="v4-grid-top">${v4nextCard()}${v4weekCard()}</div>
 <section class="card v4-today"><div class="section-head"><div><h3>Chỉ số hôm nay</h3><p>Chạm vào từng vòng để ghi nhanh.</p></div></div><div class="v4-rings">${v4ring(sumForToday('calories'),t.kcal,'Calo','kcal','kcal','nutrition')}${v4ring(sumForToday('protein_g'),t.protein,'Protein','g','prot','nutrition')}${v4ring(wToday.water_ml,t.water,'Nước','ml','water','wellness')}${v4ring(wToday.sleep_hours,t.sleep,'Giấc ngủ','giờ','sleep','wellness')}</div>${t.kcal?'':'<p class="form-note">Nhập tuổi, chiều cao, cân nặng ở Hồ sơ để có mục tiêu calo.</p>'}</section>
 <section class="v4-body-grid"><button type="button" class="card v4-tile" data-nav="progress"><span class="v4-tile-h">${I('weight','sm')} Cân nặng</span><strong>${nf(cur.weight_kg)}<small> kg</small></strong>${v4spark('weight_kg')}<span class="v4-delta ${dw===null?'':dw<0?'down':dw>0?'up':''}">${dw===null?'Chưa đủ dữ liệu':(dw>0?'+':'')+nf(dw)+' kg từ lần đo đầu'}</span></button><button type="button" class="card v4-tile" data-nav="progress"><span class="v4-tile-h">${I('activity','sm')} Vòng eo</span><strong>${nf(cur.waist_cm)}<small> cm</small></strong>${v4spark('waist_cm')}<span class="v4-delta ${dwa===null?'':dwa<0?'down':dwa>0?'up':''}">${dwa===null?'Chưa đủ dữ liệu':(dwa>0?'+':'')+nf(dwa)+' cm từ lần đo đầu'}</span></button><button type="button" class="card v4-tile" data-nav="progress"><span class="v4-tile-h">${I('calendar','sm')} Lần đo gần nhất</span><strong class="v4-tile-date">${cur.measured_on?dateNice(cur.measured_on).slice(0,5):'—'}</strong><span class="v4-delta">${cur.measured_on&&cur.measured_on<daysAgo(7)?'Đã hơn 1 tuần, nên đo lại':'Đo lại mỗi tuần, cùng giờ'}</span><span class="btn btn-ghost btn-sm">${I('plus','sm')} Ghi số đo</span></button></section>
 <div class="v4-grid-bottom"><section class="card"><div class="section-head"><div><h3>Buổi tập gần đây</h3><p>Gộp theo ngày, kèm tổng khối lượng (kg × hiệp × rep).</p></div><button class="btn btn-text btn-sm" data-nav="workouts">Tất cả ${I('chevron','sm')}</button></div>${sess.length?sess.map(s=>v4sessionCard(s,prs,false)).join(''):empty('Chưa có buổi tập nào. Bấm “Bắt đầu tập” để ghi buổi đầu tiên.')}</section><section class="card"><div class="section-head"><div><h3>${I('trophy','sm')} Kỷ lục cá nhân</h3><p>Mức tạ cao nhất của từng bài.</p></div></div>${prList.length?`<ul class="v4-pr-list">${prList.map(([ex,p])=>`<li><span><strong>${esc(ex)}</strong><small>${dateNice(p.date)}</small></span><b>${nf(p.w)} kg${p.reps?` × ${nf(p.reps,0)}`:''}</b></li>`).join('')}</ul>`:empty('Hoàn thành bài có tạ để ghi kỷ lục đầu tiên.')}</section></div>`;
};
// --- Tập luyện: giữ checklist cũ, thêm hẹn giờ nghỉ và lịch sử theo buổi ---
const _v4workouts=workoutsPage;
workoutsPage=function(){let html=_v4workouts();
 html=html.replace('<span class="date-chip">',`<button type="button" class="btn btn-ghost btn-sm" data-v4-timer>${I('timer','sm')} <span class="btn-label">Nghỉ ${V4.rest}s</span></button><span class="date-chip">`);
 html=html.split('data-nav="dashboard">Đổi lịch & mục tiêu').join('data-v4-goto="profile">Đổi lịch & mục tiêu');
 const a=html.indexOf('<section class="card v3-section"><div class="section-head"><div><h3>Nhật ký bài tập'),b=a<0?-1:html.indexOf('</section>',a)+10;
 if(a>=0&&b>a){const prs=v4prs(),s=v4sessions();html=html.slice(0,a)+`<section class="card v3-section"><div class="section-head"><div><h3>Lịch sử buổi tập</h3><p>${s.length} buổi · bấm vào một buổi để xem chi tiết hoặc xóa bài ghi nhầm.</p></div></div>${s.length?s.slice(0,30).map(x=>v4sessionCard(x,prs,true)).join(''):empty('Chưa có buổi tập nào.')}</section>`+html.slice(b)}
 return html};
// --- Tiến độ: biểu đồ lên đầu, bảng mục tiêu sau ---
const _v4progress=progressPage;
progressPage=function(){let html=_v4progress();const A='<section class="card v3-section"><div class="section-head"><div><span class="tag">BODY TARGET',H='<section class="card"><div class="section-head"><div><h3>Lịch sử chỉ số',a=html.indexOf(A);if(a<0)return html;const c=html.indexOf('</section>',a)+10,part=html.slice(a,c);html=html.slice(0,a)+html.slice(c);const h=html.indexOf(H);return h<0?html+part:html.slice(0,h)+part+html.slice(h)};
// --- Dinh dưỡng: tóm tắt calo còn lại + bữa theo nhóm, kiểu nhật ký ăn uống ---
function v4nutritionSummary(){const t=v4targets(),eat=sumForToday('calories'),p=sumForToday('protein_g'),c=sumForToday('carbs_g'),f=sumForToday('fat_g'),left=t.kcal!==null?t.kcal-eat:null,fatT=t.kcal?Math.round(t.kcal*.25/9):null,carbT=t.kcal&&t.protein?Math.max(0,Math.round((t.kcal-t.protein*4-fatT*9)/4)):null,meals=['Sáng','Trưa','Tối','Phụ','Khác'],rows=state.records.nutrition_entries.filter(x=>x.logged_on===today());
 const bar=(l,v,g,cls)=>`<div class="v4-macro"><span>${l}</span><b>${nf(v,0)}${g?' / '+nf(g,0):''} g</b><div class="v4-progress ${cls}"><div style="width:${g?Math.min(100,v/g*100):0}%"></div></div></div>`;
 return `<section class="card v4-nutri"><div class="v4-kcal"><div><small>Mục tiêu</small><strong>${t.kcal?nf(t.kcal,0):'—'}</strong></div><span>−</span><div><small>Đã ăn</small><strong>${nf(eat,0)}</strong></div><span>=</span><div class="${left!==null&&left<0?'over':''}"><small>${left!==null&&left<0?'Vượt':'Còn lại'}</small><strong>${left===null?'—':nf(Math.abs(left),0)}</strong></div><em>kcal</em></div><div class="v4-macros">${bar('Protein',p,t.protein,'prot')}${bar('Carbs',c,carbT,'carb')}${bar('Chất béo',f,fatT,'fat')}</div><div class="v4-meals">${meals.map(m=>{const r=rows.filter(x=>x.meal_type===m);if(!r.length&&m==='Khác')return '';return `<div class="v4-meal"><span>${m}</span><b>${r.length?nf(r.reduce((s,x)=>s+(n(x.calories)||0),0),0)+' kcal':'<i>chưa ghi</i>'}</b></div>`}).join('')}</div>${t.kcal?'<p class="form-note">Mục tiêu ước tính theo Mifflin–St Jeor, số buổi tập và mục tiêu của bạn; chỉnh theo cân nặng thực tế sau 2–3 tuần.</p>':'<p class="form-note">Nhập tuổi, chiều cao, cân nặng ở Hồ sơ để có mục tiêu calo.</p>'}</section>`}
const _v4nutrition=nutritionPage;
nutritionPage=function(){let html=_v4nutrition();const cut=(start)=>{const a=html.indexOf(start);if(a<0)return '';const b=html.indexOf('</section>',a)+10;const part=html.slice(a,b);html=html.slice(0,a)+html.slice(b);return part};
 cut('<section class="card"><div class="section-head"><div><h3>Tổng dinh dưỡng hôm nay');
 return insertAfterHeader(html,v4nutritionSummary())};
// --- Hồ sơ: nơi duy nhất để chỉnh mục tiêu; ẩn thẻ số đo chưa có dữ liệu ---
v31profileSummary=function(){const p=state.profile||{},cards=ALLM.map(([k,t,u,pk])=>{const valid=sorted('body_measurements','measured_on').filter(r=>n(r[k])!==null);if(!valid.length)return '';const last=valid[0],first=valid.at(-1);return `<div class="v3-metric"><small>${t}</small><strong>${nf(last[k])} ${u}</strong><span>Ban đầu: ${nf(first[k])} ${u}</span><span>Thay đổi: ${goalDelta(valid.length>1?Number(last[k])-Number(first[k]):null,u)}</span>${n(p[pk])!==null?`<span>Mục tiêu: ${nf(p[pk])} ${u}</span>`:''}</div>`}).join('');
 return `<section class="card v3-section"><div class="section-head"><div><span class="tag">HỒ SƠ</span><h3>${esc(p.display_name||'Thành viên')}</h3><p>${n(p.age_years)!==null?nf(p.age_years,0)+' tuổi · ':''}${n(p.height_cm)!==null?nf(p.height_cm)+' cm · ':''}${trainingDays()} buổi/tuần · ${esc(v3goal())}</p></div><button class="btn btn-ghost btn-sm" data-v4-goto="goal-setup">Chỉnh mục tiêu</button></div><div class="v3-metrics">${cards||empty('Chưa có số đo. Nhập ở phần mục tiêu bên dưới.')}</div></section>${v31setup()}`};
// --- Khung trang: nhãn điều hướng gọn, thẻ tuần ở sidebar ---
const _v4layout=pageLayout;
pageLayout=function(){let html=_v4layout();const week=v4week(),done=v4trainedDays(),cnt=week.filter(d=>done.has(d)).length;
 html=html.replace(/<div class="side-tip">[\s\S]*?<\/p><\/div>/,`<div class="side-tip v4-side"><span class="tag dark">${I('flame','sm')} TUẦN NÀY</span><h4>${cnt}/${trainingDays()} buổi</h4><div class="v4-progress"><div style="width:${Math.min(100,cnt/trainingDays()*100)}%"></div></div><button class="btn btn-primary btn-sm full" data-v4-start="${v4nextDay()}">${I('play','sm')} Bắt đầu tập</button></div>`);
 const bn=html.indexOf('<nav class="bottom-nav"');if(bn>0)html=html.slice(0,bn)+html.slice(bn).replace('<span>Tổng quan</span>','<span>Hôm nay</span>');
 return html};
// --- Đăng nhập: bỏ số phiên bản, gom lựa chọn phụ thành liên kết ---
const _v4auth=renderAuth;
renderAuth=function(){let html=_v4auth();
 html=html.replace(/<p class="small muted" style="margin-top:8px">V[\d.]+[^<]*<\/p>/,'');
 html=html.replace('<button type="button" class="btn btn-ghost full" style="margin-top:12px;white-space:normal" data-auth-tab="otp">Nhập mã OTP / Gửi lại mã</button>','<button type="button" class="btn btn-text v4-otp-link" data-auth-tab="otp">Đã có mã xác nhận email?</button>');
 html=html.replace(/<div class="auth-foot">[\s\S]*?<\/section>/,`<ul class="v4-auth-feats"><li><i class="v4-feat-ic">${I('dumbbell','sm')}</i><span><b>Giáo án theo mục tiêu</b>Tăng cơ, giảm mỡ, V-Taper, 1–6 buổi/tuần</span></li><li><i class="v4-feat-ic">${I('trending','sm')}</i><span><b>Theo dõi số đo & kỷ lục</b>Biểu đồ cân nặng, vòng eo và mức tạ</span></li><li><i class="v4-feat-ic">${I('meal','sm')}</i><span><b>Calo & protein mỗi ngày</b>Biết còn bao nhiêu để ăn</span></li></ul></section>`);
 return html};
// --- Hẹn giờ nghỉ giữa hiệp (nằm ngoài #app nên không mất khi render lại) ---
function v4timerEl(){let el=document.getElementById('v4-timer');if(!el){el=document.createElement('div');el.id='v4-timer';el.setAttribute('role','timer');el.setAttribute('aria-live','off');document.body.appendChild(el)}return el}
function v4timerTick(){const el=v4timerEl(),left=Math.max(0,Math.round((V4.timerEnd-Date.now())/1000));if(!V4.timerEnd){el.className='';el.innerHTML='';return}
 el.className='show'+(left===0?' done':'');el.innerHTML=`<span>${I('timer','sm')} ${left?'Nghỉ':'Hết giờ nghỉ!'}</span><strong>${String(Math.floor(left/60)).padStart(2,'0')}:${String(left%60).padStart(2,'0')}</strong><button type="button" data-v4-t="-15">−15</button><button type="button" data-v4-t="15">+15</button><button type="button" data-v4-t="stop">${left?'Bỏ qua':'Đóng'}</button>`;
 if(left===0){clearInterval(V4.timerId);V4.timerId=null;try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}}
function v4timerStart(sec=V4.rest){V4.timerEnd=Date.now()+sec*1000;clearInterval(V4.timerId);V4.timerId=setInterval(v4timerTick,500);v4timerTick()}
document.addEventListener('click',e=>{
 const s=e.target.closest('[data-v4-start]');if(s){state.programDay=Number(s.dataset.v4Start)||1;V3.day=today();state.videoExercise=null;state.page='workouts';state.mobileMore=false;render();window.scrollTo(0,0);return}
 const g=e.target.closest('[data-v4-goto]');if(g){const id=g.dataset.v4Goto;if(id==='profile'||state.page!=='profile'){state.page='profile';render()}setTimeout(()=>document.getElementById('goal-setup')?.scrollIntoView({behavior:'smooth',block:'start'}),30);return}
 if(e.target.closest('[data-v4-timer]')){v4timerStart();return}
 const t=e.target.closest('[data-v4-t]');if(t){const v=t.dataset.v4T;if(v==='stop'){V4.timerEnd=0;clearInterval(V4.timerId);V4.timerId=null;v4timerTick()}else{V4.timerEnd=Math.max(Date.now(),V4.timerEnd)+Number(v)*1000;if(!V4.timerId)V4.timerId=setInterval(v4timerTick,500);v4timerTick()}return}
});
document.addEventListener('toggle',e=>{const d=e.target;if(d.matches&&d.matches('[data-v4-session]'))V4.openSession=d.open?d.dataset.v4Session:(V4.openSession===d.dataset.v4Session?null:V4.openSession)},true);
// Tích "Hoàn thành" một bài có tạ → tự bật đồng hồ nghỉ như các app ghi buổi tập.
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-v3-check]')&&e.target.checked){const row=e.target.closest('[data-v3-ex]'),kind=row&&V3ex[row.dataset.v3Ex]?.[2];if(kind&&kind!=='walk'){const day=v51plan()?.day;v4timerStart(v82rest({kind,rest:day?.rx?.[row.dataset.baseEx]?.rest}))}}});

// ===== V4.1 · Mỗi ngày một nhóm cơ, thêm "Upper body tổng hợp" =====
V39grp.upper=['Upper body tổng hợp',['Machine Chest Press','Lat Pulldown','Shoulder Press Machine','Seated Cable Row','Machine Lateral Raise','Triceps Pushdown','Preacher Curl Machine']];
V39grp.f1=V39grp.upper;
V39grp.f2=['Chân & mông',['Leg Press','Hack Squat Machine','Hip Thrust Machine','Seated Leg Curl','Standing Calf Raise']];
V39grp.full=['Toàn thân tổng hợp',['Machine Chest Press','Lat Pulldown','Leg Press','Shoulder Press Machine','Seated Leg Curl']];
for(const k of ['gain','cut','health','strength'])V39order[k]=['chest','lats','legs','upper','arms','glute'];
V39order.v=['vlats','vchest','legs','upper','back2','arms'];
// Vào trang Tập luyện từ menu: mở thẳng nhóm cơ của hôm nay.
document.addEventListener('click',e=>{const t=e.target.closest('[data-nav="workouts"]');if(t){state.programDay=v4nextDay();V3.day=today()}},true);
document.addEventListener('change',e=>{if(e.target.matches&&e.target.matches('[data-v4-day]')){state.programDay=Number(e.target.value)||1;state.videoExercise=null;render()}});
const _v41workouts=workoutsPage;
workoutsPage=function(){let html=_v41workouts();const plan=v4plan(),k=Math.min(plan.length,Math.max(1,state.programDay)),next=v4nextDay(),day=plan[k-1];if(!day)return html;
 const pick=`<div class="v4-group-pick"><div><small>${k===next&&V3.day===today()?'Hôm nay tập':'Đang xem'}</small><strong>${esc(day.name)}</strong><span class="muted small">${day.ex.length} bài · ${v82range(day,0,day.ex.length)} · ${plan.length} buổi/tuần</span></div><label class="input-group"><span class="field-label">Đổi buổi</span><select class="select" data-v4-day>${plan.map((p,i)=>`<option value="${i+1}" ${i+1===k?'selected':''}>${esc(p.name)}${i+1===next?' (hôm nay)':''}</option>`).join('')}</select></label></div>`;
 return html.replace(/<div class="pill-tabs">(?:<button data-program-day[^>]*>[^<]*<\/button>)+<\/div>/,pick)};


// ===== V4.2 · Màn hình đăng nhập kể chuyện bằng cú cuộn (skill scroll-craft) =====
// Chỉ màn hình đăng nhập có hiệu ứng cuộn. Khi đã vào app, các trang làm việc giữ nguyên để thao tác nhanh lúc tập.
function v42story(){
 const feats=[['dumbbell','Mỗi nhóm cơ 2 lần mỗi tuần','Giáo án tự xếp theo mục tiêu và số buổi mỗi tuần.'],['play','Video từng bài','Xem đúng động tác ngay trong buổi tập.'],['timer','Hẹn giờ nghỉ','Tích xong một hiệp là đồng hồ nghỉ tự chạy.'],['trending','Số đo & biểu đồ','Cân nặng, vòng eo, vai, đùi, bắp chân theo tuần.'],['meal','Calo & protein','Biết hôm nay còn được ăn bao nhiêu.'],['users','PT theo dõi','Cho huấn luyện viên xem tiến độ khi bạn bật chia sẻ.']];
 return `<div class="sc-story">
 <section class="v42-argue" data-sc-act="pin" data-sc-span="3"><div data-sc-stage class="v42-argue-stage">
  <canvas class="v42-pulse" data-pulse data-pulse-big aria-hidden="true"></canvas>
  <p class="v42-line" data-sc-cue="0 0.3 0">Tuần trước bạn đẩy ngực bao nhiêu ký?</p>
  <p class="v42-line v42-line--trail" data-sc-cue="0.24 0.54">Không ghi lại thì không nhớ.</p>
  <p class="v42-line v42-line--mid" data-sc-cue="0.48 0.76">Không nhớ thì khó tăng tạ.</p>
  <div class="v42-turn" data-sc-cue="0.72 1 0.25 0.15"><h2 data-sc-kinetic="lines">Mỗi hiệp bạn ghi hôm nay là mức tạ bạn vượt tuần sau.</h2></div>
 </div></section>
 <section class="v42-feats" data-sc-act="pan" data-sc-span="2.6"><div data-sc-stage class="v42-feats-stage"><div class="v42-rail" data-sc-pan="0.04">
  <div class="v42-rail-lead"><h2>Mọi thứ cho một buổi tập</h2><p>Từ lúc mở app ở phòng gym đến lúc xem lại tiến độ cuối tuần.</p></div>
  ${feats.map(([ic,t,d])=>`<article class="v42-feat"><i>${I(ic)}</i><h3>${t}</h3><p>${d}</p></article>`).join('')}
 </div></div></section>
 <section class="v42-chart-sec" data-sc-act="flow"><div class="v42-chart-wrap">
  <div class="v42-chart-copy" data-sc-in data-sc-stagger="70"><h2>Thấy mình đổi khác theo từng tuần</h2><p>Nhập số đo mỗi tuần một lần, biểu đồ tự vẽ đường đi của bạn.</p></div>
  <figure class="v42-chart" data-sc-reveal="right" data-sc-reveal-at="0.12 0.5"><figcaption><small>VÍ DỤ BIỂU ĐỒ</small><b>Vòng eo theo tuần</b></figcaption>
   <svg viewBox="0 0 320 170" role="img" aria-label="Biểu đồ minh họa vòng eo giảm dần qua 8 tuần"><path class="v42-grid" d="M0 30H320M0 75H320M0 120H320"/><path class="v42-area" d="M0 40 L45 48 L90 58 L135 66 L180 82 L225 96 L270 104 L320 118 L320 170 L0 170Z"/><path class="v42-line-path" d="M0 40 L45 48 L90 58 L135 66 L180 82 L225 96 L270 104 L320 118"/><circle cx="320" cy="118" r="5" fill="#36f58c"/></svg>
   <div class="v42-axis"><span>Tuần 1</span><span>Tuần 8</span></div></figure>
 </div></section>
 <section class="v42-close" data-sc-act="pin" data-sc-span="1.4"><div data-sc-stage class="v42-close-stage" data-sc-spotlight>
  <canvas class="v42-pulse v42-pulse--calm" data-pulse aria-hidden="true"></canvas>
  <div class="v42-close-inner">
   <p class="v42-bpm" data-sc-cue="0 1 0 0"><i></i>Nhịp của bạn lúc này: <b data-bpm>64</b> bpm</p>
   <h2 data-sc-cue="0 1 0 0" data-sc-kinetic="lines">Dừng cuộn, nhịp tim chậm lại. Giờ thì ghi buổi tập đầu tiên.</h2>
   <div class="v42-close-cta" data-sc-cue="0 1 0 0" data-sc-rise="0"><button type="button" class="btn btn-primary v42-xl" data-v42-top data-sc-magnet="0.26">Đăng nhập hoặc tạo tài khoản</button></div>
  </div>
  <div class="v42-foot">VIBUFF · Nhật ký sức khỏe cá nhân · Không thay thế tư vấn y tế</div>
 </div></section>
</div>`}
const _v42auth=renderAuth;
renderAuth=function(){let html=_v42auth();
 html=html.replace('<div class="auth-hero">','<p class="v42-hero-bpm" aria-hidden="true"><i></i><b data-bpm>64</b> bpm</p><div class="auth-hero">');
 return html+v42story()};
const _v42render=render;
let v42onAuth=false;
render=function(){_v42render();const onAuth=!!document.querySelector('.sc-story');if(v42onAuth&&!onAuth)window.scrollTo(0,0);v42onAuth=onAuth;if(window.VFScroll){if(onAuth)VFScroll.attach();else VFScroll.app(state.page)}};
document.addEventListener('click',e=>{if(e.target.closest('[data-v42-top]')){window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});setTimeout(()=>document.querySelector('#auth-form input[name="email"]')?.focus({preventScroll:true}),450)}});


// ===== V4.3 · Hiệu ứng nhẹ bên trong app: dải nhịp tim dưới tiêu đề trang =====
const _v43layout=pageLayout;
pageLayout=function(){const html=_v43layout(),i=html.indexOf('<div class="topbar"');if(i<0)return html;
 const end=v43topEnd(html,i);if(end<0)return html;
 const strip=`<div class="v43-pulse" aria-hidden="true"><canvas data-pulse></canvas><span><i></i><b data-bpm>64</b> bpm</span></div>`;
 return html.slice(0,end)+strip+html.slice(end)};
function v43topEnd(html,start){let depth=0,re=/<\/?div\b[^>]*>/g;re.lastIndex=start;let m;while((m=re.exec(html))){if(m[0][1]==='/'){depth--;if(depth===0)return re.lastIndex}else depth++}return -1}

// ===== V4.4 · Mỗi trang một bài (kèm video, nút trước/sau) + bài thay thế bằng máy cáp; mỗi trang một món ăn =====
// Bài thay thế dùng lại cơ chế "alternatives" của V3 (V3.9 đã xóa danh sách cũ). Bản ghi lưu đúng tên bài đã tập.
const V44cable={
 'Incline Machine Press':['Low-to-High Cable Fly','i6WHN9L5uYk','push','Ròng rọc thấp, kéo tay chéo lên ngang ngực trên; khuỷu hơi gập, hạ chậm.'],
 'Machine Chest Press':['Standing Cable Chest Press','u74FbPhR8iE','push','Bước một chân lên trước, siết bụng, đẩy tay cầm ra trước ngang ngực.'],
 'Pec Deck Fly':['Cable Chest Fly','wDJozUD0bnQ','push','Ròng rọc ngang vai, ôm tay vào giữa như ôm thùng, không kéo tay quá sau lưng.'],
 'Shoulder Press Machine':['Seated Cable Shoulder Press','bREeDArAsOw','push','Ghế đặt giữa hai ròng rọc thấp, đẩy thẳng lên, không khóa khuỷu.'],
 'Machine Lateral Raise':['Cable Lateral Raise','avgijcFcjcE','raise','Ròng rọc thấp phía bên kia người, nâng tay đến ngang vai, hạ chậm.'],
 'Reverse Pec Deck':['Cable Reverse Fly','IaPphp40p64','pull','Hai dây bắt chéo ngang vai, mở tay ra sau bằng vai sau, không ngả lưng.'],
 'Assisted Pull-up Machine':['Half-kneeling Cable Pulldown','Vu3OrBHrMNk','pull','Quỳ một gối, kéo khuỷu xuống sát sườn từng tay, thân không xoay.'],
 'Chest-supported Row Machine':['Single-arm Cable Row','SqlsitqMeMs','pull','Ngồi hoặc đứng vững, kéo khuỷu ra sau từng tay, bóp bả vai 1 giây.'],
 'Hack Squat Machine':['Cable Goblet Squat','sja6tF4i9us','squat','Ôm tay cầm trước ngực, ngồi xuống giữa hai gót, gối theo hướng mũi chân.'],
 'Leg Press':['Cable Split Squat','QTxl6Ct3qkE','squat','Hai chân trước sau, hạ gối sau thẳng xuống, thân thẳng; làm đủ mỗi bên.'],
 'Leg Extension':['Standing Cable Leg Extension','8TkAbr4nchs','squat','Đai cổ chân, vịn máy, duỗi gối có kiểm soát, không khóa gối.'],
 'Seated Leg Curl':['Standing Cable Leg Curl','_V0Y9YFAyFo','hinge','Đai cổ chân, vịn máy, gập gối kéo gót về mông, hông giữ yên.'],
 'Hip Thrust Machine':['Cable Pull-through','_u4gJO0ELhE','hinge','Quay lưng vào ròng rọc thấp, đẩy hông ra sau rồi siết mông đứng thẳng.'],
 'Hip Abduction Machine':['Standing Cable Hip Abduction','bGlm-qTnfTI','squat','Đai cổ chân, đứng nghiêng, đưa chân sang ngang chậm, thân không nghiêng.'],
 'Standing Calf Raise':['Cable Calf Raise','Z6l_MUXvonY','squat','Cầm tay cầm ròng rọc thấp, nhón gót hết biên độ, hạ chậm 2–3 giây.'],
 'Seated Calf Raise':['Cable Calf Raise','Z6l_MUXvonY','squat','Cầm tay cầm ròng rọc thấp, nhón gót hết biên độ, hạ chậm 2–3 giây.'],
 'Preacher Curl Machine':['Cable Bicep Curl','7e62jkaXZ7c','curl','Khuỷu sát thân, gập tay chậm, không vung người.'],
 'Ab Crunch Machine':['Kneeling Cable Crunch','0KEP6A1deBE','core','Quỳ trước ròng rọc cao, cuộn thân bằng bụng, hông đứng yên.']};
const V44onCable=new Set(['Lat Pulldown','Straight-arm Pulldown','Seated Cable Row','Face Pull','Triceps Pushdown','Pallof Press','Cable Woodchop','Cable Crunch']);
for(const [base,[alt,vid,kind,cue]] of Object.entries(V44cable)){if(!V3ex[base])continue;alternatives[base]=[alt,'Máy cáp',kind,cue,kind==='core'?'pull':kind];V3ex[alt]=[vid,V3ex[base][1],kind,cue]}
const V44={ex:{},food:{}};
function v44exKey(){return `${V3.day}|${state.programDay}`}
const _v44workouts=workoutsPage;
workoutsPage=function(){let html=_v44workouts();
 html=html.replace(/<small>Không có thiết bị\? ([^<·]*?) · Máy cáp<\/small>/g,'<small><b class="v44-cable">MÁY CÁP</b> Máy bận? Thay bằng <strong>$1</strong></small>').replace(/>Dùng bài thay thế</g,'>Đổi sang máy cáp<').replace(/>Về bài chính</g,'>Về bài máy chính<');
 return html};
function v44player(row){if(!row||row.querySelector('.vf39-vid'))return;const top=row.querySelector('.v3-extop');(top||row).insertAdjacentHTML(top?'afterend':'beforeend',v39player(row.dataset.v3Ex));const b=row.querySelector('[data-video]');if(b)b.textContent='Ẩn video'}
function v44navHTML(rows,i,where){const done=rows.map(r=>r.classList.contains('completed'));return `<div class="v44-nav v44-${where}"><button type="button" class="btn btn-ghost v44-prev" data-v44-step="-1" ${i<=0?'disabled':''} aria-label="Bài trước">‹ <span>Bài trước</span></button><div class="v44-mid"><b>Bài ${i+1}<small> / ${rows.length}</small></b><div class="v44-dots">${rows.map((r,k)=>`<button type="button" data-v44-go="${k}" class="${k===i?'on':''} ${done[k]?'done':''}" aria-label="Bài ${k+1}: ${esc(r.dataset.v3Ex)}"></button>`).join('')}</div></div><button type="button" class="btn ${done[i]&&i<rows.length-1?'btn-primary':'btn-ghost'} v44-next" data-v44-step="1" ${i>=rows.length-1?'disabled':''} aria-label="Bài sau"><span>Bài sau</span> ›</button></div>`}
function v44exApply(focus){const list=document.querySelector('.v3-worklist');if(!list)return;const rows=[...list.querySelectorAll(':scope > .v3-exrow')];if(!rows.length)return;
 const key=v44exKey();let i=V44.ex[key];if(i===undefined){i=rows.findIndex(r=>!r.classList.contains('completed'));if(i<0)i=0}i=Math.max(0,Math.min(rows.length-1,i));V44.ex[key]=i;
 list.classList.add('v44-step');list.querySelectorAll('.v44-nav').forEach(x=>x.remove());
 rows.forEach((r,k)=>{r.classList.toggle('v44-on',k===i);if(k!==i){const v=r.querySelector('.vf39-vid');if(v){v.remove();const b=r.querySelector('[data-video]');if(b)b.textContent='Xem video'}}});
 v44player(rows[i]);
 list.insertAdjacentHTML('afterbegin',v44navHTML(rows,i,'top'));list.insertAdjacentHTML('beforeend',v44navHTML(rows,i,'bottom'));
 if(focus){const t=list.querySelector('.v44-top');if(t&&t.getBoundingClientRect().top<70)t.scrollIntoView({block:'start',behavior:'smooth'})}}
function v44foodApply(){const list=document.querySelector('.vf39-list');if(!list)return;const act=document.querySelector('[data-vf39-cat].active')?.dataset.vf39Cat;const items=[...list.querySelectorAll('.vf39-food')].filter(r=>r.dataset.cat===act);if(!items.length)return;
 let i=Math.max(0,Math.min(items.length-1,V44.food[act]||0));V44.food[act]=i;list.classList.add('v44-step');
 list.querySelectorAll('.vf39-food').forEach(r=>r.classList.toggle('v44-on',r===items[i]));
 const qty=r=>Number(r.querySelector('[data-vf39-q]')?.value)||0;
 let nav=list.querySelector('.v44-fnav');if(!nav){list.insertAdjacentHTML('afterbegin','<div class="v44-nav v44-fnav"></div>');nav=list.querySelector('.v44-fnav')}
 nav.innerHTML=`<button type="button" class="btn btn-ghost v44-prev" data-v44-fstep="-1" ${i<=0?'disabled':''} aria-label="Món trước">‹ <span>Món trước</span></button><div class="v44-mid"><b>Món ${i+1}<small> / ${items.length}</small></b><div class="v44-dots">${items.map((r,k)=>`<button type="button" data-v44-fgo="${k}" class="${k===i?'on':''} ${qty(r)>0?'done':''}" aria-label="${esc(r.querySelector('strong')?.textContent||'')}"></button>`).join('')}</div></div><button type="button" class="btn btn-ghost v44-next" data-v44-fstep="1" ${i>=items.length-1?'disabled':''} aria-label="Món sau"><span>Món sau</span> ›</button>`}
const _v44render=render;
render=function(){_v44render();if(!state.user)return;if(state.page==='workouts')v44exApply(false);else if(state.page==='nutrition')v44foodApply()};
document.addEventListener('click',e=>{
 const s=e.target.closest('[data-v44-step]'),g=e.target.closest('[data-v44-go]');
 if(s||g){const key=v44exKey(),cur=V44.ex[key]||0;V44.ex[key]=g?Number(g.dataset.v44Go):cur+Number(s.dataset.v44Step);v44exApply(true);return}
 const fs=e.target.closest('[data-v44-fstep]'),fg=e.target.closest('[data-v44-fgo]');
 if(fs||fg){const act=document.querySelector('[data-vf39-cat].active')?.dataset.vf39Cat;V44.food[act]=fg?Number(fg.dataset.v44Fgo):(V44.food[act]||0)+Number(fs.dataset.v44Fstep);v44foodApply();return}
 if(e.target.closest('[data-vf39-cat],[data-vf39-dec],[data-vf39-inc],[data-vf39-clear]'))v44foodApply()});
document.addEventListener('input',e=>{if(e.target.dataset?.vf39Q!==undefined)v44foodApply()});
document.addEventListener('change',e=>{if(e.target.id==='v3-date')setTimeout(()=>v44exApply(false),0)});
// Vuốt trái/phải trên điện thoại để chuyển bài hoặc món (bỏ qua khi chạm vào ô chọn, video).
let v44touch=null;
document.addEventListener('touchstart',e=>{const l=e.target.closest('.v44-step');v44touch=l&&!e.target.closest('select,input,iframe,textarea,button,a')&&e.touches.length===1?{l,x:e.touches[0].clientX,y:e.touches[0].clientY}:null},{passive:true});
document.addEventListener('touchend',e=>{if(!v44touch)return;const t=e.changedTouches[0],dx=t.clientX-v44touch.x,dy=t.clientY-v44touch.y,l=v44touch.l;v44touch=null;if(Math.abs(dx)<60||Math.abs(dy)>Math.abs(dx)*.6)return;const btn=l.querySelector(dx<0?'.v44-next':'.v44-prev');if(btn&&!btn.disabled)btn.click()},{passive:true});

// V4.5: bỏ nút "Xem bản demo" khỏi màn hình đăng nhập. Chỉ người làm app mở demo bằng địa chỉ có #demo để thử.
window.addEventListener('load',()=>setTimeout(()=>{if(location.hash==='#demo'&&!state.user)startDemo()},300));

// ===== V4.6 · Đồng hồ nghỉ thu thành một icon tròn nổi: kéo đi đâu cũng được, bấm để mở =====
// Bỏ nút "Nghỉ 90s" cố định trên đầu trang Tập. Icon nhớ vị trí (localStorage), dính vào mép gần nhất khi thả.
const V46={posKey:'vf_timer_fab_pos',restKey:'vf_timer_rest',open:false,total:0,drag:null,moved:false,size:56};
try{const r=Number(localStorage.getItem(V46.restKey));if(r>=15&&r<=600)V4.rest=r}catch(e){}
const v46mmss=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
function v46fab(){let b=document.getElementById('v46-fab');if(b)return b;
 b=document.createElement('button');b.type='button';b.id='v46-fab';b.setAttribute('aria-label','Đồng hồ nghỉ giữa hiệp (kéo để di chuyển)');b.setAttribute('aria-expanded','false');
 b.innerHTML=`<svg class="v46-ring" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="25"/><circle class="v46-arc" cx="28" cy="28" r="25" pathLength="100"/></svg><span class="v46-ic">${I('timer')}</span><span class="v46-t"></span>`;
 document.body.appendChild(b);
 b.addEventListener('pointerdown',e=>{if(e.button)return;const r=b.getBoundingClientRect();V46.drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:e.clientX-r.left,oy:e.clientY-r.top};V46.moved=false});
 addEventListener('pointermove',e=>{const d=V46.drag;if(!d||d.id!==e.pointerId)return;
  if(!V46.moved&&Math.hypot(e.clientX-d.sx,e.clientY-d.sy)<6)return;
  if(!V46.moved){V46.moved=true;b.classList.add('dragging')}
  e.preventDefault();v46set(e.clientX-d.ox,e.clientY-d.oy);v46panelPos()});
 const end=e=>{const d=V46.drag;if(!d||d.id!==e.pointerId)return;V46.drag=null;b.classList.remove('dragging');
  if(V46.moved){const k=v46bounds(),l=parseFloat(b.style.left)||0,t=parseFloat(b.style.top)||0;v46set(l+V46.size/2<innerWidth/2?k.minX:k.maxX,t);v46save();v46panelPos()}};
 addEventListener('pointerup',end);addEventListener('pointercancel',end);
 b.addEventListener('click',e=>{if(V46.moved){V46.moved=false;e.preventDefault();return}V46.open=!V46.open;v4timerTick()});
 v46restore();return b}
function v46bounds(){const s=V46.size,m=12,top=m,bottom=innerHeight-s-(innerWidth<=900?84:m);return{minX:m,maxX:innerWidth-s-m,minY:top,maxY:Math.max(top,bottom)}}
function v46set(x,y){const b=document.getElementById('v46-fab');if(!b)return;const k=v46bounds();x=Math.min(k.maxX,Math.max(k.minX,x));y=Math.min(k.maxY,Math.max(k.minY,y));b.style.left=x+'px';b.style.top=y+'px'}
function v46save(){const b=document.getElementById('v46-fab');if(!b)return;const k=v46bounds(),l=parseFloat(b.style.left)||0,t=parseFloat(b.style.top)||0;
 try{localStorage.setItem(V46.posKey,JSON.stringify({side:l+V46.size/2<innerWidth/2?'l':'r',y:k.maxY>k.minY?(t-k.minY)/(k.maxY-k.minY):1}))}catch(e){}}
function v46restore(){let p=null;try{p=JSON.parse(localStorage.getItem(V46.posKey)||'null')}catch(e){}
 const k=v46bounds(),side=p?.side||'r',fy=typeof p?.y==='number'?p.y:.92;v46set(side==='l'?k.minX:k.maxX,k.minY+fy*(k.maxY-k.minY))}
function v46panelPos(){const el=document.getElementById('v4-timer'),b=document.getElementById('v46-fab');if(!el||!b||!el.classList.contains('show'))return;
 const r=b.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight,m=10;
 let x=r.left+r.width/2<innerWidth/2?r.left:r.right-w;x=Math.min(innerWidth-w-m,Math.max(m,x));
 let y=r.top>h+m*2?r.top-h-m:r.bottom+m;y=Math.min(innerHeight-h-m,Math.max(m,y));el.style.left=x+'px';el.style.top=y+'px'}
const _v46start=v4timerStart;
v4timerStart=function(sec=V4.rest){V46.total=sec;_v46start(sec)};
v4timerTick=function(){const el=v4timerEl(),b=v46fab(),run=!!V4.timerEnd,left=run?Math.max(0,Math.round((V4.timerEnd-Date.now())/1000)):0;
 const show=!!state.user&&(state.page==='workouts'||run);
 b.hidden=!show;if(!show)V46.open=false;
 if(run&&left===0&&!b.classList.contains('done')){V46.open=true;clearInterval(V4.timerId);V4.timerId=null;try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
 b.classList.toggle('run',run&&left>0);b.classList.toggle('done',run&&left===0);
 b.querySelector('.v46-t').textContent=run?(left?v46mmss(left):'Xong'):'';
 b.style.setProperty('--p',run&&V46.total?Math.max(0,Math.min(1,left/V46.total)):0);
 b.setAttribute('aria-expanded',String(V46.open));
 if(!V46.open||!show){el.className='';el.innerHTML='';return}
 el.className='show'+(run&&left===0?' done':'');
 el.innerHTML=run
  ?`<span>${I('timer','sm')} ${left?'Nghỉ':'Hết giờ nghỉ!'}</span><strong>${v46mmss(left)}</strong><div class="v46-row"><button type="button" data-v4-t="-15">−15s</button><button type="button" data-v4-t="15">+15s</button><button type="button" data-v4-t="stop">${left?'Bỏ qua':'Đóng'}</button><button type="button" data-v46="min" aria-label="Thu nhỏ">Thu nhỏ</button></div>`
  :`<span>${I('timer','sm')} Hẹn giờ nghỉ</span><div class="v46-row">${[45,60,90,120,180].map(s=>`<button type="button" data-v46-go="${s}" class="${V82.manual&&s===V4.rest?'on':''}">${s<60?s+'s':v46mmss(s)}</button>`).join('')}<button type="button" data-v82-rest class="${V82.manual?'':'on'}">Theo bài</button></div><small>${V82.manual?`Đang dùng ${V4.rest}s cho mọi bài.`:'Giờ nghỉ tự đổi theo từng bài: bài nặng nghỉ lâu hơn.'}</small>`;
 v46panelPos()};
document.addEventListener('click',e=>{
 if(e.target.closest('[data-v82-rest]')){V82.manual=false;V4.rest=90;try{localStorage.removeItem(V46.restKey)}catch(_){}v4timerTick();toast('Giờ nghỉ sẽ theo từng bài.');return}
 const go=e.target.closest('[data-v46-go]');if(go){V4.rest=Number(go.dataset.v46Go)||90;V82.manual=true;try{localStorage.setItem(V46.restKey,String(V4.rest))}catch(_){}v4timerStart(V4.rest);return}
 if(e.target.closest('[data-v46="min"]')){V46.open=false;v4timerTick();return}
 if(e.target.closest('[data-v4-t="stop"]')){V46.open=false;v4timerTick();return}
 if(V46.open&&!e.composedPath().some(n=>n.id==='v4-timer'||n.id==='v46-fab')&&!(V4.timerEnd&&V4.timerEnd<=Date.now())){V46.open=false;v4timerTick()}
});
const _v46workouts=workoutsPage;
workoutsPage=function(){return _v46workouts().replace(/<button type="button" class="btn btn-ghost btn-sm" data-v4-timer>[\s\S]*?<\/button>/,'')};
const _v46render=render;
render=function(){const r=_v46render.apply(this,arguments);v4timerTick();return r};
addEventListener('resize',()=>{if(document.getElementById('v46-fab')){v46restore();v46panelPos()}});

// ===== V4.7 · Cải tiến sau phân tích SWOT: cài như app (PWA), báo mất mạng, xóa toàn bộ dữ liệu của tôi =====
// sw.js chỉ lưu vỏ app cùng nguồn; dữ liệu Supabase không bao giờ vào cache.
if('serviceWorker' in navigator&&(location.protocol==='https:'||/^(localhost|127\.0\.0\.1)$/.test(location.hostname)))
 addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(e=>console.warn('Vibuff SW:',e)));
addEventListener('offline',()=>toast('Mất kết nối mạng. Bạn vẫn xem được app, nhưng chưa lưu được dữ liệu mới.',true));
addEventListener('online',()=>toast('Đã có mạng trở lại.'));
const V47delKey='XOA';
function v47dangerZone(){return `<section class="card v47-danger"><div class="card-head"><h3>Dữ liệu của bạn</h3></div><p class="muted">Bạn có quyền tải về hoặc xóa toàn bộ nhật ký của mình (số đo, buổi tập, ăn uống, sức khỏe). Nên tải bản sao trước khi xóa. Thao tác xóa không thể hoàn tác.</p><div class="v47-row"><button type="button" class="btn btn-ghost btn-sm" data-action="export">${I('download','sm')} Tải dữ liệu</button><button type="button" class="btn btn-sm v47-del" data-v47-wipe>Xóa toàn bộ dữ liệu của tôi</button></div></section>`}
const _v47profile=profilePage;
profilePage=function(){return _v47profile()+v47dangerZone()};
async function v47wipe(){
 const typed=window.prompt(`Xóa vĩnh viễn toàn bộ nhật ký của bạn?\nGõ ${V47delKey} để xác nhận.`);
 if(typed==null)return;
 if(typed.trim().toUpperCase()!==V47delKey){toast(`Chưa xóa: cần gõ đúng ${V47delKey}.`,true);return}
 if(state.mode==='demo'){v81wipe();TABLES.forEach(t=>state.records[t]=[]);saveDemo();render();toast('Đã xóa toàn bộ dữ liệu demo.');return}
 const tk=await token(),uid=encodeURIComponent(state.user.id);
 for(const t of TABLES)await request(`${BASE}/rest/v1/${t}?user_id=eq.${uid}`,'DELETE',null,tk);
 v81wipe();TABLES.forEach(t=>state.records[t]=[]);render();toast('Đã xóa toàn bộ nhật ký của bạn.')}
document.addEventListener('click',e=>{if(e.target.closest('[data-v47-wipe]'))v47wipe().catch(err=>toast(errMsg(err),true))});

// ===== V4.8 · Bỏ trang Sức khỏe (phục hồi): chỉ còn ghi chú uống đủ nước, ngủ đủ giờ dưới phần tập + hướng dẫn cài app =====
// Dữ liệu wellness_entries cũ vẫn giữ trong Supabase (tải/xóa ở Hồ sơ), chỉ không còn trang và vòng nước/ngủ.
const V48wellRe=/<button\b[^>]*data-nav="wellness"[^>]*>[\s\S]*?<\/button>/g;
const V48share='<svg class="icon sm" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
const V48hideKey='vitalfit-v48-install-hidden';
let v48prompt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();v48prompt=e;if(state.user&&!state.recovery)render()});
addEventListener('appinstalled',()=>{v48prompt=null;state.v48guide=false;toast('Đã cài Vibuff. Mở app từ màn hình chính nhé.');if(state.user)render()});
function v48standalone(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}
function v48os(){const u=navigator.userAgent||'',ios=/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1);return ios?'ios':/Android/.test(u)?'android':'desktop'}
function v48note(){const t=v4targets(),water=t.water?`khoảng ${nf(t.water/1000,1)} lít mỗi ngày (theo cân nặng của bạn)`:'khoảng 2–3 lít mỗi ngày, chia đều cả ngày';
 return `<section class="card v48-note"><span class="v48-note-ico">${I('moon')}</span><div><strong>Ngoài giờ tập: uống đủ nước, ngủ đủ giờ</strong><p>${I('droplet','sm')} Uống ${water}, uống thêm khi ra nhiều mồ hôi.<br>${I('moon','sm')} Ngủ đủ 7–9 tiếng mỗi đêm để cơ bắp phục hồi và lớn lên.</p></div></section>`}
const _v48workouts=workoutsPage;
workoutsPage=function(){const html=_v48workouts(),h=html.indexOf('Lịch sử buổi tập'),i=h<0?-1:html.lastIndexOf('<section',h);return i<0?html+v48note():html.slice(0,i)+v48note()+html.slice(i)};
const _v48dashboard=dashboardPage;
dashboardPage=function(){let html=_v48dashboard().replace('Chạm vào từng vòng để ghi nhanh.','Chạm vào vòng để ghi bữa ăn.');
 if(!v48standalone()&&!localStorage.getItem(V48hideKey))html=`<section class="card v48-banner"><span class="v48-note-ico">${I('download')}</span><div><strong>Dùng Vibuff như app trên điện thoại</strong><p>Đặt biểu tượng ra màn hình chính, mở lên toàn màn hình, không cần gõ địa chỉ web.</p></div><div class="v48-banner-btns"><button type="button" class="btn btn-primary btn-sm" data-v48-install>Xem cách cài</button><button type="button" class="btn btn-ghost btn-sm" data-v48-hide aria-label="Ẩn hướng dẫn">Để sau</button></div></section>`+html;
 return html};
function v48steps(os){
 const ios=`<ol class="v48-steps"><li>Mở trang Vibuff bằng <b>Safari</b> (Chrome trên iPhone cũng được nếu iOS 16.4 trở lên).</li><li>Bấm nút <b>Chia sẻ</b> ${V48share} ở thanh dưới cùng (ô vuông có mũi tên đi lên).</li><li>Kéo xuống, chọn <b>Thêm vào MH chính</b> (Add to Home Screen).</li><li>Bấm <b>Thêm</b> ở góc trên bên phải. Biểu tượng Vibuff sẽ hiện trên màn hình chính.</li></ol>`;
 const android=`<ol class="v48-steps"><li>Mở trang Vibuff bằng <b>Chrome</b>.</li><li>Bấm dấu <b>⋮</b> ở góc trên bên phải.</li><li>Chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.</li><li>Bấm <b>Cài đặt</b>. Biểu tượng Vibuff sẽ hiện trên màn hình chính và trong danh sách ứng dụng.</li></ol>`;
 const desktop=`<ol class="v48-steps"><li>Mở trang Vibuff bằng <b>Chrome</b> hoặc <b>Edge</b>.</li><li>Bấm biểu tượng <b>Cài đặt</b> (màn hình có mũi tên) ở cuối thanh địa chỉ, hoặc vào menu <b>⋮</b> → <b>Truyền, lưu và chia sẻ</b> → <b>Cài đặt trang dưới dạng ứng dụng</b>.</li><li>Bấm <b>Cài đặt</b>. Vibuff mở thành cửa sổ riêng, có biểu tượng trên thanh tác vụ / Dock.</li></ol>`;
 return {ios,android,desktop}[os]}
function v48modal(){const os=state.v48os||v48os(),tab=(k,l)=>`<button type="button" class="${k===os?'active':''}" data-v48-os="${k}">${l}</button>`;
 return `<div class="v48-modal" data-v48-close><div class="v48-box" role="dialog" aria-modal="true" aria-label="Hướng dẫn cài app"><div class="v48-head"><h3>Cài Vibuff như app</h3><button type="button" class="btn btn-ghost btn-sm btn-icon" data-v48-close aria-label="Đóng">${I('close','sm')}</button></div>${v48standalone()?`<p class="v48-ok">${I('check','sm')} Bạn đang mở Vibuff dưới dạng app rồi.</p>`:''}${v48prompt?`<button type="button" class="btn btn-primary full" data-v48-native>${I('download','sm')} Cài ngay bằng một chạm</button><p class="muted v48-or">Hoặc làm thủ công:</p>`:''}<div class="v48-tabs">${tab('ios','iPhone / iPad')}${tab('android','Android')}${tab('desktop','Máy tính')}</div>${v48steps(os)}<p class="muted v48-foot">Cài xong, mở Vibuff từ biểu tượng trên màn hình chính: app chạy toàn màn hình, không có thanh địa chỉ, và bạn vẫn đăng nhập như cũ.</p></div></div>`}
const _v48layout=pageLayout;
pageLayout=function(){if(state.page==='wellness')state.page='dashboard';
 let html=_v48layout().replace(V48wellRe,'');
 html=html.replace('</nav><div class="sidebar-bottom">',`<button class="nav-item" type="button" data-v48-install>${I('download')}<span>Cài app</span></button></nav><div class="sidebar-bottom">`);
 html=html.replace('<button data-action="logout">',`<button type="button" data-v48-install>${I('download')} Cài app vào điện thoại</button><button data-action="logout">`);
 return html+(state.v48guide?v48modal():'')};
document.addEventListener('click',e=>{
 if(e.target.closest('[data-v48-install]')){e.preventDefault();e.stopPropagation();state.mobileMore=false;state.v48guide=true;state.v48os=null;render();return}
 const os=e.target.closest('[data-v48-os]');if(os){state.v48os=os.dataset.v48Os;render();return}
 if(e.target.closest('[data-v48-native]')&&v48prompt){const p=v48prompt;v48prompt=null;p.prompt();p.userChoice.finally(()=>render());return}
 if(e.target.closest('[data-v48-hide]')){localStorage.setItem(V48hideKey,'1');render();toast('Đã ẩn. Hướng dẫn cài app vẫn có trong menu.');return}
 const c=e.target.closest('[data-v48-close]');if(c&&(c.classList.contains('v48-modal')?e.target===c:true)){state.v48guide=false;render()}
},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&state.v48guide){state.v48guide=false;render()}});

// ===== V5.1 · Luồng tập có dẫn dắt: Buổi hôm nay → từng bài, từng hiệp → nghỉ đếm ngược → tổng kết =====
// Giữ nguyên giao diện V4.9. Lưu mỗi bài vào workout_entries giống ô "Hoàn thành" cũ (note 'V3 checklist'), không đổi bảng.
// Buổi đang dở lưu trong localStorage của thiết bị, tải lại trang vẫn tập tiếp được.
const V51={s:null,open:false,tick:null,video:false,confirm:false,saving:false};
function v51key(){return `vitalfit-v51-session-${state.user?.id||'x'}`}
function v51load(){if(V51.s&&V51.s.day===today()&&V51.s.uid===state.user?.id)return V51.s;V51.s=null;try{const s=JSON.parse(localStorage.getItem(v51key())||'null');if(s&&s.day===today()&&s.uid===state.user?.id)V51.s=s;else if(s?.home&&s.uid===state.user?.id&&s.items.some(x=>!x.saved&&x.done.length))v73rescue(s);else localStorage.removeItem(v51key())}catch(e){}return V51.s}
function v51store(){try{V51.s?localStorage.setItem(v51key(),JSON.stringify(V51.s)):localStorage.removeItem(v51key())}catch(e){}}
function v51kind(title){return V3ex[title]?.[2]||'push'}
function v51isTime(k){return k==='walk'||k==='core'}
function v51last(title){return sorted('workout_entries','logged_on').find(r=>r.exercise===title&&r.logged_on<today()&&n(r.weight_kg)!==null)}
function v51best(title){let b=null;for(const r of state.records.workout_entries)if(r.exercise===title&&r.logged_on<today()&&n(r.weight_kg)!==null&&(b===null||Number(r.weight_kg)>b))b=Number(r.weight_kg);return b}
function v51item(base,day){const draft=v3draft(base),alt=alternatives[base],title=draft.alternative&&alt?alt[0]:base,k=v51kind(title),last=v51last(title);
 return {base,title,kind:k,sets:k==='walk'?1:k==='core'?2:Number(day.sets)||3,reps:k==='walk'?Number(day.cardio)||20:k==='core'?30:Number(day.reps)||10,w:n(last?.weight_kg)??0,done:[],saved:!!v3done(base),skipped:false}}
function v51plan(){const plan=v4plan(),pd=Math.min(plan.length,Math.max(1,state.programDay||1)),day=plan[pd-1];return day?{pd,day}:null}
function v51estimate(items){return Math.max(10,Math.round(items.reduce((t,x)=>t+(x.kind==='walk'?x.reps*60:x.sets*((x.kind==='core'?x.reps:40)+v82rest(x))),0)/60/5)*5)}
function v51start(){const p=v51plan();if(!p)return;const items=p.day.ex.map(b=>v51item(b,p.day));let i=items.findIndex(x=>!x.saved);if(i<0){toast('Buổi này đã xong hết bài rồi.');return}
 V51.s={uid:state.user.id,day:today(),pd:p.pd,name:p.day.name,started:Date.now(),items,i,phase:'work',restEnd:0,restTotal:0,prs:[]};V51.video=false;V51.confirm=false;v51store();v51show()}
function v51show(){V51.open=true;document.documentElement.classList.add('v51-lock');v51draw();clearInterval(V51.tick);V51.tick=setInterval(v51onTick,500)}
function v51hide(){V51.open=false;V51.confirm=false;document.documentElement.classList.remove('v51-lock');clearInterval(V51.tick);V51.tick=null;const r=document.getElementById('v51-root');if(r)r.innerHTML='';if(state.user)render()}
function v51root(){let r=document.getElementById('v51-root');if(!r){r=document.createElement('div');r.id='v51-root';document.body.appendChild(r)}return r}
function v51clock(ms){const s=Math.max(0,Math.floor(ms/1000)),m=Math.floor(s/60);return m>=60?`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`:`${m}:${String(s%60).padStart(2,'0')}`}
function v51unit(x){return x.kind==='walk'?'phút':x.kind==='core'?'giây':'rep'}
function v51target(x){return x.kind==='walk'?`${x.reps} phút`:x.kind==='core'?`${x.sets} × ${x.reps} giây`:`${x.sets} × ${x.reps} rep`}
function v51nextIndex(s,from){for(let k=from;k<s.items.length;k++)if(!s.items[k].saved&&!s.items[k].skipped)return k;return -1}
function v51thumb(title){const v=V3ex[title]?.[0];return v?`https://i.ytimg.com/vi/${v}/hqdefault.jpg`:''}
function v51onTick(){const s=V51.s;if(!V51.open||!s)return;if(s.home)return v73tick(s);const el=document.querySelector('#v51-root [data-v51-elapsed]');if(el)el.textContent=v51clock(Date.now()-s.started);
 if(s.phase==='rest'){const left=s.restEnd-Date.now(),t=document.querySelector('#v51-root [data-v51-left]'),ring=document.querySelector('#v51-root .v51-ring-fg');
  if(t)t.textContent=v51clock(left+999);if(ring){const c=2*Math.PI*88;ring.setAttribute('stroke-dasharray',`${(c*Math.max(0,left)/Math.max(1,s.restTotal)).toFixed(1)} ${c.toFixed(1)}`)}
  if(left<=0){try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}s.phase='work';v51store();v51draw()}}}
// ---------- Vẽ màn hình ----------
function v51bar(s){return `<div class="v51-segs">${s.items.map((x,k)=>`<span class="${x.saved||x.skipped?'done':''} ${k===s.i&&s.phase!=='done'?'on':''}"><i style="width:${x.saved?100:Math.round(x.done.length/x.sets*100)}%"></i></span>`).join('')}</div>`}
function v51top(s,label){return `<header class="v51-top"><button type="button" class="v51-icon" data-v51="menu" aria-label="Tạm dừng hoặc kết thúc">${I('close','sm')}</button><div class="v51-top-mid"><small>${esc(s.name)}</small><b>${label}</b></div><span class="v51-elapsed" title="Thời gian buổi tập">${I('timer','sm')} <span data-v51-elapsed>${v51clock(Date.now()-s.started)}</span></span></header>${v51bar(s)}`}
function v51stepper(name,val,step,unit,min,max){return `<div class="v51-step"><button type="button" data-v51-adj="${name}" data-d="${-step}" aria-label="Giảm">−</button><label><input inputmode="decimal" data-v51-in="${name}" value="${Number(val)||0}" aria-label="${unit}" data-min="${min}" data-max="${max}"><small>${unit}</small></label><button type="button" data-v51-adj="${name}" data-d="${step}" aria-label="Tăng">+</button></div>`}
function v51work(s){const x=s.items[s.i],v=V3ex[x.title]||[],k=x.kind,setNo=x.done.length+1,alt=alternatives[x.base],last=v51last(x.title),cur=x.cur??{w:x.w,r:x.reps},th=v51thumb(x.title);
 const media=V51.video&&v[0]?v39player(x.title):`<button type="button" class="v51-media" data-v51="video" ${th?`style="background-image:url('${th}')"`:''} aria-label="Xem video kỹ thuật">${v[0]?`<span class="v51-play">${I('play','sm')}</span><small>Xem video kỹ thuật</small>`:`<small>${esc(x.title)}</small>`}</button>`;
 const sets=k==='walk'?'':`<div class="v51-sets">${Array.from({length:x.sets},(_,j)=>{const d=x.done[j];return `<div class="v51-set ${d?'done':j===x.done.length?'on':''}"><b>${j+1}</b><span>${d?(k==='core'?`${d.r} giây`:`${nf(d.w)} kg × ${d.r}`):j===x.done.length?'Đang tập':'—'}</span>${d?I('check','sm'):''}</div>`}).join('')}</div>`;
 const inputs=k==='walk'?v51stepper('r',cur.r,5,'phút',1,600):k==='core'?v51stepper('r',cur.r,5,'giây / hiệp',5,600):v51stepper('w',cur.w,2.5,'kg',0,1000)+v51stepper('r',cur.r,1,'rep',1,200);
 return `${v51top(s,`Bài ${s.i+1} / ${s.items.length}`)}<main class="v51-body">${media}<div class="v51-ex"><span class="v51-chip">${esc(v[1]||'')}</span><h2>${esc(x.title)}</h2><p class="v51-goal">Mục tiêu: <b>${v51target(x)}</b>${k==='walk'||k==='core'?'':last?` · Lần trước: <b>${nf(last.weight_kg)} kg</b>`:' · Lần đầu: chọn mức tạ nhẹ, còn dư 2–3 rep'}</p>${v[3]?`<p class="v51-cue">${esc(v[3])}</p>`:''}</div>${sets}<div class="v51-inputs">${inputs}</div>${alt&&!x.done.length?`<button type="button" class="v51-link" data-v51="swap">${x.title===x.base?`Máy bận? Đổi sang <b>${esc(alt[0])}</b>`:`Về bài máy chính <b>${esc(x.base)}</b>`}</button>`:''}</main><footer class="v51-foot"><button type="button" class="btn btn-ghost" data-v51="skip">Bỏ qua bài</button><button type="button" class="btn btn-primary v51-go" data-v51="set">${I('check','sm')} ${k==='walk'?'Xong cardio':`Xong hiệp ${setNo}/${x.sets}`}</button></footer>`}
function v51rest(s){const x=s.items[s.i],nx=x.done.length<x.sets&&!x.saved?x:s.items[v51nextIndex(s,s.i+1)]||null,c=2*Math.PI*88,left=s.restEnd-Date.now();
 const up=nx?`<div class="v51-next">${nx.title&&v51thumb(nx.title)?`<img src="${v51thumb(nx.title)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:''}<div><small>Tiếp theo</small><b>${esc(nx.title)}</b><span>${nx===x?`Hiệp ${x.done.length+1}/${x.sets} · ${x.kind==='core'?(x.cur?.r??x.reps)+' giây':`${nf(x.cur?.w??x.w)} kg × ${x.cur?.r??x.reps} rep`}`:v51target(nx)}</span></div></div>`:'';
 return `${v51top(s,'Nghỉ giữa hiệp')}<main class="v51-body v51-restbody"><div class="v51-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" class="v51-ring-bg"/><circle cx="100" cy="100" r="88" class="v51-ring-fg" stroke-dasharray="${(c*Math.max(0,left)/Math.max(1,s.restTotal)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 100 100)"/></svg><div><small>NGHỈ</small><b data-v51-left>${v51clock(left+999)}</b></div></div><div class="v51-restbtns"><button type="button" class="btn btn-ghost" data-v51-rest="-15">−15s</button><button type="button" class="btn btn-ghost" data-v51-rest="15">+15s</button></div><p class="v51-tip">Hít thở sâu, uống một ngụm nước. Hết giờ app tự chuyển sang hiệp tiếp theo.</p>${up}</main><footer class="v51-foot"><button type="button" class="btn btn-primary v51-go full" data-v51="restskip">Bỏ qua nghỉ ${I('arrow','sm')}</button></footer>`}
function v51done(s){const its=s.items,doneSets=its.reduce((t,x)=>t+x.done.length,0),vol=its.reduce((t,x)=>t+(v51isTime(x.kind)?0:x.done.reduce((a,d)=>a+d.w*d.r,0)),0),exs=its.filter(x=>x.done.length).length,mins=Math.max(1,Math.round(((s.ended||Date.now())-s.started)/60000)),err=its.filter(x=>x.saveErr).length;
 return `<header class="v51-top"><span></span><div class="v51-top-mid"><small>${esc(s.name)}</small><b>Tổng kết buổi tập</b></div><span></span></header><main class="v51-body v51-sum"><div class="v51-badge">${I('trophy')}</div><h2>Hoàn thành buổi tập!</h2><p class="muted">${v4dayLabel(s.day)} · ${esc(s.name)}</p><div class="v51-stats ${s.home?'v73-3':''}"><div><b>${mins}</b><small>phút</small></div><div><b>${exs}</b><small>bài</small></div><div><b>${doneSets}</b><small>hiệp</small></div>${s.home?'':`<div><b>${nf(vol,0)}</b><small>kg khối lượng</small></div>`}</div>${s.prs.length?`<div class="v51-prs"><strong>${I('trophy','sm')} Kỷ lục mới</strong>${s.prs.map(p=>`<span>${esc(p.t)} · <b>${nf(p.w)} kg</b></span>`).join('')}</div>`:''}<ul class="v51-sumlist">${its.map(x=>`<li class="${x.skipped&&!x.done.length?'skip':''}"><span>${esc(x.title)}</span><small>${x.skipped&&!x.done.length?'Bỏ qua':!x.done.length?(x.saved?'Đã ghi trước đó':'Chưa tập'):x.kind==='walk'?`${x.done[0].r} phút`:x.kind==='core'?`${x.done.length} × ${x.done[0]?.r??'—'} giây`:x.done.length?`${x.done.length} hiệp · tới ${nf(Math.max(...x.done.map(d=>d.w)))} kg`:x.saved?'Đã ghi trước đó':'Chưa tập'}</small></li>`).join('')}</ul>${err?`<p class="v51-err">${err} bài chưa lưu được lên máy chủ. <button type="button" class="btn btn-ghost btn-sm" data-v51="retry">Lưu lại</button></p>`:''}<p class="v51-tip">Ngoài giờ tập: uống đủ nước, ngủ đủ 7–9 tiếng để cơ phục hồi.</p></main><footer class="v51-foot"><button type="button" class="btn btn-primary v51-go full" data-v51="finish">Xong</button></footer>`}
function v51menu(){return `<div class="v51-sheet" data-v51="menuclose"><div class="v51-sheet-box" role="dialog" aria-modal="true" aria-label="Tạm dừng buổi tập"><h3>Tạm dừng buổi tập?</h3><p class="muted">Bài đã xong đã được lưu. Tạm dừng thì lát nữa bấm "Tiếp tục buổi tập" để tập tiếp.</p><button type="button" class="btn btn-primary full" data-v51="menuclose">Tập tiếp</button><button type="button" class="btn btn-ghost full" data-v51="pause">Tạm dừng, để sau</button><button type="button" class="btn btn-ghost full v51-danger" data-v51="end">Kết thúc buổi ngay</button></div></div>`}
function v51draw(){const s=V51.s,r=v51root();if(!V51.open||!s){r.innerHTML='';return}
 const html=s.home?v73screen(s):s.phase==='done'?v51done(s):s.phase==='rest'?v51rest(s):v51work(s);r.innerHTML=`<div class="v51 v51-${s.phase}" role="dialog" aria-modal="true" aria-label="Buổi tập">${html}${V51.confirm?s.home?v73menu():v51menu():''}</div>`}
// ---------- Lưu và chuyển bước ----------
async function v51save(x,s){if(x.saved||!x.done.length)return;if(!s.home&&v3done(x.base)){x.saved=true;return}
 const k=x.kind,payload={user_id:state.user.id,logged_on:s.day,program_day:s.pd,exercise:x.title,note:'V3 checklist',sets:null,reps:null,weight_kg:null,minutes:null};
 if(k==='walk')payload.minutes=Math.round(x.done[0].r);else{payload.sets=x.done.length;payload.reps=Math.round(x.done.reduce((a,d)=>a+d.r,0)/x.done.length);if(k!=='core')payload.weight_kg=Math.max(...x.done.map(d=>d.w))}
 if(s.home)Object.assign(payload,{program_day:null,note:V73note,reps:null,minutes:Math.max(1,Math.round(x.done.length*s.slot/60))});
 try{if(state.mode==='demo'){state.records.workout_entries.unshift({...payload,id:makeId(),created_at:new Date().toISOString()});saveDemo()}else{const r=await tableInsert('workout_entries',payload);if(!r?.length)throw Error('Chưa nhận được bản ghi từ máy chủ.');state.records.workout_entries.unshift(...r)}x.saved=true;x.saveErr=false;
  if(payload.weight_kg){const b=v51best(x.title);if(b!==null&&payload.weight_kg>b)s.prs.push({t:x.title,w:payload.weight_kg})}}
 catch(err){x.saveErr=true;toast(errMsg(err),true)}v51store()}
function v51rest0(s,sec){s.phase='rest';s.restTotal=sec*1000;s.restEnd=Date.now()+sec*1000}
async function v51finishSet(){const s=V51.s;if(!s||V51.saving)return;const x=s.items[s.i],cur=x.cur??{w:x.w,r:x.reps};
 const r=Number(cur.r),w=Number(cur.w);if(!(r>0)){toast('Nhập số rep / phút / giây hợp lệ.',true);return}if(!v51isTime(x.kind)&&!(w>=0)){toast('Nhập mức tạ (0 nếu không tạ).',true);return}
 x.done.push({w:v51isTime(x.kind)?0:w,r});x.w=v51isTime(x.kind)?x.w:w;
 if(x.done.length>=x.sets||x.kind==='walk'){V51.saving=true;await v51save(x,s);V51.saving=false;delete x.cur;const nx=v51nextIndex(s,s.i+1);if(nx<0){v51end();return}s.i=nx;V51.video=false;v51rest0(s,v82rest(x))}
 else v51rest0(s,v82rest(x));
 v51store();v51draw()}
async function v51end(){const s=V51.s;if(!s)return;V51.saving=true;for(const x of s.items)if(!x.saved&&x.done.length)await v51save(x,s);V51.saving=false;s.phase='done';s.ended=s.ended||Date.now();V51.confirm=false;v51store();if(!V51.open)v51show();else v51draw()}
document.addEventListener('click',async e=>{
 const st=e.target.closest('[data-v51-start]');if(st){e.preventDefault();const s=v51load();if(s?.home&&st.closest('.v51-today')){if(await v73settle())v51start();return}if(s){if(s.phase==='done'){V51.s=null;v51store();v51start()}else v51show()}else v51start();return}
 if(!e.target.closest('#v51-root'))return;
 const adj=e.target.closest('[data-v51-adj]');if(adj){const s=V51.s,x=s.items[s.i],c=x.cur??={w:x.w,r:x.reps},f=adj.dataset.v51Adj,step=Number(adj.dataset.d);c[f]=Math.max(f==='w'?0:1,Math.round((Number(c[f])+step)*10)/10);v51store();v51draw();return}
 const rs=e.target.closest('[data-v51-rest]');if(rs){const s=V51.s;s.restEnd=Math.max(Date.now()+1000,s.restEnd+Number(rs.dataset.v51Rest)*1000);s.restTotal=Math.max(s.restTotal,s.restEnd-Date.now());v51store();v51onTick();return}
 const b=e.target.closest('[data-v51]');if(!b)return;const a=b.dataset.v51,s=V51.s;
 if(a==='menuclose'){if(b.classList.contains('v51-sheet')&&e.target!==b)return;V51.confirm=false;v51draw();return}
 if(a==='menu'){V51.confirm=true;v51draw();return}
 if(a==='pause'){v51hide();toast('Đã tạm dừng. Bấm "Tiếp tục buổi tập" để tập tiếp.');return}
 if(a==='end'){await v51end();return}
 if(a==='video'){V51.video=true;v51draw();return}
 if(a==='set'){await v51finishSet();return}
 if(a==='restskip'){s.phase='work';s.restEnd=0;v51store();v51draw();return}
 if(a==='skip'){const x=s.items[s.i];if(x.done.length){V51.saving=true;await v51save(x,s);V51.saving=false}x.skipped=true;delete x.cur;const nx=v51nextIndex(s,s.i+1);if(nx<0){await v51end();return}s.i=nx;V51.video=false;s.phase='work';v51store();v51draw();return}
 if(a==='swap'){const x=s.items[s.i],alt=alternatives[x.base];if(!alt)return;const key=`${state.user?.id}|${V3.day}|${state.programDay}|${x.base}`;const toAlt=x.title===x.base;V3.drafts[key]={...(V3.drafts[key]||{}),alternative:toAlt};const nx=v51item(x.base,{sets:x.sets,reps:x.reps,cardio:x.reps});nx.title=toAlt?alt[0]:x.base;nx.kind=v51kind(nx.title);nx.sets=x.sets;nx.reps=x.reps;nx.w=n(v51last(nx.title)?.weight_kg)??0;if(x.lo){nx.reps=x.lo;v82fill(nx,{sets:x.sets,lo:x.lo,hi:x.hi,rest:x.rest,hot:x.hot},x.lv)}nx.saved=false;if(x.tier!==undefined)nx.tier=x.tier;s.items[s.i]=nx;V51.video=false;v51store();v51draw();return}
 if(a==='retry'){await v51end();return}
 if(a==='finish'){if(s.items.some(x=>x.saveErr)){toast('Còn bài chưa lưu. Hãy chọn Lưu lại.',true);return}V51.s=null;v51store();state.page='workouts';v51hide();window.scrollTo(0,0);toast('Đã lưu buổi tập. Làm tốt lắm!');return}
});
document.addEventListener('change',e=>{const inp=e.target.closest?.('#v51-root [data-v51-in]');if(!inp)return;const s=V51.s,x=s.items[s.i],c=x.cur??={w:x.w,r:x.reps},v=Number(String(inp.value).replace(',','.'));if(Number.isFinite(v))c[inp.dataset.v51In]=Math.min(Number(inp.dataset.max),Math.max(Number(inp.dataset.min),v));v51store();v51draw()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&V51.open&&V51.s?.phase!=='done'){V51.confirm=!V51.confirm;v51draw()}});
// ---------- Thẻ "Buổi hôm nay" ở đầu trang Tập luyện + thanh tiếp tục ----------
function v51week(){const days=v4week(),trained=v4trainedDays(),t=today();return `<div class="v51-week">${days.map(d=>`<span class="${trained.has(d)?'done':''} ${d===t?'today':''}"><small>${v4wd[new Date(d+'T00:00:00').getDay()]}</small><b>${Number(d.slice(8))}</b></span>`).join('')}</div>`}
function v51card(){const p=v51plan();if(!p)return '';const s=v51load(),items=p.day.ex.map(b=>v51item(b,p.day)),left=items.filter(x=>!x.saved).length,live=s&&s.pd===p.pd&&s.phase!=='done',viewToday=V3.day===today(),trainedWeek=v4week().filter(d=>v4trainedDays().has(d)).length,plan=v4plan();
 const btn=!viewToday?`<p class="muted small">Đang xem ngày khác. Luồng tập có dẫn dắt dùng cho hôm nay.</p>`:live?`<button type="button" class="btn btn-primary full v51-cta" data-v51-start>${I('play','sm')} Tiếp tục buổi tập · bài ${s.i+1}/${s.items.length}</button>`:left?`<button type="button" class="btn btn-primary full v51-cta" data-v51-start>${I('play','sm')} Bắt đầu buổi tập</button>`:`<div class="v51-allok">${I('check','sm')} Đã xong buổi này hôm nay. Nghỉ ngơi, mai tập tiếp nhé!</div>`;
 return `<section class="card v51-today"><div class="v51-today-head"><div><span class="tag">BUỔI HÔM NAY · TUẦN NÀY ĐÃ TẬP ${trainedWeek} NGÀY</span><h3>${esc(p.day.name)}</h3><p>${items.length} bài · khoảng ${v51estimate(items)} phút · nghỉ ${V4.rest||90}s giữa hiệp</p></div></div>${v51week()}<ol class="v51-preview">${items.map((x,k)=>`<li class="${x.saved?'done':''}">${v51thumb(x.title)?`<img src="${v51thumb(x.title)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:`<span class="v51-noimg">${k+1}</span>`}<div><strong>${esc(x.title)}</strong><small>${v51target(x)}${x.saved?' · đã xong':''}</small></div>${x.saved?I('check','sm'):''}</li>`).join('')}</ol>${btn}<p class="v51-hint muted small">App dẫn bạn đi từng bài, từng hiệp, tự đếm giờ nghỉ và lưu kết quả. Muốn ghi tay thì dùng phần bên dưới.</p></section>`}
const _v51workouts=workoutsPage;
workoutsPage=function(){const html=_v51workouts(),i=html.indexOf('<section');return i<0?html+v51card():html.slice(0,i)+v51card()+html.slice(i)};
const _v51layout=pageLayout;
pageLayout=function(){const html=_v51layout(),s=v51load();if(!s||V51.open||s.phase==='done'&&!s.items.some(x=>x.saveErr))return html;
 return html+`<button type="button" class="v51-resume" data-v51-start>${I('play','sm')}<span><b>${s.phase==='done'?'Xem tổng kết buổi tập':'Tiếp tục buổi tập'}</b><small>${esc(s.name)} · bài ${Math.min(s.i+1,s.items.length)}/${s.items.length}</small></span></button>`};
// Nút "Bắt đầu" ở trang Hôm nay mở thẳng phần Buổi hôm nay.
document.addEventListener('click',e=>{if(e.target.closest('[data-v4-start]'))setTimeout(()=>document.querySelector('.v51-today')?.scrollIntoView({block:'start'}),60)});
// Đổi tài khoản / đăng xuất: đóng màn hình tập.
const _v51render=render;
render=function(){_v51render();if(V51.open&&(!state.user||V51.s?.uid!==state.user.id)){V51.open=false;V51.s=null;document.documentElement.classList.remove('v51-lock');clearInterval(V51.tick);const r=document.getElementById('v51-root');if(r)r.innerHTML=''}};

// ===== V5.2 · Trước khi mời người dùng thử: xóa tài khoản, chính sách riêng tư, ghi chú y tế =====
const V52privacy=SITE_DIR+'privacy.html';
const V52delKey='XOA TAI KHOAN';
const V52legal=`<p class="v52-legal">Vibuff không thay thế tư vấn của bác sĩ hay chuyên gia y tế. Khi dùng app, bạn đồng ý với <a href="${V52privacy}" target="_blank" rel="noopener">Chính sách riêng tư và Điều khoản</a>.</p>`;
const _v52auth=renderAuth;
renderAuth=function(){const html=_v52auth(),i=html.lastIndexOf('</div></section></div>');return i<0?html+V52legal:html.slice(0,i)+V52legal+html.slice(i)};
const _v52profile=profilePage;
profilePage=function(){return _v52profile().replace('<button type="button" class="btn btn-sm v47-del" data-v47-wipe>Xóa toàn bộ dữ liệu của tôi</button>','<button type="button" class="btn btn-sm v47-del" data-v47-wipe>Xóa toàn bộ dữ liệu của tôi</button><button type="button" class="btn btn-sm v47-del" data-v52-delacc>Xóa tài khoản vĩnh viễn</button>')+`<section class="card v52-privacy"><p class="muted">Ai xem được dữ liệu của bạn: chỉ bạn. Nếu bạn bật chia sẻ với huấn luyện viên, huấn luyện viên của Vibuff xem được số đo và buổi tập (không xem ăn uống). Tắt chia sẻ là họ hết xem được ngay.</p>${V52legal}</section>`};
async function v52deleteAccount(){
 const typed=window.prompt(`Xóa vĩnh viễn tài khoản và toàn bộ dữ liệu?\nEmail này sẽ không đăng nhập được nữa, không thể hoàn tác.\nNên bấm "Tải dữ liệu" trước. Gõ ${V52delKey} để xác nhận.`);
 if(typed==null)return;
 if(typed.trim().toUpperCase()!==V52delKey){toast(`Chưa xóa: cần gõ đúng ${V52delKey}.`,true);return}
 if(state.mode==='demo'){v81wipe();localStorage.removeItem(DEMO_KEY);await logout();toast('Đã xóa tài khoản demo.');return}
 await request(`${BASE}/rest/v1/rpc/delete_my_account`,'POST',{},await token());
 v81wipe();await logout();toast('Đã xóa tài khoản và toàn bộ dữ liệu của bạn.')}
document.addEventListener('click',e=>{if(e.target.closest('[data-v52-delacc]'))v52deleteAccount().catch(err=>toast('Chưa xóa được tài khoản: '+errMsg(err),true))});

// ===== V5.3 · Ăn uống tinh gọn: chạm một món Việt làm sẵn là ghi xong, nhật ký theo bữa =====
// Giá trị là ước tính trung bình cho 1 phần ở quán (tô, dĩa, ổ…), tham khảo bảng thành phần thực phẩm Việt Nam và USDA; mỗi quán lệch ±20–30%.
// [nhóm, tên, khẩu phần, kcal, đạm, bột đường, béo]
const V53foods=[
 ['Món nước','Phở bò','1 tô vừa',430,24,55,10],['Món nước','Phở gà','1 tô vừa',380,25,50,8],['Món nước','Bún bò Huế','1 tô vừa',480,25,60,15],
 ['Món nước','Hủ tiếu Nam Vang','1 tô vừa',410,20,55,11],['Món nước','Hủ tiếu bò kho','1 tô vừa',500,25,55,19],['Món nước','Bún riêu cua','1 tô vừa',410,18,55,13],
 ['Món nước','Bánh canh cua','1 tô vừa',450,18,60,14],['Món nước','Mì Quảng','1 tô vừa',540,25,65,19],['Món nước','Bún chả Hà Nội','1 phần',570,28,60,23],
 ['Món nước','Bún thịt nướng','1 tô',520,22,65,18],['Món nước','Bún mắm','1 tô vừa',500,25,55,19],['Món nước','Cháo gà','1 tô',300,18,40,7],
 ['Món nước','Cháo lòng','1 tô',350,18,35,15],['Món nước','Mì gói nấu','1 gói',350,8,50,14],['Món nước','Mì gói thêm trứng','1 gói + 1 trứng',430,14,50,19],
 ['Cơm','Cơm tấm sườn','1 dĩa',600,30,75,20],['Cơm','Cơm tấm sườn bì chả','1 dĩa',780,38,85,30],['Cơm','Cơm gà chiên','1 dĩa',720,35,80,28],
 ['Cơm','Cơm gà luộc / Hải Nam','1 dĩa',600,33,75,17],['Cơm','Cơm chiên dương châu','1 dĩa',650,18,85,25],['Cơm','Cơm rang dưa bò','1 dĩa',680,28,80,26],
 ['Cơm','Cơm phần (thịt kho, rau, canh)','1 phần',650,25,85,22],['Cơm','Cơm ức gà, rau (eat clean)','1 hộp',480,40,55,10],['Cơm','Cơm trắng','1 chén',195,4,42,0.5],
 ['Bánh mì & xôi','Bánh mì thịt','1 ổ',450,18,55,17],['Bánh mì & xôi','Bánh mì ốp la (2 trứng)','1 ổ',420,18,45,18],['Bánh mì & xôi','Bánh mì không','1 ổ nhỏ',170,6,33,1.5],
 ['Bánh mì & xôi','Xôi mặn','1 gói',550,18,75,20],['Bánh mì & xôi','Xôi gà','1 gói',500,22,70,14],['Bánh mì & xôi','Bánh cuốn','1 dĩa',400,14,60,11],
 ['Bánh mì & xôi','Bánh xèo','1 cái',350,10,35,19],['Bánh mì & xôi','Gỏi cuốn','1 cuốn',70,4,11,1],['Bánh mì & xôi','Bánh bao nhân thịt','1 cái',300,11,45,8],
 ['Đạm & món lẻ','Giò lụa','1 khoanh ~50 g',68,11,0.6,2.8],['Đạm & món lẻ','Chả lụa chiên','1 khoanh ~50 g',110,9,2,7],['Đạm & món lẻ','Trứng luộc','1 quả',78,6.3,0.6,5.3],
 ['Đạm & món lẻ','Trứng ốp la','1 quả',95,6.3,0.4,7.4],['Đạm & món lẻ','Ức gà luộc / áp chảo','100 g',165,31,0,3.6],['Đạm & món lẻ','Đùi gà chiên','1 cái',320,25,8,21],
 ['Đạm & món lẻ','Thịt kho trứng','1 phần',350,22,6,26],['Đạm & món lẻ','Cá kho tộ','1 khúc ~100 g',200,20,6,10],['Đạm & món lẻ','Sườn nướng','1 miếng',280,20,8,18],
 ['Đạm & món lẻ','Thịt bò xào','1 dĩa nhỏ',250,22,6,15],['Đạm & món lẻ','Tôm luộc','100 g',99,24,0.2,0.3],['Đạm & món lẻ','Đậu hũ sốt cà','1 dĩa nhỏ',180,12,8,11],
 ['Đạm & món lẻ','Rau luộc','1 dĩa',30,2.5,5,0.3],['Đạm & món lẻ','Rau muống xào tỏi','1 dĩa',150,4,8,11],['Đạm & món lẻ','Canh rau','1 chén',40,2,5,1],
 ['Uống','Cà phê sữa đá','1 ly',140,2,22,4.5],['Uống','Cà phê đen','1 ly',5,0,1,0],['Uống','Trà sữa trân châu','1 ly 500 ml',400,3,70,12],
 ['Uống','Sữa tươi không đường','1 hộp 180 ml',110,6,9,6],['Uống','Sữa tươi có đường','1 hộp 180 ml',140,5.4,18,5.2],['Uống','Sữa đậu nành','1 ly',100,6,9,4],
 ['Uống','Whey protein','1 muỗng',120,24,3,1.5],['Uống','Nước mía','1 ly',180,0,45,0],['Uống','Nước dừa','1 trái',60,0.7,15,0.6],
 ['Uống','Nước ngọt có gas','1 lon',139,0,35,0],['Uống','Bia','1 lon',145,1.6,13,0],['Uống','Nước tăng lực','1 lon',110,0,27,0],
 ['Trái cây & vặt','Chuối','1 quả',105,1.3,27,0.4],['Trái cây & vặt','Táo','1 quả',95,0.5,25,0.3],['Trái cây & vặt','Cam','1 quả',62,1.2,15,0.2],
 ['Trái cây & vặt','Xoài','1/2 quả',100,1.4,25,0.6],['Trái cây & vặt','Dưa hấu','1 dĩa ~200 g',60,1.2,15,0.3],['Trái cây & vặt','Khoai lang luộc','1 củ',117,2,27,0.2],
 ['Trái cây & vặt','Bắp luộc','1 trái',130,4.5,29,1.7],['Trái cây & vặt','Sữa chua','1 hộp',100,3.5,16,3],['Trái cây & vặt','Chè','1 ly',300,5,60,5],
 ['Trái cây & vặt','Bánh flan','1 cái',120,4,18,4],['Trái cây & vặt','Đậu phộng rang','1 nắm',176,7,6,15],['Trái cây & vặt','Yến mạch','40 g',156,6,27,3]];
const V53meals=['Sáng','Trưa','Tối','Phụ'];
const V53={day:null,meal:null,cat:null,q:'',portion:1,manual:false,last:null,busy:false};
function v53norm(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase()}
function v53autoMeal(){const h=new Date().getHours();return h<10?'Sáng':h<14?'Trưa':h<17?'Phụ':'Tối'}
function v53day(){return V53.day||today()}
function v53shift(iso,d){const x=new Date(iso+'T00:00:00');x.setDate(x.getDate()+d);return v4iso(x)}
function v53base(name){return String(name||'').replace(/^\s*[\d.,½]+\s*×\s*/,'').trim()}
function v53frequent(){const cnt={};for(const r of state.records.nutrition_entries||[]){const b=v53base(r.food_name);if(V53foods.some(f=>f[1]===b))cnt[b]=(cnt[b]||0)+1}return Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,12).map(x=>x[0])}
function v53portionLabel(p){return p===0.5?'½':String(p).replace('.',',')}
function v53tile(f){const i=V53foods.indexOf(f),p=V53.portion;return `<button type="button" class="v53-tile" data-v53-add="${i}" data-name="${esc(v53norm(f[1]))}"><strong>${esc(f[1])}</strong><small>${esc(f[2])}</small><span><b>${nf(f[3]*p,0)}</b> kcal · ${nf(f[4]*p,0)} g đạm</span><i aria-hidden="true">+</i></button>`}
function v53list(){const freq=v53frequent(),cats=[...(freq.length?['Hay ăn']:[]),...new Set(V53foods.map(f=>f[0]))];if(!V53.cat||!cats.includes(V53.cat))V53.cat=cats[0];
 const items=V53.cat==='Hay ăn'?freq.map(n=>V53foods.find(f=>f[1]===n)):V53foods.filter(f=>f[0]===V53.cat);
 return {cats,items}}
function v53summary(){const d=v53day(),t=v4targets(),rows=(state.records.nutrition_entries||[]).filter(r=>r.logged_on===d),sum=k=>rows.reduce((a,r)=>a+(n(r[k])||0),0),eat=sum('calories'),p=sum('protein_g'),left=t.kcal!==null?t.kcal-eat:null,pct=t.kcal?Math.min(1,eat/t.kcal):0,r=42,c=2*Math.PI*r;
 return `<section class="card v53-sum"><div class="v53-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="${r}" class="bg"/>${pct>0?'':'<!--'}<circle cx="50" cy="50" r="${r}" class="fg ${left!==null&&left<0?'over':''}" stroke-dasharray="${(c*pct).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/>${pct>0?'':'-->'}</svg><div><b>${left===null?nf(eat,0):nf(Math.abs(left),0)}</b><small>${left===null?'kcal đã ăn':left<0?'kcal vượt':'kcal còn lại'}</small></div></div><div class="v53-sumtxt"><div><small>Đã ăn</small><b>${nf(eat,0)}${t.kcal?` / ${nf(t.kcal,0)}`:''} kcal</b></div><div><small>Đạm</small><b>${nf(p,0)}${t.protein?` / ${nf(t.protein,0)}`:''} g</b><div class="v53-bar"><i style="width:${t.protein?Math.min(100,p/t.protein*100):0}%"></i></div></div>${t.kcal?'':'<p class="muted small">Nhập tuổi, chiều cao, cân nặng ở Hồ sơ để có mục tiêu calo.</p>'}</div></section>`}
function v53log(){const d=v53day(),rows=(state.records.nutrition_entries||[]).filter(r=>r.logged_on===d);
 const groups=[...V53meals,...new Set(rows.map(r=>r.meal_type).filter(m=>!V53meals.includes(m)))];
 return `<section class="card v53-log"><div class="v53-dayrow"><button type="button" class="v51-icon" data-v53-day="-1" aria-label="Ngày trước">‹</button><div><b>${d===today()?'Hôm nay':v4dayLabel(d)}</b><small>Nhật ký ăn uống</small></div><button type="button" class="v51-icon" data-v53-day="1" aria-label="Ngày sau" ${d>=today()?'disabled':''}>›</button></div>${groups.map(m=>{const rs=rows.filter(r=>r.meal_type===m);if(!rs.length&&!V53meals.includes(m))return '';const k=rs.reduce((a,r)=>a+(n(r.calories)||0),0);
  return `<div class="v53-meal"><div class="v53-mealhead"><b>${esc(m)}</b><span>${rs.length?nf(k,0)+' kcal':''}</span><button type="button" class="btn btn-ghost btn-sm" data-v53-meal="${esc(m)}">+ Thêm</button></div>${rs.length?`<ul>${rs.map(r=>`<li><div><strong>${esc(r.food_name)}</strong><small>${nf(r.calories,0)} kcal · ${nf(r.protein_g,0)} g đạm</small></div>${del('nutrition_entries',r.id)}</li>`).join('')}</ul>`:'<p class="muted small v53-none">Chưa ghi</p>'}</div>`}).join('')}</section>`}
function v53picker(){const {cats,items}=v53list(),d=v53day();
 return `<section class="card v53-pick" id="v53-pick"><div class="v53-pickhead"><h3>Thêm món</h3><div class="v53-meals">${V53meals.map(m=>`<button type="button" data-v53-meal="${m}" class="${m===V53.meal?'on':''}">${m}</button>`).join('')}</div></div>
 <p class="muted small">Chạm vào món là ghi vào bữa <b>${esc(V53.meal)}</b>${d===today()?' hôm nay':', '+v4dayLabel(d)}.</p>
 <label class="v53-search"><input type="search" placeholder="Tìm món: bún bò, cơm tấm, giò…" value="${esc(V53.q)}" data-v53-q aria-label="Tìm món"></label>
 <div class="v53-portion"><span>Khẩu phần</span>${[0.5,1,1.5,2].map(p=>`<button type="button" data-v53-portion="${p}" class="${p===V53.portion?'on':''}">${v53portionLabel(p)}</button>`).join('')}</div>
 <div class="v53-cats" ${V53.q?'hidden':''}>${cats.map(c=>`<button type="button" data-v53-cat="${esc(c)}" class="${c===V53.cat?'on':''}">${esc(c)}</button>`).join('')}</div>
 <div class="v53-grid" data-v53-grid>${(V53.q?V53foods.filter(f=>v53norm(f[1]).includes(v53norm(V53.q))):items).map(v53tile).join('')||'<p class="muted small">Không thấy món này. Bấm "Món khác" bên dưới để tự nhập.</p>'}</div>
 <details class="v53-manual" ${V53.manual?'open':''}><summary>Món khác, tự nhập calo</summary><form id="v53-form" class="v53-mform"><label class="v85-f name">Tên món<input name="food_name" required minlength="2" maxlength="150" placeholder="VD: cơm gà xối mỡ"></label><label class="v85-f">Calo (kcal)<input name="calories" type="number" inputmode="decimal" min="0" max="15000" step="1" required></label><label class="v85-f">Đạm (g)<input name="protein_g" type="number" inputmode="decimal" min="0" max="1000" step="0.1"></label><button class="btn btn-primary" type="submit">Lưu</button></form></details>
 <p class="form-note">Số calo là ước tính trung bình cho 1 phần ở quán; mỗi nơi nấu lệch khoảng 20–30%.</p></section>`}
nutritionPage=function(){if(!V53.meal)V53.meal=v53autoMeal();return `${pageHeader('Ăn uống','Chạm món đã ăn, app tự cộng calo và đạm.')}<div class="v53-wrap"><div class="v53-col">${v53summary()}${v53log()}</div>${v53picker()}</div>`};
async function v53insert(payload){if(state.mode==='demo'){state.records.nutrition_entries.unshift({...payload,id:makeId(),created_at:new Date().toISOString()});saveDemo();return state.records.nutrition_entries[0]}
 const r=await tableInsert('nutrition_entries',payload);if(!r?.length)throw Error('Chưa nhận được bản ghi từ máy chủ.');state.records.nutrition_entries.unshift(...r);return r[0]}
async function v53add(i){if(V53.busy)return;const f=V53foods[i],p=V53.portion;if(!f)return;V53.busy=true;
 const payload={user_id:state.user.id,logged_on:v53day(),meal_type:V53.meal,food_name:(p===1?'':v53portionLabel(p)+' × ')+f[1],calories:Math.round(f[3]*p),protein_g:Math.round(f[4]*p*10)/10,carbs_g:Math.round(f[5]*p*10)/10,fat_g:Math.round(f[6]*p*10)/10};
 try{await v53insert(payload);render();toast(`Đã thêm ${payload.food_name} vào bữa ${V53.meal} (${payload.calories} kcal).`)}catch(err){toast(errMsg(err),true)}finally{V53.busy=false}}
function v53filter(){const g=document.querySelector('[data-v53-grid]'),cats=document.querySelector('.v53-cats');if(!g)return;const q=v53norm(V53.q);
 if(cats)cats.hidden=!!q;const list=q?V53foods.filter(f=>v53norm(f[1]).includes(q)):v53list().items;g.innerHTML=list.map(v53tile).join('')||'<p class="muted small">Không thấy món này. Bấm "Món khác" bên dưới để tự nhập.</p>'}
document.addEventListener('click',e=>{if(state.page!=='nutrition')return;
 const a=e.target.closest('[data-v53-add]');if(a){v53add(Number(a.dataset.v53Add));return}
 const m=e.target.closest('[data-v53-meal]');if(m){V53.meal=m.dataset.v53Meal;render();if(m.closest('.v53-log'))document.getElementById('v53-pick')?.scrollIntoView({behavior:'smooth',block:'start'});return}
 const c=e.target.closest('[data-v53-cat]');if(c){V53.cat=c.dataset.v53Cat;render();return}
 const p=e.target.closest('[data-v53-portion]');if(p){V53.portion=Number(p.dataset.v53Portion)||1;render();return}
 const d=e.target.closest('[data-v53-day]');if(d&&!d.disabled){const nd=v53shift(v53day(),Number(d.dataset.v53Day));V53.day=nd>today()?today():nd;render();return}});
document.addEventListener('input',e=>{if(e.target.matches?.('[data-v53-q]')){V53.q=e.target.value;v53filter()}});
document.addEventListener('toggle',e=>{if(e.target.classList?.contains('v53-manual'))V53.manual=e.target.open},true);
document.addEventListener('submit',async e=>{if(e.target.id!=='v53-form')return;e.preventDefault();e.stopImmediatePropagation();const f=e.target,b=f.querySelector('button');
 const kc=n(f.calories.value),pr=n(f.protein_g.value);if(kc===null){toast('Nhập số kcal.',true);return}b.disabled=true;
 try{const rec=await v53insert({user_id:state.user.id,logged_on:v53day(),meal_type:V53.meal,food_name:f.food_name.value.trim(),calories:kc,protein_g:pr,carbs_g:null,fat_g:null}),pic=V81.photo?.url,kept=pic?await v81put(rec.id,pic):true;v81clearForm();V53.manual=false;if(pic)V6.fold['meal-'+V53.meal]=true;render();toast(!kept?'Đã lưu món, nhưng máy này không giữ được ảnh.':pic?'Đã lưu món kèm ảnh.':'Đã lưu món.',!kept)}catch(err){toast(errMsg(err),true);b.disabled=false}},true);

// ===== V6 · Làm gọn giao diện: chuỗi ngày kiểu Duolingo, phân tầng Tập luyện, mô hình cơ thể 2D =====
// Chỉ đổi cách trình bày: đọc lại HTML các lớp trước rồi sắp xếp, gom vào các mục thu gọn. Không đổi bảng Supabase hay cách lưu.
const V6={fold:{},hist:'workouts',side:{},sel:{},bodyMode:'target',mile:null,foodMore:false};
function v6dom(html,fn){const t=document.createElement('template');t.innerHTML=html;fn(t.content);return t.innerHTML}
function v6find(root,sel,text){return [...root.querySelectorAll(sel)].find(el=>!text||el.textContent.includes(text))||null}
function v6isOpen(k,def){return k in V6.fold?V6.fold[k]:!!def}
function v6foldHTML(k,icon,title,meta,body,def){return `<details class="card v6-fold" data-v6-fold="${k}" ${v6isOpen(k,def)?'open':''}><summary><span class="v6-fold-ico">${I(icon,'sm')}</span><span class="v6-fold-t"><b>${title}</b>${meta?`<small>${meta}</small>`:''}</span>${I('chevronDown','sm v6-caret')}</summary><div class="v6-fold-body">${body}</div></details>`}
// Gói một <section> có sẵn vào mục thu gọn (bỏ phần tiêu đề cũ vì tiêu đề đã nằm ở dòng tóm tắt).
function v6wrap(el,k,icon,title,meta,def){if(!el)return;el.querySelector(':scope > .section-head, :scope > .card-head')?.remove();const box=document.createElement('div');box.innerHTML=v6foldHTML(k,icon,title,meta,'',def);const d=box.firstElementChild;d.querySelector('.v6-fold-body').append(...el.childNodes);el.replaceWith(d)}
document.addEventListener('toggle',e=>{const d=e.target;if(d.dataset?.v6Fold)V6.fold[d.dataset.v6Fold]=d.open},true);
function v6openFold(k,focusSel){V6.fold[k]=true;const d=document.querySelector(`[data-v6-fold="${k}"]`);if(!d)return;d.open=true;d.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});if(focusSel)setTimeout(()=>d.querySelector(focusSel)?.focus({preventScroll:true}),350)}
Object.assign(icons,{body:'<circle cx="12" cy="4.5" r="2.5"/><path d="M5 9h14M12 9v6m0 0-3 7m3-7 3 7"/>',sliders:'<path d="M4 6h10m4 0h2M4 12h4m4 0h8M4 18h12m4 0h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',note:'<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6m-6 4h6"/>'});

// ---------- 1 · Chuỗi ngày (kiểu Duolingo) ----------
// Một ngày "giữ lửa" khi có buổi tập, bữa ăn hoặc số đo được ghi. Ngày nghỉ vẫn giữ được chuỗi bằng cách ghi bữa ăn.
function v6activity(){const w=new Set(),a=new Set();for(const r of state.records.workout_entries){const d=String(r.logged_on).slice(0,10);w.add(d);a.add(d)}for(const r of state.records.nutrition_entries)a.add(String(r.logged_on).slice(0,10));for(const r of state.records.body_measurements)a.add(String(r.measured_on).slice(0,10));return {w,a}}
function v6shift(iso,k){const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+k);return v4iso(d)}
function v6streak(){const {w,a}=v6activity(),t=today(),done=a.has(t);let d=done?t:v6shift(t,-1),cur=0;while(a.has(d)){cur++;d=v6shift(d,-1)}
 const days=[...a].sort();let best=0,run=0,prev=null;for(const x of days){run=prev&&v6shift(prev,1)===x?run+1:1;best=Math.max(best,run);prev=x}
 // Chuỗi tuần: số tuần liên tiếp đạt số buổi mục tiêu (tuần này chưa xong thì không làm đứt chuỗi).
 const goal=trainingDays();let wk=0,mon=v4week()[0];const cnt=m=>Array.from({length:7},(_,i)=>v6shift(m,i)).filter(x=>w.has(x)).length;const thisWeek=cnt(mon);if(thisWeek>=goal)wk++;mon=v6shift(mon,-7);while(cnt(mon)>=goal){wk++;mon=v6shift(mon,-7)}
 return {cur,best:Math.max(best,cur),done,w,a,thisWeek,goal,wk}}
function v6streakCard(){const s=v6streak(),week=v4week(),t=today(),pct=Math.min(100,s.thisWeek/s.goal*100);
 const msg=s.done?(s.cur>=s.best&&s.cur>2?'Kỷ lục mới! Giữ lửa tiếp ngày mai nhé.':'Hôm nay đã giữ lửa. Hẹn gặp lại ngày mai!'):s.cur?`Chưa giữ lửa hôm nay. Tập hoặc ghi 1 bữa ăn để không mất chuỗi ${s.cur} ngày.`:'Bắt đầu chuỗi mới: tập hoặc ghi 1 bữa ăn hôm nay.';
 return `<section class="card v6-streak ${s.done?'lit':'cold'}"><div class="v6-streak-top"><div class="v6-flame" aria-hidden="true"><svg viewBox="0 0 64 64"><path class="o" d="M32 60c13 0 22-9 22-21 0-8-4-14-8-19-1 7-5 10-8 10 1-9-6-18-10-24 0 13-18 20-18 33 0 12 9 21 22 21Z"/><path class="i" d="M32 58c6 0 11-4 11-10 0-5-3-8-6-11 0 4-2 6-4 6 0-5-3-9-5-12-1 7-8 10-8 17 0 6 5 10 12 10Z"/></svg></div><div class="v6-streak-num"><strong>${s.cur}</strong><span>ngày liên tiếp</span></div><div class="v6-streak-best"><small>Kỷ lục</small><b>${s.best}</b></div></div>
 <p class="v6-streak-msg">${msg}</p>
 <div class="v6-week">${week.map(d=>{const on=s.a.has(d),gym=s.w.has(d),fut=d>t;return `<div class="v6-wd ${on?'on':''} ${gym?'gym':''} ${d===t?'today':''} ${fut?'future':''}"><small>${v4wd[new Date(d+'T00:00:00').getDay()]}</small><span>${gym?I('dumbbell','sm'):on?I('flame','sm'):Number(d.slice(8))}</span></div>`}).join('')}</div>
 <div class="v6-streak-foot"><div class="v6-goalbar"><span>Tuần này <b>${s.thisWeek}/${s.goal}</b> buổi tập</span><div class="v4-progress"><div style="width:${pct}%"></div></div></div><span class="v6-wk">${I('trophy','sm')} ${s.wk} tuần đạt mục tiêu</span></div>
 <p class="v6-legend"><span>${I('dumbbell','sm')} ngày tập</span><span>${I('flame','sm')} chỉ ghi ăn / số đo</span></p></section>`}

// ---------- 1b · Lịch sử gọn ở Hôm nay ----------
function v6row(date,title,meta,right=''){const d=new Date(date+'T00:00:00');return `<li class="v6-row"><span class="v6-date"><b>${v4wd[d.getDay()]}</b><small>${dateNice(date).slice(0,5)}</small></span><span class="v6-row-main"><strong>${esc(title)}</strong><small>${meta}</small></span>${right}</li>`}
function v6historyCard(){const tab=V6.hist,prs=v4prs();let body='',more='';
 if(tab==='workouts'){const s=v4sessions().slice(0,4);body=s.length?`<ul class="v6-list">${s.map(x=>{const hit=x.items.filter(i=>{const p=prs[i.exercise];return p&&p.date===i.logged_on&&n(i.weight_kg)===p.w}).length;return v6row(x.date,x.name,`${x.items.length} bài · ${x.sets} hiệp${x.vol?' · '+nf(x.vol,0)+' kg':''}`,hit?`<span class="v4-pr">${I('trophy','sm')} ${hit}</span>`:'')}).join('')}</ul>`:empty('Chưa có buổi tập nào.');more='<button class="btn btn-text btn-sm" data-nav="workouts">Xem tất cả buổi tập '+I('chevron','sm')+'</button>'}
 else if(tab==='meals'){const map=new Map();for(const r of state.records.nutrition_entries){const d=String(r.logged_on).slice(0,10);if(!map.has(d))map.set(d,[]);map.get(d).push(r)}const days=[...map.entries()].sort((a,b)=>b[0].localeCompare(a[0])).slice(0,4);
  body=days.length?`<ul class="v6-list">${days.map(([d,rs])=>v6row(d,d===today()?'Hôm nay':`${rs.length} món`,esc(rs.slice(0,3).map(r=>r.food_name).join(', '))+(rs.length>3?'…':''),`<b class="v6-kcal">${nf(rs.reduce((a,r)=>a+(n(r.calories)||0),0),0)}<small> kcal</small></b>`)).join('')}</ul>`:empty('Chưa ghi bữa ăn nào.');more='<button class="btn btn-text btn-sm" data-nav="nutrition">Mở nhật ký ăn uống '+I('chevron','sm')+'</button>'}
 else {const list=Object.entries(prs).sort((a,b)=>b[1].date.localeCompare(a[1].date)).slice(0,5);body=list.length?`<ul class="v6-list">${list.map(([ex,p])=>v6row(p.date,ex,'Kỷ lục cá nhân',`<b class="v6-kcal">${nf(p.w)}<small> kg${p.reps?' × '+nf(p.reps,0):''}</small></b>`)).join('')}</ul>`:empty('Hoàn thành bài có tạ để ghi kỷ lục đầu tiên.')}
 const tabs=[['workouts','Buổi tập'],['meals','Bữa ăn'],['prs','Kỷ lục']];
 return `<section class="card v6-hist"><div class="v6-hist-head"><h3>Lịch sử</h3><div class="v6-seg" role="tablist">${tabs.map(([k,l])=>`<button type="button" role="tab" aria-selected="${k===tab}" class="${k===tab?'on':''}" data-v6-hist="${k}">${l}</button>`).join('')}</div></div>${body}${more?`<div class="v6-more">${more}</div>`:''}</section>`}
const _v6dashboard=dashboardPage;
dashboardPage=function(){return v6dom(_v6dashboard(),r=>{
 const wk=r.querySelector('.v4-week');if(wk)wk.outerHTML=v6streakCard();
 const gb=r.querySelector('.v4-grid-bottom');if(gb)gb.outerHTML=v6historyCard();
 r.querySelector('.v4-today .section-head p')?.remove()})};

// ---------- 2 · Tập luyện: việc chính trước, phần phụ thu gọn ----------
// Nhóm cơ mỗi bài tác động (theo V6ex). Đùi và bụng chỉ tính bài tập trực tiếp; vai và tay tính cả bài đẩy, kéo.
const V74grp=[['Ngực',m=>m[0]==='chest'],['Lưng',m=>m[0]==='lats'],['Vai',m=>m.includes('delt')],['Tay trước',m=>m.includes('biceps')],['Tay sau',m=>m.includes('triceps')],['Đùi trước',m=>m[0]==='quads'],['Đùi sau & mông',m=>m[0]==='hams'||m[0]==='glutes'],['Bắp chân',m=>m[0]==='calves'],['Bụng',m=>m[0]==='abs'||m[0]==='obliques']];
const v74strength=ex=>V3ex[ex]?.[2]!=='walk';
function v74groups(list){const ms=list.filter(v74strength).map(v6musclesOf);return V74grp.filter(([,hit])=>ms.some(m=>m.length&&hit(m))).map(g=>g[0])}
// Đếm theo giáo án đủ khối lượng, để ngày mệt (buổi tập được rút gọn) không làm sai ghi chú.
function v74cover(){const days=v3plan(0).map(d=>({name:d.name,groups:v74groups(d.ex)}));return {days,rows:V74grp.map(([g])=>[g,days.filter(d=>d.groups.includes(g)).length])}}
function v6coverage(){const {days,rows}=v74cover(),ok=rows.filter(x=>x[1]>=2).length,low=rows.filter(x=>x[1]<2).map(x=>x[0].toLowerCase()),one=days.length===1;
 const head=one?`1 buổi/tuần, tập đủ ${rows.filter(x=>x[1]).length}/${rows.length} nhóm cơ`:low.length?`${ok}/${rows.length} nhóm cơ được tập ≥ 2 buổi/tuần · ít: ${esc(low.join(', '))}`:`cả ${rows.length} nhóm cơ được tập ≥ 2 buổi/tuần`;
 const why=one?'Tập 1 buổi thì mỗi nhóm cơ chỉ được 1 lần. Chọn từ 2 buổi/tuần để đạt 2 lần.':low.length?'Nhóm còn ít là do bạn khai báo đau khớp nên app đã đổi sang bài khác.':days.length<=3?'Buổi nào cũng tập toàn thân, nên nghỉ ít nhất 1 ngày giữa hai buổi.':'Tập đúng thứ tự buổi để mỗi nhóm cơ có ngày nghỉ trước khi tập lại.';
 return `<details class="v6-note" data-v6-fold="cov" ${v6isOpen('cov')?'open':''}><summary>${I('note','sm')}<span><b>Ghi chú giáo án:</b> ${head}</span>${I('chevronDown','sm v6-caret')}</summary><div class="v6-cov">${rows.map(([l,c])=>`<span class="${c>=2?'ok':''}"><i style="--p:${Math.min(1,c/2)}"></i>${esc(l)} <b>${c}</b></span>`).join('')}</div><ol class="v74-days">${days.map((d,i)=>`<li><b>Buổi ${i+1} · ${esc(d.name)}</b><small>${esc(v74list(d.groups))}</small></li>`).join('')}</ol><p class="form-note">${why} Vai và tay được tính cả khi tập bài đẩy, kéo. WHO khuyến nghị tập các nhóm cơ lớn ít nhất 2 ngày/tuần.</p></details>`}
const _v6workouts=workoutsPage;
workoutsPage=function(){return v6dom(_v6workouts(),r=>{
 const secs=[...r.children].filter(x=>x.tagName==='SECTION'),by=t=>secs.find(s=>s.textContent.includes(t));
 const today=r.querySelector('.v51-today'),safety=secs.find(s=>s.querySelector('#vf37-prefs')),manual=by('Ngày tập'),hist=by('Lịch sử buổi tập'),cov=by('PROGRAM CHECK'),note=r.querySelector('.v48-note');
 const anchor=r.querySelector('.site-footer');
 const add=(html)=>{const t=document.createElement('template');t.innerHTML=html;anchor?anchor.before(t.content):r.append(t.content)};
 // Bước 1: Buổi hôm nay + ghi chú độ phủ (thay cho thẻ Program check lớn).
 cov?.remove();if(today){const t=document.createElement('template');t.innerHTML=v6coverage();today.after(t.content)}
 add(`<h4 class="v6-subhead">Tùy chọn khác</h4>`);
 const sess=v4sessions();
 if(manual){anchor?anchor.before(manual):r.append(manual);v6wrap(manual,'manual','sliders','Ghi tay','Ghi bù buổi đã tập, kể cả ngày trước',false)}
 if(hist){anchor?anchor.before(hist):r.append(hist);v6wrap(hist,'hist','calendar','Lịch sử buổi tập',sess.length?`${sess.length} buổi · gần nhất ${v4wd[new Date(sess[0].date+'T00:00:00').getDay()]} ${dateNice(sess[0].date).slice(0,5)}`:'Chưa có buổi nào',false)}
 if(safety){anchor?anchor.before(safety):r.append(safety);v6wrap(safety,'safety','shield','An toàn trước khi tập','Khai báo một lần: bệnh tim mạch, đau vai/gối/lưng',true)}
 const safe=r.querySelector('.vf38-safe');if(safe){anchor?anchor.before(safe):r.append(safe)}
 if(note){note.classList.remove('card');note.classList.add('v6-tip');anchor?anchor.before(note):r.append(note)}
 })};

// ---------- 3 · Mô hình cơ thể 2D (mặt trước / mặt sau) ----------
// [tên, số đo tương ứng, mặt]  f = trước, b = sau
const V6M={delt:['Cơ vai','shoulder_cm'],chest:['Cơ ngực','chest_cm'],biceps:['Cơ tay trước','arm_cm'],forearm:['Cơ cẳng tay','arm_cm'],obliques:['Cơ lườn','waist_cm'],abs:['Cơ bụng','waist_cm'],quads:['Cơ đùi trước','thigh_cm'],tibialis:['Cơ chày trước','calf_cm'],traps:['Cơ cầu vai','shoulder_cm'],lats:['Cơ lưng xô','chest_cm'],upback:['Cơ lưng trên','chest_cm'],triceps:['Cơ tay sau','arm_cm'],lowerback:['Cơ lưng dưới','waist_cm'],glutes:['Cơ mông','hip_cm'],hams:['Cơ đùi sau','thigh_cm'],calves:['Cơ bắp chân','calf_cm']};
const V6ex={'Incline Machine Press':'chest delt triceps','Machine Chest Press':'chest triceps delt','Pec Deck Fly':'chest','Shoulder Press Machine':'delt triceps traps','Machine Lateral Raise':'delt','Seated Lateral Raise':'delt','Cable Lateral Raise':'delt','Lat Pulldown':'lats biceps','Assisted Pull-up Machine':'lats biceps','Straight-arm Pulldown':'lats','Seated Cable Row':'lats traps biceps','Chest-supported Row Machine':'lats traps biceps','Reverse Pec Deck':'delt traps','Face Pull':'delt traps','Hack Squat Machine':'quads glutes','Leg Press':'quads glutes','Goblet Squat':'quads glutes','Leg Extension':'quads','Seated Leg Curl':'hams','Leg Curl':'hams','Standing Calf Raise':'calves','Seated Calf Raise':'calves','Preacher Curl Machine':'biceps forearm','Triceps Pushdown':'triceps','Hip Thrust Machine':'glutes hams','Hip Abduction Machine':'glutes','Romanian Deadlift':'hams glutes lowerback','Ab Crunch Machine':'abs','Cable Crunch':'abs','Pallof Press':'obliques abs','Cable Woodchop':'obliques abs','Plank':'abs lowerback','Treadmill Walking':'calves tibialis','Incline Treadmill Walk':'calves tibialis glutes','Stationary Bike':'quads','Elliptical Trainer':'quads','Rowing Machine':'lats'};
const V6lab=[[/Ngực/,'chest'],[/Vai sau/,'delt traps'],[/Vai/,'delt'],[/Lưng xô/,'lats'],[/Lưng giữa/,'lats traps'],[/Lưng dưới/,'lowerback'],[/Tay trước/,'biceps'],[/Tay sau/,'triceps'],[/Đùi trước/,'quads'],[/Đùi sau/,'hams glutes'],[/Đùi/,'quads glutes'],[/Mông/,'glutes'],[/Bắp chân/,'calves'],[/Core/,'abs obliques']];
function v6musclesOf(ex){const b=String(ex||'').replace(/\s*\(.*\)$/,'');if(V6ex[b])return V6ex[b].split(' ');const l=(V3ex[b]||[])[1]||'';const hit=V6lab.find(x=>x[0].test(l));return hit?hit[1].split(' '):[]}
function v6setsByMuscle(days=7){const from=daysAgo(days-1),o={};for(const r of state.records.workout_entries){if(String(r.logged_on).slice(0,10)<from)continue;const s=n(r.sets)||(n(r.minutes)?1:0);v6musclesOf(r.exercise).forEach((m,i)=>{o[m]=(o[m]||0)+s*(i===0?1:.5)})}return o}
function v6exFor(m){const plan=v4plan(),set=new Set();for(const d of plan)for(const e of d.ex)if(v6musclesOf(e).includes(m))set.add(e);if(!set.size)for(const e of Object.keys(V6ex))if(V6ex[e].split(' ')[0]===m)set.add(e);return [...set].slice(0,4)}
// Hình vẽ: nửa trái (phía người xem) rồi lật gương sang phải. Toạ độ hình 200 × 440, đặt giữa khung 380 × 450.
const V6sil='M100 6C86 6 80 17 80 31c0 13 6 23 12 27v8c-8 4-24 4-36 8-10 4-16 14-16 28-1 18-3 38-4 58-2 20-6 45-8 72-2 12-2 24 2 32 4 4 10 0 10-8 1-8 2-16 4-22 4-20 10-44 12-68 2-16 4-36 6-54 2 28 4 56 8 80-2 14-6 22-6 36-2 34 0 72 4 102-2 22-4 50 2 78 0 10-6 20-2 26h26c1-8-2-16-2-24 2-25 3-55 1-78 3-32 5-66 5-88l2-2Z';
const V6front={delt:'M58 74c-10 3-17 13-17 27 0 9 2 17 5 23 5-12 11-23 20-30 0-8-3-15-8-20Z',chest:'M99 78c-11-2-25-1-33 6-3 10-3 22 0 32 8 10 24 12 33 6Z',biceps:'M46 128c-4 12-6 24-6 35 4 5 11 4 15-3 4-14 6-28 6-42-6-1-12 3-15 10Z',forearm:'M40 170c-4 18-8 38-10 58 3 5 9 5 12 1 5-19 10-39 13-59-4-5-11-5-15 0Z',obliques:'M66 122c-2 22 0 46 5 68 4 4 9 4 12 0-2-22-2-44 1-62-6 0-13-2-18-6Z',abs:'M87.5 129h11v17h-11zM87.5 149h11v17h-11zM87.5 169h11v17h-11zM87.5 189h11v30c-6-1-10-11-11-21Z',quads:'M66 232c-5 30-4 64 3 90 6 10 19 11 24 0 4-24 5-54 4-76-7-10-20-15-31-14Z'};
const V6back={upback:'M64 80c8 8 18 22 28 40-8-12-16-21-26-27Z',delt:V6front.delt,traps:'M100 56c-6 6-20 12-38 18 8 8 22 22 38 58 16-36 30-50 38-58-18-6-32-12-38-18Z',lats:'M66 96c-4 20-2 52 8 88 8-2 18-14 25-30v-20c-11-18-21-32-33-38Z',triceps:'M46 124c-4 14-6 28-6 39 4 5 11 4 15-3 4-14 6-30 6-46-6-1-12 3-15 10Z',forearm:V6front.forearm,lowerback:'M99 158c-6 12-15 24-21 32 2 10 10 16 21 16Z',glutes:'M99 208c-13-2-27 2-33 14-5 18 0 36 16 40 10 1 17-6 17-18Z',hams:'M66 264c-4 22-2 46 3 62 8 8 21 6 25-2 3-20 3-42 2-58-10-4-20-5-30-2Z',calves:'M68 342c-6 16-5 38 2 52 6 4 14 1 17-8 3-16 2-34-2-44-6-6-13-6-17 0Z'};
const V6center=new Set(['traps']);
// Điểm neo nhãn (toạ độ hình) và cột nhãn: L = trái, R = phải.
const V6anchor={front:[['delt',52,98,'L'],['chest',82,102,'L'],['biceps',51,145,'L'],['forearm',42,198,'L'],['obliques',125,176,'R'],['abs',107,146,'R'],['quads',120,280,'R']],back:[['traps',100,90,'L'],['lats',78,140,'L'],['triceps',51,142,'L'],['lowerback',90,190,'L'],['delt',148,98,'R'],['upback',126,98,'R'],['glutes',118,236,'R'],['hams',120,296,'R'],['calves',123,366,'R']]};
function v6figure(side,id,info){const P=side==='front'?V6front:V6back,X=90,mir=`matrix(-1 0 0 1 ${X*2+200} 0)`,sel=V6.sel[id];
 const shape=(m,d)=>{const st=info.color(m)||{},cls=`v6-mus ${st.cls||''} ${sel===m?'sel':''}`,style=st.op!=null?` style="--o:${st.op}"`:'';const p=`<path d="${d}"/>`;return `<g class="${cls}" data-v6-m="${m}" data-v6-id="${id}"${style}><title>${V6M[m][0]}</title>${V6center.has(m)?`<g transform="translate(${X} 0)">${p}</g>`:`<g transform="translate(${X} 0)">${p}</g><g transform="${mir} translate(${X} 0)">${p}</g>`}</g>`};
 const head=side==='front'?`<path class="v6-face" d="M${X+91} 30h5m8 0h5M${X+96} 45q4 2 8 0"/>`:`<path class="v6-hair" d="M${X+81} 28c0-14 8-21 19-21s19 7 19 21c-6-5-12-7-19-7s-13 2-19 7Z"/>`;
 let labels='';const cols={L:[],R:[]};for(const a of V6anchor[side])cols[a[3]].push(a);
 for(const c of ['L','R']){let lastY=-99;cols[c].sort((a,b)=>a[2]-b[2]).forEach(([m,x,y])=>{let ly=Math.max(y,lastY+50);lastY=ly;const lx=c==='L'?4:286,ax=X+x,v=info.label(m),cls=info.color(m)?.cls||'';
  labels+=`<g class="v6-lab ${cls} ${sel===m?'sel':''}" data-v6-m="${m}" data-v6-id="${id}"><path class="v6-lead" d="M${c==='L'?lx+90:lx} ${ly}H${c==='L'?lx+98:lx-8}L${ax} ${y}"/><circle class="v6-dot" cx="${ax}" cy="${y}" r="2.6"/><rect x="${lx}" y="${ly-19}" width="90" height="38" rx="10"/><text x="${lx+10}" y="${ly-3}" class="n">${V6M[m][0].replace('Cơ ','').replace(/^./,c=>c.toUpperCase())}</text><text x="${lx+10}" y="${ly+12}" class="v">${esc(v)}</text></g>`})}
 return `<svg viewBox="0 0 380 450" class="v6-fig" role="img" aria-label="Mô hình cơ thể ${side==='front'?'mặt trước':'mặt sau'}"><g class="v6-sil"><path d="${V6sil}" transform="translate(${X} 0)"/><path d="${V6sil}" transform="${mir} translate(${X} 0)"/></g>${head}${Object.entries(P).map(([m,d])=>shape(m,d)).join('')}${labels}</svg>`}
function v6bodyWidget(id,info){const back=V6.side[id]==='back';
 return `<div class="v6-body ${back?'flipped':''}" data-v6-body="${id}"><div class="v6-flip"><div class="v6-side v6-front">${v6figure('front',id,info)}</div><div class="v6-side v6-back">${v6figure('back',id,info)}</div></div><button type="button" class="v6-flipbtn" data-v6-flip="${id}">${I('rotate','sm')} <span>${back?'Xem mặt trước':'Lật xem mặt sau'}</span></button><span class="v6-sidetag">${back?'MẶT SAU':'MẶT TRƯỚC'}</span></div>`}
document.addEventListener('click',e=>{const f=e.target.closest('[data-v6-flip]');if(f){const id=f.dataset.v6Flip,box=f.closest('.v6-body'),back=V6.side[id]!=='back';V6.side[id]=back?'back':'front';box.classList.toggle('flipped',back);f.querySelector('span').textContent=back?'Xem mặt trước':'Lật xem mặt sau';box.querySelector('.v6-sidetag').textContent=back?'MẶT SAU':'MẶT TRƯỚC';return}
 const m=e.target.closest('[data-v6-m]');if(m){V6.sel[m.dataset.v6Id]=V6.sel[m.dataset.v6Id]===m.dataset.v6M?null:m.dataset.v6M;render();return}
 const h=e.target.closest('[data-v6-hist]');if(h){V6.hist=h.dataset.v6Hist;render();return}
 const bm=e.target.closest('[data-v6-bodymode]');if(bm){V6.bodyMode=bm.dataset.v6Bodymode;render();return}
 const o=e.target.closest('[data-v6-open]');if(o){v6openFold(o.dataset.v6Open,o.dataset.v6Focus);return}
 const fm=e.target.closest('[data-v6-foodmore]');if(fm){V6.foodMore=!V6.foodMore;render();return}});
document.addEventListener('change',e=>{const s=e.target;if(s.matches?.('[data-v6-metric]')){V3.metric=s.value;render()}else if(s.matches?.('[data-v6-months]')){V3.months=Number(s.value);render()}else if(s.matches?.('[data-v6-mile]')){V6.mile=s.value;render()}});

// ---------- 3b · Tiến độ ----------
const V6keys=[['weight_kg','Cân nặng','kg'],['shoulder_cm','Vòng vai','cm'],['chest_cm','Vòng ngực','cm'],['waist_cm','Vòng eo','cm'],['arm_cm','Vòng tay','cm'],['hip_cm','Vòng mông','cm'],['thigh_cm','Vòng đùi','cm'],['calf_cm','Bắp chân','cm'],['body_fat_pct','Mỡ cơ thể','%']];
function v6plan(){const d=v38data(),g=v38targets(d)||{t:{}},md=v39model(d,V3.months),tw=n(state.profile?.target_weight_kg);
 const o={};for(const [k,l,u] of V6keys){const now=k==='body_fat_pct'?n(lastMetric(k)):n(d[k]);const f=md&&now!==null&&k!=='body_fat_pct'?md.at(k,V3.months):null;const t=k==='weight_kg'?tw:g.t[k]??null;const dl=t!=null&&now!=null?Math.round((t-now)*10)/10:null;o[k]={k,l,u,now,f:f?f.c:null,lo:f?f.lo:null,hi:f?f.hi:null,t,dl,st:dl==null?'':dl>0?'up':dl<0?'down':'keep'}}return o}
function v6goalMonths(){return Number(state.profile?.goal_months)||v38targets(v38data())?.months||6}
// Mốc từng tháng: chia đều phần cần tăng/giảm cho số tháng của mục tiêu, để biết mỗi tháng cần đạt bao nhiêu.
function v6monthly(r){if(!r||r.now==null||r.t==null)return '';const N=v6goalMonths(),per=(r.t-r.now)/N,unit=r.u;
 if(Math.abs(r.t-r.now)<.05)return `<div class="v6-months"><p class="small"><b>Mỗi tháng:</b> giữ quanh ${nf(r.now)} ${unit}.</p></div>`;
 return `<div class="v6-months"><p class="small"><b>Mốc từng tháng</b> · mỗi tháng ${per>0?'tăng':'giảm'} khoảng <b class="${per>0?'up':'down'}">${nf(Math.abs(per),1)} ${unit}</b> để đạt ${nf(r.t)} ${unit} sau ${N} tháng</p><div class="v6-mrow">${Array.from({length:N},(_,i)=>{const m=i+1,v=r.now+per*m;return `<div class="v6-m ${m===N?'last':''}"><small>Tháng ${m}</small><b>${nf(v)}</b><i class="${per>0?'up':'down'}">${per>0?'+':'−'}${nf(Math.abs(per*m),1)}</i></div>`}).join('')}</div></div>`}
function v6progressBody(){const P=v6plan(),id='prog',mode=V6.bodyMode,heat=v6setsByMuscle(7),mx=Math.max(4,...Object.values(heat));
 const color=m=>{if(mode==='train'){const s=heat[m]||0;return s?{cls:'heat',op:(.25+.75*Math.min(1,s/mx)).toFixed(2)}:{cls:''}}const r=P[V6M[m][1]];return {cls:r&&r.now!=null?r.st:'none'}};
 const label=m=>{if(mode==='train'){const s=heat[m]||0;return s?nf(s,0)+' hiệp':'chưa tập'}const r=P[V6M[m][1]];if(!r||r.now==null)return 'chưa đo';return r.dl>0?`+${nf(r.dl)} cm`:r.dl<0?`${nf(r.dl)} cm`:'giữ'};
 const sel=V6.sel[id],sm=sel?V6M[sel]:null;let detail='';
 if(sm)detail=v81card(sm[0],sel==='calves'?'':v81name(sm[1]),P[sm[1]],[sel],heat);
 else if(V81.ring[id])detail=v81card(v81name(V81.ring[id]),'',P[V81.ring[id]],v81of(V81.ring[id]),heat);
 const rows=V6keys.filter(([k])=>k!=='body_fat_pct').map(([k])=>P[k]),has=rows.filter(r=>r.now!=null),miss=rows.filter(r=>r.now==null);
 const list=`<div class="v6-fc"><div class="v6-fc-h"><span>Số đo</span><span>Hiện tại</span><span>${V3.months} tháng</span><span>Mục tiêu ${v6goalMonths()} th</span></div>${has.map(r=>`<div class="v6-fc-r ${r.st}"><span>${r.l}</span><span>${nf(r.now)}</span><span><b>${r.f!=null?nf(r.f):'—'}</b>${r.lo!=null&&Math.abs(r.hi-r.lo)>=.1?`<small>${nf(r.lo)}–${nf(r.hi)}</small>`:''}</span><span>${r.t!=null?nf(r.t):'—'}${r.dl?`<small class="v6-dl">${r.dl>0?'+':'−'}${nf(Math.abs(r.dl/v6goalMonths()),1)}/tháng</small>`:''}</span></div>`).join('')}${miss.length?`<button type="button" class="v6-miss" data-v6-open="measure">Chưa đo: ${miss.map(r=>r.l.toLowerCase()).join(', ')} · <b>thêm số đo</b></button>`:''}</div>`;
 return `<section class="card v6-bodycard"><div class="v6-card-h"><div><h3>Mục tiêu theo nhóm cơ</h3><p>${esc(v3goal())} · ${trainingDays()} buổi/tuần · chạm vào nhóm cơ để xem chi tiết</p></div></div>
 <div class="v6-controls"><div class="v6-seg"><button type="button" class="${mode==='target'?'on':''}" data-v6-bodymode="target">Mục tiêu</button><button type="button" class="${mode==='train'?'on':''}" data-v6-bodymode="train">Đã tập 7 ngày</button></div><label class="v6-sel"><span>Dự báo</span><select class="select" data-v6-months>${goalPeriods.map(k=>`<option value="${k}" ${k===V3.months?'selected':''}>${k} tháng</option>`).join('')}</select></label></div>
 ${v6bodyWidget(id,{color,label})}
 <p class="v6-legend">${mode==='train'?'<span><i class="sw heat"></i> đậm = nhiều hiệp hơn</span>':'<span><i class="sw up"></i> cần tăng</span><span><i class="sw down"></i> cần giảm</span><span><i class="sw keep"></i> giữ</span>'}</p>
 ${detail||'<p class="small muted v81-hint">Bấm vào một vòng đo hoặc tên cơ để xem dự báo, mục tiêu và bài tập.</p>'}${v6foldHTML('fcall','chart','Bảng dự báo và mục tiêu','Tất cả số đo trong một bảng',list,false)}</section>`}
const _v6progress=progressPage;
progressPage=function(){const old=_v6progress();const mk=ALLM.some(m=>m[0]===V3.metric)?V3.metric:'weight_kg',m=ALLM.find(x=>x[0]===mk);
 return v6dom(old,r=>{const secs=[...r.children].filter(x=>x.tagName==='SECTION'||x.tagName==='DETAILS'),by=t=>secs.find(s=>s.textContent.includes(t));
  const chart=secs.find(s=>s.querySelector('[data-v3-metric]')),fc=by('FORECAST'),tgt=by('BODY TARGET'),hist=by('Lịch sử chỉ số'),form=r.querySelector('#measurement-form')?.closest('section'),mile=secs.find(s=>s.tagName==='DETAILS'&&s.textContent.includes('Bảng mốc'));
  if(chart){chart.querySelectorAll('.pill-tabs').forEach(x=>x.remove());const h=chart.querySelector('.section-head');if(h)h.innerHTML=`<div><h3>Biểu đồ số đo</h3><p>${h.querySelector('p')?.textContent||''}</p></div>`;const c=document.createElement('div');c.className='v6-selects';c.innerHTML=`<label class="v6-sel"><span>Số đo</span><select class="select" data-v6-metric>${ALLM.map(x=>`<option value="${x[0]}" ${x[0]===mk?'selected':''}>${x[1]}</option>`).join('')}</select></label><label class="v6-sel"><span>Khoảng thời gian</span><select class="select" data-v6-months>${goalPeriods.map(k=>`<option value="${k}" ${k===V3.months?'selected':''}>${k} tháng</option>`).join('')}</select></label>`;h?h.after(c):chart.prepend(c)}
  // Gom Forecast + Body target thành một thẻ có mô hình người; phần giải thích để trong mục thu gọn.
  const how=[...(fc?.querySelectorAll('details.vf37-how')||[])].map(x=>x.innerHTML.replace(/<summary>[\s\S]*?<\/summary>/,'')).join('');
  const notes=tgt?[...tgt.querySelectorAll('.vf37-ratios, .form-note, .goal-sources, p.small')].map(x=>x.outerHTML).join(''):'';
  const t=document.createElement('template');t.innerHTML=v6progressBody()+v6foldHTML('how','info','Cách tính dự báo & chỉ số tham chiếu','BMI, eo/chiều cao, giả định của mô hình',notes+how,false);
  const anchor=fc||tgt||hist;anchor?anchor.before(t.content):r.append(t.content);fc?.remove();tgt?.remove();
  const last=latestBody().measured_on;
  if(form){v6wrap(form,'measure','plus','Cập nhật số đo',last?`Lần đo gần nhất ${dateNice(last).slice(0,5)}${last<daysAgo(7)?' · đã hơn 1 tuần, nên đo lại':' · đo lại mỗi tuần'}`:'Chưa có số đo nào',false)}
  if(hist)v6wrap(hist,'mhist','calendar','Lịch sử chỉ số',`${state.records.body_measurements.length} lần đo`,false);
  if(mile){const body=mile.innerHTML.replace(/<summary>[\s\S]*?<\/summary>/,'');const t2=document.createElement('template');t2.innerHTML=v6foldHTML('mile','chart','Bảng mốc 1–12 tháng','Cân nặng và vòng eo dự kiến theo từng mốc',body,false);const nm=t2.content.firstElementChild;mile.replaceWith(nm)}
  const foot=r.querySelector('.site-footer');[r.querySelector('[data-v6-fold="measure"]'),r.querySelector('[data-v6-fold="mhist"]'),r.querySelector('[data-v6-fold="mile"]'),r.querySelector('[data-v6-fold="how"]')].forEach(x=>{if(x)foot?foot.before(x):r.append(x)})})};

// ---------- 4 · Ăn uống ----------
const _v6nutrition=nutritionPage;
nutritionPage=function(){return v6dom(_v6nutrition(),r=>{
 const log=r.querySelector('.v53-log');if(log){const empties=[...log.querySelectorAll('.v53-meal')].filter(m=>m.querySelector('.v53-none'));if(empties.length>1){const bar=document.createElement('div');bar.className='v6-meal-empty';bar.innerHTML=`<span>Chưa ghi:</span>${empties.map(m=>{const b=m.querySelector('[data-v53-meal]');return `<button type="button" data-v53-meal="${esc(b?.dataset.v53Meal||'')}">+ ${esc(b?.dataset.v53Meal||'')}</button>`}).join('')}`;empties[0].before(bar);empties.forEach(m=>m.remove())}}
 const grid=r.querySelector('[data-v53-grid]');if(grid&&!V53.q){const tiles=[...grid.querySelectorAll('.v53-tile')];if(tiles.length>8&&!V6.foodMore){tiles.slice(8).forEach(t=>t.remove())}if(tiles.length>8){const b=document.createElement('button');b.type='button';b.className='btn btn-ghost btn-sm v6-foodmore';b.dataset.v6Foodmore='1';b.textContent=V6.foodMore?'Thu gọn':`Xem thêm ${tiles.length-8} món`;grid.after(b)}}
 r.querySelector('.v53-manual')?.classList.add('v6-manual')})};
// Lọc món khi gõ tìm kiếm vẫn hiện đầy đủ; khi xoá ô tìm, quay lại danh sách rút gọn.
const _v6filter=v53filter;v53filter=function(){_v6filter();if(!V53.q&&!V6.foodMore){const g=document.querySelector('[data-v53-grid]');[...(g?.querySelectorAll('.v53-tile')||[])].slice(8).forEach(t=>t.remove())}document.querySelector('.v6-foodmore')?.toggleAttribute('hidden',!!V53.q)};

// ---------- 5 · Hồ sơ: số đo theo mô hình người, chọn mốc thời gian ----------
function v6miles(){const rows=sorted('body_measurements','measured_on').slice().reverse(),dates=[...new Set(rows.map(r=>String(r.measured_on).slice(0,10)))];return dates}
function v6valuesAt(date){const o={};const rows=sorted('body_measurements','measured_on').filter(r=>String(r.measured_on).slice(0,10)<=date);for(const [k] of V6keys){const r=rows.find(x=>n(x[k])!==null);o[k]=r?n(r[k]):null}return o}
function v6profileBody(){const dates=v6miles(),first=dates[0],last=dates[dates.length-1],g=v38targets(v38data());
 let mile=V6.mile;if(!mile||mile!=='target'&&!dates.includes(mile))mile=last||'target';
 const base=first?v6valuesAt(first):{},vals=mile==='target'?(()=>{const o={...v6valuesAt(last||today())};if(g)for(const k in g.t)o[k]=g.t[k];const tw=n(state.profile?.target_weight_kg);if(tw)o.weight_kg=tw;return o})():v6valuesAt(mile);
 const id='prof',color=m=>{const k=V6M[m][1],v=vals[k],b=base[k];if(v==null)return {cls:'none'};const d=b==null?0:v-b;return {cls:Math.abs(d)<.05?'keep':d>0?'up':'down'}};
 const label=m=>{const v=vals[V6M[m][1]];return v==null?'—':nf(v)+' cm'};
 const opts=[...dates.slice().reverse().map((d,i)=>`<option value="${d}" ${d===mile?'selected':''}>${d===last?'Hiện tại · ':d===first?'Ban đầu · ':''}${dateNice(d)}</option>`),`<option value="target" ${mile==='target'?'selected':''}>Mục tiêu${g?` · ${g.months} tháng`:''}</option>`].join('');
 const tiles=V6keys.map(([k,l,u])=>{const v=vals[k],b=base[k],d=v!=null&&b!=null&&mile!==first?Math.round((v-b)*10)/10:null;return `<div class="v6-tile ${v==null?'empty':''}"><small>${l}</small><b>${v==null?'—':nf(v)}<i>${v==null?'':u}</i></b>${d?`<em class="${d>0?'up':'down'}">${d>0?'+':''}${nf(d)} từ đầu</em>`:''}</div>`}).join('');
 return `<div class="v6-prof-body"><div class="v6-controls"><label class="v6-sel grow"><span>Mốc số đo</span><select class="select" data-v6-mile>${opts}</select></label></div>${v6bodyWidget(id,{color,label})}<p class="v6-legend"><span><i class="sw up"></i> tăng so với ban đầu</span><span><i class="sw down"></i> giảm</span><span><i class="sw keep"></i> giữ</span></p><div class="v6-tiles">${tiles}</div></div>`}
const _v6profile=profilePage;
profilePage=function(){return v6dom(_v6profile(),r=>{const secs=[...r.children].filter(x=>x.tagName==='SECTION');
 const sum=secs.find(s=>s.textContent.includes('HỒ SƠ')&&!s.classList.contains('v31-setup')),setup=r.querySelector('.v31-setup'),grid=r.querySelector('.content-grid'),danger=r.querySelector('.v47-danger'),priv=r.querySelector('.v52-privacy');
 if(sum){const head=sum.querySelector('.section-head');[...sum.children].forEach(c=>{if(c!==head)c.remove()});head?.querySelectorAll('[data-v4-goto], button').forEach(b=>{b.removeAttribute('data-v4-goto');b.dataset.v6Open='setup'});sum.classList.add('v6-prof');const t=document.createElement('template');t.innerHTML=v6profileBody();sum.append(t.content)}
 const done=v4setupDone();if(setup)v6wrap(setup,'setup','target','Thông tin & mục tiêu','Tên, tuổi, chiều cao, số buổi/tuần, mục tiêu và thời hạn',!done);
 const foot=r.querySelector('.site-footer'),put=x=>{if(x)foot?foot.before(x):r.append(x)};
 if(grid){const s=document.createElement('section');s.className='card';s.append(...grid.childNodes);grid.replaceWith(s);s.querySelectorAll(':scope > section.card').forEach(c=>{c.classList.remove('card');c.classList.add('v6-sub')});v6wrap(s,'privacy','shield','Quyền riêng tư & tài khoản','Chia sẻ với huấn luyện viên, xuất dữ liệu, đăng xuất',false)}
 if(danger){danger.querySelector(':scope > h3')?.remove();if(priv){priv.classList.remove('card');danger.append(priv)}v6wrap(danger,'danger','trash','Dữ liệu của bạn','Tải về, xóa dữ liệu hoặc xóa tài khoản',false)}
 [r.querySelector('[data-v6-fold="setup"]'),r.querySelector('[data-v6-fold="privacy"]'),r.querySelector('[data-v6-fold="danger"]')].forEach(put)})};

// ===== V6.1 · Bổ sung bài cho các nhóm cơ còn thiếu trên mô hình 2D: cầu vai, cẳng tay, lưng dưới, chày trước, bụng dưới, mông =====
// Mỗi bài có phương án máy dây cáp (nút "Đổi sang máy cáp" như các bài khác).
Object.assign(V3ex,{
 'Machine Shrug':['2QLIHQarHMo','Cầu vai','raise','Đứng thẳng, nhún vai thẳng lên về phía tai, giữ 1 giây rồi hạ chậm; không xoay vai, không gập cổ.'],
 'Back Extension':['ph3pddpKzzw','Lưng dưới','hinge','Ghế 45°, đệm ngay dưới xương hông. Gập ở hông, nâng lên đến khi thân thẳng hàng chân, không ưỡn quá.'],
 'Cable Wrist Curl':['UbfzCh0oJ5E','Cẳng tay','curl','Ngồi, cẳng tay đặt trên đùi, ròng rọc thấp. Chỉ gập cổ tay lên xuống, biên độ chậm, tạ nhẹ.'],
 'Tibialis Raise':['nQKgHwi8W9E','Chày trước','raise','Lưng tựa tường hoặc máy, gót chạm đất, kéo mũi chân lên cao nhất rồi hạ chậm.'],
 "Captain's Chair Knee Raise":['7KDDZtaUaxw','Bụng dưới','raise','Lưng áp đệm, tay tì khuỷu. Co gối lên ngang hông bằng bụng, hạ chậm, không đung đưa.'],
 'Glute Kickback Machine':['WhtxQnm4254','Mông','hinge','Ngực áp đệm, đạp chân ra sau bằng mông đến khi hông duỗi hết, không ưỡn lưng.']});
const V61cable={
 'Machine Shrug':['Cable Shrug','YykmcX2b-LY','raise','Đứng giữa hai ròng rọc thấp (hoặc thanh thẳng), nhún vai thẳng lên, giữ 1 giây, hạ chậm.'],
 'Back Extension':['Cable Pull-through','_u4gJO0ELhE','hinge','Quay lưng vào ròng rọc thấp, dây giữa hai chân; đẩy hông ra sau rồi đứng thẳng bằng mông và lưng dưới.'],
 'Cable Wrist Curl':['Cable Reverse Curl','HwB-DevuJjU','curl','Thanh thẳng, nắm úp tay, khuỷu sát thân, gập tay lên chậm để tập cẳng tay.'],
 'Tibialis Raise':['Cable Dorsiflexion','215XcLEvmf4','raise','Ngồi trước ròng rọc thấp, đai quấn mu bàn chân, kéo mũi chân về phía mình rồi thả chậm.'],
 "Captain's Chair Knee Raise":['Cable Reverse Crunch','b8oUb_6POhQ','core','Nằm ngửa trước ròng rọc thấp, đai cổ chân, cuộn hông lên bằng bụng dưới.'],
 'Glute Kickback Machine':['Cable Glute Kickback','kBClX5iOtfA','hinge','Đai cổ chân, vịn máy, đạp chân ra sau bằng mông; thân không xoay, lưng không ưỡn.']};
for(const [base,[alt,vid,kind,cue]] of Object.entries(V61cable)){alternatives[base]=[alt,'Máy cáp',kind,cue,kind==='core'?'pull':kind];V3ex[alt]=[vid,V3ex[base][1],kind,cue]}
V37avoid.back[1].push('Back Extension');V37swap['Back Extension']='Pallof Press';V37avoid.shoulder[1].push('Machine Shrug');V37swap['Machine Shrug']='Reverse Pec Deck';
Object.assign(V6ex,{'Machine Shrug':'traps','Cable Shrug':'traps','Back Extension':'lowerback glutes hams','Cable Pull-through':'glutes hams lowerback','Cable Wrist Curl':'forearm','Cable Reverse Curl':'forearm biceps','Tibialis Raise':'tibialis','Cable Dorsiflexion':'tibialis',"Captain's Chair Knee Raise":'abs obliques','Cable Reverse Crunch':'abs','Glute Kickback Machine':'glutes hams','Cable Glute Kickback':'glutes hams','Cable Lateral Raise':'delt','Half-kneeling Cable Pulldown':'lats biceps','Single-arm Cable Row':'lats traps biceps','Standing Cable Leg Curl':'hams','Standing Cable Hip Abduction':'glutes','Cable Calf Raise':'calves','Cable Bicep Curl':'biceps forearm','Kneeling Cable Crunch':'abs','Low-to-High Cable Fly':'chest delt','Standing Cable Chest Press':'chest triceps','Cable Chest Fly':'chest','Seated Cable Shoulder Press':'delt triceps','Cable Reverse Fly':'delt traps','Cable Goblet Squat':'quads glutes','Cable Split Squat':'quads glutes','Standing Cable Leg Extension':'quads'});
// Bài bổ sung theo ngày (thêm trước cardio) để mọi nhóm cơ trên mô hình đều có bài trong tuần.
const V61extra={'Ngực & vai':['Machine Shrug'],'Lưng xô':['Back Extension','Cable Wrist Curl'],'Chân & bắp chân':['Back Extension','Tibialis Raise'],'Vai & tay':['Cable Wrist Curl'],'Mông & đùi sau':['Glute Kickback Machine'],'Lưng giữa & vai sau':['Machine Shrug','Cable Wrist Curl'],'Core & cardio':["Captain's Chair Knee Raise",'Back Extension','Tibialis Raise'],'Vai & ngực trên':['Machine Shrug'],'Lưng xô & vai sau':['Back Extension','Cable Wrist Curl'],'Ngực, vai & tay':['Cable Wrist Curl','Machine Shrug'],'Lưng, chân & core':['Back Extension','Tibialis Raise'],'Toàn thân: ngực, lưng, chân':['Back Extension']};
const _v61plan=v3plan;
v3plan=function(){const plan=_v61plan(),bad=new Set(v37prefs().avoid.flatMap(k=>V37avoid[k]?V37avoid[k][1]:[]));
 return plan.map(d=>{const add=(V61extra[d.name]||[]).map(t=>bad.has(t)?V37swap[t]:t).filter(t=>t&&!d.ex.includes(t));if(!add.length)return d;const ex=d.ex.slice(),cardio=ex.pop();return {...d,ex:[...ex,...add,cardio]}})};
// Mô hình 2D: liệt kê bài trong giáo án trước, rồi bài khác cho cùng nhóm cơ.
v6exFor=function(m){const plan=v4plan(),set=new Set();for(const d of plan)for(const e of d.ex)if(v6musclesOf(e).includes(m))set.add(e);for(const e of Object.keys(V6ex))if(set.size<5&&V6ex[e].split(' ').includes(m)&&V3ex[e])set.add(e);return [...set].slice(0,5)};

// ===== V6.2 · Giáo án gọn: 2–3 bài chính + 2–3 bài bổ trợ + cardio 10–20 phút; phục hồi theo giấc ngủ và mức mệt =====
// Bài thay thế (máy cáp) chỉ dùng khi máy bận/thiếu thiết bị, đổi tại chỗ, không cộng thêm vào số bài.
// V7.4: mỗi nhóm cơ được tập ≥ 2 buổi/tuần (lịch từ 2 buổi trở lên). Tên buổi, rồi các bài theo thứ tự ưu tiên:
// người mới lấy 5 bài đầu, người đã quen lấy 6 bài, các bài sau là dự phòng khi phải đổi vì đau khớp.
// Sửa danh sách thì kiểm tra lại v74cover ở mọi số buổi, mục tiêu, trình độ và khai báo đau.
const V74day={
 full:['Toàn thân',['Leg Press','Machine Chest Press','Lat Pulldown','Seated Leg Curl','Standing Calf Raise','Ab Crunch Machine','Hip Abduction Machine']],
 fa:['Toàn thân A',['Leg Press','Machine Chest Press','Lat Pulldown','Seated Leg Curl','Standing Calf Raise','Ab Crunch Machine','Hip Abduction Machine']],
 fb:['Toàn thân B',['Hack Squat Machine','Incline Machine Press','Seated Cable Row','Hip Thrust Machine','Seated Calf Raise','Pallof Press','Hip Abduction Machine']],
 a:['Toàn thân A',['Leg Press','Machine Chest Press','Lat Pulldown','Seated Leg Curl','Ab Crunch Machine','Machine Lateral Raise','Hip Abduction Machine']],
 b:['Toàn thân B',['Seated Cable Row','Shoulder Press Machine','Hip Thrust Machine','Standing Calf Raise','Preacher Curl Machine','Triceps Pushdown','Cable Wrist Curl']],
 c:['Toàn thân C',['Hack Squat Machine','Incline Machine Press','Chest-supported Row Machine','Seated Calf Raise','Pallof Press','Back Extension','Hip Abduction Machine']],
 l1:['Chân, mông & bụng A',['Leg Press','Seated Leg Curl','Hip Thrust Machine','Standing Calf Raise','Ab Crunch Machine','Leg Extension','Hip Abduction Machine']],
 l2:['Chân, mông & bụng B',['Hack Squat Machine','Hip Thrust Machine','Seated Leg Curl','Seated Calf Raise','Pallof Press','Back Extension','Hip Abduction Machine']],
 u1:['Thân trên A',['Machine Chest Press','Lat Pulldown','Shoulder Press Machine','Triceps Pushdown','Preacher Curl Machine','Machine Lateral Raise','Face Pull']],
 u2:['Thân trên B',['Incline Machine Press','Seated Cable Row','Assisted Pull-up Machine','Machine Lateral Raise','Triceps Pushdown','Cable Wrist Curl','Preacher Curl Machine']],
 push:['Ngực, vai & tay sau A',['Machine Chest Press','Shoulder Press Machine','Incline Machine Press','Triceps Pushdown','Machine Lateral Raise','Pec Deck Fly']],
 pull:['Lưng & tay trước A',['Lat Pulldown','Seated Cable Row','Assisted Pull-up Machine','Preacher Curl Machine','Reverse Pec Deck','Cable Wrist Curl']],
 push2:['Ngực, vai & tay sau B',['Incline Machine Press','Machine Chest Press','Shoulder Press Machine','Machine Lateral Raise','Triceps Pushdown','Pec Deck Fly']],
 pull2:['Lưng & tay trước B',['Chest-supported Row Machine','Lat Pulldown','Straight-arm Pulldown','Reverse Pec Deck','Preacher Curl Machine','Machine Shrug','Cable Wrist Curl']]};
// V-Taper: vai và lưng xô được ưu tiên, số lần tập mỗi nhóm cơ vẫn như trên.
const V74v={
 b:['Toàn thân B',['Shoulder Press Machine','Assisted Pull-up Machine','Hip Thrust Machine','Standing Calf Raise','Machine Lateral Raise','Preacher Curl Machine','Triceps Pushdown']],
 u1:['Thân trên A',['Shoulder Press Machine','Lat Pulldown','Incline Machine Press','Machine Lateral Raise','Straight-arm Pulldown','Triceps Pushdown','Preacher Curl Machine']],
 push:['Vai, ngực & tay sau A',['Shoulder Press Machine','Incline Machine Press','Machine Lateral Raise','Triceps Pushdown','Pec Deck Fly','Machine Chest Press']],
 push2:['Vai, ngực & tay sau B',['Incline Machine Press','Shoulder Press Machine','Machine Lateral Raise','Pec Deck Fly','Triceps Pushdown','Machine Chest Press']]};
// 4 buổi bắt đầu bằng chân để người đang theo lịch cũ (buổi 2 là lưng) ít bị trùng nhóm cơ hai ngày liền khi đổi lịch.
const V74week={1:['full'],2:['fa','fb'],3:['a','b','c'],4:['l1','u1','l2','u2'],5:['push','pull','l1','u2','l2'],6:['push','pull','l1','push2','pull2','l2']};
// ---- Phục hồi hôm nay: lưu trên thiết bị, chỉ áp cho ngày đã chọn ----
const V62sleep=[['ok','Ngủ ≥ 7 giờ'],['mid','6–7 giờ'],['low','Dưới 6 giờ']],V62tired=[['fresh','Khỏe'],['some','Hơi mệt / đau cơ'],['very','Rất mệt']];
function v62key(){return 'vitalfit-v62-ready-'+(state.user?.id||'x')}
function v62ready(){try{const r=JSON.parse(localStorage.getItem(v62key())||'null');return r&&r.date===today()?r:null}catch(e){return null}}
function v62level(r=v62ready()){if(!r)return 0;const s=(r.sleep==='low'?2:r.sleep==='mid'?1:0)+(r.tired==='very'?2:r.tired==='some'?1:0);return s>=3?2:s>=1?1:0}
v3plan=function(lv=v62level()){const mode=v3mode(),b=v3body(),begin=state.profile?.training_level!=='experienced',days=trainingDays(),cl=v37needsClearance(),low=begin||cl||b.bmi===null||b.bmi>=30||b.bmi<18.5,fat=mode==='cut'||mode==='v';
 const keys=V74week[days],bad=new Set(v37prefs().avoid.flatMap(k=>V37avoid[k]?V37avoid[k][1]:[]));
 const fix=list=>{const out=[];for(const t of list){const r=bad.has(t)?V37swap[t]:t;if(r&&!out.includes(r))out.push(r)}return out};
 return keys.map((k,i)=>{const [name,list]=(mode==='v'&&V74v[k])||V74day[k];let nm=low&&days>2?2:3,na=3;if(lv===1)na=Math.max(1,na-1);if(lv===2){nm=2;na=1}
  const all=fix(list),main=all.slice(0,nm),acc=all.slice(nm,nm+na);
  let cardioMin=cl?10:mode==='cut'||mode==='v'?(low?15:20):mode==='health'?15:10;if(lv===2)cardioMin=10;else if(lv===1)cardioMin=Math.max(10,cardioMin-5);
  const cardio=b.bmi>=30?'Stationary Bike':V38cardio[(fat?i+1:i%2)%V38cardio.length];
  let sets=cl||low?2:mode==='strength'?4:3;if(lv===1)sets=Math.max(2,sets-1);if(lv===2)sets=2;
  return {name,key:k,main:main.length,acc:acc.length,ex:[...main,...acc,cardio],sets,reps:mode==='strength'&&!low&&!cl?6:mode==='cut'&&!low&&!cl?12:10,cardio:cardioMin,lv}})};
function v62readyHTML(){const r=v62ready()||{},lv=v62level(),msg=['Khối lượng đầy đủ như giáo án.','Đã giảm 1 hiệp mỗi bài, bớt 1 bài bổ trợ, cardio ngắn hơn. Giảm tạ khoảng 10% nếu thấy nặng.','Buổi nhẹ: 2 bài chính × 2 hiệp, 1 bài bổ trợ, cardio 10 phút nhẹ. Giảm tạ 10–20%; nếu chóng mặt hoặc đau bất thường thì nghỉ hẳn hôm nay.'][lv];
 const opt=(name,list,cur)=>`<div class="v62-opts" role="group">${list.map(([v,l])=>`<button type="button" class="${cur===v?'on':''}" data-v62-${name}="${v}">${l}</button>`).join('')}</div>`;
 return `<div class="v62-ready lv${lv}"><div class="v62-ready-h"><b>${I('moon','sm')} Hồi phục hôm nay</b>${r.sleep&&r.tired?`<span>${lv===0?'Sẵn sàng':lv===1?'Giảm nhẹ':'Tập nhẹ'}</span>`:'<span class="muted">Chọn để app chỉnh khối lượng</span>'}</div><small>Đêm qua ngủ</small>${opt('sleep',V62sleep,r.sleep)}<small>Cơ thể hôm nay</small>${opt('tired',V62tired,r.tired)}${r.sleep&&r.tired?`<p class="small">${msg}</p>`:''}</div>`}
document.addEventListener('click',e=>{const s=e.target.closest('[data-v62-sleep],[data-v62-tired]');if(!s)return;const r=v62ready()||{date:today()};if(s.dataset.v62Sleep)r.sleep=s.dataset.v62Sleep;if(s.dataset.v62Tired)r.tired=s.dataset.v62Tired;r.date=today();try{localStorage.setItem(v62key(),JSON.stringify(r))}catch(err){}render()});
// Thẻ "Buổi hôm nay": thêm phần hồi phục, chia danh sách thành Bài chính / Bài bổ trợ / Cardio.
const _v62card=v51card;
v51card=function(){const html=_v62card(),p=v51plan();if(!html||!p)return html;const d=p.day;return v6dom(html,r=>{
 const ol=r.querySelector('.v51-preview');if(ol){const li=[...ol.children];const mk=(t,c)=>{const x=document.createElement('li');x.className='v62-sec';x.innerHTML=`<span>${t}</span><small>${c}</small>`;return x};
  if(li[0])li[0].before(mk('Bài chính',`${d.main} bài · ${v82range(d,0,d.main)}`));if(li[d.main])li[d.main].before(mk('Bài bổ trợ',`${d.acc} bài`));if(li[d.main+d.acc])li[d.main+d.acc].before(mk('Cardio',`${d.cardio} phút`))}
 const pe=r.querySelector('.v51-today-head p');if(pe)pe.textContent=`${d.main} bài chính · ${d.acc} bổ trợ · ${d.cardio?`cardio ${d.cardio} phút`:'không cardio'}`;
 const t=document.createElement('template');t.innerHTML=v62readyHTML();r.querySelector('.v51-preview')?.before(t.content)})};

// ===== V7 · Một link, 4 tab: Hôm nay (gồm Tập luyện) · Ăn uống · Cơ thể (gồm số đo, mục tiêu) · Cửa hàng =====
// Trang chủ cũ (kho vibuff) gộp vào đây: cửa hàng thành tab riêng, PT và phòng tập nằm trong trang Tài khoản.
// Chỉ sắp xếp lại giao diện và đọc/ghi các bảng sẵn có, không đổi bảng Supabase.
const V7={intro:!localStorage.getItem('vitalfit-seen')&&state.authTab==='login',guest:null};
const V7tabs=[['workouts','Hôm nay','dashboard'],['nutrition','Ăn uống','meal'],['progress','Cơ thể','trending'],['shop','Cửa hàng','bag']];
Object.assign(icons,{bag:'<path d="M5 8h14l1 13H4L5 8Z"/><path d="M8.5 8V7a3.5 3.5 0 0 1 7 0v1"/>',minus:'<path d="M5 12h14"/>',pin:'<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/>'});
nav.splice(0,nav.length,...V7tabs);

// ---------- Hôm nay = buổi tập + ăn uống + chuỗi ngày ----------
function v7foodCard(){const t=v4targets(),eat=sumForToday('calories'),p=sumForToday('protein_g');
 const row=(l,v,g,u)=>`<div class="v7-meter"><span>${l}</span><b>${nf(v,0)}${g?` / ${nf(g,0)}`:''} ${u}</b><div class="v4-progress"><div style="width:${g?Math.min(100,v/g*100):0}%"></div></div></div>`;
 return `<section class="card v7-food"><div class="v7-row"><h3>Ăn hôm nay</h3><button type="button" class="btn btn-ghost btn-sm" data-nav="nutrition">${I('plus','sm')} Thêm món</button></div>${row('Calo',eat,t.kcal,'kcal')}${row('Đạm',p,t.protein,'g')}</section>`}
function v7recent(){return v6dom(v6historyCard(),r=>{const c=r.firstElementChild;c.classList.remove('card');c.querySelector('h3')?.remove();const a=c.querySelector('.v6-more [data-nav="workouts"]');if(a){delete a.dataset.nav;a.dataset.v6Open='hist'}})}
function v7installCard(){return v48standalone()||localStorage.getItem(V48hideKey)?'':`<section class="card v7-install"><span>${I('download','sm')} Đặt Vibuff ra màn hình chính</span><div><button type="button" class="btn btn-ghost btn-sm" data-v48-install>Xem cách cài</button><button type="button" class="btn btn-text btn-sm" data-v48-hide>Để sau</button></div></section>`}
// Thẻ buổi tập: nút bắt đầu lên đầu, danh sách bài và phần hồi phục thu gọn bên dưới.
const _v7card=v51card;
v51card=function(){const html=_v7card(),p=v51plan();if(!html||!p)return html;const plan=v4plan(),next=v4nextDay();return v6dom(html,r=>{
 const box=r.querySelector('.v51-today'),head=r.querySelector('.v51-today-head'),cta=box.querySelector('.v51-cta,.v51-allok')||box.querySelector(':scope > p.muted.small:not(.v51-hint)'),ol=r.querySelector('.v51-preview'),ready=r.querySelector('.v62-ready');
 r.querySelector('.v51-week')?.remove();r.querySelector('.v51-hint')?.remove();
 const tag=head.querySelector('.tag');if(tag)tag.textContent=`BUỔI ${p.pd}/${plan.length}${p.pd===next?'':' · ĐÃ ĐỔI'}`;
 const fold=(k,t,node,open)=>{const d=document.createElement('details');d.className='v7-sub';d.dataset.v6Fold=k;if(v6isOpen(k,open))d.open=true;d.innerHTML=`<summary><span>${t}</span>${I('chevronDown','sm v6-caret')}</summary>`;d.append(node);return d};
 const lv=v62level(),rd=v62ready();
 const after=[];if(ready){ready.querySelector('.v62-ready-h')?.remove();after.push(fold('ready',rd?.sleep&&rd?.tired?`Sức hôm nay: <b>${['đủ sức','giảm nhẹ','tập nhẹ'][lv]}</b>`:'Ngủ ít hoặc đang mệt? Giảm nhẹ buổi tập',ready,false))}
 if(ol)after.push(fold('list',`Xem ${p.day.ex.length} bài`,ol,false));
 const sel=document.createElement('label');sel.className='v7-swap';sel.innerHTML=`<span>Đổi buổi</span><select class="select" data-v4-day>${plan.map((d,i)=>`<option value="${i+1}" ${i+1===p.pd?'selected':''}>${esc(d.name)}${i+1===next?' (hôm nay)':''}</option>`).join('')}</select>`;
 if(cta)head.after(cta);box.append(...after);if(plan.length>1)box.append(sel)})};
const _v7workouts=workoutsPage;
workoutsPage=function(){const name=esc((state.profile?.display_name||'bạn').trim().split(' ').pop());return v6dom(_v7workouts(),r=>{
 const tb=r.querySelector('.topbar');if(tb)tb.outerHTML=pageHeader('Hôm nay',`${v4dayLabel(today())} · Chào ${state.profile?.display_name?state.profile.display_name.trim().split(' ').pop():'bạn'}`);
 const card=r.querySelector('.v51-today'),put=(ref,html)=>{const t=document.createElement('template');t.innerHTML=html;ref.after(t.content)};
 if(card){put(card,v73card()+v7foodCard()+v6streakCard()+v7installCard());
  if(!v4setupDone()){const t=document.createElement('template');t.innerHTML=`<div class="v4-onboard">${I('info','sm')}<span><b>Bước đầu tiên:</b> nhập chiều cao, tuổi và cân nặng để app tạo giáo án và mục tiêu ăn uống cho bạn.</span></div>${v31setup()}`;card.before(t.content)}}
 const cov=r.querySelector('.v6-note'),sub=[...r.querySelectorAll('.v6-subhead')].find(x=>x.textContent==='Tùy chọn khác');if(cov&&sub)sub.after(cov);
 if(sub)sub.insertAdjacentHTML('afterend',v6foldHTML('recent','clock','Nhật ký gần đây','Buổi tập, bữa ăn và kỷ lục cá nhân',v7recent(),false));
 })};

// ---------- Cơ thể = tiến độ + số đo + mục tiêu ----------
const _v7progress=progressPage,_v7profile=profilePage;
progressPage=function(){const prof=document.createElement('template');prof.innerHTML=_v7profile();
 const setup=prof.content.querySelector('[data-v6-fold="setup"]'),body=prof.content.querySelector('.v6-prof-body');
 const dates=v6miles(),last=dates[dates.length-1],first=dates[0],now=last?v6valuesAt(last):{},base=first?v6valuesAt(first):{};
 const tiles=[['weight_kg','Cân nặng','kg'],['waist_cm','Vòng eo','cm'],['chest_cm','Vòng ngực','cm']].map(([k,l,u])=>{const v=now[k],d=v!=null&&base[k]!=null&&first!==last?Math.round((v-base[k])*10)/10:null;return `<div class="v6-tile ${v==null?'empty':''}"><small>${l}</small><b>${v==null?'—':nf(v)}<i>${v==null?'':u}</i></b>${d?`<em>${d>0?'+':''}${nf(d)} từ đầu</em>`:''}</div>`}).join('');
 return v6dom(_v7progress(),r=>{
  const tb=r.querySelector('.topbar');if(tb)tb.outerHTML=pageHeader('Cơ thể','Số đo, mục tiêu và tiến độ của bạn.');
  const head=document.createElement('section');head.className='card v7-body';head.innerHTML=`<div class="v7-row"><div><h3>Số đo của bạn</h3><p class="muted small">${last?`Đo lần cuối ${dateNice(last).slice(0,5)}`:'Chưa có số đo nào'}</p></div><button type="button" class="btn btn-primary btn-sm" data-v6-open="measure">${I('plus','sm')} Đo mới</button></div><div class="v6-tiles">${tiles}</div><button type="button" class="v7-goal" data-v7-goal><span>${I('target','sm')} ${esc(v3goal())} · ${trainingDays()} buổi/tuần</span><b>Sửa</b></button>`;
  const hd=r.querySelector('.topbar');hd?hd.after(head):r.prepend(head);
  const measure=r.querySelector('[data-v6-fold="measure"]');if(measure)head.after(measure);
  if(setup)(measure||head).after(setup);
  if(body){const t=document.createElement('template');t.innerHTML=v6foldHTML('compare','body','So sánh theo từng lần đo','Mô hình cơ thể ở từng mốc và mục tiêu','',false);t.content.querySelector('.v6-fold-body').append(body);const ref=r.querySelector('[data-v6-fold="mhist"]');ref?ref.before(t.content):r.append(t.content)}
 })};
function v7goal(){state.page='progress';V6.fold.setup=true;state.mobileMore=false;render();setTimeout(()=>document.querySelector('[data-v6-fold="setup"]')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'}),40)}
document.addEventListener('click',e=>{if(e.target.closest('[data-v7-goal],[data-v4-goto]')){e.preventDefault();e.stopPropagation();v7goal()}},true);

// ---------- Tài khoản (mở từ ảnh đại diện) ----------
profilePage=function(){const p=state.profile||{},item=(attr,ic,t,s)=>`<button type="button" class="v7-item" ${attr}>${I(ic)}<span><b>${t}</b><small>${s}</small></span>${I('chevron','sm')}</button>`;
 return v6dom(_v7profile(),r=>{r.querySelector('.v6-prof')?.remove();r.querySelector('[data-v6-fold="setup"]')?.remove();
 const tb=r.querySelector('.topbar');if(tb)tb.outerHTML=pageHeader('Tài khoản',p.display_name||'Thành viên');
 const t=document.createElement('template');t.innerHTML=`<section class="card v7-menu">${item('data-v7-goal','target','Thông tin và mục tiêu',`${esc(v3goal())} · ${trainingDays()} buổi/tuần`)}${item('data-nav="connect"','users','PT và phòng tập','Tìm người hướng dẫn, chỗ tập hoặc gửi hồ sơ')}${item('data-v48-install','download','Cài app vào điện thoại','Mở từ màn hình chính như app thường')}${state.admin?item('data-nav="coach"','activity','Huấn luyện viên','Thành viên đã chia sẻ tiến độ')+`<a class="v7-item" href="${SITE_DIR}admin.html">${I('bag')}<span><b>Quản lý cửa hàng</b><small>Sản phẩm, đơn hàng, PT, phòng tập</small></span>${I('chevron','sm')}</a>`:''}${item('data-action="logout"','logout','Đăng xuất',esc(state.user?.email||''))}</section>`;
 const hd=r.querySelector('.topbar');hd?hd.after(t.content):r.prepend(t.content)})};

// ---------- Cửa hàng ----------
const V7cartKey='vitalfit-cart',V7cfg=window.VITALFIT_SHOP||{};
const V7s={products:[],gyms:[],trainers:[],status:'idle',cat:'Tất cả',view:'list',order:null,kind:'gymer',cart:(()=>{try{const c=JSON.parse(localStorage.getItem(V7cartKey));return Array.isArray(c)?c:[]}catch(e){return []}})()};
const V7demo=[{id:'d1',name:'Whey Isolate 2lb',category:'Supplement',price:1150000,sale_price:990000,stock:12,description:'25 g đạm mỗi muỗng, vị socola.'},{id:'d2',name:'Găng tay tập tạ',category:'Phụ kiện Gym',price:220000,sale_price:null,stock:30,description:'Đệm lòng bàn tay, quấn cổ tay.'},{id:'d3',name:'Áo tank top Vibuff',category:'Trang phục Gym',price:290000,sale_price:249000,stock:20,description:'Vải thun lạnh, thoáng khí.'},{id:'d4',name:'Bình lắc 700 ml',category:'Shaker, bình nước',price:120000,sale_price:null,stock:0,description:'Có lưới đánh tan bột.'}];
const v7money=v=>(Number(v)||0).toLocaleString('vi-VN')+'đ',v7url=u=>/^https?:\/\//i.test(String(u||'').trim())?String(u).trim():'';
// Ảnh sản phẩm lưu sẵn đường dẫn đầy đủ tới kho trang quản lý; đổi theo tên kho hiện tại để ảnh không vỡ khi đổi tên.
const v7img=u=>v7url(u).replace(/^https:\/\/thethinkerstudio\.github\.io\/(vitalfit|vibuff)\//,(location.hostname==='thethinkerstudio.github.io'?location.origin:'https://thethinkerstudio.github.io')+SITE_DIR);
const v7price=p=>p.sale_price!=null&&p.sale_price<p.price?p.sale_price:p.price,v7max=p=>p.stock==null?99:p.stock;
// Sản phẩm affiliate có affiliate_url: mở thẳng sang sàn, không qua giỏ hàng. Giá 0 = chưa có giá.
// Món affiliate từ mức này trở lên không hiện số tiền, vì giá trên sàn hay đổi.
const V72priceMax=100000;
const v72host=u=>{try{const h=new URL(u).hostname;return /(^|\.)(shopee\.vn|shope\.ee)$/i.test(h)?'Shopee':h.replace(/^www\./,'')}catch(e){return 'trang bán'}};
const v7count=()=>V7s.cart.reduce((s,c)=>s+c.qty,0),v7lines=()=>V7s.cart.map(c=>({...c,p:V7s.products.find(p=>p.id===c.id)})).filter(l=>l.p);
function v7saveCart(){try{localStorage.setItem(V7cartKey,JSON.stringify(V7s.cart))}catch(e){}}
const v7public=()=>state.user?['shop','connect'].includes(state.page):!!V7.guest;
async function v7load(){if(V7s.status==='loading'||V7s.status==='ok')return;
 if(state.mode==='demo'){V7s.products=V7demo;V7s.status='ok';return}
 V7s.status='loading';const get=t=>request(`${BASE}/rest/v1/${t}?select=*&is_active=eq.true&order=sort_order.asc,created_at.desc`,'GET',null,PUBLIC_KEY);
 try{[V7s.products,V7s.gyms,V7s.trainers]=await Promise.all(['shop_products','partner_gyms','partner_trainers'].map(get));V7s.status='ok';V7s.cart=V7s.cart.filter(c=>V7s.products.some(p=>p.id===c.id&&!v7url(p.affiliate_url)));v7saveCart()}
 catch(err){V7s.status='error'}
 if(v7public())render()}
function v7media(url,name){const u=v7img(url);return u?`<img class="v7-img" src="${esc(u)}" alt="${esc(name)}" loading="lazy">`:`<div class="v7-img v7-ph" aria-hidden="true">${I('bag')}</div>`}
function v7wait(){return V7s.status==='error'?`<section class="card v7-empty"><p>Chưa tải được. Kiểm tra mạng rồi thử lại.</p><button type="button" class="btn btn-ghost" data-v7="reload">Thử lại</button></section>`:`<section class="card v7-empty"><p class="muted">Đang tải…</p></section>`}
const v7qty=l=>`<div class="v7-qty"><button type="button" data-v7="qty" data-id="${esc(l.id)}" data-d="-1" aria-label="Bớt">${I('minus','sm')}</button><b>${l.qty}</b><button type="button" data-v7="qty" data-id="${esc(l.id)}" data-d="1" aria-label="Thêm">${I('plus','sm')}</button></div>`;
// Nhóm hàng và thứ tự lấy từ shop-config.js (shopCategories), dùng chung với trang quản lý.
const v72cats=()=>Array.isArray(V7cfg.shopCategories)&&V7cfg.shopCategories.length?V7cfg.shopCategories:['Phụ kiện Gym','Trang phục Gym','Shaker, bình nước','Meal Prep','Supplement','Giày Gym'];
function v7shopList(){if(!V7s.products.length)return `<section class="card v7-empty">${I('bag')}<h3>Cửa hàng sắp mở</h3><p class="muted">Đồ tập và dinh dưỡng sẽ hiện ở đây khi có hàng.</p></section>`;
 const known=v72cats(),of=p=>p.category||'Khác',cats=[...known,...new Set(V7s.products.map(of).filter(c=>!known.includes(c)))];if(V7s.cat!=='Tất cả'&&!cats.includes(V7s.cat))V7s.cat='Tất cả';
 const card=p=>{const aff=v7url(p.affiliate_url),out=!aff&&p.stock!=null&&p.stock<=0,sale=v7price(p)<p.price,line=V7s.cart.find(c=>c.id===p.id);
  return `<article class="card v7-prod">${v7media(p.image_url,p.name)}<h3>${esc(p.name)}</h3>${p.description?`<p class="muted small">${esc(p.description)}</p>`:''}<div class="v7-price">${aff&&(!v7price(p)||v7price(p)>=V72priceMax)?`<small class="muted">Xem giá trên ${esc(v72host(aff))}</small>`:`<b>${aff?'<small>Từ</small> ':''}${v7money(v7price(p))}</b>${sale?`<s>${v7money(p.price)}</s>`:''}`}</div>${aff?`<a class="btn btn-primary full" href="${esc(aff)}" target="_blank" rel="sponsored noopener">Mua trên ${esc(v72host(aff))}</a>`:line&&!out?v7qty(line):`<button type="button" class="btn btn-primary full" data-v7="add" data-id="${esc(p.id)}" ${out?'disabled':''}>${out?'Hết hàng':'Thêm vào giỏ'}</button>`}</article>`};
 const all=V7s.cat==='Tất cả',groups=cats.map(c=>[c,V7s.products.filter(p=>of(p)===c)]).filter(([c,l])=>all?l.length:c===V7s.cat);
 return `${state.mode==='demo'?'<p class="v7-demo">Sản phẩm mẫu, chỉ để xem trước giao diện.</p>':''}<div class="v7-chips">${['Tất cả',...cats].map(c=>`<button type="button" class="${c===V7s.cat?'on':''}" data-v7="cat" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>${groups.map(([c,l])=>`${all?`<h4 class="v6-subhead">${esc(c)}</h4>`:''}${l.length?`<div class="v7-grid">${l.map(card).join('')}</div>`:`<section class="card v7-empty">${I('bag')}<h3>${esc(c)}</h3><p class="muted">Nhóm này sắp có hàng.</p></section>`}`).join('')}<p class="form-note">Một số liên kết có thể là liên kết affiliate: Vibuff nhận hoa hồng nhỏ, giá bạn trả không đổi. Giá Shopee có thể thay đổi, xem giá mới nhất khi bấm mua. <a href="${V52privacy}#affiliate" target="_blank" rel="noopener">Tìm hiểu thêm</a>.</p>`}
function v7totals(){const sub=v7lines().reduce((s,l)=>s+v7price(l.p)*l.qty,0),ship=Number(V7cfg.shippingFee)||0;return `<div class="v7-total"><div><span>Tạm tính</span><b>${v7money(sub)}</b></div><div><span>Giao hàng</span><b>${ship?v7money(ship):'Miễn phí'}</b></div><div class="sum"><span>Tổng</span><b>${v7money(sub+ship)}</b></div></div>`}
function v7bank(code){return V7cfg.bankAccount?`<p class="form-note">Chuyển khoản tới <b>${esc(V7cfg.bankName)}</b>, số tài khoản <b>${esc(V7cfg.bankAccount)}</b>${V7cfg.bankOwner?`, ${esc(V7cfg.bankOwner)}`:''}.${code?` Nội dung: <b>${esc(code)}</b>.`:' Nội dung chuyển khoản là mã đơn, hiện sau khi đặt.'}</p>`:''}
function v7cart(){const ls=v7lines(),back=`<button type="button" class="btn btn-text btn-sm" data-v7="view" data-view="list">← Tiếp tục xem hàng</button>`;
 if(V7s.view==='done'){const o=V7s.order||{};return `<section class="card v7-empty">${I('check')}<h3>Đặt hàng thành công</h3><p>Mã đơn <b>${esc(o.code)}</b>, tổng ${v7money(o.total)}.</p><p class="muted">Vibuff sẽ gọi để xác nhận đơn.${V7cfg.hotline?` Cần gấp thì gọi ${esc(V7cfg.hotline)}.`:''}</p>${o.payment==='bank'?v7bank(o.code):''}<button type="button" class="btn btn-primary" data-v7="view" data-view="list">Về cửa hàng</button></section>`}
 if(!ls.length)return `<section class="card v7-empty"><h3>Giỏ hàng đang trống</h3><button type="button" class="btn btn-ghost" data-v7="view" data-view="list">Xem sản phẩm</button></section>`;
 if(V7s.view==='checkout')return `<button type="button" class="btn btn-text btn-sm" data-v7="view" data-view="cart">← Quay lại giỏ</button><section class="card v7-check"><h3>Thông tin giao hàng</h3><form id="v7-order"><label>Họ tên<input class="input" name="name" required maxlength="120" autocomplete="name" value="${esc(state.mode==='demo'?'':state.profile?.display_name||'')}"></label><label>Số điện thoại<input class="input" name="phone" required minlength="6" maxlength="30" inputmode="tel" autocomplete="tel"></label><label>Địa chỉ giao hàng<textarea class="input" name="address" required minlength="3" maxlength="400" rows="2" autocomplete="street-address"></textarea></label><label>Ghi chú<input class="input" name="note" maxlength="600"></label>${V7cfg.bankAccount?`<div class="v7-seg"><label><input type="radio" name="payment" value="cod" checked><span>Trả khi nhận</span></label><label><input type="radio" name="payment" value="bank"><span>Chuyển khoản</span></label></div>${v7bank()}`:'<p class="form-note">Trả tiền khi nhận hàng.</p>'}${v7totals()}<button class="btn btn-primary full" type="submit">Xác nhận đặt hàng</button></form></section>`;
 return `${back}<section class="card v7-cart">${ls.map(l=>`<div class="v7-line">${v7media(l.p.image_url,l.p.name)}<div><b>${esc(l.p.name)}</b><small>${v7money(v7price(l.p))}</small></div>${v7qty(l)}</div>`).join('')}${v7totals()}<button type="button" class="btn btn-primary full" data-v7="view" data-view="checkout">Đặt hàng</button></section>`}
function v7shopPage(){v7load();const c=v7count(),btn=V7s.view==='list'?`<button type="button" class="btn btn-ghost btn-sm v7-cartbtn" data-v7="view" data-view="cart">${I('bag','sm')} Giỏ hàng${c?` <b>${c}</b>`:''}</button>`:'';
 return `${pageHeader('Cửa hàng','Đồ tập và dinh dưỡng.',btn)}${V7s.status!=='ok'?v7wait():V7s.view==='list'?v7shopList():v7cart()}`}

// ---------- PT và phòng tập ----------
function v7connectPage(){v7load();const min=Number(V7cfg.ptMinYears)||0,k=V7s.kind,pt=k==='pt',kinds=[['gymer','Tôi tìm PT'],['pt','Tôi là PT'],['gym','Phòng tập']];
 const link=(u,t)=>v7url(u)?`<a class="btn btn-ghost btn-sm" href="${esc(v7url(u))}" target="_blank" rel="noopener">${t}</a>`:'';
 const pts=V7s.trainers.length?`<h4 class="v6-subhead">Huấn luyện viên</h4><div class="v7-grid">${V7s.trainers.map(t=>`<article class="card v7-prod">${v7url(t.image_url)?v7media(t.image_url,t.name):''}<h3>${esc(t.name)}</h3><p class="small">${esc(t.specialty||'')}</p><p class="muted small">${[t.experience_years?`${t.experience_years} năm kinh nghiệm`:'',(V7s.gyms.find(g=>g.id===t.gym_id)||{}).name].filter(Boolean).map(esc).join(' · ')}</p>${t.bio?`<p class="muted small">${esc(t.bio)}</p>`:''}${link(t.contact_url,'Liên hệ')||`<button type="button" class="btn btn-ghost btn-sm" data-v7="pt" data-name="${esc(t.name)}">Đăng ký tập</button>`}</article>`).join('')}</div>`:'';
 const gyms=V7s.gyms.length?`<h4 class="v6-subhead">Phòng tập liên kết</h4><input class="input v7-gymq" type="search" placeholder="Tìm theo khu vực, tên phòng tập" aria-label="Tìm phòng tập" data-v7-gymq><div class="v7-grid">${V7s.gyms.map(g=>`<article class="card v7-prod" data-v7-gym="${esc(v53norm([g.name,g.area,g.address].join(' ')))}">${v7url(g.image_url)?v7media(g.image_url,g.name):''}<h3>${esc(g.name)}</h3><p class="muted small">${[g.address,g.area].filter(Boolean).map(esc).join(', ')}</p>${g.perks?`<p class="small">${esc(g.perks)}</p>`:''}${g.phone?`<a class="btn btn-ghost btn-sm" href="tel:${esc(g.phone.replace(/\s/g,''))}">Gọi ${esc(g.phone)}</a>`:''}${link(g.map_url,'Chỉ đường')}</article>`).join('')}</div>`:'';
 const f=(l,a)=>`<label>${l}<input class="input" ${a}></label>`;
 return `${pageHeader('PT và phòng tập','Để lại thông tin, Vibuff sẽ liên hệ lại.')}${pts}${gyms}<section class="card v7-check"><div class="v7-chips">${kinds.map(([v,l])=>`<button type="button" class="${v===k?'on':''}" data-v7="kind" data-kind="${v}">${l}</button>`).join('')}</div><form id="v7-join">${f(k==='gym'?'Tên phòng tập':'Họ tên','name="name" required maxlength="120"')}${f('Số điện thoại hoặc Zalo','name="phone" required minlength="6" maxlength="30" inputmode="tel"')}${f('Khu vực','name="area" maxlength="120" placeholder="VD: Quận 7, TP.HCM"')}${pt?`<p class="form-note">Tiêu chuẩn: ${min?`từ ${min} năm kinh nghiệm`:'không yêu cầu số năm'}${V7cfg.ptRequireCertificate?', có chứng chỉ huấn luyện':''}.</p>${f('Chuyên môn','name="specialty" maxlength="120" placeholder="VD: Tăng cơ, giảm mỡ"')}${f('Số năm kinh nghiệm',`name="experience_years" type="number" min="0" max="60" ${min?'required':''}`)}${f('Chứng chỉ',`name="certificate" maxlength="300" ${V7cfg.ptRequireCertificate?'required':''}`)}${f('Link liên hệ','name="contact_url" type="url" maxlength="300" placeholder="https://"')}`:''}<label>Lời nhắn<textarea class="input" name="message" maxlength="1000" rows="3">${esc(V7s.msg||'')}</textarea></label><button class="btn btn-primary full" type="submit">Gửi</button></form></section>`}
document.addEventListener('click',e=>{const b=e.target.closest('[data-v7]');if(!b)return;const a=b.dataset.v7,id=b.dataset.id,p=V7s.products.find(x=>x.id===id),line=V7s.cart.find(c=>c.id===id);
 if(a==='add'&&p&&!v7url(p.affiliate_url)){if(!line)V7s.cart.push({id,qty:1});v7saveCart();render();toast(`Đã thêm ${p.name} vào giỏ.`)}
 else if(a==='qty'&&p&&line){const q=line.qty+Number(b.dataset.d);if(q>v7max(p)){toast(`Chỉ còn ${v7max(p)} sản phẩm.`,true);return}line.qty=q;if(q<1)V7s.cart=V7s.cart.filter(c=>c!==line);v7saveCart();render()}
 else if(a==='cat'){V7s.cat=b.dataset.cat;render()}
 else if(a==='view'){V7s.view=b.dataset.view;render();window.scrollTo(0,0)}
 else if(a==='kind'){V7s.kind=b.dataset.kind;V7s.msg='';render()}
 else if(a==='pt'){V7s.kind='gymer';V7s.msg=`Mình muốn đăng ký tập với PT ${b.dataset.name}.`;render();document.getElementById('v7-join')?.scrollIntoView({block:'center'})}
 else if(a==='reload'){V7s.status='idle';render()}
 else if(a==='guest'){V7.guest=b.dataset.page||null;V7s.view='list';render();window.scrollTo(0,0)}
 else if(a==='auth'){V7.guest=null;V7.intro=false;state.authTab=b.dataset.tab;render();window.scrollTo(0,0)}
 else if(a==='intro'){V7.guest=null;V7.intro=true;state.authTab='login';render();window.scrollTo(0,0)}});
document.addEventListener('submit',async e=>{const f=e.target;if(!['v7-order','v7-join'].includes(f.id))return;e.preventDefault();e.stopImmediatePropagation();const d=values(f),btn=f.querySelector('[type=submit]');
 if(state.mode==='demo'){toast('Đang ở chế độ demo nên không gửi đi.',true);return}busyOn(btn,true);
 try{if(f.id==='v7-order'){const r=await request(`${BASE}/rest/v1/rpc/place_shop_order`,'POST',{p_name:d.name.trim(),p_phone:d.phone.trim(),p_address:d.address.trim(),p_note:d.note||'',p_payment:d.payment||'cod',p_items:V7s.cart.map(c=>({id:c.id,qty:c.qty}))},PUBLIC_KEY);
   V7s.order={code:r.code,total:r.total+(Number(V7cfg.shippingFee)||0),payment:d.payment||'cod'};V7s.cart=[];v7saveCart();V7s.view='done';V7s.status='idle';render();window.scrollTo(0,0)}
  else{const t=v=>(v||'').trim()||null,row={kind:V7s.kind,name:d.name.trim(),phone:d.phone.trim(),area:t(d.area),message:t(d.message)};if(V7s.kind==='pt')Object.assign(row,{specialty:t(d.specialty),experience_years:n(d.experience_years),certificate:t(d.certificate),contact_url:t(d.contact_url)});
   await request(`${BASE}/rest/v1/partner_requests`,'POST',row,PUBLIC_KEY,'return=minimal');V7s.msg='';render();toast('Đã gửi. Vibuff sẽ liên hệ với bạn sớm.')}}
 catch(err){toast(errMsg(err),true);busyOn(btn,false)}},true);

document.addEventListener('input',e=>{if(!e.target.matches?.('[data-v7-gymq]'))return;const q=v53norm(e.target.value.trim());document.querySelectorAll('[data-v7-gym]').forEach(x=>x.hidden=!x.dataset.v7Gym.includes(q))});

// ---------- Khung trang: 4 tab, ảnh đại diện mở Tài khoản, bỏ dải bpm trang trí ----------
const _v7getPage=getPage;
getPage=function(){return state.page==='shop'?v7shopPage():state.page==='connect'?v7connectPage():_v7getPage()};
const v7badge=()=>v7count()?`<i class="v7-badge">${v7count()}</i>`:'';
const _v7layout=pageLayout;
pageLayout=function(){return v6dom(_v7layout(),r=>{
 r.querySelectorAll('.v43-pulse').forEach(x=>{if(state.page==='workouts')x.querySelector('span')?.remove();else x.remove()});
 const nm=(state.profile?.display_name||'V').trim(),bn=r.querySelector('.bottom-nav');
 if(bn)bn.innerHTML=V7tabs.map(([k,l,ic])=>`<button data-nav="${k}" class="${k===state.page?'active':''}" ${k===state.page?'aria-current="page"':''}>${I(ic)}<span>${l}</span>${k==='shop'?v7badge():''}</button>`).join('');
 const brand=r.querySelector('.mobile-brand');brand?.parentElement.insertAdjacentHTML('beforeend',`<button type="button" class="v7-ava ${state.page==='profile'?'on':''}" data-nav="profile" aria-label="Tài khoản">${esc(nm.charAt(0).toUpperCase())}</button>`);
 const su=r.querySelector('.side-user > div:nth-child(2)');if(su){su.dataset.nav='profile';su.style.cursor='pointer'}
 r.querySelector('.sidebar nav [data-v48-install]')?.insertAdjacentHTML('beforebegin',`<button class="nav-item ${state.page==='connect'?'active':''}" data-nav="connect">${I('users')}<span>PT và phòng tập</span></button><button class="nav-item ${state.page==='profile'?'active':''}" data-nav="profile">${I('user')}<span>Tài khoản</span></button>`)})};

// ---------- Chưa đăng nhập: một màn hình giới thiệu, xem cửa hàng không cần tài khoản ----------
function v7introPage(){return `<div class="v7-pub"><header class="v7-pubtop"><div class="brand"><span class="brand-mark">${I('activity')}</span><span>VI<span class="brand-strong">BUFF</span></span></div><button type="button" class="btn btn-text btn-sm" data-v7="auth" data-tab="login">Đăng nhập</button></header><main class="v7-hero"><h1>Tập đúng.<br><em>Sống khỏe.</em></h1><p>Giáo án theo mục tiêu, nhật ký ăn uống món Việt và số đo cơ thể. Miễn phí.</p><div class="v7-cta"><button type="button" class="btn btn-primary" data-v7="auth" data-tab="signup">Tạo tài khoản miễn phí</button><button type="button" class="btn btn-ghost" data-v7="auth" data-tab="login">Tôi đã có tài khoản</button></div><ul class="v7-feats"><li>${I('dumbbell','sm')} Dẫn từng bài, từng hiệp, tự đếm giờ nghỉ</li><li>${I('meal','sm')} Chạm món đã ăn để cộng calo và đạm</li><li>${I('trending','sm')} Mốc số đo cho từng tháng</li></ul><nav class="v7-pubnav"><button type="button" data-v7="guest" data-page="shop">${I('bag','sm')} Cửa hàng</button><button type="button" data-v7="guest" data-page="connect">${I('users','sm')} PT và phòng tập</button></nav></main>${V52legal}<p class="v7-down" aria-hidden="true">Cuộn xuống để xem thêm ${I('chevronDown','sm')}</p></div>${v42story().replace('Nhịp của bạn lúc này:','Nhịp cuộn của bạn:').replace('data-v42-top','data-v7="auth" data-tab="signup"').replace('Đăng nhập hoặc tạo tài khoản','Tạo tài khoản miễn phí')}`}
function v7guestPage(){return `<div class="v7-pub v7-guest"><header class="v7-pubtop"><button type="button" class="btn btn-text btn-sm" data-v7="intro">← Vibuff</button><button type="button" class="btn btn-ghost btn-sm" data-v7="auth" data-tab="login">Đăng nhập</button></header>${V7.guest==='connect'?v7connectPage():v7shopPage()}</div>`}
const _v7auth=renderAuth;
renderAuth=function(){if(V7.guest)return v7guestPage();if(V7.intro&&state.authTab==='login')return v7introPage();
 return v6dom(_v7auth(),r=>{r.querySelectorAll('.sc-story,.v42-hero-bpm').forEach(x=>x.remove());if(!r.querySelector('.v52-legal'))r.querySelector('.auth-card')?.insertAdjacentHTML('beforeend',V52legal);
  r.querySelector('.auth-card')?.insertAdjacentHTML('afterbegin','<button type="button" class="btn btn-text btn-sm v7-back" data-v7="intro">← Giới thiệu Vibuff</button>')})};
const _v7render=render;
render=function(){
 if(state.user){V7.guest=null;if(state.mode==='live'){try{localStorage.setItem('vitalfit-seen','1')}catch(e){}V7.intro=false}
  if(state.page==='dashboard'||state.page==='wellness'){state.page='workouts';V3.day=today();const s=v51load();state.programDay=s&&!s.home&&s.phase!=='done'?s.pd:v4nextDay()}}
 _v7render();
 const t=state.user?{workouts:'Hôm nay',nutrition:'Ăn uống',progress:'Cơ thể',shop:'Cửa hàng',connect:'PT và phòng tập',profile:'Tài khoản',coach:'Huấn luyện viên'}[state.page]:V7.guest==='shop'?'Cửa hàng':V7.guest==='connect'?'PT và phòng tập':'Tập đúng, sống khỏe';document.title=`${t} · Vibuff`};
document.addEventListener('click',e=>{const t=e.target.closest('[data-nav]');if(!t)return;if(t.dataset.nav==='shop')V7s.view='list';if(t.dataset.nav==='workouts'){const s=v51load();if(s&&!s.home&&s.phase!=='done')state.programDay=s.pd}},true);
// Liên kết từ trang chủ cũ: #cua-hang, #pt, #phong-tap, #cong-dong mở đúng phần tương ứng.
const V7hash={'#cua-hang':'shop','#pt':'connect','#phong-tap':'connect','#cong-dong':'connect'}[location.hash];
if(V7hash){V7.guest=V7hash;V7.deep=V7hash;history.replaceState(null,'',location.pathname+location.search)}

// ===== V7.1 · Phản hồi khi bấm, Tài khoản gọn hơn, ghi nhận hợp tác affiliate =====
// ---------- Hiệu ứng ----------
// Gợn sáng vẽ ở lớp phủ ngoài #app nên không mất khi trang vẽ lại ngay sau cú bấm. Tôn trọng cài đặt giảm chuyển động.
const V71={calm:matchMedia('(prefers-reduced-motion: reduce)'),page:null,step:'',cart:0};
const V71hit='button,.btn,.v7-item,summary,.v7-seg label,.switch';
document.addEventListener('click',e=>{if(V71.calm.matches)return;const el=e.target.closest?.(V71hit);if(!el||el.disabled)return;const r=el.getBoundingClientRect();if(!r.width||r.height>220)return;
 const kb=!e.clientX&&!e.clientY,x=kb?r.width/2:e.clientX-r.left,y=kb?r.height/2:e.clientY-r.top,d=2*Math.hypot(Math.max(x,r.width-x),Math.max(y,r.height-y));
 const box=document.createElement('span');box.className='v71-rip';box.setAttribute('aria-hidden','true');box.style.cssText=`left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
 const dot=document.createElement('i');dot.style.cssText=`left:${x-d/2}px;top:${y-d/2}px;width:${d}px;height:${d}px`;if(el.matches('.btn-primary,.on,.v51-go'))dot.className='dark';
 box.append(dot);document.body.append(box);setTimeout(()=>box.remove(),520)},true);
// Mục thu gọn: nội dung trượt xuống khi chính người dùng mở, không chạy lại mỗi lần trang vẽ lại.
document.addEventListener('click',e=>{const s=e.target.closest?.('summary');if(!s)return;const d=s.parentElement;if(!d.open)[...d.children].forEach(c=>{if(c!==s){c.classList.add('v71-drop');setTimeout(()=>c.classList.remove('v71-drop'),350)}})});
const _v71render=render;
render=function(){const same=V71.page===state.page;_v71render();V71.page=state.user?state.page:null;
 if(state.user&&!same)document.querySelector('.bottom-nav .active .icon')?.classList.add('v71-pop');
 const c=v7count();if(c!==V71.cart){if(c>V71.cart)document.querySelectorAll('.v7-badge,.v7-cartbtn b').forEach(b=>b.classList.add('v71-pop'));V71.cart=c}};
V71.cart=v7count();
// Màn hình tập: chuyển bài / nghỉ / tổng kết thì trượt nhẹ; bấm +/− chỉ có gợn sáng để thao tác nhanh.
const _v71draw=v51draw;
v51draw=function(){_v71draw();const s=V51.s,k=V51.open&&s?`${s.phase}|${s.i}`:'';if(k&&k!==V71.step)document.querySelector('#v51-root .v51-body')?.classList.add('v71-in');V71.step=k};

// ---------- Tài khoản: bỏ mục trùng, còn một danh sách và một mục dữ liệu ----------
const _v71profile=profilePage;
profilePage=function(){return v6dom(_v71profile(),r=>{
 const menu=r.querySelector('.v7-menu'),priv=r.querySelector('[data-v6-fold="privacy"]'),data=r.querySelector('[data-v6-fold="danger"]'),out=menu?.querySelector('[data-action="logout"]'),sw=priv?.querySelector('#coach-share'),reset=priv?.querySelector('[data-action="reset-demo"]');
 if(!menu||!data)return;
 if(v48standalone())menu.querySelector('[data-v48-install]')?.remove();
 if(sw){const row=document.createElement('label');row.className='v7-item v71-share';row.innerHTML=`${I('shield')}<span><b>Cho huấn luyện viên xem tiến độ</b><small>Chỉ xem số đo và buổi tập, không xem ăn uống</small></span>`;row.append(sw);menu.append(row)}
 if(reset)data.querySelector('.v47-row')?.append(reset);priv?.remove();
 const t=data.querySelector('.v6-fold-t');if(t)t.innerHTML='<b>Dữ liệu và riêng tư</b><small>Tải về, xóa dữ liệu, xóa tài khoản, chính sách</small>';
 if(out){const box=document.createElement('section');box.className='card v7-menu';box.append(out);data.after(box)}})};
// Cơ thể: hai mục nhập liệu đã có nút "Đo mới" và "Sửa" ở thẻ đầu, nên chỉ hiện khi đang mở.
const _v71progress=progressPage;
progressPage=function(){return v6dom(_v71progress(),r=>{r.querySelector('[data-v6-fold="measure"]')?.classList.add('v71-lazy');if(v4setupDone())r.querySelector('[data-v6-fold="setup"]')?.classList.add('v71-lazy')})};

// ---------- Cửa hàng: nhận hợp tác affiliate ----------
// Bấm một lần là mở thư soạn sẵn: điện thoại mở app mail (Gmail nếu là app mặc định), máy tính mở Gmail trên web vì mailto thường không phản hồi.
// Địa chỉ lấy từ contactEmail trong shop-config.js của trang quản lý. Chưa có địa chỉ thì vẫn dùng form liên hệ.
const V71mail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(V7cfg.contactEmail||'').trim())?String(V7cfg.contactEmail).trim():'';
function v71mailHref(){const q=encodeURIComponent,su=q('Đề nghị hợp tác affiliate với Vibuff'),body=q('Chào Vibuff,\n\nTên nhãn hàng / shop:\nSản phẩm hoặc dịch vụ:\nLink sản phẩm:\nMức hoa hồng:\nSố điện thoại / Zalo:\n');
 return v48os()==='desktop'?`https://mail.google.com/mail/?view=cm&fs=1&to=${q(V71mail)}&su=${su}&body=${body}`:`mailto:${V71mail}?subject=${su}&body=${body}`}
function v71affiliate(){return `<section class="card v71-aff"><h3>Vibuff nhận hợp tác affiliate</h3><p class="muted">Bạn có đồ tập, thực phẩm bổ sung hoặc dịch vụ cho người tập? Gửi thông tin để được giới thiệu tại đây.</p>${V71mail?`<a class="btn btn-primary" href="${esc(v71mailHref())}" ${v48os()==='desktop'?'target="_blank" rel="noopener"':''}>${I('mail','sm')} Gửi email hợp tác</a><button type="button" class="v71-copy" data-v71-copy>${esc(V71mail)} <b>Sao chép</b></button>`:'<button type="button" class="btn btn-ghost" data-v71-aff>Gửi đề nghị hợp tác</button>'}</section>`}
icons.mail='<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>';
document.addEventListener('click',async e=>{if(!e.target.closest('[data-v71-copy]'))return;try{await navigator.clipboard.writeText(V71mail);toast('Đã sao chép địa chỉ email.')}catch(err){toast(V71mail)}});
const _v71shop=v7shopPage;
v7shopPage=function(){const h=_v71shop();return V7s.view==='list'&&V7s.status!=='loading'?h+v71affiliate():h};
document.addEventListener('click',e=>{if(!e.target.closest('[data-v71-aff]'))return;V7s.kind='gymer';V7s.msg='[Hợp tác affiliate] Nhãn hàng / sản phẩm: ';if(state.user)state.page='connect';else V7.guest='connect';render();window.scrollTo(0,0);
 const f=document.getElementById('v7-join');f?.scrollIntoView({block:'center'});f?.elements.name.focus({preventScroll:true})});

// ===== V7.3 · Tập nhanh tại nhà: 20–30 phút, không dụng cụ, chạy theo đồng hồ =====
// Dùng chung màn hình và cách lưu của luồng tập V5.1 (V51.s, có thêm cờ home). Mỗi động tác lưu một dòng workout_entries
// với program_day trống, nên vẫn tính chuỗi ngày nhưng không làm lệch thứ tự buổi ở phòng tập.
const V73note='Tập tại nhà',V73={pick:null,beep:'',audio:null,lock:null,rescuing:false,muteKey:'vitalfit-v73-mute',typeKey:'vitalfit-v73-type'};
// [tên, nhóm cơ hiển thị, cơ trên mô hình 2D, video YouTube, cách làm, bản nhẹ hơn, chỗ đau nên tránh, đổi bên giữa giờ]
const V73mv={
 squat:['Squat không tạ (Air Squat)','Đùi & mông','quads glutes','ZLJBfYF_oO0','Chân rộng bằng vai, đẩy hông ra sau rồi ngồi xuống, gối cùng hướng mũi chân, lưng thẳng.',null,'knee'],
 wall:['Ngồi tựa tường (Wall Sit)','Đùi & mông','quads glutes','JaZNYM3zAP0','Tựa lưng vào tường, hạ tới khi đùi gần song song sàn và giữ yên. Mỏi thì đứng cao hơn một chút.',null,'knee'],
 lunge:['Chùng chân ra sau (Reverse Lunge)','Đùi & mông','quads glutes hams','WZ7Vm7zeQh8','Bước một chân ra sau, hạ gối gần chạm sàn rồi đẩy về, đổi chân liên tục. Chưa vững thì vịn tường.',null,'knee'],
 bridge:['Nâng mông (Glute Bridge)','Mông & đùi sau','glutes hams','KI6fjDqGZh4','Nằm ngửa, co gối, siết mông nâng hông tới khi vai, hông, gối thẳng hàng. Không ưỡn lưng.',null,''],
 bridge1:['Nâng mông một chân (Single-leg Glute Bridge)','Mông & đùi sau','glutes hams','3NXv0Nany-Q','Như nâng mông nhưng duỗi một chân lên. Giữ hai bên hông ngang nhau.','bridge','',1],
 sideleg:['Nằm nghiêng nâng chân (Side-lying Leg Raise)','Mông','glutes','HePuOF1v9-0','Nằm nghiêng, chân trên thẳng, nâng chậm bằng cơ mông rồi hạ có kiểm soát.',null,'',1],
 calf:['Nhón gót (Calf Raise)','Bắp chân','calves','Wh8EXjjr6JU','Đứng thẳng, nhón cao hết mức, giữ 1 giây rồi hạ chậm. Vịn tường nếu cần.',null,''],
 push:['Hít đất (Push-up)','Ngực & tay sau','chest triceps delt','WDIpL0pjun0','Tay rộng hơn vai, người thẳng từ đầu tới gót, hạ ngực gần sàn rồi đẩy lên.','kneepush','shoulder'],
 kneepush:['Hít đất chống gối (Knee Push-up)','Ngực & tay sau','chest triceps delt','6DFAEphpiE0','Chống gối, giữ thẳng từ đầu tới gối, hạ ngực gần sàn rồi đẩy lên. Lót khăn dưới gối.',null,'shoulder'],
 close:['Hít đất tay hẹp (Close-grip Push-up)','Tay sau & ngực','triceps chest','0LZF3OY87uU','Hai tay đặt ngay dưới vai, khuỷu tay ép sát người khi hạ. Nặng quá thì chống gối.','wallpush','shoulder'],
 wallpush:['Hít đất với tường (Wall Push-up)','Ngực & tay sau','chest triceps','ZUuYbRgcHmg','Đứng cách tường một sải tay, giữ người thẳng, hạ ngực về phía tường rồi đẩy ra.',null,'shoulder'],
 pike:['Hít đất chữ V (Pike Push-up)','Vai','delt triceps','XckEEwa1BPI','Đẩy hông cao thành chữ V ngược, hạ đỉnh đầu về phía sàn rồi đẩy lên bằng vai.','tap','shoulder'],
 tap:['Chống tay chạm vai (Shoulder Tap)','Vai & core','delt abs obliques','sNmFn1qmT28','Chống tay thẳng, chạm tay vào vai đối diện, hông không lắc. Mỏi thì chống gối.',null,'shoulder'],
 superman:['Siêu nhân (Superman)','Lưng dưới & mông','lowerback glutes','z6PJMT2y8GQ','Nằm sấp, nâng nhẹ tay và chân cùng lúc, giữ 2 giây rồi hạ. Mắt nhìn xuống sàn.',null,'back'],
 angel:['Nằm sấp quét tay (Reverse Snow Angel)','Lưng & cầu vai','traps delt lats','c_jnImihj9s','Nằm sấp, nâng ngực nhẹ, quét tay thẳng từ hông lên quá đầu rồi về, tay không chạm sàn.',null,'shoulder'],
 birddog:['Duỗi tay chân đối bên (Bird Dog)','Lưng dưới & core','lowerback glutes abs','Y_NGGmPH8zA','Chống tay và gối, duỗi tay và chân đối bên cho thẳng, giữ 2 giây rồi đổi bên. Lưng phẳng.',null,''],
 deadbug:['Nằm ngửa hạ tay chân (Dead Bug)','Core','abs','bxn9FBrt4-A','Ép lưng dưới sát sàn, hạ tay và chân đối bên thật chậm rồi đổi bên.',null,''],
 plank:['Plank khuỷu tay (Forearm Plank)','Core','abs obliques','mH5Sfb_KTGg','Khuỷu tay dưới vai, siết bụng và mông, người thẳng một đường, thở đều. Mỏi thì hạ gối.',null,'shoulder'],
 sideplank:['Plank nghiêng (Side Plank)','Core','obliques abs','44ND4bOB-T0','Khuỷu tay ngay dưới vai, nâng hông thẳng người. Mỏi thì co gối chống sàn.',null,'shoulder',1],
 crunch:['Gập bụng (Crunch)','Core','abs','M6yAoJJQvGY','Co gối, cuộn vai khỏi sàn bằng cơ bụng, thở ra khi lên. Không kéo cổ.',null,'back'],
 bike:['Gập bụng đạp xe (Bicycle Crunch)','Core','obliques abs','VaL7XWK3MVE','Xoay vai về phía gối đối diện, chân còn lại duỗi ra, làm chậm và đều.','crunch','back'],
 legraise:['Nằm nâng chân (Lying Leg Raise)','Core','abs','SuIxXbKnwx4','Ép lưng dưới xuống sàn, nâng hai chân rồi hạ chậm. Lưng bắt đầu cong thì dừng lại ở đó.','deadbug','back'],
 climber:['Leo núi (Mountain Climber)','Core & đùi','abs quads delt','gW-q50V6Z_0','Chống tay thẳng, kéo gối về ngực luân phiên, hông thấp. Có thể bước chậm thay vì chạy.',null,'shoulder'],
 jack:['Bật dang tay chân (Jumping Jack)','Đốt mỡ toàn thân','calves delt quads','Q4QnlZs9PqI','Bật dang chân, vung tay qua đầu rồi khép lại. Tiếp đất nhẹ bằng mũi chân.','stepjack','knee'],
 stepjack:['Bước dang tay chân (Step Jack)','Đốt mỡ toàn thân','calves delt quads','QlTvs93astY','Bước từng chân sang ngang, vung tay qua đầu. Không bật nhảy nên không gây ồn.',null,''],
 knees:['Chạy nâng cao gối (High Knees)','Đốt mỡ & đùi','quads calves abs','WofWmk-4qU4','Chạy tại chỗ, gối cao ngang hông, đánh tay theo nhịp.','march','knee'],
 march:['Đi bộ nâng gối (High Knee March)','Đốt mỡ & đùi','quads abs','-aQbL65YHR0','Bước tại chỗ, nâng gối cao ngang hông, siết bụng, đánh tay mạnh.',null,''],
 burpee:['Burpee','Đốt mỡ toàn thân','quads chest abs','XuRtKqvt8Ns','Ngồi xuống chống tay, bật chân ra sau, thu về rồi bật nhảy. Giữ bụng siết.','stepburpee','knee shoulder'],
 stepburpee:['Burpee không nhảy (Step-back Burpee)','Đốt mỡ toàn thân','quads chest abs','iUL2tndomms','Chống tay, bước từng chân ra sau, bước về rồi đứng thẳng vươn tay lên. Không bật nhảy.',null,'knee shoulder']};
for(const m of Object.values(V73mv)){V3ex[m[0]]=[m[3],m[1],'core',m[4]];V6ex[m[0].replace(/\s*\(.*\)$/,'')]=m[2]}
// 5 động tác đầu dùng cho 20 phút, đủ 6 cho 30 phút. Xếp xen kẽ để nhóm cơ vừa tập được nghỉ.
const V73types={full:['Toàn thân',['squat','push','lunge','superman','climber','plank']],fat:['Đốt mỡ',['jack','squat','climber','burpee','bike','knees']],upper:['Thân trên',['push','angel','pike','superman','close','tap']],lower:['Chân & mông',['squat','bridge1','lunge','calf','wall','sideleg']],core:['Bụng',['plank','bike','birddog','legraise','sideplank','climber']]};
const V73spare=['bridge','birddog','deadbug','march','sideleg','calf','stepjack'];
const V73warm=[['Bước tại chỗ, đánh tay','Bước nhanh dần để người ấm lên.','u1gmWFvEluM'],['Xoay vai và vung tay','Xoay vai ra sau, rồi vung tay ngang ngực.','4TJv9YmECjc'],['Xoay hông','Chống tay vào hông, xoay tròn chậm, đổi chiều giữa giờ.','altA7815AGs'],['Gập gối nhẹ rồi vươn tay','Nhún gối nông, đứng lên vươn hai tay qua đầu.','aE45WVXLgtQ']];
const V73cool=[['Giãn đùi trước','Đứng vịn tường, kéo gót về mông, đổi bên giữa giờ.','Jb6JEEUGbDY'],['Giãn đùi sau','Ngồi duỗi chân, gập người từ hông, không nảy.','fsoVjHgdrn4'],['Giãn ngực và vai','Đan tay sau lưng, mở ngực, hạ vai.','UdU4XnU855Q'],['Tư thế em bé','Quỳ gối, ngồi về gót, vươn tay ra trước và thở chậm.','8MGZRJjVDM4']];
for(const [l,list] of [['Khởi động',V73warm],['Giãn cơ',V73cool]])for(const x of list)V3ex[x[0]]=[x[2],l,'core',x[1]];
const V73mins=m=>Number(m)===30?{n:6,rounds:4}:{n:5,rounds:3};
// Mới tập, có yếu tố nguy cơ, BMI ≥ 30 hoặc hôm nay mệt: 30 giây tập / 30 giây nghỉ và dùng bản nhẹ, không bật nhảy.
function v73lite(){return state.profile?.training_level!=='experienced'||v37needsClearance()||v3body().bmi>=30||v62level()>0}
function v73keys(type,count){const lite=v73lite(),avoid=v37prefs().avoid,bad=k=>avoid.some(a=>V73mv[k][6].split(' ').includes(a)),out=[];
 for(const k of [...V73types[type][1],...V73spare]){const easy=V73mv[k][5],use=lite&&easy||bad(k)&&easy?easy:k;if(out.length<count&&!bad(use)&&!out.includes(use))out.push(use)}return out}
function v73plan(p){const {n:count,rounds}=V73mins(p.mins),lite=v73lite();return {keys:v73keys(p.type,count),rounds,work:lite?30:40,rest:lite?30:20,lite}}
function v73steps(pl){const s=[{t:'ready',sec:10}];V73warm.forEach((x,i)=>s.push({t:'warm',sec:30,k:i}));s.push({t:'rest',sec:15,i:0,r:1});
 for(let r=1;r<=pl.rounds;r++)pl.keys.forEach((_,i)=>{s.push({t:'work',sec:pl.work,i,r});const last=i===pl.keys.length-1;if(!(last&&r===pl.rounds))s.push({t:'rest',sec:last?60:pl.rest,i:last?0:i+1,r:last?r+1:r})});
 V73cool.forEach((x,i)=>s.push({t:'cool',sec:30,k:i}));return s}
const v73sum=steps=>Math.round(steps.reduce((t,x)=>t+x.sec,0)/60);
const v73key=title=>Object.keys(V73mv).find(k=>V73mv[k][0]===title);
// Cặp đổi qua lại: bản thường ↔ bản nhẹ. Không gợi ý động tác đã có trong buổi hoặc trúng chỗ đang đau.
function v73other(s,x){const k=v73key(x.title);if(!k)return null;const easy=V73mv[k][5],hard=Object.keys(V73mv).find(h=>V73mv[h][5]===k&&(h===x.orig||V73types[s.type][1].includes(h))),to=easy||hard;
 return to&&!s.items.some(i=>i.title===V73mv[to][0])&&!v37prefs().avoid.some(a=>V73mv[to][6].split(' ').includes(a))?{k:to,easy:!!easy}:null}
// ---------- Thẻ trong Hôm nay + màn hình chọn ----------
function v73card(){const s=v51load(),live=s?.home&&s.phase!=='done',done=state.records.workout_entries.some(r=>r.note===V73note&&String(r.logged_on).slice(0,10)===today());
 return `<section class="card v73-card"><div><h3>Bận? Tập nhanh tại nhà</h3><p class="muted small">${done?'Hôm nay bạn đã tập tại nhà. Muốn tập thêm thì chọn lại.':'Không cần dụng cụ, app đếm giờ từng động tác.'}</p></div>${live?`<button type="button" class="btn btn-ghost full" data-v51-start>${I('play','sm')} Tiếp tục bài tại nhà</button>`:`<div class="v73-go"><button type="button" class="btn btn-ghost" data-v73-open="20">${I('timer','sm')} 20 phút</button><button type="button" class="btn btn-ghost" data-v73-open="30">${I('timer','sm')} 30 phút</button></div>`}</section>`}
function v73open(mins){let type='full';try{type=localStorage.getItem(V73.typeKey)||type}catch(e){}V73.pick={mins,type:V73types[type]?type:'full',vid:null};document.documentElement.classList.add('v51-lock');v73drawPick()}
function v73closePick(){V73.pick=null;document.documentElement.classList.remove('v51-lock');v51root().innerHTML=''}
function v73drawPick(){const p=V73.pick,pl=v73plan(p),steps=v73steps(pl),r=v51root(),top=r.querySelector('.v51-body')?.scrollTop||0;
 const row=t=>`<li><button type="button" class="v73-row" data-v73="vid" data-i="${esc(t)}" aria-expanded="${p.vid===t}"><img src="${v51thumb(t)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'"><span><strong>${esc(t)}</strong><small>${esc(V3ex[t][1])}</small></span>${I('play','sm')}</button>${p.vid===t?v39player(t)+`<p class="v51-cue">${esc(V3ex[t][3])}</p>`:''}</li>`;
 const fold=(l,list)=>`<li class="v73-fold"><details ${list.some(x=>x[0]===p.vid)?'open':''}><summary><span>${l}</span><small>2 phút · ${list.length} động tác ${I('chevronDown','sm')}</small></summary><ol class="v51-preview">${list.map(x=>row(x[0])).join('')}</ol></details></li>`;
 r.innerHTML=`<div class="v51 v73-pick" role="dialog" aria-modal="true" aria-label="Tập nhanh tại nhà"><header class="v51-top"><button type="button" class="v51-icon" data-v73="close" aria-label="Đóng">${I('close','sm')}</button><div class="v51-top-mid"><small>Không dụng cụ</small><b>Tập nhanh tại nhà</b></div><span class="v73-gap"></span></header>
 <main class="v51-body"><div class="v7-chips" role="group" aria-label="Thời lượng">${[20,30].map(m=>`<button type="button" class="${p.mins===m?'on':''}" aria-pressed="${p.mins===m}" data-v73="mins" data-m="${m}">${m} phút</button>`).join('')}</div><div class="v7-chips" role="group" aria-label="Nhóm cơ">${Object.entries(V73types).map(([k,t])=>`<button type="button" class="${p.type===k?'on':''}" aria-pressed="${p.type===k}" data-v73="type" data-k="${k}">${t[0]}</button>`).join('')}</div>
 <p class="v73-info"><b>${pl.keys.length} động tác × ${pl.rounds} vòng</b> · ${pl.work} giây tập, ${pl.rest} giây nghỉ · khoảng ${v73sum(steps)} phút${pl.lite?'<br><span class="muted">Đang dùng bản nhẹ, không bật nhảy. Trong lúc tập có thể đổi sang bản khó hơn.</span>':''}</p>
 <ol class="v51-preview">${fold('Khởi động',V73warm)}<li class="v62-sec"><span>Bài tập</span><small>${pl.rounds} vòng</small></li>${pl.keys.map(k=>row(V73mv[k][0])).join('')}${fold('Giãn cơ',V73cool)}</ol>
 <p class="v51-tip">Dọn một khoảng sàn bằng chiếc chiếu. Đau hoặc chóng mặt thì dừng lại.</p></main><footer class="v51-foot"><button type="button" class="btn btn-primary v51-go full" data-v73="start">${I('play','sm')} Bắt đầu</button></footer></div>`;r.querySelector('.v51-body').scrollTop=top}
// ---------- Chạy buổi tập ----------
// Buổi cũ còn dở: ghi các hiệp đã xong rồi mới mở buổi mới. Lưu lỗi thì giữ nguyên buổi cũ.
async function v73settle(){const s=v51load();if(!s)return true;for(const x of s.items)if(!x.saved&&x.done.length)await v51save(x,s);if(s.items.some(x=>x.saveErr))return false;V51.s=null;v51store();return true}
// Buổi tại nhà bỏ dở từ hôm trước: ghi vào đúng ngày đó. Lỗi mạng thì để lại, lần mở app sau thử tiếp.
async function v73rescue(s){if(V73.rescuing)return;V73.rescuing=true;const key=v51key();for(const x of s.items)if(!x.saved&&x.done?.length)await v51save(x,s);
 try{if(s.items.some(x=>x.saveErr)){if(!V51.s)localStorage.setItem(key,JSON.stringify(s));return}if(!V51.s)localStorage.removeItem(key)}catch(e){}V73.rescuing=false;if(state.user&&!V51.open)render()}
async function v73start(){const p=V73.pick;if(!p||V51.saving)return;v73audio();V51.saving=true;const ok=await v73settle();V51.saving=false;if(!ok)return;const pl=v73plan(p);try{localStorage.setItem(V73.typeKey,p.type)}catch(e){}
 V73.pick=null;V51.s={home:true,uid:state.user.id,day:today(),type:p.type,name:`Tại nhà · ${V73types[p.type][0]}`,started:Date.now(),slot:pl.work+pl.rest,steps:v73steps(pl),step:0,i:0,phase:'work',prs:[],
  items:pl.keys.map(k=>({base:V73mv[k][0],title:V73mv[k][0],orig:k,kind:'core',sets:pl.rounds,reps:pl.work,w:0,done:[],saved:false,skipped:false}))};
 V51.video=false;V51.confirm=false;v73go(0);v51show();v73awake()}
function v73go(i){const s=V51.s,st=s.steps[i];s.step=i;if(st.i!=null)s.i=st.i;s.phase=st.t==='rest'?'rest':'work';s.end=Date.now()+st.sec*1000;s.paused=false;V51.video=false;V73.beep='';v51store()}
function v73left(s){return Math.max(0,s.paused?s.left:s.end-Date.now())}
function v73pause(){const s=V51.s;if(!s?.home||s.phase==='done'||s.paused)return;s.left=Math.max(500,v73left(s));s.paused=true;s.pausedAt=Date.now();v51store();v73sleep()}
function v73unpause(s){if(!s.paused)return;s.started+=Date.now()-(s.pausedAt||Date.now());s.end=Date.now()+s.left;s.paused=false}
function v73resume(){const s=V51.s;v73audio();v73unpause(s);V51.video=false;V51.confirm=false;v51store();v73awake();v51draw()}
function v73mark(s){const st=s.steps[s.step];if(st.t==='work'&&!s.items[st.i].done.some(d=>d.round===st.r))s.items[st.i].done.push({w:0,r:st.sec,round:st.r})}
async function v73next(){const s=V51.s;if(V51.saving)return;if(s.step+1<s.steps.length){v73unpause(s);v73go(s.step+1);v73awake();v51draw()}else await v73finish()}
async function v73finish(){const s=V51.s;v73unpause(s);v73sleep();if(!s.items.some(x=>x.done.length)){V51.s=null;v51store();v51hide();toast('Chưa xong động tác nào nên không ghi vào nhật ký.');return}await v51end()}
function v73tick(s){if(s.phase==='done'||s.paused||V51.saving)return;const st=s.steps[s.step],over=Date.now()-s.end;
 // Máy ngủ hoặc tab bị đóng băng: không tự nhảy bước, chờ người tập bấm tiếp.
 if(over>5000){s.end=Date.now()+st.sec*1000;v73pause();v51draw();return}
 const left=v73left(s),sec=Math.ceil(left/1000),q=x=>document.querySelector('#v51-root '+x),el=q('[data-v51-elapsed]'),t=q('[data-v73-left]'),bar=q('[data-v73-bar]'),ring=q('.v51-ring-fg'),pct=left/(st.sec*1000);
 if(el)el.textContent=v51clock(Date.now()-s.started);if(t)t.textContent=v51clock(left+999);if(bar)bar.style.width=`${pct*100}%`;if(ring){const c=2*Math.PI*88;ring.setAttribute('stroke-dasharray',`${(c*pct).toFixed(1)} ${c.toFixed(1)}`)}
 const half=st.t==='work'&&V73mv[v73key(s.items[st.i].title)]?.[7]&&sec===Math.floor(st.sec/2),mark=`${s.step}|${sec}`;
 if(left>0&&(sec<=3||half)&&V73.beep!==mark){V73.beep=mark;v73sound(half?660:520,half?.3:.1)}
 if(left<=0){v73sound(880,.4);try{navigator.vibrate?.(200)}catch(e){}v73mark(s);v73next()}}
// ---------- Màn hình tập ----------
function v73screen(s){if(s.phase==='done')return v51done(s);if(V51.confirm)v73pause();
 const st=s.steps[s.step],left=v73left(s),nx=s.steps.slice(s.step+1).find(x=>x.t!=='rest'),nameOf=x=>x.t==='work'?s.items[x.i].title:(x.t==='warm'?V73warm:V73cool)[x.k][0];
 const next=x=>x?`<div class="v51-next"><img src="${v51thumb(nameOf(x))}" alt="" onerror="this.style.visibility='hidden'"><div><small>Tiếp theo</small><b>${esc(nameOf(x))}</b><span>${x.sec} giây${x.t==='work'?` · vòng ${x.r}/${s.items[x.i].sets}`:''}</span></div></div>`:'';
 const swap=x=>{const o=x&&v73other(s,x);return o?`<button type="button" class="v51-link" data-v73="swap" data-i="${s.items.indexOf(x)}">${o.easy?'Khó quá? Đổi sang':'Muốn khó hơn? Đổi sang'} <b>${esc(V73mv[o.k][0])}</b></button>`:''};
 const foot=`<footer class="v51-foot v73-foot"><button type="button" class="btn btn-ghost" data-v73="prev" aria-label="Quay lại động tác trước" ${s.step?'':'disabled'}>${I('chevron','sm')}</button><button type="button" class="btn btn-primary v51-go" data-v73="${s.paused?'resume':'pause'}">${s.paused?`${I('play','sm')} Tiếp tục`:'Tạm dừng'}</button><button type="button" class="btn btn-ghost" data-v73="next" aria-label="Sang bước tiếp theo">${I('chevron','sm')}</button></footer>`;
 if(st.t!=='rest'&&st.t!=='ready'){const x=st.t==='work'?s.items[st.i]:null,title=nameOf(st),m=V3ex[title],th=v51thumb(title);
  return `${v51top(s,x?`Vòng ${st.r}/${x.sets} · động tác ${st.i+1}/${s.items.length}`:`${m[1]} · ${st.k+1}/4`)}<main class="v51-body">${V51.video?v39player(title):`<button type="button" class="v51-media" data-v73="video" style="background-image:url('${th}')" aria-label="Dừng giờ và xem video kỹ thuật"><span class="v51-play">${I('play','sm')}</span><small>Dừng giờ và xem video</small></button>`}<div class="v73-time ${s.paused?'off':''}"><b data-v73-left>${v51clock(left+999)}</b><div><i data-v73-bar style="width:${left/st.sec/10}%"></i></div></div><div class="v51-ex"><span class="v51-chip">${esc(m[1])}</span>${x&&V73mv[v73key(title)][7]?'<span class="v51-chip">Đổi bên giữa giờ</span>':''}<h2>${esc(title.replace(/\s*\(.*\)$/,''))}</h2>${/\(/.test(title)?`<p class="muted small">${esc(title.match(/\((.*)\)/)[1])}</p>`:''}<p class="v51-cue">${esc(m[3])}</p></div>${x?swap(x):next(nx)}</main>${foot}`}
 const c=2*Math.PI*88,rest=st.t==='rest';
 return `${v51top(s,rest?'Nghỉ':'Chuẩn bị')}<main class="v51-body v51-restbody"><div class="v51-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" class="v51-ring-bg"/><circle cx="100" cy="100" r="88" class="v51-ring-fg" stroke-dasharray="${(c*left/st.sec/1000).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 100 100)"/></svg><div><small>${s.paused?'ĐANG DỪNG':rest?'NGHỈ':'SẴN SÀNG'}</small><b data-v73-left>${v51clock(left+999)}</b></div></div>${next(nx)}${rest?`${swap(s.items[st.i])}`:''}</main>${foot}`}
function v73menu(){let mute=false;try{mute=!!localStorage.getItem(V73.muteKey)}catch(e){}return `<div class="v51-sheet" data-v51="menuclose"><div class="v51-sheet-box" role="dialog" aria-modal="true" aria-label="Tạm dừng buổi tập"><h3>Đang tạm dừng</h3><p class="muted">Kết thúc ngay thì các động tác đã xong vẫn được ghi vào nhật ký.</p><button type="button" class="btn btn-primary full" data-v73="resume">Tập tiếp</button><button type="button" class="btn btn-ghost full" data-v73="mute">${mute?'Bật':'Tắt'} tiếng bíp</button><button type="button" class="btn btn-ghost full" data-v51="pause">Để sau tập tiếp</button><button type="button" class="btn btn-ghost full v51-danger" data-v73="end">Kết thúc buổi ngay</button></div></div>`}
// ---------- Tiếng bíp, giữ màn hình sáng ----------
function v73audio(){try{V73.audio??=new (window.AudioContext||window.webkitAudioContext)();V73.audio.resume()}catch(e){}}
function v73sound(hz,len){try{const a=V73.audio;if(!a||localStorage.getItem(V73.muteKey))return;const o=a.createOscillator(),g=a.createGain(),t=a.currentTime;o.frequency.value=hz;g.gain.setValueAtTime(.25,t);g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(a.destination);o.start(t);o.stop(t+len)}catch(e){}}
async function v73awake(){if(V73.lock||!navigator.wakeLock)return;try{const l=await navigator.wakeLock.request('screen');l.addEventListener('release',()=>{if(V73.lock===l)V73.lock=null});const s=V51.s;if(V73.lock||!s?.home||s.paused||s.phase==='done')l.release();else V73.lock=l}catch(e){}}
function v73sleep(){const l=V73.lock;V73.lock=null;l?.release().catch(()=>{})}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&V51.s?.home&&V51.s.phase!=='done'){v73pause();if(V51.open)v51draw()}});
addEventListener('pagehide',()=>v73pause());
addEventListener('keydown',e=>{if(e.key==='Escape'&&V73.pick)v73closePick()});
document.addEventListener('click',async e=>{const o=e.target.closest('[data-v73-open]');if(o){v73open(Number(o.dataset.v73Open));return}
 const b=e.target.closest('[data-v73]');if(!b)return;const a=b.dataset.v73,p=V73.pick,s=V51.s;
 if(p){if(a==='close')v73closePick();else if(a==='start')await v73start();else{if(a==='mins')p.mins=Number(b.dataset.m);if(a==='type')p.type=b.dataset.k;p.vid=a==='vid'&&p.vid!==b.dataset.i?b.dataset.i:null;v73drawPick()}return}
 if(!s?.home||V51.saving)return;
 if(a==='pause'){v73pause();v51draw()}
 else if(a==='resume')v73resume();
 else if(a==='video'){v73pause();V51.video=true;v51draw()}
 else if(a==='next'){const st=s.steps[s.step];if(v73left(s)<=st.sec*500)v73mark(s);await v73next()}
 else if(a==='prev'){let i=s.step-1;while(i>0&&s.steps[i].t==='rest')i--;if(i<0)return;const st=s.steps[i];if(st.t==='work'){const x=s.items[st.i];x.done=x.done.filter(d=>d.round!==st.r)}v73unpause(s);v73go(i);v73awake();v51draw()}
 else if(a==='swap'){const x=s.items[Number(b.dataset.i)],to=x&&v73other(s,x);if(to){x.title=x.base=V73mv[to.k][0];V51.video=false;v51store();v51draw()}}
 else if(a==='mute'){try{localStorage.getItem(V73.muteKey)?localStorage.removeItem(V73.muteKey):localStorage.setItem(V73.muteKey,'1')}catch(err){}v51draw()}
 else if(a==='end')await v73finish()});

// ===== V7.5 · Nhật ký ăn sổ xuống từng buổi, bảng "Của bạn / Tiêu chuẩn", cửa hàng ô vuông, nền dịu =====
// ---------- Ăn uống: mỗi buổi một dòng, bấm để sổ xuống ----------
v53log=function(){const d=v53day(),rows=(state.records.nutrition_entries||[]).filter(r=>r.logged_on===d);
 const groups=[...V53meals,...new Set(rows.map(r=>r.meal_type).filter(m=>m&&!V53meals.includes(m)))];
 const meal=m=>{const rs=rows.filter(r=>r.meal_type===m),sum=k=>rs.reduce((a,r)=>a+(n(r[k])||0),0),k='meal-'+m,name=esc(m);
  const add=V53meals.includes(m)?`<button type="button" class="v75-add" data-v53-meal="${name}" aria-label="Thêm món vào bữa ${name}">${I('plus','sm')}</button>`:'';
  if(!rs.length)return `<div class="v75-meal none"><div class="v75-mealrow"><b>${name}</b><small>Chưa ghi</small></div>${add}</div>`;
  return `<div class="v75-meal"><details data-v6-fold="${esc(k)}" ${v6isOpen(k,false)?'open':''}><summary class="v75-mealrow"><b>${name}</b><small>${rs.length} món · ${nf(sum('protein_g'),0)} g đạm</small><strong>${nf(sum('calories'),0)} kcal</strong>${I('chevronDown','sm v6-caret')}</summary><ul>${rs.map(r=>`<li><div><span>${esc(r.food_name)}</span><small>${nf(r.calories,0)} kcal · ${nf(r.protein_g,0)} g đạm</small></div>${v81thumb(r)}${del('nutrition_entries',r.id)}</li>`).join('')}</ul></details>${add}</div>`};
 return `<section class="card v53-log v75-log"><div class="v53-dayrow"><button type="button" class="v51-icon" data-v53-day="-1" aria-label="Ngày trước">‹</button><div><b>${d===today()?'Hôm nay':v4dayLabel(d)}</b><small>Nhật ký ăn uống</small></div><button type="button" class="v51-icon" data-v53-day="1" aria-label="Ngày sau" ${d>=today()?'disabled':''}>›</button></div>${groups.map(meal).join('')}</section>`};

// ---------- Cơ thể: số đo của bạn đặt cạnh mức tiêu chuẩn ----------
// Nhóm sức khỏe có nguồn (Bộ Y tế QĐ 2892/2022, NICE NG246, WHO). Nhóm hình thể là tỉ lệ theo chiều cao app vẫn dùng để dự báo, chỉ để tham khảo.
// Thiếu số đo thì để trống. App không hỏi giới tính nên chỉ số nào khác nhau giữa nam và nữ thì ghi cả hai mức.
function v75standards(){const d=v38data(),H=goalNumber(d.height_cm,100,260),v=k=>n(d[k]),wt=v('weight_kg'),w=v('waist_cm'),hip=v('hip_cm'),sh=v('shoulder_cm'),m2=H?(H/100)**2:null;
 const row=(name,you,unit,std,note,st)=>({name,you,unit,std,note,st:you==null?null:st}),r2=x=>Math.round(x*100)/100,r1=x=>Math.round(x*10)/10;
 const bmi=wt&&m2?r1(wt/m2):null,whtr=w&&H?r2(w/H):null,whr=w&&hip?r2(w/hip):null;
 const bmiSt=bmi==null?null:bmi<18.5?['low','Thiếu cân']:bmi<23?['ok','Bình thường']:bmi<25?['warn','Thừa cân']:['bad','Béo phì'];
 const lo=m2?Math.ceil(18.5*m2*10)/10:null,hi=m2?Math.floor(22.9*m2*10)/10:null;
 const wtSt=!bmiSt?null:bmi<18.5?['low',`Thiếu ${nf(Math.max(.1,r1(lo-wt)))} kg`]:bmi<23?['ok','Trong khoảng']:['warn',`Hơn ${nf(Math.max(.1,r1(wt-hi)))} kg`];
 const rSt=whtr==null?null:whtr<.4?['low','Thấp']:whtr<.5?['ok','Đạt']:whtr<.6?['warn','Nguy cơ tăng']:['bad','Nguy cơ cao'];
 const wSt=!rSt?null:whtr>=.5?[rSt[0],`Hơn ${nf(Math.max(.1,r1(w-.5*H)))} cm`]:rSt;
 const health=[row('BMI',bmi,'','18,5 – 22,9','Bộ Y tế',bmiSt),
  row('Cân nặng',wt,'kg',H?`${nf(lo)} – ${nf(hi)} kg`:null,'Theo BMI bình thường',wtSt),
  row('Vòng eo',w,'cm',H?`Dưới ${nf(.5*H)} cm`:null,'Nửa chiều cao. Bộ Y tế: nam dưới 90, nữ dưới 80',wSt),
  row('Eo / chiều cao',whtr,'','0,4 – 0,49','NICE, cả nam và nữ',rSt),
  row('Eo / mông',whr,'','Nam dưới 0,90<br>Nữ dưới 0,85','WHO',whr==null?null:whr<.85?['ok','Đạt']:whr<.9?['ref','Đạt nếu là nam']:['warn','Cao'])];
 const shape=V39sites.filter(s=>s[3]).map(([k,l,,p])=>{const you=v(k),std=H?r1(p*H):null,gap=you!=null&&std!=null?r1(std-you):null;return row(l,you,'cm',std!=null?`${nf(std)} cm`:null,`${nf(p*100,0)}% chiều cao`,gap==null?null:gap>0?['ref',`Thiếu ${nf(gap)} cm`]:['ok','Đã tới mốc'])});
 const vr=sh&&w?r2(sh/w):null;shape.push(row('Vai / eo',vr,'','1,4 – 1,6','Tỉ lệ thân chữ V',vr==null?null:vr<1.4?['ref','Dưới mốc']:['ok','Đã tới mốc']));
 return {H,health,shape}}
function v75standardCard(){const age=n(state.profile?.age_years),head='<div class="v6-card-h"><div><h3>Bạn so với tiêu chuẩn</h3><p>Lấy từ lần đo mới nhất của bạn</p></div></div>';
 if(age!==null&&age<18)return `<section class="card v75-std">${head}<p class="form-note">Các mức này dành cho người từ 18 tuổi trở lên, nên không áp dụng cho bạn.</p></section>`;
 const s=v75standards(),dec=r=>!r.unit&&r.name!=='BMI'?2:1;
 const line=r=>`<tr><th scope="row">${r.name}</th><td class="you ${r.st?.[0]||''}">${r.you==null?'<span class="v75-na">—</span>':`<b>${nf(r.you,dec(r))}${r.unit?` <i>${r.unit}</i>`:''}</b>${r.st?`<small>${r.st[1]}</small>`:''}`}</td><td>${r.std?`<b>${r.std}</b>`:'<span class="v75-na">Cần chiều cao</span>'}<small>${r.note}</small></td></tr>`;
 const miss=[...new Set([...s.health,...s.shape].filter(r=>r.you==null).map(r=>r.name.toLowerCase()))];
 const table=(t,std,rs)=>`<table class="v75-table"><thead><tr><th scope="col">${t}</th><th scope="col">Của bạn</th><th scope="col">${std}</th></tr></thead><tbody>${rs.map(line).join('')}</tbody></table>`;
 return `<section class="card v75-std">${head}${s.H?'':'<button type="button" class="v6-miss" data-v7-goal>Chưa có chiều cao · <b>nhập chiều cao</b></button>'}${table('Sức khỏe','Tiêu chuẩn',s.health)}${table('Hình thể','Mốc tham khảo',s.shape)}${miss.length?`<button type="button" class="v6-miss" data-v6-open="measure">Còn ${miss.length} dòng thiếu số đo · <b>thêm số đo</b></button>`:''}<p class="form-note">Mức sức khỏe theo <a href="https://hoatieu.vn/phap-luat/quyet-dinh-2892-qd-byt-2022-tai-lieu-chuyen-mon-huong-dan-chan-doan-dieu-tri-benh-beo-phi-217088" target="_blank" rel="noopener noreferrer">Bộ Y tế</a>, <a href="https://www.nice.org.uk/guidance/ng246/chapter/Identifying-and-assessing-overweight-obesity-and-central-adiposity" target="_blank" rel="noopener noreferrer">NICE</a>, <a href="https://www.who.int/publications/i/item/9789241501491" target="_blank" rel="noopener noreferrer">WHO</a>. BMI không phân biệt cơ và mỡ. Mốc hình thể là tỉ lệ thẩm mỹ theo chiều cao, không phải chuẩn y khoa.</p></section>`}
const _v75progress=progressPage;
progressPage=function(){return v6dom(_v75progress(),r=>{const body=r.querySelector('.v6-bodycard'),how=r.querySelector('[data-v6-fold="how"]');
 if(body)body.insertAdjacentHTML('afterend',v75standardCard());
 // Các ô chỉ số cũ trong phần "Cách tính" đã nằm trong bảng trên, chỉ giữ lại lời giải thích.
 if(how&&body){how.querySelectorAll('.vf37-ratios').forEach(x=>x.remove());const t=how.querySelector('.v6-fold-t');if(t)t.innerHTML='<b>Cách tính dự báo</b><small>Giả định và nguồn của mô hình</small>'}})};

// ---------- Cửa hàng: nhóm hàng và sản phẩm dạng ô vuông ----------
Object.assign(icons,{shirt:'<path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3a4 4 0 0 1-8 0Z"/>',bottle:'<path d="M9 2h6v4H9zM8 6h8l1 4v10a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V10z"/><path d="M7 13h10"/>',lunch:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 13h18M12 13v7M8 8V5h8v3"/>',pill:'<rect x="2" y="8" width="20" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="m9.2 9.2 5.6 5.6"/>',shoe:'<path d="M3 7v11h18v-3c0-2-2-3-5-3.5L10 7c-1 2-4 2-7 0Z"/><path d="M3 15h18M11 11l1.5-1.5M14 12.5l1.2-1.5"/>',out:'<path d="M8 16 17 7M9 7h8v8"/>'});
const V75ico={'Phụ kiện Gym':'dumbbell','Trang phục Gym':'shirt','Shaker, bình nước':'bottle','Meal Prep':'lunch','Supplement':'pill','Giày Gym':'shoe'},V75peek=6;
function v75prod(p){const aff=v7url(p.affiliate_url),price=v7price(p),out=!aff&&p.stock!=null&&p.stock<=0,line=V7s.cart.find(c=>c.id===p.id),host=aff?esc(v72host(aff)):'';
 const info=`${v7media(p.image_url,p.name)}<div class="v75-info"><h3>${esc(p.name)}</h3>${!aff&&p.description?`<p>${esc(p.description)}</p>`:''}`;
 if(aff){const hide=!price||price>=V72priceMax;return `<a class="card v75-prod aff" href="${esc(aff)}" target="_blank" rel="sponsored noopener">${info}${hide?'':`<div class="v75-price"><small>Chỉ từ</small> <b>${v7money(price)}</b></div>`}</div><span class="v75-buy">${I('bag','sm')} ${hide?'Xem giá':'Mua'} trên ${host}</span></a>`}
 return `<article class="card v75-prod">${info}<div class="v75-price"><b>${v7money(price)}</b>${price<p.price?` <s>${v7money(p.price)}</s>`:''}</div>${line&&!out?v7qty(line):`<button type="button" class="btn btn-primary" data-v7="add" data-id="${esc(p.id)}" ${out?'disabled':''}>${out?'Hết hàng':'Thêm vào giỏ'}</button>`}</div></article>`}
const _v75shopList=v7shopList;
v7shopList=function(){if(!V7s.products.length)return _v75shopList();
 const known=v72cats(),of=p=>p.category||'Khác',cats=[...known,...new Set(V7s.products.map(of).filter(c=>!known.includes(c)))];if(V7s.cat!=='Tất cả'&&!cats.includes(V7s.cat))V7s.cat='Tất cả';
 const all=V7s.cat==='Tất cả',by=c=>V7s.products.filter(p=>of(p)===c);
 const tiles=`<div class="v75-cats" id="v75-cats">${cats.map(c=>{const k=by(c).length,on=c===V7s.cat;return `<button type="button" class="${on?'on':''}" aria-pressed="${on}" data-v75-cat="${esc(on?'Tất cả':c)}">${I(V75ico[c]||'bag')}<b>${esc(c)}</b><small>${k?`${k} món`:'Sắp có'}</small></button>`}).join('')}</div>`;
 const group=c=>{const l=by(c);if(all&&!l.length)return '';const few=all?l.slice(0,V75peek):l,more=all&&l.length>4;
  return `<div class="v75-head"><h3>${esc(c)}</h3>${all?(more?`<button type="button" class="${l.length<=V75peek?'few':''}" data-v75-cat="${esc(c)}">Xem cả ${l.length} món</button>`:''):'<button type="button" data-v75-cat="Tất cả">Xem tất cả nhóm</button>'}</div>${l.length?`<div class="v75-grid ${all?'peek':''}">${few.map(v75prod).join('')}</div>`:`<section class="card v7-empty">${I(V75ico[c]||'bag')}<p class="muted">Nhóm này sắp có hàng.</p></section>`}`};
 return `${state.mode==='demo'?'<p class="v7-demo">Sản phẩm mẫu, chỉ để xem trước giao diện.</p>':''}${tiles}${(all?cats:[V7s.cat]).map(group).join('')}<p class="form-note">Một số liên kết có thể là liên kết affiliate: Vibuff nhận hoa hồng nhỏ, giá bạn trả không đổi. Giá Shopee có thể thay đổi, xem giá mới nhất khi bấm mua. <a href="${V52privacy}#affiliate" target="_blank" rel="noopener">Tìm hiểu thêm</a>.</p>`};
document.addEventListener('click',e=>{const b=e.target.closest('[data-v75-cat]');if(!b)return;const far=!b.closest('.v75-cats');V7s.cat=b.dataset.v75Cat;render();if(far)document.getElementById('v75-cats')?.scrollIntoView({block:'start'})});

// ===== V7.8 · Tập theo thứ tự tự chọn: máy bận thì để bài đó lại, app gợi ý bài nên tập tiếp =====
// x.tier: 0 bài chính, 1 bổ trợ, 2 cardio. x.later: số bài đã xong lúc bấm "Để sau"; còn bằng số đó nghĩa là máy vừa bận xong,
// chưa tập thêm bài nào nên chưa gợi lại. s.custom: người tập đã đổi thứ tự, lúc này mới xét chuyện xen kẽ nhóm cơ.
const V78={list:false};
function v78day(){const s=v51load();return s&&!s.home&&s.phase!=='done'?s.pd:v4nextDay()}
function v78saved(s){return s.items.filter(x=>x.saved).length}
function v78tier(x){return x.kind==='walk'?2:x.tier??1}
function v78open(x){return !x.saved&&!x.skipped}
function v78share(a,b){const m=v6musclesOf(a);return v6musclesOf(b).some(k=>m.includes(k))}
// Bài nên tập kế tiếp: {i, why}. skipCur: bỏ bài đang mở ra ngoài (dùng khi bấm "Để sau").
function v78next(s,skipCur){const cnt=v78saved(s),cur=s.items[s.i],prev=cur&&(cur.saved||cur.done.length)?cur:s.items[s.last],
  list=s.items.map((x,i)=>({x,i,busy:x.later===cnt?1:0,tier:v78tier(x),same:s.custom&&prev&&prev!==x&&v78share(prev.title,x.title)?1:0})).filter(o=>v78open(o.x)&&!(skipCur&&o.i===s.i));
 if(!list.length)return {i:-1,why:''};
 list.sort((a,b)=>a.busy-b.busy||a.tier-b.tier||a.same-b.same||a.i-b.i);const o=list[0],passed=list.some(p=>p.i<o.i&&p.tier===o.tier&&p.busy===o.busy&&p.same);
 const why=o.x.done.length?`Còn ${o.x.sets-o.x.done.length} hiệp chưa xong`:o.x.later!=null&&!o.busy?'Lúc nãy máy bận, giờ quay lại thử':o.tier===2?'Cardio để cuối, sau khi xong tạ':passed?'Khác nhóm cơ vừa tập, cơ kia được nghỉ':o.tier===0?'Bài chính, nên tập lúc còn khỏe':'Bài tiếp theo trong giáo án';
 return {i:o.i,why}}
const _v78nextIndex=v51nextIndex;
// s.why: lý do gợi ý, hiện ở màn nghỉ khi người tập đã tự đổi thứ tự.
v51nextIndex=function(s,from){if(s.home)return _v78nextIndex(s,from);const nx=v78next(s);s.why=s.custom?nx.why:'';return nx.i};
function v78go(s,i){const x=s.items[i];if(!x||x.saved)return;if(i!==s.i){if(s.items[s.i]?.done.length)s.last=s.i;if(i!==v78next(s).i)s.custom=true;s.i=i;V51.video=false}x.skipped=false;delete x.later}

// ---------- Bảng chọn bài trong lúc tập ----------
function v78sheet(s){const rec=v78next(s,true),cur=s.items[s.i],curOpen=v78open(cur);
 const rows=s.items.map((x,i)=>{const on=i===s.i&&curOpen,isRec=i===rec.i,st=x.saved?'Đã xong':on?'Đang ở bài này':x.skipped?'Đã bỏ · chạm để tập lại':x.done.length?`Đã xong ${x.done.length}/${x.sets} hiệp`:x.later!=null?`Để sau · ${v51target(x)}`:v51target(x);
  return `<li><button type="button" class="v78-row ${x.saved?'done':''} ${on?'on':''} ${isRec?'rec':''}" data-v78="pick" data-i="${i}" ${x.saved||on?'disabled':''}>${v51thumb(x.title)?`<img src="${v51thumb(x.title)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">`:`<span class="v51-noimg">${i+1}</span>`}<span><strong>${esc(x.title)}</strong><small>${esc(V3ex[x.title]?.[1]||'')}${V3ex[x.title]?.[1]?' · ':''}${st}</small>${isRec?`<em>Nên tập tiếp: ${rec.why.charAt(0).toLowerCase()+rec.why.slice(1)}</em>`:''}</span>${x.saved?I('check','sm'):''}</button></li>`}).join('');
 const acts=curOpen&&s.phase==='work'?`<div class="v78-acts">${rec.i>=0?`<button type="button" class="btn btn-primary" data-v78="later">Để bài này sau</button>`:''}<button type="button" class="btn btn-ghost" data-v51="skip">Bỏ hẳn hôm nay</button></div>`:'';
 return `<div class="v51-sheet" data-v78="close"><div class="v51-sheet-box v78-box" role="dialog" aria-modal="true" aria-label="Chọn bài tập"><div class="v78-h"><div><h3>Chọn bài tập</h3><p class="muted small">Máy đang bận thì tập bài khác trước. App nhắc lại bài để sau.</p></div><button type="button" class="v51-icon" data-v78="close" aria-label="Đóng">${I('close','sm')}</button></div><ol class="v78-list">${rows}</ol>${acts}</div></div>`}
const _v78draw=v51draw;
v51draw=function(){const old=document.querySelector('#v51-root .v78-list')?.scrollTop||0;_v78draw();const s=V51.s,r=document.querySelector('#v51-root .v51');if(!V51.open||!s||s.home||s.phase==='done'||!r){V78.list=false;return}
 const lab=r.querySelector('.v51-top-mid b');if(lab&&s.phase==='work')lab.textContent=`Bài ${s.i+1} / ${s.items.length} · xong ${v78saved(s)}`;
 const btn=r.querySelector('.v51-foot [data-v51="skip"]');if(btn){btn.textContent='Đổi bài';btn.removeAttribute('data-v51');btn.dataset.v78='open'}
 if(s.phase==='rest'){const up=r.querySelector('.v51-next'),x=s.items[s.i];if(up&&s.items.filter(v78open).length>1){const why=s.why&&!x.done.length?`<em class="v78-why">${esc(s.why)}</em>`:'';up.querySelector('div').insertAdjacentHTML('beforeend',why);up.insertAdjacentHTML('beforeend','<button type="button" class="btn btn-ghost btn-sm" data-v78="open">Đổi bài</button>')}}
 if(V78.list){r.insertAdjacentHTML('beforeend',v78sheet(s));const l=r.querySelector('.v78-list');if(l)l.scrollTop=old}};
// Nhớ bài vừa xong để gợi ý bài kế tiếp khác nhóm cơ.
const _v78save=v51save;
v51save=async function(x,s){await _v78save(x,s);if(!s.home&&x.saved&&x.done.length){const i=s.items.indexOf(x);if(i>=0)s.last=i}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-v78]');if(!b)return;const a=b.dataset.v78,s=V51.s;
 if(a==='start'){e.preventDefault();v78start(Number(b.dataset.i));return}
 if(!s||s.home||V51.saving)return;
 if(a==='open'){V78.list=true;v51draw();return}
 if(a==='close'){if(b.classList.contains('v51-sheet')&&e.target!==b)return;V78.list=false;v51draw();return}
 if(a==='pick'){v78go(s,Number(b.dataset.i));s.why='';V78.list=false;v51store();v51draw();return}
 if(a==='later'){const nx=v78next(s,true);if(nx.i<0){toast('Chỉ còn bài này. Chưa tập được thì bấm "Bỏ hẳn hôm nay".');return}const x=s.items[s.i];x.later=v78saved(s);if(x.done.length)s.last=s.i;s.custom=true;s.i=nx.i;delete s.items[nx.i].later;V51.video=false;V78.list=false;v51store();v51draw();toast(`Để ${x.title} lại sau. ${nx.why}.`)}});
document.addEventListener('click',e=>{if(e.target.closest('#v51-root [data-v51="skip"]'))V78.list=false},true);
addEventListener('keydown',e=>{if(e.key==='Escape'&&V78.list){e.stopImmediatePropagation();V78.list=false;v51draw()}},true);

// ---------- Bắt đầu từ bài bất kỳ, đúng buổi đang chọn ----------
const _v78start=v51start;
v51start=function(){const p=v51plan();_v78start();const s=V51.s;if(!p||!s||s.home||!V51.open)return;s.items.forEach((x,i)=>{x.tier=x.kind==='walk'?2:i<(p.day.main||0)?0:1});v51store()};
// Mở lại buổi đang dở: đặt đúng buổi và ngày, để kiểm tra "đã lưu" không nhầm sang buổi khác.
const _v78show=v51show;
v51show=function(){const s=V51.s;if(s&&!s.home&&s.phase!=='done'){state.programDay=s.pd;V3.day=today()}V78.list=false;_v78show()};
async function v78start(i){if(V51.saving)return;let s=v51load();if(s&&(s.home||s.phase==='done'||s.pd!==state.programDay)){V51.saving=true;let ok;try{ok=await v73settle()}finally{V51.saving=false}if(!ok)return;s=null}
 if(s)v51show();else v51start();s=V51.s;if(!s||s.home||!V51.open||!(i>=0))return;if(s.items[i]&&!s.items[i].saved&&i!==s.i){v78go(s,i);s.phase='work';v51store();v51draw()}}
// Nút trên thẻ luôn mở đúng buổi ghi trên thẻ. Trước đây đổi buổi khi đang tập dở vẫn mở lại buổi cũ.
document.addEventListener('click',e=>{const c=e.target.closest('.v51-today .v51-cta');if(!c)return;const s=v51load();if(s&&!s.home&&s.phase!=='done'&&s.pd!==state.programDay){e.preventDefault();e.stopImmediatePropagation();v78start(-1)}},true);
const _v78card=v51card;
v51card=function(){const html=_v78card(),p=v51plan();if(!html||!p)return html;const s=v51load(),live=s&&!s.home&&s.pd===p.pd&&s.phase!=='done',viewToday=V3.day===today();return v6dom(html,r=>{
 const li=[...r.querySelectorAll('.v51-preview > li:not(.v62-sec)')],saved=p.day.ex.map(b=>!!v3done(b)),n0=saved.filter(Boolean).length,left=saved.length-n0,cta=r.querySelector('.v51-cta');
 if(cta&&!live&&n0&&left)cta.innerHTML=`${I('play','sm')} Tập nốt ${left} bài còn lại`;
 const rec=live?(v78open(s.items[s.i])?s.i:v78next(s).i):saved.indexOf(false);
 if(viewToday)li.forEach((x,i)=>{if(saved[i]||i>=saved.length)return;const b=document.createElement('button');b.type='button';b.className='v78-start';b.dataset.v78='start';b.dataset.i=i;b.append(...x.childNodes);b.insertAdjacentHTML('beforeend',i===rec?`<em>${live?'Đang tập':'Nên tập trước'}</em>`:I('play','sm'));x.append(b);x.classList.add('v78-li')});
 const sum=r.querySelector('[data-v6-fold="list"] > summary span');if(sum&&viewToday&&left)sum.textContent=`Chọn bài tập trước (${left} bài)`;
 const ol=r.querySelector('.v51-preview');if(ol&&viewToday&&left)ol.insertAdjacentHTML('beforebegin','<p class="muted small v78-hint">Máy nào trống thì chạm bài đó để tập trước. Nên xong bài chính rồi tới bổ trợ, cardio để cuối.</p>')})};
// Trang Hôm nay đã có nút "Tiếp tục" trên thẻ buổi tập thì không hiện thêm thanh nổi giống hệt.
const _v78layout=pageLayout;
pageLayout=function(){const html=_v78layout(),s=v51load();if(!s||s.home||s.phase==='done'||state.page!=='workouts'||s.pd!==state.programDay||V3.day!==today())return html;return v6dom(html,r=>r.querySelector('.v51-resume')?.remove())};
// Phần ghi tay: bỏ ô "Đổi buổi" thứ hai, dùng ô trên thẻ buổi tập.
const _v78workouts=workoutsPage;
workoutsPage=function(){return v6dom(_v78workouts(),r=>r.querySelectorAll('[data-v6-fold="manual"] [data-v4-day]').forEach(x=>(x.closest('label,.field')||x).remove()))};
// Không nhập mức tạ (hoặc bài không dùng tạ) thì không ghi "0 kg".
const _v78work=v51work,_v78done=v51done;
v51work=function(s){return s.home?_v78work(s):_v78work(s).replace(' · Lần trước: <b>0 kg</b>',' · Lần trước không ghi tạ')};
v51done=function(s){return _v78done(s).replace(/ · tới 0 kg</g,' · không ghi tạ<')};

// ===== V7.9 · Chụp món ăn: AI đoán món và khẩu phần, người dùng sửa lại rồi mới lưu =====
// Ảnh được thu nhỏ trên máy (mất luôn thông tin vị trí), gửi qua Edge Function "nhan-mon" (giữ khóa AI) và không lưu lại.
// Món có trong V53foods thì lấy calo của app; món lạ mới dùng số AI ước lượng. Nút chỉ hiện khi máy chủ báo sẵn sàng.
const V79={uid:null,ready:false,left:null,phase:'',items:[],img:'',err:'',meal:null,day:null,busy:false,seq:0,abort:null};
const V79key='vibuff_ai_photo_ok';
const v79agreed=()=>{try{return localStorage.getItem(V79key)==='1'}catch(err){return V79.agreed===true}};
const v79demo=()=>state.mode==='demo';
const v79r1=x=>Math.round(x*10)/10;
function v79find(name){const q=v53norm(name).trim();return V53foods.find(f=>v53norm(f[1])===q)||null}
// Số liệu trong mỗi món (base) luôn là của 1 phần, nhân với khẩu phần khi hiện và khi lưu.
function v79item(x){const f=v79find(x.name),p=n(x.portion)||1;return f?{name:f[1],unit:f[2],src:'app',portion:p,sure:x.sure,base:f.slice(3,7)}:{name:x.name,unit:'',src:'ai',portion:p,sure:x.sure,base:[x.kcal,x.protein_g,x.carbs_g,x.fat_g].map(v=>(n(v)||0)/p)}}
const v79kcal=x=>Math.round((x.base[0]||0)*x.portion);
function v79meta(x){const src=x.src==='app'?`Theo danh sách của app${x.unit?', '+x.unit:''}`:x.src==='me'?'Bạn tự nhập':'AI ước lượng, nên xem lại';return `${nf(v79r1((x.base[1]||0)*x.portion),0)} g đạm · ${src}`}
async function v79call(method,body,signal){const h={apikey:PUBLIC_KEY,Authorization:`Bearer ${await token()}`};if(body)h['Content-Type']='application/json';let r;
 try{r=await fetch(`${BASE}/functions/v1/nhan-mon`,{method,headers:h,body:body?JSON.stringify(body):undefined,signal})}catch(err){if(err.name==='AbortError')throw err;throw Error('Không kết nối được. Kiểm tra mạng rồi thử lại.')}
 const d=await r.json().catch(()=>null);if(Number.isInteger(d?.left))V79.left=d.left;if(!r.ok)throw Error(d?.error||'AI chưa trả lời được. Bạn thử lại nhé.');return d}

// ---------- Nút trong thẻ "Thêm món" ----------
function v79button(){if(!v79demo()&&!V79.ready)return '';const out=!v79demo()&&V79.left===0;
 return `<button type="button" class="v79-open" data-v79="open" ${out?'disabled':''}>${I('camera')}<span><b>Chụp món ăn</b><small>${out?'Hết lượt hôm nay, mai chụp tiếp nhé':`AI đoán món và calo, bạn sửa lại rồi lưu${!v79demo()&&V79.left!==null?` · còn ${V79.left} ảnh`:''}`}</small></span></button>`}
function v79slot(){const s=document.getElementById('v79-slot');if(s)s.innerHTML=v79button()}
async function v79check(){const uid=state.user?.id;if(!uid||v79demo()||V79.uid===uid)return;V79.uid=uid;V79.ready=false;V79.left=null;
 try{const d=await v79call('GET');if(state.user?.id===uid)V79.ready=d?.ready===true}catch(err){/* chưa bật hoặc mất mạng: không hiện nút, phần chọn món vẫn dùng bình thường */V79.uid=null;V79.tried=Date.now()}v79slot()}
const _v79nutrition=nutritionPage;
nutritionPage=function(){return v6dom(_v79nutrition(),r=>{const s=r.querySelector('.v53-search');if(!s)return;const d=document.createElement('div');d.id='v79-slot';d.innerHTML=v79button();s.before(d)})};
const _v79render=render;
render=function(){_v79render();if(!state.user){v79close();return}if(state.page==='nutrition'&&!(V79.tried&&Date.now()-V79.tried<60000))v79check()};

// ---------- Bảng chụp, xem và sửa kết quả ----------
const v79file=document.createElement('input');v79file.type='file';v79file.accept='image/*';v79file.hidden=true;v79file.id='v79-file';document.body.append(v79file);
const v79dlg=document.createElement('dialog');v79dlg.id='v79-dlg';v79dlg.className='v79-dlg';v79dlg.setAttribute('aria-labelledby','v79-title');document.body.append(v79dlg);
{const dl=document.createElement('datalist');dl.id='v79-foods';dl.innerHTML=V53foods.map(f=>`<option value="${esc(f[1])}"></option>`).join('');document.body.append(dl)}
function v79close(){V79.seq++;V79.abort?.abort();V79.abort=null;V79.phase='';V79.img='';V79.items=[];if(v79dlg.open)v79dlg.close()}
v79dlg.addEventListener('close',()=>{if(V79.phase)v79close()});
v79dlg.addEventListener('cancel',e=>{if(V79.busy)e.preventDefault()});
function v79row(x,i){return `<li class="v79-item" data-i="${i}"><div class="v79-line"><input class="v79-name" list="v79-foods" maxlength="80" value="${esc(x.name)}" data-v79-name aria-label="Tên món ${i+1}"><button type="button" class="v79-x" data-v79="remove" aria-label="Bỏ món ${esc(x.name||'này')}">${I('close','sm')}</button></div>
 <div class="v79-line"><div class="v79-step"><button type="button" data-v79="less" aria-label="Bớt nửa phần">−</button><b data-v79-portion>${v53portionLabel(x.portion)} phần</b><button type="button" data-v79="more" aria-label="Thêm nửa phần">+</button></div><label class="v79-kcal"><input type="number" inputmode="numeric" min="0" max="15000" step="1" value="${v79kcal(x)}" data-v79-kcal aria-label="Calo món ${i+1}"><span>kcal</span></label></div>
 <small class="${x.src==='ai'?'ai':''}" data-v79-meta>${esc(v79meta(x))}</small></li>`}
const v79total=()=>`${nf(V79.items.reduce((a,x)=>a+v79kcal(x),0),0)} kcal · ${nf(V79.items.reduce((a,x)=>a+(x.base[1]||0)*x.portion,0),0)} g đạm`;
const v79note=()=>'Ảnh không cho biết hết lượng dầu, đường và phần bị che, nên calo chỉ là ước lượng.';
function v79draw(){const p=V79.phase,head=t=>`<header><h2 id="v79-title">${t}</h2><button type="button" class="v79-x" data-v79="close" aria-label="Đóng">${I('close','sm')}</button></header>`,pic=V79.img?`<img class="v79-pic" src="${V79.img}" alt="Ảnh món bạn vừa chọn">`:'';
 const acts=(a,b='')=>`<footer>${a}${b}</footer>`,again='<button type="button" class="btn btn-ghost" data-v79="pick">Chọn ảnh khác</button>';let h='';
 if(p==='ask')h=head('Trước khi chụp')+`<ul class="v79-ask"><li>Ảnh được gửi tới <b>AI của Google (Gemini, gói miễn phí)</b> để nhận ra món ăn.</li><li>Google có thể dùng ảnh để cải thiện sản phẩm, và nhân viên của họ có thể xem ảnh.</li><li>Chỉ chụp món ăn. <b>Đừng để lộ mặt người, giấy tờ hay thông tin riêng.</b></li><li>Vibuff không lưu ảnh trên máy chủ, chỉ lưu tên món và calo khi bạn bấm Lưu.</li></ul>`+acts('<button type="button" class="btn btn-ghost" data-v79="close">Để sau</button>','<button type="button" class="btn btn-primary" data-v79="agree">Đồng ý, chọn ảnh</button>');
 else if(p==='wait')h=head('Đang nhận món')+pic+'<div class="v79-wait" role="status"><i></i><p>AI đang xem ảnh, thường mất vài giây.</p></div>'+acts('<button type="button" class="btn btn-ghost" data-v79="close">Hủy</button>');
 else if(p==='error')h=head('Chưa nhận được món')+pic+`<p class="v79-err" role="alert">${esc(V79.err)}</p>`+acts('<button type="button" class="btn btn-ghost" data-v79="close">Đóng</button>','<button type="button" class="btn btn-primary" data-v79="pick">Chọn ảnh khác</button>');
 else if(p==='result')h=head(V79.items.length?'Kiểm tra lại món':'Chưa có món nào')+(v79demo()?'<p class="v79-demo">Bản xem thử: đây là kết quả mẫu, chưa phải AI đọc ảnh của bạn.</p>':'')+pic
  +`<ul class="v79-list">${V79.items.map(v79row).join('')}</ul><button type="button" class="btn btn-ghost btn-sm" data-v79="add">${I('plus','sm')} Thêm món còn thiếu</button>
  <div class="v79-meals" role="group" aria-label="Lưu vào bữa">${V53meals.map(m=>`<button type="button" data-v79-meal="${m}" aria-pressed="${m===V79.meal}" class="${m===V79.meal?'on':''}">${m}</button>`).join('')}</div>
  <p class="v79-sum"><span>Tổng</span><b data-v79-total>${v79total()}</b></p><p class="v79-err" role="alert" data-v79-err ${V79.err?'':'hidden'}>${esc(V79.err)}</p><p class="muted small">${v79note()}</p>`+acts(again,`<button type="button" class="btn btn-primary" data-v79="save" ${V79.items.length?'':'disabled'}>Lưu vào bữa ${esc(V79.meal)}</button>`);
 v79dlg.innerHTML=h}
function v79show(phase){V79.phase=phase;v79draw();if(!v79dlg.open)v79dlg.showModal();v79dlg.scrollTop=0}
// Chỉ cập nhật số trong dòng, không vẽ lại: vẽ lại lúc ô nhập mất tiêu điểm sẽ nuốt cú chạm vào nút Lưu.
function v79sync(li,x){li.querySelector('[data-v79-portion]').textContent=v53portionLabel(x.portion)+' phần';li.querySelector('[data-v79-kcal]').value=v79kcal(x);const m=li.querySelector('[data-v79-meta]');m.textContent=v79meta(x);m.classList.toggle('ai',x.src==='ai');v79dlg.querySelector('[data-v79-total]').textContent=v79total()}

async function v79shrink(file){let img,url;try{img=await createImageBitmap(file,{imageOrientation:'from-image'})}catch(err){url=URL.createObjectURL(file);img=new Image();img.src=url;try{await img.decode()}catch(e){URL.revokeObjectURL(url);throw Error('Không đọc được ảnh này. Hãy chọn ảnh khác.')}}
 const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,k=Math.min(1,1024/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(img,0,0,c.width,c.height);if(url)URL.revokeObjectURL(url);img.close?.();return c.toDataURL('image/jpeg',.82)}
const V79sample=[{name:'Cơm tấm sườn bì chả',portion:1,sure:'cao'},{name:'Trứng ốp la',portion:1,sure:'cao'},{name:'Canh khổ qua nhồi thịt',portion:1,kcal:120,protein_g:9,carbs_g:6,fat_g:7,sure:'vua'}];
async function v79read(file){V79.abort?.abort();const seq=++V79.seq,ctl=V79.abort=new AbortController();V79.err='';V79.items=[];V79.img='';v79show('wait');
 try{const img=await v79shrink(file);if(seq!==V79.seq)return;V79.img=img;v79draw();
  const d=v79demo()?await new Promise(ok=>setTimeout(()=>ok({items:V79sample}),900)):await v79call('POST',{image:img.split(',')[1]},ctl.signal);
  if(seq!==V79.seq)return;V79.items=(d.items||[]).map(v79item);if(!V79.items.length)throw Error('AI không thấy món ăn nào trong ảnh. Hãy chụp gần hơn, đủ sáng.');v79show('result')}
 catch(err){if(seq!==V79.seq)return;V79.err=errMsg(err);v79show('error')}finally{v79slot()}}
v79file.addEventListener('change',()=>{const f=v79file.files?.[0];v79file.value='';if(f)v79read(f)});

async function v79save(btn){if(V79.busy)return;const fail=t=>{V79.err=t;const e=v79dlg.querySelector('[data-v79-err]');if(e){e.textContent=t;e.hidden=false}};
 if(V79.items.some(x=>x.name.trim().length<2)){fail('Có món chưa có tên. Nhập tên hoặc bỏ món đó đi.');return}
 V79.busy=true;btn.disabled=true;btn.textContent='Đang lưu…';let done=0,kcal=0;const meal=V79.meal,uid=state.user.id;
 const pic=V81.ai?V79.img:'';
 try{while(V79.items.length){const x=V79.items[0],p=x.portion,k=v79kcal(x);
   const rec=await v53insert({user_id:uid,logged_on:V79.day,meal_type:meal,food_name:((p===1?'':v53portionLabel(p)+' × ')+x.name.trim()).slice(0,150),calories:k,protein_g:v79r1((x.base[1]||0)*p),carbs_g:x.base[2]==null?null:v79r1(x.base[2]*p),fat_g:x.base[3]==null?null:v79r1(x.base[3]*p)});
   if(pic)await v81put(rec.id,pic);V79.items.shift();done++;kcal+=k}
  if(pic){v81clearForm();V53.manual=false;V6.fold['meal-'+meal]=true}
  v79close();render();toast(`Đã lưu ${done} món vào bữa ${meal} (${nf(kcal,0)} kcal).`)}
 catch(err){V79.err=(done?`Đã lưu ${done} món, còn lại chưa lưu được. `:'')+errMsg(err);if(done)render();if(V79.phase)v79draw()}finally{V79.busy=false}}

document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v79],[data-v79-meal]');if(!b||V79.busy)return;const a=b.dataset.v79,li=b.closest('.v79-item'),x=li&&V79.items[Number(li.dataset.i)];
 if(b.dataset.v79Meal){V79.meal=b.dataset.v79Meal;v79dlg.querySelectorAll('[data-v79-meal]').forEach(k=>{const on=k===b;k.classList.toggle('on',on);k.setAttribute('aria-pressed',on)});v79dlg.querySelector('[data-v79=save]').textContent=`Lưu vào bữa ${V79.meal}`}
 else if(a==='open'){V79.meal=V53.meal||v53autoMeal();V79.day=v53day();if(v79agreed())v79file.click();else v79show('ask')}
 else if(a==='agree'){V79.agreed=true;try{localStorage.setItem(V79key,'1')}catch(err){}v79close();v79file.click()}
 else if(a==='pick')v79file.click();
 else if(a==='close')v79close();
 else if(a==='add'){V79.items.push({name:'',unit:'',src:'me',portion:1,base:[0,0,null,null]});v79draw();[...v79dlg.querySelectorAll('.v79-name')].pop()?.focus()}
 else if(a==='remove'){V79.items.splice(Number(li.dataset.i),1);v79draw()}
 else if(a==='less'||a==='more'){x.portion=Math.min(4,Math.max(.5,x.portion+(a==='more'?.5:-.5)));v79sync(li,x)}
 else if(a==='save')v79save(b)});
v79dlg.addEventListener('change',e=>{const li=e.target.closest('.v79-item'),x=li&&V79.items[Number(li.dataset.i)];if(!x)return;
 if(e.target.matches('[data-v79-name]')){const f=v79find(e.target.value);x.name=f?f[1]:e.target.value.trim();if(f){x.src='app';x.unit=f[2];x.base=f.slice(3,7)}else{x.src='me';x.unit=''}e.target.value=x.name;v79sync(li,x)}
 // Sửa tổng calo của món thì đạm, bột đường, béo đổi theo cùng tỉ lệ.
 else if(e.target.matches('[data-v79-kcal]')){const k=Math.min(15000,Math.max(0,n(e.target.value)||0)),old=v79kcal(x);if(k!==old){x.base=old>0?x.base.map(v=>v==null?null:v*k/old):[k/x.portion,...x.base.slice(1)];x.src='me';x.unit=''}v79sync(li,x)}});

// ===== V8.1 · Giao diện mới (ui.css), cơ thể 3D, ảnh món trong phần tự nhập =====
const V81={ver:(document.currentScript?.src||'').split('?')[1]||'',lib:null,fail:false,view:{},angle:{},zoom:{},info:{},ring:{},more:false,photo:null,draft:{},ai:false,keys:null,keysOf:'',cache:new Map(),seq:0};

// ---------- Cơ thể 3D dạng khối: thay hình 2D ở phần mục tiêu và phần so sánh. Máy không chạy được 3D thì dùng lại hình 2D. ----------
const V81tint={up:[.05,.36,.17,.85],down:[.62,.25,.04,.85],keep:[.07,.27,.40,.85],heat:[1,.42,.02,1]};
const v81front=m=>V6anchor.front.some(a=>a[0]===m),v81both=m=>v81front(m)&&V6anchor.back.some(a=>a[0]===m);
// Bài kéo về người và bài vai sau đều dùng cơ dưới gai, cơ tròn quanh bả vai: tính thêm cho khối lưng trên.
for(const k in V6ex)if(/^(lats|delt) traps/.test(V6ex[k]))V6ex[k]+=' upback';
for(const x of V6lab)if(/^(lats|delt) traps/.test(x[1]))x[1]+=' upback';
// Mặt trước cẳng chân không phải bắp chân: mô hình không tô, không cho chọn vùng đó.
const v81has=m=>V6anchor.front.some(a=>a[0]===m)||V6anchor.back.some(a=>a[0]===m);
function v81lib(){return V81.lib??=new Promise((ok,no)=>{const s=document.createElement('script');s.src=`anatomy/viewer.bundle.js${V81.ver?'?'+V81.ver:''}`;s.onload=()=>ok(window.createTarget);s.onerror=()=>{s.remove();V81.lib=null;no(Error('viewer'))};document.head.append(s)})}
// Cột trái: số đo theo từng vòng cơ thể. [cột số đo, tên, tâm x, cao, tâm z, nửa ngang, nửa dày] tính bằng mét trên mô hình.
const V81rings=[['shoulder_cm','Vòng vai',0,1.35,-.011,.228,.103],['chest_cm','Vòng ngực',0,1.285,-.003,.163,.122],['arm_cm','Vòng tay',.196,1.22,-.036,.036,.044],['waist_cm','Vòng eo',0,1.06,.015,.121,.098],['hip_cm','Vòng mông',0,.875,-.033,.161,.083],['thigh_cm','Vòng đùi',.088,.72,-.015,.076,.066],['calf_cm','Vòng bắp chân',.074,.35,-.041,.052,.052]];
const v81name=k=>V81rings.find(x=>x[0]===k)[1],v81of=k=>Object.keys(V6M).filter(m=>V6M[m][1]===k&&v81has(m));
// Cột phải: tên từng cơ của mặt đang nhìn. [cơ, tên, vị trí dọc %].
const V81names={front:[['delt','Vai',10],['chest','Ngực',20],['biceps','Tay trước',30],['forearm','Cẳng tay',40],['obliques','Lườn',50],['abs','Bụng',60],['quads','Đùi trước',72]],
 back:[['traps','Cầu vai',7],['delt','Vai sau',16.5],['upback','Lưng trên',26],['triceps','Tay sau',35.5],['lats','Lưng xô',45],['lowerback','Lưng dưới',54.5],['glutes','Mông',64],['hams','Đùi sau',73.5],['calves','Bắp chân',83]]};
// Bài tập cho một cơ: bài trong giáo án trước, bài khác cùng cơ sau; bài tập chính cho cơ đó luôn đứng trên. Bỏ cardio và bài người dùng cần tránh.
function v81moves(m,max){const bad=new Set(v37prefs().avoid.flatMap(k=>V37avoid[k]?V37avoid[k][1]:[])),plan=new Map(),ok=e=>V3ex[e]&&v74strength(e)&&v6musclesOf(e).includes(m),top=e=>v6musclesOf(e)[0]===m;
 for(const d of v4plan())for(const e of d.ex)if(ok(e)){const x=plan.get(e)||{e,n:0,sets:0};x.n++;x.sets+=d.rx?.[e]?.sets||0;plan.set(e,x)}
 const mine=[...plan.values()].sort((a,b)=>top(b.e)-top(a.e)||b.sets-a.sets),more=Object.keys(V6ex).filter(e=>ok(e)&&!plan.has(e)&&!bad.has(e)).sort((a,b)=>top(b)-top(a)).map(e=>({e,n:0}));
 const main=[...mine,...more].filter(x=>top(x.e));return [...main,...[...mine,...more].filter(x=>!top(x.e)).slice(0,Math.max(0,3-main.length))].slice(0,max)}
function v81moveRow(x){return `<details class="v81-mv" data-v81-mv="${esc(x.e)}"><summary><span><b>${esc(x.e)}</b><small>${x.n?`Trong giáo án · ${x.n} buổi/tuần${x.sets?` · ${x.sets} hiệp`:''}`:'Bài thay thế, chưa có trong giáo án'}</small></span>${I('chevronDown','sm')}</summary></details>`}
// Thẻ khi chọn một cơ hoặc một vòng đo. Thứ tự: số đo, mốc từng tháng, rồi bài tập cho cơ đó.
function v81card(title,sub,r,ms,heat){const one=ms.length===1,name=v81name(r.k).toLowerCase(),low=m=>V6M[m][0].replace('Cơ ',''),back=one&&['lats','upback'].includes(ms[0]);
 const moves=ms.map(m=>{const l=v81moves(m,one?5:2),s=heat[m]||0;return `<div class="v81-mvs"><p><b>${one?`Bài tập cho cơ ${low(m)}`:low(m).replace(/^./,c=>c.toUpperCase())}</b><span>7 ngày qua: ${s?nf(s,0)+' hiệp':'chưa tập'}</span></p>${l.map(v81moveRow).join('')}</div>`}).join('');
 return `<div class="v6-detail ${V81.more?'more':''}"><div class="v6-detail-h"><b>${title}</b><span>${sub}</span><button type="button" class="v81-more" data-v81-more aria-expanded="${V81.more}" aria-controls="v81-rest">Chi tiết ${I('chevronDown','sm')}</button><button type="button" class="v51-icon" data-v81-unring aria-label="Đóng">×</button></div>${r.now!=null?`<div class="v6-trio"><div><small>Hiện tại</small><b>${nf(r.now)}</b></div><div><small>Dự báo ${V3.months} th</small><b>${r.f!=null?nf(r.f):'—'}</b></div><div><small>Mục tiêu</small><b>${r.t!=null?nf(r.t):'—'}</b></div></div>`:`<p class="muted small">Chưa có số đo ${name}.</p>`}<div class="v81-rest" id="v81-rest">${back?'<p class="small muted">Lưng được theo dõi qua vòng ngực, vì thước dây vòng qua cả ngực và lưng.</p>':''}${v6monthly(r)}<button type="button" class="btn btn-ghost btn-sm" data-v6-open="measure" data-v6-focus="[name=${r.k}]">${I('plus','sm')} Ghi ${name} mới</button>${one?'':'<p class="v81-mvh"><b>Bài tập cho các cơ trong vòng này</b></p>'}${moves}</div></div>`}
// Mở một bài: hiện cách tập và video. Chỉ tải video khi mở.
document.addEventListener('toggle',e=>{const d=e.target;if(!d.matches?.('.v81-mv'))return;const old=d.querySelector('.v81-mvb');if(!d.open){old?.remove();return}if(old)return;const t=d.dataset.v81Mv;d.insertAdjacentHTML('beforeend',`<div class="v81-mvb"><p class="small">${esc(V3ex[t][3]||'')}</p>${v39player(t)}</div>`)},true);
const v81back=id=>Math.cos(V81.view[id]?.api?.angle??V81.angle[id]??0)<0;
const _v81widget=v6bodyWidget;
// Người dùng chọn hiện cả hai, chỉ số đo hoặc chỉ tên cơ; máy nhớ lựa chọn này.
const V81show=[['all','Cả hai'],['size','Số đo'],['name','Tên cơ']],V81showKey='vibuff-body-show';
try{V81.show=localStorage.getItem(V81showKey)}catch(e){}if(!V81show.some(x=>x[0]===V81.show))V81.show='all';
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v81-show]');if(!b||V81.show===b.dataset.v81Show)return;V81.show=b.dataset.v81Show;try{localStorage.setItem(V81showKey,V81.show)}catch(err){}render()});
v6bodyWidget=function(id,info){if(V81.fail)return _v81widget(id,info);
 const train=id==='prog'&&V6.bodyMode==='train',P=id==='prog'?v6plan():null,sel=V6.sel[id]||'',ring=sel?'':V81.ring[id]||'',tint={};
 for(const m in V6M){if(!v81has(m))continue;const c=info.color(m),t=V81tint[c.cls];if(ring)tint[m]=V6M[m][1]===ring?[.05,.62,.30,1]:t?[...t.slice(0,3),t[3]*.3]:[0,0,0,0];else if(t)tint[m]=[...t.slice(0,3),t[3]*(c.op?Number(c.op):1)]}V81.info[id]={tint};
 const delta=r=>r.dl?`<em class="${r.st}">${r.dl>0?'+':'−'}${nf(Math.abs(r.dl))}</em>`:'';
 const val=k=>{if(P)return P[k].now==null?'<b class="no">chưa đo</b>':`<b>${nf(P[k].now)}<i>${P[k].u}</i>${delta(P[k])}</b>`;const x=info.label(v81of(k)[0]);return x==='—'?'<b class="no">chưa đo</b>':`<b>${esc(x.replace(' cm',''))}<i>cm</i></b>`};
 const col=V81.show==='name'?'':V81rings.map(([k,t])=>`<button type="button" class="v81-lab ${ring===k?'on':sel&&V6M[sel][1]===k?'rel':''}" data-v81-ring="${k}" aria-pressed="${ring===k}"><small>${t}</small>${val(k)}</button>`).join('');
 const rear=v81back(id),names=V81.show==='size'?'':['front','back'].map(s=>V81names[s].map(([m,t,y])=>`<button type="button" class="v81-nm ${s} ${train?'':info.color(m).cls||''} ${sel===m?'on':ring&&V6M[m][1]===ring?'rel':''}" style="top:${y}%" data-v81-nm="${m}" aria-pressed="${sel===m}">${t}${train?`<small>${info.label(m)}</small>`:''}</button>`).join('')).join('');
 return `<div class="v81-body" data-v81="${id}"><div class="v81-stage ${V81.zoom[id]?'zoomed':''} ${rear?'rear':''}" data-v81-slot="${id}"><p role="status">Đang tải mô hình cơ thể…</p><svg class="v81-lines" aria-hidden="true"></svg><div class="v81-col">${col}</div>${names}${sel?`<div class="v81-tag"><b>${V6M[sel][0]}</b><span>${esc(info.label(sel))}</span></div>`:''}</div>
 <div class="v81-show" role="group" aria-label="Hiện trên mô hình"><span>Hiện</span><div class="v6-seg">${V81show.map(([k,t])=>`<button type="button" class="${V81.show===k?'on':''}" data-v81-show="${k}" aria-pressed="${V81.show===k}">${t}</button>`).join('')}</div></div>
 <div class="v81-ctrl"><button type="button" data-v81-turn="0">Trước</button><button type="button" data-v81-turn="1">Sau</button><button type="button" data-v81-zoom aria-pressed="${!!V81.zoom[id]}" ${sel?'':'disabled'}>${V81.zoom[id]?'Toàn thân':'Phóng to cơ'}</button></div>
 <p class="v81-src">Kéo để xoay, chạm vào cơ để chọn. Hình theo <a href="anatomy/LICENSE.txt" target="_blank" rel="noopener">BodyParts3D © DBCLS, CC BY 4.0</a>, đã chỉnh sửa.</p></div>`};
// Bên trái: vòng đo ôm quanh người, vòng đang chọn có đường nối từ ô số đo. Bên phải: đường nối từ tên cơ tới đúng cơ đó. Vẽ lại theo góc xoay.
function v81lines(id){const v=V81.view[id],st=v?.canvas.parentElement,g=st?.querySelector('.v81-lines');if(!v?.api||!g||V81.zoom[id])return;const back=v81back(id),dx=v.canvas.offsetLeft,f=x=>x.toFixed(1);st.classList.toggle('rear',back);
 const cls=el=>el.classList.contains('on')?'on':el.classList.contains('rel')?'rel':'';let o='';
 for(const [k,,...c] of V81rings){const el=st.querySelector(`[data-v81-ring="${k}"]`),p=el&&v.api.ring(c,true);if(!p)continue;const [x,y,w]=[p[0]+dx,p[1],p[2]+2],col=el.offsetParent,ey=el.offsetTop+(col===st?0:col.offsetTop)+el.offsetHeight/2,ex=(col===st?0:col.offsetLeft)+el.offsetLeft+el.offsetWidth;
  o+=`<g class="ring ${cls(el)}">${cls(el)?`<path d="M${f(ex)} ${f(ey)}h5L${f(x-w)} ${f(y)}"/>`:''}<path class="arc" d="M${f(x-w)} ${f(y)}A${f(w)} ${f(Math.min(w*.2,13))} 0 0 0 ${f(x+w)} ${f(y)}"/></g>`}
 for(const [m] of V81names[back?'back':'front']){const el=st.querySelector(`.${back?'back':'front'}[data-v81-nm="${m}"]`),p=el&&v.api.at(m,false);if(!p)continue;
  o+=`<g class="${cls(el)}"><path d="M${el.offsetLeft} ${f(el.offsetTop+el.offsetHeight/2)}h-5L${f(p[0]+dx)} ${f(p[1])}"/><circle r="2.6" cx="${f(p[0]+dx)}" cy="${f(p[1])}"/></g>`}
 g.innerHTML=o}
function v81close(id){const v=V81.view[id];if(!v)return;V81.angle[id]=v.api.angle;v.api.close();v.canvas.remove();delete V81.view[id]}
function v81pick(id,m,ring){V6.sel[id]=m||null;V81.ring[id]=ring||null;V81.more=false;if(!m)V81.zoom[id]=false;else if(!v81both(m)){const v=V81.view[id],a=v?v.api.angle:V81.angle[id]||0,seen=Math.cos(a)>0;if(seen!==v81front(m)){V81.angle[id]=v81front(m)?0:Math.PI;v?.api.turn(V81.angle[id])}}render();
 // Dòng số đo nằm ngay dưới mô hình. Chỉ nhích trang khi nó hoặc phần đầu mô hình bị khuất, và không bao giờ đẩy mô hình ra khỏi màn hình.
 const card=(m||ring)&&id==='prog'&&document.querySelector('.v6-bodycard'),d=card&&card.querySelector('.v6-detail'),st=card&&card.querySelector('.v81-stage');if(!d||!st)return;
 const nav=document.querySelector('.bottom-nav')?.getBoundingClientRect(),end=nav?.height?nav.top:innerHeight,top=st.getBoundingClientRect().top-8,over=d.getBoundingClientRect().bottom+8-end,by=top<0?top:Math.max(0,Math.min(over,top));
 if(Math.abs(by)>1)scrollBy({top:by,behavior:V71.calm.matches?'auto':'smooth'})}
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v81-more]');if(!b)return;V81.more=!V81.more;b.setAttribute('aria-expanded',V81.more);b.closest('.v6-detail').classList.toggle('more',V81.more)});
// Khung vẽ được giữ lại và chuyển sang trang vừa vẽ lại, để không phải dựng lại mô hình sau mỗi cú chạm.
function v81mount(){for(const id of ['prog','prof']){const slot=document.querySelector(`[data-v81-slot="${id}"]`);if(!slot||slot.closest('details:not([open])')){v81close(id);continue}
  if(!window.createTarget){v81lib().then(v81mount).catch(v81broken);continue}
  let v=V81.view[id];if(!v){const canvas=document.createElement('canvas');canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Mô hình cơ 3D. Phím mũi tên trái, phải để xoay.');v=V81.view[id]={canvas,ready:false};slot.prepend(canvas);
   try{v.api=window.createTarget(canvas,m=>v81has(m)&&v81pick(id,V6.sel[id]===m?null:m),V81.angle[id]||0,{zoom:!!V81.zoom[id],onframe:()=>v81lines(id),onready:()=>{v.ready=true;v.canvas.parentElement?.classList.add('ready')},onerror:v81broken})}catch(err){delete V81.view[id];v81broken(err);return}}
  else if(v.canvas.parentElement!==slot)slot.prepend(v.canvas);
  slot.classList.toggle('ready',v.ready);const f=V81.info[id];v.api.tint(f.tint);v.api.paint(V6.sel[id]||'');if(v.api.zoom!==!!V81.zoom[id])v.api.focus(!!V81.zoom[id]);v81lines(id)}}
function v81broken(err){if(V81.fail)return;console.warn('Không mở được mô hình 3D:',err);for(const id in V81.view)if(V81.view[id].api)v81close(id);V81.fail=true;render();setTimeout(()=>V81.fail=false,60000)}
document.addEventListener('toggle',e=>{if(e.target.querySelector?.('[data-v81-slot]'))v81mount()},true);
document.addEventListener('click',e=>{if(e.target.closest?.('[data-v81-unring]')){v81pick('prog',null);return}const b=e.target.closest?.('[data-v81-ring],[data-v81-nm]');if(!b)return;const id=b.closest('[data-v81]').dataset.v81,{v81Ring:k,v81Nm:m}=b.dataset;
 k?v81pick(id,null,V81.ring[id]===k?null:k):v81pick(id,V6.sel[id]===m?null:m)});
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v81-turn],[data-v81-zoom]');if(!b)return;const id=b.closest('[data-v81]').dataset.v81,v=V81.view[id];
 if(b.dataset.v81Turn){V81.angle[id]=b.dataset.v81Turn==='1'?Math.PI:0;v?.api.turn(V81.angle[id]);return}
 V81.zoom[id]=!V81.zoom[id];b.closest('[data-v81]').querySelector('.v81-stage').classList.toggle('zoomed',V81.zoom[id]);b.setAttribute('aria-pressed',V81.zoom[id]);b.textContent=V81.zoom[id]?'Toàn thân':'Phóng to cơ';v?.api.focus(V81.zoom[id])});

// ---------- Ảnh món: chỉ nằm trong IndexedDB của máy này, không gửi lên máy chủ ----------
const v81uid=()=>state.user?.id||'',v81key=id=>v81uid()+'|'+id;
function v81db(mode,fn){return new Promise((ok,no)=>{const o=indexedDB.open('vibuff_anh_mon',1);o.onupgradeneeded=()=>o.result.createObjectStore('anh');o.onerror=()=>no(o.error);
 o.onsuccess=()=>{const db=o.result,t=db.transaction('anh',mode),r=fn(t.objectStore('anh'));t.oncomplete=()=>{db.close();ok(r?.result)};t.onabort=t.onerror=()=>{db.close();no(t.error)}}})}
async function v81shrink(src,max=900){const img=new Image();img.src=src;await img.decode();const k=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.naturalWidth*k));c.height=Math.max(1,Math.round(img.naturalHeight*k));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}
async function v81put(id,url){const k=v81key(id);try{const u=await v81shrink(url);await v81db('readwrite',s=>s.put(u,k));V81.keys?.add(k);V81.cache.set(k,u);return true}catch(err){console.warn('Không lưu được ảnh món:',err);return false}}
function v81drop(id){const k=v81key(id);V81.keys?.delete(k);V81.cache.delete(k);v81db('readwrite',s=>s.delete(k)).catch(()=>{})}
function v81wipe(){const u=v81uid();if(!u)return;V81.keys=new Set();V81.cache.clear();v81db('readwrite',s=>s.delete(IDBKeyRange.bound(u+'|',u+'|\uffff'))).catch(()=>{})}
function v81thumb(r){const k=v81key(r.id);if(!V81.keys?.has(k)||V81.keysOf!==v81uid())return '';const u=V81.cache.get(k);return `<button type="button" class="v81-thumb" data-v81-pic="${esc(r.id)}" aria-label="Xem ảnh ${esc(r.food_name)}">${u?`<img src="${u}" alt="">`:I('camera','sm')}</button>`}
async function v81pics(){const u=v81uid();if(V81.keysOf!==u){V81.keysOf=u;V81.keys=null;V81.cache.clear();try{const ks=await v81db('readonly',s=>s.getAllKeys(IDBKeyRange.bound(u+'|',u+'|\uffff')));if(v81uid()!==u)return;V81.keys=new Set(ks);if(ks.length)render()}catch(err){V81.keys=new Set()}return}
 const need=[...document.querySelectorAll('[data-v81-pic]')].filter(b=>!b.querySelector('img'));for(const b of need){const k=v81key(b.dataset.v81Pic);try{const url=await v81db('readonly',s=>s.get(k));if(!url||v81uid()!==u)continue;if(V81.cache.size>60)V81.cache.clear();V81.cache.set(k,url);b.innerHTML=`<img src="${url}" alt="">`}catch(err){}}}

// ---------- Ô ảnh trong phần "Món khác, tự nhập calo" ----------
const v81file=document.createElement('input');v81file.type='file';v81file.accept='image/*';v81file.hidden=true;v81file.id='v81-file';document.body.append(v81file);
const v81canAI=()=>v79demo()||V79.ready;
function v81photoBox(){const p=V81.photo;if(!p)return `<button type="button" class="v81-add" data-v81-act="pick">${I('camera')}<span><b>Chụp hoặc chọn ảnh món</b><small>Không bắt buộc. Ảnh chỉ lưu trên máy này.</small></span></button>`;
 return `<div class="v81-prev"><img src="${p.url}" alt="Ảnh món bạn vừa chọn"><div><button type="button" class="btn btn-ghost btn-sm" data-v81-act="pick">Đổi ảnh</button><button type="button" class="btn btn-ghost btn-sm" data-v81-act="remove">Bỏ ảnh</button></div></div>${v81canAI()?`<button type="button" class="btn btn-ghost v81-ai" data-v81-act="ai" ${!v79demo()&&V79.left===0?'disabled':''}>${I('camera','sm')} ${!v79demo()&&V79.left===0?'Hết lượt AI hôm nay':'Để AI đoán món và calo'}</button>`:''}`}
function v81paintBox(){const b=document.getElementById('v81-photo');if(b)b.innerHTML=v81photoBox()}
function v81clearForm(){V81.photo=null;V81.draft={};V81.ai=false}
const _v81nutrition=nutritionPage;
nutritionPage=function(){return v6dom(_v81nutrition(),r=>{const f=r.querySelector('#v53-form');if(!f)return;const d=document.createElement('div');d.id='v81-photo';d.innerHTML=v81photoBox();f.prepend(d);
 f.querySelectorAll('input[name]').forEach(i=>{const v=V81.draft[i.name];if(v)i.setAttribute('value',v)})})};
const _v81slot=v79slot;v79slot=function(){_v81slot();if(V81.photo)v81paintBox()};
document.addEventListener('input',e=>{if(e.target.form?.id==='v53-form'&&e.target.name)V81.draft[e.target.name]=e.target.value});
v81file.addEventListener('change',async()=>{const f=v81file.files?.[0];v81file.value='';if(!f)return;const seq=++V81.seq;try{const url=await v79shrink(f);if(seq!==V81.seq||!state.user)return;V81.photo={file:f,url};v81paintBox()}catch(err){toast(errMsg(err),true)}});
function v81guess(){V81.ai=true;V79.meal=V53.meal||v53autoMeal();V79.day=v53day();if(v79agreed())v79read(V81.photo.file);else v79show('ask')}
const v81dlg=document.createElement('dialog');v81dlg.className='v79-dlg v81-dlg';v81dlg.setAttribute('aria-labelledby','v81-title');document.body.append(v81dlg);
function v81open(id){const r=state.records.nutrition_entries.find(x=>String(x.id)===String(id)),u=V81.cache.get(v81key(id));if(!r||!u)return;
 v81dlg.innerHTML=`<header><h2 id="v81-title">${esc(r.food_name)}</h2><button type="button" class="v79-x" data-v81-act="close" aria-label="Đóng">${I('close','sm')}</button></header><img src="${u}" alt="Ảnh ${esc(r.food_name)}"><p class="muted small">${esc(r.meal_type||'')} · ${dateNice(r.logged_on)} · ${nf(r.calories,0)} kcal · ${nf(r.protein_g,0)} g đạm</p><footer><button type="button" class="btn btn-ghost" data-v81-act="unpic" data-id="${esc(r.id)}">Xóa ảnh, giữ món</button></footer>`;v81dlg.showModal()}
document.addEventListener('click',e=>{const pic=e.target.closest?.('[data-v81-pic]');if(pic){v81open(pic.dataset.v81Pic);return}
 const b=e.target.closest?.('[data-v81-act]'),a=b?.dataset.v81Act;if(!a)return;
 if(a==='pick')v81file.click();else if(a==='remove'){V81.photo=null;V81.seq++;v81paintBox()}else if(a==='ai'&&V81.photo)v81guess();else if(a==='close')v81dlg.close();else if(a==='unpic'){v81drop(b.dataset.id);v81dlg.close();render()}});
v81dlg.addEventListener('click',e=>{if(e.target===v81dlg)v81dlg.close()});
// Lần đầu dùng AI từ ô ảnh này: đồng ý xong thì đọc luôn ảnh đã chọn, không bắt chọn lại.
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-v79]');if(!b)return;if(b.dataset.v79==='open')V81.ai=false;
 if(b.dataset.v79==='agree'&&V81.ai&&V81.photo){e.stopImmediatePropagation();e.preventDefault();V79.agreed=true;try{localStorage.setItem(V79key,'1')}catch(err){}v79read(V81.photo.file)}},true);

// ---------- Trang và lời chào theo giao diện 8.1 ----------
// Mô hình với số đo toàn thân đứng ngay đầu trang Cơ thể, trên biểu đồ.
const _v81progress=progressPage;
progressPage=function(){return v6dom(_v81progress(),r=>{const h=r.querySelector('.v7-body'),b=r.querySelector('.v6-bodycard');if(h&&b)h.after(b)})};
const _v81layout=pageLayout;
pageLayout=function(){return _v81layout().replace('<main class="main','<main data-view="'+esc(state.page)+'" class="main')};
const _v81render=render;
render=function(){_v81render();if(!state.user){v81clearForm();if(v81dlg.open)v81dlg.close()}v81mount();if(state.page==='nutrition'&&state.user)v81pics()};

// ===== V8.2 · Giáo án và thực đơn tính theo số đo của từng người =====
// Hiệp, rep, giờ nghỉ đi theo từng bài. Nhóm cơ yếu hơn so với chính người đó được thêm hiệp và tập sớm hơn trong khối bài.
// Cơ sở: ACSM (mỗi nhóm cơ ≥ 2 buổi/tuần, khoảng 10 hiệp/tuần, sức mạnh tập nặng, tăng tạ 2–10% khi vượt số rep).
// Bài tạ đơn, xà và cáp dùng trong khung V-Taper.
Object.assign(V3ex,{
 'Incline Dumbbell Press':['sh5ZsRpEZCw','Ngực trên','push','Ghế dốc khoảng 30 độ, khuỷu chếch 45 độ so với thân, hạ tạ chậm đến ngang ngực trên.'],
 'Dumbbell Lateral Raise':['XPPfnSEATJA','Vai giữa','raise','Khuỷu hơi gập, nâng sang hai bên đến ngang vai, hạ chậm, không vung người.'],
 'Pull-up':['1tMGsagFxXg','Lưng xô','pull','Treo thẳng tay, kéo khuỷu xuống sát sườn, hạ hết biên độ. Chưa đủ rep thì đổi sang máy trợ lực.'],
 'One-arm Cable Pulldown':['M9xUoJYtXtc','Lưng xô','pull','Kéo khuỷu xuống hông từng bên, thân không xoay, trả dây chậm.'],
 'Incline Dumbbell Curl':['e3zNNfjJszA','Tay trước','curl','Ngả ghế 45–60 độ, để tay duỗi hết phía sau thân rồi cuốn lên, khuỷu đứng yên.'],
 'Hammer Curl':['CFBZ4jN1CMI','Tay trước','curl','Lòng bàn tay hướng vào nhau, khuỷu sát thân, không vung người.'],
 'Dumbbell Shoulder Press':['JmJzqda_0XQ','Vai','push','Lưng áp đệm, khuỷu hơi đưa ra trước, đẩy lên không ưỡn lưng.'],
 'Overhead Cable Triceps Extension':['AUsSlsBu5eg','Tay sau','push','Quay lưng vào cáp, khuỷu cố định cạnh đầu, duỗi hết tay rồi trả chậm.'],
 'Hanging Knee Raise':['l7OroezzX9k','Bụng dưới','raise','Treo xà, cuộn hông kéo gối lên ngang bụng, hạ chậm, không đu người.']});
Object.assign(V6ex,{'Incline Dumbbell Press':'chest delt triceps','Dumbbell Lateral Raise':'delt','Pull-up':'lats biceps','One-arm Cable Pulldown':'lats biceps','Incline Dumbbell Curl':'biceps','Hammer Curl':'biceps forearm','Dumbbell Shoulder Press':'delt triceps traps','Overhead Cable Triceps Extension':'triceps','Hanging Knee Raise':'abs obliques'});
for(const [a,b,eq] of [['Incline Dumbbell Press','Incline Machine Press','Máy'],['Dumbbell Lateral Raise','Machine Lateral Raise','Máy'],['Pull-up','Assisted Pull-up Machine','Máy trợ lực'],['One-arm Cable Pulldown','Half-kneeling Cable Pulldown','Máy cáp'],['Incline Dumbbell Curl','Preacher Curl Machine','Máy'],['Hammer Curl','Cable Bicep Curl','Máy cáp'],['Dumbbell Shoulder Press','Shoulder Press Machine','Máy'],['Romanian Deadlift','Cable Pull-through','Máy cáp'],['Hanging Knee Raise',"Captain's Chair Knee Raise",'Ghế nâng gối']]){const v=V3ex[b];alternatives[a]=[b,eq,v[2],v[3],v[2]]}
V37avoid.shoulder[1].push('Dumbbell Shoulder Press','Dumbbell Lateral Raise','Cable Lateral Raise','Overhead Cable Triceps Extension');
Object.assign(V37swap,{'Dumbbell Shoulder Press':'Reverse Pec Deck','Dumbbell Lateral Raise':'Reverse Pec Deck','Cable Lateral Raise':'Reverse Pec Deck','Overhead Cable Triceps Extension':'Triceps Pushdown'});

// ---------- Khung V-Taper cho người đã tập quen: [bài, hiệp, rep thấp, rep cao] ----------
// V8.4: mỗi bài tối đa 3 hiệp. Số hiệp dư chuyển sang bài khác, nên buổi tập có 6–7 bài nhưng tổng số hiệp gần như cũ.
// Hai bài trong cùng buổi không được trùng bài thay thế (alternatives), vì tích bài này sẽ tính luôn bài kia.
const V82day={
 push1:['Ngực, vai & tay sau A',2,0,[['Incline Dumbbell Press',3,6,10],['Machine Chest Press',3,8,12],['Cable Chest Fly',3,12,15],['Dumbbell Lateral Raise',3,12,20],['Triceps Pushdown',3,10,15],['Cable Reverse Fly',2,12,20]]],
 pull1:['Lưng & tay trước A',2,1,[['Pull-up',3,6,10],['Chest-supported Row Machine',3,8,12],['One-arm Cable Pulldown',3,10,12],['Reverse Pec Deck',3,12,20],['Incline Dumbbell Curl',3,10,12],['Cable Wrist Curl',2,12,15]]],
 leg1:['Chân & bụng A',2,0,[['Hack Squat Machine',3,6,10],['Romanian Deadlift',3,8,10],['Leg Extension',3,12,15],['Standing Calf Raise',3,10,15],['Cable Crunch',3,10,15],['Hip Abduction Machine',2,12,15]]],
 push2:['Vai, ngực & tay sau B',2,1,[['Dumbbell Shoulder Press',3,8,10],['Incline Machine Press',3,8,12],['Cable Lateral Raise',3,12,20],['Pec Deck Fly',2,12,15],['Overhead Cable Triceps Extension',3,10,15],['Seated Lateral Raise',2,15,20]]],
 pull2:['Lưng, vai & tay trước B',2,1,[['Lat Pulldown',3,8,12],['Seated Cable Row',3,8,12],['Straight-arm Pulldown',3,12,15],['Machine Lateral Raise',3,15,20],['Hammer Curl',3,10,12],['Face Pull',2,12,20]]],
 leg2:['Chân, mông & bụng B',2,0,[['Leg Press',3,10,12],['Hip Thrust Machine',3,8,12],['Seated Leg Curl',3,10,15],['Seated Calf Raise',3,12,15],['Hanging Knee Raise',3,10,15],['Pallof Press',2,10,15]]],
 up1:['Thân trên A',3,1,[['Incline Dumbbell Press',3,6,10],['Pull-up',3,6,10],['Chest-supported Row Machine',3,8,12],['Dumbbell Lateral Raise',3,12,20],['Triceps Pushdown',3,10,15],['Incline Dumbbell Curl',3,10,12],['Reverse Pec Deck',2,12,20]]],
 up2:['Thân trên B',3,1,[['Dumbbell Shoulder Press',3,8,10],['Lat Pulldown',3,8,12],['Incline Machine Press',3,8,12],['Cable Lateral Raise',3,12,20],['Overhead Cable Triceps Extension',3,10,15],['Hammer Curl',3,10,12],['Seated Cable Row',2,10,12]]]};
const V82week={4:['leg1','up1','leg2','up2'],5:['push1','pull1','leg1','up2','leg2'],6:['push1','pull1','leg1','push2','pull2','leg2']};

// ---------- Nhóm cơ ưu tiên ----------
// m: cơ chính của bài. pool: bài có thể đổi vào, theo phần thân của buổi. pain: đau khớp này thì không dồn thêm hiệp.
const V82g={
 vai:{n:'Vai',k:'shoulder_cm',m:['delt'],pain:'shoulder',pool:{up:['Machine Lateral Raise','Reverse Pec Deck'],push:['Machine Lateral Raise'],pull:['Reverse Pec Deck']}},
 nguc:{n:'Ngực',k:'chest_cm',m:['chest'],pool:{up:['Pec Deck Fly'],push:['Pec Deck Fly']}},
 lung:{n:'Lưng xô',m:['lats'],pool:{up:['Straight-arm Pulldown'],pull:['Straight-arm Pulldown']}},
 tay:{n:'Tay',k:'arm_cm',m:['biceps','triceps'],pool:{up:['Preacher Curl Machine','Triceps Pushdown'],push:['Triceps Pushdown'],pull:['Preacher Curl Machine']}},
 dui:{n:'Đùi',k:'thigh_cm',m:['quads','hams'],pain:'knee',pool:{low:['Leg Extension','Seated Leg Curl']}},
 mong:{n:'Mông',m:['glutes'],pain:'back',pool:{low:['Hip Abduction Machine','Hip Thrust Machine']}},
 bap:{n:'Bắp chân',k:'calf_cm',m:['calves'],pool:{}}};
const V82part={full:['up','low'],fa:['up','low'],fb:['up','low'],a:['up','low'],b:['up','low'],c:['up','low'],l1:['low'],l2:['low'],u1:['up'],u2:['up'],push:['push'],push2:['push'],pull:['pull'],pull2:['pull'],push1:['push'],pull1:['pull'],leg1:['low'],leg2:['low'],up1:['up'],up2:['up']};
const V82comp=new Set(['Leg Press','Hack Squat Machine','Goblet Squat','Romanian Deadlift','Hip Thrust Machine','Machine Chest Press','Incline Machine Press','Incline Dumbbell Press','Shoulder Press Machine','Dumbbell Shoulder Press','Lat Pulldown','Assisted Pull-up Machine','Pull-up','Seated Cable Row','Chest-supported Row Machine']);
const v82hits=(g,ex)=>V82g[g].m.includes(v6musclesOf(ex)[0]);
const v82pct=x=>Math.round(x*100)+'%';
// So từng vòng với mốc theo chiều cao (V38grow.gain), rồi so với mức trung bình của chính người đó.
function v82sites(d=v38data()){const H=goalNumber(d.height_cm,100,260),out=[];if(H)for(const [g,x] of Object.entries(V82g)){const c=x.k&&n(d[x.k]);if(c)out.push({g,c,ref:V38grow.gain[x.k]*H,q:c/(V38grow.gain[x.k]*H)})}
 return {H,out,mean:out.length?out.reduce((a,x)=>a+x.q,0)/out.length:null}}
function v82focus(){const p=v37prefs(),pick=p.focus??'auto',mode=v3mode(),d=v38data(),{H,out,mean}=v82sites(d),begin=state.profile?.training_level!=='experienced',w=goalNumber(d.waist_cm,30,250);
 const f={pick,list:[],waist:w&&H?w/H:null,sites:out,missing:Object.values(V82g).filter(x=>x.k&&!n(d[x.k])).map(x=>'vòng '+x.n.toLowerCase())};
 if(pick==='none')return f;
 const hurt=g=>V82g[g].pain&&p.avoid.includes(V82g[g].pain),slots=mode==='cut'||mode==='health'?1:2;
 if(Array.isArray(pick)){f.list=pick.filter(g=>V82g[g]&&!hurt(g)).map(g=>({g,src:'manual',why:'Bạn tự chọn nhóm này.'}));f.hurt=pick.filter(hurt);return f}
 const lag=out.filter(x=>(out.length>=3&&mean-x.q>=.03)||x.q<.93).sort((a,b)=>a.q-b.q).filter(x=>!hurt(x.g)).map(x=>({g:x.g,src:'lag',q:x.q,
  why:`Vòng ${V82g[x.g].n.toLowerCase()} ${nf(x.c)} cm, bằng ${v82pct(x.q)} mốc tham chiếu theo chiều cao (${nf(x.ref)} cm)${out.length>=3&&mean>x.q?`. Trung bình các vòng của bạn là ${v82pct(mean)}`:''}.`}));
 if(mode==='v'){const sh=n(d.shoulder_cm),goal=[['vai',sh&&w?`Mục tiêu V-Taper. Tỉ lệ vai/eo hiện là ${nf(sh/w,2)}.`:'Mục tiêu V-Taper cần vai rộng.'],['lung','Mục tiêu V-Taper cần lưng xô rộng.']].filter(([g])=>!hurt(g)).map(([g,why])=>({g,src:'goal',why}));
  const first=goal[0]&&lag.find(x=>x.g===goal[0].g)||goal[0],other=lag.find(x=>x.g!==first?.g)||goal[1];f.list=[first,other].filter(Boolean)}
 else f.list=lag.slice(0,slots);
 return f}

// ---------- V8.4 · Ít hiệp hơn mỗi bài, nhiều bài hơn ----------
// Bài thêm cho nhóm ưu tiên khi các bài đang có đã đủ 3 hiệp, theo phần thân của buổi.
const V84more={
 vai:{push:['Cable Lateral Raise','Machine Lateral Raise','Seated Lateral Raise','Dumbbell Lateral Raise'],pull:['Face Pull','Reverse Pec Deck','Cable Reverse Fly'],up:['Seated Lateral Raise','Face Pull','Dumbbell Lateral Raise','Reverse Pec Deck','Machine Lateral Raise']},
 nguc:{push:['Low-to-High Cable Fly','Cable Chest Fly','Pec Deck Fly'],up:['Cable Chest Fly','Low-to-High Cable Fly','Pec Deck Fly']},
 lung:{pull:['Single-arm Cable Row','Straight-arm Pulldown','One-arm Cable Pulldown'],up:['Straight-arm Pulldown','One-arm Cable Pulldown','Single-arm Cable Row']},
 tay:{push:['Overhead Cable Triceps Extension','Triceps Pushdown'],pull:['Hammer Curl','Incline Dumbbell Curl','Preacher Curl Machine'],up:['Hammer Curl','Overhead Cable Triceps Extension','Incline Dumbbell Curl','Triceps Pushdown']},
 dui:{low:['Cable Split Squat','Leg Extension','Romanian Deadlift','Seated Leg Curl','Goblet Squat']},
 mong:{low:['Glute Kickback Machine','Hip Abduction Machine','Hip Thrust Machine']},
 bap:{low:['Seated Calf Raise','Standing Calf Raise']}};
// Bài đã có trong tuần thì lần sau đổi sang bài khác cùng nhóm cơ; bài chính nhiều khớp chỉ đổi sang bài nhiều khớp (người đã tập quen; người mới giữ bài cũ để quen động tác).
const V84alt={'Machine Chest Press':['Incline Dumbbell Press','Standing Cable Chest Press'],'Incline Machine Press':['Incline Dumbbell Press','Low-to-High Cable Fly'],'Pec Deck Fly':['Cable Chest Fly','Low-to-High Cable Fly'],
 'Shoulder Press Machine':['Dumbbell Shoulder Press'],'Machine Lateral Raise':['Cable Lateral Raise','Dumbbell Lateral Raise','Seated Lateral Raise'],'Reverse Pec Deck':['Face Pull','Cable Reverse Fly'],
 'Lat Pulldown':['One-arm Cable Pulldown','Pull-up'],'Seated Cable Row':['Single-arm Cable Row','Chest-supported Row Machine'],'Chest-supported Row Machine':['Seated Cable Row'],'Assisted Pull-up Machine':['One-arm Cable Pulldown','Pull-up'],'Straight-arm Pulldown':['One-arm Cable Pulldown'],
 'Preacher Curl Machine':['Hammer Curl','Incline Dumbbell Curl'],'Triceps Pushdown':['Overhead Cable Triceps Extension'],'Cable Wrist Curl':['Cable Reverse Curl'],
 'Leg Press':['Hack Squat Machine','Goblet Squat'],'Hack Squat Machine':['Goblet Squat','Cable Split Squat'],'Seated Leg Curl':['Leg Curl','Romanian Deadlift'],'Hip Thrust Machine':['Romanian Deadlift','Glute Kickback Machine'],'Hip Abduction Machine':['Glute Kickback Machine'],
 'Standing Calf Raise':['Seated Calf Raise'],'Seated Calf Raise':['Standing Calf Raise'],'Ab Crunch Machine':['Cable Crunch','Hanging Knee Raise'],'Pallof Press':['Cable Woodchop','Hanging Knee Raise']};
function v84clash(list,e){const a=alternatives[e]?.[0];return list.some(x=>{const b=alternatives[x]?.[0];return x===e||b===e||a===x||(a&&a===b)})}
function v84vary(plan,bad){const seen=new Set();for(const d of plan)d.ex.forEach((e,i)=>{if(seen.has(e)){const rest=d.ex.filter((_,k)=>k!==i),need=v74groups([e]),c=(V84alt[e]||[]).find(x=>!seen.has(x)&&!bad.has(x)&&!v84clash(rest,x)&&(i>=d.main||!V82comp.has(e)||V82comp.has(x))&&need.every(g=>v74groups([x]).includes(g)));if(c)d.ex[i]=c}seen.add(d.ex[i])})}
// Thêm 1 bài 2 hiệp cho nhóm g vào buổi ít bài nhất còn chỗ (tối đa 7 bài), ưu tiên bài chưa có trong tuần.
function v84add(plan,g,bad,dose){const used=new Set(plan.flatMap(d=>d.ex)),days=plan.filter(d=>d.ex.length<7).sort((p,q)=>p.ex.length-q.ex.length||v82sets([p],g)-v82sets([q],g));
 for(const fresh of [true,false])for(const d of days){const e=(V82part[d.key]||[]).flatMap(p=>V84more[g]?.[p]||[]).find(x=>!bad.has(x)&&!v84clash(d.ex,x)&&(!fresh||!used.has(x)));if(!e)continue;
  const [,lo,hi]=dose(e);d.ex.push(e);d.rx[e]={sets:2,lo,hi};return true}
 return false}

// ---------- Liều tập từng bài ----------
function v82dose(ex,main,mode,light,cl){const m0=v6musclesOf(ex)[0],small=['calves','abs','obliques','tibialis','forearm'].includes(m0),comp=V82comp.has(ex);
 if(cl)return comp?[2,10,12]:[2,12,15];
 if(light)return {gain:comp?[2,8,12]:[2,12,15],v:comp?[2,10,12]:m0==='delt'?[2,15,20]:[2,12,15],cut:comp?[2,12,15]:[2,15,20],health:comp?[2,10,15]:[2,12,15],strength:comp?[main?3:2,8,10]:small?[2,12,15]:[2,10,12]}[mode];
 return {gain:comp?[3,8,main?10:12]:small?[3,12,15]:[3,10,15],v:comp?[3,8,12]:m0==='delt'?[3,12,20]:[3,12,15],cut:comp?[3,10,12]:[3,12,15],health:comp?[3,10,12]:[2,12,15],strength:comp?(main?[4,4,6]:[3,6,8]):small?[3,12,15]:[3,8,12]}[mode]}
// Rep càng ít (tạ càng nặng) thì nghỉ càng lâu.
function v82restSec(ex,hi){return V82comp.has(ex)?hi<=6?180:hi<=10?120:hi<=12?90:75:hi>=15?60:75}
function v82cover(days){return V74grp.map(([,hit])=>days.filter(d=>d.ex.some(e=>{const m=v74strength(e)?v6musclesOf(e):[];return m.length&&hit(m)})).length)}
function v82sets(days,g){return days.reduce((a,d)=>a+d.ex.reduce((s,e)=>s+(v82hits(g,e)&&d.rx[e]?d.rx[e].sets:0),0),0)}
const _v82plan=v3plan;
function v82build(lv,f){const mode=v3mode(),b=v3body(),days=trainingDays(),cl=v37needsClearance(),light=state.profile?.training_level!=='experienced'||cl||b.bmi===null||b.bmi>=30||b.bmi<18.5,
  avoid=v37prefs().avoid,bad=new Set(avoid.flatMap(k=>V37avoid[k]?V37avoid[k][1]:[])),tpl=mode==='v'&&!light&&V82week[days];
 const plan=tpl?tpl.map(k=>{const [name,main,walk,list]=V82day[k],rx={},ex=[];list.forEach(([t,s,lo,hi])=>{const e=bad.has(t)?V37swap[t]:t;if(e&&!v84clash(ex,e)){rx[e]={sets:s,lo,hi};ex.push(e)}});return {name,key:k,main,ex,rx,cardio:walk?15:0,walk:walk?'Incline Treadmill Walk':null}})
  :_v82plan(0).map(d=>({name:d.name,key:d.key,main:d.main,ex:d.ex.slice(0,-1),rx:null,cardio:d.cardio,walk:d.ex.at(-1)}));
 if(!tpl&&!light)v84vary(plan,bad);
 const own=f.list.filter(x=>x.src!=='goal').map(x=>x.g),hot=f.list.map(x=>x.g);
 // Đổi tối đa 2 bài bổ trợ mỗi tuần sang bài đánh thẳng vào nhóm ưu tiên, miễn mọi nhóm cơ khác vẫn đủ số buổi như cũ (tối thiểu 2).
 if(!tpl&&!cl&&days>1){let left=2;const cov=v82cover(plan);for(const g of own)for(const d of plan){if(!left)break;if(d.ex.filter(e=>v82hits(g,e)).length>1)continue;
  const used=new Set(plan.flatMap(x=>x.ex)),can=(V82part[d.key]||[]).flatMap(p=>[...(V82g[g].pool[p]||[]),...(light?[]:V84more[g]?.[p]||[])]).filter(e=>!d.ex.includes(e)&&!bad.has(e)),add=(!light&&can.find(e=>!used.has(e)))||can[0];if(!add||v84clash(d.ex.slice(0,d.main),add))continue;
  for(let i=d.ex.length-1;i>=d.main;i--){const old=d.ex[i];if(hot.some(h=>v82hits(h,old))||v84clash(d.ex.filter(e=>e!==old),add))continue;d.ex[i]=add;if(v82cover(plan).every((c,k)=>c>=Math.min(2,cov[k]))){left--;break}d.ex[i]=old}}}
 for(const d of plan){if(!d.rx){d.rx={};d.ex.forEach((e,i)=>{const [sets,lo,hi]=v82dose(e,i<d.main,mode,light,cl);d.rx[e]={sets,lo,hi}})}
  if(!tpl&&own.length){const front=l=>[...l.filter(e=>own.some(g=>v82hits(g,e))),...l.filter(e=>!own.some(g=>v82hits(g,e)))];d.ex=[...front(d.ex.slice(0,d.main)),...front(d.ex.slice(d.main))]}}
 // Thêm khối lượng cho nhóm ưu tiên: người mới tối đa +2 hiệp, người quen +4 cho nhóm thứ nhất và +2 cho nhóm thứ hai, có trần mỗi tuần.
 // V8.4: không bài nào bị cộng quá 3 hiệp; đủ 3 rồi thì người đã quen được thêm bài khác.
 if(!cl)f.list.forEach((x,i)=>{let left=!light&&i===0&&mode!=='cut'&&mode!=='health'?4:2;const cap=light?10:16;
  while(left>0&&v82sets(plan,x.g)<cap){const t=plan.flatMap(d=>d.ex.filter(e=>v82hits(x.g,e)).map(e=>d.rx[e])).filter(r=>r.sets<3).sort((p,q)=>p.sets-q.sets)[0];
   if(t){t.sets++;left--;continue}
   if(light||left<2||!v84add(plan,x.g,bad,e=>v82dose(e,false,mode,light,cl)))break;left-=2}});
 return plan.map(d=>{let main=d.ex.slice(0,d.main),acc=d.ex.slice(d.main),cardio=d.cardio;
  if(cardio&&!cl&&f.pick!=='none'&&f.waist>=.5)cardio=Math.min(20,cardio+5);
  if(lv===1){if(acc.length>1)acc=acc.slice(0,-1);if(cardio)cardio=Math.max(10,cardio-5)}
  if(lv===2){main=main.slice(0,2);acc=acc.slice(0,1);if(cardio)cardio=10}
  const rx={};for(const e of [...main,...acc]){const r=d.rx[e];rx[e]={...r,sets:lv===2?Math.min(2,r.sets):lv===1?Math.max(2,r.sets-1):r.sets,rest:v82restSec(e,r.hi),hot:own.some(g=>v82hits(g,e))}}
  const r0=rx[main[0]]||rx[acc[0]];return {name:d.name,key:d.key,main:main.length,acc:acc.length,ex:[...main,...acc,...(cardio?[d.walk]:[])],rx,sets:r0.sets,reps:r0.lo,cardio,lv}})}
v3plan=function(lv=v62level()){return v82build(lv,v82focus())};

// ---------- Mức tạ và rep hôm nay (tăng rep trước, đủ rep rồi mới tăng tạ) ----------
function v82next(title,rx,lv){const last=v51last(title),w=n(last?.weight_kg),r=n(last?.reps);if(!last||!r)return {w:w??0,r:rx.lo,t:''};
 const round=x=>Math.max(0,Math.floor(x/2.5+1e-9)*2.5),help=title==='Assisted Pull-up Machine',clamp=x=>Math.min(rx.hi,Math.max(rx.lo,x));
 if(lv)return {w,r:clamp(r),t:'Hôm nay giảm nhẹ: giữ tạ, dừng khi còn dư 3 rep.'};
 if(!w)return r>=rx.hi?{w:0,r:rx.hi,t:help?'Đã kéo đủ rep không cần trợ lực. Chuyển sang Pull-up được rồi.':'Đã đủ rep: thêm chút tạ hoặc hạ chậm 3 giây.'}:{w:0,r:clamp(r+1),t:''};
 if((new Date(today())-new Date(String(last.logged_on).slice(0,10)))/864e5>21&&!help)return {w:Math.max(2.5,round(w*.9)),r:rx.lo,t:'Hơn 3 tuần chưa tập bài này: giảm khoảng 10% rồi tăng lại.'};
 const inc=Math.max(2.5,Math.round(w*.05/2.5)*2.5),need=rx.hi+(2.5/w>.1&&!help?2:0);
 if(r>=need&&(n(last.sets)||0)>=2)return help?{w:Math.max(0,w-2.5),r:rx.lo,t:`Lần trước đủ ${nf(r,0)} rep: giảm trợ lực 2,5 kg.`}:{w:w+inc,r:rx.lo,t:`Lần trước đủ ${nf(r,0)} rep: tăng ${nf(inc)} kg, về lại ${rx.lo} rep.`};
 if(r<rx.lo-2&&!help){const x=Math.max(2.5,round(w*(1+r/30)/(1+(rx.lo+1)/30)));if(x<w)return {w:x,r:rx.lo,t:`Giáo án cần ${rx.lo}–${rx.hi} rep: hạ xuống ${nf(x)} kg cho đủ rep.`}}
 const to=Math.min(need,Math.max(rx.lo,r+1));return {w,r:to,t:to>rx.hi?`Bước tạ kế tiếp khá lớn: làm được ${need} rep rồi hãy tăng.`:to>r?`Giữ ${nf(w)} kg, cố ${to} rep mỗi hiệp.`:''}}
const v82rest=x=>V82.manual?V4.rest:x?.rest||(x?.kind==='core'?Math.min(60,V4.rest||90):V4.rest||90);
const V82={manual:false};try{V82.manual=!!localStorage.getItem(V46.restKey)}catch(e){}
const v82sec=s=>s<120?s+' giây':nf(s/60,1)+' phút';
const v82reps=r=>r.lo===r.hi?String(r.lo):`${r.lo}–${r.hi}`;
function v82txt(base,day){const r=day.rx?.[base];return r?`${r.sets} × ${v82reps(r)} · nghỉ ${v82sec(v82rest(r))}`:`${day.sets} × ${day.reps}`}
function v82pre(base,title,day){const r=day.rx?.[base];return r?{sets:r.sets,...v82next(title,r,day.lv)}:{sets:day.sets,r:day.reps,w:null}}
function v82fill(x,rx,lv){const nx=v82next(x.title,rx,lv),core=x.kind==='core';return Object.assign(x,{sets:rx.sets,rest:rx.rest,hot:rx.hot,lv},core?{}:{lo:rx.lo,hi:rx.hi,reps:nx.r,w:nx.w??0,tip:nx.t})}
const _v82item=v51item;
v51item=function(base,day){const x=_v82item(base,day),r=day.rx?.[base];return r&&x.kind!=='walk'?v82fill(x,r,day.lv):x};
const _v82target=v51target;
v51target=function(x){return x.lo&&x.kind!=='core'&&x.kind!=='walk'?`${x.sets} × ${v82reps(x)} rep`:_v82target(x)};
const _v82work=v51work;
v51work=function(s){const x=s.items[s.i],html=_v82work(s);return x?.tip&&!s.home&&!x.done.length?html.replace(/(<p class="v51-goal">[\s\S]*?<\/p>)/,(m)=>m+`<p class="v82-tip">${I('trending','sm')}<span>${esc(x.tip)}</span></p>`):html};

// ---------- Lịch theo thứ cho V-Taper 6 buổi: thứ 2 đến thứ 7, Chủ nhật nghỉ ----------
function v82byDay(){return v3mode()==='v'&&trainingDays()===6}
const _v82nextDay=v4nextDay;
v4nextDay=function(){if(!v82byDay()||state.records.workout_entries.some(r=>r.logged_on===today()&&n(r.program_day)!==null))return _v82nextDay();return new Date(today()+'T00:00:00').getDay()||1};
const v82off=()=>v82byDay()&&new Date(today()+'T00:00:00').getDay()===0;

// ---------- Phần "Cá nhân hoá" trong thẻ buổi tập ----------
function v82range(day,a,b){const l=day.ex.slice(a,b).map(e=>day.rx?.[e]).filter(Boolean);if(!l.length)return '';const s=l.map(r=>r.sets),x=Math.min(...s),y=Math.max(...s);return `${x===y?x:x+'–'+y} hiệp × ${Math.min(...l.map(r=>r.lo))}–${Math.max(...l.map(r=>r.hi))} rep`}
function v82panel(){const f=v82focus(),now=v82build(0,f),raw=v82build(0,{...f,list:[]}),cl=v37needsClearance(),sel=k=>Array.isArray(f.pick)?f.pick.includes(k):f.pick===k;
 const rows=f.list.map(x=>{const a=v82sets(raw,x.g),b=v82sets(now,x.g);return `<li><div><b>${V82g[x.g].n}</b><span>${a===b?`${b} hiệp/tuần`:`${a} → ${b} hiệp/tuần`}</span></div><small>${x.why}${a===b&&!cl?' Số hiệp đã đủ nên không cộng thêm.':''}</small></li>`}).join('');
 const none=f.pick==='none'?'Đang giữ giáo án gốc theo mục tiêu, không cộng thêm theo số đo.':f.hurt?.length?'Nhóm bạn chọn đang bị đau khớp nên app không dồn thêm hiệp.':f.sites.length>=3?'Các vòng đo của bạn khá cân đối, chưa cần ưu tiên nhóm nào.':'Chưa đủ số đo để biết nhóm cơ nào cần ưu tiên.';
 const old=sorted('body_measurements','measured_on').find(r=>Object.values(V82g).some(g=>g.k&&n(r[g.k])!==null)),stale=old&&String(old.measured_on).slice(0,10)<daysAgo(28);
 const need=f.missing.length?`Còn thiếu ${f.missing.join(', ')}.`:stale?'Số đo đã quá 4 tuần, nên đo lại để giáo án sát hơn.':'';
 return `<div class="v82-box"><div class="v62-opts" role="group" aria-label="Nhóm cơ ưu tiên">${[['auto','Theo số đo'],...Object.entries(V82g).map(([k,g])=>[k,g.n]),['none','Giữ giáo án gốc']].map(([k,l])=>`<button type="button" class="${sel(k)?'on':''}" aria-pressed="${sel(k)}" data-v82-focus="${k}">${l}</button>`).join('')}</div>
 ${rows?`<ul class="v82-why">${rows}</ul>`:`<p class="small">${none}</p>`}${cl?'<p class="small">Bạn có khai báo bệnh nền nên app giữ mức nhẹ, không cộng thêm hiệp.</p>':''}
 ${f.waist>=.5&&f.pick!=='none'&&!cl?`<p class="small">Eo bằng ${v82pct(f.waist)} chiều cao (nên dưới 50%): cardio dài hơn, tối đa 20 phút.</p>`:''}
 ${need?`<div class="v82-need"><span>${need}</span><button type="button" class="btn btn-ghost btn-sm" data-v6-open="measure">Nhập số đo</button></div>`:''}
 <p class="form-note">Mỗi bài tối đa 3 hiệp${v3mode()==='strength'?' (bài chính nặng của mục tiêu sức mạnh: 4)':''}. Nhóm cơ cần thêm sẽ được thêm bài khác, không dồn hiệp vào một bài.</p><p class="form-note">Chọn tối đa 2 nhóm nếu muốn tự quyết. Mốc theo chiều cao chỉ để so sánh các nhóm cơ với nhau và đang nghiêng về nam giới; nữ nên tự chọn nhóm. Lựa chọn lưu trên máy này.</p></div>`}
const _v82card=v51card;
v51card=function(){const html=_v82card(),p=v51plan();if(!html||!p)return html;const f=v82focus(),items=p.day.ex.map(b=>v51item(b,p.day));return v6dom(html,r=>{
 const li=[...r.querySelectorAll('.v51-preview > li:not(.v62-sec)')];items.forEach((x,i)=>{const s=li[i]?.querySelector('small');if(!s||x.kind==='walk')return;s.textContent=[v51target(x),x.w?nf(x.w)+' kg':'','nghỉ '+v82sec(v82rest(x)),x.saved?'đã xong':''].filter(Boolean).join(' · ');if(x.hot)li[i].querySelector('strong').insertAdjacentHTML('beforeend',' <i class="v82-hot">Ưu tiên</i>')});
 const box=r.querySelector('.v51-today'),d=document.createElement('details');d.className='v7-sub';d.dataset.v6Fold='focus';if(v6isOpen('focus',false))d.open=true;
 d.innerHTML=`<summary><span>${f.list.length?`Ưu tiên: <b>${f.list.map(x=>V82g[x.g].n.toLowerCase()).join(', ')}</b>`:'Cá nhân hoá theo số đo'}</span>${I('chevronDown','sm v6-caret')}</summary>${v82panel()}`;
 const list=r.querySelector('[data-v6-fold="list"]');list?list.after(d):box.append(d);
 if(v82byDay()){const wd=k=>'T'+(k+1),tag=r.querySelector('.v51-today-head .tag'),off=v82off()&&p.pd===v4nextDay()&&!items.some(x=>x.saved);
  if(tag)tag.textContent=off?'CHỦ NHẬT NGHỈ · BUỔI TỚI: THỨ 2':`THỨ ${p.pd+1} · BUỔI ${p.pd}/6`;
  r.querySelectorAll('.v7-swap option').forEach((o,i)=>{o.textContent=wd(i+1)+' · '+(v82off()?o.textContent.replace(' (hôm nay)',''):o.textContent)})}})};
document.addEventListener('click',e=>{const b=e.target.closest('[data-v82-focus]');if(!b)return;const k=b.dataset.v82Focus,cur=v37prefs().focus;let v=k;
 if(V82g[k]){const l=Array.isArray(cur)?cur.slice():[];v=l.includes(k)?l.filter(x=>x!==k):[...l,k].slice(-2);if(!v.length)v='auto'}
 v37setPrefs({focus:v});V6.fold.focus=true;render()});

// ---------- Calo, đạm và thực đơn 5 bữa ----------
// V-Taper: mức vận động tối đa 1,55 và giảm khoảng 16,5% so với mức giữ cân. Thiếu cân thì không giảm calo.
function v82kcal(b,h,age){const bmr=10*b.w+6.25*h-5*age+5,d=trainingDays(),v=v3mode()==='v',mode=v3mode(),af=d<=2?1.375:d<=4||v?1.55:1.725,tdee=bmr*af,cut=(mode==='cut'||v)&&!(b.bmi<18.5);
 return {bmr,tdee,target:tdee+(cut?v?-tdee*.165:-Math.min(500,tdee*.2):mode==='gain'?Math.min(300,tdee*.1):0)}}
function v82protein(b,h){const cut=['v','cut'].includes(v3mode()),w=h&&b.bmi>25?25*(h/100)**2:b.w;return Math.round(cut?2*w:1.6*b.w)}
// [kcal, đạm, tinh bột, béo] cho 1 đơn vị; số lượng gốc đứng giữa danh sách mức được phép.
const V82food={egg:[78,6.3,.6,5.3],potato:[130,2,30,.2],milk:[110,6,9,6],milk2:[110,6,9,6],coffee:[2,0,0,0],rice:[195,4,42,.5],meat:[95,13.5,0,4.3],veg:[40,2,7,.5],oil:[90,0,0,10],banana:[105,1.3,27,.4],chicken:[82.5,15.5,0,1.8],noodle:[480,25,60,15],lean:[80,13,0,3],yogurt:[100,9,5,4]};
const V82q={egg:[3,[1,2,3,4]],potato:[1,[0,.5,1,1.5,2]],rice:[2,[.5,1,1.5,2,2.5,3]],meat:[3,[2,3,4,5]],chicken:[2,[1,2,3]],noodle:[1,[.5,1,1.5]],lean:[1,[0,1,2,3]],milk2:[0,[0,1]]};
const V82menu={key:'',val:null};
function v82menu(t){if(!t.kcal||!t.protein)return null;const key=t.kcal+'|'+t.protein;if(V82menu.key===key)return V82menu.val;const ks=Object.keys(V82q),fix=['milk','coffee','veg','oil','banana','yogurt'].reduce((a,k)=>[a[0]+V82food[k][0],a[1]+V82food[k][1]],[0,0]);let best=null;
 const go=(i,q,k,p,c)=>{if(i===ks.length){const s=c+Math.abs(k-t.kcal)/t.kcal*10+Math.max(0,t.protein-p)/t.protein*8+Math.max(0,p-1.2*t.protein)/t.protein*4;if(!best||s<best.s)best={s,q:{...q}};return}
  const f=ks[i],[q0,opt]=V82q[f];for(const x of opt){q[f]=x;go(i+1,q,k+V82food[f][0]*x,p+V82food[f][1]*x,c+Math.abs(opt.indexOf(x)-opt.indexOf(q0))*.05)}};go(0,{},fix[0],fix[1],0);
 const q={milk:1,coffee:1,veg:1,oil:1,banana:1,yogurt:1,...best.q},num=x=>x===.5?'nửa':nf(x),sum=l=>l.reduce((a,f)=>a.map((v,i)=>v+V82food[f][i]*q[f]),[0,0,0,0]);
 const meals=[['Sáng','Sáng',['egg','potato','milk','coffee'],[`${q.egg} trứng`,q.potato?`${num(q.potato)} củ khoai lang`:'','1 hộp sữa tươi không đường','cà phê đen']],
  ['Trưa','Trưa',['rice','meat','veg','oil'],[`Cơm gà bỏ da hoặc sườn nạc: ${num(q.rice)} chén cơm`,`${q.meat*50} g thịt`,'rau']],
  ['Trước tập','Phụ',['banana','chicken'],['1 quả chuối',`${q.chicken*50} g ức gà (hoặc ${q.chicken>2?'1,5':q.chicken<2?'nửa':'1'} scoop whey)`]],
  ['Sau tập','Tối',['noodle','lean'],[`${q.noodle<1?'Nửa':nf(q.noodle)} tô bún bò hoặc hủ tiếu`,q.lean?`thêm ${q.lean*50} g thịt nạc`:'','chừa bớt nước béo']],
  ['Trước ngủ','Phụ',['yogurt','milk2'],['1 hộp sữa chua Hy Lạp',q.milk2?'1 hộp sữa tươi không đường':'']]].map(([n0,type,fs,txt])=>{const s=sum(fs);return {n:n0,type,text:txt.filter(Boolean).join(', '),k:Math.round(s[0]),p:Math.round(s[1]),c:Math.round(s[2]),f:Math.round(s[3])}});
 V82menu.key=key;return V82menu.val={meals,k:meals.reduce((a,m)=>a+m.k,0),p:meals.reduce((a,m)=>a+m.p,0)}}
const v82name=m=>`${m.n}: ${m.text}`.slice(0,150);
function v82menuCard(){const t=v4targets(),m=v82menu(t);if(!m)return '';const rows=(state.records.nutrition_entries||[]).filter(r=>r.logged_on===v53day()),r10=x=>nf(Math.round(x/10)*10,0);
 const low=m.k<t.kcal*.93||m.k>t.kcal*1.07;
 return v6foldHTML('menu','meal','Thực đơn gợi ý',`Khoảng ${r10(m.k)} kcal · ${m.p} g đạm, chia theo mục tiêu của bạn`,`<ul class="v82-menu">${m.meals.map((x,i)=>{const done=rows.some(r=>r.food_name===v82name(x));return `<li><div><b>${x.n}</b><span>${esc(x.text)}</span><small>${nf(x.k,0)} kcal · ${x.p} g đạm</small></div><button type="button" class="btn btn-ghost btn-sm" data-v82-meal="${i}" ${done?'disabled':''} aria-label="Ghi bữa ${x.n}">${done?'Đã ghi':'Ghi'}</button></li>`}).join('')}</ul><p class="form-note">Mục tiêu của bạn: ${nf(t.kcal,0)} kcal, ${nf(t.protein,0)} g đạm.${low?' Thực đơn mẫu chưa khớp hẳn mức này, hãy chỉnh lượng cơm hoặc thịt.':''} Số calo là ước tính, mỗi quán có thể lệch 20–30%. Dị ứng, bệnh nền, mang thai hoặc cho con bú thì hỏi bác sĩ trước khi theo.</p>`,true)}
const _v82nutrition=nutritionPage;
nutritionPage=function(){return v6dom(_v82nutrition(),r=>{const s=r.querySelector('.v53-sum'),h=v82menuCard();if(s&&h){const t=document.createElement('template');t.innerHTML=h;s.after(t.content)}})};
document.addEventListener('click',async e=>{const b=e.target.closest('[data-v82-meal]');if(!b||V53.busy)return;const x=v82menu(v4targets())?.meals[Number(b.dataset.v82Meal)];if(!x)return;V53.busy=true;
 try{await v53insert({user_id:state.user.id,logged_on:v53day(),meal_type:x.type,food_name:v82name(x),calories:x.k,protein_g:x.p,carbs_g:x.c,fat_g:x.f});render();toast(`Đã ghi bữa ${x.n.toLowerCase()} (${nf(x.k,0)} kcal).`)}catch(err){toast(errMsg(err),true)}finally{V53.busy=false}});

// ===== V8.5 · Dễ đọc, dễ bấm, nút Quay lại =====
// ---------- Nút / cử chỉ Quay lại của điện thoại: về màn hình trước thay vì thoát app ----------
// Mỗi màn hình là một mốc trong lịch sử trình duyệt; địa chỉ trang giữ nguyên nên không đụng #demo hay liên kết đăng nhập.
const V85={key:null,pop:false,play:false,skip:false};
function v85key(){if(state.recovery)return 'recovery';
 if(state.user)return 'u:'+state.page+(state.page==='shop'&&V7s.view!=='list'?'/'+V7s.view:'');
 return V7.guest?'g:'+V7.guest+(V7.guest==='shop'&&V7s.view!=='list'?'/'+V7s.view:''):V7.intro&&state.authTab==='login'?'g:intro':'g:auth'}
function v85sync(y){const k=v85key(),old=V85.key;if(k===old)return;V85.key=k;
 // Lần vẽ đầu, lúc đăng nhập / đăng xuất, hoặc sau khi đặt hàng xong: thay mốc hiện tại, không tạo mốc mới.
 const swap=V85.pop||!old||old[0]!==k[0]||k==='recovery'||old.endsWith('/done')||k.endsWith('/done');
 if(swap)history.replaceState({vb:k},'');else{history.replaceState({vb:old,y},'');history.pushState({vb:k},'')}
 if(old&&!V85.pop&&state.user)document.querySelector('#app .main')?.focus({preventScroll:true})}
const _v85render=render;
render=function(){const y=scrollY;_v85render();const m=document.querySelector('#app .main');if(m){m.id='noi-dung';m.tabIndex=-1}
 document.querySelector('.sidebar .nav-item.active')?.setAttribute('aria-current','page');v85sync(y)};
// Màn hình tập mở toàn trang: Quay lại = tạm dừng, buổi tập vẫn được giữ.
const _v85show=v51show;
v51show=function(){_v85show();if(!V85.play){V85.play=true;history.pushState({vb:V85.key,play:1},'')}};
const _v85hide=v51hide;
v51hide=function(){const own=V85.play;V85.play=false;if(own&&history.state?.play){V85.skip=true;
  // Chờ trình duyệt lùi khỏi mốc màn hình tập rồi mới vẽ lại, để không ghi nhầm mốc.
  const hold=V85.key;V85.pop=true;_v85hide();V85.pop=false;V85.key=hold;history.back()}else _v85hide()};
addEventListener('popstate',e=>{
 if(V85.skip){V85.skip=false;v85sync(0);return}
 if(V85.play&&V51.open){const s=V51.s;
  if(s?.home&&s.phase!=='done')v73pause();
  V85.play=false;if(s?.phase==='done'){if(s.items.some(x=>x.saveErr)){V85.play=true;history.pushState({vb:V85.key,play:1},'');toast('Còn bài chưa lưu. Hãy chọn Lưu lại.',true);return}V51.s=null;v51store()}
  else toast('Đã tạm dừng. Bấm "Tiếp tục buổi tập" để tập tiếp.');
  _v85hide();return}
 const k=e.state?.vb;if(!k||k===V85.key)return;
 const [page,sub]=k.slice(2).split('/');
 if(k[0]==='u'){if(!state.user)return;state.page=page;state.mobileMore=false}
 else{if(state.user||k[0]!=='g')return;V7.guest=page==='shop'||page==='connect'?page:null;V7.intro=page==='intro';if(page==='intro')state.authTab='login'}
 if(page==='shop')V7s.view=sub&&V7s.cart.length?sub:'list';
 V85.pop=true;try{render()}finally{V85.pop=false}
 window.scrollTo(0,e.state.y||0)});

// ---------- Hiện / ẩn mật khẩu ----------
const _v85field=field;
field=function(label,name,type,...rest){const h=_v85field(label,name,type,...rest);return type==='password'?h.replace('</label>','<button type="button" class="v85-eye" aria-pressed="false">Hiện</button></label>'):h};
document.addEventListener('click',e=>{const b=e.target.closest?.('.v85-eye');if(!b)return;e.preventDefault();const i=b.parentElement.querySelector('input'),on=i.type==='password';i.type=on?'text':'password';b.textContent=on?'Ẩn':'Hiện';b.setAttribute('aria-pressed',on)});
// Bàn phím: nhảy thẳng vào nội dung, bỏ qua thanh menu.
document.body.insertAdjacentHTML('afterbegin','<a class="v85-skip" href="#noi-dung">Tới nội dung chính</a>');
document.querySelector('.v85-skip').addEventListener('click',e=>{e.preventDefault();document.querySelector('#noi-dung')?.focus()});

(async function init(){
 if(new URLSearchParams(location.search).get('view')==='otp')state.authTab='otp';
 if(isConfigured&&location.hash.includes('access_token=')){
  const fragment=new URLSearchParams(location.hash.replace(/^#/,''));
  const access=fragment.get('access_token'),refresh=fragment.get('refresh_token');
  if(access&&refresh){sessionSave({access_token:access,refresh_token:refresh,expires_at:Math.floor(Date.now()/1000)+Number(fragment.get('expires_in')||3600)});state.recovery=fragment.get('type')==='recovery';history.replaceState(null,'',location.pathname+location.search)}
 }
 if(isConfigured&&sessionRead()){const ok=await enterLive();if(ok){if(V7.deep)state.page=V7.deep;render();return}}
 render();
})().catch(err=>{console.error('Vibuff initialization failed:',err);const el=document.querySelector('#app');if(el)el.innerHTML='<div class="initial-loading" style="padding:24px;text-align:center;font-size:24px">Không thể mở Vibuff<p>Vui lòng tải lại trang. Nếu vẫn lỗi, mở F12 → Console để kiểm tra.</p><button type="button" class="btn btn-primary" id="vf-reload">Tải lại trang</button></div>';document.querySelector('#vf-reload')?.addEventListener('click',()=>location.reload());});
})();
