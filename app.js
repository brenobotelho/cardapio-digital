/* Interface do cardápio. O catálogo fica em menu.js e os ícones em icons.js. */
paths.bookmark='M6 3h12v19l-6-4-6 4V3z';
paths.chevronDown='M5 9l7 7 7-7';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const $=s=>document.querySelector(s);
const allItems=menu.flatMap(group=>group.items);
const money=value=>value==null?'Consulte a equipe':value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const normalize=value=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const ITEMS_PER_PAGE=3;
const catalogPages=menu.flatMap((group,category)=>{
  const sheets=[];
  for(let start=0;start<group.items.length;start+=ITEMS_PER_PAGE){
    sheets.push({category,items:group.items.slice(start,start+ITEMS_PER_PAGE),part:Math.floor(start/ITEMS_PER_PAGE)+1,parts:Math.ceil(group.items.length/ITEMS_PER_PAGE)});
  }
  return sheets;
});
let pages=catalogPages,pageIndex=0,query='',flipping=false,flipCleanup=null;
let saved={},selectedItem=null,quantity=1,waiterMode=false,toastTimer;
const categoryCopy={
  0:['Um novo motivo para brindar.','Descubra os sabores que chegaram à nossa mesa.','Novos encontros.'],
  1:['Boa companhia. Boas escolhas.','Uma pausa para aproveitar, dividir e brindar.','O encontro começa aqui.'],
  2:['Para abrir os bons momentos.','Comece pelo primeiro sabor. O resto é boa companhia.','Um começo de respeito.'],
  3:['O fogo faz a sua parte.','Cortes na parrila e acompanhamentos para transformar a mesa em ponto de encontro.','Direto da nossa brasa.'],
  4:['Seu almoço, no ponto.','Pratos executivos para fazer uma boa pausa no dia.','Sabor à mesa.'],
  5:['Os detalhes fazem a mesa.','Escolha os acompanhamentos para completar seu encontro.','A combinação é sua.'],
  6:['Feito para compartilhar.','Peça espaço na mesa. Bons sabores ficam ainda melhores em companhia.','Mais um bom motivo.'],
  7:['O melhor pode ficar para o final.','Um doce momento para fechar o encontro. Ou começar outro.','Fique mais um pouco.'],
  8:['Uma pausa refrescante.','Escolha a bebida que acompanha o seu momento.','Do seu jeito.'],
  9:['Todo o sabor do seu brinde.','Combinações sem álcool para acompanhar a conversa.','Um brinde aos encontros.'],
  10:['A conversa pede um brinde.','Chopp e cervejas para acompanhar a mesa.','Boa conversa.'],
  11:['Seu próximo bom brinde.','Clássicos e combinações para ficar na memória.','Feito para brindar.'],
  12:['Escolha seu próximo brinde.','Explore nossa seleção de doses.','Bons momentos.'],
  13:['A mesa merece companhia.','Garrafas e combos para compartilhar o encontro.','Reúna a mesa.'],
  14:['Um encontro em cada taça.','Descubra os rótulos disponíveis com a nossa equipe.','Sirva bons momentos.'],
  15:['Guarde um lugar para os encontros.','Consulte as informações sobre reservas com a equipe.','A gente se encontra aqui.']
};

/* Guardados: apenas localStorage; nenhuma chamada de pedido ou reserva. */
try{
  const stored=JSON.parse(localStorage.getItem('brothers-selection')||'{}');
  if(stored&&typeof stored==='object')for(const [id,n] of Object.entries(stored)){
    if(allItems.some(p=>p.id===id&&p.price!=null)&&Number.isInteger(n)&&n>0&&n<=99)saved[id]=n;
  }
}catch{}

function renderCategories(){
  const focusedCategory=document.activeElement?.closest('#categories [data-category]')?.dataset.category;
  const category=pages[pageIndex]?.category;
  $('#categories').innerHTML=menu.map((group,i)=>`<button data-category="${i}" class="${!query&&category===i?'active':''}" aria-current="${!query&&category===i?'true':'false'}">${icon(group.icon)}${group.name}</button>`).join('');
  if(focusedCategory)$('#categories').querySelector(`[data-category="${focusedCategory}"]`)?.focus({preventScroll:true});
}

function renderItem(item){
  const isSaved=!!saved[item.id];
  return `<article class="menu-item"><button class="item-main ${item.image?'':'no-image'}" data-detail="${item.id}" aria-label="Ver detalhes de ${esc(item.name)}"><div><h3>${esc(item.name)}</h3>${item.description?`<p>${esc(item.description)}</p>`:''}<span class="item-detail-hint">Conhecer o item</span></div>${item.image?`<img src="${item.image}" alt="${esc(item.name)}" loading="eager">`:''}</button><div class="item-bottom"><span class="item-price">${money(item.price)}</span>${item.price!=null?`<button class="save-item ${isSaved?'is-saved':''}" data-save="${item.id}" aria-label="${isSaved?'Ver guardado':'Guardar'} ${esc(item.name)}">${icon(isSaved?'check':'bookmark')}<span>${isSaved?`Guardado · ${saved[item.id]}`:'Guardar'}</span></button>`:''}</div></article>`;
}

function renderBook(){
  const sheet=pages[pageIndex];
  const group=menu[sheet?.category??0];
  const copy=query?['Encontre seu próximo favorito.','Busque pelo nome de um prato, drink ou ingrediente.','Seu momento, sua escolha.']:categoryCopy[sheet.category];
  const editorialPhoto=(sheet?.items.find(item=>item.image)||group.items.find(item=>item.image))?.image;
  $('#editorialPage').innerHTML=`<div class="paper-masthead"><img src="assets/logo-oficial.jpg" alt="The Brothers Gastro Bar"><span>À MESA · THE BROTHERS</span></div><div class="editorial-heading"><p class="paper-eyebrow">${query?'UMA NOVA DESCOBERTA':esc(group.name)}</p><h2>${esc(copy[0])}</h2><p>${esc(copy[1])}</p></div>${editorialPhoto?`<div class="editorial-image"><img src="${editorialPhoto}" alt="${esc(group.name)}"><span>${esc(copy[2])}</span></div>`:`<div class="editorial-symbol">${icon(query?'search':group.icon)}</div>`}<div class="paper-bottom"><span>CARDÁPIO DEMONSTRATIVO</span>${icon('fork')}<span>FEITO PARA COMPARTILHAR</span></div>`;
  $('#menuPage').innerHTML=`<div class="paper-topline"><span>THE BROTHERS GASTROBAR</span><span>FOLHEIE. DESCUBRA. GUARDE.</span></div><div class="page-heading"><h2 id="categoryTitle">${query?'Sua busca':esc(group.name)}</h2>${icon(query?'search':group.icon)}</div><p class="page-subtitle">${query?`${pages.flatMap(p=>p.items).length} resultados para “${esc(query)}”`:`${sheet.parts>1?`Parte ${sheet.part} de ${sheet.parts} · `:''}Toque em um item para conhecer os detalhes.`}</p><div id="pageItems">${sheet?sheet.items.map(renderItem).join(''):`<div class="empty">${icon('search')}<h3>Nenhum sabor encontrado.</h3><p>Tente outro prato, drink ou ingrediente.</p><button class="gold-button" id="clearSearch">Limpar busca</button></div>`}</div><div class="paper-page-footer"><span>PREÇOS EM REAIS · CONFIRME COM A EQUIPE</span><span>${String(pageIndex+1).padStart(2,'0')}</span></div><div class="page-corner" aria-hidden="true"></div>`;
  $('#prevPage').disabled=pageIndex===0;
  $('#nextPage').disabled=pageIndex>=pages.length-1;
  $('#pageNumber').textContent=`FOLHA ${String(pageIndex+1).padStart(2,'0')} / ${String(Math.max(1,pages.length)).padStart(2,'0')}`;
  if(!query)$('#searchAnnouncement').textContent=`${group.name}. Parte ${sheet.part} de ${sheet.parts}. Folha ${pageIndex+1} de ${pages.length}.`;
  renderCategories();
}

/* Uma folha com frente e verso gira sobre a lombada; o novo conteúdo está embaixo. */
function cancelFlip(){if(flipCleanup)flipCleanup()}
function turnTo(index,animate=true){
  if(flipping||index===pageIndex||index<0||index>=pages.length)return;
  const direction=index>pageIndex?1:-1;
  const oldPage=$('#menuPage').cloneNode(true);
  pageIndex=index;
  renderBook();
  const active=$('#categories .active');
  if(active){const strip=$('#categories');strip.scrollTo({left:active.offsetLeft-strip.offsetLeft-strip.clientWidth/2+active.clientWidth/2,behavior:reducedMotion.matches?'instant':'smooth'})}
  if($('#book').getBoundingClientRect().top < -80)$('#book').scrollIntoView({block:'start',behavior:reducedMotion.matches?'instant':'smooth'});
  if(!animate||reducedMotion.matches)return;
  flipping=true;
  const leaf=document.createElement('div');
  leaf.className=`flip-leaf${direction<0?' reverse':''}`;
  leaf.setAttribute('aria-hidden','true');
  leaf.inert=true;
  const front=document.createElement('div');front.className='flip-front';
  const face=direction>0?oldPage:$('#menuPage').cloneNode(true);
  face.removeAttribute('id');face.removeAttribute('aria-labelledby');
  face.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
  front.append(face);
  leaf.append(front);
  const back=document.createElement('div');back.className='flip-back';
  back.innerHTML='<img src="assets/logo-oficial.jpg" alt=""><p>Bons encontros à mesa.</p>';
  leaf.append(back);$('#book').append(leaf);$('#book').classList.add('is-flipping');
  const done=()=>{clearTimeout(fallback);leaf.remove();$('#book').classList.remove('is-flipping');flipping=false;flipCleanup=null};
  const fallback=setTimeout(done,1000);flipCleanup=done;
  leaf.addEventListener('animationend',done,{once:true});
}

function chooseCategory(category){
  cancelFlip();
  query='';$('#search').value='';pages=catalogPages;
  const index=pages.findIndex(p=>p.category===category);
  if(index===pageIndex){renderBook();return}
  turnTo(index);
}

function openDialog(dialog){dialog.showModal();document.body.classList.add('modal-open')}
document.querySelectorAll('dialog').forEach(dialog=>{
  dialog.querySelector('.dialog-close').onclick=()=>dialog.close();
  dialog.addEventListener('close',()=>document.body.classList.remove('modal-open'));
  dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return;
    const r=dialog.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
  });
});

function openDetail(id){
  cancelFlip();
  selectedItem=allItems.find(item=>item.id===id);if(!selectedItem)return;
  quantity=saved[id]||1;const item=selectedItem;
  $('#detailBody').innerHTML=`${item.image?`<img class="detail-image" src="${item.image}" alt="${esc(item.name)}">`:''}<div class="detail-content"><p class="eyebrow">${esc(menu[item.category].name)}</p><h2 id="detailName">${esc(item.name)}</h2><p class="detail-description">${esc(item.description||'Consulte nossa equipe para conhecer os ingredientes, o preparo e a disponibilidade deste item.')}</p><span class="item-price">${money(item.price)}</span>${item.price!=null?`<div class="detail-controls"><div class="quantity"><button id="qtyMinus" aria-label="Diminuir quantidade">${icon('minus')}</button><span id="detailQty" aria-live="polite">${quantity}</span><button id="qtyPlus" aria-label="Aumentar quantidade">${icon('plus')}</button></div><button class="gold-button" id="detailSave">${icon('bookmark')} Guardar · ${money(item.price*quantity)}</button></div><p class="detail-note">Apenas guardamos sua escolha neste dispositivo. Depois, mostre os guardados ao garçom.</p>`:'<p class="detail-note">Consulte as informações e a disponibilidade de reservas pessoalmente com a equipe.</p>'}</div>`;
  openDialog($('#detailDialog'));
  if(item.price!=null){
    $('#qtyMinus').onclick=()=>changeQuantity(-1);$('#qtyPlus').onclick=()=>changeQuantity(1);
    $('#detailSave').onclick=()=>{saveItem(id,quantity);$('#detailDialog').close()};
    $('#qtyMinus').disabled=quantity===1;$('#qtyPlus').disabled=quantity===99;
  }
}
function changeQuantity(delta){
  quantity=Math.max(1,Math.min(99,quantity+delta));$('#detailQty').textContent=quantity;
  $('#qtyMinus').disabled=quantity===1;$('#qtyPlus').disabled=quantity===99;
  $('#detailSave').innerHTML=`${icon('bookmark')} Guardar · ${money(selectedItem.price*quantity)}`;
}
function saveItem(id,n=1){
  saved[id]=n;persistSaved();
  $('#toast').textContent='Guardado. Mostre sua seleção ao garçom.';$('#toast').classList.add('visible');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2600);
}
function persistSaved(){
  try{localStorage.setItem('brothers-selection',JSON.stringify(saved))}catch{}
  document.querySelectorAll('.saved-count').forEach(el=>el.textContent=Object.values(saved).reduce((a,b)=>a+b,0));
  document.querySelectorAll('[data-save]').forEach(button=>{
    const n=saved[button.dataset.save];const item=allItems.find(p=>p.id===button.dataset.save);
    button.classList.toggle('is-saved',!!n);button.innerHTML=`${icon(n?'check':'bookmark')}<span>${n?`Guardado · ${n}`:'Guardar'}</span>`;
    button.setAttribute('aria-label',`${n?'Ver guardado':'Guardar'} ${item.name}`);
  });
  if($('#savedDialog').open)renderSaved();
}
function renderSaved(){
  const entries=Object.entries(saved);
  if(!entries.length)waiterMode=false;
  $('#savedDialog').classList.toggle('waiter-mode',waiterMode);
  $('#savedTitle').textContent=waiterMode?'Nossa seleção':'Meus guardados';
  $('.saved-intro').textContent=waiterMode?'Chame o garçom e mostre esta tela. A equipe confirma os itens e a disponibilidade com você.':'Sua lista para mostrar ao garçom. Você pode ajustar as quantidades antes.';
  $('#savedItems').innerHTML=entries.length?entries.map(([id,n])=>{
    const item=allItems.find(p=>p.id===id);
    return `<article class="saved-row"><span class="waiter-badge">${n}×</span>${item.image?`<img src="${item.image}" alt="">`:''}<div class="saved-description"><h3>${esc(item.name)}</h3><small>${n} × ${money(item.price)} · ${money(item.price*n)}</small></div><div class="quantity"><button data-quantity="${id}" data-delta="-1" aria-label="Remover uma unidade de ${esc(item.name)}">${icon('minus')}</button><span>${n}</span><button data-quantity="${id}" data-delta="1" aria-label="Adicionar uma unidade de ${esc(item.name)}" ${n===99?'disabled':''}>${icon('plus')}</button></div></article>`;
  }).join(''):`<div class="empty">${icon('bookmark')}<h3>Seu encontro começa no cardápio.</h3><p>Toque em Guardar nos itens que gostar.<br>Eles aparecem aqui, prontos para mostrar ao garçom.</p><button class="gold-button" id="browseSaved">Continuar folheando</button></div>`;
  $('#savedSummary').innerHTML=entries.length?`<div class="saved-total"><span>Total estimado</span><strong>${money(entries.reduce((sum,[id,n])=>sum+allItems.find(p=>p.id===id).price*n,0))}</strong></div><div class="saved-actions">${waiterMode?'<button class="text-button" id="editSaved">Voltar e ajustar seleção</button>':`<button class="gold-button" id="showWaiter">${icon('fork')} Mostrar ao garçom</button><button class="text-button" id="continueBrowsing">Continuar folheando</button>`}</div><p class="saved-disclaimer">Cardápio demonstrativo. Nenhum pedido é enviado e o garçom não é chamado pelo site. Valores de serviço e outros adicionais não estão incluídos.</p>`:'';
}
function openSaved(){waiterMode=false;renderSaved();openDialog($('#savedDialog'))}
function browse(){ $('#savedDialog').close();$('#cardapio').scrollIntoView({behavior:reducedMotion.matches?'instant':'smooth'}) }

document.addEventListener('click',event=>{
  const target=event.target;
  if(target.closest('[data-open-saved]'))openSaved();
  const category=target.closest('[data-category]');
  if(category){chooseCategory(Number(category.dataset.category));if($('#categoriesDialog').open)$('#categoriesDialog').close()}
  const details=target.closest('[data-detail]');if(details)openDetail(details.dataset.detail);
  const save=target.closest('[data-save]');if(save){const id=save.dataset.save;saved[id]?openDetail(id):saveItem(id)}
  const adjust=target.closest('[data-quantity]');
  if(adjust){
    const id=adjust.dataset.quantity,delta=adjust.dataset.delta;
    saved[id]=Math.max(0,Math.min(99,saved[id]+Number(delta)));
    if(!saved[id])delete saved[id];
    persistSaved();
    const replacement=$('#savedItems').querySelector(`[data-quantity="${id}"][data-delta="${delta}"]:not(:disabled)`)
      ||$('#savedItems').querySelector(`[data-quantity="${id}"]:not(:disabled)`)
      ||$('#savedItems').querySelector('button')||$('#savedDialog .dialog-close');
    replacement?.focus({preventScroll:true});
  }
  if(target.closest('#showWaiter')){waiterMode=true;renderSaved();$('#savedDialog').scrollTop=0;$('#savedTitle').setAttribute('tabindex','-1');$('#savedTitle').focus()}
  if(target.closest('#editSaved')){waiterMode=false;renderSaved()}
  if(target.closest('#browseSaved, #continueBrowsing'))browse();
  if(target.closest('#clearSearch')){$('#search').value='';search('');$('#search').focus({preventScroll:true})}
});

function search(value){
  cancelFlip();query=value.trim();pageIndex=0;
  if(query){
    const found=allItems.filter(p=>normalize(p.name+' '+p.description).includes(normalize(query)));
    pages=[];for(let i=0;i<found.length;i+=ITEMS_PER_PAGE)pages.push({category:found[i].category,items:found.slice(i,i+ITEMS_PER_PAGE),part:1,parts:1});
    $('#searchAnnouncement').textContent=`${found.length} itens encontrados.`;
  }else{pages=catalogPages;$('#searchAnnouncement').textContent='Todas as categorias disponíveis.'}
  renderBook();
}
$('#search').addEventListener('input',e=>search(e.target.value));
$('#prevPage').onclick=()=>turnTo(pageIndex-1);$('#nextPage').onclick=()=>turnTo(pageIndex+1);
$('#categoryTrigger').onclick=()=>{
  $('#categoryGrid').innerHTML=menu.map((group,i)=>`<button data-category="${i}">${icon(group.icon)}${group.name}</button>`).join('');
  openDialog($('#categoriesDialog'));
};
$('#mobileSearch').onclick=()=>{$('#cardapio').scrollIntoView({behavior:'instant'});$('#search').focus({preventScroll:true})};
document.addEventListener('keydown',event=>{
  if(['INPUT','TEXTAREA'].includes(document.activeElement.tagName)||document.querySelector('dialog[open]'))return;
  if(event.key==='/'){event.preventDefault();$('#search').focus();$('#cardapio').scrollIntoView()}
  if(['ArrowRight','ArrowLeft'].includes(event.key)&&$('#book').getBoundingClientRect().top<innerHeight&&$('#book').getBoundingClientRect().bottom>0){event.preventDefault();turnTo(pageIndex+(event.key==='ArrowRight'?1:-1))}
});
let touchStart=null;
$('#book').addEventListener('touchstart',event=>{touchStart={x:event.changedTouches[0].clientX,y:event.changedTouches[0].clientY}},{passive:true});
$('#book').addEventListener('touchend',event=>{
  if(!touchStart)return;const dx=event.changedTouches[0].clientX-touchStart.x,dy=event.changedTouches[0].clientY-touchStart.y;touchStart=null;
  if(Math.abs(dx)>75&&Math.abs(dy)<55)turnTo(pageIndex+(dx<0?1:-1));
},{passive:true});
$('#book').addEventListener('touchcancel',()=>{touchStart=null},{passive:true});

/* Rolagem: revelação de seções, progresso de leitura e movimento discreto da foto. */
if(!reducedMotion.matches&&'IntersectionObserver' in window){
  document.body.classList.add('motion-ready');
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('revealed');observer.unobserve(entry.target)}}),{threshold:.08});
  document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
}
let scrollPending=false;
function updateScroll(){
  const height=document.documentElement.scrollHeight-innerHeight;
  $('.reading-progress').style.transform=`scaleX(${height>0?scrollY/height:0})`;
  const image=$('.editorial-image img');
  if(image&&!reducedMotion.matches){const r=$('#book').getBoundingClientRect();image.style.transform=`scale(1.08) translateY(${Math.max(-8,Math.min(8,(innerHeight/2-r.top-r.height/2)*.025))}px)`}
  scrollPending=false;
}
addEventListener('scroll',()=>{if(!scrollPending){scrollPending=true;requestAnimationFrame(updateScroll)}},{passive:true});
renderBook();persistSaved();updateScroll();
