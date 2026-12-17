// Shared Firebase project, game-specific web key. Keep ID tokens in memory.
const GoogleLogin=(()=>{
  const config={
    "authDomain": "fir-d4471.firebaseapp.com",
    "projectId": "fir-d4471",
    "appId": "1:267430254356:web:cc602574e4aa75fe6f1401"
  }
  async function webKey(){
    const response=await fetch('/api/briga/firebase',{credentials:'omit',cache:'no-store'})
    if(!response.ok)throw Error('Login Google indisponível.')
    return (await response.json()).apiKey
  }
  let loading
  function prepare(){
    if(!loading)loading=Promise.all([
      import('https://www.gstatic.com/firebasejs/12.8.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/12.8.0/firebase-auth.js'),
      webKey()
    ]).then(([app,sdk,apiKey])=>{
      const client=app.initializeApp({...config,apiKey},'briga-de-rua')
      const auth=sdk.initializeAuth(client,{persistence:sdk.inMemoryPersistence,popupRedirectResolver:sdk.browserPopupRedirectResolver})
      const provider=new sdk.GoogleAuthProvider()
      provider.setCustomParameters({prompt:'select_account'})
      return {sdk,auth,provider}
    }).catch(error=>{loading=null;throw error})
    return loading
  }
  async function signIn(){
    try{
      const {sdk,auth,provider}=await prepare()
      const result=await sdk.signInWithPopup(auth,provider)
      try{return await result.user.getIdToken()}finally{await sdk.signOut(auth)}
    }catch(error){
      const messages={
        'auth/popup-closed-by-user':'Login cancelado.',
        'auth/cancelled-popup-request':'Login cancelado.',
        'auth/popup-blocked':'Permita abrir a janela do Google e tente de novo.',
        'auth/unauthorized-domain':'Este endereço ainda não está autorizado para o login Google.',
        'auth/operation-not-allowed':'O login Google ainda não está habilitado neste projeto.'
      }
      throw Error(messages[error.code]||'Não foi possível abrir o login Google. Confira sua conexão e tente de novo.')
    }
  }
  return {prepare,signIn}
})()
