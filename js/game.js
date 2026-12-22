const state=JSON.parse(localStorage.getItem('briTycoon')||'null')||{balance:1250000,xp:68,level:12,missions:{work:0,shop:0,transfer:0},owned:['Warung Kopi']};
let hidden=false;
const rupiah=n=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);
const save=()=>localStorage.setItem('briTycoon',JSON.stringify(state));
const businesses=[
 {name:'Warung Kopi',icon:'☕',income:25000,cost:0}, {name:'Toko Mini',icon:'▥',income:75000,cost:250000},
 {name:'Studio Digital',icon:'◆',income:180000,cost:900000}, {name:'Kuliner Mobile',icon:'🍜',income:320000,cost:1500000}
];
function render(){
 document.querySelector('#balance').textContent=hidden?'Rp ••••••••':rupiah(state.balance).replace('Rp','Rp ');
 document.querySelector('#level').textContent=state.level;document.querySelector('#xpBar').style.width=Math.min(100,state.xp)+'%';
 const box=document.querySelector('#businesses');box.innerHTML='';
 businesses.forEach(b=>{const owned=state.owned.includes(b.name);box.insertAdjacentHTML('beforeend',`<article class="business-card ${owned?'owned':''}"><div class="icon">${b.icon}</div><h3>${b.name}</h3><p>${owned?'+'+rupiah(b.income)+'/hari':'Biaya '+rupiah(b.cost)}</p><button class="buy" data-name="${b.name}">${owned?'Kumpul':'Beli'}</button></article>`)});
 const ms=[['work','Kerja harian','Kerjakan 1 kali',1],['shop','Belanja aset','Miliki 2 aset',2],['transfer','Kirim hadiah','Transfer 1 kali',1]];
 let done=0;const missionEl=document.querySelector('#missions');missionEl.innerHTML='';ms.forEach(m=>{const v=state.missions[m[0]]||0;if(v>=m[3])done++;missionEl.insertAdjacentHTML('beforeend',`<article class="mission"><div class="mission-icon">${m[0]==='work'?'⚡':m[0]==='shop'?'▦':'⇄'}</div><div><h3>${m[1]} <span>+100 XP</span></h3><div class="mission-track"><i style="width:${Math.min(100,v/m[3]*100)}%"></i></div></div><strong>${Math.min(v,m[3])}/${m[3]}</strong></article>`)});document.querySelector('#missionCount').textContent=done+'/3';
 save();}
function toast(t){const e=document.querySelector('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e.timer);e.timer=setTimeout(()=>e.classList.remove('show'),1800)}
function addXP(n=10){state.xp+=n;if(state.xp>=100){state.xp-=100;state.level++}}
function openModal(html){document.querySelector('#modalContent').innerHTML=html;document.querySelector('#modal').classList.add('open')}
document.querySelector('#workBtn').onclick=()=>{state.balance+=35000;state.missions.work=(state.missions.work||0)+1;addXP(12);toast('+ Rp35.000 berhasil disimpan');render()};
document.querySelector('#shopBtn').onclick=()=>openModal(`<h2>Marketplace Aset</h2><div class="sheet-grid">${businesses.map(b=>`<button class="sheet-item" data-buy="${b.name}"><span>${b.icon}</span><b>${b.name}</b><small>${b.cost?rupiah(b.cost):'Sudah dimiliki'}</small></button>`).join('')}</div>`);
document.querySelector('#bankBtn').onclick=()=>openModal(`<h2>Transfer Aman</h2><div class="sheet-grid"><button class="sheet-item" data-transfer="Teman"><span>👤</span><b>Kirim ke Teman</b><small>Rp 25.000</small></button><button class="sheet-item" data-transfer="Tabungan"><span>◎</span><b>Ke Tabungan</b><small>Rp 50.000</small></button></div>`);
document.querySelector('#missionsBtn').onclick=()=>document.querySelector('.mission-title').scrollIntoView({behavior:'smooth'});
document.querySelector('#eyeBtn').onclick=()=>{hidden=!hidden;render()};
document.querySelector('#closeModal').onclick=()=>document.querySelector('#modal').classList.remove('open');
document.querySelector('#modal').onclick=e=>{if(e.target.id==='modal')e.target.classList.remove('open')};
document.querySelector('#businesses').onclick=e=>{const b=e.target.closest('[data-name]');if(!b)return;const item=businesses.find(x=>x.name===b.dataset.name);if(state.owned.includes(item.name)){state.balance+=item.income;addXP(5);toast(`Penghasilan ${rupiah(item.income)} diterima`)}else if(state.balance>=item.cost){state.balance-=item.cost;state.owned.push(item.name);state.missions.shop=state.owned.length-1;addXP(20);toast(`${item.name} berhasil dibeli`)}else toast('Saldo belum cukup');render()};
document.querySelector('#modalContent').onclick=e=>{const buy=e.target.closest('[data-buy]');if(buy){const item=businesses.find(x=>x.name===buy.dataset.buy);if(state.owned.includes(item.name))toast('Aset sudah dimiliki');else if(state.balance>=item.cost){state.balance-=item.cost;state.owned.push(item.name);state.missions.shop=state.owned.length-1;addXP(20);toast(`${item.name} dibeli`)}else toast('Saldo belum cukup');render();return}const tr=e.target.closest('[data-transfer]');if(tr){const amount=tr.dataset.transfer==='Teman'?25000:50000;if(state.balance>=amount){state.balance-=amount;state.missions.transfer=(state.missions.transfer||0)+1;addXP(15);toast(`Transfer ${tr.dataset.transfer} berhasil`);document.querySelector('#modal').classList.remove('open');render()}else toast('Saldo belum cukup')}};
document.querySelector('#quickBtn').onclick=()=>openModal(`<h2>Aksi Cepat</h2><div class="sheet-grid"><button class="sheet-item" id="quickWork"><span>⚡</span><b>Kerja Cepat</b><small>Rp35.000</small></button><button class="sheet-item" id="quickSave"><span>◎</span><b>Kumpul Aset</b><small>Penghasilan harian</small></button></div>`);
document.querySelector('#modalContent').addEventListener('click',e=>{if(e.target.closest('#quickWork'))document.querySelector('#workBtn').click();if(e.target.closest('#quickSave')){let sum=0;businesses.forEach(b=>{if(state.owned.includes(b.name))sum+=b.income});state.balance+=sum;addXP(8);toast(`+${rupiah(sum)} penghasilan aset`);document.querySelector('#modal').classList.remove('open');render()}});
document.querySelectorAll('.bottom-nav [data-page]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.bottom-nav [data-page]').forEach(x=>x.classList.remove('active'));b.classList.add('active');toast(b.textContent.trim()+ ' dipilih')});
for(const id of ['profileBtn','bellBtn','allBtn'])document.querySelector('#'+id).onclick=()=>toast(id==='bellBtn'?'Tidak ada notifikasi baru':'Menu '+id.replace('Btn',''));
render();
