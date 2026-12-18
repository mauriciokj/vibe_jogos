// File selection stays on this device until the explicit analysis action.
// Re-encode the displayed pixels so the original file and EXIF stay private.
const PhotoStudio=(()=>{
  async function prepare(file){
    if(!file||!/^image\/(jpeg|png|webp|heic|heif|avif)$/.test(file.type)||file.size>16*1024*1024)
      throw Error('Escolha uma foto de até 16 MB em JPG, PNG ou WebP.')
    const img=new Image(),url=URL.createObjectURL(file)
    try{
      img.src=url
      try{await img.decode()}catch{throw Error('Não consegui abrir essa foto. Tente exportar como JPG.')}
      const w=img.naturalWidth,h=img.naturalHeight
      if(Math.min(w,h)<64||Math.max(w,h)>Math.min(w,h)*6)throw Error('Use uma foto maior com a pessoa em destaque.')
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
      for(const size of [864,720,576,464,384]){
        const factor=Math.min(1,size/Math.max(w,h))
        canvas.width=Math.round(w*factor)
        canvas.height=Math.round(h*factor)
        ctx.fillStyle='#ddd';ctx.fillRect(0,0,canvas.width,canvas.height)
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(img,0,0,canvas.width,canvas.height)
        for(const quality of [.86,.74,.6,.46]){
          const data=canvas.toDataURL('image/jpeg',quality)
          if(data.length<=48000&&data.startsWith('data:image/jpeg;base64,'))return data
        }
      }
      throw Error('Não consegui reduzir a foto. Escolha outra com um fundo simples.')
    }finally{URL.revokeObjectURL(url)}
  }
  const names={rosto:'Rosto',meio:'Meio corpo',inteiro:'Corpo inteiro'}
  function open({account,page,request,wait,back,apply,practice,base,initial}){
    let image=null,revision=0,lastRequest='',turn=0,zoom=false,result=structuredClone(initial||account.photoStyle)
    page('Visual por foto',
      '<div class="photoGrid"><div class="photoSource">'+
      '<div class="photoTile" id="sourceTile"><img id="sourcePhoto" hidden alt="Foto selecionada">'+
      '<div id="photoEmpty"><svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3"><rect x="6" y="12" width="52" height="41" rx="5"/><circle cx="21" cy="25" r="5"/><path d="M7 46l16-11 8 7 12-14 14 17"/></svg><strong>Use uma foto da galeria</strong><span>Rosto, meio corpo ou corpo inteiro</span></div>'+
      '<button type="button" id="selectFile">Escolher foto</button><input id="photoFile" hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,image/avif"></div>'+
      '<label><span>Usar como referência</span><select id="framing"><option value="auto">Detectar automaticamente</option><option value="rosto">Só o rosto</option><option value="meio">Até a cintura</option><option value="inteiro">Corpo inteiro</option></select></label>'+
      '<label><span>Ajustes opcionais</span><textarea rows="2" maxlength="480" id="photoNotes" placeholder="Ex. Mantenha os óculos, troque a camisa por uma armadura azul…"></textarea></label>'+
      '<p class="note">Escolha uma foto sua ou com autorização. Ao montar, uma cópia reduzida vai para a OpenAI. A foto não fica salva no jogo. Cada análise concluída conta, mesmo em caso de recusa.</p>'+
      '<button type="button" class="primary" id="analyzePhoto" disabled>Montar visual</button><small id="photoLeft"></small></div>'+
      '<div class="photoResult"><div id="lookTile" class="photoTile"><div id="lookEmpty"><b>3D</b><span>Sua prévia aparece aqui</span></div>'+
      '<img id="photoModel" hidden alt="Lutador em 3D"><strong id="framingResult" hidden></strong></div>'+
      '<div id="lookControls" hidden><button id="rotateLeft" aria-label="Girar para a esquerda">↶</button><button id="zoomPhoto">Ver rosto</button><button id="rotateRight" aria-label="Girar para a direita">↷</button></div>'+
      '<div id="lookAdjust" hidden><label><span>Formato do rosto</span><select id="jawShape"><option value="oval">Oval</option><option value="redondo">Redondo</option><option value="quadrado">Quadrado</option><option value="fino">Fino</option></select></label>'+
      '<label id="lensLabel"><span>Óculos</span><select id="lensShape"><option value="redondo">Redondos</option><option value="retangular">Retangulares</option><option value="escuro">Escuros</option></select></label></div>'+
      '<p class="note" id="lookText" role="status"></p><button class="primary" id="applyPhoto" hidden>'+(apply?'Usar este visual':'Testar no treino')+'</button>'+
      '<button class="ghost" id="cancelPhoto">'+(apply?'Voltar ao formulário':'Voltar ao personagem')+'</button></div></div>',true)
    const tile=$('sourceTile'),file=$('photoFile'),submit=$('analyzePhoto')
    const selection=()=>JSON.stringify([revision,$('framing').value,$('photoNotes').value.trim()])
    const available=()=>{
      const left=account.photoRemaining
      $('photoLeft').textContent=(left===1?'1 análise restante':left+' análises restantes')+' · sem gastar edições'
      submit.disabled=!image||!left||selection()===lastRequest
      $('selectFile').disabled=!left
    }
    function render(){
      if(!result)return
      const fighter=fromLook(base,result)
      $('photoModel').src=Atelier.render(fighter,zoom,turn)
      $('lookEmpty').hidden=true
      for(const id of ['lookControls','photoModel','framingResult','applyPhoto'])$(id).hidden=false
      $('lookAdjust').hidden=false
      $('jawShape').value=result.look.details.shape
      $('lensLabel').hidden=result.look.eyes!=='oculos'
      $('lensShape').value=result.look.details.glasses
      $('framingResult').textContent=names[result.framing]
      $('zoomPhoto').textContent=zoom?'Ver corpo':'Ver rosto'
    }
    function display(previous){
      const cost=result?.usage?.nanoUSD
      $('lookText').textContent=(result?(previous?'Último visual. ':'Visual pronto. '):'')+
        (cost?'Análise · US$ '+(cost/1e9).toFixed(6).replace('.',',')+'. ':'')+
        (apply?'Você define o estilo de luta e os poderes no formulário.':'Teste privado com seus golpes. Seu lutador publicado continua igual.')
      render()
    }
    $('framing').onchange=$('photoNotes').oninput=available
    $('selectFile').onclick=()=>file.click()
    file.onchange=async()=>{
      const next=file.files[0]
      if(!next)return
      const n=++revision
      file.value=''
      image=null
      $('workError').textContent=''
      $('sourcePhoto').hidden=true
      $('sourcePhoto').removeAttribute('src')
      $('photoEmpty').hidden=false
      $('selectFile').textContent='Escolher foto'
      available()
      try{
        const data=await prepare(next)
        if(revision!==n||$('sourceTile')!==tile)return
        image=data
        $('sourcePhoto').src=data
        $('sourcePhoto').hidden=false
        $('photoEmpty').hidden=true
        $('selectFile').textContent='Trocar foto'
        if(result)$('lookText').textContent='Prévia anterior. Clique em “Montar visual” para usar a nova foto.'
        available()
      }catch(error){if($('sourceTile')===tile&&revision===n)$('workError').textContent=error.message}
    }
    submit.onclick=async()=>{
      if(!image||!account.photoRemaining)return
      await wait(submit,'Montando visual…',async()=>{
        const data=await request('photo',{image,framing:$('framing').value,notes:$('photoNotes').value.trim(),ticket:account.ticket})
        lastRequest=selection()
        account.photoStyle=data.photoStyle
        result=structuredClone(data.photoStyle)
        account.photoRemaining=data.photoRemaining
        turn=0;zoom=false
        display(false)
        if(matchMedia('(max-width:650px)').matches)$('lookTile').scrollIntoView({block:'start'})
      })
      if($('sourceTile')===tile)available()
    }
    $('jawShape').onchange=e=>{result.look.details.shape=e.target.value;render()}
    $('lensShape').onchange=e=>{result.look.details.glasses=e.target.value;render()}
    $('rotateLeft').onclick=()=>{turn-=Math.PI/4;render()}
    $('rotateRight').onclick=()=>{turn+=Math.PI/4;render()}
    $('zoomPhoto').onclick=()=>{zoom=!zoom;render()}
    $('cancelPhoto').onclick=back
    $('applyPhoto').onclick=()=>apply?apply(result):practice(fromLook(base,result),result)
    display(true);available()
  }
  function fromLook(base,result){
    return Briga.fromDesign({id:Briga.roster.length,name:base.name,city:base.city,design:{...base.design,...result.look}})
  }
  return {open,prepare,fromLook}
})()
