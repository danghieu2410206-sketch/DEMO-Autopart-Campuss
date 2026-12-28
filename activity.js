// Local role-play only. All records start empty and share the existing browser store.
const activity=$('#activity'),requestBox=$('#requestBox');
const activityRoutes={'hop-thu':'Hộp thư','lich-su':'Lịch sử','quan-ly':'Quản lý','nguoi-dang':'Người đăng'};
const emptyActivity=()=>({messages:[],orders:[],reports:[]});
let activityData=emptyActivity();
const blocked=code=>activityData.reports.some(r=>r.code===code&&r.state==='hidden');
const orderFor=code=>activityData.orders.find(o=>(o.code===code||o.swap===code)&&!['cancel','reject'].includes(o.state));
const locked=code=>!!orderFor(code);
const orderLabels={pending:'Chờ xác nhận',held:'Đang giữ',done:'Hoàn tất',cancel:'Đã hủy',reject:'Đã từ chối'};
const dateText=time=>new Date(time).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const team=p=>mine.includes(p)?0:p.group;
const teamName=id=>id?'Nhóm '+groups[id]:'Tin của tôi';
const compactPart=p=>`<a class="compactPart" href="#phu-tung/${p.code}"><img alt="" src="${pics(p)[0]}"><div><b>${escapeText(p.title)}</b><small>${p.code} · ${p.price?money(p.price):p.type}</small></div></a>`;
const emptyPanel=(title,body)=>`<div class="emptyPanel"><h3>${title}</h3><p>${body}</p><a class="yellow" href="#kham-pha">Khám phá phụ tùng</a></div>`;
function statusTag(p){
  const order=orderFor(p.code);
  if(!order)return '';
  const completed=order.swap?'Đã đổi':order.price?'Đã bán':'Đã tặng';
  return `<b class="stock">${order.state==='done'?completed:orderLabels[order.state]}</b>`;
}
function addSellerPanel(p){
  const own=mine.includes(p),id=team(p),order=orderFor(p.code);
  const action=p.type==='Trao đổi'?'Đề nghị đổi':p.price?'Đề nghị giá / Giữ món':'Xin nhận';
  const report=activityData.reports.find(r=>r.code===p.code);
  const holder=detail.querySelector('.gallery');
  holder.insertAdjacentHTML('beforeend',`<div class="seller">
    <a href="#nguoi-dang/${id}"><span class="avatar">${icon('person')}</span><div><small>Người đăng</small><b>${teamName(id)}</b></div>${icon('right')}</a>
    ${own?'':`<button id="flag" ${report?'disabled':''}>${report?'Đã báo cáo':'Báo cáo tin'}</button>`}</div>`);
  detail.querySelector('.detailActions').insertAdjacentHTML('beforebegin',`<div class="dealRow">
    ${own?'':`<a class="line" href="#hop-thu/${p.code}">${icon('mail')} Nhắn tin</a>`}
    ${order?`<a class="yellow" href="#lich-su">${statusTag(p)} ${icon('right')}</a>`:
      own?`<button class="yellow" data-edit="${p.code}">Sửa tin</button>`:`<button id="propose" class="yellow">${action}</button>`}
  </div>`);
  if($('#propose'))$('#propose').onclick=()=>openRequest(p);
  if($('#flag'))$('#flag').onclick=()=>openRequest(p,true);
}
function openRequest(p,report=false){
  const swap=p.type==='Trao đổi';
  const available=mine.filter(m=>!locked(m.code)&&!blocked(m.code));
  const needPost=!report&&swap&&!available.length;
  let fields='';
  if(report)fields='<label>Lý do báo cáo<select name="reason"><option>Thông số không khớp</option><option>Ảnh không đúng phụ tùng</option><option>Nghi ngờ tài sản của trường</option><option>Không phù hợp cho thực hành</option></select></label>';
  else if(needPost)fields='<p>Bạn cần đăng một phụ tùng còn trống để đề nghị đổi. Hãy tạo tin rồi quay lại món này.</p>';
  else if(swap)fields=`<label>Chọn món của bạn<select name="swap">${available.map(m=>`<option value="${m.code}">${escapeText(m.title)} · ${m.code}</option>`).join('')}</select></label>`;
  else if(p.price)fields=`<label>Giá đề nghị (đ)<input required name="price" type="number" value="${p.price}" min="1" max="${p.price}"></label><small>Giữ nguyên giá niêm yết hoặc nhập giá thấp hơn để thương lượng.</small>`;
  if(!report&&!needPost)fields+='<label>Điểm hẹn trong trường<select name="place"><option>Sảnh xưởng thực hành</option><option>Sảnh thư viện</option><option>Sân trường</option></select></label>';
  requestBox.innerHTML=`<div class="titlebar"><h2 id="requestTitle">${report?'Báo cáo tin':swap?'Đề nghị trao đổi':p.price?'Yêu cầu giữ món':'Xin nhận phụ tùng'}</h2>${closeButton}</div>
    <form><div class="compactPart"><img alt="" src="${pics(p)[0]}"><div><b>${escapeText(p.title)}</b><small>${p.code} · ${p.price?money(p.price):p.type}</small></div></div>${fields}<small>Chỉ lưu trên máy này. Không gửi đến người khác hoặc thu tiền.</small>
    <button class="yellow">${report?'Ghi nhận báo cáo':needPost?'Đăng phụ tùng':swap?'Đề nghị đổi':'Tạo yêu cầu'}</button></form>`;
  requestBox.querySelector('form').onsubmit=e=>{
    e.preventDefault();const f=new FormData(e.currentTarget);requestBox.close();
    if(needPost){openEditor();return;}
    if(report){
      activityData.reports.unshift({code:p.code,reason:f.get('reason'),state:'pending'});
      persist('Đã ghi nhận trong mục Quản lý.');loadPage();return;
    }
    const other=f.get('swap');
    if(locked(p.code)||blocked(p.code)||(swap&&!available.some(m=>m.code===other)))return notify('Món này không còn trống.');
    activityData.orders.unshift({code:p.code,title:p.title,type:p.type,swap:other,otherTitle:other?item(other).title:'',
      price:Number(f.get('price')),place:f.get('place'),state:'pending',created:Date.now()});
    persist('Đã tạo yêu cầu.');navigate('#lich-su');
  };
  requestBox.showModal();
}
function sellerPage(id){
  const products=all().filter(p=>String(team(p))===id&&!blocked(p.code));
  if(!products.length)return emptyPanel('Chưa có tin','Không tìm thấy phụ tùng của người đăng này.');
  const available=products.filter(p=>!locked(p.code));
  const subjects=[...new Set(products.map(p=>groups[p.group]))].join(', ');
  return `<div class="profile"><span class="avatar">${icon('person')}</span><div><h1>${teamName(Number(id))}</h1><p>${subjects} · ${available.length} / ${products.length} tin còn trống</p></div></div>
    <div class="cards">${products.map(card).join('')}</div>`;
}
function mailbox(id){
  const codes=[...new Set(activityData.messages.map(m=>m.code).reverse())].filter(c=>item(c)&&!blocked(c));
  if(id&&item(id)&&!blocked(id)&&!mine.includes(item(id))&&!codes.includes(id))codes.unshift(id);
  const code=codes.includes(id)?id:codes[0];
  if(!code)return emptyPanel('Chưa có cuộc trò chuyện','Mở một phụ tùng và chọn Nhắn tin để hỏi về giắc, dây nối hoặc tình trạng.');
  const p=item(code),thread=activityData.messages.filter(m=>m.code===code);
  return `<div class="mailLayout"><aside>${codes.map(c=>`<a href="#hop-thu/${c}" aria-current="${code===c?'page':'false'}"><img src="${pics(item(c))[0]}" alt=""><div><b>${escapeText(item(c).title)}</b><small>${teamName(team(item(c)))}</small></div></a>`).join('')}</aside>
    <div class="conversation">${compactPart(p)}
      <div class="log" role="log">${thread.map(m=>`<div class="bubble ${m.seller?'reply':''}"><small>${m.seller?teamName(team(p)):'Người tìm'} · ${dateText(m.at)}</small><div>${escapeText(m.text)}</div></div>`).join('')||'<p>Hỏi về tình trạng hoặc phụ kiện còn thiếu trước khi đề nghị giữ món.</p>'}</div>
      <form id="compose"><label>Viết với vai <select name="role"><option value="buyer">Người tìm</option><option value="seller">Người đăng</option></select></label>
      <div><input name="message" required maxlength="400" aria-label="Nội dung tin nhắn" placeholder="Nhập tin nhắn…" autocomplete="off"><button class="yellow">Gửi</button></div></form>
    </div></div>`;
}
function bindMessages(){
  const form=$('#compose');if(!form)return;
  const log=$('.log');log.scrollTop=log.scrollHeight;
  form.onsubmit=e=>{
    e.preventDefault();const f=new FormData(form),text=f.get('message').trim();if(!text)return;
    const code=$('.mailLayout [aria-current=page]').hash.split('/')[1];
    activityData.messages.push({code,text,seller:f.get('role')==='seller',at:Date.now()});
    persist('Đã lưu cuộc trò chuyện trên máy.');activityPage('hop-thu',code);
    $('#compose select').value=f.get('role');$('#compose input').focus();
  };
}
const transitions={pending:{held:'Chấp nhận',reject:'Từ chối',cancel:'Rút yêu cầu'},held:{done:'Xác nhận đã nhận',cancel:'Hủy giữ'}};
function historyPage(){
  if(!activityData.orders.length)return emptyPanel('Chưa có yêu cầu','Bạn có thể đề nghị giá, xin nhận hoặc chọn một phụ tùng của mình để đổi.');
  return `<div class="records">${activityData.orders.map((o,i)=>{
    const state=orderLabels[o.state],choices=transitions[o.state]||{};
    return `<article><div class="recordTop"><span>${dateText(o.created)} · ${o.code}</span><b>${state}</b></div>
      <h3><a href="#phu-tung/${o.code}">${escapeText(o.title)}</a></h3>
      <p>${o.swap?'Đổi với '+escapeText(o.otherTitle)+' · '+o.swap:o.price?money(o.price):'Tặng'} · ${o.place}</p>
      ${o.price?`<small>${feeText(o.price)}</small>`:''}
      <div class="recordActions">${Object.entries(choices).map(([key,label])=>`<button class="${['done','held'].includes(key)?'yellow':'line'}" data-index="${i}" data-step="${key}">${label}</button>`).join('')}
      ${blocked(o.code)?'':`<a href="#hop-thu/${o.code}">Hộp thư ${icon('right')}</a>`}</div></article>`;
  }).join('')}</div>`;
}
function changeOrder(index,next){
  const o=activityData.orders[index],label=transitions[o.state]?.[next];if(!label)return;
  const actor=next==='held'||next==='reject'?'người đăng':'người tìm';
  confirmAction(label+'?',`Vai ${actor} · ${o.title}. Chỉ cập nhật trạng thái trên máy, không thanh toán.`,label,()=>{
    o.state=next;if(next==='done')o.finished=Date.now();
    persist('Đã cập nhật yêu cầu.');activityPage('lich-su');
  });
}
function monthStats(){
  const now=new Date();
  const completed=activityData.orders.filter(o=>{
    const date=new Date(o.finished);
    return o.state==='done'&&date.getFullYear()===now.getFullYear()&&date.getMonth()===now.getMonth();
  });
  const sales=completed.filter(o=>o.price>0);
  const revenue=sales.reduce((sum,o)=>sum+Math.round(o.price*.1),0);
  const cost=200000+sales.length*5000;
  return {sales:sales.length,free:completed.length-sales.length,revenue,cost,balance:revenue-cost};
}
function management(){
  const stats=monthStats();
  const reports=activityData.reports.map((r,i)=>{
    const p=item(r.code);if(!p)return '';
    const hidden=r.state==='hidden';
    return `<article><div class="recordTop"><strong>${escapeText(p.title)} · ${p.code}</strong><b>${hidden?'Đã ẩn':r.state==='clear'?'Đã duyệt':'Chờ duyệt'}</b></div>
      <p>${escapeText(r.reason)}</p><div class="recordActions">
      ${hidden?'':`<a href="#phu-tung/${p.code}">Xem tin</a>`}
      ${r.state==='pending'||hidden?`<button class="line" data-review="${i}" data-choice="clear">${hidden?'Hiện lại':'Giữ tin'}</button>`:''}
      ${!hidden?`<button class="line" data-review="${i}" data-choice="hidden">Ẩn tin</button>`:''}</div></article>`;
  }).join('');
  return `<div class="ledger"><div><h2>Thu – chi tháng ${new Date().getMonth()+1}</h2><p>${stats.sales} lượt bán · ${stats.free} lượt đổi hoặc tặng đã hoàn tất</p></div>
    <dl><div><dt>Phí dịch vụ</dt><dd>${money(stats.revenue)}</dd></div><div><dt>Chi phí vận hành</dt><dd>${money(stats.cost)}</dd></div><div><dt>Chênh lệch</dt><dd>${money(stats.balance)}</dd></div></dl>
    <small>Chỉ tính lượt bán hoàn tất: phí 10% giá chốt, hỗ trợ 5.000 đ/lượt và 200.000 đ cố định/tháng. Chưa trừ 600.000 đ đầu tư ban đầu.</small></div>
    <div class="sectionTitle"><h2>Kiểm duyệt tin</h2></div><div class="records">${reports||'<p>Chưa có báo cáo. Chọn “Báo cáo tin” ở trang phụ tùng để chuyển tin đến đây.</p>'}</div>`;
}
function reviewReport(index,choice){
  const report=activityData.reports[index];if(!report)return;
  const order=orderFor(report.code);
  if(choice==='hidden'&&order&&order.state!=='done')return notify('Hãy xử lý yêu cầu trong Lịch sử trước khi ẩn tin.');
  report.state=choice;
  if(choice==='hidden')compare=compare.filter(c=>c!==report.code);
  persist('Đã cập nhật trạng thái tin.');activityPage('quan-ly');render();
}
activity.addEventListener('click',e=>{
  const data=e.target.closest('button')?.dataset;
  if(data?.step)changeOrder(data.index,data.step);
  if(data?.choice)reviewReport(data.review,data.choice);
});
function activityPage(name,id){
  document.title=activityRoutes[name]+' · AutoParts Campus';
  const hints={
    'hop-thu':'Đổi vai để thực hành hội thoại trên cùng thiết bị. Không gửi ra ngoài, không nhập thông tin cá nhân.',
    'lich-su':'Người đăng duyệt yêu cầu, người tìm xác nhận nhận món. Bạn điều khiển cả hai vai trên máy này.',
    'quan-ly':'Số liệu minh họa từ các thao tác trên trình duyệt này, không phải doanh thu thực.'
  };
  const content=name==='hop-thu'?mailbox(id):name==='lich-su'?historyPage():name==='quan-ly'?management():sellerPage(id);
  activity.innerHTML=name==='nguoi-dang'?`<div class="crumb"><a href="#kham-pha">${icon('left')} Khám phá</a></div>${content}`:
    `<div class="activityTabs">${Object.keys(hints).map(route=>`<a href="#${route}" aria-current="${route===name?'page':'false'}">${activityRoutes[route]}</a>`).join('')}</div>
      <p class="activityHint">${hints[name]}</p>${content}`;
  if(name==='hop-thu')bindMessages();
}