const $=id=>document.getElementById(id)
const G=Game, saveKey='wendao.2'
const escapeHTML=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=path=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
const keyIcon=icon('M13 3h7v7l-4 4-3-1-8 8H2v-4l8-8-1-2zM16 7h.5')
$('help').innerHTML=icon('M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14')
$('settings').innerHTML=icon('M9 5q1-6 6 0l4-.2 2 4-2 3 2 4-3 3-3-.3q-3 5-6 0L5 19l-3-4 2-3-2-4 3-3zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0')
$('full').innerHTML=icon('M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5')
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('请按 F11 切换全屏')}}
$('embers').innerHTML=Array.from({length:30},()=>`<i style="--x:${Math.random()*100}%;--d:${10+Math.random()*14}s;--t:-${Math.random()*32}s"></i>`).join('')
let audio, sound=true, state, busy=false, spinning=false, toastId
let api={base:'https://api.openai.com/v1',model:'gpt-4o-mini',key:''}
function tick(){
  if(!sound||!window.AudioContext)return
  audio??=new AudioContext()
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.frequency.setValueAtTime(820,t)
  osc.frequency.exponentialRampToValueAtTime(170,t+.05)
  gain.gain.setValueAtTime(.07,t)
  gain.gain.exponentialRampToValueAtTime(.0001,t+.08)
  osc.connect(gain).connect(audio.destination)
  osc.start();osc.stop(t+.09)
}
function audioButton(){
  $('sound').innerHTML=icon('M3 9h4l5-5v16l-5-5H3Z'+(sound?'M16 8q4 4 0 8m3-11q7 7 0 14':'M16 9l6 6m0-6-6 6'))
  $('sound').setAttribute('aria-pressed',sound)
}
audioButton()
$('sound').onclick=()=>{sound=!sound;audioButton();tick()}
function toast(text){
  clearTimeout(toastId);$('toast').textContent=text
  toastId=setTimeout(()=>$('toast').textContent='',3000)
}
function save(){
  try{localStorage.setItem(saveKey,JSON.stringify(state))}
  catch{toast('浏览器未允许本地存档，本次进度仅在当前页面有效。')}
}
try{state=JSON.parse(localStorage.getItem(saveKey))}catch{}
function modal(title,html){
  $('heading').textContent=title
  $('body').innerHTML=html
  $('dialog').showModal()
}
$('close').onclick=()=>$('dialog').close()
$('dialog').oncancel=e=>{if(busy)e.preventDefault()}
$('book').onclick=()=>modal('世界观与提示词',[
  ['你从哪里来',Story.background],...Story.worlds.map(w=>[w.name,w.lore]),
  ['境界和天劫',Story.rules],['文风',Story.voice],['故事',Story.narration],
  ['盘面',Story.wheel],['返回格式',Story.format]
].map(([name,body])=>`<h3>${name}</h3><p>${escapeHTML(body)}</p>`).join(''))
$('help').onclick=()=>modal('怎么玩',`
  <h3>你来转盘，AI 接着写</h3><p>开局和每次行动通常各请求一次 AI。指针停在哪格，你就做那件事。转动时沿着圆周拖动盘面，越接近停止，盘面越难推动。</p>
  <h3>读懂颜色</h3><p>绿色偏向成长，黄色偏向物品，黄绿色两者都有，红色表示行动本身有受伤风险。天象造成的伤害另算。点「本回合概率」查看每一格的效果。</p>
  <h3>起转前的准备</h3><p>你可以换装备、选用一件消耗品。点状态栏的药名查看效果和持续时间。同一种药再次服用会刷新时间。你的神魂越强，越容易察觉奇闻，法器加成也越高。</p>
  <h3>时间和境界</h3><p>每次行动过去一个时段，一天有六个时段。见闻录会慢慢记下线索。修为满 50 后，下次转盘尝试破境。失败会退到 35 点。金丹及以上破境成功还要渡劫，失败会受伤，活下来就能再试。化神渡劫成功后飞升。</p>
  <p class="note">浏览器自动保存一个本地存档。刷新后你需要重新绑定接口。费用按服务商规定计算。</p>`)
const effects=o=>Object.entries(o).map(([k,v])=>typeof v==='string'?v:k+(k==='受伤'?' −':' +')+v).join(' · ')
$('odds').onclick=()=>modal('本回合概率',`
  <p>不拖动时，扇区有多大，落在那里的概率就有多高。拖动后按实际落点结算。</p>
  ${G.odds(state).map(({width},i)=>{
    const o=state.plan[i]
    const info=o.pass===undefined?effects(o.reward):o.pass?'成功':'失败 · '+effects(o.reward)
    return `<div class="between"><b><i class="dot ${G.tone(o)}"></i>${escapeHTML(o.label)}</b><small>${escapeHTML(info)}</small><span>${(width/3.6).toFixed(1)}%</span></div>`
  }).join('')}
  <p class="note">绿为成长，黄为物品，红为风险。这里显示基础效果，最终还会计入你的属性、药效与天象。</p>
  <p>${G.mode(state)==='探索'?'AI 会为行动分配权重，气运和神魂能让大部分机缘更常出现。':state.trial?'心魔考验神魂，兵劫考验根骨和神魂，雷劫考验根骨。失败后下次更容易成功。':'悟性对破境影响最大。根骨、神魂、气运、药效和此前失败的经验也会帮到你。'}</p>`)
async function narrate(s,draft){
  const data=G.packet(s,draft)
  const address=api.base.replace(/\/+$/,'')
  const endpoint=address.endsWith('/chat/completions')?address:address+'/chat/completions'
  let response
  try{
    response=await fetch(endpoint,{
      method:'POST',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(45000),
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+api.key},
      body:JSON.stringify({model:api.model,messages:[{role:'system',content:G.prompt(s.w)},{role:'user',content:JSON.stringify(data)}],max_tokens:850})
    })
  }catch(e){throw Error(e.name==='TimeoutError'?'请求超时，请稍后再试。':'连接失败。请检查网络、接口地址和服务商的浏览器跨域设置。')}
  if(!response.ok)throw Error(({401:'密钥无效',403:'访问被拒绝',404:'请检查接口地址和模型名称',429:'请求过快或额度不足'}[response.status]||'接口请求失败')+'（HTTP '+response.status+'）')
  const json=await response.json().catch(()=>null)
  const text=json?.choices?.[0]?.message?.content
  if(typeof text!=='string'||!text.trim())throw Error('未获得故事文本，请检查模型是否支持 Chat Completions。')
  try{return G.parse(draft?.s??s,text)}
  catch{throw Error('AI 返回的故事或扇区格式有误，请重试或更换支持 JSON 的模型。')}
}
function menu(){
  document.body.classList.remove('playing')
  $('game').hidden=true;$('home').hidden=false
  $('continue').hidden=!state
  $('continue').textContent=state?.end?'回顾此生':'继续修行'
  $('setup').innerHTML=keyIcon+(api.key?'AI 接口已绑定':'绑定 AI 接口')
}
function settings(next){
  const presets=[['OpenAI','https://api.openai.com/v1','gpt-4o-mini'],['DeepSeek','https://api.deepseek.com','deepseek-chat'],['自定义兼容接口','','']]
  modal('绑定 AI 接口',`<form id="config" autocomplete="off">
    <p class="note">故事由你选择的 AI 续写。密钥仅保留在本页内存中，直接发送到下方地址。请只填写可信的服务商。</p>
    <label>服务商<select id="provider">${presets.map(([name,base],i)=>`<option value="${i}">${name}</option>`).join('')}</select></label>
    <label>接口地址<input id="base" type="url" required value="${escapeHTML(api.base)}" placeholder="https://example.com/v1"></label>
    <label>模型<input id="model" required value="${escapeHTML(api.model)}"></label>
    <label>API Key<input id="secret" type="password" autocomplete="off" required placeholder="输入密钥，关闭页面后失效"></label>
    <p class="note">开局请求一次，每回合通常请求一次，发送精简剧情与角色信息，可能产生 API 费用。需要接口允许浏览器跨域请求。</p>
    <p id="err"></p><button class="primary">${next?'绑定并继续':'保存设置'}</button>
    ${api.key?'<button type="button" class="link" id="unbind">　解除绑定</button>':''}
  </form>`)
  const select=$('provider')
  select.value=presets.findIndex(p=>p[1]===api.base)===-1?'2':String(presets.findIndex(p=>p[1]===api.base))
  $('secret').value=api.key
  select.onchange=()=>{
    const [,base,model]=presets[select.value]
    $('base').value=base;$('model').value=model;$('secret').value=''
  }
  $('base').oninput=()=>{$('secret').value='';select.value='2'}
  if($('unbind'))$('unbind').onclick=()=>{api.key='';$('secret').value='';$('dialog').close();if(!$('home').hidden)menu();toast('已解除绑定')}
  $('config').onsubmit=e=>{
    e.preventDefault()
    try{
      const url=new URL($('base').value.trim())
      if(url.username||url.password||url.search||url.hash||(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))))throw Error()
      const key=$('secret').value.trim(),model=$('model').value.trim()
      if(!key||!model)throw Error()
      api={base:url.href.replace(/\/+$/,''),model,key}
    }catch{$('err').textContent='请输入可信的 HTTPS 地址、模型和密钥。';return}
    $('secret').value=''
    $('dialog').close()
    if(!$('home').hidden)menu()
    if(next)next()
  }
}
$('dialog').addEventListener('close',()=>{if(!$('dialog').open)$('body').replaceChildren()})
$('setup').onclick=$('settings').onclick=()=>settings()
function lock(value){
  busy=value
  $('stats').inert=value
  $('tags').inert=value
  for(const id of ['close','history','leads','odds','time','homeBtn','settings','bag','start','continue','help','setup'])$(id).disabled=value
  if(state?.end)$('odds').disabled=true
}
async function begin(candidate=G.fresh()){
  if(!api.key)return settings(()=>begin(candidate))
  modal('初入'+G.world(candidate).name,'<p>正在为你生成开场故事和第一轮行动……</p>')
  lock(true)
  try{
    const {text,plan}=await narrate(candidate)
    candidate.plan=plan
    candidate.log.push({title:'初入'+G.world(candidate).name,text,changes:[]})
    state=candidate;save();$('dialog').close();enter()
  }catch(e){
    modal('未能开启修行',`<p class="warn">${escapeHTML(e.message)}</p><button class="primary" id="retry">重试</button>　<button id="edit">修改接口</button>`)
    $('retry').onclick=()=>begin(candidate)
    $('edit').onclick=()=>settings(()=>begin(candidate))
  }finally{lock(false)}
}
$('start').onclick=()=>{
  if(!state)return begin()
  modal('另启一世','<p>新故事生成成功后，将替换本机已有存档。</p><button id="confirm" class="primary">开始新游戏</button>')
  $('confirm').onclick=()=>begin()
}
$('continue').onclick=()=>state.end||api.key?enter():settings(enter)
$('homeBtn').onclick=()=>{if(!busy&&!spinning)menu()}
function enter(){
  $('home').hidden=true;$('game').hidden=false
  document.body.classList.add('playing')
  document.body.classList.toggle('sea',state.w===1)
  wheel.reset(state);paint()
  if(state.roll!==null)resolveTurn()
}
const wheel=Wheel($('wheel'),tick,i=>{
  state.roll=i
  spinning=false
  busy=false
  save()
  resolveTurn()
})
$('wheel').onclick=()=>{
  if(busy||spinning||state.end)return
  if(state.roll!==null)return resolveTurn()
  if(!api.key)return settings(()=>$('wheel').click())
  spinning=true
  lock(true)
  $('hub').textContent='转动'
  $('wheelTip').textContent='按住盘面沿圆周拖动'
  $('wheel').scrollIntoView({block:'nearest'})
  tick();wheel.spin()
}
const tokens=changes=>changes.map(c=>`<span class="token">${escapeHTML(c)}</span>`).join('')
async function resolveTurn(){
  if(busy||state.roll===null)return
  if(!api.key)return settings(resolveTurn)
  const draft=G.settle(state)
  const title=G.time(state)+' · '+draft.action.place+' · '+(draft.action.label.startsWith('你')?'':'你')+draft.action.label
  lock(true)
  $('chapter').textContent=title
  $('hub').textContent='已定'
  $('wheelTip').textContent='落点 · '+draft.action.label
  $('narrative').textContent='正在续写你的故事……'
  $('outcome').innerHTML=tokens(draft.changes)
  try{
    const result=await narrate(state,draft)
    draft.s.log.push({title,text:result.text,changes:draft.changes})
    draft.s.plan=result.plan
    state=draft.s
    save();paint()
  }catch(e){
    $('narrative').textContent=e.message+' 落点已保留，重试不会重复扣除物品或推进时间。'
    $('outcome').innerHTML='<button id="retry" class="primary">重试续写</button>　<button class="link" id="fix">修改接口</button>'
    $('retry').onclick=resolveTurn
    $('fix').onclick=()=>settings(resolveTurn)
    $('hub').textContent='重试'
  }finally{lock(false);$('story').scrollIntoView({block:'nearest'})}
}
function paint(){
  const s=state, w=G.world(s), sky=G.tide(s)
  if(!spinning&&s.roll===null)wheel.reset(s)
  $('health').innerHTML=`<div class="between">气血 <span>${s.hp} / ${G.max(s)}</span></div><div class="bar"><i style="width:${100*s.hp/G.max(s)}%"></i></div>`
  $('time').textContent=G.time(s)
  $('time').onclick=()=>modal('日升月落','<p>'+G.phases.map((p,i)=>i===s.turn%6?'<b class="warn">'+p+'</b>':p).join(' · ')+'</p><p>每次行动完成，时间向前走一格。深夜过后便是次日清晨。有些人只在特定时辰露面，错过了不妨改日再来。</p>')
  const tags=[[sky[0],sky[1]+'，还有 '+(3-s.turn%3)+' 回合。',sky[2].受伤]]
  if(s.hp<G.max(s)*.4)tags.push(['重伤','气血不足四成，建议使用回春丹或选择疗伤事件。',true])
  for(const [key,n] of Object.entries(s.buffs)){
    if(s.used!==key)tags.push([key+' · '+n,G.items[key]+' 还剩 '+n+' 回合。'])
  }
  if(s.used)tags.push([s.used+' · 待用',G.items[s.used]])
  if(s.trial)tags.push([s.trial,G.trials[s.trial][0],true])
  if(s.legacy)tags.push([s.legacy,'你曾获得此传承，领悟时已永久增加属性。'])
  $('tags').innerHTML=tags.map(([t,,bad])=>`<button class="${bad?'bad':''}">${t}</button>`).join('')
  Array.from($('tags').children).forEach((el,i)=>el.onclick=()=>modal(tags[i][0],'<p>'+tags[i][1]+'</p>'))
  $('place').innerHTML=w.name+'<small>小千世界</small>'
  $('turn').textContent=s.end||'第 '+(s.turn+1)+' 回合'
  const mode=G.mode(s)
  const challenge=mode==='破境'||!!s.trial
  $('odds').hidden=!!s.end
  $('level').innerHTML=`<div class="between"><h3>${G.rank(s)}境</h3><span>灵石　${s.coins}</span></div>
    <div class="bar"><i style="width:${Math.min(100,s.xp*2)}%"></i></div>修为　${s.xp} / 50 ${challenge&&!s.end?'<b class="warn">　'+mode+' '+G.chance(s)+'%</b>':''}`
  const keys=Object.keys(G.stats)
  $('stats').innerHTML=keys.map(k=>`<button>${k}<b>${G.attr(s,k)}</b></button>`).join('')
  Array.from($('stats').children).forEach((el,i)=>el.onclick=()=>{
    if(busy)return
    const k=keys[i]
    modal(k,'<p>'+G.stats[k]+'</p><p>基础 '+s.base[k]+'　装备与道具加成 +'+(G.attr(s,k)-s.base[k])+'</p>')
  })
  $('bag').innerHTML=icon('M9 7 6 3h12l-3 4M8 8h8c0 3 6 5 5 10q-1 5-9 4-8 1-9-4c-1-5 5-7 5-10M7 8h10M12 12v6m-3-3h6')+'行囊与装备'
  $('lead').textContent=G.hint(s)
  const last=s.log.at(-1)
  $('chapter').textContent=last.title
  $('narrative').textContent=last.text
  $('hub').textContent=s.end?'终章':s.trial?'渡劫':challenge?'破境':'起转'
  $('wheelTip').textContent=s.end||(challenge?mode+'成功率 '+G.chance(s)+'%':'点击起转 · 拖动盘面改变落点')
  $('outcome').innerHTML=tokens(last.changes)
  if(s.end){
    $('outcome').innerHTML+=' <button class="link" id="finish">返回标题 ›</button>'
    $('finish').onclick=menu
  }
}
$('history').onclick=()=>modal('故事回顾',state.log.slice().reverse().map(l=>`<h3>${escapeHTML(l.title)}</h3><p>${escapeHTML(l.text)}</p>${tokens(l.changes)}`).join(''))
$('leads').onclick=()=>{
  const s=state
  const entries=G.journal(s)
  modal(G.world(s).name+' · 见闻录','<p>'+G.world(s).lore+'</p><p class="note">你一路听来的消息，有些还得亲自去看看。</p>'+
    (entries.map(entry=>`<h3>${entry.name}</h3><p>${entry.tip}</p>`).join('')||'<p>你还没记下什么，先去附近走走吧。</p>'))
}
function bag(){
  const s=state
  const frozen=s.end||s.roll!==null||spinning
  const rows=Object.entries(s.bag).filter(([,n])=>n>0).map(([key,n])=>{
    const info=G.items[key],wear=typeof info==='object',usable=key in G.medicines
    const label=wear?(s.gear.includes(key)?'卸下':'装备'):(s.used===key?'取消选用':'本回合用')
    return `<div class="between"><div>${key} × ${n}<br><small>${wear?effects(Object.fromEntries(Object.entries(info).map(([k,v])=>[k,v*G.gearPower(s)]))):info}</small></div>${(wear||usable)&&!frozen?`<button class="link" data-item="${key}">${label}</button>`:''}</div>`
  })
  modal('行囊与装备',`<p>已装备　${s.gear.join('、')||'无'}</p><p class="note">${frozen?'本回合已锁定，下回合起转前可调整。':'剑与佩各装备一件。'}每回合选用一件消耗品，行动结算时扣除。</p>${rows.join('')}
  <h3>灵石 × ${s.coins}</h3>
  ${frozen?'':Object.entries({回春丹:3,灵芝草:4,凝神散:5,破境丹:7}).map(([k,n])=>`<div class="between">${k}<button class="link" data-buy="${k}" data-price="${n}">${n} 灵石换一份</button></div>`).join('')}<p class="warn" id="bagmsg"></p>`)
  function update(){
    const top=$('dialog').scrollTop
    save();paint();bag()
    $('dialog').scrollTop=top
  }
  document.querySelectorAll('[data-item]').forEach(el=>el.onclick=()=>{
    const key=el.dataset.item
    if(typeof G.items[key]==='object')G.equip(s,key)
    else s.used=s.used===key?'':key
    update()
  })
  document.querySelectorAll('[data-buy]').forEach(el=>el.onclick=()=>{
    const cost=Number(el.dataset.price),k=el.dataset.buy
    if(s.coins<cost){$('bagmsg').textContent='灵石不足。';return}
    s.coins-=cost;s.bag[k]=(s.bag[k]||0)+1;update()
  })
}
$('bag').onclick=bag
menu()
