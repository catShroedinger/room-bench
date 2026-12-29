export const plates={pl:{value:null},pe:{value:null},pn:{value:0}};export const got={n:0};const SHEET=`uniform sampler2D pl,pe;uniform float pn;
  vec4 plain(vec3 p,vec3 n){if(pn<.5)return vec4(0.);n=abs(n);vec4 r;vec2 q;float m=256.,k=1.;
   if(p.x>-.75&&p.x<.42&&p.y>.7&&p.y<1.12&&p.z<.2)return vec4(0.);   // за принтером и ноутбуком лежит провод: на чистой стене его нет
   if(p.y<.05&&p.x>-.75&&p.x<1.79&&p.z>.88&&p.z<2.86)return vec4(0.);   // ковёр: с чистой картинки он выходит мыльным
   if(n.z>.9&&p.z>-.004&&(p.z<.004||p.z<.03&&(p.y<.12||abs(p.x)<.76&&p.y>1.12&&p.y<2.14))){r=vec4(1000.,0.,986.,717.);q=vec2((p.x+1.7)/3.85,(2.8-p.y)/2.8);}
   else if(n.y>.9&&p.y>-.004&&p.y<.03){r=vec4(0.,0.,986.,1178.);k=.6;q=vec2((p.x+1.7)/3.85,p.z/4.6);}
   else if(n.y>.9&&abs(p.y-.75)<.004&&p.z<.82){r=vec4(1000.,730.,820.,410.);k=.6;q=vec2((p.x+.8)/1.6,(p.z-.02)/.8);m=512.;}
   else if(n.x>.9&&p.x>1.79&&p.x<1.84&&p.y<.965){r=vec4(1000.,1150.,474.,248.);q=vec2(p.z/1.85,(.97-p.y)/.97);}
   else if(p.x>1.828&&p.x<2.14&&p.y>.968&&p.y<2.42&&p.z>.08&&p.z<1.82){k=.95;float h=(2.416-p.y)/1.444,x=(p.x-1.83)/.302,z=(p.z-.086)/1.728,i=floor((p.y-.96)/.369),t=p.y-.369*i;m=600.;   // нутро шкафа: задняя стенка, бока, полки сверху и снизу
    if(n.x>.9&&p.x>2.129){r=vec4(0.,1408.,1040.,868.);q=vec2(z,h);}
    else if(n.z>.9&&(p.z<.088||p.z>1.812)){m=400.;r=vec4(p.z<1.?1040.:1172.,1408.,122.,578.);q=vec2(x,h);}
    else if(n.y>.9&&(abs(t-.972)<.002||abs(t-1.307)<.004)){k=.6;m=400.;r=vec4(1304.,1408.+132.*i+(t>1.2?528.:0.),692.,122.);q=vec2(z,x);}
    else return vec4(0.);}
   else return vec4(0.);
   if(q.x<-.01||q.y<-.03||q.x>1.01||q.y>1.01)return vec4(0.);float l=log2(max(length(fwidth(p))*m,1.));q=(r.xy+clamp(q*r.zw,vec2(2.),r.zw-2.))/vec2(2048.,2464.);q.y=1.-q.y;
   vec3 c;if(Ev>.5)c=pn>1.5?textureLod(pe,q,l).rgb:textureLod(pl,q,l).rgb*nightAt(p);else c=textureLod(pl,q,l).rgb;return vec4(c,k);}`;export function clean(s){const fix=(a,b)=>{if(s.split(a).length!==2)throw Error("чистые стены: в шейдере комнаты нет "+a);s=s.replace(a,()=>b)};fix("\nvoid main()","\n"+SHEET+"\nvoid main()");fix("float tw=0.,best=0.,fw=0.;","float tw=0.,best=0.,fw=0.,ok=0.,calm=0.;vec4 Z=plain(wp,n);");fix("if(w[i]>tw*.01)","if(w[i]>tw*.06&&(Z.a<.5||w[i]>.0045))");fix("vec2 a=px[i]*.8;","vec2 a=px[i]*(Z.a>.5?2.2:.8);");fix("float k=w[i]*smoothstep(0.,.03,e)","if(Z.a<.5){float k=w[i]*smoothstep(0.,.03,e)");fix("fw+=k;","fw+=k;}");fix("see=mix(see,1.,sm[i]);","see=mix(see,1.,sm[i]);ok=max(ok,see*smoothstep(.0045,.06,w[i])*smoothstep(0.,.006,e));calm=max(calm,sm[i]*smoothstep(.0045,.06,w[i]));");fix(".75*smoothstep(0.,.002,fw)*(1.-smoothstep(0.,.0006,tw)));",".25*smoothstep(0.,.002,fw)*(1.-smoothstep(0.,.0006,tw)));if(Z.a>.5){vec3 s=sum/max(tw,1e-9);float far=length(s-Z.rgb);c=mix(Z.rgb,s,step(1e-8,tw)*smoothstep(0.,.6,ok)*(1.-(1.-calm)*(Z.a>.97?smoothstep(.12,.28,far):Z.a>.9?smoothstep(.09,.2,far):smoothstep(.4,.6,far))));}");return s}
