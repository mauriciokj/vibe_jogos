const {readFileSync}=require('node:fs')
const {resolve}=require('node:path')
const vm=require('node:vm')

// Load the same rig as the browser. Pose checks need no canvas or WebGL.
const context=vm.createContext({})
for(const file of ['../river-raid-3d/vendor/three.min.js','primitives.js','programs.js','powers.js','combat.js','atelier.js','fighters.js']){
  vm.runInContext(readFileSync(resolve(__dirname,'..',file),'utf8'),context,{filename:file})
}
module.exports=vm.runInContext('({Fighters,Briga,THREE,Atelier})',context)
