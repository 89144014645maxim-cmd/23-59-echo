/* Version 6.1: reasons to come back. Golden tokens (one token = one long ad skipped, the reward stays), optional ad offers,
   the seven-day calendar, the cuckoo clock, the day's three errands, the road of ranks, Tik's wardrobe, and the cloud save.
   Nothing here burns out: a missed day never resets the calendar, the errands' weekly count waits. */

/* ---------- ads ---------- */
/* window.AD_DEMO or ?ads=demo shows a stand-in instead of a real ad, to try the offers without a platform */
const adDemo=()=>!!window.AD_DEMO||/[?&]ads=demo\b/.test(location.search),hasAds=()=>!!ysdk||adDemo(),AD_GAP=180000;
let lastAd=Date.now(),runsNow=0;
/* the ordinary ad between runs: never in the first three runs of a new player, never within three minutes of any other ad */
function adBreak(next){runsNow++;if(!ysdk||!save.best||(save.runs||0)<3||Date.now()-lastAd<AD_GAP)return next();let done=false;const go=()=>{if(done)return;done=true;adOpen=false;lastAd=Date.now();syncAudio();next()};
 adOpen=true;hide();syncAudio();try{ysdk.adv.showFullscreenAdv({callbacks:{onClose:go,onError:go,onOffline:go}})}catch(e){go()}}
function rewarded(give,fail){if(!hasAds())return give();if(adOpen)return;let got=false,done=false;const end=()=>{if(done)return;done=true;adOpen=false;lastAd=Date.now();syncAudio();got?give():(toastQ.push('Реклама не досмотрена или недоступна'),toast(),fail&&fail())};
 adOpen=true;syncAudio();if(!ysdk)return adStub(ok=>{got=ok;end()});try{ysdk.adv.showRewardedVideo({callbacks:{onRewarded:()=>got=true,onClose:end,onError:end}})}catch(e){end()}}
function adStub(cb){const e=document.createElement('div');let n=5;e.id='adstub';e.innerHTML='<b>Здесь будет реклама</b><p>Проверочная заглушка. Награда через <i>5</i></p><button>Закрыть без награды</button>';const t=setInterval(()=>{e.querySelector('i').textContent=--n;if(n<=0)fin(true)},1000),fin=ok=>{clearInterval(t);e.remove();cb(ok)};e.querySelector('button').onclick=()=>fin(false);wrap.appendChild(e)}

/* ---------- golden tokens ---------- */
const tok=()=>save.tok||0;
function tokAdd(n,why){save.tok=tok()+n;persist();toastQ.push((why?why+'  ':'')+'Золотой жетон +'+n);toast();snd('fanfare',.35)}
function tokUse(give){if(tok()<1||adOpen)return;save.tok--;persist();snd('buy',.5);give()}
/* an offer is always two buttons side by side: watch the ad, or pay one token and have the reward at once */
const adPair=(label,sub,give,fail,icon='film')=>[{label,icon,sub:hasAds()?'реклама · '+sub:sub,cls:'adrow go',fn:()=>rewarded(give,fail)},...(hasAds()&&tok()>0?[{label:'1',icon:'token',sub:'из '+tok(),aria:'Потратить жетон вместо рекламы',cls:'adrow tok',fn:()=>tokUse(give)}]:[])];
const adDone=()=>{const r=ui.querySelector('.adrow');r&&r.remove()};
/* the first clear of a mission that teaches something pays a token: one lesson on every floor of the map */
const LESSON={'0_2':'резонанс','1_3':'бой со стражем','2_2':'заклинания','3_2':'точный рывок','4_0':'холод','5_2':'вода и молния','6_0':'сила искры'};
/* and, rarely, one falls out of the clock during an event: one event in twenty-five, surely by the thirty-first, once a day at most */
function tokTick(){if(S.event&&S.f===150&&S.tkL!==S.loop&&!S.mis&&!S.mz){S.tkL=S.loop;S.evN=(S.evN||0)+1;save.tkP=(save.tkP||0)+1;if(save.tkD!==dayN()&&(Math.random()<.04||save.tkP>30)){let x=0,y=0;for(let i=0;i<9;i++){x=rnd(20,W-20);y=rnd(TOP+24,H-30);if((x-S.x)**2+(y-S.y)**2>2600)break}S.tokD={x,y,t:0};ring(x,y,40,'#ffd890');snd('sparkle',.5);hint('token')}}
 const q=S.tokD;if(!q)return;q.t++;const dx=S.x-q.x,dy=S.y-q.y,d=Math.hypot(dx,dy)||1;if(q.t>300||d<26){const k=Math.min(3.6,.8+(q.t>300?(q.t-300)*.05:1));q.x+=dx/d*Math.min(d,k);q.y+=dy/d*Math.min(d,k)}if(d<11){S.tokD=null;save.tkP=0;save.tkD=dayN();burst(q.x,q.y,'#ffd35a',40,3.2,46);ring(q.x,q.y,60,'#fff0b0');tokAdd(1)}}
function tokLoop(){if(S.tokD){S.tokD=null;save.tkP=0;save.tkD=dayN();tokAdd(1)}}
function tokDraw(){const q=S&&S.tokD;if(!q)return;const w=Math.abs(Math.cos(q.t*.09))*4+1,y=q.y-3+Math.sin(q.t*.08)*1.5;glow(q.x,y,16,'#ffc850',.8);g.fillStyle='#ffd35a';g.fillRect(snap(q.x-w/2),snap(y-3),snap(w),6);g.fillStyle='#fff6cf';g.fillRect(snap(q.x-w/4),snap(y-2),Math.max(.5,snap(w/3)),3)}

/* ---------- days ---------- */
const dayN=()=>Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5);
const WEEK=[['shard',25],['shard',40],['iron',2],['token',1],['shard',70],['iron',3],['fit',1]];
const calOn=()=>save.best>0&&(save.cal||{}).d!==dayN(),calAt=()=>((save.cal||{}).n||0)%7;
const payN=(k,n)=>k==='shard'?plr(n,'осколок','осколка','осколков'):k==='iron'?'небесное железо ×'+n:k==='token'?'золотой жетон':'костюм';
function pay(k,n){if(k==='shard')save.shards+=n;else if(k==='iron')SK().iron+=n;else if(k==='token')save.tok=tok()+n;persist()}
/* the seventh day opens the next outfit of the calendar; when they are all owned it pays a token and shards */
const calFit=()=>['moon','carn'].find(k=>!fitOwn(k));
function calTake(){if(!calOn())return;const c=save.cal=save.cal||{n:0,d:0},away=c.d&&dayN()-c.d>3?2:1,i=c.n%7;let [k,n]=WEEK[i],f=null,t;if(k==='fit'){f=calFit();if(f){fitGive(f);t=FIT[f][0]}else{pay('token',1);pay('shard',60);t='золотой жетон и 60 осколков'}}else{if(k!=='token')n*=away;pay(k,n);t=payN(k,n)}
 c.n++;c.d=dayN();persist();prize(f?'cloak':k,f?'Новый костюм':'День '+(i+1),t+(away>1&&!f&&k!=='token'?'. Искра скучала, поэтому подарок двойной':''),gifts)}
/* the cuckoo brings a little something every four hours; an ad or a token calls it early, three times a day */
const CUK=144e5,cukLeft=()=>Math.max(0,(save.cuk||0)+CUK-Date.now()),cukPay=()=>12+5*yl('cuckoo')+Math.min(30,rankOf(save.xp).n*2),cukAds=()=>(save.cuA||[])[0]===dayN()?save.cuA[1]:0;
const span=ms=>{const m=Math.ceil(ms/6e4);return m>59?(m/60|0)+' ч '+(m%60?m%60+' мин':''):m+' мин'};
function cukTake(early){if(!early&&cukLeft())return;const n=cukPay();if(early)save.cuA=[dayN(),cukAds()+1];else save.cuk=Date.now();pay('shard',n);snd('clock',.5);prize('cuckoo','Ку-ку!',payN('shard',n),gifts)}
/* three errands a day, the same for everyone; the first always leads into a mode */
const TASK={run:['Сыграй забег',1,'play'],mis:['Пройди миссию кампании',1,'campaign'],maze:['Загляни в лабиринт',1,'maze'],kills:['Победи врагов',120,'skull'],dodge:['Рывки «ТОЧНО!»',4,'dash'],bell:['Ударь в колокол',5,'bell'],cast:['Сотвори заклинания',4,'spell'],ev:['Переживи события',2,'fx'],reso:['Устрой резонансы',25,'echo']};
function day(){const d=dayN();if(!save.dy||save.dy.d!==d){let h=(d*2654435761)>>>0;const pick=L=>{h=(h*1103515245+12345)>>>0;return L.splice((h>>>8)%L.length,1)[0]},A=['run','mis',...(mazeOn()?['maze']:[])],B=['kills','dodge','bell','reso',...(TR('spell')?['cast']:[]),...(save.best>3?['ev']:[])];save.dy={d,t:[[pick(A),0],[pick(B),0],[pick(B),0]],c:0};persist()}return save.dy}
const dayDone=()=>day().t.filter(([k,p])=>p>=TASK[k][1]).length,chestOn=()=>dayDone()===3&&!day().c,weekOn=()=>(save.wk||0)>=5;
/* every finished run, mission and descent counts */
function dayRun(kind,won){save.runs=(save.runs||0)+1;lmGain(kind,won);letRun(kind,won);const v={run:+(kind==='run'),mis:+(kind==='mis'&&won),maze:+(kind==='maze'),kills:S.kills,dodge:S.perfect,bell:S.bells,cast:S.spells||0,ev:S.evN||0,reso:S.res},q=day(),a=dayDone();for(const t of q.t)t[1]=Math.min(TASK[t[0]][1],t[1]+(v[t[0]]||0));persist();seaRun();if(dayDone()>a)seaAdd(10*(dayDone()-a));if(a<3&&dayDone()===3){toastQ.push('Дела дня сделаны: сундук ждёт в подарках');toast()}}
const dayHtml=()=>{const n=dayDone();return day().c?'':'<p class="dim dayl">'+ico('gift')+'<span>'+(n===3?'Сундук дня ждёт в подарках':'Дела дня: '+n+' из 3')+'</span></p>'};
const chestPay=()=>[['shard',40+rankOf(save.xp).n],...(mazeOn()?[['iron',1]]:[])];
function chestTake(){if(!chestOn())return;day().c=1;seaAdd(10);save.wk=(save.wk||0)+1;const L=chestPay(),give=()=>L.forEach(q=>pay(...q)),t=L.map(q=>payN(...q)).join(' и ');give();
 prize('chest','Сундук дня',t,gifts,hasAds()?adPair('Открыть ещё раз',t,()=>{give();prize('chest','И ещё раз!',t,gifts)}):[])}
function weekTake(){if(!weekOn())return;save.wk-=5;pay('token',1);pay('shard',120);if(mazeOn())pay('iron',3);prize('token','Большой сундук','золотой жетон, 120 осколков'+(mazeOn()?' и небесное железо ×3':''),gifts)}
const giftNew=()=>save.best>0&&(calOn()||!cukLeft()||chestOn()||weekOn());

function prize(icon,t,sub,next,more=[]){mode='menu';snd('winshine',.5);screen('<div class="gift prize">'+ico(icon)+'</div><h2>'+t+'</h2><p>'+sub[0].toUpperCase()+sub.slice(1)+'</p>',[...more,{label:'Забрать',cls:more.length?'':'go',fn:next}],'giftbox')}
function gifts(){const c=calAt(),on=calOn(),l=cukLeft(),q=day(),n=dayDone(),w=Math.min(5,save.wk||0),A=cukAds(),can=l&&hasAds()&&A<3;
 screen('<div class="thead"><button class="tback" aria-label="Назад">'+ico('back')+'</button><h2>Подарки</h2><div class="twal"><span class="tk">'+ico('token')+tok()+'</span></div></div>'+
 (hasAds()?'<p class="dim tkn">Золотой жетон заменяет рекламу: награда сразу. Жетоны дают за уроки кампании и редко в событиях.</p>':'')+
 '<section class="gs"><h3>Неделя подарков</h3><div class="week">'+WEEK.map(([k,v],i)=>'<div class="'+(i<c?'had':i===c&&on?'now':i===c?'nx':'')+(i===6?' big':'')+'"><small>'+(i+1)+'</small>'+ico(i<c?'check':k==='fit'?'cloak':k)+'<b>'+(k==='fit'?(calFit()?'костюм':'жетон'):v)+'</b></div>').join('')+'</div>'+(on?'<button class="b go" data-g="cal"><span>Забрать подарок дня</span></button>':'<p class="dim">Следующий подарок завтра. Пропущенный день ничего не сбрасывает</p>')+'</section>'+
 '<section class="gs"><h3>Часы с кукушкой</h3><div class="gr"><i class="ic">'+ico('cuckoo')+'</i><p><b>'+plr(cukPay(),'осколок','осколка','осколков')+'</b>'+(l?'через '+span(l):'кукушка уже выглядывает')+'</p>'+(l?'':'<button class="b go" data-g="cuk"><span>Забрать</span></button>')+'</div>'+(can?'<div class="adrow"><button class="b go" data-g="cad"><i class="ic">'+ico('film')+'</i><span>Позвать сейчас<small>реклама · сегодня ещё '+(3-A)+'</small></span></button>'+(tok()?'<button class="b tok" data-g="ctk" aria-label="Потратить жетон вместо рекламы"><i class="ic">'+ico('token')+'</i><span>1<small>из '+tok()+'</small></span></button>':'')+'</div>':'')+'</section>'+
 '<section class="gs"><h3>Дела дня</h3>'+q.t.map(([k,p])=>{const [t,m,i]=TASK[k];return '<div class="gt'+(p>=m?' ok':'')+'">'+ico(p>=m?'check':i)+'<span>'+t+'</span><b>'+p+' / '+m+'</b></div>'}).join('')+(chestOn()?'<button class="b go" data-g="chest"><span>Открыть сундук</span></button>':'<p class="dim">'+(q.c?'Сундук открыт. Завтра будут новые дела':'За все три: '+chestPay().map(z=>payN(...z)).join(' и '))+'</p>')+
 '<div class="gw">'+[0,1,2,3,4].map(i=>'<i class="'+(i<w?'on':'')+'"></i>').join('')+ico('token')+'</div>'+(weekOn()?'<button class="b go" data-g="week"><span>Открыть большой сундук</span></button>':'<p class="dim">Пять сундуков дня открывают большой: в нём золотой жетон</p>')+'</section>',[],'treeui giftui');
 ui.querySelector('.tback').onclick=()=>{snd('ui',.4);menu()};const F={cal:calTake,cuk:()=>cukTake(),cad:()=>rewarded(()=>cukTake(1)),ctk:()=>tokUse(()=>cukTake(1)),chest:chestTake,week:weekTake};
 ui.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{if(performance.now()-shownAt<350)return;audio();F[b.dataset.g]()})}

/* ---------- the road of ranks ---------- */
const RFIT={10:'ruby',20:'snow',30:'mid',40:'sea',50:'gold',60:'mint',70:'rose',80:'aeon'},rankGift=n=>RFIT[n]?['fit',RFIT[n]]:n%5===0?['token',1]:n%3===0?['iron',2]:n%2===0?['shard',30]:null;
/* called after any experience: hands over the gifts of every rank passed since the last time */
function rankUp(){const n=rankOf(save.xp).n;if(save.rk===undefined)save.rk=n;while(save.rk<n){const k=++save.rk,q=rankGift(k);if(!q)continue;if(q[0]==='fit')toastQ.push('Ранг '+k+'. Новый костюм: '+FIT[q[1]][0]);else{pay(...q);toastQ.push('Ранг '+k+': '+payN(...q))}toast()}persist()}
const roadHtml=()=>{const r=rankOf(save.xp).n,a=Math.max(2,r-1);let h='<div class="road">';for(let n=a;n<a+14;n++){const q=rankGift(n),up=Object.keys(GATE).filter(k=>GATE[k]===n).length;h+='<div class="'+(n<=r?'had':n===r+1?'nx':'')+(q&&(q[0]==='fit'||q[0]==='token')?' big':'')+'"><small>'+n+'</small>'+ico(n<=r?'check':q?q[0]==='fit'?'cloak':q[0]:up?'four':'shard')+'<b>'+(q?q[0]==='fit'?'костюм':q[1]:'20')+'</b></div>'}return h+'</div>'};

/* ---------- Tik's wardrobe: looks only, no power ---------- */
/* name, robe colour, scarf colour, how it is earned, is it owned (or a price in shards) */
const FIT={base:['Ученик',null,null,'С самого начала',()=>1],moon:['Лунный','#8fa6e8','#5fd0ff','Седьмой день недели подарков',0],fox:['Лисёнок','#e2701e','#fff0d8','Купить за осколки',300],leafy:['Садовник','#2f8f4a','#ffb03a','Победи Королеву роз',()=>save.ach.garden],ruby:['Рубиновый звонарь','#b01638','#ffc24a','Ранг 10',()=>rkMax()>=10],sand:['Странник песков','#c89a48','#2fb8b0','Победи Сфинкса песков',()=>save.ach.dune],berry:['Ежевика','#7a1f86','#ff8ac8','Купить за осколки',700],snow:['Снегопад','#dfe8ff','#3f7dff','Ранг 20',()=>rkMax()>=20],dawn:['Рассвет','#ff9a7a','#ffe08a','Заверши пятую главу',()=>has('dawn')],carn:['Карнавал','#12a59a','#ff3fa0','Второй раз собери неделю подарков',0],drake:['Драконий','#d8401a','#5a2a90','Заверши шестую главу',()=>has('pole')],mid:['Полуночный','#1b1830','#ff2f4e','Ранг 30',()=>rkMax()>=30],sea:['Глубина','#0f5f96','#7af0d8','Ранг 40',()=>rkMax()>=40],star:['Звездочёт','#202a78','#ffe27a','Пройди всю кампанию',()=>save.ach.campall],gold:['Золотой мастер','#e0a020','#8a1f3a','Ранг 50',()=>rkMax()>=50],petal:['Лепесток','#f08ab8','#fff0f6','Дойди до конца Месяца лепестков',0],fly:['Светлячок','#2f7a4e','#f0ff8a','Дойди до конца Месяца светлячков',0],leaf:['Листопад','#a8481c','#ffc23a','Дойди до конца Месяца листопада',0],bliz:['Метелица','#5a8ae0','#ffffff','Дойди до конца Месяца снегов',0],mint:['Мятный чай','#5fc8a8','#fff0c8','Ранг 60',()=>rkMax()>=60],rose:['Чайная роза','#e07a8a','#7a1f3a','Ранг 70',()=>rkMax()>=70],aeon:['Хозяин времени','#38206a','#7af0ff','Ранг 80',()=>rkMax()>=80],post:['Почтальон','#8a2f3a','#ffe0a8','Прочитай шесть писем Леи',()=>letN()>=6],wish:['Звёздный мальчик','#22308a','#fff2a0','Прочитай все письма Леи',()=>letN()>=13],king:['Повелитель Полуночи','#14101f','#c040ff','Победи десять Теней Полуночи',()=>(save.maxNight||0)>20],lord:['Хозяин двора','#7a4a24','#8af0a0','Отстрой весь двор',0]};
const FITS=Object.keys(FIT),rkMax=()=>rankOf(save.xp).n,fitOwn=k=>!!(save.fits||{})[k]||typeof FIT[k][4]==='function'&&!!FIT[k][4](),fitGive=k=>{save.fits=save.fits||{};save.fits[k]=1;persist()},fitN=()=>FITS.filter(fitOwn).length;
const fitNew=()=>FITS.some(k=>k!=='base'&&fitOwn(k)&&!(save.fitS||{})[k]);
const TPAL0=TPAL=>TPAL.slice();let tp0=null;
/* the same dye for both pictures: violet cloth takes the robe colour, red wool the scarf colour */
function dress(k=save.fit){typeof glowOn==='function'&&glowOn();const F=FIT[k]||FIT.base;V&&V.dress(F[1],F[2]);tp0=tp0||TPAL0(TPAL);tp0.forEach((v,i)=>{if(!i)return;const r=v&255,b=v>>>16&255,q=v>>>8&255,m=Math.max(r,q,b)||1,h=b>q*1.25&&b>r*1.15?F[1]:r>q*2.2&&r>b*1.5&&m>120?F[2]:null;if(!h){TPAL[i]=v;return}const n=parseInt(h.slice(1),16),l=Math.min(1.25,m/200),c=s=>Math.min(255,(n>>s&255)*l|0);TPAL[i]=(0xff000000|c(0)<<16|c(8)<<8|c(16))>>>0})}
let fk='base';
function wardrobe(k){fk=k||(FIT[save.fit]?save.fit:'base');save.fitS=save.fitS||{};mode='menu';const F=FIT[fk],own=fitOwn(fk),cur=(FIT[save.fit]?save.fit:'base')===fk,pr=!own&&typeof F[4]==='number'&&F[4]>0?F[4]:0,no=pr>save.shards;ys='tik';dress(fk);
 const y=ui.querySelector('.fits')?.scrollLeft;screen('<div class="thead"><button class="tback" aria-label="Назад">'+ico('back')+'</button><h2>Гардероб</h2><div class="twal"><span>'+ico('shard')+save.shards+'</span></div></div>'+wardTabs(0)+'<div class="sp"></div><div class="fits">'+FITS.map(q=>'<button class="'+(q===fk?'on ':'')+(fitOwn(q)?save.fitS[q]||q==='base'?'':'new':'lk')+'" aria-label="'+FIT[q][0]+'" data-f="'+q+'" style="--a:'+(FIT[q][1]||'#4534b8')+';--c:'+(FIT[q][2]||'#ff3f5e')+'">'+(fitOwn(q)?'':ico('lock'))+'</button>').join('')+'</div><div class="tsheet" style="--b:#ffd98a"><div class="ti"><i class="ic">'+ico('cloak')+'</i><div><b>'+F[0]+'</b><p>'+(own?'Костюм твой. Меняет только вид':F[3])+'</p></div></div><button class="b go"'+(own&&!cur||pr&&!no?'':' disabled')+'><span>'+(cur?'Надето':own?'Надеть':pr?no?'Не хватает: '+(pr-save.shards):'Купить':'Ещё не открыт')+'</span>'+(pr?'<div class="price">'+ico('shard')+pr+'</div>':'')+'</button></div>',[],'home ward');
 wardTabsOn();if(own)save.fitS[fk]=1;const L=ui.querySelector('.fits');if(y!==undefined)L.scrollLeft=y;else{const o=L.querySelector('.on');L.scrollLeft=o.offsetLeft-L.clientWidth/2+30}
 ui.querySelector('.tback').onclick=()=>{snd('ui',.4);persist();menu()};L.querySelectorAll('button').forEach(b=>b.onclick=()=>{audio();snd('ui',.4,1.1);wardrobe(b.dataset.f)});ui.querySelector('.go').onclick=()=>{if(performance.now()-shownAt<250)return;audio();if(!own){save.shards-=pr;fitGive(fk)}save.fit=fk;persist();snd('winshine',.45);if(V)V.cute.t=0;wardrobe(fk)}}

/* ---------- cloud save (Yandex Games): the phone may forget, the account does not ---------- */
let cloud=null,cloudT=0,cloudIn=null;
function cloudSave(now){if(!cloud)return;if(!now){if(!cloudT)cloudT=setTimeout(()=>{cloudT=0;cloudSave(1)},9000);return}clearTimeout(cloudT);cloudT=0;try{cloud.setData({save:JSON.parse(JSON.stringify(save))},true).catch(()=>{})}catch(e){}}
/* the save that has seen more wins; equal ones are settled by time */
const further=(a,b)=>(a.xp||0)!==(b.xp||0)?(a.xp||0)>(b.xp||0):(a.at||0)>(b.at||0);
function cloudInit(y){return y.getPlayer({scopes:false}).then(p=>p.getData(['save']).then(d=>{const c=d&&d.save;if(c&&typeof c==='object'&&further(c,save)){cloudIn=c;if(mode==='menu')cloudTake()}cloud=p;if(!cloudIn)cloudSave()})).catch(()=>{})}
function cloudTake(){if(!cloudIn)return false;const c=cloudIn;cloudIn=null;if(!further(c,save))return false;Object.assign(save,c);save.opt=Object.assign({},save.opt);initTale();persist();toastQ.push('Прогресс загружен из облака');toast();menu();return true}
function initGift(){if(save.gk===undefined)save.gk=save.xp>0?Object.keys(GATE0).filter(k=>GATE0[k]<=rankOf(save.xp).n):[];if(save.tok===undefined){save.tok=Object.keys(LESSON).filter(k=>(save.camp[k]||0)&1).length;if(save.tut&&save.tutBell)save.tok++}if(save.rk===undefined)save.rk=rankOf(save.xp).n;if(save.runs===undefined)save.runs=save.best?3:0}
