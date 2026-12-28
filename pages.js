// Fragment routes work from file:// and keep every view in the same offline store.
const tabs=['kham-pha','da-luu','tin-cua-toi'];
const inputs=['query','condition','kind','budget'];
const lessons=[
  ['Mạch đảo chiều kính','Đối chiếu bên lắp và số chân giắc trước khi chọn mô-tơ và công tắc.',['NK-02','NK-06','CP-01','CT-14','CK-02','NKD-01']],
  ['Cấu tạo máy phát','Nhận diện puly, tiết chế, cầu điốt và vỏ máy phát.',['MP-12','PL-56','DT-12','CL-06','CTH-01','VO-14']],
  ['Hệ thống khởi động','Phân biệt công tắc từ, gối đỡ và khớp truyền động trên mô hình rời.',['DE-14','KD-09','HT-12','BR-09','GD-12','BR-12']],
  ['Cảm biến động cơ','So sánh giắc và dạng tín hiệu của cảm biến vị trí với cảm biến nhiệt độ.',['TPS-03','NT-02']],
  ['Điều khiển tiện nghi','Nhận dạng phím chỉnh gương, khóa cửa, ghế và âm thanh.',['CG-09','KC-02','VL-04','NG-01','CT-08']],
  ['Thiết bị xe tải 24 V','Đọc điện áp danh định để tách riêng linh kiện 24 V khỏi nhóm 12 V.',['MP-24','DE-24','TD-24','HT-24']]
];
let page=1,current=null,related=[],recent=[];
const perPage=12;
function catalogURL(){
  const params=new URLSearchParams();
  if(category)params.set('nhom',category);
  for(const id of inputs)if($('#'+id).value)params.set(id,$('#'+id).value);
  if($('#sorter').selectedIndex)params.set('sort',$('#sorter').selectedIndex);
  if(page>1)params.set('trang',page);
  return '#'+tabs[tab]+(params.size?'?'+params:'');
}
function remember(){
  history.replaceState({...history.state,top:scrollY,filters:!$('#filters').hidden},'');
}
function navigate(hash){
  remember();
  const state={top:0,back:location.hash||'#kham-pha'};
  if(location.hash===hash)history.replaceState(state,'',hash);
  else history.pushState(state,'',hash);
  loadPage();
}
function changeFilter(){
  page=1;history.replaceState(history.state,'',catalogURL());render();
}
function paginate(items){
  const pages=Math.ceil(items.length/perPage);
  if(page>Math.max(1,pages)){
    page=Math.max(1,pages);history.replaceState(history.state,'',catalogURL());
  }
  const start=(page-1)*perPage;
  $('#grid').innerHTML=items.slice(start,start+perPage).map(card).join('');
  $('#pagination').innerHTML=pages<2?'':`<button data-page="${page-1}" aria-label="Trang trước" ${page===1?'disabled':''}>${icon('left')}</button>`+
    Array.from({length:pages},(_,i)=>`<button data-page="${i+1}" aria-current="${page===i+1?'page':'false'}">${i+1}</button>`).join('')+
    `<button data-page="${page+1}" aria-label="Trang sau" ${page===pages?'disabled':''}>${icon('right')}</button>`;
}
$('#pagination').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  page=Number(b.dataset.page);navigate(catalogURL());$('#categories').scrollIntoView();
};
function catalogPage(name,q){
  tab=Math.max(0,tabs.indexOf(name));page=Math.max(1,parseInt(q.get('trang'),10)||1);
  category=groups[+q.get('nhom')]?+q.get('nhom'):0;
  for(const id of inputs)$('#'+id).value=q.get(id)||'';
  $('#sorter').selectedIndex=[1,2].includes(+q.get('sort'))?+q.get('sort'):0;
  $('#filters').hidden=!(history.state?.filters||['condition','kind','budget'].some(id=>q.has(id)));
  $('#filterBtn').setAttribute('aria-expanded',!$('#filters').hidden);
  $('.hero').classList.toggle('compactHero',!!tab);
  $('#sectionHead').hidden=!tab;
  $('#sectionHead').innerHTML=tab===1?'<h1>Phụ tùng đã lưu</h1><p>Những món bạn đánh dấu để đối chiếu sau.</p>':tab===2?'<h1>Tin của tôi</h1><p>Quản lý ảnh, thông số và giá bán của từng phụ tùng.</p>':'';
  document.title=['Khám phá','Đã lưu','Tin của tôi'][tab]+' · AutoParts Campus';
}
function labPage(id){
  const lab=$('#lab'),lesson=lessons[id-1];
  document.title=(lesson?.[0]||'Bài thực hành')+' · AutoParts Campus';
  if(!lesson){
    lab.innerHTML=`<div class="intro"><h1>Chọn bài thực hành</h1><p>Xem các linh kiện theo chủ đề học. Danh sách gợi ý không phải bộ lắp ráp tương thích.</p></div>
    <div class="lessons">${lessons.map(([title,desc,codes],i)=>`<a href="#bai-thuc-hanh/${i+1}">
      <div class="parts">${codes.filter(c=>!blocked(c)).slice(0,3).map(c=>item(c)?`<img src="${pics(item(c))[0]}" alt="">`:'').join('')}</div>
      <div><h2>${title}</h2><p>${desc}</p><strong>Xem ${codes.filter(c=>!blocked(c)).length} phụ tùng ${icon('right')}</strong></div></a>`).join('')}</div>`;
  }else{
    lab.innerHTML=`<div class="crumb"><a href="#bai-thuc-hanh">${icon('left')} Bài thực hành</a></div><div class="intro"><h1>${lesson[0]}</h1><p>${lesson[1]}</p></div>
      <div class="cards">${lesson[2].filter(c=>!blocked(c)).map(item).filter(Boolean).map(card).join('')||'Chưa có tin phù hợp.'}</div>`;
  }
}
function updateActions(){
  for(const b of document.querySelectorAll('main [data-save]'))b.setAttribute('aria-pressed',saved.includes(b.dataset.save));
  for(const b of document.querySelectorAll('main [data-pick]')){
    const chosen=compare.includes(b.dataset.pick);b.setAttribute('aria-pressed',chosen);
    b.innerHTML=icon(chosen?'check':'compare')+'So sánh';
  }
  if(!current)return;
  const marked=saved.includes(current.code),picked=compare.includes(current.code);
  $('#bookmark').innerHTML=icon('heart')+(marked?'Đã lưu':'Lưu tin');
  $('#bookmark').setAttribute('aria-pressed',marked);
  $('#pickDetail').innerHTML=icon('compare')+(picked?'Bỏ so sánh':'So sánh');
}
function detailsPage(p){
  current=p;
  if(!p){
    document.title='Không tìm thấy tin · AutoParts Campus';
    detail.innerHTML='<div class="intro"><h1>Không tìm thấy tin đăng</h1><a href="#kham-pha">Quay về danh mục</a></div>';return;
  }
  document.title=p.title+' · AutoParts Campus';
  const lesson=lessons.findIndex(l=>l[2].includes(p.code));
  const score=x=>(x.group===p.group?2:0)+(lesson>=0&&lessons[lesson][2].includes(x.code)?3:0)+(x.title.split(' ')[0]===p.title.split(' ')[0]?1:0);
  related=all().filter(x=>x!==p&&!blocked(x.code)&&score(x)).sort((a,b)=>score(b)-score(a)).slice(0,4);
  const viewed=recent.filter(code=>code!==p.code&&!blocked(code)&&item(code)&&!related.includes(item(code))).slice(0,4);
  recent=[p.code,...recent.filter(c=>c!==p.code)].slice(0,10);
  const back=history.state?.back;
  detail.innerHTML=`<div class="crumb"><button id="returnList">${icon('left')} Quay lại</button><a href="#kham-pha">Khám phá</a>${icon('right')}<a href="#kham-pha?nhom=${p.group}">${groups[p.group]}</a>${icon('right')}<b>${p.code}</b></div>
    <div class="sheet">${product(p)}</div>
    ${lesson>=0?`<a class="lessonBar" href="#bai-thuc-hanh/${lesson+1}">${icon('book')}<div><small>Bài thực hành gợi ý</small><b>${lessons[lesson][0]}</b></div><span>Xem bộ linh kiện</span>${icon('right')}</a>`:''}
    ${related.length?`<div class="sectionTitle"><h2>Phụ tùng liên quan</h2><a href="#kham-pha?nhom=${p.group}">Cùng hệ thống ${icon('right')}</a></div><div class="cards">${related.map(card).join('')}</div>`:''}
    ${viewed.length?`<div class="sectionTitle"><h2>Vừa xem</h2></div><div class="cards">${viewed.map(c=>card(item(c))).join('')}</div>`:''}`;
  bindGallery(detail,p);
  $('#returnList').onclick=()=>back&&history.length>1?history.back():switchTab(0);
  $('#bookmark').onclick=()=>toggle(p.code);
  $('#pickDetail').onclick=()=>pick(p.code);
  addSellerPanel(p);
}
function loadPage(){
  const [path,query]=location.hash.slice(1).split('?'),[name,id]=path.split('/');
  current=null;detail.hidden=name!=='phu-tung';$('#lab').hidden=name!=='bai-thuc-hanh';
  activity.hidden=!Object.hasOwn(activityRoutes,name);
  $('#activityLink').setAttribute('aria-current',activity.hidden?'false':'page');
  $('#catalog').hidden=!detail.hidden||!$('#lab').hidden||!activity.hidden;
  for(const a of document.querySelectorAll('nav a'))a.setAttribute('aria-current',a.hash==='#'+(name==='phu-tung'||!name?'kham-pha':name)?'page':'false');
  if(!activity.hidden)activityPage(name,id);
  else if(!detail.hidden)detailsPage(blocked(id)?null:item(id));
  else if(!$('#lab').hidden)labPage(Number(id));
  else catalogPage(name,new URLSearchParams(query));
  render();scrollTo(0,history.state?.top||0);
}
function startPages(){
  history.scrollRestoration='manual';
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();navigate(a.hash);
  });
  window.addEventListener('popstate',loadPage);
  loadPage();
}
restore();