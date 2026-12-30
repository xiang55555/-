const test=require('node:test')
const assert=require('node:assert/strict')
const g=require('./engine.js')
const {spinProfile,motion}=require('./wheel.js')

function response(s){
  const {list,required,size}=g.design(s)
  const ids=[...required,...list.map((_,i)=>i).filter(i=>!required.includes(i))].slice(0,size)
  return {story:'你转过身，看见地上有一枚玉佩。',wheel:ids.map((id,i)=>[id,['借火煮茶','捞起铜钱','穿过峡谷','越过水坑','点燃纸灯','推门进屋'][i],1+i%5])}
}
function choose(s,find){
  const o=g.offers(s).find(find)
  assert.ok(o)
  s.plan=[{...o,label:o.seed,weight:3}]
  s.roll=0
  return g.settle(s)
}
const challenge=(s,pass)=>choose(s,o=>o.pass===pass)
for(const w of [0,1]){
  const name=g.worlds[w].name
  test(name+' 全部常规地点仍可探索',()=>{
    const places=new Set()
    for(let i=0;i<8;i++)for(let turn=0;turn<2;turn++){
      const s=g.fresh(w)
      s.offset=0
      s.turn=turn
      const {s:next,action}=choose(s,o=>o.kind===i)
      places.add(action.place)
      assert.equal(next.turn,turn+1)
      assert.equal(next.roll,null)
      assert.ok(next.hp<=g.max(next))
      assert.deepEqual(next.paths,[0,0,0,0,0])
    }
    assert.equal(places.size,16)
  })
  for(const [id,t] of g.threads[w].entries()){
    test(name+' 可选奇闻 '+t.name+' 各段可独立触发',()=>{
      let s=g.fresh(w)
      s.base.悟性=7
      for(let i=0;i<t.steps.length;i++){
        let attempts=0
        while(!g.offers(s).some(o=>o.route===id)&&attempts++<30)s.turn++
        assert.ok(g.offers(s).some(o=>o.route===id))
        const skip=choose(s,o=>o.route===-1).s
        assert.equal(skip.paths[id],i)
        const draft=choose(s,o=>o.route===id)
        assert.equal(draft.s.paths[id],i+1)
        assert.equal(draft.action.place,t.steps[i].meet.place)
        if(i)assert.ok(g.packet(s,draft).旧缘)
        s=draft.s
      }
      assert.ok(!g.pending(s).some(o=>o.id===id))
      if(!w&&id===0)assert.equal(s.bag.剑穗,0)
    })
  }
  test(name+' 无须奇闻即可从炼气渡尽三劫',()=>{
    let s=g.fresh(w)
    const seen=[]
    for(let i=0;i<80&&!s.end;i++){
      if(s.trial)seen.push(s.trial)
      s=g.mode(s)==='探索'?choose(s,o=>o.kind===1).s:challenge(s,true).s
    }
    assert.equal(s.end,'飞升上界')
    assert.equal(g.rank(s),'化神')
    assert.equal(s.legacy,'')
    assert.deepEqual(seen.sort(),Object.keys(g.trials).sort())
    assert.equal(g.parse(s,JSON.stringify(response(s))).plan.length,0)
  })
}
test('修为封顶不自动升级，失败回退，重试有加成',()=>{
  const s=g.fresh()
  s.xp=49
  const full=choose(s,o=>o.kind===1).s
  assert.equal(full.stage,0)
  assert.equal(full.xp,50)
  assert.equal(g.mode(full),'破境')
  const failed=challenge(full,false).s
  assert.equal(failed.xp,35)
  assert.equal(failed.stage,0)
  assert.ok(g.chance(failed)>g.chance(full))
  const next=challenge(full,true).s
  assert.equal(next.stage,1)
  assert.equal(next.trial,null)
  assert.equal(next.xp,0)
})
test('破境实际扇区和成功率一致，调换顺序仍然适用',()=>{
  const s=g.fresh()
  s.xp=50
  s.plan=g.parse(s,JSON.stringify(response(s))).plan.reverse()
  const before=g.chance(s)
  s.used='破境丹'
  assert.equal(g.chance(s),before+15)
  const parts=g.odds(s)
  assert.ok(Math.abs(parts[1].width-g.chance(s)*3.6)<1e-8)
  assert.equal(s.plan[g.landing(parts,parts[1].center)].pass,true)
})
test('丹药和草药同时起效，过期移除，同种刷新',()=>{
  let s=g.fresh()
  s.used='灵芝草'
  s=choose(s,o=>o.hazard).s
  assert.equal(s.buffs.灵芝草,5)
  const before=g.chance(s)
  s.used='凝神散'
  assert.equal(g.chance(s),before+14)
  s=choose(s,o=>o.hazard).s
  assert.equal(s.buffs.凝神散,3)
  s.bag.灵芝草=1;s.used='灵芝草'
  const old=g.chance(s)
  s=choose(s,o=>o.hazard).s
  assert.equal(s.buffs.灵芝草,5)
  assert.equal(g.chance(s),old)
  for(let i=0;i<2;i++)s=choose(s,o=>o.hazard).s
  assert.equal(s.buffs.凝神散,undefined)
  assert.ok(s.buffs.灵芝草)
})
test('重试结算不修改原存档，护身符挡伤且只扣一次',()=>{
  const s=g.fresh()
  s.used='护身符'
  s.hp=1
  s.plan=[g.offers(s).find(o=>o.hazard)]
  s.roll=0
  const original=structuredClone(s)
  const a=g.settle(s)
  assert.deepEqual(a,g.settle(s))
  assert.deepEqual(s,original)
  assert.equal(a.s.bag.护身符,0)
  assert.equal(a.s.hp,1)
  s.used=''
  assert.equal(g.settle(s).s.end,'身陨道消')
})
test('每种劫难有对应属性，受伤后可重试同一劫',()=>{
  for(const [trial,key] of [['心魔劫','神魂'],['雷劫','根骨'],['兵劫','神魂']]){
    const s=g.fresh()
    s.stage=2;s.trial=trial
    const before=g.chance(s)
    s.base[key]+=3
    assert.ok(g.chance(s)>before)
    const failed=challenge(s,false).s
    assert.ok(failed.hp<s.hp)
    assert.equal(failed.trial,trial)
    assert.equal(challenge(failed,true).s.trial,null)
  }
})
test('根骨减伤，悟性增加修炼和破境收益',()=>{
  const s=g.fresh()
  const weak=choose(s,o=>o.hazard).s.hp
  s.base.根骨+=7
  assert.ok(choose(s,o=>o.hazard).s.hp>weak)
  const xp=choose(s,o=>o.kind===1).s.xp,rate=g.chance(s)
  s.base.悟性+=3
  assert.ok(choose(s,o=>o.kind===1).s.xp>xp)
  assert.ok(g.chance(s)>rate)
})
test('神魂加成影响法器和可发现的奇闻',()=>{
  const s=g.fresh(0)
  assert.equal(g.gearPower(s),1)
  assert.equal(g.design(s).required.length,1)
  s.base.神魂=8
  assert.equal(g.design(s).required.length,2)
  assert.equal(g.attr(s,'神魂'),10)
  s.bag.照雪剑=1
  g.equip(s,'照雪剑')
  assert.deepEqual(s.gear,['照雪剑'])
  assert.equal(g.attr(s,'神魂'),14)
})
test('气运提升机缘的相对面积，AI 权重大幅改变盘面',()=>{
  const s=g.fresh(0)
  s.plan=[1,3,4,6,7,8].map(i=>({...g.offers(s)[i],weight:1}))
  const initial=g.odds(s)
  s.base.气运+=7
  assert.ok(g.odds(s)[4].width>initial[4].width)
  s.plan[4].weight=5
  assert.ok(g.odds(s)[4].width>initial[4].width*2)
})
test('绿色成长、黄色物品、黄绿混合、红色纯伤害或伤换收益',()=>{
  for(const [reward,tone] of [[{根骨:1},'growth'],[{灵芝草:1},'loot'],[{灵石:1,悟性:1},'mixed'],[{受伤:9},'risk'],[{神魂:1,受伤:8},'risk']]){
    assert.equal(g.tone({reward}),tone)
  }
})
test('AI 决定扇区，小心处理缺失、越界、重复和注入标记',()=>{
  const s=g.fresh()
  const parse=raw=>g.parse(s,JSON.stringify(raw))
  const raw=response(s)
  const plan=parse(raw).plan
  assert.equal(plan[0].label,raw.wheel[0][1])
  assert.equal(plan.length,6)
  for(const bad of [[99,'打坐调息',2],[0,'<b>攻击',1],[0,'沿路采花',6],raw.wheel[1]]){
    const copy=response(s);copy.wheel[0]=bad
    assert.throws(()=>parse(copy))
  }
  assert.throws(()=>parse({...raw,story:'他走上山。'}))
  assert.throws(()=>parse({...raw,wheel:[]}))
  assert.ok(g.prompt(0).includes(g.book.voice))
})
test('不拖动时角度等于落点概率，角度始终闭合',()=>{
  for(const xp of [0,50]){
    const s=g.fresh()
    s.xp=xp
    s.plan=g.parse(s,JSON.stringify(response(s))).plan
    const parts=g.odds(s)
    assert.ok(Math.abs(parts.reduce((n,p)=>n+p.width,0)-360)<1e-8)
    parts.forEach(({start,width,center},i)=>{
      assert.ok(width>=21)
      for(const a of [center+1800,start+.001,start+width-.001])assert.equal(g.landing(parts,a),i)
    })
  }
})
test('不同初速、非线性持续减速、最终速度为零',()=>{
  const slow=spinProfile(()=>0), fast=spinProfile(()=>.99)
  assert.ok(slow.velocity<fast.velocity)
  for(const p of [slow,fast]){
    const samples=Array.from({length:5},(_,i)=>motion(p,p.duration*i/4))
    for(let i=1;i<5;i++)assert.ok(samples[i-1].speed>samples[i].speed)
    assert.ok(samples[2].speed<.3)
    assert.equal(samples[4].speed,0)
    assert.equal(samples[4].distance,p.distance)
    assert.ok(Math.abs(motion(p,.01).distance*100000-p.velocity)<.1)
  }
})
test('线索不泄露门槛，见闻随回合揭示',()=>{
  for(const world of g.threads)for(const t of world)for(const {tip} of t.steps){
    assert.doesNotMatch(tip,/\d|达标|要求|属性|神魂|气运|悟性|根骨/)
  }
  const s=g.fresh()
  assert.equal(g.journal(s).length,0)
  const a=choose(s,o=>o.kind===0).s
  assert.equal(g.journal(a)[0].name,'沿途耳闻')
  const next=choose(a,o=>o.kind===1).s
  assert.notEqual(g.journal(next).at(-1).name,'沿途耳闻')
})
test('时间窗口、跨日和前情长度',()=>{
  const s=g.fresh(0)
  const market=g.threads[0][1].steps[0]
  assert.equal(g.inSeason(s,market),false)
  s.turn=5
  assert.equal(g.inSeason(s,market),true)
  s.log=Array(20).fill({text:'字'.repeat(300)})
  const result=choose(s,o=>o.kind===1)
  const packet=g.packet(s,result)
  assert.equal(packet.时间,'第 1 日 · 深夜')
  assert.equal(packet.下一轮.时间,'第 2 日 · 清晨')
  assert.deepEqual(packet.前情,['字'.repeat(100),'字'.repeat(100)])
  assert.equal(packet.本次行动,result.action.label)
})
