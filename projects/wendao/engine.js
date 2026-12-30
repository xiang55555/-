// The model writes the story and chooses actions. Only these rules change game state.
const Game = (() => {
  const book=typeof module==='undefined'?Story:require('./story.js')
  const stats = {
    根骨:'你的身体越结实，受伤越轻。每点根骨还会增加 5 点气血上限。',
    悟性:'你更容易学会新东西，修炼时得到更多修为，破境也更容易。',
    神魂:'你能察觉藏在附近的机缘，还能让法器发挥更大的作用。',
    气运:'你更容易碰到好事。气运会增加大部分机缘、物品和奇闻的机会，也能帮你破境。'
  }
  const medicines={
    回春丹:{turns:2,boost:3,desc:'先恢复 30 点气血'},
    凝神散:{turns:4,boost:6,desc:'悟性 +2，行动时多得 5 修为'},
    灵芝草:{turns:6,boost:10,desc:'温养经脉'},
    破境丹:{turns:6,boost:15,desc:'稳住丹田里的灵气'},
    护身符:{turns:1,boost:0,desc:'这次行动免受伤害'}
  }
  const items={
    ...Object.fromEntries(Object.entries(medicines).map(([name,m])=>[name,m.desc+(m.boost?'，破境率 +'+m.boost+' 个百分点':'')+'，持续 '+m.turns+' 回合。'])),
    剑穗:'红丝浸水不腐。你贴近一听，像是有水流过石桥。',
    青竹剑:{神魂:1}, 照雪剑:{神魂:3}, 星纹佩:{悟性:2}, 松风佩:{气运:2}, 沧浪剑:{神魂:2}
  }
  const event = (place, hook, a, x, b, y) => ({place,hook,choices:[[a,x],[b,y]]})
  const worlds = [
    {
      ...book.worlds[0],
      tides:[['松风入定','修为额外 +3',{修为:3}],['剑雨压山','每回合受伤 8 点，可减免',{受伤:8}],['山门开市','灵石额外 +2',{灵石:2}]],
      events:[
        [event('竹影谷','幽篁深处传来幼鹤的啼鸣。','攀竹救鹤',{气运:1,根骨:1},'循声辨路',{悟性:1,灵石:2}),
         event('藏锋洞','石壁上最后一招被人削去。','以剑补招',{神魂:2,受伤:10},'拓下剑谱',{悟性:1,修为:6})],
        [event('松涛峰','云海中传来拔剑声，恰与呼吸相合。','迎风练剑',{神魂:1,修为:12},'闭目吐纳',{疗伤:15,修为:9}),
         event('寒玉台','寒玉深处有一脉地火。','地火炼体',{根骨:2,受伤:12},'寒玉静坐',{悟性:1,修为:10})],
        [event('百草坞','灵芝旁守着一只断足白鹿。','替鹿疗伤',{气运:2,护身符:1},'采下灵芝',{灵芝草:2,疗伤:10}),
         event('落霞涧','一株双生花，一面朝阳，一面浸水。','取阳花',{根骨:1,回春丹:1},'取阴花',{凝神散:2})],
        [event('听雨亭','盲眼琴师邀你辨认弦外之音。','细听雨声',{悟性:2},'以剑和鸣',{神魂:1,气运:1}),
         event('白石观','老道愿以一物换你扫阶一日。','求他讲道',{修为:12,悟性:1},'求一道符',{护身符:2})],
        [event('惊雷崖','紫雷落下，山壁裂出一线天光。','引雷淬体',{根骨:2,修为:15,受伤:24},'遁入石隙',{灵石:3,受伤:6}),
         event('镇妖塔','塔下剑傀拦路，胸口露出阵眼。','正面破阵',{神魂:2,受伤:18,修为:12},'绕背封印',{悟性:1,受伤:8})],
        [event('渡云津','摆渡人弄丢了写满故人姓名的灯。','循水寻灯',{气运:1,松风佩:1},'代他撑船',{灵石:4,根骨:1}),
         event('梨花村','村民要将最后一柄铁剑熔成农具。','传授剑法',{神魂:1,灵石:3},'帮忙铸犁',{根骨:1,气运:1})],
        [event('旧剑铺','炉灰里闪着一抹冷光。','重铸旧铁',{沧浪剑:1,受伤:8},'淘洗炉灰',{灵石:5}),
         event('灵猿谷','山魈守着两坛陈酿。','取一瓢酒',{疗伤:25,修为:7},'与它对饮',{气运:1,凝神散:1})],
        [event('飞鹤台','纸鹤载来一封无字书。','焚书显字',{悟性:1,修为:10},'放鹤归山',{气运:1,护身符:1}),
         event('无名碑','碑影化作剑客，邀你共舞。','随影练剑',{神魂:2},'参悟步法',{悟性:1,根骨:1})]
      ]
    },
    {
      ...book.worlds[1],
      tides:[['星潮初涨','修为额外 +3',{修为:3}],['赤月蚀海','每回合受伤 9 点，可减免',{受伤:9}],['鲸群归航','气血额外恢复 8 点',{疗伤:8}]],
      events:[
        [event('鲛人窟','洞内珍珠映出明日的星图。','记下星位',{悟性:2},'拾取明珠',{灵石:5}),
         event('沉船湾','船舱深处传来敲击声。','救出幼鲛',{气运:2,受伤:9},'循声辨位',{悟性:1,凝神散:1})],
        [event('望星台','北斗倒映在一池静水中。','推演星轨',{悟性:2,修为:8},'引星入体',{根骨:1,修为:13}),
         event('浮光礁','潮音层叠，恰似百剑齐鸣。','听潮悟剑',{神魂:2,修为:7},'顺潮行气',{修为:12,疗伤:15})],
        [event('珊瑚林','赤珊瑚上盛开水母般的花。','取花入药',{灵芝草:2},'收集花露',{凝神散:1,悟性:1}),
         event('月桂岛','玉兔在树下捣药，脚边有一只空碗。','添一碗水',{气运:1,回春丹:1},'帮忙捣药',{根骨:1,凝神散:1})],
        [event('海市书楼','楼主布下珍珑残局。','落子天元',{悟性:2},'弃子争先',{气运:1,修为:10}),
         event('问潮阁','守阁人要你解释潮水为何倒流。','观月作答',{悟性:1,凝神散:1},'入水验证',{根骨:2,受伤:8})],
        [event('风暴眼','龙卷将一截龙骨推向船头。','硬接龙骨',{根骨:2,修为:16,受伤:25},'斩断桅杆',{神魂:1,受伤:8}),
         event('蜃楼','镜中人举剑刺向你的倒影。','击碎幻象',{神魂:2,受伤:15},'守心静候',{悟性:1,修为:9,受伤:8})],
        [event('千帆港','星船即将启航，船长招募帮手。','掌舵破浪',{根骨:1,灵石:4},'观星导航',{悟性:2}),
         event('鲸背岛','巨鲸背上的小镇正在放灯。','许愿平安',{护身符:1,疗伤:12},'随灯远行',{气运:2})],
        [event('潮汐井','井底有一把覆满盐霜的剑。','拔剑出井',{沧浪剑:1,受伤:9},'刮取灵盐',{灵石:5}),
         event('海眼','漩涡抛出一只密封的铜匣。','解开机括',{悟性:1,灵石:3},'以物易物',{松风佩:1})],
        [event('落星滩','新坠的流星尚有余温。','研读星纹',{悟性:2},'吸纳余热',{修为:14,根骨:1}),
         event('云端渡口','一位仙童错过了末班云舟。','御剑相送',{气运:1,神魂:1},'陪他等候',{凝神散:1,疗伤:20})]
      ]
    }
  ]
  const fresh = (w=Math.floor(Math.random()*2)) => ({
    w, turn:0, hp:100, xp:0, coins:3, base:{根骨:5,悟性:5,神魂:5,气运:5},
    stage:0, failures:0, buffs:{}, trial:null, trials:shuffle(['心魔劫','兵劫','雷劫']),
    bag:{回春丹:2,凝神散:1,灵芝草:1,破境丹:1,护身符:1,青竹剑:1}, gear:['青竹剑'], used:'', legacy:'', paths:[0,0,0,0,0], route:-1, memories:{}, discovered:{}, offset:Math.floor(Math.random()*5),
    log:[], counts:Array(8).fill(0), plan:[], roll:null, end:''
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
        tip:!step?'你已经弄清了这件事。':vague?whispers[s.w][id]:step.tip}]
    }).sort((a,b)=>b.turn-a.turn)
  }
  function discover(s,kind){
    s.discovered??={}
    let id=s.route
    if(id<0){
      const hidden=pending(s).filter(t=>s.discovered[t.id]===undefined&&!s.paths[t.id])
      const match=hidden.filter(t=>t.step.rolls.includes(kind))
      const pool=match.length?match:hidden
      if(!pool.length||(!match.length&&s.turn%2&&attr(s,'神魂')<8))return
      id=pool[(s.offset+s.turn)%pool.length].id
    }
    s.discovered[id]=s.turn+1
  }
  const tide = s=>world(s).tides[Math.floor(s.turn/3)%3]
  function shuffle(arr){
    for(let n=arr.length-1;n>0;n--){
      const j=Math.floor(Math.random()*(n+1))
      ;[arr[n],arr[j]]=[arr[j],arr[n]]
    }
    return arr
  }
  const active=(s,k)=>s.used===k||s.buffs[k]>0
  const gearPower=s=>1+Math.floor(Math.max(0,s.base.神魂-5)/3)
  const attr=(s,k)=>s.base[k]+s.gear.reduce((n,g)=>n+(items[g][k]||0)*gearPower(s),0)+(k==='悟性'&&active(s,'凝神散')?2:0)
  const max=s=>75+5*attr(s,'根骨')
  const stages=['炼气','筑基','金丹','元婴','化神']
  const rank=s=>stages[s.stage]
  const mode=s=>s.end?'终章':s.trial|| (s.xp>=50?'破境':'探索')
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
  function chance(s){
    const [body,mind,soul,luck]=Object.keys(stats).map(k=>attr(s,k)-5)
    if(s.trial){
      const affinity={'心魔劫':soul*5+mind,'兵劫':body*3+soul*3,'雷劫':body*5+mind}
      return clamp(46+affinity[s.trial]+luck*2+10*s.failures,20,92)
    }
    const elixirs=Object.entries(medicines).reduce((n,[k,m])=>n+(active(s,k)?m.boost:0),0)
    return clamp(52-9*s.stage+4*mind+body+soul+2*luck+elixirs+8*s.failures,15,92)
  }
  const thread=(name,steps)=>({name,steps})
  const step=(rolls,tip,meet,when=()=>true)=>({rolls,tip,meet,when})
  const threads=[
    [
      thread('断桥遗剑',[
        step([0,6],'山里人说，洗剑潭从不落花。可每逢水清，总有一抹红沉在最深处。',event('洗剑潭','潭底一缕红穗，缠在断刃上。','潜水取穗',{剑穗:1,神魂:1,受伤:8},'引水出潭',{剑穗:1,悟性:1})),
        step([7,3,5],'昨夜梦见断桥。醒来时，那缕红丝还在朝山那头轻轻地飘。',event('断桥剑冢','红穗悬起，断刃拼成一柄古剑。','传承照雪剑',{传承:'照雪剑诀',照雪剑:1,神魂:2},'化剑为心',{传承:'无锋心法',悟性:2,修为:25}),s=>s.bag.剑穗)
      ]),
      thread('狐灯夜市',[
        step([5,7],'暮市收摊后，还有一盏灯倒着亮。卖糖人的老叟说，那是给迷路的客人留的。',event('暮市','戴狐狸面具的孩子用一盏灯换一个故事。','说凡间旧事',{气运:1,狐灯:1},'教他御剑',{神魂:1,狐灯:1})),
        step([0,4,6],'暮色四合，灯下只有你一人，墙上却挤满了小小的影子，都在叩同一块砖。',event('灯后巷','灯中百年困住的一家狐灵等你引路。','引魂还乡',{气运:3,护身符:1},'点灯镇巷',{根骨:2,灵石:6}))
      ]),
      thread('药王旧圃',[
        step([2,3],'药王走后，满园草木都枯了。日光照进院子，偏是那口干井，年年春天都熏得人发困。',event('枯井旁','药童守着一畦枯苗，唯有井中还闻得到药香。','下井寻泉',{受伤:10,回春丹:2},'借雨润田',{悟性:1,凝神散:1})),
        step([1,2,5],'今早，药童把脉枕放在花下。他说师父快醒了。',event('万寿圃','药王从花中醒来，愿为你开一次炉。','炼丹济乡',{气运:2,修为:12},'炼骨洗髓',{根骨:3,疗伤:35}))
      ]),
      thread('云关问剑',[
        step([1,4],'白日里，云关的木桩上多了一道新痕。守关弟子每日拂去积雪，独独留着那一处。',event('云关擂台','守关弟子以木剑邀战。','攻他下盘',{神魂:2,受伤:12},'先守三招',{根骨:1,修为:8})),
        step([3,4,7],'关主留下半句偈子：“手中无刃时，可还听得见鞘中风鸣？”',event('青云关','关主请你以最后一招了结两宗恩怨。','以钝破锐',{神魂:3,受伤:14},'折剑言和',{气运:2,松风佩:1}),s=>attr(s,'神魂')>=6)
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
        step([5,2],'碎贝湾的采珠人近来白日也不敢唱歌。每唱一句，礁石背后就有人哭着学一句。',event('碎贝湾','幼鲸被一张灵网缚住，发出哀鸣。','割破渔网',{神魂:1,受伤:7},'轻声安抚',{悟性:1,气运:1})),
        step([0,5,7],'鲸歌从脚下传来。低头望去，海里有一片开满花的夜空。',event('鲸落渊','鲸母带你看见海底发光的古树。','采一枝珊瑚',{灵石:7,气运:1},'与古树共鸣',{根骨:2,修为:16}))
      ]),
      thread('天火铸星',[
        step([6,4],'昨夜有颗星落进海里，清早打上来的鱼鳞，竟还烫手。',event('天火岛','烧红的陨铁即将没入岩浆。','徒手取铁',{根骨:2,受伤:15},'借剑挑出',{神魂:1,修为:6})),
        step([1,6,3],'老匠人封炉多年。今晨他忽然叫徒弟备下两盆水，一盆盛月，一盆盛灰。',event('地心炉','炉火将陨铁分成一清一浊两团。','清气铸佩',{星纹佩:1,悟性:1},'浊气锻剑',{沧浪剑:1,神魂:2}))
      ]),
      thread('月宫来信',[
        step([3,1],'月上枝头，月影泉的水舀进碗里，竟浮出半行娟秀小字。风一吹，便洇开了。',event('月影泉','月光化作求救的字迹，署名是失踪的鲛女。','以血回信',{受伤:9,气运:2},'推算方位',{悟性:1,凝神散:1})),
        step([4,2,0],'信纸上粘着细碎的蚌粉。每当月亮沉入海里，纸缝间就漏出一声轻叹。',event('沉月窟','鲛女的歌声困在蚌壳中，正逐渐消散。','破壳救人',{受伤:12,神魂:2,灵石:5},'合唱归潮曲',{悟性:2,护身符:2}))
      ]),
      thread('雾港迷航',[
        step([0,7],'从夜深到破晓，无灯港有条不收船钱的渡船。上岸的人都说，没见过掌舵的。',event('无灯港','空船上放着一本会自己翻页的航海志。','登船掌舵',{根骨:1,灵石:3},'默记航线',{悟性:2})),
        step([4,5,6],'雾里传来报时的钟声。船工脸色发白，说这已是今夜第九次子时了。',event('白雾海','消失多年的船队困在一刻钟的循环里。','斩碎船钟',{神魂:2,修为:14},'引众人跳海',{气运:3,受伤:12}))
      ])
    ]
  ]
  items.狐灯='纸面绘着小狐，灯火只照墙，不照人。'
  const pending=s=>threads[s.w].map(({name,steps},id)=>({name,id,step:steps[s.paths[id]]})).filter(t=>t.step)
  const hint=s=>{
    const entry=journal(s).find(e=>threads[s.w][e.id].steps[s.paths[e.id]])
    if(entry)return entry.name+' · '+entry.tip
    return pending(s).length?'行囊里有一本空白的见闻录。走得远了，纸上自会有字。':'你已经听遍了这里的传闻，还可以四处走走。'
  }
  const prompt=w=>[book.background,worlds[w].lore,book.rules,book.voice,book.narration,book.wheel,book.format].join('\n')
  const trials={
    心魔劫:['你最放不下的人在幻境里拦住了你。','认清幻象','陷进旧梦'],
    兵劫:['四周的兵器一齐飞起，朝你袭来。','挡住乱刃','被兵刃划伤'],
    雷劫:['雷云压下来，附近没有能躲的地方。','扛住天雷','被雷击倒']
  }
  // Keep candidate order deterministic on retries. Only the AI selects and names
  // the sectors. A candidate carries an immutable, local rule for its outcome.
  function offers(s){
    if(s.end)return []
    if(mode(s)!=='探索'){
      const [hook,yes,no]=trials[s.trial]||['你正在尝试突破到'+stages[s.stage+1]+'。','突破成功','突破失败']
      return [true,false].map((pass,i)=>({pass,place:mode(s),hook,seed:pass?yes:no,
        reward:pass?{}:{受伤:s.trial?30:12},kind:s.trial?4:1,route:-1}))
    }
    const make=(e,kind,route=-1)=>{
      const [seed,reward]=e.choices[(Math.floor(s.turn/2)+kind+s.offset+s.counts[kind])%2]
      return {place:e.place,hook:e.hook,seed,reward,kind,route}
    }
    const list=world(s).events.map((pair,i)=>make(pair[(s.turn+i+s.offset)%2],i))
    // Keep a genuinely adverse possibility, with no automatic progress reward.
    list.push({place:s.w?'断帆礁':'碎石坡',hook:s.w?'脚下的礁石滑动了。':'山坡上突然滚下来几块石头。',
      seed:'躲闪不及',kind:4,route:-1,reward:{受伤:16},hazard:true})
    const found=pending(s).filter(t=>t.step.when(s)&&inSeason(s,t.step))
    found.sort((a,b)=>s.paths[b.id]-s.paths[a.id]||
      Number(s.discovered[b.id]!==undefined)-Number(s.discovered[a.id]!==undefined)||
      (a.id+s.turn+s.offset)%5-(b.id+s.turn+s.offset)%5)
    for(const {step,id} of found.slice(0,attr(s,'神魂')>=8?2:1)){
      list.push(make(step.meet,step.rolls[s.turn%step.rolls.length],id))
    }
    return list
  }
  function design(s){
    const list=offers(s)
    const required=list.flatMap((o,i)=>o.route>=0||o.pass!==undefined?[i]:[])
    return {list,required,size:Math.min(6,list.length)}
  }
  function packet(original,result){
    const s=result?.s??original
    const {list,required,size}=design(s)
    const action=result?.action
    return {
      世界:world(s).name,时间:time(original),天象:tide(original)[0],
      当前境界:rank(s),灵石:s.coins,气血:s.hp+'/'+max(s),修为:s.xp,
      属性:Object.fromEntries(Object.keys(stats).map(k=>[k,attr(s,k)])),
      装备:s.gear,药效:s.buffs,传承:s.legacy||undefined,
      前情:original.log.slice(-2).map(l=>l.text.slice(-100)),
      ...(result?{本次行动:action.label,地点:action.place,起因:action.hook,
        奇闻:action.route>=0?threads[s.w][action.route].name:undefined,
        旧缘:original.memories[action.route],使用:original.used||undefined,
        结算:result.changes,结局:s.end||undefined}:{开局:'写你初到此地的经历，给探索留些余地。'}),
      下一轮:{时间:time(s),天象:tide(s)[0],类型:mode(s),数量:size,必选编号:required,
        候选:list.map((o,i)=>[i,o.place,o.hook,o.seed,o.reward])},
      上轮行动:original.plan.map(a=>a.label)
    }
  }
  function parse(s,text){
    const raw=JSON.parse(text.trim().replace(/^```(?:json)?/i,'').replace(/```$/,''))
    const {list,required,size}=design(s)
    if(typeof raw.story!=='string'||!raw.story.includes('你')||raw.story.length>320)throw Error('故事应当用第二人称')
    if(!Array.isArray(raw.wheel)||raw.wheel.length!==size)throw Error('扇区数不符')
    const ids=new Set(),labels=new Set()
    const plan=raw.wheel.map(row=>{
      if(!Array.isArray(row))throw Error('格式错误')
      const [id,label,weight]=row
      if(!Number.isInteger(id)||!list[id]||ids.has(id)||typeof label!=='string'||
        !/^[\u3400-\u9fff]{3,8}$/.test(label)||labels.has(label)||
        !Number.isInteger(weight)||weight<1||weight>5)throw Error('行动或权重不合法')
      ids.add(id);labels.add(label)
      return {...list[id],label,weight}
    })
    if(required.some(i=>!ids.has(i)))throw Error('缺少必选事件')
    return {text:raw.story.trim(),plan}
  }
  const itemGain=o=>Object.keys(o.reward).some(k=>k in items||k==='灵石')
  const growth=o=>Object.keys(o.reward).some(k=>k in stats||k==='修为'||k==='传承')
  function tone(o){
    if(o.reward.受伤)return 'risk'
    if(itemGain(o))return growth(o)?'mixed':'loot'
    return 'growth'
  }
  function weight(s,o){
    const body=attr(s,'根骨')-5,mind=attr(s,'悟性')-5,soul=attr(s,'神魂')-5,luck=attr(s,'气运')-5
    let n=o.weight**1.55
    if(o.route>=0||itemGain(o)||[0,6,7].includes(o.kind))n*=1+.18*luck+.09*soul
    if(o.route>=0)n*=1.3
    if(o.kind===1||o.kind===3)n*=1+.12*mind
    if(o.reward.受伤)n*= (tide(s)[2].受伤?2:1)/(1+.11*body+.08*luck)
    if(s.hp<max(s)*.4&&(o.reward.疗伤||o.reward.回春丹))n*=2.8
    if(o.kind===2&&active(s,'回春丹'))n*=2
    if(o.kind===1&&tide(s)[2].修为)n*=1.5
    if(o.kind===6&&tide(s)[2].灵石)n*=1.6
    return n
  }
  function odds(s){
    if(!s.plan.length)return []
    const weights=s.plan.map(o=>weight(s,o))
    const sum=weights.reduce((x,y)=>x+y)
    const widths=s.plan.map((o,i)=>o.pass===undefined?
      21+(360-21*s.plan.length)*weights[i]/sum:
      3.6*(o.pass?chance(s):100-chance(s)))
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
  function equip(s,k){
    if(!s.bag[k]||typeof items[k]!=='object')return
    const wearing=s.gear.includes(k)
    s.gear=s.gear.filter(g=>g.slice(-1)!==k.slice(-1))
    if(!wearing)s.gear.push(k)
  }
  function settle(original){
    const s=structuredClone(original),action=s.plan[s.roll]
    if(!action||s.end)throw Error('没有待结算的落点')
    const effects={},changes=[]
    const add=o=>Object.entries(o).forEach(([k,v])=>effects[k]=typeof v==='string'?v:(effects[k]||0)+v)
    if(s.used){
      if(!s.bag[s.used]||!medicines[s.used])throw Error('物品不足')
      s.bag[s.used]--
      s.buffs[s.used]=medicines[s.used].turns
      changes.push('使用'+s.used)
      if(s.used==='回春丹')add({疗伤:30})
    }
    const body=attr(s,'根骨'),mind=attr(s,'悟性')
    const wasTrial=s.trial
    if(mode(s)==='探索'){
      if(!action.hazard){
        add({修为:3+Math.floor(mind*.75)+(active(s,'凝神散')?5:0)})
        if(action.kind===1)add({修为:mind})
        if(attr(s,'气运')>=8)add({灵石:1})
        add(tide(s)[2])
      }else if(tide(s)[2].受伤)add(tide(s)[2])
      s.route=action.route
      if(s.route>=0){
        const t=threads[s.w][s.route]
        s.paths[s.route]++
        s.memories[s.route]=action.place+'·'+action.label
        changes.push(t.name+(t.steps[s.paths[s.route]]?' · 待续':' · 完成'))
      }
      s.counts[action.kind]++
      discover(s,action.kind)
    }else if(action.pass){
      s.failures=0
      if(wasTrial){
        changes.push('渡过'+s.trial)
        s.trial=null
        if(s.stage===4)s.end='飞升上界'
      }else{
        s.stage++
        s.xp=0
        changes.push('突破至'+rank(s))
        if(s.stage>=2){
          s.trial=s.trials[s.stage-2]
          changes.push('下一回合迎来'+s.trial)
        }
      }
    }else{
      s.failures++
      if(!wasTrial)s.xp=35
      changes.push(wasTrial?'渡劫失败，下回合再试':'破境失败，修为退至 35')
    }
    add(action.reward)
    const injury=active(s,'护身符')?0:Math.round((effects.受伤||0)*10/(10+body))
    for(const [key,n] of Object.entries(effects)){
      if(key==='疗伤'||key==='受伤')continue
      if(key==='传承'){
        s.legacy=n
        if(!s.w){s.bag.剑穗--;changes.push('交付剑穗')}
        changes.push(n)
        continue
      }
      let amount=n
      if(key==='修为'){amount=Math.min(50-s.xp,n);s.xp+=amount}
      else if(key==='灵石')s.coins+=n
      else if(key in stats)s.base[key]+=n
      else s.bag[key]=(s.bag[key]||0)+n
      changes.push(key+' +'+amount)
    }
    s.hp=Math.max(0,Math.min(max(s),s.hp+(effects.疗伤||0))-injury)
    const delta=s.hp-original.hp
    if(delta)changes.push('气血 '+(delta>0?'+':'')+delta)
    for(const k of Object.keys(s.buffs))if(--s.buffs[k]<=0)delete s.buffs[k]
    if(!s.hp)s.end='身陨道消'
    if(s.end)changes.push(s.end)
    else if(s.xp>=50)changes.push('下回合尝试破境')
    s.route=-1;s.roll=null;s.used='';s.turn++;s.plan=[]
    return {s,changes,action}
  }
  return {book,prompt,offers,design,packet,parse,mode,stages,trials,chance,tone,gearPower,medicines,
    time,phases,inSeason,journal,odds,landing,threads,pending,worlds,stats,items,fresh,world,tide,attr,max,rank,hint,equip,settle}
})()
if(typeof module!=='undefined')module.exports=Game
