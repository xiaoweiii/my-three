varying vec3 ray;
uniform float time;
uniform bool gravity,disk,cold;

float hash(vec2 p){
  vec3 v=fract(p.xyx*.1031);
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}

vec3 backdrop(vec3 d){
  vec2 uv=vec2(atan(d.x,d.z),asin(clamp(d.y,-1.,1.)));
  vec2 p=uv*430.;
  float n=hash(floor(p));
  float star=smoothstep(.965,1.,n)*exp(-18.*dot(fract(p)-.5,fract(p)-.5));
  float dust=noise(uv*5.)*.6+noise(uv*17.)*.32+noise(uv*53.)*.26;
  float cloud=exp(-6.*abs(d.y+.44*d.x+.12)) * pow(dust,3.);
  return vec3(.008,.012,.036)+vec3(.14,.1,.25)*cloud+vec3(.68,.8,1.)*star;
}

// 用半径和旋转角度采样湍流，内圈转速更快。近侧盘半透明，保留背面的次级像。
vec4 plasma(vec3 p,vec3 v){
  float r=length(p);
  float a=atan(p.z,p.x)+time*3.8/pow(r,1.5)+3.*log(r);
  vec2 uv=vec2(r*5.,sin(a)*2.+cos(a*2.));
  float stripes=noise(uv)*.42+noise(uv*3.)*.33+noise(uv*7.)*.25;
  float grain=noise(vec2(r*54.,sin(a*4.)*4.));
  float density=smoothstep(2.95,3.55,r)*(1.-smoothstep(4.,10.4,r));
  float doppler=.96+.48*dot(normalize(vec3(-p.z,0.,p.x)),normalize(v));
  float power=density*pow(stripes+.2*grain+.16,3.)*doppler*3.3;
  vec3 col=mix(vec3(1.,.19,.028),vec3(1.,.68,.24),smoothstep(.0,1.55,power));
  col+=vec3(.08,.23,.65)*smoothstep(1.4,4.,power);
  if(cold) col=col.bgr;
  return vec4(col*power,clamp(.42*density+.48*power,0.,1.));
}
void main(){
  vec3 p=cameraPosition, v=normalize(ray);
  float impact=length(cross(p,v));
  vec3 light=vec3(0.);
  float transmit=1.;
  // 以事件视界半径为单位，用中心加速度近似弯曲光路。靠近黑洞时缩短步长。
  float k=gravity?1.5*impact*impact:0.;
  for(int i=0;i<76;i++){
    float r=length(p);
    if(r<1.){transmit=0.;break;}
    if(dot(p,v)>0. && r>12.) break;
    float dt=.14*r;
    vec3 old=p;
    v-=dt*k*p/pow(r,5.);
    p+=v*dt;
    if(disk && (old.y>0.)!=(p.y>0.)){
      vec3 hit=mix(old,p,old.y/(old.y-p.y));
      if(length(hit)>2.95 && length(hit)<10.4){
        vec4 layer=plasma(hit,v);
        light+=layer.rgb*transmit;
        transmit*=1.-layer.a;
      }
    }
    if(transmit<.01)break;
  }
  float d=abs(impact-(gravity?2.60:1.));
  vec3 glow=cold?vec3(.07,.42,1.):vec3(1.,.38,.06);
  light+=glow*(.88*exp(-d*65.)+.16*exp(-d*6.)+.05*exp(-d*.75));
  vec3 color=backdrop(normalize(v))*transmit+1.-exp(-light);
  gl_FragColor=vec4(pow(max(color,vec3(0.)),vec3(.84)),1.);
}
