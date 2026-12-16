/* Shared primitives for the aircraft and the bay. +X is down the runway. */
const Art = (() => {
  const T = THREE, PI = Math.PI, TAU = PI * 2
  const vec = (x,y,z) => new T.Vector3(x,y,z)
  const cache = new Map()
  function material(color) {
    if (color.isMaterial) return color
    if (!cache.has(color)) cache.set(color, new T.MeshPhongMaterial({color, shininess: 18, specular: 0x17141a}))
    return cache.get(color)
  }
  function group(parent,x=0,y=0,z=0) {
    const obj = new T.Group()
    parent.add(obj)
    obj.position.set(x,y,z)
    return obj
  }
  function mesh(parent,geo,color,x=0,y=0,z=0) {
    const obj = new T.Mesh(geo, material(color))
    parent.add(obj)
    obj.position.set(x,y,z)
    obj.castShadow = obj.receiveShadow = true
    return obj
  }
  const cube = new T.BoxGeometry(), sphere = new T.SphereGeometry(1,24,16)
  const box = (o,c,x,y,z,w,h,d) => {
    const b = mesh(o,cube,c,x,y,z)
    b.scale.set(w,h,d)
    return b
  }
  function ball(o,c,x,y,z,w,h=w,d=w) {
    const b = mesh(o,sphere,c,x,y,z)
    b.scale.set(w,h,d)
    return b
  }
  function cylinder(o,c,x,y,z,r,h,top=r,n=24) {
    return mesh(o,new T.CylinderGeometry(top,r,h,n),c,x,y,z)
  }
  function rod(o,c,a,b,r,top=r,n=12) {
    const v = vec(...b).sub(vec(...a))
    const p = vec(...a).addScaledVector(v,0.5)
    const obj = cylinder(o,c,p.x,p.y,p.z,r,v.length(),top,n)
    obj.quaternion.setFromUnitVectors(vec(0,1,0),v.normalize())
    return obj
  }
  function tube(o,c,points,r) {
    const curve = new T.CatmullRomCurve3(points.map(p=>vec(...p)))
    return mesh(o,new T.TubeGeometry(curve,16,r,8),c)
  }
  function torus(o,c,x,y,z,r,t) {
    return mesh(o,new T.TorusGeometry(r,t,10,36),c,x,y,z)
  }
  function texture(w,h,draw) {
    const canvas = document.createElement('canvas')
    canvas.width=w
    canvas.height=h
    draw(canvas.getContext('2d'),w,h)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return map
  }
  function geometry(pos,idx,uv,colors) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos,3))
    if (idx) g.setIndex(idx)
    if (uv) g.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
    if (colors) g.setAttribute('color', new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    return g
  }

  // Bake opaque, untextured parts into a single draw call per moving assembly.
  const painted = new T.MeshPhongMaterial({vertexColors:true, shininess:19,specular:0x181619})
  const matte = new T.MeshLambertMaterial({vertexColors:true})
  function bake(root,shadow=true) {
    const pos=[], normals=[], colors=[], idx=[], parts=[]
    root.updateWorldMatrix(true,true)
    const inv=root.matrixWorld.clone().invert(), m=new T.Matrix4(), nm=new T.Matrix3()
    const p=vec(), normal=vec()
    root.traverse(child=>{
      if (!child.isMesh || child.material.map || child.material.transparent || child.userData.keep) return
      const g=child.geometry, at=g.attributes, color=child.material.color, off=pos.length/3
      m.multiplyMatrices(inv,child.matrixWorld)
      nm.getNormalMatrix(m)
      for(let i=0;i<at.position.count;i++){
        p.fromBufferAttribute(at.position,i).applyMatrix4(m)
        normal.fromBufferAttribute(at.normal,i).applyNormalMatrix(nm)
        pos.push(p.x,p.y,p.z)
        normals.push(normal.x,normal.y,normal.z)
        if(at.color) colors.push(at.color.getX(i),at.color.getY(i),at.color.getZ(i))
        else colors.push(color.r,color.g,color.b)
      }
      if(g.index) for(const i of g.index.array) idx.push(i+off)
      else for(let i=0;i<at.position.count;i++) idx.push(i+off)
      parts.push(child)
    })
    for(const child of parts) child.removeFromParent()
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    geo.setIndex(idx)
    const obj=mesh(root,geo,shadow?painted:matte)
    obj.castShadow=obj.receiveShadow=shadow
    obj.userData.keep=true
    return obj
  }

  function dispose(root) {
    root.traverse(o=>{
      if(!o.isMesh) return
      if(o.geometry!==cube && o.geometry!==sphere) o.geometry.dispose()
      const mat=o.material
      if(mat===painted || mat===matte || cache.has(mat.color?.getHex())) return
      mat.map?.dispose()
      mat.dispose()
    })
    root.removeFromParent()
  }
  return {T,PI,TAU,vec,group,mesh,box,ball,cylinder,rod,tube,torus,texture,geometry,bake,dispose}
})()
