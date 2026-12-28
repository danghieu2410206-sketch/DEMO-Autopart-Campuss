const editor=$('#editor'), warning=$('#warning'), drop=$('#drop'), input=$('#files');
const steps=[$('#imageStep'),$('#specStep'),$('#reviewStep')];
let chosen=[],editing=null,step=0,busy=false,session=0;
function confirmAction(title,message,label,action){
  const modal=$('#confirm');modal.returnValue='';
  $('#confirm h2').textContent=title;$('#confirm p').textContent=message;$('#confirm .yellow').textContent=label;
  modal.onclose=()=>{if(modal.returnValue==='ok')action();};modal.showModal();
}
function deletePost(code){
  if(locked(code))return notify('Hãy xử lý yêu cầu trước khi xóa tin.');
  confirmAction('Xóa tin '+code+'?','Bạn sẽ không thể khôi phục tin và ảnh đính kèm.','Xóa tin',()=>{
    mine=mine.filter(p=>p.code!==code);saved=saved.filter(c=>c!==code);compare=compare.filter(c=>c!==code);
    activityData.reports=activityData.reports.filter(r=>r.code!==code);
    activityData.messages=activityData.messages.filter(m=>m.code!==code);
    persist('Đã xóa tin.');switchTab(2);
  });
}
$('#reset').onclick=()=>confirmAction('Xóa dữ liệu cá nhân?','Xóa tin và ảnh của bạn, mục đã lưu, tin nhắn, yêu cầu, báo cáo và toàn bộ lịch sử trên trình duyệt này.','Xóa dữ liệu',()=>{
  mine=[];saved=[];compare=[];recent=[];activityData=emptyActivity();activity.replaceChildren();detail.replaceChildren();$('#lab').replaceChildren();persist('Đã xóa dữ liệu cá nhân.');switchTab(0);
});
function switchStep(n){
  step=n;steps.forEach((el,i)=>el.hidden=i!==step);
  document.querySelectorAll('#steps span').forEach((el,i)=>el.className=i===n?'active':i<n?'done':'');
  $('#back').textContent=n?'Quay lại':'Hủy';
  $('#next').innerHTML=(n===2?(editing?'Lưu thay đổi':'Đăng tin'):n===1?'Xem trước':'Tiếp tục')+icon(n===2?'check':'right');
  warning.textContent='';editor.scrollTop=0;
}
function openEditor(p=null){
  if(p&&locked(p.code))return notify('Tin đang gắn với một yêu cầu.');
  session++;busy=false;$('#next').disabled=false;editing=p;form.reset();
  chosen=[...(p?.photos||[])];$('#reviewStep').replaceChildren();
  $('#formTitle').textContent=p?'Chỉnh sửa tin':'Đăng tin phụ tùng';
  fields.code.readOnly=!!p;
  for(const name of ['title','code','spec','group','state','price','type','note']){
    const field=fields[name];field.setCustomValidity('');if(p)field.value=p[name];
  }
  if(!p){
    fields.state.value=states[1];
    let n=1;while(item('AP-'+n))n++;
    fields.code.value='AP-'+n;
  }
  updateSpecs();updateFees();paintChosen();switchStep(0);editor.showModal();
}
$('#create').onclick=()=>openEditor();
$('#back').onclick=()=>step?switchStep(step-1):editor.close();
editor.onclose=()=>{session++;chosen=[];$('#chosen').replaceChildren();$('#reviewStep').replaceChildren();form.reset();};
function paintChosen(){
  $('#picCount').textContent=`${chosen.length} / 6 ảnh`;
  $('#chosen').innerHTML=chosen.map((src,i)=>`<div><button type="button" data-cover="${i}" title="Đặt làm ảnh bìa"><img src="${src}" alt="Ảnh ${i+1}"><span>${i?'Làm bìa':'Ảnh bìa'}</span></button><button type="button" data-discard="${i}" aria-label="Xóa ảnh ${i+1}">${icon('x')}</button></div>`).join('');
  drop.disabled=busy||chosen.length===6;drop.classList.toggle('compact',!!chosen.length);
  $('#next').disabled=busy;
  $('#presets').querySelectorAll('button').forEach((b,i)=>{
    b.disabled=busy;b.setAttribute('aria-pressed',chosen.length===sample[i].photos.length&&sample[i].photos.every(s=>chosen.includes(s)));
  });
}
$('#presets').innerHTML=sample.map((p,i)=>`<button type="button" data-index="${i}"><img src="${p.photos[0]}" alt="">${p.title}<small>${p.photos.length} ảnh</small></button>`).join('');
$('#presets').onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  const p=sample[b.dataset.index];
  const use=()=>{
    chosen=[...p.photos];warning.textContent='';paintChosen();
    if(!editing){
      for(const name of ['title','spec','group','note','type','state'])fields[name].value=p[name];
      fields.price.value=p.price||'';updateSpecs();updateFees();
    }
  };
  if(chosen.length)confirmAction('Thay bộ ảnh?',editing?'Thay ảnh đã chọn và giữ nguyên thông tin tin đăng.':'Ảnh và thông tin sẽ được thay bằng nội dung từ thư viện. Bạn có thể chỉnh sửa ở bước tiếp theo.','Thay ảnh',use);
  else use();
};
$('#chosen').onclick=e=>{
  const b=e.target.closest('button');if(!b||busy)return;
  if(b.hasAttribute('data-cover'))chosen.unshift(chosen.splice(+b.dataset.cover,1)[0]);
  else chosen.splice(+b.dataset.discard,1);
  warning.textContent='';paintChosen();
};
async function resize(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>8*1024*1024)throw Error();
  const bitmap=await createImageBitmap(file);
  const factor=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*factor));canvas.height=Math.max(1,Math.round(bitmap.height*factor));
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  return canvas.toDataURL('image/webp',.9);
}
async function addFiles(files){
  if(busy||!files.length)return;
  const id=session;busy=true;paintChosen();warning.textContent='Đang xử lý ảnh trên máy…';
  const messages=new Set();
  for(const file of files){
    if(chosen.length===6){messages.add('Tối đa 6 ảnh.');break;}
    try{
      const src=await resize(file);if(id!==session)return;
      if(chosen.includes(src))messages.add('Đã bỏ qua ảnh trùng.');else chosen.push(src);
    }catch{messages.add('Có ảnh không đọc được, sai định dạng hoặc vượt 8 MB.');}
    if(id!==session)return;
  }
  busy=false;paintChosen();warning.textContent=[...messages].join(' ');
}
drop.onclick=()=>input.click();
input.onchange=()=>{addFiles([...input.files]);input.value='';};
editor.ondragover=e=>{e.preventDefault();if(!step)drop.classList.add('over');};
editor.ondragleave=()=>drop.classList.remove('over');
editor.ondrop=e=>{e.preventDefault();drop.classList.remove('over');if(!step)addFiles([...e.dataTransfer.files]);};
function updateFees(){
  const sale=fields.type.value==='Bán';$('#amount').hidden=fields.price.disabled=!sale;
  $('#fees').classList.toggle('wide',!sale);
  document.querySelectorAll('.deal button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===fields.type.value));
  $('#fees').innerHTML=sale&&!fields.price.valueAsNumber?'Nhập giá bán để xem phí và số tiền dự kiến nhận.':feeText(sale?fields.price.valueAsNumber:0);
}
document.querySelectorAll('.deal button').forEach(b=>b.onclick=()=>{fields.type.value=b.textContent;updateFees();});
function updateSpecs(){
  const tokens=fields.spec.value.split('·').map(s=>s.trim());
  document.querySelectorAll('.quickSpecs button').forEach(b=>b.setAttribute('aria-pressed',tokens.includes(b.textContent)));
}
fields.spec.oninput=updateSpecs;
document.querySelectorAll('.quickSpecs button').forEach(b=>b.onclick=()=>{
  const chosenSpec=b.textContent;
  const match=chosenSpec.endsWith(' V')?/^\d+\s*V$/i:/^Giắc \d+ chân$/i;
  const tokens=fields.spec.value.split('·').map(s=>s.trim()).filter(Boolean);
  const next=tokens.filter(s=>!match.test(s));
  if(!tokens.includes(chosenSpec))next.splice(chosenSpec.endsWith(' V')?0:(/^\d+\s*V$/i.test(next[0])?1:0),0,chosenSpec);
  const spec=next.join(' · ');
  if(spec.length>85){warning.textContent='Thông số dài quá 85 ký tự. Hãy chuyển bớt sang phần lưu ý.';return;}
  fields.spec.value=spec;fields.spec.dispatchEvent(new Event('input',{bubbles:true}));
});
fields.type.onchange=fields.price.oninput=updateFees;
form.oninput=e=>{e.target.setCustomValidity('');warning.textContent='';};
function collect(){
  const p=Object.fromEntries(new FormData(form));
  for(const field of ['title','spec','note']){
    p[field]=p[field].trim();fields[field].setCustomValidity(p[field]?'':'Hãy nhập nội dung.');
  }
  p.code=p.code.toUpperCase();
  fields.code.setCustomValidity(!editing&&item(p.code)?'Mã tin đã tồn tại, hãy chọn mã khác.':'');
  return {...p,group:Number(p.group),price:Number(p.price||0),photos:[...chosen]};
}
form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  if(!step){
    if(!chosen.length){warning.textContent='Chọn ít nhất một ảnh từ thiết bị hoặc thư viện phụ tùng.';return;}
    return switchStep(1);
  }
  const p=collect();
  if(!form.reportValidity())return;
  if(step===1){
    $('#reviewStep').innerHTML=product(p,true);bindGallery($('#reviewStep'),p);switchStep(2);return;
  }
  if(editing)mine[mine.indexOf(editing)]=p;else mine.unshift(p);
  persist(editing?'Đã lưu thay đổi.':'Đã thêm vào Tin của tôi.');
  editor.close();switchTab(2);$('#results').scrollIntoView();
};