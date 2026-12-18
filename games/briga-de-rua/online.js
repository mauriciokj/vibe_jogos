// Private rooms, public matchmaking and screen-side prediction. The server
// never needs a player's login, drafts or tower stats to match two fighters.
const Online=(()=>{
  const {ms,protocol,Prediction,mask}=BattleNet
  const validCode=s=>/^[A-HJ-NP-Z2-9]{6}$/.test(s)
  const invite=(new URLSearchParams(location.search).get('sala')||'').toUpperCase()
  let code=validCode(invite)?invite:''
  let socket,pingTimer,side=0,serial,net,phase='',lastBits=0,room=null
  let anchor,received,rtt=null,samples=[],checked=0
  function panel(title,html){
    modal='network'
    pressed.clear()
    drag=null
    dialog.innerHTML=btn('close',icon('closeIcon'),'icon')+'<h2>'+title+'</h2>'+html
    $('close').setAttribute('aria-label','Fechar')
    $('close').onclick=closeDialog
    dialog.setAttribute('aria-label',title)
    if(!dialog.open)dialog.showModal()
    dialog.scrollTop=0
  }
  function privateRoom(){
    panel('Sala privada','<p>Convide alguém para uma melhor de três. Quem cria a sala escolhe a arena.</p>'+
      btn('makeRoom','Criar sala','primary')+
      '<form id="roomForm"><label for="roomCode">Já recebeu um código?</label>'+
      '<div><input id="roomCode" autocomplete="off" autocapitalize="characters" maxlength="6" placeholder="6 letras ou números" required>'+
      btn('joinRoom','Entrar')+'</div><p role="alert" id="roomError"></p></form>')
    $('makeRoom').onclick=()=>enter('create')
    $('roomCode').value=code
    $('roomForm').onsubmit=e=>{
      e.preventDefault()
      const key=$('roomCode').value.trim().toUpperCase()
      if(!validCode(key)){
        $('roomError').textContent='Confira os seis caracteres do convite.'
        return
      }
      enter('join',key)
    }
  }
  function waiting(text,share){
    panel('Duelo on-line','<div class="onlineCard">'+portrait(player)+'<div><b id="matchName"></b><small id="matchVenue"></small></div></div>'+
      '<p id="matchStatus" role="status">'+text+'</p>'+
      (share?'<div id="shareCode">'+room+'</div>'+btn('copyLink','Copiar convite','primary'):'')+
      btn('stopSearch','Cancelar'))
    $('stopSearch').onclick=closeDialog
    $('matchName').textContent=roster[player].name
    $('matchVenue').textContent=share?venue().name+' · Melhor de 3':'Melhor de 3'
    if(share)$('copyLink').onclick=async e=>{
      const button=e.currentTarget
      const link=location.origin+location.pathname+'?sala='+room
      try{
        await navigator.clipboard.writeText(link)
        button.textContent='Convite copiado!'
      }catch{
        if($('matchStatus'))$('matchStatus').textContent=link
      }
    }
  }
  function stop(){
    clearInterval(pingTimer)
    const old=socket
    socket=null
    if(old?.readyState===WebSocket.OPEN)old.send(JSON.stringify({type:'leave'}))
    old?.close()
    phase='';net=null;room=null;side=0;lastBits=0
    $('latency').hidden=true
  }
  function fail(reason){
    const finished=phase==='finished'
    stop()
    if(finished&&$('againOnline')){
      $('againOnline').disabled=true
      $('againOnline').textContent='Sala encerrada'
      $('resultNote').textContent=reason
      return
    }
    if(fight)exit()
    panel('Sala encerrada','<p id="lostRoom" role="alert"></p>'+btn('toMenu','Escolher lutador','primary'))
    $('lostRoom').textContent=reason
    $('toMenu').onclick=closeDialog
  }
  function send(data){
    if(socket?.readyState===WebSocket.OPEN)socket.send(JSON.stringify(data))
  }
  function enter(action,key){
    if(socket||fight)return
    phase='waiting'
    if(code){
      code=''
      const url=new URL(location.href)
      url.searchParams.delete('sala')
      history.replaceState(null,'',url)
      choose(player,true)
    }
    waiting('Conectando…')
    rtt=null;samples=[];received=performance.now()
    const url=(location.protocol==='https:'?'wss://':'ws://')+location.host+'/online'
    let ws
    try{ws=socket=new WebSocket(url)}catch{return fail('Conexão indisponível. Abra o jogo pelo servidor.')}
    ws.onopen=()=>{
      if(ws!==socket)return
      send({type:'enter',protocol,action,code:key,fighter:player,arena:venue().id})
      send({type:'ping',at:performance.now()})
    }
    pingTimer=setInterval(()=>{
      const at=performance.now()
      if(at-received>11000)return fail('O servidor parou de responder.')
      send({type:'ping',at})
    },1250)
    ws.onmessage=e=>{
      if(ws!==socket)return
      received=performance.now()
      try{message(JSON.parse(e.data))}
      catch(err){console.error(err);fail('A partida perdeu a sincronia. Atualize a página.')}
    }
    ws.onclose=()=>{if(ws===socket)fail('Conexão interrompida. Confira sua rede e o endereço do jogo.')}
  }
  async function prepare(m,ws){
    phase='loading'
    if(!fight)waiting('Adversário encontrado! Preparando a arena…')
    if(m.ids.some(id=>!roster[id])||!Venues.all.some(v=>v.id===m.arena))await Creator.refresh()
    if(socket!==ws)return
    if(m.ids.some(id=>!roster[id])||!Venues.all.some(v=>v.id===m.arena))throw Error('Elenco desatualizado')
    // Warm both rigs and their shaders before either client can start a round.
    Arena.preload(m.arena)
    Arena.draw(seconds,player,new Fight(...m.ids,'online'),0,m.arena)
    send({type:'ping',at:performance.now()})
    send({type:'ready'})
  }
  function start(m){
    closeDialog(true)
    checked=lastBits=0
    phase='playing'
    serial=m.serial
    anchor=performance.now()
    net=new Prediction(m,side)
    duel=new Duel('online',...m.ids,m.arena)
    duel.score=m.score
    ladder=[m.ids[1-side]]
    startRound(net.view.fight)
    $('latency').hidden=false
  }
  function finish(m){
    phase=m.winner===null?'between':'finished'
    fight=net.base.fight
    net=null
    duel.score=m.score
    duel.winner=m.winner
    updateScore()
    updateHud()
    if(phase==='between')return
    closeDialog(true)
    modal='result'
    const title=side===m.winner?'Vitória!':'Derrota'
    dialog.innerHTML='<h2>'+title+'</h2><p id="onlineScore"></p><p id="resultNote" role="status">Duelo on-line · Melhor de 3</p>'+
      btn('againOnline','Revanche','primary')+btn('exit','Escolher lutador')
    dialog.setAttribute('aria-label',title)
    $('onlineScore').textContent=roster[fight.players[0].id].name+'  '+m.score.join(' × ')+'  '+roster[fight.players[1].id].name
    $('againOnline').onclick=()=>{
      $('againOnline').disabled=true
      $('resultNote').textContent='Aguardando a resposta do rival…'
      send({type:'again'})
    }
    $('exit').onclick=exit
    dialog.showModal()
  }
  function message(m){
    if(m.type==='closed')return fail(m.reason)
    if(m.type==='pong'){
      samples.push(performance.now()-m.at)
      if(samples.length>5)samples.shift()
      rtt=samples.slice().sort((a,b)=>a-b)[Math.floor(samples.length/2)]
      return
    }
    if(m.type==='joined'){
      side=m.side
      room=m.code
      if(!side)waiting(room?'Envie o convite ou compartilhe o código.':'Procurando outro jogador…',!!room)
      return
    }
    if(m.type==='prepare'){
      const ws=socket
      prepare(m,ws).catch(()=>{if(ws===socket)fail('Reabra o jogo para atualizar os lutadores.')})
      return
    }
    if(m.type==='round')return start(m)
    if(m.type==='offered'){$('resultNote').textContent='O rival pediu revanche!';return}
    if(!net)return
    if(m.type==='input'){
      net.confirm(m.frame-1,event)
      return net.receive(m)
    }
    if(m.type!=='tick'&&m.type!=='result')return
    // Smooth arrival jitter so a single delayed packet doesn't stop a jump.
    const sample=performance.now()-m.frame*ms
    anchor=Math.abs(sample-anchor)>100?sample:anchor+(sample-anchor)*.12
    net.confirm(m.frame,event)
    if(m.check){
      if(net.base.signature()!==m.check)return fail('A partida perdeu a sincronia. Atualize a página.')
      checked++
    }
    if(m.type==='result')finish(m)
  }
  // Show the local command at the next render. Estimate the frame at which
  // it will reach the server using both legs of the latest round-trip samples.
  function frame(){
    return Math.floor((performance.now()-anchor+Math.min(240,rtt||0))/ms)
  }
  function input(key=''){
    if(!net||phase!=='playing')return
    const bits=mask(active)
    if(!key&&bits===lastBits)return
    lastBits=bits
    const {seq}=net.local(bits,key,frame()+1)
    send({type:'input',serial,seq,bits,key})
  }
  function draw(){
    if(!net)return
    input()
    fight=net.predict(frame())
    const stale=performance.now()-received>550
    $('latency').classList.toggle('slow',stale||rtt>120)
    setText('latency',stale?'Rede instável':rtt===null?'On-line':Math.round(rtt)+' ms')
  }
  function status(){
    return {phase,side,room,rtt,checked,confirmed:net?.base.frame,predicted:net?.view.frame,
      pending:net?.pending.length,rollbacks:net?.rollbacks,signature:net?.base.signature()}
  }
  return {draw,input,stop,privateRoom,status,begin:()=>code?enter('join',code):enter('search'),
    get code(){return code},get side(){return side}}
})()
