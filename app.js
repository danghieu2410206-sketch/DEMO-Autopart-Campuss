const $ = selector => document.querySelector(selector);
const photoDir = 'src/assets/photos/';
// Listings saved before the folder move used photos/ paths. Keep uploaded data URLs intact.
const photoPath = src => src.startsWith('photos/') ? photoDir + src.slice(7) : src;
const groups = ['Tất cả','Điện thân xe','Động cơ','Cảm biến','Nội thất','Hệ thống sạc','Khởi động'];
const states = ['Đã thử trên mô hình','Chưa kiểm tra','Chỉ quan sát'];
const sample = [
  ['Mô-tơ nâng kính','NK-02',1,'12 V · Giắc 2 chân · Bên trái',0,150000,'Mạch đảo chiều nâng kính. Có bánh răng, thiếu dây nối. Cần đối chiếu sơ đồ chân với mô hình.','window'],
  ['Cảm biến vị trí bướm ga','TPS-03',3,'5 V · Giắc 3 chân · Dạng xoay',1,85000,'Thực hành đọc tín hiệu vị trí bướm ga. Chưa biết dải điện áp đầu ra.','sensor'],
  ['Máy phát điện ô tô','MP-12',5,'12 V · 90 A · Puly 6 rãnh',2,320000,'Nhận dạng các bộ phận của hệ thống sạc. Thiếu bộ điều áp, chỉ dùng để quan sát cấu tạo.','alt'],
  ['Cụm công tắc cửa lái','CT-14',4,'12 V · Giắc 14 chân · 4 nút kính',0,120000,'Bài nhận dạng công tắc cửa lái. Cần so khớp sơ đồ tiếp điểm.','switch'],
  ['Rơ-le đèn pha','RL-04',1,'12 V · 4 chân · 30 A',1,0,'Nhận dạng mạch đèn chiếu sáng. Muốn đổi lấy rơ-le 5 chân để so sánh.','relay','Trao đổi'],
  ['Nút âm thanh vô lăng','VL-04',4,'4 phím · Âm lượng và chuyển bài',1,95000,'Bài nhận dạng nút điều khiển trên vô lăng. Chỉ sử dụng mô hình rời, thiếu giắc nối.'],
  ['Cảm biến nhiệt độ nước','NT-02',3,'NTC · Giắc 2 chân · Ren M12',2,0,'Mẫu cắt bổ dùng cho bài nhận dạng cấu tạo cảm biến nhiệt độ.','temp','Tặng'],
  ['Máy khởi động','KD-09',6,'12 V · 1,2 kW · 9 răng',2,245000,'Bài nhận dạng bộ truyền bánh răng. Chỉ quan sát mặt cắt, không cấp điện.','starter'],
  ['Mô-tơ nâng kính phải','NK-06',1,'12 V · Giắc 6 chân · Bên phải',1,135000,'Mạch điều khiển nâng kính. Không thay trực tiếp cho loại 2 chân.','window'],
  ['Nút chỉnh gương','CG-07',4,'12 V · Giắc 7 chân',1,65000,'Mô hình điều khiển gương. Cần đối chiếu sơ đồ công tắc trước khi chọn.'],
  ['Bộ điều áp máy phát','DT-12',5,'12 V · Cụm chổi than',1,75000,'Mô hình hệ thống sạc. Chưa xác định sơ đồ đầu nối.'],
  ['Công tắc gập gương','CT-08',1,'12 V · Dạng núm xoay',1,0,'Nhận dạng chế độ gập gương. Muốn đổi lấy nút chỉnh gương.',null,'Trao đổi']
].map(([title,code,group,spec,state,price,note,art,type='Bán'])=>{
  const n={'NK-02':3,'NK-06':3,'MP-12':4,'KD-09':4}[code]||2;
  const photos=Array.from({length:n},(_,i)=>`${photoDir}${code}-${i+1}.webp`);
  if(code==='KD-09')photos.unshift(photos.splice(1,1)[0]);
  return {title,code,group,spec,state:states[state],price,note,photos,type};
});
const additions=extraParts.map(([ref,code,group,title,spec,state,value,note,order='123'])=>({
  title,code,group,spec,state:states[state],note,
  price:typeof value==='number'?value*1000:0,type:typeof value==='string'?value:'Bán',
  photos:[...order].map(n=>`${photoDir}${/^\d/.test(ref)?'DP':'AS'}-${ref}-${n}.webp`)
}));
sample.splice(1,0,...additions.slice(0,3));
sample.push(...additions.slice(3));
const key = 'autoparts-campus-demo-v1';
let mine=[], saved=[], compare=[], tab=0, category=0, timer, database;
async function restore(){
  let data;
  try {
    database=await new Promise((resolve,reject)=>{
      const open=indexedDB.open('AutoPartsCampus',1);
      open.onupgradeneeded=()=>open.result.createObjectStore('market');
      open.onsuccess=()=>resolve(open.result);open.onerror=reject;
    });
    data=await new Promise((resolve,reject)=>{
      const request=database.transaction('market').objectStore('market').get(key);
      request.onsuccess=()=>resolve(request.result);request.onerror=reject;
    });
  } catch {database=null;}
  try {data??=JSON.parse(localStorage.getItem(key));}catch {}
  if(data){
    mine=data.mine;
    for(const p of mine)if(p.photos)p.photos=p.photos.map(photoPath);
    if(data.activity)activityData=data.activity;
    // A previously created local listing keeps its identifier even if a new example uses it.
    for(const p of sample)while(mine.some(m=>m.code===p.code))p.code+='M';
    saved=data.saved.filter(code=>item(code));
  }
  startPages();
}
const all = () => [...mine,...sample];
const escapeText = text => String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icon = id => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const money = n => n.toLocaleString('vi-VN')+' đ';
const normalize = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replace(/[^a-z0-9]/g,'');
function notify(message){
  $('#notice').textContent=message;
  clearTimeout(timer);timer=setTimeout(()=>$('#notice').textContent='',3200);
}
function persist(message){
  const data={mine,saved,activity:activityData};
  const failed=()=>notify('Không thể lưu lâu dài. Thay đổi chỉ còn trong phiên này.');
  try {
    if(!database){localStorage.setItem(key,JSON.stringify(data));notify(message);return;}
    const tx=database.transaction('market','readwrite');
    tx.objectStore('market').put(data,key);
    tx.oncomplete=()=>{try{localStorage.removeItem(key);}catch{} notify(message);};
    tx.onabort=failed;
  }catch{failed();}
}
const form=$('#post'), fields=form.elements;
groups.forEach((name,i)=>{
  const button=document.createElement('button');
  button.innerHTML=icon(['tile','bolt','motor','chip','wheel','battery','key'][i])+name;
  button.onclick=()=>{category=i;changeFilter();};
  $('#categories').append(button);
  if(i) fields.group.add(new Option(name,i));
});
for(const state of [states[1],states[2],states[0]]){
  fields.state.add(new Option(state));$('#condition').add(new Option(state));
}
const meta = p => `${groups[p.group]} &nbsp;·&nbsp; ${escapeText(p.code)}`;
const pics = p => p.photos?.length?p.photos:['src/assets/art/box.svg'];
const art = p => `<div class="cover"><img class="art" src="${pics(p)[0]}" alt="${escapeText(p.title)}"><span>${icon('camera')}${p.photos?.length||0}</span>${statusTag(p)}</div>`;
const price = p => `<div class="bottom"><strong class="price">${p.price?money(p.price):p.type}</strong><span class="badge s${states.indexOf(p.state)}">${p.state}</span></div>`;
function card(p){
  const url='#phu-tung/'+p.code;
  return `<article class="card">${art(p)}<div class="copy"><small>${meta(p)}</small>
    <h3><a href="${url}" data-id="${p.code}">${escapeText(p.title)}</a></h3><p>${escapeText(p.spec)}</p>${price(p)}</div>
    <button class="save" data-save="${p.code}" aria-pressed="${saved.includes(p.code)}" aria-label="Lưu ${escapeText(p.title)}">${icon('heart')}</button>
    <div class="cardActions"><button data-pick="${p.code}" aria-pressed="${compare.includes(p.code)}">${icon(compare.includes(p.code)?'check':'compare')}So sánh</button>
    ${mine.includes(p)&&!locked(p.code)?`<button data-edit="${p.code}">Sửa</button><button data-delete="${p.code}">Xóa</button>`:`<a href="${url}">Chi tiết ${icon('right')}</a>`}</div></article>`;
}
function render(){
  $('#savedCount').textContent=saved.length||'';
  $('#tray').hidden=!compare.length;
  $('#tray').innerHTML=`<b>${compare.length}/2</b>${compare.map(code=>`<button data-remove="${code}" aria-label="Bỏ ${code}">${code}${icon('x')}</button>`).join('')}<button id="doCompare" class="yellow" ${compare.length===2?'':'disabled'}>${compare.length===2?'So sánh':'Chọn thêm 1'}</button>`;
  if(!detail.hidden){updateActions();return;}
  if($('#catalog').hidden){updateActions();return;}
  document.querySelectorAll('#categories button').forEach((b,i)=>b.setAttribute('aria-pressed',i===category));
  $('.tools h2').textContent=['Phụ tùng trong trường','Tin đã lưu','Quản lý tin'][tab];
  const query=$('#query').value.trim().split(/\s+/).map(normalize);
  const state=$('#condition').value, type=$('#kind').value, max=$('#budget').value;
  $('#filterBtn').innerHTML=icon('filter')+'Bộ lọc'+([state,type,max].some(Boolean)?' •':'');
  const items=all().filter(p=>{
    if(blocked(p.code))return false;
    const text=normalize([p.title,p.spec,p.note,p.code,groups[p.group]].join(' '));
    return (!tab || (tab===1?saved.includes(p.code):mine.includes(p))) && (!category||p.group===category) &&
      (!state||state===p.state) && (!type||type===p.type) && (!max||p.price<=Number(max)) && query.every(word=>text.includes(word));
  });
  const sort=$('#sorter').selectedIndex;
  if(sort) items.sort((a,b)=>(sort===1?1:-1)*(a.price-b.price));
  $('#count').textContent=`${items.length} tin`;
  paginate(items);
  $('#empty').hidden=items.length>0;
  const first=tab===1&&!saved.length, second=tab===2&&!mine.length;
  $('#empty h3').textContent=first?'Chưa lưu tin nào':second?'Bạn chưa đăng tin':'Không tìm thấy phụ tùng';
  $('#empty p').textContent=first?'Bấm trái tim để lưu phụ tùng cần xem lại.':second?'Bạn còn linh kiện sau đồ án? Đăng tin để bán, trao đổi hoặc tặng lại.':'Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.';
  $('#empty button').textContent=second?'Đăng tin':'Xem tất cả';
}
function clearFilters(){
  category=0;
  for(const id of ['query','condition','kind','budget']) $('#'+id).value='';
  $('#sorter').selectedIndex=0;changeFilter();
}
function switchTab(i){navigate('#'+tabs[i]);}
$('#empty button').onclick=()=>tab===2&&!mine.length?openEditor():switchTab(0);
document.querySelectorAll('.shortcuts button').forEach(button=>button.onclick=()=>{
  navigate('#kham-pha?'+new URLSearchParams({query:button.textContent}));
  $('#categories').scrollIntoView();
});
$('#clear').onclick=clearFilters;
$('#filterBtn').onclick=()=>{
  $('#filters').hidden=!$('#filters').hidden;
  $('#filterBtn').setAttribute('aria-expanded',!$('#filters').hidden);
};
for(const id of ['query','condition','kind','budget','sorter']) $('#'+id).oninput=()=>changeFilter();
$('#find').onsubmit=e=>{e.preventDefault();render();$('#categories').scrollIntoView();};
function toggle(code){
  const remove=saved.includes(code);
  saved=remove?saved.filter(x=>x!==code):[...saved,code];
  persist(remove?'Đã bỏ lưu':'Đã lưu tin');render();
}
const item=code=>all().find(p=>p.code===code);
$('main').onclick=e=>{
  const data=e.target.closest('button')?.dataset;
  if(data?.pick)pick(data.pick);
  if(data?.edit)openEditor(item(data.edit));
  if(data?.delete)deletePost(data.delete);
  if(data?.save){toggle(data.save);$(`[data-save="${data.save}"]`)?.focus({preventScroll:true});}
};
document.querySelectorAll('dialog').forEach(d=>d.onclick=e=>{if(e.target.closest('.close'))d.close();});