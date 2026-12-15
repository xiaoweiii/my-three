varying vec3 world;
uniform float time;
uniform bool dusk;
uniform float wind;
const vec3 sun=vec3(.203,.083,-.9756);
float hash(vec2 p){
  vec3 v=fract(p.xyx*.1031);
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
float fbm(vec2 uv){
  return .54*noise(uv)+.27*noise(uv*2.03)+.13*noise(uv*4.15)+.06*noise(uv*8.31);
}
vec3 sky(vec3 ray){
  float h=max(0.,ray.y),d=distance(sun,ray);
  vec3 horizon=dusk?vec3(.96,.36,.47):vec3(1.,.59,.32);
  vec3 top=dusk?vec3(.07,.04,.23):vec3(.11,.27,.52);
  vec3 c=mix(horizon,top,1.-exp(-h*5.3));
  return c+vec3(1.,.56,.17)*exp(-d*4.2)*.65+vec3(.6,.5,.28)*exp(-d*15.);
}
#ifdef WATER
float wave(vec2 p){
  vec2 q=p*vec2(1.45,4.2);
  float n=fbm(q*.72+vec2(.2,-.74)*time);
  return n+.45*noise(q*2.6+n*4.+time*.4)+.08*noise(q*8.+time);
}
void main(){
  vec3 ray=normalize(world-cameraPosition);
  float dist=length(world-cameraPosition);
  vec2 p=world.xz;
  float eps=.012+.001*dist;
  float a=wave(p);
  vec2 slope=(vec2(wave(p+vec2(eps,0.)),wave(p+vec2(0.,eps)))-a)/eps;
  vec3 n=normalize(vec3(-slope.x*wind*.111,1.,-slope.y*wind*.052));
  vec3 r=reflect(ray,n);
  float fresnel=pow(1.-clamp(dot(-ray,n),0.,1.),3.);
  vec3 water=mix(vec3(.024,.068,.155),sky(r)*.82,.14+.78*fresnel);
  float spec=max(0.,dot(sun,r));
  water+=vec3(1.,.63,.23)*(pow(spec,100.)*.58+pow(spec,870.)*2.6);
  water=mix(water,sky(ray),smoothstep(55.,150.,dist));
  gl_FragColor=vec4(water,1.);
}
#else
void main(){
  vec3 ray=normalize(world-cameraPosition);
  vec3 c=sky(ray);
  vec2 uv=ray.xz/(.08+max(.0,ray.y));
  float clouds=fbm(uv*vec2(1.7,4.)+time*.023);
  c=mix(c,vec3(.78,.37,.42)+vec3(.16,.24,.25)*clouds,smoothstep(.48,.78,clouds)*smoothstep(.0,.24,ray.y)*.61);
  c+=vec3(1.,1.,.76)*(1.-smoothstep(.043,.045,length(ray-sun)));
  float coast=fbm(vec2(atan(ray.x,ray.z)*13.,1.));
  float height=.11*coast-.022-.064*exp(-10.*abs(ray.x-sun.x));
  if(ray.y<height)c=mix(vec3(.34,.24,.38),c,.24+coast*.16);
  gl_FragColor=vec4(c,1.);
}
#endif
