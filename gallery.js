const detail=$('#partPage'),viewer=$('#viewer'),versus=$('#versus');
const closeButton=`<button type="button" class="close" aria-label="Đóng">${icon('x')}</button>`;
function feeText(amount){
  const fee=Math.round(amount*.1);
  return amount?`Phí dịch vụ (10%): ${money(fee)} · Dự kiến nhận <b>${money(amount-fee)}</b>`:'Miễn phí trao đổi và tặng phụ tùng.';
}
function gallery(p,large=false){
  const photos=pics(p);
  const sources=new Set(photos.filter(src=>src.startsWith(photoDir)).map(src=>/^(AS-|MP-12|KD-09|DT-12)/.test(src.slice(photoDir.length))?'AS-PL':'Dorman Products'));
  return `<div class="gallery">
    <div class="stage">
      <button type="button" class="full" aria-label="${large?'Phóng to hoặc thu nhỏ':'Mở ảnh lớn'}"><img alt="${escapeText(p.title)}"><span>${icon(large?'zoom':'expand')}</span></button>
      ${photos.length>1?`<button type="button" class="prev" aria-label="Ảnh trước">${icon('left')}</button><button type="button" class="nextPhoto" aria-label="Ảnh sau">${icon('right')}</button>`:''}
      <small class="number" aria-live="polite"></small>
    </div>
    <div class="thumbs">${photos.map((src,i)=>`<button type="button" aria-label="Ảnh ${i+1}"><img src="${src}" alt=""></button>`).join('')}</div>
    <small>${sources.size?'Ảnh tham khảo: '+[...sources].join(', '):p.photos?.length?'Ảnh do người đăng cung cấp':'Chưa có ảnh'}</small>
  </div>`;
}
function bindGallery(parent,p,initial=0){
  const photos=pics(p),el=parent.querySelector('.gallery'),full=el.querySelector('.full');
  const thumbs=el.querySelectorAll('.thumbs button');
  let index=initial, startX;
  function go(i){
    index=(i+photos.length)%photos.length;
    full.classList.remove('zoomed');
    full.querySelector('img').src=photos[index];
    el.querySelector('.number').textContent=`${index+1} / ${photos.length}`;
    thumbs.forEach((b,j)=>b.setAttribute('aria-pressed',index===j));
  }
  go(initial);
  thumbs.forEach((b,i)=>b.onclick=()=>go(i));
  if(photos.length>1){
    el.querySelector('.prev').onclick=()=>go(index-1);
    el.querySelector('.nextPhoto').onclick=()=>go(index+1);
  }
  full.ontouchstart=e=>{startX=e.touches[0].clientX;};
  full.ontouchend=e=>{
    const dx=e.changedTouches[0].clientX-startX;
    if(Math.abs(dx)>50&&!full.classList.contains('zoomed')){e.preventDefault();go(index+(dx<0?1:-1));}
  };
  parent.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1));}
  };
  full.onclick=()=>{
    if(parent===viewer){
      full.classList.toggle('zoomed');
      full.scrollLeft=(full.scrollWidth-full.clientWidth)/2;
      full.scrollTop=(full.scrollHeight-full.clientHeight)/2;
      return;
    }
    viewer.innerHTML=`<div class="titlebar"><h3>${escapeText(p.title)}</h3>${closeButton}</div>`+gallery(p,true);
    viewer.showModal();const current=bindGallery(viewer,p,index);
    viewer.onclose=()=>go(current());
  };
  return ()=>index;
}
function product(p,preview=false){
  const heading=preview?'h2':'h1';
  return `<div class="product">${gallery(p)}<div class="summary">
    <div class="meta">${meta(p)}</div><${heading}>${escapeText(p.title)}</${heading}>${price(p)}
    <h4>Thông số đối chiếu</h4><div class="specs">${p.spec.split('·').map(s=>`<span>${escapeText(s)}</span>`).join('')}</div>
    <h4>Bài thực hành và lưu ý</h4><p>${escapeText(p.note)}</p>
    <div class="cost">${feeText(p.price)}</div>
    ${preview?'':`<div class="detailActions"><button class="yellow" id="bookmark">${icon('heart')}${saved.includes(p.code)?'Bỏ lưu':'Lưu tin'}</button><button class="line" id="pickDetail">${icon('compare')}${compare.includes(p.code)?'Bỏ so sánh':'So sánh'}</button></div>`}
    <small>Chỉ dùng cho bài thực hành. Không lắp lên xe đang sử dụng.</small>
  </div></div>`;
}
function pick(code){
  if(compare.includes(code))compare=compare.filter(c=>c!==code);
  else if(compare.length<2)compare.push(code);
  else return notify('Bỏ một món trong thanh so sánh trước khi chọn thêm.');
  render();
}
$('#tray').onclick=e=>{
  const btn=e.target.closest('button');
  if(btn?.dataset.remove)pick(btn.dataset.remove);
  if(btn?.id!=='doCompare')return;
  const pair=compare.map(item);
  const rows=[['Giá / hình thức',p=>p.price?money(p.price):p.type],['Thông số',p=>p.spec],['Tình trạng',p=>p.state],['Bài thực hành',p=>p.note]];
  versus.innerHTML=`<div class="titlebar"><h2>So sánh phụ tùng</h2>${closeButton}</div>
    <div class="comparison">${pair.map(p=>`<button data-view="${p.code}">${art(p)}${escapeText(p.title)} · ${p.code}</button>`).join('')}
    ${rows.map(([label,read])=>`<b>${label}</b>${pair.map(p=>`<div>${escapeText(read(p))}</div>`).join('')}`).join('')}</div>
    <p class="hint">Đối chiếu thông số và tình trạng với yêu cầu bài thực hành trước khi chọn.</p>`;
  versus.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{versus.close();navigate('#phu-tung/'+b.dataset.view);});
  versus.showModal();versus.scrollTop=0;
};