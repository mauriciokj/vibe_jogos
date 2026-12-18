// Google accounts, drafts and tower records. Only a registered sheet enters the shared roster.
const Creator=(()=>{
  let account={},ready,connected=false,run,trial,busy=false
  let updates=Promise.resolve(),loading=true,syncFailed=false,revision=0
  const scope=()=>loading?'Carregando…':!connected?'Neste navegador':syncFailed?'Sem conexão':account.beta?'Torre · Geral':'Torre · Local'
  const box=()=>document.getElementById('workshop')
  const mine=()=>account.mine
  const belongs=id=>id===mine()||account.slots?.some(s=>s.character===id)
  const featured=()=>mine()??account.slots?.find(s=>s.character===player)?.character??account.slots?.find(s=>s.character)?.character
  async function request(op,body,slot=account.slot){
    const headers={}
    if(slot>1&&['catalog','photo','generate','confirm','ratings'].includes(op))headers['X-Briga-Slot']=String(slot)
    const res=await fetch('/api/briga/'+op,body===undefined?{headers}:{
      method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body),keepalive:op==='tower'
    })
    const json=await res.json()
    if(op==='catalog'&&res.ok)return json
    if(json.ticket)account.ticket=json.ticket
    if(Number.isInteger(json.photoRemaining))account.photoRemaining=json.photoRemaining
    if(Number.isInteger(json.remaining)){
      account.remaining=json.remaining
      if($('editBudget'))$('editBudget').textContent=budget()
    }
    if(!res.ok)throw Error(json.error)
    return json
  }
  function numbers(id){
    const n=uses[id]||0,w=wins[id]||0
    $('towerScope').textContent=scope()
    $('towerNumbers').textContent=loading?'—':n+(n===1?' uso':' usos')+' · '+w+(w===1?' vitória':' vitórias')
    $('scoreCard').setAttribute('aria-label','Ver ranking da torre · '+scope()+' · '+$('towerNumbers').textContent)
    $('community').classList.toggle('picked',id>=6&&!belongs(id))
  }
  function stats(values){
    // Each response is a complete snapshot. Fighters with no entries have no SQL row.
    revision++
    loading=syncFailed=false
    wins.fill(0);uses.fill(0)
    for(const row of values){
      uses[row.fighter]=row.uses
      wins[row.fighter]=row.wins
    }
    if(!fight){
      numbers(player)
      if(mode==='tower')preview()
    }
  }
  function makePortrait(f){
    f.photo??=Atelier.render(f,true)
    return '<span class="portrait generated" style="--accent:'+f.color+'"><img alt="" src="'+f.photo+'"></span>'
  }
  function insert(sheet){
    const f=Briga.fromDesign(sheet),v=Atelier.venue(f)
    if(f.id!==roster.length)throw Error('Reabra a seleção para atualizar o elenco.')
    roster.push(f)
    Venues.homes.push(v);Venues.all.push(v)
    wins[f.id]??=0;uses[f.id]??=0
    return f
  }
  async function refresh(background=false,slot=account.slot??1){
    await updates
    const state=await request('catalog',undefined,slot)
    if(background&&(fight||modal||busy||box().open&&!$('rankRows')))return
    connected=true
    account=state
    for(const sheet of state.fighters)if(!roster[sheet.id])insert(sheet)
    stats(state.stats)
    $('createLabel').textContent=state.slots?'Meus lutadores':mine()?'Meu personagem':state.draft?'Minha prévia':'Crie seu personagem'
    drawRoster()
    if(!fight)choose(player,true)
  }
  function submit(event){
    if(!connected){
      save('towerStats',roster.map(f=>({fighter:f.id,uses:uses[f.id],wins:wins[f.id]})))
      return
    }
    const send=()=>request('tower',event)
    const saved=updates.then(send).catch(send)
    // Reconcile optimistic counts with the shared totals after the last queued event.
    const tail=saved.then(rows=>{
      if(updates===tail)stats(rows)
    }).catch(()=>{
      syncFailed=true
      if(!fight)numbers(player)
    })
    updates=tail
  }
  async function beforeTower(){
    if(loading)await ready
    if(!connected&&location.protocol==='https:'){
      try{await refresh()}catch{/* A torre offline fica apenas neste navegador. */}
    }
  }
  function enterTower(id){
    run={run:crypto.randomUUID(),fighter:id,won:new Set()}
    uses[id]++
    submit({run:run.run,fighter:id,ladder:tower(id,wins)})
  }
  function victory(enemy){
    if(!run||run.won.has(enemy))return
    run.won.add(enemy)
    wins[run.fighter]++
    submit({run:run.run,fighter:run.fighter,enemy})
  }
  function close(){
    if(busy)return
    box().close();release()
  }
  function page(title,content,wide=false){
    const el=box()
    el.classList.toggle('wide',wide)
    el.innerHTML='<button class="icon" id="workClose" aria-label="Fechar">'+icon('closeIcon')+'</button>'+
      '<h2 id="workTitle">'+title+'</h2>'+content+'<p role="alert" id="workError"></p>'
    $('workClose').onclick=close
    if(!el.open)el.showModal()
    el.scrollTop=0
  }
  async function wait(button,label,fn){
    if(busy)return
    const caption=button.querySelector('b')||button
    const old=caption.textContent
    const controls=box().querySelectorAll('button:enabled,input:enabled,textarea:enabled,select:enabled')
    busy=true
    for(const control of controls)control.disabled=true
    button.dataset.working='true'
    caption.textContent=label
    $('workError').textContent=''
    box().setAttribute('aria-busy','true')
    try{await fn()}catch(error){
      $('workError').textContent=error.message+(button.id==='generate'&&account.remaining===0?' Você usou todos os envios desta vaga.':'')
      $('workError').scrollIntoView({block:'nearest'})
    }finally{
      busy=false
      for(const control of controls)control.disabled=false
      box().removeAttribute('aria-busy')
      delete button.dataset.working
      caption.textContent=old
      if($('generate')&&account.remaining===0){
        $('generate').disabled=true
        $('generate').textContent='Limite atingido'
      }
    }
  }
  const rememberChoice='<label class="remember"><input type="checkbox" id="rememberLogin" checked>'+
    '<span>Manter conectado neste dispositivo</span></label>'
  function googleButton(link=false,photo=false){
    if(!account.beta&&location.hostname!=='localhost'){
      $('googleLogin').textContent='Abrir criador em localhost'
      $('googleLogin').onclick=()=>location.assign('http://localhost:'+location.port+location.pathname+(photo?'?foto=1':'?v=2.15.0&criar=1'))
      return
    }
    GoogleLogin.prepare().catch(()=>{})
    $('googleLogin').onclick=()=>wait($('googleLogin'),'Aguardando o Google…',async()=>{
      const idToken=await GoogleLogin.signIn()
      await request(link?'link-google':'google',{idToken,remember:$('rememberLogin').checked})
      await refresh(false,1)
      await enterCreator(photo)
    })
  }
  function login(legacy=false,photo=false){
    if(legacy){
      page('Conta local',
        '<p>Entre com o apelido e a senha que usava neste Mac. Depois, vincule seu Google para manter seu lutador e suas edições.</p>'+
        '<form id="loginForm"><label>Apelido da conta<input name="login" autocomplete="username" minlength="3" maxlength="24" required></label>'+
        '<label>Senha<input type="password" autocomplete="current-password" name="password" minlength="8" maxlength="128" required></label>'+
        '<button class="primary" id="join">Entrar na conta local</button></form>'+
        '<button class="ghost" id="switchLogin">Voltar</button>')
      $('switchLogin').onclick=()=>login(false,photo)
      $('loginForm').onsubmit=e=>{
        e.preventDefault()
        const data=Object.fromEntries(new FormData(e.target))
        wait($('join'),'Entrando…',async()=>{
          await request('login',data)
          await refresh(false,1)
          await enterCreator(photo)
        })
      }
      return
    }
    page(photo?'Testar minha foto':'Crie seu personagem',
      (photo?'<p>Entre com a conta do seu lutador. Você pode testar outro visual no treino sem alterar o personagem ou gastar uma edição.</p>':
        '<p>Entre para criar e testar seu lutador. Cada vaga inclui uma geração inicial e três edições.</p>')+
      rememberChoice+'<button id="googleLogin" class="primary">Entrar com Google</button>'+
      (account.beta?'<p class="note">Na beta, a criação com IA é exclusiva para convidados. Você pode jogar e enviar sugestões sem entrar.</p>':location.hostname==='localhost'?
        '<p class="note">Já criou um lutador neste Mac? Acesse sua conta local antes do primeiro login com Google para manter seu progresso.</p>'+
        '<button class="ghost" id="switchLogin">Já tenho conta local</button>':
        '<p class="note">Para entrar com Google, use o endereço local autorizado. O jogo vai abrir no mesmo Mac.</p>'))
    if($('switchLogin'))$('switchLogin').onclick=()=>login(true,photo)
    googleButton(false,photo)
  }
  function linkAccount(photo){
    page('Vincular conta',identityRow()+
      '<p>Vincule seu Google a esta conta para manter o lutador, a prévia e o saldo de edições. Depois, você vai entrar apenas com Google.</p>'+
      rememberChoice+'<button class="primary" id="googleLogin">Vincular Google</button>')
    identity(photo)
    googleButton(true,photo)
  }
  function identity(photo=false){
    if($('allSlots'))$('allSlots').onclick=()=>wait($('allSlots'),'Abrindo…',async()=>{
      await refresh()
      if(account.slots)collection()
      else home()
    })
    $('signout').onclick=()=>wait($('signout'),'Saindo…',async()=>{
      await request('logout',{})
      await refresh()
      login(false,photo)
    })
  }
  function budget(){
    const left=account.remaining
    if(left===4)return '1ª geração + 3 edições'
    if(!account.draft)return left===1?'Último envio':left+' envios restantes'
    return 'Edições restantes · '+left+' de 3'
  }
  const identityRow=(overview=false)=>'<div class="identity">'+
    (account.slots&&!overview?'<button id="allSlots">‹ Meus lutadores · Vaga '+account.slot+'</button>':'<span>'+(account.verified?'Google · ':'Conta local · ')+account.login.replace(/^google:/,'')+'</span>')+
    (overview||mine()||account.beta&&!account.creatorEnabled?'':'<strong id="editBudget" aria-live="polite">'+budget()+'</strong>')+
    '<button id="signout">Sair da conta</button></div>'
  async function enterCreator(photo=false){
    const target=Number(new URLSearchParams(location.search).get('vaga'))
    if(photo&&account.slots?.some(s=>s.number===target)&&target!==account.slot)await refresh(false,target)
    if(!photo&&account.slots)return collection()
    home(false,photo)
  }
  function collection(){
    const slots=account.slots
    const registered=slots.filter(s=>s.character).length
    const first=slots.find(s=>!s.character&&!s.draft)
    page('Meus lutadores',identityRow(true)+
      '<div class="slotIntro"><b>'+registered+' de '+slots.length+' registrados</b>'+
      (first&&canUsePhoto()?'<button id="newPhoto">Criar com foto</button>':'')+'</div>'+
      '<div class="slotGrid">'+slots.map(({number,character,draft})=>{
        const f=roster[character]
        const status=f?'Registrado':draft?'Prévia privada':'Vaga livre'
        const count=uses[character]||0,victories=wins[character]||0
        const info=f?count+(count===1?' uso · ':' usos · ')+victories+(victories===1?' vitória':' vitórias'):draft?'Continuar prévia':'Criar lutador'
        return '<button class="slotCard '+(f?'registered':draft?'unpublished':'empty')+'" data-slot="'+number+'">'+
          (f?makePortrait(f):'<span class="slotIcon" aria-hidden="true">'+(draft?'✎':'＋')+'</span>')+
          '<span><small>0'+number+' · '+status+'</small><b>'+(f?.name||draft||info)+'</b>'+
          (f||draft?'<small>'+info+'</small>':'')+'</span>'+icon('next')+'</button>'
      }).join('')+'</div>'+
      '<p class="note">Cada vaga tem sua própria ficha, quatro análises de foto e três edições após a primeira geração. Só os lutadores registrados aparecem na comunidade.</p>',true)
    identity()
    function selectSlot(button,number,photo=false){
      wait(button,'Abrindo…',async()=>{
        await refresh(false,number)
        home(false,photo)
      })
    }
    for(const b of box().querySelectorAll('[data-slot]'))b.onclick=()=>selectSlot(b,Number(b.dataset.slot))
    if($('newPhoto'))$('newPhoto').onclick=()=>selectSlot($('newPhoto'),first.number,true)
  }
  const fields=[
    ['name','Nome de luta','Ex. Trovão',16],
    ['city','Cidade','Ex. Recife • PE',32],
    ['appearance','Aparência e estilo','Porte, pele, cabelo, roupas, acessórios e jeito de lutar…'],
    ['arena','Cenário','Descreva o lugar, as cores, a luz e o clima da sua arena…'],
    ['simple1','Especial 1','O que acontece, quando começa e como termina?'],
    ['simple2','Especial 2','Como o poder reage ao que o rival faz?'],
    ['bar1','Especial de 1 barra','O que acontece ao gastar quatro acertos?'],
    ['bar2','Especial de 2 barras','Descreva o golpe mais poderoso…']
  ]
  const canUsePhoto=()=>Number.isInteger(account.photoRemaining)
  function tryPhoto(initial){
    const base=roster[mine()]
    PhotoStudio.open({account,initial,page,request,wait,base,back:()=>home(),practice:(f,look)=>startTrial(f,()=>tryPhoto(look))})
  }
  function editPhoto(values,selected){
    const initial=selected&&account.photoStyle?.token===selected.token?{...account.photoStyle,look:selected.look}:null
    PhotoStudio.open({account,initial,page,request,wait,base:TrainingGuests[0],
      back:()=>form(values,selected),apply:r=>form(values,r)})
  }
  function form(values,selected,photo=false){
    const draft=account.draft
    if(selected===undefined&&draft?.photoToken){
      selected={token:draft.photoToken,look:draft.design}
    }
    if(photo&&canUsePhoto())return editPhoto(values,selected)
    page('Crie seu personagem',identityRow()+
      (canUsePhoto()?'<div class="photoInvite">'+(selected?'<img id="selectedLook" alt="">':'')+
        '<div><b>'+(selected?'Visual da foto selecionado':'Criar a partir de uma foto')+'</b><small>'+(selected?'Você ainda escolhe o estilo de luta.':'Opcional · Use o rosto ou o corpo inteiro.')+'</small></div>'+
        '<button id="fromPhoto">'+(selected?'Ajustar visual':account.photoStyle?'Ver visual':'Escolher foto')+'</button>'+
        (selected?'<button id="clearPhoto">Remover</button>':'')+'</div>':'')+
      '<form id="make"><div class="formGrid">'+fields.map(([key,label,hint,max],i)=>
        '<label><span>'+label+(i>3?'<em>'+Briga.commands[i-4]+'</em>':'')+'</span>'+
        (max?'<input maxlength="'+max+'"':'<textarea rows="2" maxlength="480"')+
        ' name="'+key+'" placeholder="'+hint+'" required>'+(max?'':'</textarea>')+'</label>').join('')+'</div>'+
        '<p class="note">O histórico privado de revisão guarda pedidos, bloqueios e resultados por 90 dias. Evite dados pessoais.</p>'+
        '<p class="note">A IA pode criar regras e compartilhá-las na biblioteca após os testes. Cada envio custa uma tentativa, mesmo com correção automática ou recusa. '+
        '<strong>Poder sexual ou escatológico perde a vaga em definitivo.</strong> O lutador só faz o gesto de “não”.</p>'+
        '<button id="generate" class="primary"'+(account.remaining===0?' disabled>Limite atingido':account.draft?'>Gerar alterações':account.beta?'>Gerar com IA':'>Gerar com Codex')+'</button></form>'+
        (account.draft?'<button class="ghost" id="backPreview">Ver prévia anterior</button>':''),true)
    identity()
    if($('fromPhoto')){
      const collect=()=>Object.fromEntries(new FormData($('make')))
      $('fromPhoto').onclick=()=>editPhoto(collect(),selected)
      if(selected){
        $('selectedLook').src=Atelier.render(PhotoStudio.fromLook(TrainingGuests[0],selected),true)
        const field=$('make').elements.appearance
        field.required=false
        field.closest('label').querySelector('span').textContent='Estilo de luta (opcional)'
        field.placeholder='Ex. Capoeira, com uma ginga solta'
        $('clearPhoto').onclick=()=>form(collect(),null)
      }
    }
    if(account.draft){
      for(const [k,v] of Object.entries(account.draft.brief)){
        const field=$('make').elements.namedItem(k)
        field.value=v
        if(account.draft.design[k]?.steps?.some(s=>s.op==='refuse')){
          field.readOnly=true
          field.closest('label').querySelector('span').prepend('🔒 ')
        }
      }
      $('backPreview').onclick=home
    }
    if(values)for(const [k,v] of Object.entries(values))$('make').elements.namedItem(k).value=v
    $('make').onsubmit=e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.target))
      if(selected){
        data.photoToken=selected.token
        const {shape,glasses}=selected.look.details
        data.adjust={shape,glasses}
        data.appearance=data.appearance.trim()||'Estilo de luta livre'
      }
      wait($('generate'),'Criando o lutador e programando os golpes…',async()=>{
        account.draft=await request('generate',{...data,ticket:account.ticket,preview:account.draft?.token})
        if(!account.draft.unchanged)delete account.previous
        $('createLabel').textContent=account.slots?'Meus lutadores':'Minha prévia'
        home()
      })
    }
  }
  function startTrial(f,back=home){
    trial={player,rival,mode,choice:choices.training,back}
    insert({id:f.id,name:f.name,city:f.city,design:f.design})
    player=f.id;mode='training'
    choices.training=Venues.homes[player].id
    close();begin()
  }
  function leaveTrial(){
    if(!trial)return false
    Arena.discard(player)
    roster.pop();Venues.all.pop();Venues.homes.pop()
    choices.training=trial.choice
    player=trial.player;rival=trial.rival;mode=trial.mode
    const back=trial.back
    trial=null
    choose(player,true)
    back()
    return true
  }
  function ratingPanel(f,ref,initial){
    const powers=fields.slice(4)
    page('Avaliar poderes',
      '<div class="ratingIntro">'+makePortrait(f)+'<div><b>Os poderes de '+f.name+' ficaram como você imaginou?</b>'+
      '<p class="note"><strong>1 ★</strong> Nada parecido <strong>5 ★</strong> Como imaginei</p></div></div>'+
      '<form id="powerRatings">'+powers.map(([slot,label],i)=>
        '<div class="ratingRow" data-power="'+slot+'">'+
          '<div id="name-'+slot+'"><small>'+label+'</small><b>'+f.moves[i].name+'</b></div>'+
          '<div class="stars" role="radiogroup" aria-labelledby="name-'+slot+'">'+
            [1,2,3,4,5].map(n=>'<label title="'+n+' de 5"><input type="radio" name="'+slot+'" value="'+n+'" aria-label="'+n+' de 5">'+icon('star')+'</label>').join('')+
          '</div>'+
          '<div class="ratingTools"><button type="button" class="comment" aria-controls="note-'+slot+'" aria-expanded="false">Comentar</button>'+
          '<button type="button" class="clear" aria-label="Limpar nota de '+label+'" title="Limpar nota">'+icon('closeIcon')+'</button></div>'+
          '<textarea hidden rows="2" maxlength="280" id="note-'+slot+'" aria-label="Comentário sobre '+label+'" placeholder="O que funcionou ou faltou? (opcional)"></textarea>'+
        '</div>').join('')+
        '<p class="note">Avalie só o que testou, sem gastar edições. A equipe pode consultar as notas e os comentários por 90 dias.</p>'+
        '<div class="ratingButtons"><button type="button" class="ghost" id="backToFighter">Voltar</button>'+
          '<button class="primary" id="saveRatings" disabled>Salvar notas</button></div></form>',true)
    const form=$('powerRatings'),save=$('saveRatings')
    const changes={}
    for(const row of form.querySelectorAll('.ratingRow')){
      const slot=row.dataset.power,stars=form.elements.namedItem(slot),note=$('note-'+slot)
      const comment=row.querySelector('.comment'),clear=row.querySelector('.clear')
      const prior=initial[slot]
      if(prior){
        stars.value=String(prior.score)
        note.value=prior.note
      }
      function toggleNote(open){
        note.hidden=!open
        comment.setAttribute('aria-expanded',String(open))
        comment.textContent=open?'Recolher':note.value?'Editar':'Comentar'
        comment.setAttribute('aria-label',(open?'Recolher':note.value?'Editar':'Adicionar')+' comentário de '+row.querySelector('b').textContent)
      }
      function sync(){
        const score=Number(stars.value)
        clear.disabled=comment.disabled=!score
        if(!score)toggleNote(false)
        if(score===(prior?.score||0)&&(!score||note.value.trim()===prior.note))delete changes[slot]
        else changes[slot]=score?{score,note:note.value}:null
        save.disabled=!Object.keys(changes).length
      }
      toggleNote(false)
      sync()
      row.oninput=sync
      comment.onclick=()=>{
        toggleNote(note.hidden)
        if(!note.hidden)note.focus()
      }
      clear.onclick=()=>{
        row.querySelector('input:checked').checked=false
        note.value=''
        sync()
        row.querySelector('input').focus()
      }
    }
    $('backToFighter').onclick=()=>home()
    form.onsubmit=event=>{
      event.preventDefault()
      if(!save.disabled)wait(save,'Salvando…',async()=>{
        await request('ratings',{...ref,ratings:changes})
        home(true)
      })
    }
    const first=form.querySelector('.stars')
    ;(first.querySelector(':checked')||first.querySelector('input')).focus({preventScroll:true})
  }
  function home(notesSaved=false,photo=false){
    if(!account.login)return login(false,photo)
    if(!account.verified)return linkAccount(photo)
    const saved=!!mine(),draft=account.draft
    if(account.beta&&((!saved&&!draft&&!account.creatorEnabled)||(photo&&!canUsePhoto()))){
      const switchAccount=account.generationOnline&&!account.creatorEnabled
      page(photo?'Testar minha foto':'Criador de lutadores',identityRow()+
        (switchAccount?
          '<p>Esta conta ainda não tem convite para a beta. Se já criou um lutador, entre com a conta dele para testar sua foto.</p>'+
          rememberChoice+'<button id="googleLogin" class="primary">Trocar conta Google</button>':
          '<p>O criador está temporariamente indisponível.</p>')+
        '<button id="seeDemos" class="ghost">Ver comunidade</button>')
      identity(photo)
      if(switchAccount)googleButton(false,photo)
      $('seeDemos').onclick=community
      return
    }
    if(photo&&canUsePhoto()&&saved)return tryPhoto()
    if(!saved&&(!draft||photo))return form(undefined,undefined,photo)
    const f=saved?roster[mine()]:Briga.fromDesign({id:roster.length,...draft.brief,design:draft.design})
    const scene=Atelier.landscape(Atelier.venue(f))
    const bg=scene.image.toDataURL('image/jpeg',.88)
    scene.dispose()
    const tokens=draft?.usage
    const tag=m=>{
      if(!m.programmed)return ''
      const badge=draft?.mechanics?.[['simple1','simple2','bar1','bar2'][m.index]]
      const title=badge==='nova'?'Mecânica nova':badge==='reutilizada'?'Da biblioteca':
        m.reaction?'Reação':m.steps.some(s=>s.op==='squad')?'Esquadrão':'Programado pela IA'
      return '<span class="scriptTag">'+title+'</span>'
    }
    const usage=tokens?'<p class="note">'+draft.model+' · '+tokens.input+' tokens de entrada · '+tokens.output+' de saída'+(tokens.calls>1?' · '+tokens.calls+' chamadas no mesmo envio':'')+(account.beta?' · Custo estimado de US$ '+(tokens.nanoUSD/1e9).toFixed(6):'. Uso do Codex local.')+'</p>':''
    page(saved?'Meu personagem':'Prévia do lutador',identityRow()+
      (saved&&canUsePhoto()?'<div class="photoInvite"><div><b>Treino privado</b><small>Experimente um visual sem alterar '+f.name+'.</small></div>'+
        '<button id="tryPhoto">Testar minha foto</button></div>':'')+
      '<div class="review"><div id="pose"><img alt="Prévia 3D do lutador" id="heroPic"><span>'+f.design.arena.name+'</span></div>'+
      '<div><div class="reviewHeading"><h3>'+f.name+'</h3><button id="ratePowers">Avaliar poderes</button></div>'+
      (notesSaved===true?'<p class="ratingSaved" role="status">Notas salvas</p>':'')+'<p>'+f.city+' · '+f.style+'</p>'+
      f.moves.map(m=>'<div class="skillRow"><b>'+m.name+tag(m)+'<small>'+(m.detail||types[m.kind]||m.kind)+' · '+(['Livre','1 barra','2 barras'][m.cost])+'</small></b>'+keys(m.command)+'</div>').join('')+'</div></div>'+
      (saved?'<button id="useMine" class="primary">Escolher meu lutador</button>':
        (account.previous?'<button id="compareDraft">'+(draft.repaired?'Ver '+account.previous.design.bar2.name:draft.design.simple1.steps?'Ver prévia antiga':'Ver novos poderes')+'</button>':'')+
        (account.previous&&draft.repaired?'<p class="note">Teste as duas versões sem gastar edições. Ao editar ou registrar, você fica com a versão escolhida.</p>':usage)+'<p class="note">Ao registrar, seu lutador ocupa esta vaga e entra na comunidade. As descrições ficam privadas.</p>'+
        '<div class="reviewButtons"><button class="ghost" id="revise"'+(account.remaining===0?' disabled>Sem edições':'>Editar descrições')+'</button><button class="ghost" id="trialRun">Testar no treino</button>'+ 
        '<button class="primary" id="confirmFighter">Registrar lutador</button></div>'),true)
    identity()
    $('pose').style.backgroundImage='url('+bg+')'
    $('heroPic').src=Atelier.render(f)
    $('ratePowers').onclick=()=>wait($('ratePowers'),'Abrindo…',async()=>{
      const ref=saved?{character:f.id}:{token:draft.token}
      const {ratings}=await request('ratings',ref)
      ratingPanel(f,ref,ratings)
    })
    if(saved){
      $('useMine').onclick=()=>{close();choose(mine())}
      if($('tryPhoto'))$('tryPhoto').onclick=()=>tryPhoto()
    }else{
      if($('compareDraft'))$('compareDraft').onclick=()=>{
        const old=account.draft
        account.draft=account.previous
        account.previous=old
        home()
      }
      $('revise').onclick=()=>form()
      $('trialRun').onclick=()=>startTrial(f)
      $('confirmFighter').onclick=()=>wait($('confirmFighter'),'Registrando…',async()=>{
        const {id}=await request('confirm',{token:draft.token})
        await refresh()
        choices.quick=null;save('arena.quick',null)
        choose(id);box().close()
      })
    }
  }
  function suggestions(){
    if(!connected)return page('Sugestões','<p>Não foi possível conectar ao servidor. Reabra o jogo quando a conexão voltar.</p>')
    page('Sugestões','<p>O que você mudaria no Briga de Rua?</p>'+
      '<form id="suggestForm"><fieldset><legend>Assunto</legend>'+
      [['ideia','Ideia'],['problema','Problema'],['equilibrio','Equilíbrio'],['criador','Criador de lutadores']].map(([key,label],i)=>
        '<label><input type="radio" name="category" value="'+key+'"'+(!i?' checked':'')+'><span>'+label+'</span></label>').join('')+
      '</fieldset><label for="suggestText"><span>Sua mensagem <small id="suggestCount">0 / 900</small></span></label>'+
      '<textarea id="suggestText" name="message" rows="5" maxlength="900" minlength="5" placeholder="Conte sua ideia ou o que aconteceu na partida…" required></textarea>'+
      '<p class="note">Só a equipe lê as mensagens. Elas ficam salvas por 90 dias. Evite incluir dados pessoais.</p>'+
      '<button class="primary" id="sendSuggestion" disabled>Enviar sugestão</button></form>')
    const field=$('suggestText'),send=$('sendSuggestion')
    field.oninput=()=>{
      $('suggestCount').textContent=field.value.length+' / 900'
      send.disabled=field.value.trim().length<5
    }
    $('suggestForm').onsubmit=e=>{
      e.preventDefault()
      const data=Object.fromEntries(new FormData(e.target))
      if(send.disabled)return
      wait(send,'Enviando…',async()=>{
        await request('suggestion',data)
        page('Sugestão enviada','<p role="status">Valeu por ajudar a melhorar o Briga de Rua!</p>'+
          '<button class="primary" id="backFromSuggestion">Voltar ao jogo</button>')
        $('backFromSuggestion').onclick=close
        $('backFromSuggestion').focus()
      })
    }
  }
  function offline(){
    if(location.protocol==='https:')return page('Criador de lutadores','<p>Sem conexão com o servidor. Tente abrir o criador novamente em instantes.</p>')
    page('Crie seu personagem','<p>O criador usa o servidor local do Codex.</p><a class="localLink" href="http://localhost:5191/games/briga-de-rua/?criar=1">Abrir o jogo com o criador</a>')
  }
  function guest(sheet){
    return Briga.fromDesign({...sheet,id:roster.length})
  }
  function community(){
    const others=roster.filter(f=>f.design&&!belongs(f.id))
    const demos=TrainingGuests.map(guest)
    page('Comunidade',(others.length?'<p>Escolha um lutador criado por outro jogador.</p><div id="others">'+
      others.map(f=>'<button data-other="'+f.id+'" class="rival">'+portrait(f.id)+'<div>'+f.name+'<small>'+f.city+' · '+f.style+'</small></div>'+icon('next')+'</button>').join('')+'</div>':
      '')+
      '<h3>Testar no treino</h3><p class="note">Lutadores de demonstração com duas barras cheias. O teste não usa edições nem altera o ranking.</p>'+
      demos.map((f,i)=>'<button data-guest="'+TrainingGuests[i].key+'" class="rival">'+makePortrait(f)+'<div>'+f.name+
        '<small>'+f.city+' · '+f.style+'</small></div><b>Treinar</b></button>').join(''))
    for(const button of box().querySelectorAll('[data-guest]')){
      const sheet=TrainingGuests.find(f=>f.key===button.dataset.guest)
      button.onclick=()=>startTrial(guest(sheet),community)
    }
    for(const b of box().querySelectorAll('[data-other]'))b.onclick=()=>{
      close();choose(Number(b.dataset.other))
    }
  }
  function rankRows(key){
    const other=key==='uses'?'wins':'uses'
    const list=roster.map(f=>({id:f.id,name:f.name,uses:uses[f.id],wins:wins[f.id]}))
      .sort((a,b)=>b[key]-a[key]||b[other]-a[other]||a.name.localeCompare(b.name,'pt-BR'))
    for(const b of box().querySelectorAll('[data-sort]'))b.setAttribute('aria-pressed',b.dataset.sort===key)
    const rows=$('rankRows')
    rows.dataset.order=key
    const selected=document.activeElement?.dataset.rank
    rows.innerHTML='<div class="rankRow rankHead"><span>#</span><span>Lutador</span><span>Usos</span><span>Vitórias</span></div>'+
      list.map((f,i)=>'<button data-rank="'+f.id+'" class="rankRow" aria-pressed="'+(player===f.id)+'"><b>'+(i+1)+'</b><span>'+portrait(f.id)+f.name+'</span><b>'+f.uses+'</b><b>'+f.wins+'</b></button>').join('')
    for(const b of rows.querySelectorAll('[data-rank]'))b.onclick=()=>{close();choose(Number(b.dataset.rank))}
    if(selected)rows.querySelector('[data-rank="'+selected+'"]')?.focus({preventScroll:true})
  }
  function ranking(key='uses'){
    const shared=connected&&account.beta
    const title=shared?'Ranking geral':'Ranking local'
    const detail=shared?'Todos os jogadores, inclusive visitantes':connected?'Somente neste servidor de teste':'Somente neste navegador'
    page(title,'<div id="rankScope">'+icon('tower')+'Torre · '+detail+'</div>'+
      '<div id="sortRank"><button data-sort="uses">Mais usados</button><button data-sort="wins">Mais vitórias</button></div>'+
      '<div id="rankRows"></div>'+
      '<p class="note">Cada entrada na torre conta um uso. Cada duelo vencido em melhor de três conta uma vitória. Treinos e lutas rápidas ficam de fora.</p>')
    for(const b of box().querySelectorAll('[data-sort]'))b.onclick=()=>rankRows(b.dataset.sort)
    rankRows(key)
    rankStatus()
  }
  function rankStatus(){
    if(!box().open||!$('rankRows'))return
    $('workError').textContent=syncFailed?'Não foi possível atualizar o ranking. Os números podem estar desatualizados.':''
  }
  async function openRanking(){
    if(busy||fight||box().open)return
    await ready
    try{await refresh()}catch{syncFailed=connected}
    if(!fight&&!modal&&!box().open)ranking()
  }
  let syncing=false
  async function syncRanking(){
    if(loading||syncing||document.hidden||fight||modal||busy||box().open&&!$('rankRows'))return
    if(!connected&&location.protocol!=='https:')return
    syncing=true
    try{
      await updates
      const version=revision
      const rows=connected?await request('ranking'):null
      if(fight||modal||busy||revision!==version||box().open&&!$('rankRows'))return
      const order=box().open&&$('rankRows')?.dataset.order
      if(!rows||rows.some(row=>!roster[row.fighter])){
        await refresh(true)
        if(order&&box().open&&$('rankRows'))ranking(order)
      }else{
        const changed=rows.some(r=>uses[r.fighter]!==r.uses||wins[r.fighter]!==r.wins)||
          rows.length!==uses.filter(Boolean).length
        if(changed||syncFailed){
          stats(rows)
          if(order)rankRows(order)
        }
      }
    }catch{
      if(connected){
        syncFailed=true
        if(!fight)numbers(player)
      }
    }finally{syncing=false;rankStatus()}
  }
  async function open(view){
    if(busy||fight||box().open)return
    await ready
    if(connected)try{await refresh()}catch{return offline()}
    if(!fight&&!box().open)view()
  }
  function init(){
    ready=refresh().catch(()=>{
      connected=false
      stats(load('towerStats',[]))
    })
    const params=new URLSearchParams(location.search)
    const requested=params.get('treino'),photo=params.get('foto')==='1'
    const sample=TrainingGuests.find(f=>f.key===requested)
    if(sample)ready.then(()=>{
      if(!fight&&!box().open&&!modal)startTrial(guest(sample),community)
    })
    $('createFighter').onclick=()=>open(()=>connected?enterCreator():offline())
    if(!sample&&(photo||params.get('criar')==='1'))ready.then(()=>{
      if(!fight&&!modal&&!box().open)connected?enterCreator(photo).catch(offline):offline()
    })
    $('suggestions').onclick=()=>open(suggestions)
    $('community').onclick=()=>open(community)
    $('scoreCard').onclick=$('ranking').onclick=()=>openRanking()
    const sort=params.get('ranking')
    if(!sample&&!photo&&sort&&!params.has('criar')){
      ready.then(()=>{if(!fight&&!modal&&!box().open)ranking(sort==='vitorias'?'wins':'uses')})
    }
    setInterval(syncRanking,20000)
    document.addEventListener('visibilitychange',syncRanking)
    window.addEventListener('online',syncRanking)
    box().oncancel=e=>{if(busy)e.preventDefault()}
    box().onclose=()=>{
      release()
      if(!box().open&&$('sourceTile'))box().replaceChildren()
    }
  }
  return {init,numbers,refresh,portrait:makePortrait,mine:featured,beforeTower,enterTower,victory,leaveTrial,testing:()=>!!trial,guestTrial:()=>trial?.back===community}
})()
