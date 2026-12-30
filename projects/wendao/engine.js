// The rules own all state changes. The narrator only supplies prose.
const Game = (() => {
  const sectors = ['探幽','修炼','采药','问道','历劫','游历','寻宝','机缘']
  const stats = {
    根骨:'每点增加 5 点气血上限。根骨越高，受伤越轻。',
    悟性:'提高修炼所得的修为，也让你更易察觉天地间细微的变化。',
    剑意:'削减遭遇危险时的伤害。心随剑动，万物皆可为锋。',
    气运:'福缘深厚之人，行路时也常有灵石入袋。'
  }
  const items = {
    回春丹:'本回合先恢复 30 点气血。', 凝神散:'本回合悟性 +2，修为额外 +5。',
    护身符:'本回合免受所有伤害。', 剑穗:'红丝浸水不腐，贴近耳边，隐约能听见石桥下的水声。',
    青竹剑:{剑意:1}, 照雪剑:{剑意:3}, 星纹佩:{悟性:2}, 松风佩:{气运:2}, 沧浪剑:{剑意:2}
  }
  // An encounter supplies a location, a hook and two deterministic resolutions.
  const event = (place, hook, a, x, b, y) => ({place,hook,choices:[[a,x],[b,y]]})
  const worlds = [
    {
      name:'青岚界', lore:'云海诸峰间，剑修与药师比邻，山精在暮色里开市。',
      tides:[['松风入定','修为额外 +3',{修为:3}],['剑雨压山','每回合受伤 8 点，可减免',{受伤:8}],['山门开市','灵石额外 +2',{灵石:2}]],
      events:[
        [event('竹影谷','幽篁深处传来幼鹤的啼鸣。','攀竹救鹤',{气运:1,根骨:1},'循声辨路',{悟性:1,灵石:2}),
         event('藏锋洞','石壁上最后一招被人削去。','以剑补招',{剑意:2,受伤:10},'拓下剑谱',{悟性:1,修为:6})],
        [event('松涛峰','云海中传来拔剑声，恰与呼吸相合。','迎风练剑',{剑意:1,修为:12},'闭目吐纳',{疗伤:15,修为:9}),
         event('寒玉台','寒玉深处有一脉地火。','地火炼体',{根骨:2,受伤:12},'寒玉静坐',{悟性:1,修为:10})],
        [event('百草坞','灵芝旁守着一只断足白鹿。','替鹿疗伤',{气运:2,护身符:1},'采下灵芝',{回春丹:2,疗伤:10}),
         event('落霞涧','一株双生花，一面朝阳，一面浸水。','取阳花',{根骨:1,回春丹:1},'取阴花',{凝神散:2})],
        [event('听雨亭','盲眼琴师邀你辨认弦外之音。','细听雨声',{悟性:2},'以剑和鸣',{剑意:1,气运:1}),
         event('白石观','老道愿以一物换你扫阶一日。','求他讲道',{修为:12,悟性:1},'求一道符',{护身符:2})],
        [event('惊雷崖','紫雷落下，山壁裂出一线天光。','引雷淬体',{根骨:2,修为:15,受伤:24},'遁入石隙',{灵石:3,受伤:6}),
         event('镇妖塔','塔下剑傀拦路，胸口露出阵眼。','正面破阵',{剑意:2,受伤:18,修为:12},'绕背封印',{悟性:1,受伤:8})],
        [event('渡云津','摆渡人弄丢了写满故人姓名的灯。','循水寻灯',{气运:1,松风佩:1},'代他撑船',{灵石:4,根骨:1}),
         event('梨花村','村民要将最后一柄铁剑熔成农具。','传授剑法',{剑意:1,灵石:3},'帮忙铸犁',{根骨:1,气运:1})],
        [event('旧剑铺','炉灰里闪着一抹冷光。','重铸旧铁',{沧浪剑:1,受伤:8},'淘洗炉灰',{灵石:5}),
         event('灵猿谷','山魈守着两坛陈酿。','取一瓢酒',{疗伤:25,修为:7},'与它对饮',{气运:1,凝神散:1})],
        [event('飞鹤台','纸鹤载来一封无字书。','焚书显字',{悟性:1,修为:10},'放鹤归山',{气运:1,护身符:1}),
         event('无名碑','碑影化作剑客，邀你共舞。','随影练剑',{剑意:2},'参悟步法',{悟性:1,根骨:1})]
      ]
    },
    {
      name:'星罗界', lore:'群岛随潮迁徙，星船与鲸群载着修士往来海天之间。',
      tides:[['星潮初涨','修为额外 +3',{修为:3}],['赤月蚀海','每回合受伤 9 点，可减免',{受伤:9}],['鲸群归航','气血额外恢复 8 点',{疗伤:8}]],
      events:[
        [event('鲛人窟','洞内珍珠映出明日的星图。','记下星位',{悟性:2},'拾取明珠',{灵石:5}),
         event('沉船湾','船舱深处传来敲击声。','救出幼鲛',{气运:2,受伤:9},'循声辨位',{悟性:1,凝神散:1})],
        [event('望星台','北斗倒映在一池静水中。','推演星轨',{悟性:2,修为:8},'引星入体',{根骨:1,修为:13}),
         event('浮光礁','潮音层叠，恰似百剑齐鸣。','听潮悟剑',{剑意:2,修为:7},'顺潮行气',{修为:12,疗伤:15})],
        [event('珊瑚林','赤珊瑚上盛开水母般的花。','取花入药',{回春丹:2},'收集花露',{凝神散:1,悟性:1}),
         event('月桂岛','玉兔在树下捣药，脚边有一只空碗。','添一碗水',{气运:1,回春丹:1},'帮忙捣药',{根骨:1,凝神散:1})],
        [event('海市书楼','楼主布下珍珑残局。','落子天元',{悟性:2},'弃子争先',{气运:1,修为:10}),
         event('问潮阁','守阁人要你解释潮水为何倒流。','观月作答',{悟性:1,凝神散:1},'入水验证',{根骨:2,受伤:8})],
        [event('风暴眼','龙卷将一截龙骨推向船头。','硬接龙骨',{根骨:2,修为:16,受伤:25},'斩断桅杆',{剑意:1,受伤:8}),
         event('蜃楼','镜中人举剑刺向你的倒影。','击碎幻象',{剑意:2,受伤:15},'守心静候',{悟性:1,修为:9,受伤:8})],
        [event('千帆港','星船即将启航，船长招募帮手。','掌舵破浪',{根骨:1,灵石:4},'观星导航',{悟性:2}),
         event('鲸背岛','巨鲸背上的小镇正在放灯。','许愿平安',{护身符:1,疗伤:12},'随灯远行',{气运:2})],
        [event('潮汐井','井底有一把覆满盐霜的剑。','拔剑出井',{沧浪剑:1,受伤:9},'刮取灵盐',{灵石:5}),
         event('海眼','漩涡抛出一只密封的铜匣。','解开机括',{悟性:1,灵石:3},'以物易物',{松风佩:1})],
        [event('落星滩','新坠的流星尚有余温。','研读星纹',{悟性:2},'吸纳余热',{修为:14,根骨:1}),
         event('云端渡口','一位仙童错过了末班云舟。','御剑相送',{气运:1,剑意:1},'陪他等候',{凝神散:1,疗伤:20})]
      ]
    }
  ]
  const fresh = (w=Math.floor(Math.random()*2)) => ({
    w, turn:0, hp:100, xp:0, coins:3, base:{根骨:5,悟性:5,剑意:5,气运:5},
    bag:{回春丹:2,凝神散:1,护身符:1,青竹剑:1}, gear:['青竹剑'], used:'', legacy:'', paths:[0,0,0,0,0], route:-1, memories:{}, discovered:{}, offset:Math.floor(Math.random()*5),
    log:[], counts:sectors.map(()=>0), roll:null, end:''
  })
  const world = s=>worlds[s.w]
  const phases=['清晨','上午','午后','黄昏','入夜','深夜']
  const time=s=>'第 '+(1+Math.floor(s.turn/6))+' 日 · '+phases[s.turn%6]
  // These windows repeat every day. Only the local encounter is gated.
  const daylight=[0,1,2], evening=[3,4,5]
  const windows={暮市:evening,灯后巷:evening,枯井旁:daylight,云关擂台:daylight,
    月影泉:evening,沉月窟:evening,无灯港:[4,5,0],碎贝湾:daylight}
  const inSeason=(s,step)=>windows[step.meet.place]?.includes(s.turn%6)??true
  const whispers=[
    ['山中明明无花，水上却有人捞红。','日头偏西，收摊的人反倒多摆出一副碗筷。','趁日头还在，井边总有个孩子等人。','天光正好，山巅传来木头相击的声响。','旧市的青石板上，有一小串湿脚印。'],
    ['潮声听久了，竟像有人在轻轻叹息。','天一亮，采珠人就绕着那片礁石走。','有渔夫用冷海水煮熟了一尾鱼。','日色一暗，泉中便有墨迹浮起。','更深露重，直到天明，岸边总多出一条缆绳。']
  ]
  function journal(s){
    return threads[s.w].flatMap(({name,steps},id)=>{
      const known=s.discovered?.[id],step=steps[s.paths[id]]
      if(known===undefined&&!s.paths[id])return []
      const vague=!s.paths[id]&&s.turn===known
      return [{id,name:vague?'沿途耳闻':name,turn:known??0,
        tip:!step?'此事已了。':vague?whispers[s.w][id]:step.tip}]
    }).sort((a,b)=>b.turn-a.turn)
  }
  function discover(s){
    s.discovered??={}
    let id=s.route
    if(id<0){
      const hidden=pending(s).filter(t=>s.discovered[t.id]===undefined&&!s.paths[t.id])
      const match=hidden.filter(t=>t.step.rolls.includes(s.roll))
      const pool=match.length?match:hidden
      if(!pool.length||(!match.length&&s.turn%2))return
      id=pool[(s.offset+s.turn)%pool.length].id
    }
    s.discovered[id]=s.turn+1
  }
  const tide = s=>world(s).tides[Math.floor(s.turn/3)%3]
  const attr = (s,k)=>s.base[k]+s.gear.reduce((n,g)=>n+(items[g][k]||0),0)+(k==='悟性'&&s.used==='凝神散'?2:0)
  const max = s=>75+5*attr(s,'根骨')
  // An unsteered spin is uniform in angle. The angular widths are the odds.
  function odds(s){
    const [bone,mind,sword,luck]=Object.keys(stats).map(k=>attr(s,k)-5)
    const weights=[12+mind,12+bone,12,12+mind,12-sword,12+bone/2,12+luck,12+luck+sword/2]
    const sky=world(s).tides.indexOf(tide(s))
    if(sky===0)weights[1]+=5
    if(sky===1)weights[4]+=9
    if(sky===2)weights[s.w?5:6]+=6
    if(s.hp<max(s)*.4){weights[2]+=10;weights[4]-=3}
    if(s.used==='护身符')weights[4]-=5
    if(s.used==='回春丹')weights[2]+=4
    if(s.legacy)weights[7]+=4
    const bounded=weights.map(n=>Math.min(24,Math.max(7,n)))
    const sum=bounded.reduce((x,y)=>x+y)
    // A small floor keeps even the rarest outcome steerable.
    const widths=bounded.map(n=>18+216*n/sum)
    let start=-widths[0]/2
    return widths.map(width=>{
      const part={start,width,center:start+width/2}
      start+=width
      return part
    })
  }
  function landing(parts,angle){
    const a=((angle-parts[0].start)%360+360)%360+parts[0].start
    const index=parts.findIndex(p=>a<p.start+p.width)
    return index<0?parts.length-1:index
  }
  const stages = ['炼气','筑基','金丹','元婴']
  const rank = s=>stages[Math.min(3,Math.floor(s.xp/50))]
  // Optional threads are offered alongside the ordinary wheel outcome.
  // Their steps advance only when a player chooses that encounter.
  const thread=(name,steps)=>({name,steps})
  const step=(rolls,tip,meet,when=()=>true)=>({rolls,tip,meet,when})
  const threads=[
    [
      thread('断桥遗剑',[
        step([0,6],'山里人说，洗剑潭从不落花。可每逢水清，总有一抹红沉在最深处。',event('洗剑潭','潭底一缕红穗，缠在断刃上。','潜水取穗',{剑穗:1,剑意:1,受伤:8},'引水出潭',{剑穗:1,悟性:1})),
        step([7,3,5],'昨夜梦见断桥。醒来时，那缕红丝还在朝山那头轻轻地飘。',event('断桥剑冢','红穗悬起，断刃拼成一柄古剑。','传承照雪剑',{传承:'照雪剑诀',照雪剑:1,剑意:2},'化剑为心',{传承:'无锋心法',悟性:2,修为:25}),s=>s.bag.剑穗)
      ]),
      thread('狐灯夜市',[
        step([5,7],'暮市收摊后，还有一盏灯倒着亮。卖糖人的老叟说，那是给迷路的客人留的。',event('暮市','戴狐狸面具的孩子用一盏灯换一个故事。','说凡间旧事',{气运:1,狐灯:1},'教他御剑',{剑意:1,狐灯:1})),
        step([0,4,6],'暮色四合，灯下只有你一人，墙上却挤满了小小的影子，都在叩同一块砖。',event('灯后巷','灯中百年困住的一家狐灵等你引路。','引魂还乡',{气运:3,护身符:1},'点灯镇巷',{根骨:2,灵石:6}))
      ]),
      thread('药王旧圃',[
        step([2,3],'药王走后，满园草木都枯了。日光照进院子，偏是那口干井，年年春天都熏得人发困。',event('枯井旁','药童守着一畦枯苗，唯有井中还闻得到药香。','下井寻泉',{受伤:10,回春丹:2},'借雨润田',{悟性:1,凝神散:1})),
        step([1,2,5],'今早，药童把脉枕放在花下。他说师父快醒了。',event('万寿圃','药王从花中醒来，愿为你开一次炉。','炼丹济乡',{气运:2,修为:12},'炼骨洗髓',{根骨:3,疗伤:35}))
      ]),
      thread('云关问剑',[
        step([1,4],'白日里，云关的木桩上多了一道新痕。守关弟子每日拂去积雪，独独留着那一处。',event('云关擂台','守关弟子以木剑邀战。','攻他下盘',{剑意:2,受伤:12},'先守三招',{根骨:1,修为:8})),
        step([3,4,7],'关主留下半句偈子：“手中无刃时，可还听得见鞘中风鸣？”',event('青云关','关主请你以最后一招了结两宗恩怨。','以钝破锐',{剑意:3,受伤:14},'折剑言和',{气运:2,松风佩:1}),s=>attr(s,'剑意')>=6)
      ]),
      thread('纸上山河',[
        step([6,5],'旧书摊的主人从不卖伞，唯独每晚要替一幅画撑上。',event('书画摊','一幅残画上的江水流出纸面。','捞起画船',{灵石:4},'补上一桥',{悟性:1,修为:7})),
        step([0,1,7],'枕边潮声一夜未歇。画里的渡船靠了岸，船上空着一个位子。',event('画中江南','江上渔父问你，画中人能否离开宣纸。','携他出画',{气运:2,凝神散:2},'赠他一座城',{悟性:2,修为:15}))
      ])
    ],
    [
      thread('逆潮星阵',[
        step([0,3,7],'渔翁说，人人都听得见潮起潮落。能听见两声潮水之间那一声的，才见过海底的星。',event('潮汐阵','阵纹在脚下倒转，你看清了破阵的时机。','逆转星轨',{传承:'星罗阵经',星纹佩:1,悟性:2},'开城济世',{传承:'沧海真诀',修为:24,气运:2}),s=>attr(s,'悟性')>=7)
      ]),
      thread('孤鲸长歌',[
        step([5,2],'碎贝湾的采珠人近来白日也不敢唱歌。每唱一句，礁石背后就有人哭着学一句。',event('碎贝湾','幼鲸被一张灵网缚住，发出哀鸣。','割破渔网',{剑意:1,受伤:7},'轻声安抚',{悟性:1,气运:1})),
        step([0,5,7],'鲸歌从脚下传来。低头望去，海里有一片开满花的夜空。',event('鲸落渊','鲸母带你看见海底发光的古树。','采一枝珊瑚',{灵石:7,气运:1},'与古树共鸣',{根骨:2,修为:16}))
      ]),
      thread('天火铸星',[
        step([6,4],'昨夜有颗星落进海里，清早打上来的鱼鳞，竟还烫手。',event('天火岛','烧红的陨铁即将没入岩浆。','徒手取铁',{根骨:2,受伤:15},'借剑挑出',{剑意:1,修为:6})),
        step([1,6,3],'老匠人封炉多年。今晨他忽然叫徒弟备下两盆水，一盆盛月，一盆盛灰。',event('地心炉','炉火将陨铁分成一清一浊两团。','清气铸佩',{星纹佩:1,悟性:1},'浊气锻剑',{沧浪剑:1,剑意:2}))
      ]),
      thread('月宫来信',[
        step([3,1],'月上枝头，月影泉的水舀进碗里，竟浮出半行娟秀小字。风一吹，便洇开了。',event('月影泉','月光化作求救的字迹，署名是失踪的鲛女。','以血回信',{受伤:9,气运:2},'推算方位',{悟性:1,凝神散:1})),
        step([4,2,0],'信纸上粘着细碎的蚌粉。每当月亮沉入海里，纸缝间就漏出一声轻叹。',event('沉月窟','鲛女的歌声困在蚌壳中，正逐渐消散。','破壳救人',{受伤:12,剑意:2,灵石:5},'合唱归潮曲',{悟性:2,护身符:2}))
      ]),
      thread('雾港迷航',[
        step([0,7],'从夜深到破晓，无灯港有条不收船钱的渡船。上岸的人都说，没见过掌舵的。',event('无灯港','空船上放着一本会自己翻页的航海志。','登船掌舵',{根骨:1,灵石:3},'默记航线',{悟性:2})),
        step([4,5,6],'雾里传来报时的钟声。船工脸色发白，说这已是今夜第九次子时了。',event('白雾海','消失多年的船队困在一刻钟的循环里。','斩碎船钟',{剑意:2,修为:14},'引众人跳海',{气运:3,受伤:12}))
      ])
    ]
  ]
  items.狐灯='纸面绘着小狐，灯火只照墙，不照人。'
  const pending=s=>threads[s.w].map(({name,steps},id)=>({name,id,step:steps[s.paths[id]]})).filter(t=>t.step)
  function options(s){
    const list=world(s).events[s.roll]
    const regular=list[s.counts[s.roll]%list.length]
    const extra=pending(s).filter(t=>t.step.rolls.includes(s.roll)&&t.step.when(s)&&inSeason(s,t.step))
    return [{name:'随缘',meet:regular,id:-1},...extra.map(t=>({...t,meet:t.step.meet}))]
  }
  const hint=s=>{
    const entry=journal(s).find(e=>threads[s.w][e.id].steps[s.paths[e.id]])
    if(entry)return entry.name+' · '+entry.tip
    return pending(s).length?'行囊里有一本空白的见闻录。走得远了，纸上自会有字。':'此界奇闻尽收录，仍可自由游历。'
  }
  // The AI picks two outcomes and authors their actual actions. Never execute
  // model-supplied item names, numbers, markup or state patches.
  function pool(s,o){
    const rewards=o.meet.choices.map(c=>c[1])
    const third=[
      {悟性:1,气运:1},{修为:16,受伤:6},{回春丹:1,护身符:1},{修为:10,凝神散:1},
      {受伤:12,修为:14,剑意:1},{灵石:3,疗伤:14},{气运:1,灵石:3},{气运:1,修为:10}
    ][s.roll]
    if(o.id>=0){
      if(rewards[0].传承)return rewards
      for(const k of ['剑穗','狐灯'])if(rewards[0][k])third[k]=1
    }
    return [...rewards,third]
  }
  function planning(s){
    const data=packet(s)
    delete data.开局
    return {...data,回合:s.turn+1,轮盘:sectors[s.roll],事件:options(s).map(o=>({
      名:o.name,地点:o.meet.place,引子:o.meet.hook,旧缘:s.memories[o.id],
      可用结果:pool(s,o)
    }))}
  }
  function parsePlan(s,text){
    const raw=JSON.parse(text.trim().replace(/^```(?:json)?/i,'').replace(/```$/,''))
    const list=options(s)
    const ok=(v,n)=>typeof v==='string'&&v.trim()&&v.length<=n&&!/[<>\n]/.test(v)
    if(!Array.isArray(raw.events)||raw.events.length!==list.length)throw Error('events')
    return list.map((o,i)=>{
      const {scene,actions}=raw.events[i],rewards=pool(s,o)
      if(!ok(scene,125)||!Array.isArray(actions)||actions.length!==2)throw Error('scene')
      if(actions[0].pick===actions[1].pick||actions[0].label===actions[1].label)throw Error('duplicate')
      const choices=actions.map(({pick,label})=>{
        if(!Number.isInteger(pick)||!rewards[pick]||!ok(label,22))throw Error('choice')
        return [label.trim(),rewards[pick]]
      })
      return {id:o.id,place:o.meet.place,hook:scene.trim(),choices}
    })
  }
  const encounter=s=>s.plan?.find(o=>o.id===s.route)||(options(s).find(o=>o.id===s.route)||options(s)[0]).meet

  function equip(s,k) {
    if(!s.bag[k]||typeof items[k]!=='object'||(k==='照雪剑'&&attr(s,'剑意')<6)) return
    const wearing=s.gear.includes(k)
    s.gear=s.gear.filter(g=>g.slice(-1)!==k.slice(-1))
    if(!wearing)s.gear.push(k)
  }
  function settle(original,pick) {
    const s=structuredClone(original), e=encounter(s), [choice,reward]=e.choices[pick]
    const cost=s.used
    const effects={}, changes=[]
    const add=o=>Object.entries(o).forEach(([k,v])=>effects[k]=typeof v==='string'?v:(effects[k]||0)+v)
    add({修为:4+Math.floor(attr(s,'悟性')/2)})
    add([{气运:1},{修为:5},{疗伤:6},{悟性:1},{修为:7},{灵石:2},{灵石:3},{修为:4}][s.roll])
    add(tide(s)[2])
    if(attr(s,'气运')>=7)add({灵石:1})
    if(cost) {
      if(!s.bag[cost])throw Error('物品不足')
      s.bag[cost]--
      changes.push('使用'+cost)
      if(cost==='回春丹')add({疗伤:30})
      if(cost==='凝神散')add({修为:5})
    }
    add(reward)
    const injury=cost==='护身符'?0:Math.max(0,(effects.受伤||0)-Math.floor((attr(s,'根骨')+attr(s,'剑意'))/3))
    for(const [key,n] of Object.entries(effects)){
      if(key==='疗伤'||key==='受伤')continue
      if(key==='传承'){
        s.legacy=n
        if(!s.w){s.bag.剑穗--;changes.push('交付剑穗')}
        changes.push(n)
        continue
      }
      if(key==='修为')s.xp+=n
      else if(key==='灵石')s.coins+=n
      else if(key in stats)s.base[key]+=n
      else s.bag[key]=(s.bag[key]||0)+n
      changes.push(key+' +'+n)
    }
    s.hp=Math.max(0,Math.min(max(s),s.hp+(effects.疗伤||0))-injury)
    const delta=s.hp-original.hp
    if(delta)changes.push('气血 '+(delta>0?'+':'')+delta)
    if(rank(s)!==rank(original))changes.push('突破至'+rank(s))
    if(s.route>=0){
      if(!options(original).some(o=>o.id===s.route))throw Error('触发条件已变化')
      s.paths[s.route]++
      s.memories[s.route]=e.place+'·'+choice
      changes.push(threads[s.w][s.route].name+' · '+(threads[s.w][s.route].steps[s.paths[s.route]]?'待续':'已了'))
    }else s.counts[s.roll]++
    discover(s)
    s.route=-1
    s.plan=null
    s.roll=null
    s.used=''
    s.turn++
    s.end=!s.hp?'身陨道消':s.xp>=180?'飞升上界':''
    if(s.end)changes.push(s.end)
    return {s,changes,choice,e}
  }
  function packet(s,result,intent=''){
    return {
      时间:time(s),界:world(s).name+'，'+world(s).lore,天象:tide(s).slice(0,2),状态:s.hp<max(s)*.4?'重伤':undefined,回合:result?s.turn+1:0,
      境:rank(s),气血:s.hp+'/'+max(s),修为:s.xp,灵石:s.coins,
      ...Object.fromEntries(Object.keys(stats).map(k=>[k,attr(s,k)])),
      装备:s.gear,传承:s.legacy||undefined,本次用:s.used||undefined,
      前情:s.log.slice(-2).map(l=>l.text.slice(-100)),
      ...(result?{轮盘:sectors[s.roll],奇闻:s.route>=0?threads[s.w][s.route].name:undefined,旧缘:s.memories[s.route],地点:result.e.place,遭遇:result.e.hook,选择:result.choice,
        意图:intent.slice(0,60)||undefined,结算:result.changes,结局:result.s.end||undefined}:
        {开局:'初入此界，描写眼前风物，留下开放的探索空间，不指定任务'})
    }
  }
  return {time,phases,inSeason,journal,odds,landing,planning,parsePlan,threads,pending,options,worlds,sectors,stats,items,fresh,world,tide,attr,max,rank,hint,encounter,equip,settle,packet}
})()
if(typeof module!=='undefined')module.exports=Game
