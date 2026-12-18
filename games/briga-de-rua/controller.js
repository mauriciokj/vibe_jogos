// One local player. Menus consume button edges, fights share press() with
// keyboard and touch. No synthetic keyboard events in dialogs or text fields.
const Controller=(()=>{
  const reader=new GamepadInput.Reader()
  const {layouts,guards,combatKeys}=GamepadInput
  const code=k=>'pad:'+k
  let hints=null,suspended=false,notice=false
  const labels=()=>layouts[hints]
  const format=command=>hints?command.split(' ').map(k=>labels()[k]??k).join(' '):command
  const guardNames=map=>guards.map(k=>map[k]).join(' / ')
  function hintMode(next){
    if(hints===next)return
    hints=next
    const map=labels()
    document.body.classList.toggle('usingPad',!!map)
    for(const [id,key,normal] of [['moves','view','G'],['sheet','view','G'],['target','ls','T'],['charge','rs','B'],['resetPos',null,'R']]){
      $(id).querySelector('kbd').textContent=map?(key?map[key]:'R↓'):normal
    }
    for(const [id,key] of [['start','A'],['opponent','Q'],['community','W'],['controller','S'],['arenaPrev','lt'],['arenaNext','rt']]){
      if(map)$(id).dataset.pad=map[key]
      else delete $(id).dataset.pad
    }
    $('modes').dataset.prev=map?.lb||''
    $('modes').dataset.next=map?.rb||''
    if(practice&&$('lastMove').textContent==='Teste dos especiais'&&Creator.guestTrial()){
      $('feedback').textContent=(map?.view||'G')+' para ver os golpes'
    }
    $('commands').dataset.face=''
    if(fight)updateHud()
  }
  function guide(){
    const map=layouts[reader.device?.layout]||layouts.xbox
    const dual=!reader.device
    const key=id=>'<kbd>'+map[id]+(dual?' / '+layouts.ps[id]:'')+'</kbd>'
    const row=(label,buttons)=>'<div><span>'+label+'</span>'+buttons+'</div>'
    return '<p class="padState">'+(!navigator.getGamepads?'Este navegador não disponibiliza controles.':
      dual?'Conecte o controle por USB ou Bluetooth e aperte um botão. As indicações abaixo seguem Xbox e PlayStation.':
      'Controle conectado · '+({xbox:'ABXY',ps:'PlayStation',switch:'Nintendo'})[reader.device.layout])+'</p>'+
      '<h3>Na luta</h3><p>Use o direcional ou o analógico esquerdo. ↑ pula e ↓ abaixa.</p>'+
      '<div class="padGuide">'+row('Soco alto · chute alto',key('Q')+key('W'))+
      row('Soco baixo · chute baixo',key('A')+key('S'))+
      row('Agarrão de perto','Trás + '+key('A'))+row('Golpes · pausa',key('view')+key('start'))+'</div>'+
      '<p><strong>Defesa</strong> · Segure qualquer botão superior ou gatilho. '+guardNames(map)+
      (dual?' ou '+guardNames(layouts.ps):'')+'. Segure ↓ junto para defender embaixo.</p>'+
      '<h3>Na seleção</h3><div class="padGuide">'+row('Trocar de modo',key('lb')+key('rb'))+
      row('Trocar de arena',key('lt')+key('rt'))+row('Rival · comunidade',key('Q')+key('W'))+
      row('Confirmar · voltar',key('A')+key('S'))+'</div>'+
      '<h3>No treino</h3><p>Clique no analógico esquerdo para mudar o alvo e no direito para encher as barras. Mova o direito para os lados para trocar de golpe ou para baixo para repor a posição.</p>'
  }
  function dialogInput(keys){
    const workshop=$('workshop').open
    const box=workshop?$('workshop'):dialog
    if(keys.includes('S')||keys.includes('start')||keys.includes('view')){
      if(workshop)$('workClose')?.click()
      else if(modal==='result'){
        if(keys.includes('S'))exit()
        else if(keys.includes('start'))box.querySelector('.primary')?.click()
      }else closeDialog()
      return
    }
    const buttons=Array.from(box.querySelectorAll(workshop?'[data-other],[data-guest],[data-rank]':'button:not(.icon):enabled'))
    if(!buttons.length)return
    const scrollOnly=!workshop&&['help','controls','moves','pause','tower'].includes(modal)
    const direction=keys.find(k=>['L','R','D','U'].includes(k))
    const focused=box.querySelector('.padFocus')
    if(direction){
      const delta=direction==='L'||direction==='U'?-1:1
      if(scrollOnly&&buttons.length===1){
        box.scrollBy(0,delta*box.clientHeight*.65)
        return
      }
      let index=buttons.indexOf(focused)
      if(index<0)index=delta===1?0:buttons.length-1
      else index=(index+delta+buttons.length)%buttons.length
      focused?.classList.remove('padFocus')
      const target=buttons[index]
      target.classList.add('padFocus')
      target.focus({preventScroll:true})
      target.scrollIntoView({block:'nearest'})
    }else if(keys.includes('A'))(focused||buttons[0]).click()
    if(keys.includes('rs')||keys.includes('resetPos'))box.scrollBy(0,box.clientHeight*.65)
    if(keys.includes('ls'))box.scrollBy(0,-box.clientHeight*.65)
  }
  function menu(keys){
    const k=keys[0]
    if(['U','D','L','R'].includes(k))return cycleFighter(k)
    if(k==='lb'||k==='rb'){
      const modes=Array.from(document.querySelectorAll('[data-mode]'))
      const pos=modes.findIndex(b=>b.dataset.mode===mode)
      modes[(pos+(k==='lb'?-1:1)+modes.length)%modes.length].click()
      return
    }
    if(k==='lt'||k==='rt')return cycleArena(k==='lt'?-1:1)
    const id={A:'start',start:'start',Q:'opponent',W:'community',S:'controller',view:'moves',rs:'ranking'}[k]
    if(id)$(id).click()
  }
  function battle(keys,held,previous){
    if(keys.includes('start'))return pause()
    if(keys.includes('view'))return $('sheet').click()
    if(practice){
      const tool=keys.find(k=>['ls','rs','previous','nextMove','resetPos'].includes(k))
      if(tool)trainingTool(({ls:'target',rs:'charge'})[tool]||tool)
    }
    const old=combatKeys(previous)
    for(const key of combatKeys(held))if(!old.includes(key))press(code(key),key)
  }
  function poll(){
    if(suspended||document.hidden||!navigator.getGamepads)return
    let pads
    try{pads=navigator.getGamepads()}catch{pads=[]}
    const previous=reader.previous,device=reader.device
    if(!device&&!Array.prototype.some.call(pads,Boolean))return
    const frame=reader.sample(pads)
    if(!device&&!reader.device)return
    if(frame.lost||!device){
      const wasUsing=!!hints
      const status=$('controller').querySelector('span')
      status.hidden=!reader.device
      status.textContent=reader.device?'Controle':''
      $('controller').classList.toggle('connected',!!reader.device)
      hintMode(frame.layout||null)
      if(frame.lost){
        for(const k of combatKeys(previous))unpress(code(k))
        if(wasUsing&&fight&&!modal){
          notice=true
          pause()
          notice=false
        }
        return
      }
      if(modal==='controls')show('controls')
    }
    // Closing a dialog and resetting a round clear pressed. Restore only
    // continuous inputs, never a fresh attack, jump or sequence tap.
    if(fight&&!modal&&frame.held.size){
      const old=combatKeys(previous)
      for(const key of combatKeys(frame.held)){
        if(['G','D','L','R'].includes(key)&&old.includes(key)&&!pressed.has(code(key)))pressed.set(code(key),key)
      }
    }
    if(!frame.pressed.length&&!frame.released.length)return
    const held=combatKeys(frame.held)
    for(const k of combatKeys(previous))if(!held.includes(k))unpress(code(k))
    if(!frame.pressed.length)return
    hintMode(frame.layout)
    fx.init()
    if(modal||$('workshop').open)return dialogInput(frame.pressed)
    if(!fight)return menu(frame.pressed)
    battle(frame.pressed,frame.held,previous)
  }
  function suspend(){
    suspended=true
    if(hints&&fight&&!modal&&mode!=='online')pause()
  }
  return {poll,format,guide,labels,suspend,resume(){suspended=false},keyboard(){hintMode(null)},
    disconnected:()=>notice,status:()=>({connected:!!reader.device,layout:hints,guard:hints?guardNames(labels()):undefined})}
})()
