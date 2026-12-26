import * as T from './three.js';
export async function start(host,query){


// ?mode=one (overview only) | naive (distance blend) | vis (blend with visibility from each view) ; ?bake=1 adds baked meshes as base
const Q=new URLSearchParams(query),mode=Q.get('mode')||'vis';
const R=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});host.append(R.domElement);R.setPixelRatio(1);
const S=new T.Scene(),C=new T.PerspectiveCamera(40,1,.1,240);
const b2t=p=>new T.Vector3(p[0],p[2]-7.6,-p[1]);
function cam(pos,target,lens,a){const c=new T.PerspectiveCamera(2*Math.atan(18/(lens*a))*180/Math.PI,a,.3,120);c.position.copy(pos);c.lookAt(target);c.updateMatrixWorld();return c}
const ov=new T.Vector3(-1.27,9.23,9.46),ovDir=new T.Vector3(0,0,-1).applyEuler(new T.Euler(-33*Math.PI/180,-Math.atan2(.98,23.46),0,'YXZ'));
const dp=new T.Vector3(-.918,8.1,4.85),dd=new T.Vector3(0,0,-1).applyEuler(new T.Euler(-61.6*Math.PI/180,0,0,'YXZ'));
const views=[
 {n:'overview',f:'overview.webp',c:cam(ov,ov.clone().add(ovDir),20.5,3584/3008)},
 {n:'board',f:'board.webp',c:cam(b2t([2.75,5.7,9.3]),b2t([5.43,14.9,8.6]),28,1.6)},
 {n:'shelf',f:'shelf.webp',c:cam(b2t([-3.6,8.5,9.6]),b2t([-5.2,19,7.6]),28,1.6)},
 {n:'detail',f:'detail.webp',c:cam(dp,dp.clone().add(dd),25,2688/1944)}];
const N=views.length,buf=await(await fetch('f/'+'room.bin')).arrayBuffer();
const pic=async u=>{const i=new Image();i.src=URL.createObjectURL(await(await fetch(u)).blob());await i.decode();URL.revokeObjectURL(i.src);const t=new T.Texture(i);t.needsUpdate=true;return t};const tl={loadAsync:pic};
await Promise.all(views.map(async v=>{v.t=await tl.loadAsync('f/'+v.f);v.t.colorSpace=T.SRGBColorSpace;v.t.anisotropy=8;v.m=new T.Matrix4().multiplyMatrices(v.c.projectionMatrix,v.c.matrixWorldInverse)}));
let cur=0;const geos=[];
function sec(A,n){const v=new A(buf.slice(cur,cur+n*A.BYTES_PER_ELEMENT));cur+=v.byteLength;return v}
for(let k=0;k<7;k++){const [n,ni]=sec(Uint32Array,2),p=sec(Int16Array,n*3),ix=sec(Uint16Array,ni);for(let i=3;i<p.length;i++)p[i]+=p[i-3];for(let i=1;i<ix.length;i++)ix[i]+=ix[i-1];
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p,x=>x*.001),3));g.setIndex(new T.BufferAttribute(ix,1));geos.push(g)}
{const g=new T.BoxGeometry(.01,13,14);g.translate(12.218,3.4,-15.9);geos.push(g);const h=new T.BoxGeometry(96,70,96);h.translate(0,3,-2);geos.push(h)}
const meshes=geos.map(g=>{const m=new T.Mesh(g);S.add(m);return m});
// depth of the scene from each view
const dm=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false});meshes.forEach(m=>m.material=dm);
for(const v of views){const w=mode==='vis'?1536:4,h=Math.round(w/v.c.aspect);v.rt=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)});if(mode==='vis'){R.setRenderTarget(v.rt);R.render(S,v.c)}}R.setRenderTarget(null);
const U={img:{value:views.map(v=>v.t)},dep:{value:views.map(v=>v.rt.depthTexture)},pm:{value:views.map(v=>v.m)},w:{value:[1,0,0,0]},vp:{value:views.map(v=>v.c.position)}};
const lit=new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,defines:{N,VIS:mode==='vis'?1:0},
vertexShader:`varying vec3 wp;void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
fragmentShader:`varying vec3 wp;uniform sampler2D img[N],dep[N];uniform mat4 pm[N];uniform vec3 vp[N];uniform float w[N];
float lin(float d){float z=d*2.-1.;return 2.*.3*120./(120.3-z*119.7);}
void main(){vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));vec3 sum=vec3(0.),alt=vec3(0.);float tw=0.,ta=0.;
#pragma unroll_loop_start
for(int i=0;i<4;i++){{vec4 q=pm[i]*vec4(wp,1.);vec3 s=q.xyz/q.w*.5+.5;
 float edge=min(min(s.x,1.-s.x),min(s.y,1.-s.y));float in1=q.w>0.?smoothstep(0.,.03,edge):0.;
 float face=abs(dot(n,normalize(vp[i]-wp)));
 vec3 c=texture2D(img[i],clamp(s.xy,0.,1.)).rgb;float g=in1*w[i];
 #if VIS
 float dz=q.w-lin(texture2D(dep[i],s.xy).r);float see=1.-smoothstep(.06,.22,dz*max(face,.15));
 float g2=in1*see*(w[i]+.012)*(.04+face*face);sum+=c*g2;tw+=g2;
 #else
 sum+=c*g;tw+=g;
 #endif
 if(UNROLLED_LOOP_INDEX==0){alt=c;}
}}
#pragma unroll_loop_end
vec3 col=tw>1e-4?sum/tw:alt;gl_FragColor=vec4(col,1.);
#include <colorspace_fragment>
}`});
meshes.forEach(m=>m.material=lit);
const E=k=>k*k*(3-2*k);
const at=v=>({p:v.c.position,q:v.c.quaternion,f:v.n==='overview'?48:v.n==='detail'?50:44});
// path: 0 overview → 1 board → 2 shelf → 3 overview
const path=[0,1,2,0];
function draw(t){t=Math.min(2.9999,Math.max(0,t));const i=Math.floor(t),k=E(t-i),a=at(views[path[i]]),b=at(views[path[i+1]]);
 C.position.lerpVectors(a.p,b.p,k);C.position.y+=Math.sin(Math.PI*k)*(i===1?1:0);C.quaternion.slerpQuaternions(a.q,b.q,k);C.fov=a.f+(b.f-a.f)*k;C.aspect=R.domElement.width/R.domElement.height;C.updateProjectionMatrix();
 const w=[0,0,0,0];if(mode==='one')w[0]=1;else{w[path[i]]+=1-k;w[path[i+1]]+=k}U.w.value=w;R.render(S,C)}
function resize(w=innerWidth,h=innerHeight,d=Math.min(2,devicePixelRatio)){R.setSize(Math.round(w*d),Math.round(h*d),false)}
resize();draw(0);return {R,draw,resize,S};
}
