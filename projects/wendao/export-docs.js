// Derive the readable reference from the same strings the browser sends.
const g=require('./engine.js')
const fs=require('node:fs')
const s=g.fresh(0)
s.offset=0
const lines=[
  '# 问道长生 · 世界观与提示词',
  '你可以直接读这份文档。要改变游戏中的文字，请修改同目录的 `story.js`，然后刷新 `index.html`。如需更新这份导出的参考文档，运行 `node export-docs.js`。',
  '## 你所在的世界',g.book.background,...g.worlds.map(w=>'### '+w.name+'\n\n'+w.lore),
  '### 破境与渡劫',g.book.rules,
  '## 实际提示词',
  '下面的代码块逐字列出运行时发送的 system 消息。两个世界只替换第二行的背景。角色、药效、时间、结算和候选行动通过另一条 user 消息传入。密钥只用于请求认证。',
  ...g.worlds.map((w,i)=>'### '+w.name+'\n\n```text\n'+g.prompt(i)+'\n```'),
  '## 开局输入示例',
  '这份示例来自一个新角色。正式开局时，世界和初始遭遇会变化。每次停针后，游戏还会发送这一次的具体行动、结算、最近两段故事各自的最后 100 个字符以及有关的奇闻经历。',
  '```json\n'+JSON.stringify(g.packet(s),null,2)+'\n```',
  '## 事件目录',
  '以下内容会透露部分地点和线索。游戏中，你会随着探索逐步听到这些传闻。',
]
for(const w of g.worlds.keys()){
  lines.push('### '+g.worlds[w].name)
  lines.push('此界天象有'+g.worlds[w].tides.map(t=>t[0]).join('、')+'。')
  lines.push('常规地点包括'+g.worlds[w].events.flat().map(e=>e.place).join('、')+'。')
  for(const t of g.threads[w]){
    lines.push('#### '+t.name,t.steps.map(step=>'- '+step.meet.place+'　'+step.tip).join('\n'))
  }
}
fs.writeFileSync('世界观与提示词.md',lines.join('\n\n')+'\n')
