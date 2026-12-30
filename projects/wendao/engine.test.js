const {test}=require('node:test')
const assert=require('node:assert/strict')
const g=require('./engine.js')

for(const w of [0,1]){
  const name=g.worlds[w].name
  test(name+' 可完全跳过奇闻并飞升',()=>{
    let s=g.fresh(w)
    for(let j=0;j<40&&!s.end;j++){
      s.roll=1
      s=g.settle(s,1).s
    }
    assert.equal(s.end,'飞升上界')
    assert.equal(s.legacy,'')
    assert.ok(s.paths.every(n=>n===0))
  })
  test(name+' 常规遭遇和两种结果',()=>{
    const places=new Set()
    for(let i=0;i<8;i++){
      const s=g.fresh(w)
      s.roll=i
      for(let j=0;j<2;j++){
        s.counts[i]=j
        const original=structuredClone(s)
        const e=g.encounter(s)
        places.add(e.place)
        const a=g.settle(s,0),b=g.settle(s,1)
        assert.notDeepEqual(a.s,b.s)
        assert.deepEqual(s,original)
        assert.equal(a.s.turn,1)
        assert.equal(a.s.roll,null)
        assert.equal(g.packet(s,b).地点,e.place)
        assert.ok(a.s.hp<=g.max(a.s))
      }
    }
    assert.equal(places.size,16)
  })
  for(const [id,t] of g.threads[w].entries()){
    test(name+' 可选奇闻 '+t.name,()=>{
      let s=g.fresh(w)
      if(w===1&&id===0)s.used='凝神散'
      for(const [i,step] of t.steps.entries()){
        for(const roll of step.rolls){
          s.roll=roll
          assert.ok(g.options(s).some(o=>o.id===id))
          assert.equal(g.encounter(s),g.options(s)[0].meet)
          const skip=g.settle(s,0).s
          assert.equal(skip.paths[id],i)
        }
        s.route=id
        const a=g.settle(s,0), b=g.settle(s,1)
        assert.notDeepEqual(a.s,b.s)
        assert.equal(a.s.paths[id],i+1)
        assert.equal(a.e,step.meet)
        if(i)assert.ok(g.packet(s,a).旧缘)
        s=a.s
      }
      assert.ok(!g.pending(s).some(o=>o.id===id))
    })
  }
}

test('低悟性下可选用凝神散开启星阵，失败重试不重复消耗',()=>{
  const s=g.fresh(1)
  s.roll=0
  assert.ok(!g.options(s).some(o=>o.id===0))
  s.used='凝神散'
  s.route=0
  const a=g.settle(s,0)
  assert.deepEqual(a,g.settle(s,0))
  assert.equal(s.bag.凝神散,1)
  assert.equal(a.s.bag.凝神散,0)
  assert.equal(g.attr(a.s,'悟性'),7)
  g.equip(a.s,'星纹佩')
  assert.equal(g.attr(a.s,'悟性'),9)
})
test('剑穗只能在洗剑潭获得，传承后消耗',()=>{
  const s=g.fresh(0)
  s.roll=7
  assert.ok(!g.options(s).some(o=>o.id===0))
  s.roll=0;s.route=0
  const next=g.settle(s,1).s
  assert.equal(next.bag.剑穗,1)
  next.roll=7;next.route=0
  const end=g.settle(next,0).s
  assert.equal(end.bag.剑穗,0)
  g.equip(end,'照雪剑')
  assert.deepEqual(end.gear,['照雪剑'])
})
test('天象、身陨、护身符及前情截断',()=>{
  const s=g.fresh(0)
  s.turn=3;s.roll=4;s.hp=2
  assert.equal(g.tide(s)[0],'剑雨压山')
  assert.equal(g.settle(s,0).s.end,'身陨道消')
  s.used='护身符'
  s.log=Array(20).fill({text:'字'.repeat(300)})
  const result=g.settle(s,0)
  assert.equal(result.s.hp,2)
  const packet=g.packet(s,result)
  assert.deepEqual(packet.前情,['字'.repeat(100),'字'.repeat(100)])
  assert.ok(!packet.bag)
})

test('盘面角度与落点一致，全部扇区仍可选',()=>{
  for(let w=0;w<2;w++)for(const turn of [0,3,6]){
    const s=g.fresh(w)
    s.turn=turn
    for(const luck of [5,10,50]){
      s.base.气运=luck
      const parts=g.odds(s)
      assert.ok(Math.abs(parts.reduce((n,p)=>n+p.width,0)-360)<1e-8)
      parts.forEach(({start,width,center},i)=>{
        assert.ok(width>18)
        assert.equal(g.landing(parts,center+1800),i)
        assert.equal(g.landing(parts,start+0.001),i)
        assert.equal(g.landing(parts,start+width-0.001),i)
      })
    }
  }
})
test('属性、天象、伤势和选用道具都会改变基础概率',()=>{
  const s=g.fresh(0)
  const before=g.odds(s)
  s.base.气运+=4
  assert.ok(g.odds(s)[7].width>before[7].width)
  s.turn=3
  const storm=g.odds(s)
  assert.ok(storm[4].width>before[4].width)
  s.hp=10
  assert.ok(g.odds(s)[2].width>storm[2].width)
  const injured=g.odds(s)
  s.used='护身符'
  assert.ok(g.odds(s)[4].width<injured[4].width)
})
test('AI 选择结果并写行动，拒绝越界、重复和不完整的响应',()=>{
  const s=g.fresh(0)
  s.roll=0
  const data=g.planning(s)
  const events=data.事件.map(()=>({scene:'林中忽有回声。',actions:[{pick:2,label:'循声而去'},{pick:0,label:'在原地等候'}]}))
  s.plan=g.parsePlan(s,JSON.stringify({events}))
  assert.equal(g.settle(s,0).choice,'循声而去')
  assert.deepEqual(g.encounter(s).choices[0][1],data.事件[0].可用结果[2])
  s.route=0
  assert.equal(g.settle(s,0).s.bag.剑穗,1)
  assert.throws(()=>g.parsePlan(s,'{"events":[]}'))
  for(const invalid of [0,-1,100,'foo']){
    events[0].actions[0].pick=invalid
    assert.throws(()=>g.parsePlan(s,JSON.stringify({events})))
  }
})
test('奇闻线索不直接列出属性、数值、指定落点或道具',()=>{
  const forbidden=[...g.sectors,...Object.keys(g.stats),...Object.keys(g.items)]
  for(const world of g.threads)for(const thread of world)for(const {tip} of thread.steps){
    assert.doesNotMatch(tip,/\d|达标|要求|属性/)
    assert.ok(!forbidden.some(k=>tip.includes(k)),tip)
  }
})
