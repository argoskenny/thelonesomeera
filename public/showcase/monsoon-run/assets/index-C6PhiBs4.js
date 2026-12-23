(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const r of i)if(r.type==="childList")for(const o of r.addedNodes)o.tagName==="LINK"&&o.rel==="modulepreload"&&n(o)}).observe(document,{childList:!0,subtree:!0});function t(i){const r={};return i.integrity&&(r.integrity=i.integrity),i.referrerPolicy&&(r.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?r.credentials="include":i.crossOrigin==="anonymous"?r.credentials="omit":r.credentials="same-origin",r}function n(i){if(i.ep)return;i.ep=!0;const r=t(i);fetch(i.href,r)}})();const Zc="180",Ff=0,kl=1,Of=2,Qc=1,Bf=2,di=3,yi=0,nn=1,_t=2,Fi=0,is=1,Vl=2,Hl=3,Gl=4,zf=5,es=100,kf=101,Vf=102,Hf=103,Gf=104,Wf=200,Xf=201,qf=202,Yf=203,Za=204,Qa=205,Kf=206,jf=207,$f=208,Jf=209,Zf=210,Qf=211,ed=212,td=213,nd=214,ec=0,tc=1,nc=2,Us=3,ic=4,sc=5,rc=6,oc=7,el=0,id=1,sd=2,Oi=0,rd=1,od=2,ad=3,Ah=4,cd=5,ld=6,ud=7,Wl="attached",hd="detached",Rh=300,Ns=301,Fs=302,Oo=303,ac=304,Xo=306,_n=1e3,Zn=1001,Bo=1002,sn=1003,Ch=1004,dr=1005,Rt=1006,To=1007,Pn=1008,ti=1009,Ph=1010,Lh=1011,Tr=1012,tl=1013,zi=1014,an=1015,Vn=1016,nl=1017,il=1018,wr=1020,Ih=35902,Dh=35899,Uh=1021,Nh=1022,cn=1023,Ar=1026,Rr=1027,qo=1028,sl=1029,Fh=1030,rl=1031,ol=1033,wo=33776,Ao=33777,Ro=33778,Co=33779,cc=35840,lc=35841,uc=35842,hc=35843,fc=36196,dc=37492,pc=37496,mc=37808,gc=37809,_c=37810,vc=37811,xc=37812,yc=37813,Mc=37814,Sc=37815,bc=37816,Ec=37817,Tc=37818,wc=37819,Ac=37820,Rc=37821,Cc=36492,Pc=36494,Lc=36495,Ic=36283,Dc=36284,Uc=36285,Nc=36286,Cr=2300,Pr=2301,ea=2302,Xl=2400,ql=2401,Yl=2402,fd=2500,dd=0,Oh=1,Fc=2,pd=3200,Oc=3201,al=0,md=1,pi="",Mt="srgb",Kt="srgb-linear",zo="linear",lt="srgb",as=7680,Kl=519,gd=512,_d=513,vd=514,Bh=515,xd=516,yd=517,Md=518,Sd=519,Bc=35044,Ps=35048,jl="300 es",Qn=2e3,ko=2001;class Gs{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){const n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){const n=this._listeners;if(n===void 0)return;const i=n[e];if(i!==void 0){const r=i.indexOf(t);r!==-1&&i.splice(r,1)}}dispatchEvent(e){const t=this._listeners;if(t===void 0)return;const n=t[e.type];if(n!==void 0){e.target=this;const i=n.slice(0);for(let r=0,o=i.length;r<o;r++)i[r].call(this,e);e.target=null}}}const Wt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let $l=1234567;const xr=Math.PI/180,Os=180/Math.PI;function Hn(){const s=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Wt[s&255]+Wt[s>>8&255]+Wt[s>>16&255]+Wt[s>>24&255]+"-"+Wt[e&255]+Wt[e>>8&255]+"-"+Wt[e>>16&15|64]+Wt[e>>24&255]+"-"+Wt[t&63|128]+Wt[t>>8&255]+"-"+Wt[t>>16&255]+Wt[t>>24&255]+Wt[n&255]+Wt[n>>8&255]+Wt[n>>16&255]+Wt[n>>24&255]).toLowerCase()}function je(s,e,t){return Math.max(e,Math.min(t,s))}function cl(s,e){return(s%e+e)%e}function bd(s,e,t,n,i){return n+(s-e)*(i-n)/(t-e)}function Ed(s,e,t){return s!==e?(t-s)/(e-s):0}function yr(s,e,t){return(1-t)*s+t*e}function Td(s,e,t,n){return yr(s,e,1-Math.exp(-t*n))}function wd(s,e=1){return e-Math.abs(cl(s,e*2)-e)}function Ad(s,e,t){return s<=e?0:s>=t?1:(s=(s-e)/(t-e),s*s*(3-2*s))}function Rd(s,e,t){return s<=e?0:s>=t?1:(s=(s-e)/(t-e),s*s*s*(s*(s*6-15)+10))}function Cd(s,e){return s+Math.floor(Math.random()*(e-s+1))}function Pd(s,e){return s+Math.random()*(e-s)}function Ld(s){return s*(.5-Math.random())}function Id(s){s!==void 0&&($l=s);let e=$l+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function Dd(s){return s*xr}function Ud(s){return s*Os}function Nd(s){return(s&s-1)===0&&s!==0}function Fd(s){return Math.pow(2,Math.ceil(Math.log(s)/Math.LN2))}function Od(s){return Math.pow(2,Math.floor(Math.log(s)/Math.LN2))}function Bd(s,e,t,n,i){const r=Math.cos,o=Math.sin,a=r(t/2),l=o(t/2),c=r((e+n)/2),u=o((e+n)/2),p=r((e-n)/2),d=o((e-n)/2),h=r((n-e)/2),m=o((n-e)/2);switch(i){case"XYX":s.set(a*u,l*p,l*d,a*c);break;case"YZY":s.set(l*d,a*u,l*p,a*c);break;case"ZXZ":s.set(l*p,l*d,a*u,a*c);break;case"XZX":s.set(a*u,l*m,l*h,a*c);break;case"YXY":s.set(l*h,a*u,l*m,a*c);break;case"ZYZ":s.set(l*m,l*h,a*u,a*c);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+i)}}function zn(s,e){switch(e.constructor){case Float32Array:return s;case Uint32Array:return s/4294967295;case Uint16Array:return s/65535;case Uint8Array:return s/255;case Int32Array:return Math.max(s/2147483647,-1);case Int16Array:return Math.max(s/32767,-1);case Int8Array:return Math.max(s/127,-1);default:throw new Error("Invalid component type.")}}function ot(s,e){switch(e.constructor){case Float32Array:return s;case Uint32Array:return Math.round(s*4294967295);case Uint16Array:return Math.round(s*65535);case Uint8Array:return Math.round(s*255);case Int32Array:return Math.round(s*2147483647);case Int16Array:return Math.round(s*32767);case Int8Array:return Math.round(s*127);default:throw new Error("Invalid component type.")}}const zd={DEG2RAD:xr,RAD2DEG:Os,generateUUID:Hn,clamp:je,euclideanModulo:cl,mapLinear:bd,inverseLerp:Ed,lerp:yr,damp:Td,pingpong:wd,smoothstep:Ad,smootherstep:Rd,randInt:Cd,randFloat:Pd,randFloatSpread:Ld,seededRandom:Id,degToRad:Dd,radToDeg:Ud,isPowerOfTwo:Nd,ceilPowerOfTwo:Fd,floorPowerOfTwo:Od,setQuaternionFromProperEuler:Bd,normalize:ot,denormalize:zn};class Pe{constructor(e=0,t=0){Pe.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=je(this.x,e.x,t.x),this.y=je(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=je(this.x,e,t),this.y=je(this.y,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(je(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(je(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),i=Math.sin(t),r=this.x-e.x,o=this.y-e.y;return this.x=r*n-o*i+e.x,this.y=r*i+o*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class Dn{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,r,o,a){let l=n[i+0],c=n[i+1],u=n[i+2],p=n[i+3];const d=r[o+0],h=r[o+1],m=r[o+2],_=r[o+3];if(a===0){e[t+0]=l,e[t+1]=c,e[t+2]=u,e[t+3]=p;return}if(a===1){e[t+0]=d,e[t+1]=h,e[t+2]=m,e[t+3]=_;return}if(p!==_||l!==d||c!==h||u!==m){let g=1-a;const f=l*d+c*h+u*m+p*_,v=f>=0?1:-1,S=1-f*f;if(S>Number.EPSILON){const A=Math.sqrt(S),P=Math.atan2(A,f*v);g=Math.sin(g*P)/A,a=Math.sin(a*P)/A}const b=a*v;if(l=l*g+d*b,c=c*g+h*b,u=u*g+m*b,p=p*g+_*b,g===1-a){const A=1/Math.sqrt(l*l+c*c+u*u+p*p);l*=A,c*=A,u*=A,p*=A}}e[t]=l,e[t+1]=c,e[t+2]=u,e[t+3]=p}static multiplyQuaternionsFlat(e,t,n,i,r,o){const a=n[i],l=n[i+1],c=n[i+2],u=n[i+3],p=r[o],d=r[o+1],h=r[o+2],m=r[o+3];return e[t]=a*m+u*p+l*h-c*d,e[t+1]=l*m+u*d+c*p-a*h,e[t+2]=c*m+u*h+a*d-l*p,e[t+3]=u*m-a*p-l*d-c*h,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,i=e._y,r=e._z,o=e._order,a=Math.cos,l=Math.sin,c=a(n/2),u=a(i/2),p=a(r/2),d=l(n/2),h=l(i/2),m=l(r/2);switch(o){case"XYZ":this._x=d*u*p+c*h*m,this._y=c*h*p-d*u*m,this._z=c*u*m+d*h*p,this._w=c*u*p-d*h*m;break;case"YXZ":this._x=d*u*p+c*h*m,this._y=c*h*p-d*u*m,this._z=c*u*m-d*h*p,this._w=c*u*p+d*h*m;break;case"ZXY":this._x=d*u*p-c*h*m,this._y=c*h*p+d*u*m,this._z=c*u*m+d*h*p,this._w=c*u*p-d*h*m;break;case"ZYX":this._x=d*u*p-c*h*m,this._y=c*h*p+d*u*m,this._z=c*u*m-d*h*p,this._w=c*u*p+d*h*m;break;case"YZX":this._x=d*u*p+c*h*m,this._y=c*h*p+d*u*m,this._z=c*u*m-d*h*p,this._w=c*u*p-d*h*m;break;case"XZY":this._x=d*u*p-c*h*m,this._y=c*h*p-d*u*m,this._z=c*u*m+d*h*p,this._w=c*u*p+d*h*m;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],i=t[4],r=t[8],o=t[1],a=t[5],l=t[9],c=t[2],u=t[6],p=t[10],d=n+a+p;if(d>0){const h=.5/Math.sqrt(d+1);this._w=.25/h,this._x=(u-l)*h,this._y=(r-c)*h,this._z=(o-i)*h}else if(n>a&&n>p){const h=2*Math.sqrt(1+n-a-p);this._w=(u-l)/h,this._x=.25*h,this._y=(i+o)/h,this._z=(r+c)/h}else if(a>p){const h=2*Math.sqrt(1+a-n-p);this._w=(r-c)/h,this._x=(i+o)/h,this._y=.25*h,this._z=(l+u)/h}else{const h=2*Math.sqrt(1+p-n-a);this._w=(o-i)/h,this._x=(r+c)/h,this._y=(l+u)/h,this._z=.25*h}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(je(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,i=e._y,r=e._z,o=e._w,a=t._x,l=t._y,c=t._z,u=t._w;return this._x=n*u+o*a+i*c-r*l,this._y=i*u+o*l+r*a-n*c,this._z=r*u+o*c+n*l-i*a,this._w=o*u-n*a-i*l-r*c,this._onChangeCallback(),this}slerp(e,t){if(t===0)return this;if(t===1)return this.copy(e);const n=this._x,i=this._y,r=this._z,o=this._w;let a=o*e._w+n*e._x+i*e._y+r*e._z;if(a<0?(this._w=-e._w,this._x=-e._x,this._y=-e._y,this._z=-e._z,a=-a):this.copy(e),a>=1)return this._w=o,this._x=n,this._y=i,this._z=r,this;const l=1-a*a;if(l<=Number.EPSILON){const h=1-t;return this._w=h*o+t*this._w,this._x=h*n+t*this._x,this._y=h*i+t*this._y,this._z=h*r+t*this._z,this.normalize(),this}const c=Math.sqrt(l),u=Math.atan2(c,a),p=Math.sin((1-t)*u)/c,d=Math.sin(t*u)/c;return this._w=o*p+this._w*d,this._x=n*p+this._x*d,this._y=i*p+this._y*d,this._z=r*p+this._z*d,this._onChangeCallback(),this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),r*Math.sin(t),r*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class G{constructor(e=0,t=0,n=0){G.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(Jl.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(Jl.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6]*i,this.y=r[1]*t+r[4]*n+r[7]*i,this.z=r[2]*t+r[5]*n+r[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,r=e.elements,o=1/(r[3]*t+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*t+r[4]*n+r[8]*i+r[12])*o,this.y=(r[1]*t+r[5]*n+r[9]*i+r[13])*o,this.z=(r[2]*t+r[6]*n+r[10]*i+r[14])*o,this}applyQuaternion(e){const t=this.x,n=this.y,i=this.z,r=e.x,o=e.y,a=e.z,l=e.w,c=2*(o*i-a*n),u=2*(a*t-r*i),p=2*(r*n-o*t);return this.x=t+l*c+o*p-a*u,this.y=n+l*u+a*c-r*p,this.z=i+l*p+r*u-o*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,i=this.z,r=e.elements;return this.x=r[0]*t+r[4]*n+r[8]*i,this.y=r[1]*t+r[5]*n+r[9]*i,this.z=r[2]*t+r[6]*n+r[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=je(this.x,e.x,t.x),this.y=je(this.y,e.y,t.y),this.z=je(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=je(this.x,e,t),this.y=je(this.y,e,t),this.z=je(this.z,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(je(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,i=e.y,r=e.z,o=t.x,a=t.y,l=t.z;return this.x=i*l-r*a,this.y=r*o-n*l,this.z=n*a-i*o,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ta.copy(this).projectOnVector(e),this.sub(ta)}reflect(e){return this.sub(ta.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(je(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const ta=new G,Jl=new Dn;class Ye{constructor(e,t,n,i,r,o,a,l,c){Ye.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,a,l,c)}set(e,t,n,i,r,o,a,l,c){const u=this.elements;return u[0]=e,u[1]=i,u[2]=a,u[3]=t,u[4]=r,u[5]=l,u[6]=n,u[7]=o,u[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,r=this.elements,o=n[0],a=n[3],l=n[6],c=n[1],u=n[4],p=n[7],d=n[2],h=n[5],m=n[8],_=i[0],g=i[3],f=i[6],v=i[1],S=i[4],b=i[7],A=i[2],P=i[5],L=i[8];return r[0]=o*_+a*v+l*A,r[3]=o*g+a*S+l*P,r[6]=o*f+a*b+l*L,r[1]=c*_+u*v+p*A,r[4]=c*g+u*S+p*P,r[7]=c*f+u*b+p*L,r[2]=d*_+h*v+m*A,r[5]=d*g+h*S+m*P,r[8]=d*f+h*b+m*L,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],u=e[8];return t*o*u-t*a*c-n*r*u+n*a*l+i*r*c-i*o*l}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],u=e[8],p=u*o-a*c,d=a*l-u*r,h=c*r-o*l,m=t*p+n*d+i*h;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/m;return e[0]=p*_,e[1]=(i*c-u*n)*_,e[2]=(a*n-i*o)*_,e[3]=d*_,e[4]=(u*t-i*l)*_,e[5]=(i*r-a*t)*_,e[6]=h*_,e[7]=(n*l-c*t)*_,e[8]=(o*t-n*r)*_,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,r,o,a){const l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*o+c*a)+o+e,-i*c,i*l,-i*(-c*o+l*a)+a+t,0,0,1),this}scale(e,t){return this.premultiply(na.makeScale(e,t)),this}rotate(e){return this.premultiply(na.makeRotation(-e)),this}translate(e,t){return this.premultiply(na.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const na=new Ye;function zh(s){for(let e=s.length-1;e>=0;--e)if(s[e]>=65535)return!0;return!1}function Lr(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}function kd(){const s=Lr("canvas");return s.style.display="block",s}const Zl={};function Ir(s){s in Zl||(Zl[s]=!0,console.warn(s))}function Vd(s,e,t){return new Promise(function(n,i){function r(){switch(s.clientWaitSync(e,s.SYNC_FLUSH_COMMANDS_BIT,0)){case s.WAIT_FAILED:i();break;case s.TIMEOUT_EXPIRED:setTimeout(r,t);break;default:n()}}setTimeout(r,t)})}const Ql=new Ye().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),eu=new Ye().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Hd(){const s={enabled:!0,workingColorSpace:Kt,spaces:{},convert:function(i,r,o){return this.enabled===!1||r===o||!r||!o||(this.spaces[r].transfer===lt&&(i.r=xi(i.r),i.g=xi(i.g),i.b=xi(i.b)),this.spaces[r].primaries!==this.spaces[o].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[o].fromXYZ)),this.spaces[o].transfer===lt&&(i.r=Ls(i.r),i.g=Ls(i.g),i.b=Ls(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===pi?zo:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,o){return i.copy(this.spaces[r].toXYZ).multiply(this.spaces[o].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(i,r){return Ir("THREE.ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),s.workingToColorSpace(i,r)},toWorkingColorSpace:function(i,r){return Ir("THREE.ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),s.colorSpaceToWorking(i,r)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Kt]:{primaries:e,whitePoint:n,transfer:zo,toXYZ:Ql,fromXYZ:eu,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Mt},outputColorSpaceConfig:{drawingBufferColorSpace:Mt}},[Mt]:{primaries:e,whitePoint:n,transfer:lt,toXYZ:Ql,fromXYZ:eu,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Mt}}}),s}const et=Hd();function xi(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Ls(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}let cs;class Gd{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{cs===void 0&&(cs=Lr("canvas")),cs.width=e.width,cs.height=e.height;const i=cs.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),n=cs}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=Lr("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const i=n.getImageData(0,0,e.width,e.height),r=i.data;for(let o=0;o<r.length;o++)r[o]=xi(r[o]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(xi(t[n]/255)*255):t[n]=xi(t[n]);return{data:t,width:e.width,height:e.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let Wd=0;class ll{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:Wd++}),this.uuid=Hn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){const t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):t instanceof VideoFrame?e.set(t.displayHeight,t.displayWidth,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let o=0,a=i.length;o<a;o++)i[o].isDataTexture?r.push(ia(i[o].image)):r.push(ia(i[o]))}else r=ia(i);n.url=r}return t||(e.images[this.uuid]=n),n}}function ia(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Gd.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}let Xd=0;const sa=new G;class Nt extends Gs{constructor(e=Nt.DEFAULT_IMAGE,t=Nt.DEFAULT_MAPPING,n=Zn,i=Zn,r=Rt,o=Pn,a=cn,l=ti,c=Nt.DEFAULT_ANISOTROPY,u=pi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Xd++}),this.uuid=Hn(),this.name="",this.source=new ll(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=o,this.anisotropy=c,this.format=a,this.internalFormat=null,this.type=l,this.offset=new Pe(0,0),this.repeat=new Pe(1,1),this.center=new Pe(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ye,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(sa).x}get height(){return this.source.getSize(sa).y}get depth(){return this.source.getSize(sa).z}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(const t in e){const n=e[t];if(n===void 0){console.warn(`THREE.Texture.setValues(): parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){console.warn(`THREE.Texture.setValues(): property '${t}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==Rh)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case _n:e.x=e.x-Math.floor(e.x);break;case Zn:e.x=e.x<0?0:1;break;case Bo:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case _n:e.y=e.y-Math.floor(e.y);break;case Zn:e.y=e.y<0?0:1;break;case Bo:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}Nt.DEFAULT_IMAGE=null;Nt.DEFAULT_MAPPING=Rh;Nt.DEFAULT_ANISOTROPY=1;class Ze{constructor(e=0,t=0,n=0,i=1){Ze.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,r=this.w,o=e.elements;return this.x=o[0]*t+o[4]*n+o[8]*i+o[12]*r,this.y=o[1]*t+o[5]*n+o[9]*i+o[13]*r,this.z=o[2]*t+o[6]*n+o[10]*i+o[14]*r,this.w=o[3]*t+o[7]*n+o[11]*i+o[15]*r,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,r;const l=e.elements,c=l[0],u=l[4],p=l[8],d=l[1],h=l[5],m=l[9],_=l[2],g=l[6],f=l[10];if(Math.abs(u-d)<.01&&Math.abs(p-_)<.01&&Math.abs(m-g)<.01){if(Math.abs(u+d)<.1&&Math.abs(p+_)<.1&&Math.abs(m+g)<.1&&Math.abs(c+h+f-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const S=(c+1)/2,b=(h+1)/2,A=(f+1)/2,P=(u+d)/4,L=(p+_)/4,C=(m+g)/4;return S>b&&S>A?S<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(S),i=P/n,r=L/n):b>A?b<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(b),n=P/i,r=C/i):A<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(A),n=L/r,i=C/r),this.set(n,i,r,t),this}let v=Math.sqrt((g-m)*(g-m)+(p-_)*(p-_)+(d-u)*(d-u));return Math.abs(v)<.001&&(v=1),this.x=(g-m)/v,this.y=(p-_)/v,this.z=(d-u)/v,this.w=Math.acos((c+h+f-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=je(this.x,e.x,t.x),this.y=je(this.y,e.y,t.y),this.z=je(this.z,e.z,t.z),this.w=je(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=je(this.x,e,t),this.y=je(this.y,e,t),this.z=je(this.z,e,t),this.w=je(this.w,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(je(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class qd extends Gs{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Rt,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new Ze(0,0,e,t),this.scissorTest=!1,this.viewport=new Ze(0,0,e,t);const i={width:e,height:t,depth:n.depth},r=new Nt(i);this.textures=[];const o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0,this.textures[a].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(e={}){const t={minFilter:Rt,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let i=0,r=this.textures.length;i<r;i++)this.textures[i].image.width=e,this.textures[i].image.height=t,this.textures[i].image.depth=n,this.textures[i].isArrayTexture=this.textures[i].image.depth>1;this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;const i=Object.assign({},e.textures[t].image);this.textures[t].source=new ll(i)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class ki extends qd{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class kh extends Nt{constructor(e=null,t=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=sn,this.minFilter=sn,this.wrapR=Zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class Vh extends Nt{constructor(e=null,t=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=sn,this.minFilter=sn,this.wrapR=Zn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class Mi{constructor(e=new G(1/0,1/0,1/0),t=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(Un.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(Un.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=Un.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const r=n.getAttribute("position");if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)e.isMesh===!0?e.getVertexPosition(o,Un):Un.fromBufferAttribute(r,o),Un.applyMatrix4(e.matrixWorld),this.expandByPoint(Un);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),Wr.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Wr.copy(n.boundingBox)),Wr.applyMatrix4(e.matrixWorld),this.union(Wr)}const i=e.children;for(let r=0,o=i.length;r<o;r++)this.expandByObject(i[r],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,Un),Un.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter($s),Xr.subVectors(this.max,$s),ls.subVectors(e.a,$s),us.subVectors(e.b,$s),hs.subVectors(e.c,$s),bi.subVectors(us,ls),Ei.subVectors(hs,us),Gi.subVectors(ls,hs);let t=[0,-bi.z,bi.y,0,-Ei.z,Ei.y,0,-Gi.z,Gi.y,bi.z,0,-bi.x,Ei.z,0,-Ei.x,Gi.z,0,-Gi.x,-bi.y,bi.x,0,-Ei.y,Ei.x,0,-Gi.y,Gi.x,0];return!ra(t,ls,us,hs,Xr)||(t=[1,0,0,0,1,0,0,0,1],!ra(t,ls,us,hs,Xr))?!1:(qr.crossVectors(bi,Ei),t=[qr.x,qr.y,qr.z],ra(t,ls,us,hs,Xr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,Un).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(Un).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(ri[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ri[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ri[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ri[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ri[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ri[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ri[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ri[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ri),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}}const ri=[new G,new G,new G,new G,new G,new G,new G,new G],Un=new G,Wr=new Mi,ls=new G,us=new G,hs=new G,bi=new G,Ei=new G,Gi=new G,$s=new G,Xr=new G,qr=new G,Wi=new G;function ra(s,e,t,n,i){for(let r=0,o=s.length-3;r<=o;r+=3){Wi.fromArray(s,r);const a=i.x*Math.abs(Wi.x)+i.y*Math.abs(Wi.y)+i.z*Math.abs(Wi.z),l=e.dot(Wi),c=t.dot(Wi),u=n.dot(Wi);if(Math.max(-Math.max(l,c,u),Math.min(l,c,u))>a)return!1}return!0}const Yd=new Mi,Js=new G,oa=new G;class ni{constructor(e=new G,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):Yd.setFromPoints(e).getCenter(n);let i=0;for(let r=0,o=e.length;r<o;r++)i=Math.max(i,n.distanceToSquared(e[r]));return this.radius=Math.sqrt(i),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Js.subVectors(e,this.center);const t=Js.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),i=(n-this.radius)*.5;this.center.addScaledVector(Js,i/n),this.radius+=i}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(oa.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Js.copy(e.center).add(oa)),this.expandByPoint(Js.copy(e.center).sub(oa))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}}const oi=new G,aa=new G,Yr=new G,Ti=new G,ca=new G,Kr=new G,la=new G;class Yo{constructor(e=new G,t=new G(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,oi)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=oi.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(oi.copy(this.origin).addScaledVector(this.direction,t),oi.distanceToSquared(e))}distanceSqToSegment(e,t,n,i){aa.copy(e).add(t).multiplyScalar(.5),Yr.copy(t).sub(e).normalize(),Ti.copy(this.origin).sub(aa);const r=e.distanceTo(t)*.5,o=-this.direction.dot(Yr),a=Ti.dot(this.direction),l=-Ti.dot(Yr),c=Ti.lengthSq(),u=Math.abs(1-o*o);let p,d,h,m;if(u>0)if(p=o*l-a,d=o*a-l,m=r*u,p>=0)if(d>=-m)if(d<=m){const _=1/u;p*=_,d*=_,h=p*(p+o*d+2*a)+d*(o*p+d+2*l)+c}else d=r,p=Math.max(0,-(o*d+a)),h=-p*p+d*(d+2*l)+c;else d=-r,p=Math.max(0,-(o*d+a)),h=-p*p+d*(d+2*l)+c;else d<=-m?(p=Math.max(0,-(-o*r+a)),d=p>0?-r:Math.min(Math.max(-r,-l),r),h=-p*p+d*(d+2*l)+c):d<=m?(p=0,d=Math.min(Math.max(-r,-l),r),h=d*(d+2*l)+c):(p=Math.max(0,-(o*r+a)),d=p>0?r:Math.min(Math.max(-r,-l),r),h=-p*p+d*(d+2*l)+c);else d=o>0?-r:r,p=Math.max(0,-(o*d+a)),h=-p*p+d*(d+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,p),i&&i.copy(aa).addScaledVector(Yr,d),h}intersectSphere(e,t){oi.subVectors(e.center,this.origin);const n=oi.dot(this.direction),i=oi.dot(oi)-n*n,r=e.radius*e.radius;if(i>r)return null;const o=Math.sqrt(r-i),a=n-o,l=n+o;return l<0?null:a<0?this.at(l,t):this.at(a,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,i,r,o,a,l;const c=1/this.direction.x,u=1/this.direction.y,p=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,i=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,i=(e.min.x-d.x)*c),u>=0?(r=(e.min.y-d.y)*u,o=(e.max.y-d.y)*u):(r=(e.max.y-d.y)*u,o=(e.min.y-d.y)*u),n>o||r>i||((r>n||isNaN(n))&&(n=r),(o<i||isNaN(i))&&(i=o),p>=0?(a=(e.min.z-d.z)*p,l=(e.max.z-d.z)*p):(a=(e.max.z-d.z)*p,l=(e.min.z-d.z)*p),n>l||a>i)||((a>n||n!==n)&&(n=a),(l<i||i!==i)&&(i=l),i<0)?null:this.at(n>=0?n:i,t)}intersectsBox(e){return this.intersectBox(e,oi)!==null}intersectTriangle(e,t,n,i,r){ca.subVectors(t,e),Kr.subVectors(n,e),la.crossVectors(ca,Kr);let o=this.direction.dot(la),a;if(o>0){if(i)return null;a=1}else if(o<0)a=-1,o=-o;else return null;Ti.subVectors(this.origin,e);const l=a*this.direction.dot(Kr.crossVectors(Ti,Kr));if(l<0)return null;const c=a*this.direction.dot(ca.cross(Ti));if(c<0||l+c>o)return null;const u=-a*Ti.dot(la);return u<0?null:this.at(u/o,r)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class ze{constructor(e,t,n,i,r,o,a,l,c,u,p,d,h,m,_,g){ze.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,r,o,a,l,c,u,p,d,h,m,_,g)}set(e,t,n,i,r,o,a,l,c,u,p,d,h,m,_,g){const f=this.elements;return f[0]=e,f[4]=t,f[8]=n,f[12]=i,f[1]=r,f[5]=o,f[9]=a,f[13]=l,f[2]=c,f[6]=u,f[10]=p,f[14]=d,f[3]=h,f[7]=m,f[11]=_,f[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new ze().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){const t=this.elements,n=e.elements,i=1/fs.setFromMatrixColumn(e,0).length(),r=1/fs.setFromMatrixColumn(e,1).length(),o=1/fs.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*r,t[5]=n[5]*r,t[6]=n[6]*r,t[7]=0,t[8]=n[8]*o,t[9]=n[9]*o,t[10]=n[10]*o,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,i=e.y,r=e.z,o=Math.cos(n),a=Math.sin(n),l=Math.cos(i),c=Math.sin(i),u=Math.cos(r),p=Math.sin(r);if(e.order==="XYZ"){const d=o*u,h=o*p,m=a*u,_=a*p;t[0]=l*u,t[4]=-l*p,t[8]=c,t[1]=h+m*c,t[5]=d-_*c,t[9]=-a*l,t[2]=_-d*c,t[6]=m+h*c,t[10]=o*l}else if(e.order==="YXZ"){const d=l*u,h=l*p,m=c*u,_=c*p;t[0]=d+_*a,t[4]=m*a-h,t[8]=o*c,t[1]=o*p,t[5]=o*u,t[9]=-a,t[2]=h*a-m,t[6]=_+d*a,t[10]=o*l}else if(e.order==="ZXY"){const d=l*u,h=l*p,m=c*u,_=c*p;t[0]=d-_*a,t[4]=-o*p,t[8]=m+h*a,t[1]=h+m*a,t[5]=o*u,t[9]=_-d*a,t[2]=-o*c,t[6]=a,t[10]=o*l}else if(e.order==="ZYX"){const d=o*u,h=o*p,m=a*u,_=a*p;t[0]=l*u,t[4]=m*c-h,t[8]=d*c+_,t[1]=l*p,t[5]=_*c+d,t[9]=h*c-m,t[2]=-c,t[6]=a*l,t[10]=o*l}else if(e.order==="YZX"){const d=o*l,h=o*c,m=a*l,_=a*c;t[0]=l*u,t[4]=_-d*p,t[8]=m*p+h,t[1]=p,t[5]=o*u,t[9]=-a*u,t[2]=-c*u,t[6]=h*p+m,t[10]=d-_*p}else if(e.order==="XZY"){const d=o*l,h=o*c,m=a*l,_=a*c;t[0]=l*u,t[4]=-p,t[8]=c*u,t[1]=d*p+_,t[5]=o*u,t[9]=h*p-m,t[2]=m*p-h,t[6]=a*u,t[10]=_*p+d}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Kd,e,jd)}lookAt(e,t,n){const i=this.elements;return fn.subVectors(e,t),fn.lengthSq()===0&&(fn.z=1),fn.normalize(),wi.crossVectors(n,fn),wi.lengthSq()===0&&(Math.abs(n.z)===1?fn.x+=1e-4:fn.z+=1e-4,fn.normalize(),wi.crossVectors(n,fn)),wi.normalize(),jr.crossVectors(fn,wi),i[0]=wi.x,i[4]=jr.x,i[8]=fn.x,i[1]=wi.y,i[5]=jr.y,i[9]=fn.y,i[2]=wi.z,i[6]=jr.z,i[10]=fn.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,r=this.elements,o=n[0],a=n[4],l=n[8],c=n[12],u=n[1],p=n[5],d=n[9],h=n[13],m=n[2],_=n[6],g=n[10],f=n[14],v=n[3],S=n[7],b=n[11],A=n[15],P=i[0],L=i[4],C=i[8],E=i[12],M=i[1],w=i[5],O=i[9],I=i[13],R=i[2],U=i[6],T=i[10],D=i[14],N=i[3],V=i[7],k=i[11],Y=i[15];return r[0]=o*P+a*M+l*R+c*N,r[4]=o*L+a*w+l*U+c*V,r[8]=o*C+a*O+l*T+c*k,r[12]=o*E+a*I+l*D+c*Y,r[1]=u*P+p*M+d*R+h*N,r[5]=u*L+p*w+d*U+h*V,r[9]=u*C+p*O+d*T+h*k,r[13]=u*E+p*I+d*D+h*Y,r[2]=m*P+_*M+g*R+f*N,r[6]=m*L+_*w+g*U+f*V,r[10]=m*C+_*O+g*T+f*k,r[14]=m*E+_*I+g*D+f*Y,r[3]=v*P+S*M+b*R+A*N,r[7]=v*L+S*w+b*U+A*V,r[11]=v*C+S*O+b*T+A*k,r[15]=v*E+S*I+b*D+A*Y,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],i=e[8],r=e[12],o=e[1],a=e[5],l=e[9],c=e[13],u=e[2],p=e[6],d=e[10],h=e[14],m=e[3],_=e[7],g=e[11],f=e[15];return m*(+r*l*p-i*c*p-r*a*d+n*c*d+i*a*h-n*l*h)+_*(+t*l*h-t*c*d+r*o*d-i*o*h+i*c*u-r*l*u)+g*(+t*c*p-t*a*h-r*o*p+n*o*h+r*a*u-n*c*u)+f*(-i*a*u-t*l*p+t*a*d+i*o*p-n*o*d+n*l*u)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],r=e[3],o=e[4],a=e[5],l=e[6],c=e[7],u=e[8],p=e[9],d=e[10],h=e[11],m=e[12],_=e[13],g=e[14],f=e[15],v=p*g*c-_*d*c+_*l*h-a*g*h-p*l*f+a*d*f,S=m*d*c-u*g*c-m*l*h+o*g*h+u*l*f-o*d*f,b=u*_*c-m*p*c+m*a*h-o*_*h-u*a*f+o*p*f,A=m*p*l-u*_*l-m*a*d+o*_*d+u*a*g-o*p*g,P=t*v+n*S+i*b+r*A;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const L=1/P;return e[0]=v*L,e[1]=(_*d*r-p*g*r-_*i*h+n*g*h+p*i*f-n*d*f)*L,e[2]=(a*g*r-_*l*r+_*i*c-n*g*c-a*i*f+n*l*f)*L,e[3]=(p*l*r-a*d*r-p*i*c+n*d*c+a*i*h-n*l*h)*L,e[4]=S*L,e[5]=(u*g*r-m*d*r+m*i*h-t*g*h-u*i*f+t*d*f)*L,e[6]=(m*l*r-o*g*r-m*i*c+t*g*c+o*i*f-t*l*f)*L,e[7]=(o*d*r-u*l*r+u*i*c-t*d*c-o*i*h+t*l*h)*L,e[8]=b*L,e[9]=(m*p*r-u*_*r-m*n*h+t*_*h+u*n*f-t*p*f)*L,e[10]=(o*_*r-m*a*r+m*n*c-t*_*c-o*n*f+t*a*f)*L,e[11]=(u*a*r-o*p*r-u*n*c+t*p*c+o*n*h-t*a*h)*L,e[12]=A*L,e[13]=(u*_*i-m*p*i+m*n*d-t*_*d-u*n*g+t*p*g)*L,e[14]=(m*a*i-o*_*i-m*n*l+t*_*l+o*n*g-t*a*g)*L,e[15]=(o*p*i-u*a*i+u*n*l-t*p*l-o*n*d+t*a*d)*L,this}scale(e){const t=this.elements,n=e.x,i=e.y,r=e.z;return t[0]*=n,t[4]*=i,t[8]*=r,t[1]*=n,t[5]*=i,t[9]*=r,t[2]*=n,t[6]*=i,t[10]*=r,t[3]*=n,t[7]*=i,t[11]*=r,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),i=Math.sin(t),r=1-n,o=e.x,a=e.y,l=e.z,c=r*o,u=r*a;return this.set(c*o+n,c*a-i*l,c*l+i*a,0,c*a+i*l,u*a+n,u*l-i*o,0,c*l-i*a,u*l+i*o,r*l*l+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,r,o){return this.set(1,n,r,0,e,1,o,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){const i=this.elements,r=t._x,o=t._y,a=t._z,l=t._w,c=r+r,u=o+o,p=a+a,d=r*c,h=r*u,m=r*p,_=o*u,g=o*p,f=a*p,v=l*c,S=l*u,b=l*p,A=n.x,P=n.y,L=n.z;return i[0]=(1-(_+f))*A,i[1]=(h+b)*A,i[2]=(m-S)*A,i[3]=0,i[4]=(h-b)*P,i[5]=(1-(d+f))*P,i[6]=(g+v)*P,i[7]=0,i[8]=(m+S)*L,i[9]=(g-v)*L,i[10]=(1-(d+_))*L,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){const i=this.elements;let r=fs.set(i[0],i[1],i[2]).length();const o=fs.set(i[4],i[5],i[6]).length(),a=fs.set(i[8],i[9],i[10]).length();this.determinant()<0&&(r=-r),e.x=i[12],e.y=i[13],e.z=i[14],Nn.copy(this);const c=1/r,u=1/o,p=1/a;return Nn.elements[0]*=c,Nn.elements[1]*=c,Nn.elements[2]*=c,Nn.elements[4]*=u,Nn.elements[5]*=u,Nn.elements[6]*=u,Nn.elements[8]*=p,Nn.elements[9]*=p,Nn.elements[10]*=p,t.setFromRotationMatrix(Nn),n.x=r,n.y=o,n.z=a,this}makePerspective(e,t,n,i,r,o,a=Qn,l=!1){const c=this.elements,u=2*r/(t-e),p=2*r/(n-i),d=(t+e)/(t-e),h=(n+i)/(n-i);let m,_;if(l)m=r/(o-r),_=o*r/(o-r);else if(a===Qn)m=-(o+r)/(o-r),_=-2*o*r/(o-r);else if(a===ko)m=-o/(o-r),_=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=p,c[9]=h,c[13]=0,c[2]=0,c[6]=0,c[10]=m,c[14]=_,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,i,r,o,a=Qn,l=!1){const c=this.elements,u=2/(t-e),p=2/(n-i),d=-(t+e)/(t-e),h=-(n+i)/(n-i);let m,_;if(l)m=1/(o-r),_=o/(o-r);else if(a===Qn)m=-2/(o-r),_=-(o+r)/(o-r);else if(a===ko)m=-1/(o-r),_=-r/(o-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=u,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=p,c[9]=0,c[13]=h,c[2]=0,c[6]=0,c[10]=m,c[14]=_,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}}const fs=new G,Nn=new ze,Kd=new G(0,0,0),jd=new G(1,1,1),wi=new G,jr=new G,fn=new G,tu=new ze,nu=new Dn;class vn{constructor(e=0,t=0,n=0,i=vn.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const i=e.elements,r=i[0],o=i[4],a=i[8],l=i[1],c=i[5],u=i[9],p=i[2],d=i[6],h=i[10];switch(t){case"XYZ":this._y=Math.asin(je(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,h),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(d,c),this._z=0);break;case"YXZ":this._x=Math.asin(-je(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,h),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-p,r),this._z=0);break;case"ZXY":this._x=Math.asin(je(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-p,h),this._z=Math.atan2(-o,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-je(p,-1,1)),Math.abs(p)<.9999999?(this._x=Math.atan2(d,h),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-o,c));break;case"YZX":this._z=Math.asin(je(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,c),this._y=Math.atan2(-p,r)):(this._x=0,this._y=Math.atan2(a,h));break;case"XZY":this._z=Math.asin(-je(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-u,h),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return tu.makeRotationFromQuaternion(e),this.setFromRotationMatrix(tu,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return nu.setFromEuler(this),this.setFromQuaternion(nu,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}vn.DEFAULT_ORDER="XYZ";class Hh{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let $d=0;const iu=new G,ds=new Dn,ai=new ze,$r=new G,Zs=new G,Jd=new G,Zd=new Dn,su=new G(1,0,0),ru=new G(0,1,0),ou=new G(0,0,1),au={type:"added"},Qd={type:"removed"},ps={type:"childadded",child:null},ua={type:"childremoved",child:null};class ht extends Gs{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:$d++}),this.uuid=Hn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=ht.DEFAULT_UP.clone();const e=new G,t=new vn,n=new Dn,i=new G(1,1,1);function r(){n.setFromEuler(t,!1)}function o(){t.setFromQuaternion(n,void 0,!1)}t._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new ze},normalMatrix:{value:new Ye}}),this.matrix=new ze,this.matrixWorld=new ze,this.matrixAutoUpdate=ht.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=ht.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Hh,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ds.setFromAxisAngle(e,t),this.quaternion.multiply(ds),this}rotateOnWorldAxis(e,t){return ds.setFromAxisAngle(e,t),this.quaternion.premultiply(ds),this}rotateX(e){return this.rotateOnAxis(su,e)}rotateY(e){return this.rotateOnAxis(ru,e)}rotateZ(e){return this.rotateOnAxis(ou,e)}translateOnAxis(e,t){return iu.copy(e).applyQuaternion(this.quaternion),this.position.add(iu.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(su,e)}translateY(e){return this.translateOnAxis(ru,e)}translateZ(e){return this.translateOnAxis(ou,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(ai.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?$r.copy(e):$r.set(e,t,n);const i=this.parent;this.updateWorldMatrix(!0,!1),Zs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ai.lookAt(Zs,$r,this.up):ai.lookAt($r,Zs,this.up),this.quaternion.setFromRotationMatrix(ai),i&&(ai.extractRotation(i.matrixWorld),ds.setFromRotationMatrix(ai),this.quaternion.premultiply(ds.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(au),ps.child=e,this.dispatchEvent(ps),ps.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Qd),ua.child=e,this.dispatchEvent(ua),ua.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),ai.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),ai.multiply(e.parent.matrixWorld)),e.applyMatrix4(ai),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(au),ps.child=e,this.dispatchEvent(ps),ps.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){const o=this.children[n].getObjectByProperty(e,t);if(o!==void 0)return o}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Zs,e,Jd),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Zs,Zd,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){const n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){const i=this.children;for(let r=0,o=i.length;r<o;r++)i[r].updateWorldMatrix(!1,!0)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(e),i.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(e)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(e.geometries,this.geometry);const a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){const l=a.shapes;if(Array.isArray(l))for(let c=0,u=l.length;c<u;c++){const p=l[c];r(e.shapes,p)}else r(e.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const a=[];for(let l=0,c=this.material.length;l<c;l++)a.push(r(e.materials,this.material[l]));i.material=a}else i.material=r(e.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){const l=this.animations[a];i.animations.push(r(e.animations,l))}}if(t){const a=o(e.geometries),l=o(e.materials),c=o(e.textures),u=o(e.images),p=o(e.shapes),d=o(e.skeletons),h=o(e.animations),m=o(e.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),u.length>0&&(n.images=u),p.length>0&&(n.shapes=p),d.length>0&&(n.skeletons=d),h.length>0&&(n.animations=h),m.length>0&&(n.nodes=m)}return n.object=i,n;function o(a){const l=[];for(const c in a){const u=a[c];delete u.metadata,l.push(u)}return l}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const i=e.children[n];this.add(i.clone())}return this}}ht.DEFAULT_UP=new G(0,1,0);ht.DEFAULT_MATRIX_AUTO_UPDATE=!0;ht.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;const Fn=new G,ci=new G,ha=new G,li=new G,ms=new G,gs=new G,cu=new G,fa=new G,da=new G,pa=new G,ma=new Ze,ga=new Ze,_a=new Ze;class kn{constructor(e=new G,t=new G,n=new G){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,i){i.subVectors(n,t),Fn.subVectors(e,t),i.cross(Fn);const r=i.lengthSq();return r>0?i.multiplyScalar(1/Math.sqrt(r)):i.set(0,0,0)}static getBarycoord(e,t,n,i,r){Fn.subVectors(i,t),ci.subVectors(n,t),ha.subVectors(e,t);const o=Fn.dot(Fn),a=Fn.dot(ci),l=Fn.dot(ha),c=ci.dot(ci),u=ci.dot(ha),p=o*c-a*a;if(p===0)return r.set(0,0,0),null;const d=1/p,h=(c*l-a*u)*d,m=(o*u-a*l)*d;return r.set(1-h-m,m,h)}static containsPoint(e,t,n,i){return this.getBarycoord(e,t,n,i,li)===null?!1:li.x>=0&&li.y>=0&&li.x+li.y<=1}static getInterpolation(e,t,n,i,r,o,a,l){return this.getBarycoord(e,t,n,i,li)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,li.x),l.addScaledVector(o,li.y),l.addScaledVector(a,li.z),l)}static getInterpolatedAttribute(e,t,n,i,r,o){return ma.setScalar(0),ga.setScalar(0),_a.setScalar(0),ma.fromBufferAttribute(e,t),ga.fromBufferAttribute(e,n),_a.fromBufferAttribute(e,i),o.setScalar(0),o.addScaledVector(ma,r.x),o.addScaledVector(ga,r.y),o.addScaledVector(_a,r.z),o}static isFrontFacing(e,t,n,i){return Fn.subVectors(n,t),ci.subVectors(e,t),Fn.cross(ci).dot(i)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,i){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[i]),this}setFromAttributeAndIndices(e,t,n,i){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,i),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return Fn.subVectors(this.c,this.b),ci.subVectors(this.a,this.b),Fn.cross(ci).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return kn.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return kn.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,i,r){return kn.getInterpolation(e,this.a,this.b,this.c,t,n,i,r)}containsPoint(e){return kn.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return kn.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,i=this.b,r=this.c;let o,a;ms.subVectors(i,n),gs.subVectors(r,n),fa.subVectors(e,n);const l=ms.dot(fa),c=gs.dot(fa);if(l<=0&&c<=0)return t.copy(n);da.subVectors(e,i);const u=ms.dot(da),p=gs.dot(da);if(u>=0&&p<=u)return t.copy(i);const d=l*p-u*c;if(d<=0&&l>=0&&u<=0)return o=l/(l-u),t.copy(n).addScaledVector(ms,o);pa.subVectors(e,r);const h=ms.dot(pa),m=gs.dot(pa);if(m>=0&&h<=m)return t.copy(r);const _=h*c-l*m;if(_<=0&&c>=0&&m<=0)return a=c/(c-m),t.copy(n).addScaledVector(gs,a);const g=u*m-h*p;if(g<=0&&p-u>=0&&h-m>=0)return cu.subVectors(r,i),a=(p-u)/(p-u+(h-m)),t.copy(i).addScaledVector(cu,a);const f=1/(g+_+d);return o=_*f,a=d*f,t.copy(n).addScaledVector(ms,o).addScaledVector(gs,a)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}const Gh={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ai={h:0,s:0,l:0},Jr={h:0,s:0,l:0};function va(s,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?s+(e-s)*6*t:t<1/2?e:t<2/3?s+(e-s)*6*(2/3-t):s}class Be{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Mt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,et.colorSpaceToWorking(this,t),this}setRGB(e,t,n,i=et.workingColorSpace){return this.r=e,this.g=t,this.b=n,et.colorSpaceToWorking(this,i),this}setHSL(e,t,n,i=et.workingColorSpace){if(e=cl(e,1),t=je(t,0,1),n=je(n,0,1),t===0)this.r=this.g=this.b=n;else{const r=n<=.5?n*(1+t):n+t-n*t,o=2*n-r;this.r=va(o,r,e+1/3),this.g=va(o,r,e),this.b=va(o,r,e-1/3)}return et.colorSpaceToWorking(this,i),this}setStyle(e,t=Mt){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let r;const o=i[1],a=i[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,t);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,t);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,t);break;default:console.warn("THREE.Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){const r=i[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,t);if(o===6)return this.setHex(parseInt(r,16),t);console.warn("THREE.Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Mt){const n=Gh[e.toLowerCase()];return n!==void 0?this.setHex(n,t):console.warn("THREE.Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=xi(e.r),this.g=xi(e.g),this.b=xi(e.b),this}copyLinearToSRGB(e){return this.r=Ls(e.r),this.g=Ls(e.g),this.b=Ls(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Mt){return et.workingToColorSpace(Xt.copy(this),e),Math.round(je(Xt.r*255,0,255))*65536+Math.round(je(Xt.g*255,0,255))*256+Math.round(je(Xt.b*255,0,255))}getHexString(e=Mt){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=et.workingColorSpace){et.workingToColorSpace(Xt.copy(this),t);const n=Xt.r,i=Xt.g,r=Xt.b,o=Math.max(n,i,r),a=Math.min(n,i,r);let l,c;const u=(a+o)/2;if(a===o)l=0,c=0;else{const p=o-a;switch(c=u<=.5?p/(o+a):p/(2-o-a),o){case n:l=(i-r)/p+(i<r?6:0);break;case i:l=(r-n)/p+2;break;case r:l=(n-i)/p+4;break}l/=6}return e.h=l,e.s=c,e.l=u,e}getRGB(e,t=et.workingColorSpace){return et.workingToColorSpace(Xt.copy(this),t),e.r=Xt.r,e.g=Xt.g,e.b=Xt.b,e}getStyle(e=Mt){et.workingToColorSpace(Xt.copy(this),e);const t=Xt.r,n=Xt.g,i=Xt.b;return e!==Mt?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(Ai),this.setHSL(Ai.h+e,Ai.s+t,Ai.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Ai),e.getHSL(Jr);const n=yr(Ai.h,Jr.h,t),i=yr(Ai.s,Jr.s,t),r=yr(Ai.l,Jr.l,t);return this.setHSL(n,i,r),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,i=this.b,r=e.elements;return this.r=r[0]*t+r[3]*n+r[6]*i,this.g=r[1]*t+r[4]*n+r[7]*i,this.b=r[2]*t+r[5]*n+r[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const Xt=new Be;Be.NAMES=Gh;let ep=0;class Gn extends Gs{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:ep++}),this.uuid=Hn(),this.name="",this.type="Material",this.blending=is,this.side=yi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=Za,this.blendDst=Qa,this.blendEquation=es,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Be(0,0,0),this.blendAlpha=0,this.depthFunc=Us,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=Kl,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=as,this.stencilZFail=as,this.stencilZPass=as,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){console.warn(`THREE.Material: parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){console.warn(`THREE.Material: '${t}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==is&&(n.blending=this.blending),this.side!==yi&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==Za&&(n.blendSrc=this.blendSrc),this.blendDst!==Qa&&(n.blendDst=this.blendDst),this.blendEquation!==es&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Us&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==Kl&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==as&&(n.stencilFail=this.stencilFail),this.stencilZFail!==as&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==as&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(r){const o=[];for(const a in r){const l=r[a];delete l.metadata,o.push(l)}return o}if(t){const r=i(e.textures),o=i(e.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const i=t.length;n=new Array(i);for(let r=0;r!==i;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}class Ui extends Gn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Be(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new vn,this.combine=el,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const mi=tp();function tp(){const s=new ArrayBuffer(4),e=new Float32Array(s),t=new Uint32Array(s),n=new Uint32Array(512),i=new Uint32Array(512);for(let l=0;l<256;++l){const c=l-127;c<-27?(n[l]=0,n[l|256]=32768,i[l]=24,i[l|256]=24):c<-14?(n[l]=1024>>-c-14,n[l|256]=1024>>-c-14|32768,i[l]=-c-1,i[l|256]=-c-1):c<=15?(n[l]=c+15<<10,n[l|256]=c+15<<10|32768,i[l]=13,i[l|256]=13):c<128?(n[l]=31744,n[l|256]=64512,i[l]=24,i[l|256]=24):(n[l]=31744,n[l|256]=64512,i[l]=13,i[l|256]=13)}const r=new Uint32Array(2048),o=new Uint32Array(64),a=new Uint32Array(64);for(let l=1;l<1024;++l){let c=l<<13,u=0;for(;(c&8388608)===0;)c<<=1,u-=8388608;c&=-8388609,u+=947912704,r[l]=c|u}for(let l=1024;l<2048;++l)r[l]=939524096+(l-1024<<13);for(let l=1;l<31;++l)o[l]=l<<23;o[31]=1199570944,o[32]=2147483648;for(let l=33;l<63;++l)o[l]=2147483648+(l-32<<23);o[63]=3347054592;for(let l=1;l<64;++l)l!==32&&(a[l]=1024);return{floatView:e,uint32View:t,baseTable:n,shiftTable:i,mantissaTable:r,exponentTable:o,offsetTable:a}}function np(s){Math.abs(s)>65504&&console.warn("THREE.DataUtils.toHalfFloat(): Value out of range."),s=je(s,-65504,65504),mi.floatView[0]=s;const e=mi.uint32View[0],t=e>>23&511;return mi.baseTable[t]+((e&8388607)>>mi.shiftTable[t])}function ip(s){const e=s>>10;return mi.uint32View[0]=mi.mantissaTable[mi.offsetTable[e]+(s&1023)]+mi.exponentTable[e],mi.floatView[0]}class pr{static toHalfFloat(e){return np(e)}static fromHalfFloat(e){return ip(e)}}const Ct=new G,Zr=new Pe;let sp=0;class Ft{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:sp++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Bc,this.updateRanges=[],this.gpuType=an,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[e+i]=t.array[n+i];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)Zr.fromBufferAttribute(this,t),Zr.applyMatrix3(e),this.setXY(t,Zr.x,Zr.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Ct.fromBufferAttribute(this,t),Ct.applyMatrix3(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Ct.fromBufferAttribute(this,t),Ct.applyMatrix4(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ct.fromBufferAttribute(this,t),Ct.applyNormalMatrix(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ct.fromBufferAttribute(this,t),Ct.transformDirection(e),this.setXYZ(t,Ct.x,Ct.y,Ct.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=zn(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=ot(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=zn(t,this.array)),t}setX(e,t){return this.normalized&&(t=ot(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=zn(t,this.array)),t}setY(e,t){return this.normalized&&(t=ot(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=zn(t,this.array)),t}setZ(e,t){return this.normalized&&(t=ot(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=zn(t,this.array)),t}setW(e,t){return this.normalized&&(t=ot(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=ot(t,this.array),n=ot(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,i){return e*=this.itemSize,this.normalized&&(t=ot(t,this.array),n=ot(n,this.array),i=ot(i,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this}setXYZW(e,t,n,i,r){return e*=this.itemSize,this.normalized&&(t=ot(t,this.array),n=ot(n,this.array),i=ot(i,this.array),r=ot(r,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this.array[e+3]=r,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==Bc&&(e.usage=this.usage),e}}class Wh extends Ft{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class Xh extends Ft{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class tt extends Ft{constructor(e,t,n){super(new Float32Array(e),t,n)}}let rp=0;const Mn=new ze,xa=new ht,_s=new G,dn=new Mi,Qs=new Mi,zt=new G;class wt extends Gs{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:rp++}),this.uuid=Hn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(zh(e)?Xh:Wh)(e,1):this.index=e,this}setIndirect(e){return this.indirect=e,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const r=new Ye().getNormalMatrix(e);n.applyNormalMatrix(r),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(e),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return Mn.makeRotationFromQuaternion(e),this.applyMatrix4(Mn),this}rotateX(e){return Mn.makeRotationX(e),this.applyMatrix4(Mn),this}rotateY(e){return Mn.makeRotationY(e),this.applyMatrix4(Mn),this}rotateZ(e){return Mn.makeRotationZ(e),this.applyMatrix4(Mn),this}translate(e,t,n){return Mn.makeTranslation(e,t,n),this.applyMatrix4(Mn),this}scale(e,t,n){return Mn.makeScale(e,t,n),this.applyMatrix4(Mn),this}lookAt(e){return xa.lookAt(e),xa.updateMatrix(),this.applyMatrix4(xa.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(_s).negate(),this.translate(_s.x,_s.y,_s.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let i=0,r=e.length;i<r;i++){const o=e[i];n.push(o.x,o.y,o.z||0)}this.setAttribute("position",new tt(n,3))}else{const n=Math.min(e.length,t.count);for(let i=0;i<n;i++){const r=e[i];t.setXYZ(i,r.x,r.y,r.z||0)}e.length>t.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Mi);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,i=t.length;n<i;n++){const r=t[n];dn.setFromBufferAttribute(r),this.morphTargetsRelative?(zt.addVectors(this.boundingBox.min,dn.min),this.boundingBox.expandByPoint(zt),zt.addVectors(this.boundingBox.max,dn.max),this.boundingBox.expandByPoint(zt)):(this.boundingBox.expandByPoint(dn.min),this.boundingBox.expandByPoint(dn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ni);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new G,1/0);return}if(e){const n=this.boundingSphere.center;if(dn.setFromBufferAttribute(e),t)for(let r=0,o=t.length;r<o;r++){const a=t[r];Qs.setFromBufferAttribute(a),this.morphTargetsRelative?(zt.addVectors(dn.min,Qs.min),dn.expandByPoint(zt),zt.addVectors(dn.max,Qs.max),dn.expandByPoint(zt)):(dn.expandByPoint(Qs.min),dn.expandByPoint(Qs.max))}dn.getCenter(n);let i=0;for(let r=0,o=e.count;r<o;r++)zt.fromBufferAttribute(e,r),i=Math.max(i,n.distanceToSquared(zt));if(t)for(let r=0,o=t.length;r<o;r++){const a=t[r],l=this.morphTargetsRelative;for(let c=0,u=a.count;c<u;c++)zt.fromBufferAttribute(a,c),l&&(_s.fromBufferAttribute(e,c),zt.add(_s)),i=Math.max(i,n.distanceToSquared(zt))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,i=t.normal,r=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Ft(new Float32Array(4*n.count),4));const o=this.getAttribute("tangent"),a=[],l=[];for(let C=0;C<n.count;C++)a[C]=new G,l[C]=new G;const c=new G,u=new G,p=new G,d=new Pe,h=new Pe,m=new Pe,_=new G,g=new G;function f(C,E,M){c.fromBufferAttribute(n,C),u.fromBufferAttribute(n,E),p.fromBufferAttribute(n,M),d.fromBufferAttribute(r,C),h.fromBufferAttribute(r,E),m.fromBufferAttribute(r,M),u.sub(c),p.sub(c),h.sub(d),m.sub(d);const w=1/(h.x*m.y-m.x*h.y);isFinite(w)&&(_.copy(u).multiplyScalar(m.y).addScaledVector(p,-h.y).multiplyScalar(w),g.copy(p).multiplyScalar(h.x).addScaledVector(u,-m.x).multiplyScalar(w),a[C].add(_),a[E].add(_),a[M].add(_),l[C].add(g),l[E].add(g),l[M].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let C=0,E=v.length;C<E;++C){const M=v[C],w=M.start,O=M.count;for(let I=w,R=w+O;I<R;I+=3)f(e.getX(I+0),e.getX(I+1),e.getX(I+2))}const S=new G,b=new G,A=new G,P=new G;function L(C){A.fromBufferAttribute(i,C),P.copy(A);const E=a[C];S.copy(E),S.sub(A.multiplyScalar(A.dot(E))).normalize(),b.crossVectors(P,E);const w=b.dot(l[C])<0?-1:1;o.setXYZW(C,S.x,S.y,S.z,w)}for(let C=0,E=v.length;C<E;++C){const M=v[C],w=M.start,O=M.count;for(let I=w,R=w+O;I<R;I+=3)L(e.getX(I+0)),L(e.getX(I+1)),L(e.getX(I+2))}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Ft(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let d=0,h=n.count;d<h;d++)n.setXYZ(d,0,0,0);const i=new G,r=new G,o=new G,a=new G,l=new G,c=new G,u=new G,p=new G;if(e)for(let d=0,h=e.count;d<h;d+=3){const m=e.getX(d+0),_=e.getX(d+1),g=e.getX(d+2);i.fromBufferAttribute(t,m),r.fromBufferAttribute(t,_),o.fromBufferAttribute(t,g),u.subVectors(o,r),p.subVectors(i,r),u.cross(p),a.fromBufferAttribute(n,m),l.fromBufferAttribute(n,_),c.fromBufferAttribute(n,g),a.add(u),l.add(u),c.add(u),n.setXYZ(m,a.x,a.y,a.z),n.setXYZ(_,l.x,l.y,l.z),n.setXYZ(g,c.x,c.y,c.z)}else for(let d=0,h=t.count;d<h;d+=3)i.fromBufferAttribute(t,d+0),r.fromBufferAttribute(t,d+1),o.fromBufferAttribute(t,d+2),u.subVectors(o,r),p.subVectors(i,r),u.cross(p),n.setXYZ(d+0,u.x,u.y,u.z),n.setXYZ(d+1,u.x,u.y,u.z),n.setXYZ(d+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)zt.fromBufferAttribute(e,t),zt.normalize(),e.setXYZ(t,zt.x,zt.y,zt.z)}toNonIndexed(){function e(a,l){const c=a.array,u=a.itemSize,p=a.normalized,d=new c.constructor(l.length*u);let h=0,m=0;for(let _=0,g=l.length;_<g;_++){a.isInterleavedBufferAttribute?h=l[_]*a.data.stride+a.offset:h=l[_]*u;for(let f=0;f<u;f++)d[m++]=c[h++]}return new Ft(d,u,p)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new wt,n=this.index.array,i=this.attributes;for(const a in i){const l=i[a],c=e(l,n);t.setAttribute(a,c)}const r=this.morphAttributes;for(const a in r){const l=[],c=r[a];for(let u=0,p=c.length;u<p;u++){const d=c[u],h=e(d,n);l.push(h)}t.morphAttributes[a]=l}t.morphTargetsRelative=this.morphTargetsRelative;const o=this.groups;for(let a=0,l=o.length;a<l;a++){const c=o[a];t.addGroup(c.start,c.count,c.materialIndex)}return t}toJSON(){const e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const l=this.parameters;for(const c in l)l[c]!==void 0&&(e[c]=l[c]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const l in n){const c=n[l];e.data.attributes[l]=c.toJSON(e.data)}const i={};let r=!1;for(const l in this.morphAttributes){const c=this.morphAttributes[l],u=[];for(let p=0,d=c.length;p<d;p++){const h=c[p];u.push(h.toJSON(e.data))}u.length>0&&(i[l]=u,r=!0)}r&&(e.data.morphAttributes=i,e.data.morphTargetsRelative=this.morphTargetsRelative);const o=this.groups;o.length>0&&(e.data.groups=JSON.parse(JSON.stringify(o)));const a=this.boundingSphere;return a!==null&&(e.data.boundingSphere=a.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone());const i=e.attributes;for(const c in i){const u=i[c];this.setAttribute(c,u.clone(t))}const r=e.morphAttributes;for(const c in r){const u=[],p=r[c];for(let d=0,h=p.length;d<h;d++)u.push(p[d].clone(t));this.morphAttributes[c]=u}this.morphTargetsRelative=e.morphTargetsRelative;const o=e.groups;for(let c=0,u=o.length;c<u;c++){const p=o[c];this.addGroup(p.start,p.count,p.materialIndex)}const a=e.boundingBox;a!==null&&(this.boundingBox=a.clone());const l=e.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}const lu=new ze,Xi=new Yo,Qr=new ni,uu=new G,eo=new G,to=new G,no=new G,ya=new G,io=new G,hu=new G,so=new G;class Et extends ht{constructor(e=new wt,t=new Ui){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(e,t){const n=this.geometry,i=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;t.fromBufferAttribute(i,e);const a=this.morphTargetInfluences;if(r&&a){io.set(0,0,0);for(let l=0,c=r.length;l<c;l++){const u=a[l],p=r[l];u!==0&&(ya.fromBufferAttribute(p,e),o?io.addScaledVector(ya,u):io.addScaledVector(ya.sub(t),u))}t.add(io)}return t}raycast(e,t){const n=this.geometry,i=this.material,r=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Qr.copy(n.boundingSphere),Qr.applyMatrix4(r),Xi.copy(e.ray).recast(e.near),!(Qr.containsPoint(Xi.origin)===!1&&(Xi.intersectSphere(Qr,uu)===null||Xi.origin.distanceToSquared(uu)>(e.far-e.near)**2))&&(lu.copy(r).invert(),Xi.copy(e.ray).applyMatrix4(lu),!(n.boundingBox!==null&&Xi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,Xi)))}_computeIntersections(e,t,n){let i;const r=this.geometry,o=this.material,a=r.index,l=r.attributes.position,c=r.attributes.uv,u=r.attributes.uv1,p=r.attributes.normal,d=r.groups,h=r.drawRange;if(a!==null)if(Array.isArray(o))for(let m=0,_=d.length;m<_;m++){const g=d[m],f=o[g.materialIndex],v=Math.max(g.start,h.start),S=Math.min(a.count,Math.min(g.start+g.count,h.start+h.count));for(let b=v,A=S;b<A;b+=3){const P=a.getX(b),L=a.getX(b+1),C=a.getX(b+2);i=ro(this,f,e,n,c,u,p,P,L,C),i&&(i.faceIndex=Math.floor(b/3),i.face.materialIndex=g.materialIndex,t.push(i))}}else{const m=Math.max(0,h.start),_=Math.min(a.count,h.start+h.count);for(let g=m,f=_;g<f;g+=3){const v=a.getX(g),S=a.getX(g+1),b=a.getX(g+2);i=ro(this,o,e,n,c,u,p,v,S,b),i&&(i.faceIndex=Math.floor(g/3),t.push(i))}}else if(l!==void 0)if(Array.isArray(o))for(let m=0,_=d.length;m<_;m++){const g=d[m],f=o[g.materialIndex],v=Math.max(g.start,h.start),S=Math.min(l.count,Math.min(g.start+g.count,h.start+h.count));for(let b=v,A=S;b<A;b+=3){const P=b,L=b+1,C=b+2;i=ro(this,f,e,n,c,u,p,P,L,C),i&&(i.faceIndex=Math.floor(b/3),i.face.materialIndex=g.materialIndex,t.push(i))}}else{const m=Math.max(0,h.start),_=Math.min(l.count,h.start+h.count);for(let g=m,f=_;g<f;g+=3){const v=g,S=g+1,b=g+2;i=ro(this,o,e,n,c,u,p,v,S,b),i&&(i.faceIndex=Math.floor(g/3),t.push(i))}}}}function op(s,e,t,n,i,r,o,a){let l;if(e.side===nn?l=n.intersectTriangle(o,r,i,!0,a):l=n.intersectTriangle(i,r,o,e.side===yi,a),l===null)return null;so.copy(a),so.applyMatrix4(s.matrixWorld);const c=t.ray.origin.distanceTo(so);return c<t.near||c>t.far?null:{distance:c,point:so.clone(),object:s}}function ro(s,e,t,n,i,r,o,a,l,c){s.getVertexPosition(a,eo),s.getVertexPosition(l,to),s.getVertexPosition(c,no);const u=op(s,e,t,n,eo,to,no,hu);if(u){const p=new G;kn.getBarycoord(hu,eo,to,no,p),i&&(u.uv=kn.getInterpolatedAttribute(i,a,l,c,p,new Pe)),r&&(u.uv1=kn.getInterpolatedAttribute(r,a,l,c,p,new Pe)),o&&(u.normal=kn.getInterpolatedAttribute(o,a,l,c,p,new G),u.normal.dot(n.direction)>0&&u.normal.multiplyScalar(-1));const d={a,b:l,c,normal:new G,materialIndex:0};kn.getNormal(eo,to,no,d.normal),u.face=d,u.barycoord=p}return u}class Ln extends wt{constructor(e=1,t=1,n=1,i=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:i,heightSegments:r,depthSegments:o};const a=this;i=Math.floor(i),r=Math.floor(r),o=Math.floor(o);const l=[],c=[],u=[],p=[];let d=0,h=0;m("z","y","x",-1,-1,n,t,e,o,r,0),m("z","y","x",1,-1,n,t,-e,o,r,1),m("x","z","y",1,1,e,n,t,i,o,2),m("x","z","y",1,-1,e,n,-t,i,o,3),m("x","y","z",1,-1,e,t,n,i,r,4),m("x","y","z",-1,-1,e,t,-n,i,r,5),this.setIndex(l),this.setAttribute("position",new tt(c,3)),this.setAttribute("normal",new tt(u,3)),this.setAttribute("uv",new tt(p,2));function m(_,g,f,v,S,b,A,P,L,C,E){const M=b/L,w=A/C,O=b/2,I=A/2,R=P/2,U=L+1,T=C+1;let D=0,N=0;const V=new G;for(let k=0;k<T;k++){const Y=k*w-I;for(let j=0;j<U;j++){const q=j*M-O;V[_]=q*v,V[g]=Y*S,V[f]=R,c.push(V.x,V.y,V.z),V[_]=0,V[g]=0,V[f]=P>0?1:-1,u.push(V.x,V.y,V.z),p.push(j/L),p.push(1-k/C),D+=1}}for(let k=0;k<C;k++)for(let Y=0;Y<L;Y++){const j=d+Y+U*k,q=d+Y+U*(k+1),ie=d+(Y+1)+U*(k+1),fe=d+(Y+1)+U*k;l.push(j,q,fe),l.push(q,ie,fe),N+=6}a.addGroup(h,N,E),h+=N,d+=D}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ln(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}function Bs(s){const e={};for(const t in s){e[t]={};for(const n in s[t]){const i=s[t][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone():Array.isArray(i)?e[t][n]=i.slice():e[t][n]=i}}return e}function Zt(s){const e={};for(let t=0;t<s.length;t++){const n=Bs(s[t]);for(const i in n)e[i]=n[i]}return e}function ap(s){const e=[];for(let t=0;t<s.length;t++)e.push(s[t].clone());return e}function qh(s){const e=s.getRenderTarget();return e===null?s.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:et.workingColorSpace}const Yh={clone:Bs,merge:Zt};var cp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,lp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class ln extends Gn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=cp,this.fragmentShader=lp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=Bs(e.uniforms),this.uniformsGroups=ap(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const i in this.uniforms){const o=this.uniforms[i].value;o&&o.isTexture?t.uniforms[i]={type:"t",value:o.toJSON(e).uuid}:o&&o.isColor?t.uniforms[i]={type:"c",value:o.getHex()}:o&&o.isVector2?t.uniforms[i]={type:"v2",value:o.toArray()}:o&&o.isVector3?t.uniforms[i]={type:"v3",value:o.toArray()}:o&&o.isVector4?t.uniforms[i]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?t.uniforms[i]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?t.uniforms[i]={type:"m4",value:o.toArray()}:t.uniforms[i]={value:o}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}}class Kh extends ht{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new ze,this.projectionMatrix=new ze,this.projectionMatrixInverse=new ze,this.coordinateSystem=Qn,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}}const Ri=new G,fu=new Pe,du=new Pe;class en extends Kh{constructor(e=50,t=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=Os*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(xr*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return Os*2*Math.atan(Math.tan(xr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){Ri.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(Ri.x,Ri.y).multiplyScalar(-e/Ri.z),Ri.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ri.x,Ri.y).multiplyScalar(-e/Ri.z)}getViewSize(e,t){return this.getViewBounds(e,fu,du),t.subVectors(du,fu)}setViewOffset(e,t,n,i,r,o){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(xr*.5*this.fov)/this.zoom,n=2*t,i=this.aspect*n,r=-.5*i;const o=this.view;if(this.view!==null&&this.view.enabled){const l=o.fullWidth,c=o.fullHeight;r+=o.offsetX*i/l,t-=o.offsetY*n/c,i*=o.width/l,n*=o.height/c}const a=this.filmOffset;a!==0&&(r+=e*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+i,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}const vs=-90,xs=1;class up extends ht{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new en(vs,xs,e,t);i.layers=this.layers,this.add(i);const r=new en(vs,xs,e,t);r.layers=this.layers,this.add(r);const o=new en(vs,xs,e,t);o.layers=this.layers,this.add(o);const a=new en(vs,xs,e,t);a.layers=this.layers,this.add(a);const l=new en(vs,xs,e,t);l.layers=this.layers,this.add(l);const c=new en(vs,xs,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,i,r,o,a,l]=t;for(const c of t)this.remove(c);if(e===Qn)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(e===ko)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const c of t)this.add(c),c.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[r,o,a,l,c,u]=this.children,p=e.getRenderTarget(),d=e.getActiveCubeFace(),h=e.getActiveMipmapLevel(),m=e.xr.enabled;e.xr.enabled=!1;const _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,e.setRenderTarget(n,0,i),e.render(t,r),e.setRenderTarget(n,1,i),e.render(t,o),e.setRenderTarget(n,2,i),e.render(t,a),e.setRenderTarget(n,3,i),e.render(t,l),e.setRenderTarget(n,4,i),e.render(t,c),n.texture.generateMipmaps=_,e.setRenderTarget(n,5,i),e.render(t,u),e.setRenderTarget(p,d,h),e.xr.enabled=m,n.texture.needsPMREMUpdate=!0}}class jh extends Nt{constructor(e=[],t=Ns,n,i,r,o,a,l,c,u){super(e,t,n,i,r,o,a,l,c,u),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class hp extends ki{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},i=[n,n,n,n,n,n];this.texture=new jh(i),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new Ln(5,5,5),r=new ln({name:"CubemapFromEquirect",uniforms:Bs(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:nn,blending:Fi});r.uniforms.tEquirect.value=t;const o=new Et(i,r),a=t.minFilter;return t.minFilter===Pn&&(t.minFilter=Rt),new up(1,10,this).update(e,o),t.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(e,t=!0,n=!0,i=!0){const r=e.getRenderTarget();for(let o=0;o<6;o++)e.setRenderTarget(this,o),e.clear(t,n,i);e.setRenderTarget(r)}}class Pt extends ht{constructor(){super(),this.isGroup=!0,this.type="Group"}}const fp={type:"move"};class Ma{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Pt,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Pt,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new G,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new G),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Pt,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new G,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new G),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let i=null,r=null,o=null;const a=this._targetRay,l=this._grip,c=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(c&&e.hand){o=!0;for(const _ of e.hand.values()){const g=t.getJointPose(_,n),f=this._getHandJoint(c,_);g!==null&&(f.matrix.fromArray(g.transform.matrix),f.matrix.decompose(f.position,f.rotation,f.scale),f.matrixWorldNeedsUpdate=!0,f.jointRadius=g.radius),f.visible=g!==null}const u=c.joints["index-finger-tip"],p=c.joints["thumb-tip"],d=u.position.distanceTo(p.position),h=.02,m=.005;c.inputState.pinching&&d>h+m?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!c.inputState.pinching&&d<=h-m&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else l!==null&&e.gripSpace&&(r=t.getPose(e.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));a!==null&&(i=t.getPose(e.targetRaySpace,n),i===null&&r!==null&&(i=r),i!==null&&(a.matrix.fromArray(i.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,i.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(i.linearVelocity)):a.hasLinearVelocity=!1,i.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(i.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(fp)))}return a!==null&&(a.visible=i!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=o!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new Pt;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}class ul{constructor(e,t=25e-5){this.isFogExp2=!0,this.name="",this.color=new Be(e),this.density=t}clone(){return new ul(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}}class dp extends ht{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new vn,this.environmentIntensity=1,this.environmentRotation=new vn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}}class pp{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=Bc,this.updateRanges=[],this.version=0,this.uuid=Hn()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let i=0,r=this.stride;i<r;i++)this.array[e+i]=t.array[n+i];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Hn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const t=new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(t,this.stride);return n.setUsage(this.usage),n}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){return e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=Hn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const $t=new G;class hl{constructor(e,t,n,i=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=i}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)$t.fromBufferAttribute(this,t),$t.applyMatrix4(e),this.setXYZ(t,$t.x,$t.y,$t.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)$t.fromBufferAttribute(this,t),$t.applyNormalMatrix(e),this.setXYZ(t,$t.x,$t.y,$t.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)$t.fromBufferAttribute(this,t),$t.transformDirection(e),this.setXYZ(t,$t.x,$t.y,$t.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=zn(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=ot(n,this.array)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=ot(t,this.array)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=ot(t,this.array)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=ot(t,this.array)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=ot(t,this.array)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=zn(t,this.array)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=zn(t,this.array)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=zn(t,this.array)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=zn(t,this.array)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=ot(t,this.array),n=ot(n,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=ot(t,this.array),n=ot(n,this.array),i=ot(i,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this}setXYZW(e,t,n,i,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=ot(t,this.array),n=ot(n,this.array),i=ot(i,this.array),r=ot(r,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this.data.array[e+3]=r,this}clone(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[i+r])}return new Ft(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new hl(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){console.log("THREE.InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let r=0;r<this.itemSize;r++)t.push(this.data.array[i+r])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}const pu=new G,mu=new Ze,gu=new Ze,mp=new G,_u=new ze,oo=new G,Sa=new ni,vu=new ze,ba=new Yo;class gp extends Et{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=Wl,this.bindMatrix=new ze,this.bindMatrixInverse=new ze,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){const e=this.geometry;this.boundingBox===null&&(this.boundingBox=new Mi),this.boundingBox.makeEmpty();const t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,oo),this.boundingBox.expandByPoint(oo)}computeBoundingSphere(){const e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new ni),this.boundingSphere.makeEmpty();const t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,oo),this.boundingSphere.expandByPoint(oo)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}raycast(e,t){const n=this.material,i=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),Sa.copy(this.boundingSphere),Sa.applyMatrix4(i),e.ray.intersectsSphere(Sa)!==!1&&(vu.copy(i).invert(),ba.copy(e.ray).applyMatrix4(vu),!(this.boundingBox!==null&&ba.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,ba)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){const e=new Ze,t=this.geometry.attributes.skinWeight;for(let n=0,i=t.count;n<i;n++){e.fromBufferAttribute(t,n);const r=1/e.manhattanLength();r!==1/0?e.multiplyScalar(r):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===Wl?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===hd?this.bindMatrixInverse.copy(this.bindMatrix).invert():console.warn("THREE.SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){const n=this.skeleton,i=this.geometry;mu.fromBufferAttribute(i.attributes.skinIndex,e),gu.fromBufferAttribute(i.attributes.skinWeight,e),pu.copy(t).applyMatrix4(this.bindMatrix),t.set(0,0,0);for(let r=0;r<4;r++){const o=gu.getComponent(r);if(o!==0){const a=mu.getComponent(r);_u.multiplyMatrices(n.bones[a].matrixWorld,n.boneInverses[a]),t.addScaledVector(mp.copy(pu).applyMatrix4(_u),o)}}return t.applyMatrix4(this.bindMatrixInverse)}}class $h extends ht{constructor(){super(),this.isBone=!0,this.type="Bone"}}class Br extends Nt{constructor(e=null,t=1,n=1,i,r,o,a,l,c=sn,u=sn,p,d){super(null,o,a,l,c,u,i,r,p,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}const xu=new ze,_p=new ze;class fl{constructor(e=[],t=[]){this.uuid=Hn(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.boneTexture=null,this.init()}init(){const e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){console.warn("THREE.Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,i=this.bones.length;n<i;n++)this.boneInverses.push(new ze)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){const n=new ze;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){const n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){const n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){const e=this.bones,t=this.boneInverses,n=this.boneMatrices,i=this.boneTexture;for(let r=0,o=e.length;r<o;r++){const a=e[r]?e[r].matrixWorld:_p;xu.multiplyMatrices(a,t[r]),xu.toArray(n,r*16)}i!==null&&(i.needsUpdate=!0)}clone(){return new fl(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);const t=new Float32Array(e*e*4);t.set(this.boneMatrices);const n=new Br(t,e,e,cn,an);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){const i=this.bones[t];if(i.name===e)return i}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,i=e.bones.length;n<i;n++){const r=e.bones[n];let o=t[r];o===void 0&&(console.warn("THREE.Skeleton: No bone found with UUID:",r),o=new $h),this.bones.push(o),this.boneInverses.push(new ze().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){const e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;const t=this.bones,n=this.boneInverses;for(let i=0,r=t.length;i<r;i++){const o=t[i];e.bones.push(o.uuid);const a=n[i];e.boneInverses.push(a.toArray())}return e}}class zs extends Ft{constructor(e,t,n,i=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const ys=new ze,yu=new ze,ao=[],Mu=new Mi,vp=new ze,er=new Et,tr=new ni;class Ko extends Et{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new zs(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,vp)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new Mi),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ys),Mu.copy(e.boundingBox).applyMatrix4(ys),this.boundingBox.union(Mu)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new ni),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,ys),tr.copy(e.boundingSphere).applyMatrix4(ys),this.boundingSphere.union(tr)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,i=this.morphTexture.source.data.data,r=n.length+1,o=e*r+1;for(let a=0;a<n.length;a++)n[a]=i[o+a]}raycast(e,t){const n=this.matrixWorld,i=this.count;if(er.geometry=this.geometry,er.material=this.material,er.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),tr.copy(this.boundingSphere),tr.applyMatrix4(n),e.ray.intersectsSphere(tr)!==!1))for(let r=0;r<i;r++){this.getMatrixAt(r,ys),yu.multiplyMatrices(n,ys),er.matrixWorld=yu,er.raycast(e,ao);for(let o=0,a=ao.length;o<a;o++){const l=ao[o];l.instanceId=r,l.object=this,t.push(l)}ao.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new zs(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){const n=t.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new Br(new Float32Array(i*this.count),i,this.count,qo,an));const r=this.morphTexture.source.data.data;let o=0;for(let c=0;c<n.length;c++)o+=n[c];const a=this.geometry.morphTargetsRelative?1:1-o,l=i*e;r[l]=a,r.set(n,l+1)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}}const Ea=new G,xp=new G,yp=new Ye;class Ji{constructor(e=new G(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,i){return this.normal.set(e,t,n),this.constant=i,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const i=Ea.subVectors(n,t).cross(xp.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(i,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const n=e.delta(Ea),i=this.normal.dot(n);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const r=-(e.start.dot(this.normal)+this.constant)/i;return r<0||r>1?null:t.copy(e.start).addScaledVector(n,r)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||yp.getNormalMatrix(e),i=this.coplanarPoint(Ea).applyMatrix4(e),r=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(r),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const qi=new ni,Mp=new Pe(.5,.5),co=new G;class dl{constructor(e=new Ji,t=new Ji,n=new Ji,i=new Ji,r=new Ji,o=new Ji){this.planes=[e,t,n,i,r,o]}set(e,t,n,i,r,o){const a=this.planes;return a[0].copy(e),a[1].copy(t),a[2].copy(n),a[3].copy(i),a[4].copy(r),a[5].copy(o),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=Qn,n=!1){const i=this.planes,r=e.elements,o=r[0],a=r[1],l=r[2],c=r[3],u=r[4],p=r[5],d=r[6],h=r[7],m=r[8],_=r[9],g=r[10],f=r[11],v=r[12],S=r[13],b=r[14],A=r[15];if(i[0].setComponents(c-o,h-u,f-m,A-v).normalize(),i[1].setComponents(c+o,h+u,f+m,A+v).normalize(),i[2].setComponents(c+a,h+p,f+_,A+S).normalize(),i[3].setComponents(c-a,h-p,f-_,A-S).normalize(),n)i[4].setComponents(l,d,g,b).normalize(),i[5].setComponents(c-l,h-d,f-g,A-b).normalize();else if(i[4].setComponents(c-l,h-d,f-g,A-b).normalize(),t===Qn)i[5].setComponents(c+l,h+d,f+g,A+b).normalize();else if(t===ko)i[5].setComponents(l,d,g,b).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),qi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),qi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(qi)}intersectsSprite(e){qi.center.set(0,0,0);const t=Mp.distanceTo(e.center);return qi.radius=.7071067811865476+t,qi.applyMatrix4(e.matrixWorld),this.intersectsSphere(qi)}intersectsSphere(e){const t=this.planes,n=e.center,i=-e.radius;for(let r=0;r<6;r++)if(t[r].distanceToPoint(n)<i)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const i=t[n];if(co.x=i.normal.x>0?e.max.x:e.min.x,co.y=i.normal.y>0?e.max.y:e.min.y,co.z=i.normal.z>0?e.max.z:e.min.z,i.distanceToPoint(co)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}class Jh extends Gn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new Be(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}}const Vo=new G,Ho=new G,Su=new ze,nr=new Yo,lo=new ni,Ta=new G,bu=new G;class pl extends ht{constructor(e=new wt,t=new Jh){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[0];for(let i=1,r=t.count;i<r;i++)Vo.fromBufferAttribute(t,i-1),Ho.fromBufferAttribute(t,i),n[i]=n[i-1],n[i]+=Vo.distanceTo(Ho);e.setAttribute("lineDistance",new tt(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){const n=this.geometry,i=this.matrixWorld,r=e.params.Line.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),lo.copy(n.boundingSphere),lo.applyMatrix4(i),lo.radius+=r,e.ray.intersectsSphere(lo)===!1)return;Su.copy(i).invert(),nr.copy(e.ray).applyMatrix4(Su);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=this.isLineSegments?2:1,u=n.index,d=n.attributes.position;if(u!==null){const h=Math.max(0,o.start),m=Math.min(u.count,o.start+o.count);for(let _=h,g=m-1;_<g;_+=c){const f=u.getX(_),v=u.getX(_+1),S=uo(this,e,nr,l,f,v,_);S&&t.push(S)}if(this.isLineLoop){const _=u.getX(m-1),g=u.getX(h),f=uo(this,e,nr,l,_,g,m-1);f&&t.push(f)}}else{const h=Math.max(0,o.start),m=Math.min(d.count,o.start+o.count);for(let _=h,g=m-1;_<g;_+=c){const f=uo(this,e,nr,l,_,_+1,_);f&&t.push(f)}if(this.isLineLoop){const _=uo(this,e,nr,l,m-1,h,m-1);_&&t.push(_)}}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function uo(s,e,t,n,i,r,o){const a=s.geometry.attributes.position;if(Vo.fromBufferAttribute(a,i),Ho.fromBufferAttribute(a,r),t.distanceSqToSegment(Vo,Ho,Ta,bu)>n)return;Ta.applyMatrix4(s.matrixWorld);const c=e.ray.origin.distanceTo(Ta);if(!(c<e.near||c>e.far))return{distance:c,point:bu.clone().applyMatrix4(s.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:s}}const Eu=new G,Tu=new G;class Sp extends pl{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[];for(let i=0,r=t.count;i<r;i+=2)Eu.fromBufferAttribute(t,i),Tu.fromBufferAttribute(t,i+1),n[i]=i===0?0:n[i-1],n[i+1]=n[i]+Eu.distanceTo(Tu);e.setAttribute("lineDistance",new tt(n,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class bp extends pl{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}}class Zh extends Gn{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Be(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}const wu=new ze,zc=new Yo,ho=new ni,fo=new G;class Ep extends ht{constructor(e=new wt,t=new Zh){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){const n=this.geometry,i=this.matrixWorld,r=e.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),ho.copy(n.boundingSphere),ho.applyMatrix4(i),ho.radius+=r,e.ray.intersectsSphere(ho)===!1)return;wu.copy(i).invert(),zc.copy(e.ray).applyMatrix4(wu);const a=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=a*a,c=n.index,p=n.attributes.position;if(c!==null){const d=Math.max(0,o.start),h=Math.min(c.count,o.start+o.count);for(let m=d,_=h;m<_;m++){const g=c.getX(m);fo.fromBufferAttribute(p,g),Au(fo,g,l,i,e,t,this)}}else{const d=Math.max(0,o.start),h=Math.min(p.count,o.start+o.count);for(let m=d,_=h;m<_;m++)fo.fromBufferAttribute(p,m),Au(fo,m,l,i,e,t,this)}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=i.length;r<o;r++){const a=i[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}}function Au(s,e,t,n,i,r,o){const a=zc.distanceSqToPoint(s);if(a<t){const l=new G;zc.closestPointToPoint(s,l),l.applyMatrix4(n);const c=i.ray.origin.distanceTo(l);if(c<i.near||c>i.far)return;r.push({distance:c,distanceToRay:Math.sqrt(a),point:l,index:e,face:null,faceIndex:null,barycoord:null,object:o})}}class ml extends Nt{constructor(e,t,n,i,r,o,a,l,c){super(e,t,n,i,r,o,a,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}}class gl extends Nt{constructor(e,t,n=zi,i,r,o,a=sn,l=sn,c,u=Ar,p=1){if(u!==Ar&&u!==Rr)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const d={width:e,height:t,depth:p};super(d,i,r,o,a,l,u,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new ll(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}class Qh extends Nt{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}}class _l extends wt{constructor(e=1,t=1,n=1,i=32,r=1,o=!1,a=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:i,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:l};const c=this;i=Math.floor(i),r=Math.floor(r);const u=[],p=[],d=[],h=[];let m=0;const _=[],g=n/2;let f=0;v(),o===!1&&(e>0&&S(!0),t>0&&S(!1)),this.setIndex(u),this.setAttribute("position",new tt(p,3)),this.setAttribute("normal",new tt(d,3)),this.setAttribute("uv",new tt(h,2));function v(){const b=new G,A=new G;let P=0;const L=(t-e)/n;for(let C=0;C<=r;C++){const E=[],M=C/r,w=M*(t-e)+e;for(let O=0;O<=i;O++){const I=O/i,R=I*l+a,U=Math.sin(R),T=Math.cos(R);A.x=w*U,A.y=-M*n+g,A.z=w*T,p.push(A.x,A.y,A.z),b.set(U,L,T).normalize(),d.push(b.x,b.y,b.z),h.push(I,1-M),E.push(m++)}_.push(E)}for(let C=0;C<i;C++)for(let E=0;E<r;E++){const M=_[E][C],w=_[E+1][C],O=_[E+1][C+1],I=_[E][C+1];(e>0||E!==0)&&(u.push(M,w,I),P+=3),(t>0||E!==r-1)&&(u.push(w,O,I),P+=3)}c.addGroup(f,P,0),f+=P}function S(b){const A=m,P=new Pe,L=new G;let C=0;const E=b===!0?e:t,M=b===!0?1:-1;for(let O=1;O<=i;O++)p.push(0,g*M,0),d.push(0,M,0),h.push(.5,.5),m++;const w=m;for(let O=0;O<=i;O++){const R=O/i*l+a,U=Math.cos(R),T=Math.sin(R);L.x=E*T,L.y=g*M,L.z=E*U,p.push(L.x,L.y,L.z),d.push(0,M,0),P.x=U*.5+.5,P.y=T*.5*M+.5,h.push(P.x,P.y),m++}for(let O=0;O<i;O++){const I=A+O,R=w+O;b===!0?u.push(R,R+1,I):u.push(R+1,R,I),C+=3}c.addGroup(f,C,b===!0?1:2),f+=C}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new _l(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class vl extends wt{constructor(e=[],t=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:i};const r=[],o=[];a(i),c(n),u(),this.setAttribute("position",new tt(r,3)),this.setAttribute("normal",new tt(r.slice(),3)),this.setAttribute("uv",new tt(o,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function a(v){const S=new G,b=new G,A=new G;for(let P=0;P<t.length;P+=3)h(t[P+0],S),h(t[P+1],b),h(t[P+2],A),l(S,b,A,v)}function l(v,S,b,A){const P=A+1,L=[];for(let C=0;C<=P;C++){L[C]=[];const E=v.clone().lerp(b,C/P),M=S.clone().lerp(b,C/P),w=P-C;for(let O=0;O<=w;O++)O===0&&C===P?L[C][O]=E:L[C][O]=E.clone().lerp(M,O/w)}for(let C=0;C<P;C++)for(let E=0;E<2*(P-C)-1;E++){const M=Math.floor(E/2);E%2===0?(d(L[C][M+1]),d(L[C+1][M]),d(L[C][M])):(d(L[C][M+1]),d(L[C+1][M+1]),d(L[C+1][M]))}}function c(v){const S=new G;for(let b=0;b<r.length;b+=3)S.x=r[b+0],S.y=r[b+1],S.z=r[b+2],S.normalize().multiplyScalar(v),r[b+0]=S.x,r[b+1]=S.y,r[b+2]=S.z}function u(){const v=new G;for(let S=0;S<r.length;S+=3){v.x=r[S+0],v.y=r[S+1],v.z=r[S+2];const b=g(v)/2/Math.PI+.5,A=f(v)/Math.PI+.5;o.push(b,1-A)}m(),p()}function p(){for(let v=0;v<o.length;v+=6){const S=o[v+0],b=o[v+2],A=o[v+4],P=Math.max(S,b,A),L=Math.min(S,b,A);P>.9&&L<.1&&(S<.2&&(o[v+0]+=1),b<.2&&(o[v+2]+=1),A<.2&&(o[v+4]+=1))}}function d(v){r.push(v.x,v.y,v.z)}function h(v,S){const b=v*3;S.x=e[b+0],S.y=e[b+1],S.z=e[b+2]}function m(){const v=new G,S=new G,b=new G,A=new G,P=new Pe,L=new Pe,C=new Pe;for(let E=0,M=0;E<r.length;E+=9,M+=6){v.set(r[E+0],r[E+1],r[E+2]),S.set(r[E+3],r[E+4],r[E+5]),b.set(r[E+6],r[E+7],r[E+8]),P.set(o[M+0],o[M+1]),L.set(o[M+2],o[M+3]),C.set(o[M+4],o[M+5]),A.copy(v).add(S).add(b).divideScalar(3);const w=g(A);_(P,M+0,v,w),_(L,M+2,S,w),_(C,M+4,b,w)}}function _(v,S,b,A){A<0&&v.x===1&&(o[S]=v.x-1),b.x===0&&b.z===0&&(o[S]=A/2/Math.PI+.5)}function g(v){return Math.atan2(v.z,-v.x)}function f(v){return Math.atan2(-v.y,Math.sqrt(v.x*v.x+v.z*v.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new vl(e.vertices,e.indices,e.radius,e.details)}}class xl extends vl{constructor(e=1,t=0){const n=(1+Math.sqrt(5))/2,i=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-i,-n,0,-i,n,0,i,-n,0,i,n,-i,-n,0,-i,n,0,i,-n,0,i,n,0,-n,0,-i,n,0,-i,-n,0,i,n,0,i],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,e,t),this.type="DodecahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new xl(e.radius,e.detail)}}class Si{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){console.warn("THREE.Curve: .getPoint() not implemented.")}getPointAt(e,t){const n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){const t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){const e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;const t=[];let n,i=this.getPoint(0),r=0;t.push(0);for(let o=1;o<=e;o++)n=this.getPoint(o/e),r+=n.distanceTo(i),t.push(r),i=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){const n=this.getLengths();let i=0;const r=n.length;let o;t?o=t:o=e*n[r-1];let a=0,l=r-1,c;for(;a<=l;)if(i=Math.floor(a+(l-a)/2),c=n[i]-o,c<0)a=i+1;else if(c>0)l=i-1;else{l=i;break}if(i=l,n[i]===o)return i/(r-1);const u=n[i],d=n[i+1]-u,h=(o-u)/d;return(i+h)/(r-1)}getTangent(e,t){let i=e-1e-4,r=e+1e-4;i<0&&(i=0),r>1&&(r=1);const o=this.getPoint(i),a=this.getPoint(r),l=t||(o.isVector2?new Pe:new G);return l.copy(a).sub(o).normalize(),l}getTangentAt(e,t){const n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){const n=new G,i=[],r=[],o=[],a=new G,l=new ze;for(let h=0;h<=e;h++){const m=h/e;i[h]=this.getTangentAt(m,new G)}r[0]=new G,o[0]=new G;let c=Number.MAX_VALUE;const u=Math.abs(i[0].x),p=Math.abs(i[0].y),d=Math.abs(i[0].z);u<=c&&(c=u,n.set(1,0,0)),p<=c&&(c=p,n.set(0,1,0)),d<=c&&n.set(0,0,1),a.crossVectors(i[0],n).normalize(),r[0].crossVectors(i[0],a),o[0].crossVectors(i[0],r[0]);for(let h=1;h<=e;h++){if(r[h]=r[h-1].clone(),o[h]=o[h-1].clone(),a.crossVectors(i[h-1],i[h]),a.length()>Number.EPSILON){a.normalize();const m=Math.acos(je(i[h-1].dot(i[h]),-1,1));r[h].applyMatrix4(l.makeRotationAxis(a,m))}o[h].crossVectors(i[h],r[h])}if(t===!0){let h=Math.acos(je(r[0].dot(r[e]),-1,1));h/=e,i[0].dot(a.crossVectors(r[0],r[e]))>0&&(h=-h);for(let m=1;m<=e;m++)r[m].applyMatrix4(l.makeRotationAxis(i[m],h*m)),o[m].crossVectors(i[m],r[m])}return{tangents:i,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}toJSON(){const e={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this}}class ef extends Si{constructor(e=0,t=0,n=1,i=1,r=0,o=Math.PI*2,a=!1,l=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=i,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=l}getPoint(e,t=new Pe){const n=t,i=Math.PI*2;let r=this.aEndAngle-this.aStartAngle;const o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=i;for(;r>i;)r-=i;r<Number.EPSILON&&(o?r=0:r=i),this.aClockwise===!0&&!o&&(r===i?r=-i:r=r-i);const a=this.aStartAngle+e*r;let l=this.aX+this.xRadius*Math.cos(a),c=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){const u=Math.cos(this.aRotation),p=Math.sin(this.aRotation),d=l-this.aX,h=c-this.aY;l=d*u-h*p+this.aX,c=d*p+h*u+this.aY}return n.set(l,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){const e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}}class Tp extends ef{constructor(e,t,n,i,r,o){super(e,t,n,n,i,r,o),this.isArcCurve=!0,this.type="ArcCurve"}}function yl(){let s=0,e=0,t=0,n=0;function i(r,o,a,l){s=r,e=a,t=-3*r+3*o-2*a-l,n=2*r-2*o+a+l}return{initCatmullRom:function(r,o,a,l,c){i(o,a,c*(a-r),c*(l-o))},initNonuniformCatmullRom:function(r,o,a,l,c,u,p){let d=(o-r)/c-(a-r)/(c+u)+(a-o)/u,h=(a-o)/u-(l-o)/(u+p)+(l-a)/p;d*=u,h*=u,i(o,a,d,h)},calc:function(r){const o=r*r,a=o*r;return s+e*r+t*o+n*a}}}const po=new G,wa=new yl,Aa=new yl,Ra=new yl;class Ml extends Si{constructor(e=[],t=!1,n="centripetal",i=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=e,this.closed=t,this.curveType=n,this.tension=i}getPoint(e,t=new G){const n=t,i=this.points,r=i.length,o=(r-(this.closed?0:1))*e;let a=Math.floor(o),l=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:l===0&&a===r-1&&(a=r-2,l=1);let c,u;this.closed||a>0?c=i[(a-1)%r]:(po.subVectors(i[0],i[1]).add(i[0]),c=po);const p=i[a%r],d=i[(a+1)%r];if(this.closed||a+2<r?u=i[(a+2)%r]:(po.subVectors(i[r-1],i[r-2]).add(i[r-1]),u=po),this.curveType==="centripetal"||this.curveType==="chordal"){const h=this.curveType==="chordal"?.5:.25;let m=Math.pow(c.distanceToSquared(p),h),_=Math.pow(p.distanceToSquared(d),h),g=Math.pow(d.distanceToSquared(u),h);_<1e-4&&(_=1),m<1e-4&&(m=_),g<1e-4&&(g=_),wa.initNonuniformCatmullRom(c.x,p.x,d.x,u.x,m,_,g),Aa.initNonuniformCatmullRom(c.y,p.y,d.y,u.y,m,_,g),Ra.initNonuniformCatmullRom(c.z,p.z,d.z,u.z,m,_,g)}else this.curveType==="catmullrom"&&(wa.initCatmullRom(c.x,p.x,d.x,u.x,this.tension),Aa.initCatmullRom(c.y,p.y,d.y,u.y,this.tension),Ra.initCatmullRom(c.z,p.z,d.z,u.z,this.tension));return n.set(wa.calc(l),Aa.calc(l),Ra.calc(l)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(i.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const i=this.points[t];e.points.push(i.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(new G().fromArray(i))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}}function Ru(s,e,t,n,i){const r=(n-e)*.5,o=(i-t)*.5,a=s*s,l=s*a;return(2*t-2*n+r+o)*l+(-3*t+3*n-2*r-o)*a+r*s+t}function wp(s,e){const t=1-s;return t*t*e}function Ap(s,e){return 2*(1-s)*s*e}function Rp(s,e){return s*s*e}function Mr(s,e,t,n){return wp(s,e)+Ap(s,t)+Rp(s,n)}function Cp(s,e){const t=1-s;return t*t*t*e}function Pp(s,e){const t=1-s;return 3*t*t*s*e}function Lp(s,e){return 3*(1-s)*s*s*e}function Ip(s,e){return s*s*s*e}function Sr(s,e,t,n,i){return Cp(s,e)+Pp(s,t)+Lp(s,n)+Ip(s,i)}class Dp extends Si{constructor(e=new Pe,t=new Pe,n=new Pe,i=new Pe){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=e,this.v1=t,this.v2=n,this.v3=i}getPoint(e,t=new Pe){const n=t,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(Sr(e,i.x,r.x,o.x,a.x),Sr(e,i.y,r.y,o.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class Up extends Si{constructor(e=new G,t=new G,n=new G,i=new G){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=e,this.v1=t,this.v2=n,this.v3=i}getPoint(e,t=new G){const n=t,i=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(Sr(e,i.x,r.x,o.x,a.x),Sr(e,i.y,r.y,o.y,a.y),Sr(e,i.z,r.z,o.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}}class Np extends Si{constructor(e=new Pe,t=new Pe){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=e,this.v2=t}getPoint(e,t=new Pe){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new Pe){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Fp extends Si{constructor(e=new G,t=new G){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=e,this.v2=t}getPoint(e,t=new G){const n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new G){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Op extends Si{constructor(e=new Pe,t=new Pe,n=new Pe){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new Pe){const n=t,i=this.v0,r=this.v1,o=this.v2;return n.set(Mr(e,i.x,r.x,o.x),Mr(e,i.y,r.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class tf extends Si{constructor(e=new G,t=new G,n=new G){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new G){const n=t,i=this.v0,r=this.v1,o=this.v2;return n.set(Mr(e,i.x,r.x,o.x),Mr(e,i.y,r.y,o.y),Mr(e,i.z,r.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){const e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}}class Bp extends Si{constructor(e=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=e}getPoint(e,t=new Pe){const n=t,i=this.points,r=(i.length-1)*e,o=Math.floor(r),a=r-o,l=i[o===0?o:o-1],c=i[o],u=i[o>i.length-2?i.length-1:o+1],p=i[o>i.length-3?i.length-1:o+2];return n.set(Ru(a,l.x,c.x,u.x,p.x),Ru(a,l.y,c.y,u.y,p.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(i.clone())}return this}toJSON(){const e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){const i=this.points[t];e.points.push(i.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){const i=e.points[t];this.points.push(new Pe().fromArray(i))}return this}}var zp=Object.freeze({__proto__:null,ArcCurve:Tp,CatmullRomCurve3:Ml,CubicBezierCurve:Dp,CubicBezierCurve3:Up,EllipseCurve:ef,LineCurve:Np,LineCurve3:Fp,QuadraticBezierCurve:Op,QuadraticBezierCurve3:tf,SplineCurve:Bp});class Ws extends wt{constructor(e=1,t=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:i};const r=e/2,o=t/2,a=Math.floor(n),l=Math.floor(i),c=a+1,u=l+1,p=e/a,d=t/l,h=[],m=[],_=[],g=[];for(let f=0;f<u;f++){const v=f*d-o;for(let S=0;S<c;S++){const b=S*p-r;m.push(b,-v,0),_.push(0,0,1),g.push(S/a),g.push(1-f/l)}}for(let f=0;f<l;f++)for(let v=0;v<a;v++){const S=v+c*f,b=v+c*(f+1),A=v+1+c*(f+1),P=v+1+c*f;h.push(S,b,P),h.push(b,A,P)}this.setIndex(h),this.setAttribute("position",new tt(m,3)),this.setAttribute("normal",new tt(_,3)),this.setAttribute("uv",new tt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Ws(e.width,e.height,e.widthSegments,e.heightSegments)}}class Sl extends wt{constructor(e=1,t=32,n=16,i=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:i,phiLength:r,thetaStart:o,thetaLength:a},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const l=Math.min(o+a,Math.PI);let c=0;const u=[],p=new G,d=new G,h=[],m=[],_=[],g=[];for(let f=0;f<=n;f++){const v=[],S=f/n;let b=0;f===0&&o===0?b=.5/t:f===n&&l===Math.PI&&(b=-.5/t);for(let A=0;A<=t;A++){const P=A/t;p.x=-e*Math.cos(i+P*r)*Math.sin(o+S*a),p.y=e*Math.cos(o+S*a),p.z=e*Math.sin(i+P*r)*Math.sin(o+S*a),m.push(p.x,p.y,p.z),d.copy(p).normalize(),_.push(d.x,d.y,d.z),g.push(P+b,1-S),v.push(c++)}u.push(v)}for(let f=0;f<n;f++)for(let v=0;v<t;v++){const S=u[f][v+1],b=u[f][v],A=u[f+1][v],P=u[f+1][v+1];(f!==0||o>0)&&h.push(S,b,P),(f!==n-1||l<Math.PI)&&h.push(b,A,P)}this.setIndex(h),this.setAttribute("position",new tt(m,3)),this.setAttribute("normal",new tt(_,3)),this.setAttribute("uv",new tt(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Sl(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}class bl extends wt{constructor(e=1,t=.4,n=12,i=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:e,tube:t,radialSegments:n,tubularSegments:i,arc:r},n=Math.floor(n),i=Math.floor(i);const o=[],a=[],l=[],c=[],u=new G,p=new G,d=new G;for(let h=0;h<=n;h++)for(let m=0;m<=i;m++){const _=m/i*r,g=h/n*Math.PI*2;p.x=(e+t*Math.cos(g))*Math.cos(_),p.y=(e+t*Math.cos(g))*Math.sin(_),p.z=t*Math.sin(g),a.push(p.x,p.y,p.z),u.x=e*Math.cos(_),u.y=e*Math.sin(_),d.subVectors(p,u).normalize(),l.push(d.x,d.y,d.z),c.push(m/i),c.push(h/n)}for(let h=1;h<=n;h++)for(let m=1;m<=i;m++){const _=(i+1)*h+m-1,g=(i+1)*(h-1)+m-1,f=(i+1)*(h-1)+m,v=(i+1)*h+m;o.push(_,g,v),o.push(g,f,v)}this.setIndex(o),this.setAttribute("position",new tt(a,3)),this.setAttribute("normal",new tt(l,3)),this.setAttribute("uv",new tt(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new bl(e.radius,e.tube,e.radialSegments,e.tubularSegments,e.arc)}}class jo extends wt{constructor(e=new tf(new G(-1,-1,0),new G(-1,1,0),new G(1,1,0)),t=64,n=1,i=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:i,closed:r};const o=e.computeFrenetFrames(t,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;const a=new G,l=new G,c=new Pe;let u=new G;const p=[],d=[],h=[],m=[];_(),this.setIndex(m),this.setAttribute("position",new tt(p,3)),this.setAttribute("normal",new tt(d,3)),this.setAttribute("uv",new tt(h,2));function _(){for(let S=0;S<t;S++)g(S);g(r===!1?t:0),v(),f()}function g(S){u=e.getPointAt(S/t,u);const b=o.normals[S],A=o.binormals[S];for(let P=0;P<=i;P++){const L=P/i*Math.PI*2,C=Math.sin(L),E=-Math.cos(L);l.x=E*b.x+C*A.x,l.y=E*b.y+C*A.y,l.z=E*b.z+C*A.z,l.normalize(),d.push(l.x,l.y,l.z),a.x=u.x+n*l.x,a.y=u.y+n*l.y,a.z=u.z+n*l.z,p.push(a.x,a.y,a.z)}}function f(){for(let S=1;S<=t;S++)for(let b=1;b<=i;b++){const A=(i+1)*(S-1)+(b-1),P=(i+1)*S+(b-1),L=(i+1)*S+b,C=(i+1)*(S-1)+b;m.push(A,P,C),m.push(P,L,C)}}function v(){for(let S=0;S<=t;S++)for(let b=0;b<=i;b++)c.x=S/t,c.y=b/i,h.push(c.x,c.y)}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){const e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(e){return new jo(new zp[e.path.type]().fromJSON(e.path),e.tubularSegments,e.radius,e.radialSegments,e.closed)}}class Ut extends Gn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new Be(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Be(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=al,this.normalScale=new Pe(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new vn,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class ii extends Ut{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Pe(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return je(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new Be(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new Be(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new Be(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class nf extends Gn{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Be(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Be(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=al,this.normalScale=new Pe(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new vn,this.combine=el,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class kc extends Gn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=pd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class kp extends Gn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}function mo(s,e){return!s||s.constructor===e?s:typeof e.BYTES_PER_ELEMENT=="number"?new e(s):Array.prototype.slice.call(s)}function Vp(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function Hp(s){function e(i,r){return s[i]-s[r]}const t=s.length,n=new Array(t);for(let i=0;i!==t;++i)n[i]=i;return n.sort(e),n}function Cu(s,e,t){const n=s.length,i=new s.constructor(n);for(let r=0,o=0;o!==n;++r){const a=t[r]*e;for(let l=0;l!==e;++l)i[o++]=s[a+l]}return i}function sf(s,e,t,n){let i=1,r=s[0];for(;r!==void 0&&r[n]===void 0;)r=s[i++];if(r===void 0)return;let o=r[n];if(o!==void 0)if(Array.isArray(o))do o=r[n],o!==void 0&&(e.push(r.time),t.push(...o)),r=s[i++];while(r!==void 0);else if(o.toArray!==void 0)do o=r[n],o!==void 0&&(e.push(r.time),o.toArray(t,t.length)),r=s[i++];while(r!==void 0);else do o=r[n],o!==void 0&&(e.push(r.time),t.push(o)),r=s[i++];while(r!==void 0)}class zr{constructor(e,t,n,i){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){const t=this.parameterPositions;let n=this._cachedIndex,i=t[n],r=t[n-1];n:{e:{let o;t:{i:if(!(e<i)){for(let a=n+2;;){if(i===void 0){if(e<r)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=i,i=t[++n],e<i)break e}o=t.length;break t}if(!(e>=r)){const a=t[1];e<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=r,r=t[--n-1],e>=r)break e}o=n,n=0;break t}break n}for(;n<o;){const a=n+o>>>1;e<t[a]?o=a:n=a+1}if(i=t[n],r=t[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,e,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){const t=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=e*i;for(let o=0;o!==i;++o)t[o]=n[r+o];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}}class Gp extends zr{constructor(e,t,n,i){super(e,t,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Xl,endingEnd:Xl}}intervalChanged_(e,t,n){const i=this.parameterPositions;let r=e-2,o=e+1,a=i[r],l=i[o];if(a===void 0)switch(this.getSettings_().endingStart){case ql:r=e,a=2*t-n;break;case Yl:r=i.length-2,a=t+i[r]-i[r+1];break;default:r=e,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case ql:o=e,l=2*n-t;break;case Yl:o=1,l=n+i[1]-i[0];break;default:o=e-1,l=t}const c=(n-t)*.5,u=this.valueSize;this._weightPrev=c/(t-a),this._weightNext=c/(l-n),this._offsetPrev=r*u,this._offsetNext=o*u}interpolate_(e,t,n,i){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,u=this._offsetPrev,p=this._offsetNext,d=this._weightPrev,h=this._weightNext,m=(n-t)/(i-t),_=m*m,g=_*m,f=-d*g+2*d*_-d*m,v=(1+d)*g+(-1.5-2*d)*_+(-.5+d)*m+1,S=(-1-h)*g+(1.5+h)*_+.5*m,b=h*g-h*_;for(let A=0;A!==a;++A)r[A]=f*o[u+A]+v*o[c+A]+S*o[l+A]+b*o[p+A];return r}}class Wp extends zr{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=e*a,c=l-a,u=(n-t)/(i-t),p=1-u;for(let d=0;d!==a;++d)r[d]=o[c+d]*p+o[l+d]*u;return r}}class Xp extends zr{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e){return this.copySampleValue_(e-1)}}class Wn{constructor(e,t,n,i){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=mo(t,this.TimeBufferType),this.values=mo(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(e){const t=e.constructor;let n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:mo(e.times,Array),values:mo(e.values,Array)};const i=e.getInterpolation();i!==e.DefaultInterpolation&&(n.interpolation=i)}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new Xp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Wp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Gp(this.times,this.values,this.getValueSize(),e)}setInterpolation(e){let t;switch(e){case Cr:t=this.InterpolantFactoryMethodDiscrete;break;case Pr:t=this.InterpolantFactoryMethodLinear;break;case ea:t=this.InterpolantFactoryMethodSmooth;break}if(t===void 0){const n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Cr;case this.InterpolantFactoryMethodLinear:return Pr;case this.InterpolantFactoryMethodSmooth:return ea}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){const t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]+=e}return this}scale(e){if(e!==1){const t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]*=e}return this}trim(e,t){const n=this.times,i=n.length;let r=0,o=i-1;for(;r!==i&&n[r]<e;)++r;for(;o!==-1&&n[o]>t;)--o;if(++o,r!==0||o!==i){r>=o&&(o=Math.max(o,1),r=o-1);const a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let e=!0;const t=this.getValueSize();t-Math.floor(t)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),e=!1);const n=this.times,i=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),e=!1);let o=null;for(let a=0;a!==r;a++){const l=n[a];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,l),e=!1;break}if(o!==null&&o>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,l,o),e=!1;break}o=l}if(i!==void 0&&Vp(i))for(let a=0,l=i.length;a!==l;++a){const c=i[a];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,c),e=!1;break}}return e}optimize(){const e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===ea,r=e.length-1;let o=1;for(let a=1;a<r;++a){let l=!1;const c=e[a],u=e[a+1];if(c!==u&&(a!==1||c!==e[0]))if(i)l=!0;else{const p=a*n,d=p-n,h=p+n;for(let m=0;m!==n;++m){const _=t[p+m];if(_!==t[d+m]||_!==t[h+m]){l=!0;break}}}if(l){if(a!==o){e[o]=e[a];const p=a*n,d=o*n;for(let h=0;h!==n;++h)t[d+h]=t[p+h]}++o}}if(r>0){e[o]=e[r];for(let a=r*n,l=o*n,c=0;c!==n;++c)t[l+c]=t[a+c];++o}return o!==e.length?(this.times=e.slice(0,o),this.values=t.slice(0,o*n)):(this.times=e,this.values=t),this}clone(){const e=this.times.slice(),t=this.values.slice(),n=this.constructor,i=new n(this.name,e,t);return i.createInterpolant=this.createInterpolant,i}}Wn.prototype.ValueTypeName="";Wn.prototype.TimeBufferType=Float32Array;Wn.prototype.ValueBufferType=Float32Array;Wn.prototype.DefaultInterpolation=Pr;class Xs extends Wn{constructor(e,t,n){super(e,t,n)}}Xs.prototype.ValueTypeName="bool";Xs.prototype.ValueBufferType=Array;Xs.prototype.DefaultInterpolation=Cr;Xs.prototype.InterpolantFactoryMethodLinear=void 0;Xs.prototype.InterpolantFactoryMethodSmooth=void 0;class rf extends Wn{constructor(e,t,n,i){super(e,t,n,i)}}rf.prototype.ValueTypeName="color";class ks extends Wn{constructor(e,t,n,i){super(e,t,n,i)}}ks.prototype.ValueTypeName="number";class qp extends zr{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=(n-t)/(i-t);let c=e*a;for(let u=c+a;c!==u;c+=4)Dn.slerpFlat(r,0,o,c-a,o,c,l);return r}}class Vs extends Wn{constructor(e,t,n,i){super(e,t,n,i)}InterpolantFactoryMethodLinear(e){return new qp(this.times,this.values,this.getValueSize(),e)}}Vs.prototype.ValueTypeName="quaternion";Vs.prototype.InterpolantFactoryMethodSmooth=void 0;class qs extends Wn{constructor(e,t,n){super(e,t,n)}}qs.prototype.ValueTypeName="string";qs.prototype.ValueBufferType=Array;qs.prototype.DefaultInterpolation=Cr;qs.prototype.InterpolantFactoryMethodLinear=void 0;qs.prototype.InterpolantFactoryMethodSmooth=void 0;class Hs extends Wn{constructor(e,t,n,i){super(e,t,n,i)}}Hs.prototype.ValueTypeName="vector";class Yp{constructor(e="",t=-1,n=[],i=fd){this.name=e,this.tracks=n,this.duration=t,this.blendMode=i,this.uuid=Hn(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){const t=[],n=e.tracks,i=1/(e.fps||1);for(let o=0,a=n.length;o!==a;++o)t.push(jp(n[o]).scale(i));const r=new this(e.name,e.duration,t,e.blendMode);return r.uuid=e.uuid,r.userData=JSON.parse(e.userData||"{}"),r}static toJSON(e){const t=[],n=e.tracks,i={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let r=0,o=n.length;r!==o;++r)t.push(Wn.toJSON(n[r]));return i}static CreateFromMorphTargetSequence(e,t,n,i){const r=t.length,o=[];for(let a=0;a<r;a++){let l=[],c=[];l.push((a+r-1)%r,a,(a+1)%r),c.push(0,1,0);const u=Hp(l);l=Cu(l,1,u),c=Cu(c,1,u),!i&&l[0]===0&&(l.push(r),c.push(c[0])),o.push(new ks(".morphTargetInfluences["+t[a].name+"]",l,c).scale(1/n))}return new this(e,-1,o)}static findByName(e,t){let n=e;if(!Array.isArray(e)){const i=e;n=i.geometry&&i.geometry.animations||i.animations}for(let i=0;i<n.length;i++)if(n[i].name===t)return n[i];return null}static CreateClipsFromMorphTargetSequences(e,t,n){const i={},r=/^([\w-]*?)([\d]+)$/;for(let a=0,l=e.length;a<l;a++){const c=e[a],u=c.name.match(r);if(u&&u.length>1){const p=u[1];let d=i[p];d||(i[p]=d=[]),d.push(c)}}const o=[];for(const a in i)o.push(this.CreateFromMorphTargetSequence(a,i[a],t,n));return o}static parseAnimation(e,t){if(console.warn("THREE.AnimationClip: parseAnimation() is deprecated and will be removed with r185"),!e)return console.error("THREE.AnimationClip: No animation in JSONLoader data."),null;const n=function(p,d,h,m,_){if(h.length!==0){const g=[],f=[];sf(h,g,f,m),g.length!==0&&_.push(new p(d,g,f))}},i=[],r=e.name||"default",o=e.fps||30,a=e.blendMode;let l=e.length||-1;const c=e.hierarchy||[];for(let p=0;p<c.length;p++){const d=c[p].keys;if(!(!d||d.length===0))if(d[0].morphTargets){const h={};let m;for(m=0;m<d.length;m++)if(d[m].morphTargets)for(let _=0;_<d[m].morphTargets.length;_++)h[d[m].morphTargets[_]]=-1;for(const _ in h){const g=[],f=[];for(let v=0;v!==d[m].morphTargets.length;++v){const S=d[m];g.push(S.time),f.push(S.morphTarget===_?1:0)}i.push(new ks(".morphTargetInfluence["+_+"]",g,f))}l=h.length*o}else{const h=".bones["+t[p].name+"]";n(Hs,h+".position",d,"pos",i),n(Vs,h+".quaternion",d,"rot",i),n(Hs,h+".scale",d,"scl",i)}}return i.length===0?null:new this(r,l,i,a)}resetDuration(){const e=this.tracks;let t=0;for(let n=0,i=e.length;n!==i;++n){const r=this.tracks[n];t=Math.max(t,r.times[r.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){const e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());const t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}}function Kp(s){switch(s.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return ks;case"vector":case"vector2":case"vector3":case"vector4":return Hs;case"color":return rf;case"quaternion":return Vs;case"bool":case"boolean":return Xs;case"string":return qs}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+s)}function jp(s){if(s.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");const e=Kp(s.type);if(s.times===void 0){const t=[],n=[];sf(s.keys,t,n,"value"),s.times=t,s.values=n}return e.parse!==void 0?e.parse(s):new e(s.name,s.times,s.values,s.interpolation)}const vi={enabled:!1,files:{},add:function(s,e){this.enabled!==!1&&(this.files[s]=e)},get:function(s){if(this.enabled!==!1)return this.files[s]},remove:function(s){delete this.files[s]},clear:function(){this.files={}}};class $p{constructor(e,t,n){const i=this;let r=!1,o=0,a=0,l;const c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this.abortController=new AbortController,this.itemStart=function(u){a++,r===!1&&i.onStart!==void 0&&i.onStart(u,o,a),r=!0},this.itemEnd=function(u){o++,i.onProgress!==void 0&&i.onProgress(u,o,a),o===a&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(u){i.onError!==void 0&&i.onError(u)},this.resolveURL=function(u){return l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,p){return c.push(u,p),this},this.removeHandler=function(u){const p=c.indexOf(u);return p!==-1&&c.splice(p,2),this},this.getHandler=function(u){for(let p=0,d=c.length;p<d;p+=2){const h=c[p],m=c[p+1];if(h.global&&(h.lastIndex=0),h.test(u))return m}return null},this.abort=function(){return this.abortController.abort(),this.abortController=new AbortController,this}}}const of=new $p;class rs{constructor(e){this.manager=e!==void 0?e:of,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(e,t){const n=this;return new Promise(function(i,r){n.load(e,i,t,r)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}}rs.DEFAULT_MATERIAL_NAME="__DEFAULT";const ui={};class Jp extends Error{constructor(e,t){super(e),this.response=t}}class El extends rs{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,i){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=vi.get(`file:${e}`);if(r!==void 0)return this.manager.itemStart(e),setTimeout(()=>{t&&t(r),this.manager.itemEnd(e)},0),r;if(ui[e]!==void 0){ui[e].push({onLoad:t,onProgress:n,onError:i});return}ui[e]=[],ui[e].push({onLoad:t,onProgress:n,onError:i});const o=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),a=this.mimeType,l=this.responseType;fetch(o).then(c=>{if(c.status===200||c.status===0){if(c.status===0&&console.warn("THREE.FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||c.body===void 0||c.body.getReader===void 0)return c;const u=ui[e],p=c.body.getReader(),d=c.headers.get("X-File-Size")||c.headers.get("Content-Length"),h=d?parseInt(d):0,m=h!==0;let _=0;const g=new ReadableStream({start(f){v();function v(){p.read().then(({done:S,value:b})=>{if(S)f.close();else{_+=b.byteLength;const A=new ProgressEvent("progress",{lengthComputable:m,loaded:_,total:h});for(let P=0,L=u.length;P<L;P++){const C=u[P];C.onProgress&&C.onProgress(A)}f.enqueue(b),v()}},S=>{f.error(S)})}}});return new Response(g)}else throw new Jp(`fetch for "${c.url}" responded with ${c.status}: ${c.statusText}`,c)}).then(c=>{switch(l){case"arraybuffer":return c.arrayBuffer();case"blob":return c.blob();case"document":return c.text().then(u=>new DOMParser().parseFromString(u,a));case"json":return c.json();default:if(a==="")return c.text();{const p=/charset="?([^;"\s]*)"?/i.exec(a),d=p&&p[1]?p[1].toLowerCase():void 0,h=new TextDecoder(d);return c.arrayBuffer().then(m=>h.decode(m))}}}).then(c=>{vi.add(`file:${e}`,c);const u=ui[e];delete ui[e];for(let p=0,d=u.length;p<d;p++){const h=u[p];h.onLoad&&h.onLoad(c)}}).catch(c=>{const u=ui[e];if(u===void 0)throw this.manager.itemError(e),c;delete ui[e];for(let p=0,d=u.length;p<d;p++){const h=u[p];h.onError&&h.onError(c)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}}const Ms=new WeakMap;class Zp extends rs{constructor(e){super(e)}load(e,t,n,i){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=this,o=vi.get(`image:${e}`);if(o!==void 0){if(o.complete===!0)r.manager.itemStart(e),setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0);else{let p=Ms.get(o);p===void 0&&(p=[],Ms.set(o,p)),p.push({onLoad:t,onError:i})}return o}const a=Lr("img");function l(){u(),t&&t(this);const p=Ms.get(this)||[];for(let d=0;d<p.length;d++){const h=p[d];h.onLoad&&h.onLoad(this)}Ms.delete(this),r.manager.itemEnd(e)}function c(p){u(),i&&i(p),vi.remove(`image:${e}`);const d=Ms.get(this)||[];for(let h=0;h<d.length;h++){const m=d[h];m.onError&&m.onError(p)}Ms.delete(this),r.manager.itemError(e),r.manager.itemEnd(e)}function u(){a.removeEventListener("load",l,!1),a.removeEventListener("error",c,!1)}return a.addEventListener("load",l,!1),a.addEventListener("error",c,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),vi.add(`image:${e}`,a),r.manager.itemStart(e),a.src=e,a}}class Qp extends rs{constructor(e){super(e)}load(e,t,n,i){const r=this,o=new Br,a=new El(this.manager);return a.setResponseType("arraybuffer"),a.setRequestHeader(this.requestHeader),a.setPath(this.path),a.setWithCredentials(r.withCredentials),a.load(e,function(l){let c;try{c=r.parse(l)}catch(u){if(i!==void 0)i(u);else{console.error(u);return}}c.image!==void 0?o.image=c.image:c.data!==void 0&&(o.image.width=c.width,o.image.height=c.height,o.image.data=c.data),o.wrapS=c.wrapS!==void 0?c.wrapS:Zn,o.wrapT=c.wrapT!==void 0?c.wrapT:Zn,o.magFilter=c.magFilter!==void 0?c.magFilter:Rt,o.minFilter=c.minFilter!==void 0?c.minFilter:Rt,o.anisotropy=c.anisotropy!==void 0?c.anisotropy:1,c.colorSpace!==void 0&&(o.colorSpace=c.colorSpace),c.flipY!==void 0&&(o.flipY=c.flipY),c.format!==void 0&&(o.format=c.format),c.type!==void 0&&(o.type=c.type),c.mipmaps!==void 0&&(o.mipmaps=c.mipmaps,o.minFilter=Pn),c.mipmapCount===1&&(o.minFilter=Rt),c.generateMipmaps!==void 0&&(o.generateMipmaps=c.generateMipmaps),o.needsUpdate=!0,t&&t(o,c)},n,i),o}}class kr extends rs{constructor(e){super(e)}load(e,t,n,i){const r=new Nt,o=new Zp(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(e,function(a){r.image=a,r.needsUpdate=!0,t!==void 0&&t(r)},n,i),r}}class Vr extends ht{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new Be(e),this.intensity=t}dispose(){}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,this.groundColor!==void 0&&(t.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(t.object.distance=this.distance),this.angle!==void 0&&(t.object.angle=this.angle),this.decay!==void 0&&(t.object.decay=this.decay),this.penumbra!==void 0&&(t.object.penumbra=this.penumbra),this.shadow!==void 0&&(t.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(t.object.target=this.target.uuid),t}}class em extends Vr{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(ht.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Be(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}}const Ca=new ze,Pu=new G,Lu=new G;class Tl{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Pe(512,512),this.mapType=ti,this.map=null,this.mapPass=null,this.matrix=new ze,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new dl,this._frameExtents=new Pe(1,1),this._viewportCount=1,this._viewports=[new Ze(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,n=this.matrix;Pu.setFromMatrixPosition(e.matrixWorld),t.position.copy(Pu),Lu.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(Lu),t.updateMatrixWorld(),Ca.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Ca,t.coordinateSystem,t.reversedDepth),t.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Ca)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}class tm extends Tl{constructor(){super(new en(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){const t=this.camera,n=Os*2*e.angle*this.focus,i=this.mapSize.width/this.mapSize.height*this.aspect,r=e.distance||t.far;(n!==t.fov||i!==t.aspect||r!==t.far)&&(t.fov=n,t.aspect=i,t.far=r,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this}}class af extends Vr{constructor(e,t,n=0,i=Math.PI/3,r=0,o=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(ht.DEFAULT_UP),this.updateMatrix(),this.target=new ht,this.distance=n,this.angle=i,this.penumbra=r,this.decay=o,this.map=null,this.shadow=new tm}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}const Iu=new ze,ir=new G,Pa=new G;class nm extends Tl{constructor(){super(new en(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new Pe(4,2),this._viewportCount=6,this._viewports=[new Ze(2,1,1,1),new Ze(0,1,1,1),new Ze(3,1,1,1),new Ze(1,1,1,1),new Ze(3,0,1,1),new Ze(1,0,1,1)],this._cubeDirections=[new G(1,0,0),new G(-1,0,0),new G(0,0,1),new G(0,0,-1),new G(0,1,0),new G(0,-1,0)],this._cubeUps=[new G(0,1,0),new G(0,1,0),new G(0,1,0),new G(0,1,0),new G(0,0,1),new G(0,0,-1)]}updateMatrices(e,t=0){const n=this.camera,i=this.matrix,r=e.distance||n.far;r!==n.far&&(n.far=r,n.updateProjectionMatrix()),ir.setFromMatrixPosition(e.matrixWorld),n.position.copy(ir),Pa.copy(n.position),Pa.add(this._cubeDirections[t]),n.up.copy(this._cubeUps[t]),n.lookAt(Pa),n.updateMatrixWorld(),i.makeTranslation(-ir.x,-ir.y,-ir.z),Iu.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Iu,n.coordinateSystem,n.reversedDepth)}}class im extends Vr{constructor(e,t,n=0,i=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=i,this.shadow=new nm}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}}class $o extends Kh{constructor(e=-1,t=1,n=1,i=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=i,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,i,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let r=n-e,o=n+e,a=i+t,l=i-t;if(this.view!==null&&this.view.enabled){const c=(this.right-this.left)/this.view.fullWidth/this.zoom,u=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,o=r+c*this.view.width,a-=u*this.view.offsetY,l=a-u*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,l,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}class sm extends Tl{constructor(){super(new $o(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class cf extends Vr{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(ht.DEFAULT_UP),this.updateMatrix(),this.target=new ht,this.shadow=new sm}dispose(){this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}}class rm{constructor(){this.isSphericalHarmonics3=!0,this.coefficients=[];for(let e=0;e<9;e++)this.coefficients.push(new G)}set(e){for(let t=0;t<9;t++)this.coefficients[t].copy(e[t]);return this}zero(){for(let e=0;e<9;e++)this.coefficients[e].set(0,0,0);return this}getAt(e,t){const n=e.x,i=e.y,r=e.z,o=this.coefficients;return t.copy(o[0]).multiplyScalar(.282095),t.addScaledVector(o[1],.488603*i),t.addScaledVector(o[2],.488603*r),t.addScaledVector(o[3],.488603*n),t.addScaledVector(o[4],1.092548*(n*i)),t.addScaledVector(o[5],1.092548*(i*r)),t.addScaledVector(o[6],.315392*(3*r*r-1)),t.addScaledVector(o[7],1.092548*(n*r)),t.addScaledVector(o[8],.546274*(n*n-i*i)),t}getIrradianceAt(e,t){const n=e.x,i=e.y,r=e.z,o=this.coefficients;return t.copy(o[0]).multiplyScalar(.886227),t.addScaledVector(o[1],2*.511664*i),t.addScaledVector(o[2],2*.511664*r),t.addScaledVector(o[3],2*.511664*n),t.addScaledVector(o[4],2*.429043*n*i),t.addScaledVector(o[5],2*.429043*i*r),t.addScaledVector(o[6],.743125*r*r-.247708),t.addScaledVector(o[7],2*.429043*n*r),t.addScaledVector(o[8],.429043*(n*n-i*i)),t}add(e){for(let t=0;t<9;t++)this.coefficients[t].add(e.coefficients[t]);return this}addScaledSH(e,t){for(let n=0;n<9;n++)this.coefficients[n].addScaledVector(e.coefficients[n],t);return this}scale(e){for(let t=0;t<9;t++)this.coefficients[t].multiplyScalar(e);return this}lerp(e,t){for(let n=0;n<9;n++)this.coefficients[n].lerp(e.coefficients[n],t);return this}equals(e){for(let t=0;t<9;t++)if(!this.coefficients[t].equals(e.coefficients[t]))return!1;return!0}copy(e){return this.set(e.coefficients)}clone(){return new this.constructor().copy(this)}fromArray(e,t=0){const n=this.coefficients;for(let i=0;i<9;i++)n[i].fromArray(e,t+i*3);return this}toArray(e=[],t=0){const n=this.coefficients;for(let i=0;i<9;i++)n[i].toArray(e,t+i*3);return e}static getBasisAt(e,t){const n=e.x,i=e.y,r=e.z;t[0]=.282095,t[1]=.488603*i,t[2]=.488603*r,t[3]=.488603*n,t[4]=1.092548*n*i,t[5]=1.092548*i*r,t[6]=.315392*(3*r*r-1),t[7]=1.092548*n*r,t[8]=.546274*(n*n-i*i)}}class om extends Vr{constructor(e=new rm,t=1){super(void 0,t),this.isLightProbe=!0,this.sh=e}copy(e){return super.copy(e),this.sh.copy(e.sh),this}fromJSON(e){return this.intensity=e.intensity,this.sh.fromArray(e.sh),this}toJSON(e){const t=super.toJSON(e);return t.object.sh=this.sh.toArray(),t}}class br{static extractUrlBase(e){const t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}}class lf extends wt{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type="InstancedBufferGeometry",this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){const e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}}const La=new WeakMap;class am extends rs{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&console.warn("THREE.ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&console.warn("THREE.ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,i){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const r=this,o=vi.get(`image-bitmap:${e}`);if(o!==void 0){if(r.manager.itemStart(e),o.then){o.then(c=>{if(La.has(o)===!0)i&&i(La.get(o)),r.manager.itemError(e),r.manager.itemEnd(e);else return t&&t(c),r.manager.itemEnd(e),c});return}return setTimeout(function(){t&&t(o),r.manager.itemEnd(e)},0),o}const a={};a.credentials=this.crossOrigin==="anonymous"?"same-origin":"include",a.headers=this.requestHeader,a.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;const l=fetch(e,a).then(function(c){return c.blob()}).then(function(c){return createImageBitmap(c,Object.assign(r.options,{colorSpaceConversion:"none"}))}).then(function(c){return vi.add(`image-bitmap:${e}`,c),t&&t(c),r.manager.itemEnd(e),c}).catch(function(c){i&&i(c),La.set(l,c),vi.remove(`image-bitmap:${e}`),r.manager.itemError(e),r.manager.itemEnd(e)});vi.add(`image-bitmap:${e}`,l),r.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}}class cm extends en{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}}const wl="\\[\\]\\.:\\/",lm=new RegExp("["+wl+"]","g"),Al="[^"+wl+"]",um="[^"+wl.replace("\\.","")+"]",hm=/((?:WC+[\/:])*)/.source.replace("WC",Al),fm=/(WCOD+)?/.source.replace("WCOD",um),dm=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Al),pm=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Al),mm=new RegExp("^"+hm+fm+dm+pm+"$"),gm=["material","materials","bones","map"];class _m{constructor(e,t,n){const i=n||at.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,i)}getValue(e,t){this.bind();const n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(e,t)}setValue(e,t){const n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(e,t)}bind(){const e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){const e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}}class at{constructor(e,t,n){this.path=t,this.parsedPath=n||at.parseTrackName(t),this.node=at.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new at.Composite(e,t,n):new at(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(lm,"")}static parseTrackName(e){const t=mm.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);const n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){const r=n.nodeName.substring(i+1);gm.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){const n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){const n=function(r){for(let o=0;o<r.length;o++){const a=r[o];if(a.name===t||a.uuid===t)return a;const l=n(a.children);if(l)return l}return null},i=n(e.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)e[t++]=n[i]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++]}_setValue_array_setNeedsUpdate(e,t){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){const n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node;const t=this.parsedPath,n=t.objectName,i=t.propertyName;let r=t.propertyIndex;if(e||(e=at.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=t.objectIndex;switch(n){case"materials":if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let u=0;u<e.length;u++)if(e[u].name===c){c=u;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(c!==void 0){if(e[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[c]}}const o=e[i];if(o===void 0){const c=t.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+i+" but it wasn't found.",e);return}let a=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?a=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!e.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[r]!==void 0&&(r=e.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(l=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}at.Composite=_m;at.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};at.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};at.prototype.GetterByBindingType=[at.prototype._getValue_direct,at.prototype._getValue_array,at.prototype._getValue_arrayElement,at.prototype._getValue_toArray];at.prototype.SetterByBindingTypeAndVersioning=[[at.prototype._setValue_direct,at.prototype._setValue_direct_setNeedsUpdate,at.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[at.prototype._setValue_array,at.prototype._setValue_array_setNeedsUpdate,at.prototype._setValue_array_setMatrixWorldNeedsUpdate],[at.prototype._setValue_arrayElement,at.prototype._setValue_arrayElement_setNeedsUpdate,at.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[at.prototype._setValue_fromArray,at.prototype._setValue_fromArray_setNeedsUpdate,at.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];function Du(s,e,t,n){const i=vm(n);switch(t){case Uh:return s*e;case qo:return s*e/i.components*i.byteLength;case sl:return s*e/i.components*i.byteLength;case Fh:return s*e*2/i.components*i.byteLength;case rl:return s*e*2/i.components*i.byteLength;case Nh:return s*e*3/i.components*i.byteLength;case cn:return s*e*4/i.components*i.byteLength;case ol:return s*e*4/i.components*i.byteLength;case wo:case Ao:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case Ro:case Co:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case lc:case hc:return Math.max(s,16)*Math.max(e,8)/4;case cc:case uc:return Math.max(s,8)*Math.max(e,8)/2;case fc:case dc:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*8;case pc:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case mc:return Math.floor((s+3)/4)*Math.floor((e+3)/4)*16;case gc:return Math.floor((s+4)/5)*Math.floor((e+3)/4)*16;case _c:return Math.floor((s+4)/5)*Math.floor((e+4)/5)*16;case vc:return Math.floor((s+5)/6)*Math.floor((e+4)/5)*16;case xc:return Math.floor((s+5)/6)*Math.floor((e+5)/6)*16;case yc:return Math.floor((s+7)/8)*Math.floor((e+4)/5)*16;case Mc:return Math.floor((s+7)/8)*Math.floor((e+5)/6)*16;case Sc:return Math.floor((s+7)/8)*Math.floor((e+7)/8)*16;case bc:return Math.floor((s+9)/10)*Math.floor((e+4)/5)*16;case Ec:return Math.floor((s+9)/10)*Math.floor((e+5)/6)*16;case Tc:return Math.floor((s+9)/10)*Math.floor((e+7)/8)*16;case wc:return Math.floor((s+9)/10)*Math.floor((e+9)/10)*16;case Ac:return Math.floor((s+11)/12)*Math.floor((e+9)/10)*16;case Rc:return Math.floor((s+11)/12)*Math.floor((e+11)/12)*16;case Cc:case Pc:case Lc:return Math.ceil(s/4)*Math.ceil(e/4)*16;case Ic:case Dc:return Math.ceil(s/4)*Math.ceil(e/4)*8;case Uc:case Nc:return Math.ceil(s/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function vm(s){switch(s){case ti:case Ph:return{byteLength:1,components:1};case Tr:case Lh:case Vn:return{byteLength:2,components:1};case nl:case il:return{byteLength:2,components:4};case zi:case tl:case an:return{byteLength:4,components:1};case Ih:case Dh:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${s}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Zc}}));typeof window<"u"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Zc);function uf(){let s=null,e=!1,t=null,n=null;function i(r,o){t(r,o),n=s.requestAnimationFrame(i)}return{start:function(){e!==!0&&t!==null&&(n=s.requestAnimationFrame(i),e=!0)},stop:function(){s.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(r){t=r},setContext:function(r){s=r}}}function xm(s){const e=new WeakMap;function t(a,l){const c=a.array,u=a.usage,p=c.byteLength,d=s.createBuffer();s.bindBuffer(l,d),s.bufferData(l,c,u),a.onUploadCallback();let h;if(c instanceof Float32Array)h=s.FLOAT;else if(typeof Float16Array<"u"&&c instanceof Float16Array)h=s.HALF_FLOAT;else if(c instanceof Uint16Array)a.isFloat16BufferAttribute?h=s.HALF_FLOAT:h=s.UNSIGNED_SHORT;else if(c instanceof Int16Array)h=s.SHORT;else if(c instanceof Uint32Array)h=s.UNSIGNED_INT;else if(c instanceof Int32Array)h=s.INT;else if(c instanceof Int8Array)h=s.BYTE;else if(c instanceof Uint8Array)h=s.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)h=s.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:d,type:h,bytesPerElement:c.BYTES_PER_ELEMENT,version:a.version,size:p}}function n(a,l,c){const u=l.array,p=l.updateRanges;if(s.bindBuffer(c,a),p.length===0)s.bufferSubData(c,0,u);else{p.sort((h,m)=>h.start-m.start);let d=0;for(let h=1;h<p.length;h++){const m=p[d],_=p[h];_.start<=m.start+m.count+1?m.count=Math.max(m.count,_.start+_.count-m.start):(++d,p[d]=_)}p.length=d+1;for(let h=0,m=p.length;h<m;h++){const _=p[h];s.bufferSubData(c,_.start*u.BYTES_PER_ELEMENT,u,_.start,_.count)}l.clearUpdateRanges()}l.onUploadCallback()}function i(a){return a.isInterleavedBufferAttribute&&(a=a.data),e.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);const l=e.get(a);l&&(s.deleteBuffer(l.buffer),e.delete(a))}function o(a,l){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){const u=e.get(a);(!u||u.version<a.version)&&e.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}const c=e.get(a);if(c===void 0)e.set(a,t(a,l));else if(c.version<a.version){if(c.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,a,l),c.version=a.version}}return{get:i,remove:r,update:o}}var ym=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Mm=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Sm=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,bm=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Em=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Tm=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,wm=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Am=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Rm=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Cm=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Pm=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Lm=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Im=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Dm=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Um=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Nm=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Fm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Om=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Bm=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,zm=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,km=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Vm=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Hm=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Gm=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,Wm=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,Xm=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,qm=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Ym=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Km=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,jm=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,$m="gl_FragColor = linearToOutputTexel( gl_FragColor );",Jm=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Zm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,Qm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,e0=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,t0=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,n0=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,i0=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,s0=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,r0=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,o0=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,a0=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,c0=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,l0=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,u0=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,h0=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,f0=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,d0=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,p0=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,m0=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,g0=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,_0=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,v0=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,x0=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,y0=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,M0=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,S0=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,b0=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,E0=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,T0=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,w0=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,A0=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,R0=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,C0=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,P0=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,L0=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,I0=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,D0=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,U0=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,N0=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,F0=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,O0=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,B0=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,z0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,k0=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,V0=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,H0=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,G0=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,W0=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,X0=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,q0=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Y0=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,K0=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,j0=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,$0=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,J0=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Z0=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Q0=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,eg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,tg=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		float depth = unpackRGBAToDepth( texture2D( depths, uv ) );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			return step( depth, compare );
		#else
			return step( compare, depth );
		#endif
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow( sampler2D shadow, vec2 uv, float compare ) {
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		#ifdef USE_REVERSED_DEPTH_BUFFER
			float hard_shadow = step( distribution.x, compare );
		#else
			float hard_shadow = step( compare, distribution.x );
		#endif
		if ( hard_shadow != 1.0 ) {
			float distance = compare - distribution.x;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,ng=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,ig=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,sg=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,rg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,og=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,ag=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,cg=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,lg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,ug=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,hg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,fg=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,dg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,pg=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,mg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,gg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,_g=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,vg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const xg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,yg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Mg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Sg=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,bg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Eg=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Tg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,wg=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Ag=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Rg=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Cg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Pg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Lg=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Ig=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Dg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Ug=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Ng=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Fg=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Og=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Bg=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,zg=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,kg=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Vg=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Hg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Gg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,Wg=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Xg=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,qg=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Yg=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,Kg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,jg=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,$g=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Jg=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Zg=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Ke={alphahash_fragment:ym,alphahash_pars_fragment:Mm,alphamap_fragment:Sm,alphamap_pars_fragment:bm,alphatest_fragment:Em,alphatest_pars_fragment:Tm,aomap_fragment:wm,aomap_pars_fragment:Am,batching_pars_vertex:Rm,batching_vertex:Cm,begin_vertex:Pm,beginnormal_vertex:Lm,bsdfs:Im,iridescence_fragment:Dm,bumpmap_pars_fragment:Um,clipping_planes_fragment:Nm,clipping_planes_pars_fragment:Fm,clipping_planes_pars_vertex:Om,clipping_planes_vertex:Bm,color_fragment:zm,color_pars_fragment:km,color_pars_vertex:Vm,color_vertex:Hm,common:Gm,cube_uv_reflection_fragment:Wm,defaultnormal_vertex:Xm,displacementmap_pars_vertex:qm,displacementmap_vertex:Ym,emissivemap_fragment:Km,emissivemap_pars_fragment:jm,colorspace_fragment:$m,colorspace_pars_fragment:Jm,envmap_fragment:Zm,envmap_common_pars_fragment:Qm,envmap_pars_fragment:e0,envmap_pars_vertex:t0,envmap_physical_pars_fragment:f0,envmap_vertex:n0,fog_vertex:i0,fog_pars_vertex:s0,fog_fragment:r0,fog_pars_fragment:o0,gradientmap_pars_fragment:a0,lightmap_pars_fragment:c0,lights_lambert_fragment:l0,lights_lambert_pars_fragment:u0,lights_pars_begin:h0,lights_toon_fragment:d0,lights_toon_pars_fragment:p0,lights_phong_fragment:m0,lights_phong_pars_fragment:g0,lights_physical_fragment:_0,lights_physical_pars_fragment:v0,lights_fragment_begin:x0,lights_fragment_maps:y0,lights_fragment_end:M0,logdepthbuf_fragment:S0,logdepthbuf_pars_fragment:b0,logdepthbuf_pars_vertex:E0,logdepthbuf_vertex:T0,map_fragment:w0,map_pars_fragment:A0,map_particle_fragment:R0,map_particle_pars_fragment:C0,metalnessmap_fragment:P0,metalnessmap_pars_fragment:L0,morphinstance_vertex:I0,morphcolor_vertex:D0,morphnormal_vertex:U0,morphtarget_pars_vertex:N0,morphtarget_vertex:F0,normal_fragment_begin:O0,normal_fragment_maps:B0,normal_pars_fragment:z0,normal_pars_vertex:k0,normal_vertex:V0,normalmap_pars_fragment:H0,clearcoat_normal_fragment_begin:G0,clearcoat_normal_fragment_maps:W0,clearcoat_pars_fragment:X0,iridescence_pars_fragment:q0,opaque_fragment:Y0,packing:K0,premultiplied_alpha_fragment:j0,project_vertex:$0,dithering_fragment:J0,dithering_pars_fragment:Z0,roughnessmap_fragment:Q0,roughnessmap_pars_fragment:eg,shadowmap_pars_fragment:tg,shadowmap_pars_vertex:ng,shadowmap_vertex:ig,shadowmask_pars_fragment:sg,skinbase_vertex:rg,skinning_pars_vertex:og,skinning_vertex:ag,skinnormal_vertex:cg,specularmap_fragment:lg,specularmap_pars_fragment:ug,tonemapping_fragment:hg,tonemapping_pars_fragment:fg,transmission_fragment:dg,transmission_pars_fragment:pg,uv_pars_fragment:mg,uv_pars_vertex:gg,uv_vertex:_g,worldpos_vertex:vg,background_vert:xg,background_frag:yg,backgroundCube_vert:Mg,backgroundCube_frag:Sg,cube_vert:bg,cube_frag:Eg,depth_vert:Tg,depth_frag:wg,distanceRGBA_vert:Ag,distanceRGBA_frag:Rg,equirect_vert:Cg,equirect_frag:Pg,linedashed_vert:Lg,linedashed_frag:Ig,meshbasic_vert:Dg,meshbasic_frag:Ug,meshlambert_vert:Ng,meshlambert_frag:Fg,meshmatcap_vert:Og,meshmatcap_frag:Bg,meshnormal_vert:zg,meshnormal_frag:kg,meshphong_vert:Vg,meshphong_frag:Hg,meshphysical_vert:Gg,meshphysical_frag:Wg,meshtoon_vert:Xg,meshtoon_frag:qg,points_vert:Yg,points_frag:Kg,shadow_vert:jg,shadow_frag:$g,sprite_vert:Jg,sprite_frag:Zg},Me={common:{diffuse:{value:new Be(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ye},alphaMap:{value:null},alphaMapTransform:{value:new Ye},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ye}},envmap:{envMap:{value:null},envMapRotation:{value:new Ye},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ye}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ye}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ye},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ye},normalScale:{value:new Pe(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ye},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ye}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ye}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ye}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Be(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Be(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ye},alphaTest:{value:0},uvTransform:{value:new Ye}},sprite:{diffuse:{value:new Be(16777215)},opacity:{value:1},center:{value:new Pe(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ye},alphaMap:{value:null},alphaMapTransform:{value:new Ye},alphaTest:{value:0}}},$n={basic:{uniforms:Zt([Me.common,Me.specularmap,Me.envmap,Me.aomap,Me.lightmap,Me.fog]),vertexShader:Ke.meshbasic_vert,fragmentShader:Ke.meshbasic_frag},lambert:{uniforms:Zt([Me.common,Me.specularmap,Me.envmap,Me.aomap,Me.lightmap,Me.emissivemap,Me.bumpmap,Me.normalmap,Me.displacementmap,Me.fog,Me.lights,{emissive:{value:new Be(0)}}]),vertexShader:Ke.meshlambert_vert,fragmentShader:Ke.meshlambert_frag},phong:{uniforms:Zt([Me.common,Me.specularmap,Me.envmap,Me.aomap,Me.lightmap,Me.emissivemap,Me.bumpmap,Me.normalmap,Me.displacementmap,Me.fog,Me.lights,{emissive:{value:new Be(0)},specular:{value:new Be(1118481)},shininess:{value:30}}]),vertexShader:Ke.meshphong_vert,fragmentShader:Ke.meshphong_frag},standard:{uniforms:Zt([Me.common,Me.envmap,Me.aomap,Me.lightmap,Me.emissivemap,Me.bumpmap,Me.normalmap,Me.displacementmap,Me.roughnessmap,Me.metalnessmap,Me.fog,Me.lights,{emissive:{value:new Be(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ke.meshphysical_vert,fragmentShader:Ke.meshphysical_frag},toon:{uniforms:Zt([Me.common,Me.aomap,Me.lightmap,Me.emissivemap,Me.bumpmap,Me.normalmap,Me.displacementmap,Me.gradientmap,Me.fog,Me.lights,{emissive:{value:new Be(0)}}]),vertexShader:Ke.meshtoon_vert,fragmentShader:Ke.meshtoon_frag},matcap:{uniforms:Zt([Me.common,Me.bumpmap,Me.normalmap,Me.displacementmap,Me.fog,{matcap:{value:null}}]),vertexShader:Ke.meshmatcap_vert,fragmentShader:Ke.meshmatcap_frag},points:{uniforms:Zt([Me.points,Me.fog]),vertexShader:Ke.points_vert,fragmentShader:Ke.points_frag},dashed:{uniforms:Zt([Me.common,Me.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ke.linedashed_vert,fragmentShader:Ke.linedashed_frag},depth:{uniforms:Zt([Me.common,Me.displacementmap]),vertexShader:Ke.depth_vert,fragmentShader:Ke.depth_frag},normal:{uniforms:Zt([Me.common,Me.bumpmap,Me.normalmap,Me.displacementmap,{opacity:{value:1}}]),vertexShader:Ke.meshnormal_vert,fragmentShader:Ke.meshnormal_frag},sprite:{uniforms:Zt([Me.sprite,Me.fog]),vertexShader:Ke.sprite_vert,fragmentShader:Ke.sprite_frag},background:{uniforms:{uvTransform:{value:new Ye},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ke.background_vert,fragmentShader:Ke.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ye}},vertexShader:Ke.backgroundCube_vert,fragmentShader:Ke.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ke.cube_vert,fragmentShader:Ke.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ke.equirect_vert,fragmentShader:Ke.equirect_frag},distanceRGBA:{uniforms:Zt([Me.common,Me.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ke.distanceRGBA_vert,fragmentShader:Ke.distanceRGBA_frag},shadow:{uniforms:Zt([Me.lights,Me.fog,{color:{value:new Be(0)},opacity:{value:1}}]),vertexShader:Ke.shadow_vert,fragmentShader:Ke.shadow_frag}};$n.physical={uniforms:Zt([$n.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ye},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ye},clearcoatNormalScale:{value:new Pe(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ye},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ye},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ye},sheen:{value:0},sheenColor:{value:new Be(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ye},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ye},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ye},transmissionSamplerSize:{value:new Pe},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ye},attenuationDistance:{value:0},attenuationColor:{value:new Be(0)},specularColor:{value:new Be(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ye},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ye},anisotropyVector:{value:new Pe},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ye}}]),vertexShader:Ke.meshphysical_vert,fragmentShader:Ke.meshphysical_frag};const go={r:0,b:0,g:0},Yi=new vn,Qg=new ze;function e1(s,e,t,n,i,r,o){const a=new Be(0);let l=r===!0?0:1,c,u,p=null,d=0,h=null;function m(S){let b=S.isScene===!0?S.background:null;return b&&b.isTexture&&(b=(S.backgroundBlurriness>0?t:e).get(b)),b}function _(S){let b=!1;const A=m(S);A===null?f(a,l):A&&A.isColor&&(f(A,1),b=!0);const P=s.xr.getEnvironmentBlendMode();P==="additive"?n.buffers.color.setClear(0,0,0,1,o):P==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(s.autoClear||b)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),s.clear(s.autoClearColor,s.autoClearDepth,s.autoClearStencil))}function g(S,b){const A=m(b);A&&(A.isCubeTexture||A.mapping===Xo)?(u===void 0&&(u=new Et(new Ln(1,1,1),new ln({name:"BackgroundCubeMaterial",uniforms:Bs($n.backgroundCube.uniforms),vertexShader:$n.backgroundCube.vertexShader,fragmentShader:$n.backgroundCube.fragmentShader,side:nn,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(P,L,C){this.matrixWorld.copyPosition(C.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),i.update(u)),Yi.copy(b.backgroundRotation),Yi.x*=-1,Yi.y*=-1,Yi.z*=-1,A.isCubeTexture&&A.isRenderTargetTexture===!1&&(Yi.y*=-1,Yi.z*=-1),u.material.uniforms.envMap.value=A,u.material.uniforms.flipEnvMap.value=A.isCubeTexture&&A.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=b.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(Qg.makeRotationFromEuler(Yi)),u.material.toneMapped=et.getTransfer(A.colorSpace)!==lt,(p!==A||d!==A.version||h!==s.toneMapping)&&(u.material.needsUpdate=!0,p=A,d=A.version,h=s.toneMapping),u.layers.enableAll(),S.unshift(u,u.geometry,u.material,0,0,null)):A&&A.isTexture&&(c===void 0&&(c=new Et(new Ws(2,2),new ln({name:"BackgroundMaterial",uniforms:Bs($n.background.uniforms),vertexShader:$n.background.vertexShader,fragmentShader:$n.background.fragmentShader,side:yi,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),i.update(c)),c.material.uniforms.t2D.value=A,c.material.uniforms.backgroundIntensity.value=b.backgroundIntensity,c.material.toneMapped=et.getTransfer(A.colorSpace)!==lt,A.matrixAutoUpdate===!0&&A.updateMatrix(),c.material.uniforms.uvTransform.value.copy(A.matrix),(p!==A||d!==A.version||h!==s.toneMapping)&&(c.material.needsUpdate=!0,p=A,d=A.version,h=s.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null))}function f(S,b){S.getRGB(go,qh(s)),n.buffers.color.setClear(go.r,go.g,go.b,b,o)}function v(){u!==void 0&&(u.geometry.dispose(),u.material.dispose(),u=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(S,b=1){a.set(S),l=b,f(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(S){l=S,f(a,l)},render:_,addToRenderList:g,dispose:v}}function t1(s,e){const t=s.getParameter(s.MAX_VERTEX_ATTRIBS),n={},i=d(null);let r=i,o=!1;function a(M,w,O,I,R){let U=!1;const T=p(I,O,w);r!==T&&(r=T,c(r.object)),U=h(M,I,O,R),U&&m(M,I,O,R),R!==null&&e.update(R,s.ELEMENT_ARRAY_BUFFER),(U||o)&&(o=!1,b(M,w,O,I),R!==null&&s.bindBuffer(s.ELEMENT_ARRAY_BUFFER,e.get(R).buffer))}function l(){return s.createVertexArray()}function c(M){return s.bindVertexArray(M)}function u(M){return s.deleteVertexArray(M)}function p(M,w,O){const I=O.wireframe===!0;let R=n[M.id];R===void 0&&(R={},n[M.id]=R);let U=R[w.id];U===void 0&&(U={},R[w.id]=U);let T=U[I];return T===void 0&&(T=d(l()),U[I]=T),T}function d(M){const w=[],O=[],I=[];for(let R=0;R<t;R++)w[R]=0,O[R]=0,I[R]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:w,enabledAttributes:O,attributeDivisors:I,object:M,attributes:{},index:null}}function h(M,w,O,I){const R=r.attributes,U=w.attributes;let T=0;const D=O.getAttributes();for(const N in D)if(D[N].location>=0){const k=R[N];let Y=U[N];if(Y===void 0&&(N==="instanceMatrix"&&M.instanceMatrix&&(Y=M.instanceMatrix),N==="instanceColor"&&M.instanceColor&&(Y=M.instanceColor)),k===void 0||k.attribute!==Y||Y&&k.data!==Y.data)return!0;T++}return r.attributesNum!==T||r.index!==I}function m(M,w,O,I){const R={},U=w.attributes;let T=0;const D=O.getAttributes();for(const N in D)if(D[N].location>=0){let k=U[N];k===void 0&&(N==="instanceMatrix"&&M.instanceMatrix&&(k=M.instanceMatrix),N==="instanceColor"&&M.instanceColor&&(k=M.instanceColor));const Y={};Y.attribute=k,k&&k.data&&(Y.data=k.data),R[N]=Y,T++}r.attributes=R,r.attributesNum=T,r.index=I}function _(){const M=r.newAttributes;for(let w=0,O=M.length;w<O;w++)M[w]=0}function g(M){f(M,0)}function f(M,w){const O=r.newAttributes,I=r.enabledAttributes,R=r.attributeDivisors;O[M]=1,I[M]===0&&(s.enableVertexAttribArray(M),I[M]=1),R[M]!==w&&(s.vertexAttribDivisor(M,w),R[M]=w)}function v(){const M=r.newAttributes,w=r.enabledAttributes;for(let O=0,I=w.length;O<I;O++)w[O]!==M[O]&&(s.disableVertexAttribArray(O),w[O]=0)}function S(M,w,O,I,R,U,T){T===!0?s.vertexAttribIPointer(M,w,O,R,U):s.vertexAttribPointer(M,w,O,I,R,U)}function b(M,w,O,I){_();const R=I.attributes,U=O.getAttributes(),T=w.defaultAttributeValues;for(const D in U){const N=U[D];if(N.location>=0){let V=R[D];if(V===void 0&&(D==="instanceMatrix"&&M.instanceMatrix&&(V=M.instanceMatrix),D==="instanceColor"&&M.instanceColor&&(V=M.instanceColor)),V!==void 0){const k=V.normalized,Y=V.itemSize,j=e.get(V);if(j===void 0)continue;const q=j.buffer,ie=j.type,fe=j.bytesPerElement,J=ie===s.INT||ie===s.UNSIGNED_INT||V.gpuType===tl;if(V.isInterleavedBufferAttribute){const W=V.data,ee=W.stride,se=V.offset;if(W.isInstancedInterleavedBuffer){for(let oe=0;oe<N.locationSize;oe++)f(N.location+oe,W.meshPerAttribute);M.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=W.meshPerAttribute*W.count)}else for(let oe=0;oe<N.locationSize;oe++)g(N.location+oe);s.bindBuffer(s.ARRAY_BUFFER,q);for(let oe=0;oe<N.locationSize;oe++)S(N.location+oe,Y/N.locationSize,ie,k,ee*fe,(se+Y/N.locationSize*oe)*fe,J)}else{if(V.isInstancedBufferAttribute){for(let W=0;W<N.locationSize;W++)f(N.location+W,V.meshPerAttribute);M.isInstancedMesh!==!0&&I._maxInstanceCount===void 0&&(I._maxInstanceCount=V.meshPerAttribute*V.count)}else for(let W=0;W<N.locationSize;W++)g(N.location+W);s.bindBuffer(s.ARRAY_BUFFER,q);for(let W=0;W<N.locationSize;W++)S(N.location+W,Y/N.locationSize,ie,k,Y*fe,Y/N.locationSize*W*fe,J)}}else if(T!==void 0){const k=T[D];if(k!==void 0)switch(k.length){case 2:s.vertexAttrib2fv(N.location,k);break;case 3:s.vertexAttrib3fv(N.location,k);break;case 4:s.vertexAttrib4fv(N.location,k);break;default:s.vertexAttrib1fv(N.location,k)}}}}v()}function A(){C();for(const M in n){const w=n[M];for(const O in w){const I=w[O];for(const R in I)u(I[R].object),delete I[R];delete w[O]}delete n[M]}}function P(M){if(n[M.id]===void 0)return;const w=n[M.id];for(const O in w){const I=w[O];for(const R in I)u(I[R].object),delete I[R];delete w[O]}delete n[M.id]}function L(M){for(const w in n){const O=n[w];if(O[M.id]===void 0)continue;const I=O[M.id];for(const R in I)u(I[R].object),delete I[R];delete O[M.id]}}function C(){E(),o=!0,r!==i&&(r=i,c(r.object))}function E(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:a,reset:C,resetDefaultState:E,dispose:A,releaseStatesOfGeometry:P,releaseStatesOfProgram:L,initAttributes:_,enableAttribute:g,disableUnusedAttributes:v}}function n1(s,e,t){let n;function i(c){n=c}function r(c,u){s.drawArrays(n,c,u),t.update(u,n,1)}function o(c,u,p){p!==0&&(s.drawArraysInstanced(n,c,u,p),t.update(u,n,p))}function a(c,u,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,u,0,p);let h=0;for(let m=0;m<p;m++)h+=u[m];t.update(h,n,1)}function l(c,u,p,d){if(p===0)return;const h=e.get("WEBGL_multi_draw");if(h===null)for(let m=0;m<c.length;m++)o(c[m],u[m],d[m]);else{h.multiDrawArraysInstancedWEBGL(n,c,0,u,0,d,0,p);let m=0;for(let _=0;_<p;_++)m+=u[_]*d[_];t.update(m,n,1)}}this.setMode=i,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=l}function i1(s,e,t,n){let i;function r(){if(i!==void 0)return i;if(e.has("EXT_texture_filter_anisotropic")===!0){const L=e.get("EXT_texture_filter_anisotropic");i=s.getParameter(L.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function o(L){return!(L!==cn&&n.convert(L)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(L){const C=L===Vn&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(L!==ti&&n.convert(L)!==s.getParameter(s.IMPLEMENTATION_COLOR_READ_TYPE)&&L!==an&&!C)}function l(L){if(L==="highp"){if(s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.HIGH_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.HIGH_FLOAT).precision>0)return"highp";L="mediump"}return L==="mediump"&&s.getShaderPrecisionFormat(s.VERTEX_SHADER,s.MEDIUM_FLOAT).precision>0&&s.getShaderPrecisionFormat(s.FRAGMENT_SHADER,s.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=t.precision!==void 0?t.precision:"highp";const u=l(c);u!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",u,"instead."),c=u);const p=t.logarithmicDepthBuffer===!0,d=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),h=s.getParameter(s.MAX_TEXTURE_IMAGE_UNITS),m=s.getParameter(s.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=s.getParameter(s.MAX_TEXTURE_SIZE),g=s.getParameter(s.MAX_CUBE_MAP_TEXTURE_SIZE),f=s.getParameter(s.MAX_VERTEX_ATTRIBS),v=s.getParameter(s.MAX_VERTEX_UNIFORM_VECTORS),S=s.getParameter(s.MAX_VARYING_VECTORS),b=s.getParameter(s.MAX_FRAGMENT_UNIFORM_VECTORS),A=m>0,P=s.getParameter(s.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:o,textureTypeReadable:a,precision:c,logarithmicDepthBuffer:p,reversedDepthBuffer:d,maxTextures:h,maxVertexTextures:m,maxTextureSize:_,maxCubemapSize:g,maxAttributes:f,maxVertexUniforms:v,maxVaryings:S,maxFragmentUniforms:b,vertexTextures:A,maxSamples:P}}function s1(s){const e=this;let t=null,n=0,i=!1,r=!1;const o=new Ji,a=new Ye,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(p,d){const h=p.length!==0||d||n!==0||i;return i=d,n=p.length,h},this.beginShadows=function(){r=!0,u(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(p,d){t=u(p,d,0)},this.setState=function(p,d,h){const m=p.clippingPlanes,_=p.clipIntersection,g=p.clipShadows,f=s.get(p);if(!i||m===null||m.length===0||r&&!g)r?u(null):c();else{const v=r?0:n,S=v*4;let b=f.clippingState||null;l.value=b,b=u(m,d,S,h);for(let A=0;A!==S;++A)b[A]=t[A];f.clippingState=b,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=v}};function c(){l.value!==t&&(l.value=t,l.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function u(p,d,h,m){const _=p!==null?p.length:0;let g=null;if(_!==0){if(g=l.value,m!==!0||g===null){const f=h+_*4,v=d.matrixWorldInverse;a.getNormalMatrix(v),(g===null||g.length<f)&&(g=new Float32Array(f));for(let S=0,b=h;S!==_;++S,b+=4)o.copy(p[S]).applyMatrix4(v,a),o.normal.toArray(g,b),g[b+3]=o.constant}l.value=g,l.needsUpdate=!0}return e.numPlanes=_,e.numIntersection=0,g}}function r1(s){let e=new WeakMap;function t(o,a){return a===Oo?o.mapping=Ns:a===ac&&(o.mapping=Fs),o}function n(o){if(o&&o.isTexture){const a=o.mapping;if(a===Oo||a===ac)if(e.has(o)){const l=e.get(o).texture;return t(l,o.mapping)}else{const l=o.image;if(l&&l.height>0){const c=new hp(l.height);return c.fromEquirectangularTexture(s,o),e.set(o,c),o.addEventListener("dispose",i),t(c.texture,o.mapping)}else return null}}return o}function i(o){const a=o.target;a.removeEventListener("dispose",i);const l=e.get(a);l!==void 0&&(e.delete(a),l.dispose())}function r(){e=new WeakMap}return{get:n,dispose:r}}const Rs=4,Uu=[.125,.215,.35,.446,.526,.582],ts=20,Ia=new $o,Nu=new Be;let Da=null,Ua=0,Na=0,Fa=!1;const Zi=(1+Math.sqrt(5))/2,Ss=1/Zi,Fu=[new G(-Zi,Ss,0),new G(Zi,Ss,0),new G(-Ss,0,Zi),new G(Ss,0,Zi),new G(0,Zi,-Ss),new G(0,Zi,Ss),new G(-1,1,-1),new G(1,1,-1),new G(-1,1,1),new G(1,1,1)],o1=new G;class Ou{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(e,t=0,n=.1,i=100,r={}){const{size:o=256,position:a=o1}=r;Da=this._renderer.getRenderTarget(),Ua=this._renderer.getActiveCubeFace(),Na=this._renderer.getActiveMipmapLevel(),Fa=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(o);const l=this._allocateTargets();return l.depthBuffer=!0,this._sceneToCubeUV(e,n,i,l,a),t>0&&this._blur(l,0,0,t),this._applyPMREM(l),this._cleanup(l),l}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ku(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=zu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodPlanes.length;e++)this._lodPlanes[e].dispose()}_cleanup(e){this._renderer.setRenderTarget(Da,Ua,Na),this._renderer.xr.enabled=Fa,e.scissorTest=!1,_o(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===Ns||e.mapping===Fs?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Da=this._renderer.getRenderTarget(),Ua=this._renderer.getActiveCubeFace(),Na=this._renderer.getActiveMipmapLevel(),Fa=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:Rt,minFilter:Rt,generateMipmaps:!1,type:Vn,format:cn,colorSpace:Kt,depthBuffer:!1},i=Bu(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Bu(e,t,n);const{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=a1(r)),this._blurMaterial=c1(r,e,t)}return i}_compileMaterial(e){const t=new Et(this._lodPlanes[0],e);this._renderer.compile(t,Ia)}_sceneToCubeUV(e,t,n,i,r){const l=new en(90,1,t,n),c=[1,-1,1,1,1,1],u=[1,1,1,-1,-1,-1],p=this._renderer,d=p.autoClear,h=p.toneMapping;p.getClearColor(Nu),p.toneMapping=Oi,p.autoClear=!1,p.state.buffers.depth.getReversed()&&(p.setRenderTarget(i),p.clearDepth(),p.setRenderTarget(null));const _=new Ui({name:"PMREM.Background",side:nn,depthWrite:!1,depthTest:!1}),g=new Et(new Ln,_);let f=!1;const v=e.background;v?v.isColor&&(_.color.copy(v),e.background=null,f=!0):(_.color.copy(Nu),f=!0);for(let S=0;S<6;S++){const b=S%3;b===0?(l.up.set(0,c[S],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x+u[S],r.y,r.z)):b===1?(l.up.set(0,0,c[S]),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y+u[S],r.z)):(l.up.set(0,c[S],0),l.position.set(r.x,r.y,r.z),l.lookAt(r.x,r.y,r.z+u[S]));const A=this._cubeSize;_o(i,b*A,S>2?A:0,A,A),p.setRenderTarget(i),f&&p.render(g,l),p.render(e,l)}g.geometry.dispose(),g.material.dispose(),p.toneMapping=h,p.autoClear=d,e.background=v}_textureToCubeUV(e,t){const n=this._renderer,i=e.mapping===Ns||e.mapping===Fs;i?(this._cubemapMaterial===null&&(this._cubemapMaterial=ku()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=zu());const r=i?this._cubemapMaterial:this._equirectMaterial,o=new Et(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=e;const l=this._cubeSize;_o(t,0,0,3*l,2*l),n.setRenderTarget(t),n.render(o,Ia)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const i=this._lodPlanes.length;for(let r=1;r<i;r++){const o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Fu[(i-r-1)%Fu.length];this._blur(e,r-1,r,o,a)}t.autoClear=n}_blur(e,t,n,i,r){const o=this._pingPongRenderTarget;this._halfBlur(e,o,t,n,i,"latitudinal",r),this._halfBlur(o,e,n,n,i,"longitudinal",r)}_halfBlur(e,t,n,i,r,o,a){const l=this._renderer,c=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");const u=3,p=new Et(this._lodPlanes[i],c),d=c.uniforms,h=this._sizeLods[n]-1,m=isFinite(r)?Math.PI/(2*h):2*Math.PI/(2*ts-1),_=r/m,g=isFinite(r)?1+Math.floor(u*_):ts;g>ts&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${ts}`);const f=[];let v=0;for(let L=0;L<ts;++L){const C=L/_,E=Math.exp(-C*C/2);f.push(E),L===0?v+=E:L<g&&(v+=2*E)}for(let L=0;L<f.length;L++)f[L]=f[L]/v;d.envMap.value=e.texture,d.samples.value=g,d.weights.value=f,d.latitudinal.value=o==="latitudinal",a&&(d.poleAxis.value=a);const{_lodMax:S}=this;d.dTheta.value=m,d.mipInt.value=S-n;const b=this._sizeLods[i],A=3*b*(i>S-Rs?i-S+Rs:0),P=4*(this._cubeSize-b);_o(t,A,P,3*b,2*b),l.setRenderTarget(t),l.render(p,Ia)}}function a1(s){const e=[],t=[],n=[];let i=s;const r=s-Rs+1+Uu.length;for(let o=0;o<r;o++){const a=Math.pow(2,i);t.push(a);let l=1/a;o>s-Rs?l=Uu[o-s+Rs-1]:o===0&&(l=0),n.push(l);const c=1/(a-2),u=-c,p=1+c,d=[u,u,p,u,p,p,u,u,p,p,u,p],h=6,m=6,_=3,g=2,f=1,v=new Float32Array(_*m*h),S=new Float32Array(g*m*h),b=new Float32Array(f*m*h);for(let P=0;P<h;P++){const L=P%3*2/3-1,C=P>2?0:-1,E=[L,C,0,L+2/3,C,0,L+2/3,C+1,0,L,C,0,L+2/3,C+1,0,L,C+1,0];v.set(E,_*m*P),S.set(d,g*m*P);const M=[P,P,P,P,P,P];b.set(M,f*m*P)}const A=new wt;A.setAttribute("position",new Ft(v,_)),A.setAttribute("uv",new Ft(S,g)),A.setAttribute("faceIndex",new Ft(b,f)),e.push(A),i>Rs&&i--}return{lodPlanes:e,sizeLods:t,sigmas:n}}function Bu(s,e,t){const n=new ki(s,e,t);return n.texture.mapping=Xo,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function _o(s,e,t,n,i){s.viewport.set(e,t,n,i),s.scissor.set(e,t,n,i)}function c1(s,e,t){const n=new Float32Array(ts),i=new G(0,1,0);return new ln({name:"SphericalGaussianBlur",defines:{n:ts,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${s}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:Rl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Fi,depthTest:!1,depthWrite:!1})}function zu(){return new ln({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Rl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Fi,depthTest:!1,depthWrite:!1})}function ku(){return new ln({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Rl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Fi,depthTest:!1,depthWrite:!1})}function Rl(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function l1(s){let e=new WeakMap,t=null;function n(a){if(a&&a.isTexture){const l=a.mapping,c=l===Oo||l===ac,u=l===Ns||l===Fs;if(c||u){let p=e.get(a);const d=p!==void 0?p.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==d)return t===null&&(t=new Ou(s)),p=c?t.fromEquirectangular(a,p):t.fromCubemap(a,p),p.texture.pmremVersion=a.pmremVersion,e.set(a,p),p.texture;if(p!==void 0)return p.texture;{const h=a.image;return c&&h&&h.height>0||u&&h&&i(h)?(t===null&&(t=new Ou(s)),p=c?t.fromEquirectangular(a):t.fromCubemap(a),p.texture.pmremVersion=a.pmremVersion,e.set(a,p),a.addEventListener("dispose",r),p.texture):null}}}return a}function i(a){let l=0;const c=6;for(let u=0;u<c;u++)a[u]!==void 0&&l++;return l===c}function r(a){const l=a.target;l.removeEventListener("dispose",r);const c=e.get(l);c!==void 0&&(e.delete(l),c.dispose())}function o(){e=new WeakMap,t!==null&&(t.dispose(),t=null)}return{get:n,dispose:o}}function u1(s){const e={};function t(n){if(e[n]!==void 0)return e[n];let i;switch(n){case"WEBGL_depth_texture":i=s.getExtension("WEBGL_depth_texture")||s.getExtension("MOZ_WEBGL_depth_texture")||s.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":i=s.getExtension("EXT_texture_filter_anisotropic")||s.getExtension("MOZ_EXT_texture_filter_anisotropic")||s.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":i=s.getExtension("WEBGL_compressed_texture_s3tc")||s.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":i=s.getExtension("WEBGL_compressed_texture_pvrtc")||s.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:i=s.getExtension(n)}return e[n]=i,i}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const i=t(n);return i===null&&Ir("THREE.WebGLRenderer: "+n+" extension not supported."),i}}}function h1(s,e,t,n){const i={},r=new WeakMap;function o(p){const d=p.target;d.index!==null&&e.remove(d.index);for(const m in d.attributes)e.remove(d.attributes[m]);d.removeEventListener("dispose",o),delete i[d.id];const h=r.get(d);h&&(e.remove(h),r.delete(d)),n.releaseStatesOfGeometry(d),d.isInstancedBufferGeometry===!0&&delete d._maxInstanceCount,t.memory.geometries--}function a(p,d){return i[d.id]===!0||(d.addEventListener("dispose",o),i[d.id]=!0,t.memory.geometries++),d}function l(p){const d=p.attributes;for(const h in d)e.update(d[h],s.ARRAY_BUFFER)}function c(p){const d=[],h=p.index,m=p.attributes.position;let _=0;if(h!==null){const v=h.array;_=h.version;for(let S=0,b=v.length;S<b;S+=3){const A=v[S+0],P=v[S+1],L=v[S+2];d.push(A,P,P,L,L,A)}}else if(m!==void 0){const v=m.array;_=m.version;for(let S=0,b=v.length/3-1;S<b;S+=3){const A=S+0,P=S+1,L=S+2;d.push(A,P,P,L,L,A)}}else return;const g=new(zh(d)?Xh:Wh)(d,1);g.version=_;const f=r.get(p);f&&e.remove(f),r.set(p,g)}function u(p){const d=r.get(p);if(d){const h=p.index;h!==null&&d.version<h.version&&c(p)}else c(p);return r.get(p)}return{get:a,update:l,getWireframeAttribute:u}}function f1(s,e,t){let n;function i(d){n=d}let r,o;function a(d){r=d.type,o=d.bytesPerElement}function l(d,h){s.drawElements(n,h,r,d*o),t.update(h,n,1)}function c(d,h,m){m!==0&&(s.drawElementsInstanced(n,h,r,d*o,m),t.update(h,n,m))}function u(d,h,m){if(m===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,h,0,r,d,0,m);let g=0;for(let f=0;f<m;f++)g+=h[f];t.update(g,n,1)}function p(d,h,m,_){if(m===0)return;const g=e.get("WEBGL_multi_draw");if(g===null)for(let f=0;f<d.length;f++)c(d[f]/o,h[f],_[f]);else{g.multiDrawElementsInstancedWEBGL(n,h,0,r,d,0,_,0,m);let f=0;for(let v=0;v<m;v++)f+=h[v]*_[v];t.update(f,n,1)}}this.setMode=i,this.setIndex=a,this.render=l,this.renderInstances=c,this.renderMultiDraw=u,this.renderMultiDrawInstances=p}function d1(s){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(t.calls++,o){case s.TRIANGLES:t.triangles+=a*(r/3);break;case s.LINES:t.lines+=a*(r/2);break;case s.LINE_STRIP:t.lines+=a*(r-1);break;case s.LINE_LOOP:t.lines+=a*r;break;case s.POINTS:t.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function i(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:i,update:n}}function p1(s,e,t){const n=new WeakMap,i=new Ze;function r(o,a,l){const c=o.morphTargetInfluences,u=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,p=u!==void 0?u.length:0;let d=n.get(a);if(d===void 0||d.count!==p){let M=function(){C.dispose(),n.delete(a),a.removeEventListener("dispose",M)};var h=M;d!==void 0&&d.texture.dispose();const m=a.morphAttributes.position!==void 0,_=a.morphAttributes.normal!==void 0,g=a.morphAttributes.color!==void 0,f=a.morphAttributes.position||[],v=a.morphAttributes.normal||[],S=a.morphAttributes.color||[];let b=0;m===!0&&(b=1),_===!0&&(b=2),g===!0&&(b=3);let A=a.attributes.position.count*b,P=1;A>e.maxTextureSize&&(P=Math.ceil(A/e.maxTextureSize),A=e.maxTextureSize);const L=new Float32Array(A*P*4*p),C=new kh(L,A,P,p);C.type=an,C.needsUpdate=!0;const E=b*4;for(let w=0;w<p;w++){const O=f[w],I=v[w],R=S[w],U=A*P*4*w;for(let T=0;T<O.count;T++){const D=T*E;m===!0&&(i.fromBufferAttribute(O,T),L[U+D+0]=i.x,L[U+D+1]=i.y,L[U+D+2]=i.z,L[U+D+3]=0),_===!0&&(i.fromBufferAttribute(I,T),L[U+D+4]=i.x,L[U+D+5]=i.y,L[U+D+6]=i.z,L[U+D+7]=0),g===!0&&(i.fromBufferAttribute(R,T),L[U+D+8]=i.x,L[U+D+9]=i.y,L[U+D+10]=i.z,L[U+D+11]=R.itemSize===4?i.w:1)}}d={count:p,texture:C,size:new Pe(A,P)},n.set(a,d),a.addEventListener("dispose",M)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)l.getUniforms().setValue(s,"morphTexture",o.morphTexture,t);else{let m=0;for(let g=0;g<c.length;g++)m+=c[g];const _=a.morphTargetsRelative?1:1-m;l.getUniforms().setValue(s,"morphTargetBaseInfluence",_),l.getUniforms().setValue(s,"morphTargetInfluences",c)}l.getUniforms().setValue(s,"morphTargetsTexture",d.texture,t),l.getUniforms().setValue(s,"morphTargetsTextureSize",d.size)}return{update:r}}function m1(s,e,t,n){let i=new WeakMap;function r(l){const c=n.render.frame,u=l.geometry,p=e.get(l,u);if(i.get(p)!==c&&(e.update(p),i.set(p,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",a)===!1&&l.addEventListener("dispose",a),i.get(l)!==c&&(t.update(l.instanceMatrix,s.ARRAY_BUFFER),l.instanceColor!==null&&t.update(l.instanceColor,s.ARRAY_BUFFER),i.set(l,c))),l.isSkinnedMesh){const d=l.skeleton;i.get(d)!==c&&(d.update(),i.set(d,c))}return p}function o(){i=new WeakMap}function a(l){const c=l.target;c.removeEventListener("dispose",a),t.remove(c.instanceMatrix),c.instanceColor!==null&&t.remove(c.instanceColor)}return{update:r,dispose:o}}const hf=new Nt,Vu=new gl(1,1),ff=new kh,df=new Vh,pf=new jh,Hu=[],Gu=[],Wu=new Float32Array(16),Xu=new Float32Array(9),qu=new Float32Array(4);function Ys(s,e,t){const n=s[0];if(n<=0||n>0)return s;const i=e*t;let r=Hu[i];if(r===void 0&&(r=new Float32Array(i),Hu[i]=r),e!==0){n.toArray(r,0);for(let o=1,a=0;o!==e;++o)a+=t,s[o].toArray(r,a)}return r}function Ot(s,e){if(s.length!==e.length)return!1;for(let t=0,n=s.length;t<n;t++)if(s[t]!==e[t])return!1;return!0}function Bt(s,e){for(let t=0,n=e.length;t<n;t++)s[t]=e[t]}function Jo(s,e){let t=Gu[e];t===void 0&&(t=new Int32Array(e),Gu[e]=t);for(let n=0;n!==e;++n)t[n]=s.allocateTextureUnit();return t}function g1(s,e){const t=this.cache;t[0]!==e&&(s.uniform1f(this.addr,e),t[0]=e)}function _1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;s.uniform2fv(this.addr,e),Bt(t,e)}}function v1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(s.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Ot(t,e))return;s.uniform3fv(this.addr,e),Bt(t,e)}}function x1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;s.uniform4fv(this.addr,e),Bt(t,e)}}function y1(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(Ot(t,e))return;s.uniformMatrix2fv(this.addr,!1,e),Bt(t,e)}else{if(Ot(t,n))return;qu.set(n),s.uniformMatrix2fv(this.addr,!1,qu),Bt(t,n)}}function M1(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(Ot(t,e))return;s.uniformMatrix3fv(this.addr,!1,e),Bt(t,e)}else{if(Ot(t,n))return;Xu.set(n),s.uniformMatrix3fv(this.addr,!1,Xu),Bt(t,n)}}function S1(s,e){const t=this.cache,n=e.elements;if(n===void 0){if(Ot(t,e))return;s.uniformMatrix4fv(this.addr,!1,e),Bt(t,e)}else{if(Ot(t,n))return;Wu.set(n),s.uniformMatrix4fv(this.addr,!1,Wu),Bt(t,n)}}function b1(s,e){const t=this.cache;t[0]!==e&&(s.uniform1i(this.addr,e),t[0]=e)}function E1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;s.uniform2iv(this.addr,e),Bt(t,e)}}function T1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ot(t,e))return;s.uniform3iv(this.addr,e),Bt(t,e)}}function w1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;s.uniform4iv(this.addr,e),Bt(t,e)}}function A1(s,e){const t=this.cache;t[0]!==e&&(s.uniform1ui(this.addr,e),t[0]=e)}function R1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(s.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Ot(t,e))return;s.uniform2uiv(this.addr,e),Bt(t,e)}}function C1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(s.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Ot(t,e))return;s.uniform3uiv(this.addr,e),Bt(t,e)}}function P1(s,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(s.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Ot(t,e))return;s.uniform4uiv(this.addr,e),Bt(t,e)}}function L1(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i);let r;this.type===s.SAMPLER_2D_SHADOW?(Vu.compareFunction=Bh,r=Vu):r=hf,t.setTexture2D(e||r,i)}function I1(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTexture3D(e||df,i)}function D1(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTextureCube(e||pf,i)}function U1(s,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(s.uniform1i(this.addr,i),n[0]=i),t.setTexture2DArray(e||ff,i)}function N1(s){switch(s){case 5126:return g1;case 35664:return _1;case 35665:return v1;case 35666:return x1;case 35674:return y1;case 35675:return M1;case 35676:return S1;case 5124:case 35670:return b1;case 35667:case 35671:return E1;case 35668:case 35672:return T1;case 35669:case 35673:return w1;case 5125:return A1;case 36294:return R1;case 36295:return C1;case 36296:return P1;case 35678:case 36198:case 36298:case 36306:case 35682:return L1;case 35679:case 36299:case 36307:return I1;case 35680:case 36300:case 36308:case 36293:return D1;case 36289:case 36303:case 36311:case 36292:return U1}}function F1(s,e){s.uniform1fv(this.addr,e)}function O1(s,e){const t=Ys(e,this.size,2);s.uniform2fv(this.addr,t)}function B1(s,e){const t=Ys(e,this.size,3);s.uniform3fv(this.addr,t)}function z1(s,e){const t=Ys(e,this.size,4);s.uniform4fv(this.addr,t)}function k1(s,e){const t=Ys(e,this.size,4);s.uniformMatrix2fv(this.addr,!1,t)}function V1(s,e){const t=Ys(e,this.size,9);s.uniformMatrix3fv(this.addr,!1,t)}function H1(s,e){const t=Ys(e,this.size,16);s.uniformMatrix4fv(this.addr,!1,t)}function G1(s,e){s.uniform1iv(this.addr,e)}function W1(s,e){s.uniform2iv(this.addr,e)}function X1(s,e){s.uniform3iv(this.addr,e)}function q1(s,e){s.uniform4iv(this.addr,e)}function Y1(s,e){s.uniform1uiv(this.addr,e)}function K1(s,e){s.uniform2uiv(this.addr,e)}function j1(s,e){s.uniform3uiv(this.addr,e)}function $1(s,e){s.uniform4uiv(this.addr,e)}function J1(s,e,t){const n=this.cache,i=e.length,r=Jo(t,i);Ot(n,r)||(s.uniform1iv(this.addr,r),Bt(n,r));for(let o=0;o!==i;++o)t.setTexture2D(e[o]||hf,r[o])}function Z1(s,e,t){const n=this.cache,i=e.length,r=Jo(t,i);Ot(n,r)||(s.uniform1iv(this.addr,r),Bt(n,r));for(let o=0;o!==i;++o)t.setTexture3D(e[o]||df,r[o])}function Q1(s,e,t){const n=this.cache,i=e.length,r=Jo(t,i);Ot(n,r)||(s.uniform1iv(this.addr,r),Bt(n,r));for(let o=0;o!==i;++o)t.setTextureCube(e[o]||pf,r[o])}function e_(s,e,t){const n=this.cache,i=e.length,r=Jo(t,i);Ot(n,r)||(s.uniform1iv(this.addr,r),Bt(n,r));for(let o=0;o!==i;++o)t.setTexture2DArray(e[o]||ff,r[o])}function t_(s){switch(s){case 5126:return F1;case 35664:return O1;case 35665:return B1;case 35666:return z1;case 35674:return k1;case 35675:return V1;case 35676:return H1;case 5124:case 35670:return G1;case 35667:case 35671:return W1;case 35668:case 35672:return X1;case 35669:case 35673:return q1;case 5125:return Y1;case 36294:return K1;case 36295:return j1;case 36296:return $1;case 35678:case 36198:case 36298:case 36306:case 35682:return J1;case 35679:case 36299:case 36307:return Z1;case 35680:case 36300:case 36308:case 36293:return Q1;case 36289:case 36303:case 36311:case 36292:return e_}}class n_{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=N1(t.type)}}class i_{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=t_(t.type)}}class s_{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const i=this.seq;for(let r=0,o=i.length;r!==o;++r){const a=i[r];a.setValue(e,t[a.id],n)}}}const Oa=/(\w+)(\])?(\[|\.)?/g;function Yu(s,e){s.seq.push(e),s.map[e.id]=e}function r_(s,e,t){const n=s.name,i=n.length;for(Oa.lastIndex=0;;){const r=Oa.exec(n),o=Oa.lastIndex;let a=r[1];const l=r[2]==="]",c=r[3];if(l&&(a=a|0),c===void 0||c==="["&&o+2===i){Yu(t,c===void 0?new n_(a,s,e):new i_(a,s,e));break}else{let p=t.map[a];p===void 0&&(p=new s_(a),Yu(t,p)),t=p}}}class Po{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let i=0;i<n;++i){const r=e.getActiveUniform(t,i),o=e.getUniformLocation(t,r.name);r_(r,o,this)}}setValue(e,t,n,i){const r=this.map[t];r!==void 0&&r.setValue(e,n,i)}setOptional(e,t,n){const i=t[n];i!==void 0&&this.setValue(e,n,i)}static upload(e,t,n,i){for(let r=0,o=t.length;r!==o;++r){const a=t[r],l=n[a.id];l.needsUpdate!==!1&&a.setValue(e,l.value,i)}}static seqWithValue(e,t){const n=[];for(let i=0,r=e.length;i!==r;++i){const o=e[i];o.id in t&&n.push(o)}return n}}function Ku(s,e,t){const n=s.createShader(e);return s.shaderSource(n,t),s.compileShader(n),n}const o_=37297;let a_=0;function c_(s,e){const t=s.split(`
`),n=[],i=Math.max(e-6,0),r=Math.min(e+6,t.length);for(let o=i;o<r;o++){const a=o+1;n.push(`${a===e?">":" "} ${a}: ${t[o]}`)}return n.join(`
`)}const ju=new Ye;function l_(s){et._getMatrix(ju,et.workingColorSpace,s);const e=`mat3( ${ju.elements.map(t=>t.toFixed(4))} )`;switch(et.getTransfer(s)){case zo:return[e,"LinearTransferOETF"];case lt:return[e,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",s),[e,"LinearTransferOETF"]}}function $u(s,e,t){const n=s.getShaderParameter(e,s.COMPILE_STATUS),r=(s.getShaderInfoLog(e)||"").trim();if(n&&r==="")return"";const o=/ERROR: 0:(\d+)/.exec(r);if(o){const a=parseInt(o[1]);return t.toUpperCase()+`

`+r+`

`+c_(s.getShaderSource(e),a)}else return r}function u_(s,e){const t=l_(e);return[`vec4 ${s}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}function h_(s,e){let t;switch(e){case rd:t="Linear";break;case od:t="Reinhard";break;case ad:t="Cineon";break;case Ah:t="ACESFilmic";break;case ld:t="AgX";break;case ud:t="Neutral";break;case cd:t="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",e),t="Linear"}return"vec3 "+s+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const vo=new G;function f_(){et.getLuminanceCoefficients(vo);const s=vo.x.toFixed(4),e=vo.y.toFixed(4),t=vo.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${s}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function d_(s){return[s.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",s.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(mr).join(`
`)}function p_(s){const e=[];for(const t in s){const n=s[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function m_(s,e){const t={},n=s.getProgramParameter(e,s.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const r=s.getActiveAttrib(e,i),o=r.name;let a=1;r.type===s.FLOAT_MAT2&&(a=2),r.type===s.FLOAT_MAT3&&(a=3),r.type===s.FLOAT_MAT4&&(a=4),t[o]={type:r.type,location:s.getAttribLocation(e,o),locationSize:a}}return t}function mr(s){return s!==""}function Ju(s,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return s.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function Zu(s,e){return s.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const g_=/^[ \t]*#include +<([\w\d./]+)>/gm;function Vc(s){return s.replace(g_,v_)}const __=new Map;function v_(s,e){let t=Ke[e];if(t===void 0){const n=__.get(e);if(n!==void 0)t=Ke[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,n);else throw new Error("Can not resolve #include <"+e+">")}return Vc(t)}const x_=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Qu(s){return s.replace(x_,y_)}function y_(s,e,t,n){let i="";for(let r=parseInt(e);r<parseInt(t);r++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return i}function eh(s){let e=`precision ${s.precision} float;
	precision ${s.precision} int;
	precision ${s.precision} sampler2D;
	precision ${s.precision} samplerCube;
	precision ${s.precision} sampler3D;
	precision ${s.precision} sampler2DArray;
	precision ${s.precision} sampler2DShadow;
	precision ${s.precision} samplerCubeShadow;
	precision ${s.precision} sampler2DArrayShadow;
	precision ${s.precision} isampler2D;
	precision ${s.precision} isampler3D;
	precision ${s.precision} isamplerCube;
	precision ${s.precision} isampler2DArray;
	precision ${s.precision} usampler2D;
	precision ${s.precision} usampler3D;
	precision ${s.precision} usamplerCube;
	precision ${s.precision} usampler2DArray;
	`;return s.precision==="highp"?e+=`
#define HIGH_PRECISION`:s.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:s.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}function M_(s){let e="SHADOWMAP_TYPE_BASIC";return s.shadowMapType===Qc?e="SHADOWMAP_TYPE_PCF":s.shadowMapType===Bf?e="SHADOWMAP_TYPE_PCF_SOFT":s.shadowMapType===di&&(e="SHADOWMAP_TYPE_VSM"),e}function S_(s){let e="ENVMAP_TYPE_CUBE";if(s.envMap)switch(s.envMapMode){case Ns:case Fs:e="ENVMAP_TYPE_CUBE";break;case Xo:e="ENVMAP_TYPE_CUBE_UV";break}return e}function b_(s){let e="ENVMAP_MODE_REFLECTION";return s.envMap&&s.envMapMode===Fs&&(e="ENVMAP_MODE_REFRACTION"),e}function E_(s){let e="ENVMAP_BLENDING_NONE";if(s.envMap)switch(s.combine){case el:e="ENVMAP_BLENDING_MULTIPLY";break;case id:e="ENVMAP_BLENDING_MIX";break;case sd:e="ENVMAP_BLENDING_ADD";break}return e}function T_(s){const e=s.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,n=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:n,maxMip:t}}function w_(s,e,t,n){const i=s.getContext(),r=t.defines;let o=t.vertexShader,a=t.fragmentShader;const l=M_(t),c=S_(t),u=b_(t),p=E_(t),d=T_(t),h=d_(t),m=p_(r),_=i.createProgram();let g,f,v=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m].filter(mr).join(`
`),g.length>0&&(g+=`
`),f=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m].filter(mr).join(`
`),f.length>0&&(f+=`
`)):(g=[eh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+u:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(mr).join(`
`),f=[eh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,m,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+c:"",t.envMap?"#define "+u:"",t.envMap?"#define "+p:"",d?"#define CUBEUV_TEXEL_WIDTH "+d.texelWidth:"",d?"#define CUBEUV_TEXEL_HEIGHT "+d.texelHeight:"",d?"#define CUBEUV_MAX_MIP "+d.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor||t.batchingColor?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+l:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Oi?"#define TONE_MAPPING":"",t.toneMapping!==Oi?Ke.tonemapping_pars_fragment:"",t.toneMapping!==Oi?h_("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Ke.colorspace_pars_fragment,u_("linearToOutputTexel",t.outputColorSpace),f_(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(mr).join(`
`)),o=Vc(o),o=Ju(o,t),o=Zu(o,t),a=Vc(a),a=Ju(a,t),a=Zu(a,t),o=Qu(o),a=Qu(a),t.isRawShaderMaterial!==!0&&(v=`#version 300 es
`,g=[h,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,f=["#define varying in",t.glslVersion===jl?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===jl?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+f);const S=v+g+o,b=v+f+a,A=Ku(i,i.VERTEX_SHADER,S),P=Ku(i,i.FRAGMENT_SHADER,b);i.attachShader(_,A),i.attachShader(_,P),t.index0AttributeName!==void 0?i.bindAttribLocation(_,0,t.index0AttributeName):t.morphTargets===!0&&i.bindAttribLocation(_,0,"position"),i.linkProgram(_);function L(w){if(s.debug.checkShaderErrors){const O=i.getProgramInfoLog(_)||"",I=i.getShaderInfoLog(A)||"",R=i.getShaderInfoLog(P)||"",U=O.trim(),T=I.trim(),D=R.trim();let N=!0,V=!0;if(i.getProgramParameter(_,i.LINK_STATUS)===!1)if(N=!1,typeof s.debug.onShaderError=="function")s.debug.onShaderError(i,_,A,P);else{const k=$u(i,A,"vertex"),Y=$u(i,P,"fragment");console.error("THREE.WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(_,i.VALIDATE_STATUS)+`

Material Name: `+w.name+`
Material Type: `+w.type+`

Program Info Log: `+U+`
`+k+`
`+Y)}else U!==""?console.warn("THREE.WebGLProgram: Program Info Log:",U):(T===""||D==="")&&(V=!1);V&&(w.diagnostics={runnable:N,programLog:U,vertexShader:{log:T,prefix:g},fragmentShader:{log:D,prefix:f}})}i.deleteShader(A),i.deleteShader(P),C=new Po(i,_),E=m_(i,_)}let C;this.getUniforms=function(){return C===void 0&&L(this),C};let E;this.getAttributes=function(){return E===void 0&&L(this),E};let M=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return M===!1&&(M=i.getProgramParameter(_,o_)),M},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(_),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=a_++,this.cacheKey=e,this.usedTimes=1,this.program=_,this.vertexShader=A,this.fragmentShader=P,this}let A_=0;class R_{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,n=e.fragmentShader,i=this._getShaderStage(t),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(e);return o.has(i)===!1&&(o.add(i),i.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new C_(e),t.set(e,n)),n}}class C_{constructor(e){this.id=A_++,this.code=e,this.usedTimes=0}}function P_(s,e,t,n,i,r,o){const a=new Hh,l=new R_,c=new Set,u=[],p=i.logarithmicDepthBuffer,d=i.vertexTextures;let h=i.precision;const m={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function _(E){return c.add(E),E===0?"uv":`uv${E}`}function g(E,M,w,O,I){const R=O.fog,U=I.geometry,T=E.isMeshStandardMaterial?O.environment:null,D=(E.isMeshStandardMaterial?t:e).get(E.envMap||T),N=D&&D.mapping===Xo?D.image.height:null,V=m[E.type];E.precision!==null&&(h=i.getMaxPrecision(E.precision),h!==E.precision&&console.warn("THREE.WebGLProgram.getParameters:",E.precision,"not supported, using",h,"instead."));const k=U.morphAttributes.position||U.morphAttributes.normal||U.morphAttributes.color,Y=k!==void 0?k.length:0;let j=0;U.morphAttributes.position!==void 0&&(j=1),U.morphAttributes.normal!==void 0&&(j=2),U.morphAttributes.color!==void 0&&(j=3);let q,ie,fe,J;if(V){const rt=$n[V];q=rt.vertexShader,ie=rt.fragmentShader}else q=E.vertexShader,ie=E.fragmentShader,l.update(E),fe=l.getVertexShaderID(E),J=l.getFragmentShaderID(E);const W=s.getRenderTarget(),ee=s.state.buffers.depth.getReversed(),se=I.isInstancedMesh===!0,oe=I.isBatchedMesh===!0,he=!!E.map,We=!!E.matcap,H=!!D,He=!!E.aoMap,ve=!!E.lightMap,ye=!!E.bumpMap,be=!!E.normalMap,$e=!!E.displacementMap,Ae=!!E.emissiveMap,Ve=!!E.metalnessMap,dt=!!E.roughnessMap,pt=E.anisotropy>0,y=E.clearcoat>0,x=E.dispersion>0,F=E.iridescence>0,z=E.sheen>0,X=E.transmission>0,K=pt&&!!E.anisotropyMap,ce=y&&!!E.clearcoatMap,re=y&&!!E.clearcoatNormalMap,pe=y&&!!E.clearcoatRoughnessMap,Ee=F&&!!E.iridescenceMap,ae=F&&!!E.iridescenceThicknessMap,ge=z&&!!E.sheenColorMap,Ue=z&&!!E.sheenRoughnessMap,Re=!!E.specularMap,Te=!!E.specularColorMap,qe=!!E.specularIntensityMap,$=X&&!!E.transmissionMap,_e=X&&!!E.thicknessMap,xe=!!E.gradientMap,Le=!!E.alphaMap,de=E.alphaTest>0,ue=!!E.alphaHash,De=!!E.extensions;let Xe=Oi;E.toneMapped&&(W===null||W.isXRRenderTarget===!0)&&(Xe=s.toneMapping);const ft={shaderID:V,shaderType:E.type,shaderName:E.name,vertexShader:q,fragmentShader:ie,defines:E.defines,customVertexShaderID:fe,customFragmentShaderID:J,isRawShaderMaterial:E.isRawShaderMaterial===!0,glslVersion:E.glslVersion,precision:h,batching:oe,batchingColor:oe&&I._colorsTexture!==null,instancing:se,instancingColor:se&&I.instanceColor!==null,instancingMorph:se&&I.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:W===null?s.outputColorSpace:W.isXRRenderTarget===!0?W.texture.colorSpace:Kt,alphaToCoverage:!!E.alphaToCoverage,map:he,matcap:We,envMap:H,envMapMode:H&&D.mapping,envMapCubeUVHeight:N,aoMap:He,lightMap:ve,bumpMap:ye,normalMap:be,displacementMap:d&&$e,emissiveMap:Ae,normalMapObjectSpace:be&&E.normalMapType===md,normalMapTangentSpace:be&&E.normalMapType===al,metalnessMap:Ve,roughnessMap:dt,anisotropy:pt,anisotropyMap:K,clearcoat:y,clearcoatMap:ce,clearcoatNormalMap:re,clearcoatRoughnessMap:pe,dispersion:x,iridescence:F,iridescenceMap:Ee,iridescenceThicknessMap:ae,sheen:z,sheenColorMap:ge,sheenRoughnessMap:Ue,specularMap:Re,specularColorMap:Te,specularIntensityMap:qe,transmission:X,transmissionMap:$,thicknessMap:_e,gradientMap:xe,opaque:E.transparent===!1&&E.blending===is&&E.alphaToCoverage===!1,alphaMap:Le,alphaTest:de,alphaHash:ue,combine:E.combine,mapUv:he&&_(E.map.channel),aoMapUv:He&&_(E.aoMap.channel),lightMapUv:ve&&_(E.lightMap.channel),bumpMapUv:ye&&_(E.bumpMap.channel),normalMapUv:be&&_(E.normalMap.channel),displacementMapUv:$e&&_(E.displacementMap.channel),emissiveMapUv:Ae&&_(E.emissiveMap.channel),metalnessMapUv:Ve&&_(E.metalnessMap.channel),roughnessMapUv:dt&&_(E.roughnessMap.channel),anisotropyMapUv:K&&_(E.anisotropyMap.channel),clearcoatMapUv:ce&&_(E.clearcoatMap.channel),clearcoatNormalMapUv:re&&_(E.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:pe&&_(E.clearcoatRoughnessMap.channel),iridescenceMapUv:Ee&&_(E.iridescenceMap.channel),iridescenceThicknessMapUv:ae&&_(E.iridescenceThicknessMap.channel),sheenColorMapUv:ge&&_(E.sheenColorMap.channel),sheenRoughnessMapUv:Ue&&_(E.sheenRoughnessMap.channel),specularMapUv:Re&&_(E.specularMap.channel),specularColorMapUv:Te&&_(E.specularColorMap.channel),specularIntensityMapUv:qe&&_(E.specularIntensityMap.channel),transmissionMapUv:$&&_(E.transmissionMap.channel),thicknessMapUv:_e&&_(E.thicknessMap.channel),alphaMapUv:Le&&_(E.alphaMap.channel),vertexTangents:!!U.attributes.tangent&&(be||pt),vertexColors:E.vertexColors,vertexAlphas:E.vertexColors===!0&&!!U.attributes.color&&U.attributes.color.itemSize===4,pointsUvs:I.isPoints===!0&&!!U.attributes.uv&&(he||Le),fog:!!R,useFog:E.fog===!0,fogExp2:!!R&&R.isFogExp2,flatShading:E.flatShading===!0&&E.wireframe===!1,sizeAttenuation:E.sizeAttenuation===!0,logarithmicDepthBuffer:p,reversedDepthBuffer:ee,skinning:I.isSkinnedMesh===!0,morphTargets:U.morphAttributes.position!==void 0,morphNormals:U.morphAttributes.normal!==void 0,morphColors:U.morphAttributes.color!==void 0,morphTargetsCount:Y,morphTextureStride:j,numDirLights:M.directional.length,numPointLights:M.point.length,numSpotLights:M.spot.length,numSpotLightMaps:M.spotLightMap.length,numRectAreaLights:M.rectArea.length,numHemiLights:M.hemi.length,numDirLightShadows:M.directionalShadowMap.length,numPointLightShadows:M.pointShadowMap.length,numSpotLightShadows:M.spotShadowMap.length,numSpotLightShadowsWithMaps:M.numSpotLightShadowsWithMaps,numLightProbes:M.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:E.dithering,shadowMapEnabled:s.shadowMap.enabled&&w.length>0,shadowMapType:s.shadowMap.type,toneMapping:Xe,decodeVideoTexture:he&&E.map.isVideoTexture===!0&&et.getTransfer(E.map.colorSpace)===lt,decodeVideoTextureEmissive:Ae&&E.emissiveMap.isVideoTexture===!0&&et.getTransfer(E.emissiveMap.colorSpace)===lt,premultipliedAlpha:E.premultipliedAlpha,doubleSided:E.side===_t,flipSided:E.side===nn,useDepthPacking:E.depthPacking>=0,depthPacking:E.depthPacking||0,index0AttributeName:E.index0AttributeName,extensionClipCullDistance:De&&E.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(De&&E.extensions.multiDraw===!0||oe)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:E.customProgramCacheKey()};return ft.vertexUv1s=c.has(1),ft.vertexUv2s=c.has(2),ft.vertexUv3s=c.has(3),c.clear(),ft}function f(E){const M=[];if(E.shaderID?M.push(E.shaderID):(M.push(E.customVertexShaderID),M.push(E.customFragmentShaderID)),E.defines!==void 0)for(const w in E.defines)M.push(w),M.push(E.defines[w]);return E.isRawShaderMaterial===!1&&(v(M,E),S(M,E),M.push(s.outputColorSpace)),M.push(E.customProgramCacheKey),M.join()}function v(E,M){E.push(M.precision),E.push(M.outputColorSpace),E.push(M.envMapMode),E.push(M.envMapCubeUVHeight),E.push(M.mapUv),E.push(M.alphaMapUv),E.push(M.lightMapUv),E.push(M.aoMapUv),E.push(M.bumpMapUv),E.push(M.normalMapUv),E.push(M.displacementMapUv),E.push(M.emissiveMapUv),E.push(M.metalnessMapUv),E.push(M.roughnessMapUv),E.push(M.anisotropyMapUv),E.push(M.clearcoatMapUv),E.push(M.clearcoatNormalMapUv),E.push(M.clearcoatRoughnessMapUv),E.push(M.iridescenceMapUv),E.push(M.iridescenceThicknessMapUv),E.push(M.sheenColorMapUv),E.push(M.sheenRoughnessMapUv),E.push(M.specularMapUv),E.push(M.specularColorMapUv),E.push(M.specularIntensityMapUv),E.push(M.transmissionMapUv),E.push(M.thicknessMapUv),E.push(M.combine),E.push(M.fogExp2),E.push(M.sizeAttenuation),E.push(M.morphTargetsCount),E.push(M.morphAttributeCount),E.push(M.numDirLights),E.push(M.numPointLights),E.push(M.numSpotLights),E.push(M.numSpotLightMaps),E.push(M.numHemiLights),E.push(M.numRectAreaLights),E.push(M.numDirLightShadows),E.push(M.numPointLightShadows),E.push(M.numSpotLightShadows),E.push(M.numSpotLightShadowsWithMaps),E.push(M.numLightProbes),E.push(M.shadowMapType),E.push(M.toneMapping),E.push(M.numClippingPlanes),E.push(M.numClipIntersection),E.push(M.depthPacking)}function S(E,M){a.disableAll(),M.supportsVertexTextures&&a.enable(0),M.instancing&&a.enable(1),M.instancingColor&&a.enable(2),M.instancingMorph&&a.enable(3),M.matcap&&a.enable(4),M.envMap&&a.enable(5),M.normalMapObjectSpace&&a.enable(6),M.normalMapTangentSpace&&a.enable(7),M.clearcoat&&a.enable(8),M.iridescence&&a.enable(9),M.alphaTest&&a.enable(10),M.vertexColors&&a.enable(11),M.vertexAlphas&&a.enable(12),M.vertexUv1s&&a.enable(13),M.vertexUv2s&&a.enable(14),M.vertexUv3s&&a.enable(15),M.vertexTangents&&a.enable(16),M.anisotropy&&a.enable(17),M.alphaHash&&a.enable(18),M.batching&&a.enable(19),M.dispersion&&a.enable(20),M.batchingColor&&a.enable(21),M.gradientMap&&a.enable(22),E.push(a.mask),a.disableAll(),M.fog&&a.enable(0),M.useFog&&a.enable(1),M.flatShading&&a.enable(2),M.logarithmicDepthBuffer&&a.enable(3),M.reversedDepthBuffer&&a.enable(4),M.skinning&&a.enable(5),M.morphTargets&&a.enable(6),M.morphNormals&&a.enable(7),M.morphColors&&a.enable(8),M.premultipliedAlpha&&a.enable(9),M.shadowMapEnabled&&a.enable(10),M.doubleSided&&a.enable(11),M.flipSided&&a.enable(12),M.useDepthPacking&&a.enable(13),M.dithering&&a.enable(14),M.transmission&&a.enable(15),M.sheen&&a.enable(16),M.opaque&&a.enable(17),M.pointsUvs&&a.enable(18),M.decodeVideoTexture&&a.enable(19),M.decodeVideoTextureEmissive&&a.enable(20),M.alphaToCoverage&&a.enable(21),E.push(a.mask)}function b(E){const M=m[E.type];let w;if(M){const O=$n[M];w=Yh.clone(O.uniforms)}else w=E.uniforms;return w}function A(E,M){let w;for(let O=0,I=u.length;O<I;O++){const R=u[O];if(R.cacheKey===M){w=R,++w.usedTimes;break}}return w===void 0&&(w=new w_(s,M,E,r),u.push(w)),w}function P(E){if(--E.usedTimes===0){const M=u.indexOf(E);u[M]=u[u.length-1],u.pop(),E.destroy()}}function L(E){l.remove(E)}function C(){l.dispose()}return{getParameters:g,getProgramCacheKey:f,getUniforms:b,acquireProgram:A,releaseProgram:P,releaseShaderCache:L,programs:u,dispose:C}}function L_(){let s=new WeakMap;function e(o){return s.has(o)}function t(o){let a=s.get(o);return a===void 0&&(a={},s.set(o,a)),a}function n(o){s.delete(o)}function i(o,a,l){s.get(o)[a]=l}function r(){s=new WeakMap}return{has:e,get:t,remove:n,update:i,dispose:r}}function I_(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.material.id!==e.material.id?s.material.id-e.material.id:s.z!==e.z?s.z-e.z:s.id-e.id}function th(s,e){return s.groupOrder!==e.groupOrder?s.groupOrder-e.groupOrder:s.renderOrder!==e.renderOrder?s.renderOrder-e.renderOrder:s.z!==e.z?e.z-s.z:s.id-e.id}function nh(){const s=[];let e=0;const t=[],n=[],i=[];function r(){e=0,t.length=0,n.length=0,i.length=0}function o(p,d,h,m,_,g){let f=s[e];return f===void 0?(f={id:p.id,object:p,geometry:d,material:h,groupOrder:m,renderOrder:p.renderOrder,z:_,group:g},s[e]=f):(f.id=p.id,f.object=p,f.geometry=d,f.material=h,f.groupOrder=m,f.renderOrder=p.renderOrder,f.z=_,f.group=g),e++,f}function a(p,d,h,m,_,g){const f=o(p,d,h,m,_,g);h.transmission>0?n.push(f):h.transparent===!0?i.push(f):t.push(f)}function l(p,d,h,m,_,g){const f=o(p,d,h,m,_,g);h.transmission>0?n.unshift(f):h.transparent===!0?i.unshift(f):t.unshift(f)}function c(p,d){t.length>1&&t.sort(p||I_),n.length>1&&n.sort(d||th),i.length>1&&i.sort(d||th)}function u(){for(let p=e,d=s.length;p<d;p++){const h=s[p];if(h.id===null)break;h.id=null,h.object=null,h.geometry=null,h.material=null,h.group=null}}return{opaque:t,transmissive:n,transparent:i,init:r,push:a,unshift:l,finish:u,sort:c}}function D_(){let s=new WeakMap;function e(n,i){const r=s.get(n);let o;return r===void 0?(o=new nh,s.set(n,[o])):i>=r.length?(o=new nh,r.push(o)):o=r[i],o}function t(){s=new WeakMap}return{get:e,dispose:t}}function U_(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new G,color:new Be};break;case"SpotLight":t={position:new G,direction:new G,color:new Be,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new G,color:new Be,distance:0,decay:0};break;case"HemisphereLight":t={direction:new G,skyColor:new Be,groundColor:new Be};break;case"RectAreaLight":t={color:new Be,position:new G,halfWidth:new G,halfHeight:new G};break}return s[e.id]=t,t}}}function N_(){const s={};return{get:function(e){if(s[e.id]!==void 0)return s[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pe};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pe};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Pe,shadowCameraNear:1,shadowCameraFar:1e3};break}return s[e.id]=t,t}}}let F_=0;function O_(s,e){return(e.castShadow?2:0)-(s.castShadow?2:0)+(e.map?1:0)-(s.map?1:0)}function B_(s){const e=new U_,t=N_(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new G);const i=new G,r=new ze,o=new ze;function a(c){let u=0,p=0,d=0;for(let E=0;E<9;E++)n.probe[E].set(0,0,0);let h=0,m=0,_=0,g=0,f=0,v=0,S=0,b=0,A=0,P=0,L=0;c.sort(O_);for(let E=0,M=c.length;E<M;E++){const w=c[E],O=w.color,I=w.intensity,R=w.distance,U=w.shadow&&w.shadow.map?w.shadow.map.texture:null;if(w.isAmbientLight)u+=O.r*I,p+=O.g*I,d+=O.b*I;else if(w.isLightProbe){for(let T=0;T<9;T++)n.probe[T].addScaledVector(w.sh.coefficients[T],I);L++}else if(w.isDirectionalLight){const T=e.get(w);if(T.color.copy(w.color).multiplyScalar(w.intensity),w.castShadow){const D=w.shadow,N=t.get(w);N.shadowIntensity=D.intensity,N.shadowBias=D.bias,N.shadowNormalBias=D.normalBias,N.shadowRadius=D.radius,N.shadowMapSize=D.mapSize,n.directionalShadow[h]=N,n.directionalShadowMap[h]=U,n.directionalShadowMatrix[h]=w.shadow.matrix,v++}n.directional[h]=T,h++}else if(w.isSpotLight){const T=e.get(w);T.position.setFromMatrixPosition(w.matrixWorld),T.color.copy(O).multiplyScalar(I),T.distance=R,T.coneCos=Math.cos(w.angle),T.penumbraCos=Math.cos(w.angle*(1-w.penumbra)),T.decay=w.decay,n.spot[_]=T;const D=w.shadow;if(w.map&&(n.spotLightMap[A]=w.map,A++,D.updateMatrices(w),w.castShadow&&P++),n.spotLightMatrix[_]=D.matrix,w.castShadow){const N=t.get(w);N.shadowIntensity=D.intensity,N.shadowBias=D.bias,N.shadowNormalBias=D.normalBias,N.shadowRadius=D.radius,N.shadowMapSize=D.mapSize,n.spotShadow[_]=N,n.spotShadowMap[_]=U,b++}_++}else if(w.isRectAreaLight){const T=e.get(w);T.color.copy(O).multiplyScalar(I),T.halfWidth.set(w.width*.5,0,0),T.halfHeight.set(0,w.height*.5,0),n.rectArea[g]=T,g++}else if(w.isPointLight){const T=e.get(w);if(T.color.copy(w.color).multiplyScalar(w.intensity),T.distance=w.distance,T.decay=w.decay,w.castShadow){const D=w.shadow,N=t.get(w);N.shadowIntensity=D.intensity,N.shadowBias=D.bias,N.shadowNormalBias=D.normalBias,N.shadowRadius=D.radius,N.shadowMapSize=D.mapSize,N.shadowCameraNear=D.camera.near,N.shadowCameraFar=D.camera.far,n.pointShadow[m]=N,n.pointShadowMap[m]=U,n.pointShadowMatrix[m]=w.shadow.matrix,S++}n.point[m]=T,m++}else if(w.isHemisphereLight){const T=e.get(w);T.skyColor.copy(w.color).multiplyScalar(I),T.groundColor.copy(w.groundColor).multiplyScalar(I),n.hemi[f]=T,f++}}g>0&&(s.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=Me.LTC_FLOAT_1,n.rectAreaLTC2=Me.LTC_FLOAT_2):(n.rectAreaLTC1=Me.LTC_HALF_1,n.rectAreaLTC2=Me.LTC_HALF_2)),n.ambient[0]=u,n.ambient[1]=p,n.ambient[2]=d;const C=n.hash;(C.directionalLength!==h||C.pointLength!==m||C.spotLength!==_||C.rectAreaLength!==g||C.hemiLength!==f||C.numDirectionalShadows!==v||C.numPointShadows!==S||C.numSpotShadows!==b||C.numSpotMaps!==A||C.numLightProbes!==L)&&(n.directional.length=h,n.spot.length=_,n.rectArea.length=g,n.point.length=m,n.hemi.length=f,n.directionalShadow.length=v,n.directionalShadowMap.length=v,n.pointShadow.length=S,n.pointShadowMap.length=S,n.spotShadow.length=b,n.spotShadowMap.length=b,n.directionalShadowMatrix.length=v,n.pointShadowMatrix.length=S,n.spotLightMatrix.length=b+A-P,n.spotLightMap.length=A,n.numSpotLightShadowsWithMaps=P,n.numLightProbes=L,C.directionalLength=h,C.pointLength=m,C.spotLength=_,C.rectAreaLength=g,C.hemiLength=f,C.numDirectionalShadows=v,C.numPointShadows=S,C.numSpotShadows=b,C.numSpotMaps=A,C.numLightProbes=L,n.version=F_++)}function l(c,u){let p=0,d=0,h=0,m=0,_=0;const g=u.matrixWorldInverse;for(let f=0,v=c.length;f<v;f++){const S=c[f];if(S.isDirectionalLight){const b=n.directional[p];b.direction.setFromMatrixPosition(S.matrixWorld),i.setFromMatrixPosition(S.target.matrixWorld),b.direction.sub(i),b.direction.transformDirection(g),p++}else if(S.isSpotLight){const b=n.spot[h];b.position.setFromMatrixPosition(S.matrixWorld),b.position.applyMatrix4(g),b.direction.setFromMatrixPosition(S.matrixWorld),i.setFromMatrixPosition(S.target.matrixWorld),b.direction.sub(i),b.direction.transformDirection(g),h++}else if(S.isRectAreaLight){const b=n.rectArea[m];b.position.setFromMatrixPosition(S.matrixWorld),b.position.applyMatrix4(g),o.identity(),r.copy(S.matrixWorld),r.premultiply(g),o.extractRotation(r),b.halfWidth.set(S.width*.5,0,0),b.halfHeight.set(0,S.height*.5,0),b.halfWidth.applyMatrix4(o),b.halfHeight.applyMatrix4(o),m++}else if(S.isPointLight){const b=n.point[d];b.position.setFromMatrixPosition(S.matrixWorld),b.position.applyMatrix4(g),d++}else if(S.isHemisphereLight){const b=n.hemi[_];b.direction.setFromMatrixPosition(S.matrixWorld),b.direction.transformDirection(g),_++}}}return{setup:a,setupView:l,state:n}}function ih(s){const e=new B_(s),t=[],n=[];function i(u){c.camera=u,t.length=0,n.length=0}function r(u){t.push(u)}function o(u){n.push(u)}function a(){e.setup(t)}function l(u){e.setupView(t,u)}const c={lightsArray:t,shadowsArray:n,camera:null,lights:e,transmissionRenderTarget:{}};return{init:i,state:c,setupLights:a,setupLightsView:l,pushLight:r,pushShadow:o}}function z_(s){let e=new WeakMap;function t(i,r=0){const o=e.get(i);let a;return o===void 0?(a=new ih(s),e.set(i,[a])):r>=o.length?(a=new ih(s),o.push(a)):a=o[r],a}function n(){e=new WeakMap}return{get:t,dispose:n}}const k_=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,V_=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function H_(s,e,t){let n=new dl;const i=new Pe,r=new Pe,o=new Ze,a=new kc({depthPacking:Oc}),l=new kp,c={},u=t.maxTextureSize,p={[yi]:nn,[nn]:yi,[_t]:_t},d=new ln({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Pe},radius:{value:4}},vertexShader:k_,fragmentShader:V_}),h=d.clone();h.defines.HORIZONTAL_PASS=1;const m=new wt;m.setAttribute("position",new Ft(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new Et(m,d),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Qc;let f=this.type;this.render=function(P,L,C){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||P.length===0)return;const E=s.getRenderTarget(),M=s.getActiveCubeFace(),w=s.getActiveMipmapLevel(),O=s.state;O.setBlending(Fi),O.buffers.depth.getReversed()===!0?O.buffers.color.setClear(0,0,0,0):O.buffers.color.setClear(1,1,1,1),O.buffers.depth.setTest(!0),O.setScissorTest(!1);const I=f!==di&&this.type===di,R=f===di&&this.type!==di;for(let U=0,T=P.length;U<T;U++){const D=P[U],N=D.shadow;if(N===void 0){console.warn("THREE.WebGLShadowMap:",D,"has no shadow.");continue}if(N.autoUpdate===!1&&N.needsUpdate===!1)continue;i.copy(N.mapSize);const V=N.getFrameExtents();if(i.multiply(V),r.copy(N.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(r.x=Math.floor(u/V.x),i.x=r.x*V.x,N.mapSize.x=r.x),i.y>u&&(r.y=Math.floor(u/V.y),i.y=r.y*V.y,N.mapSize.y=r.y)),N.map===null||I===!0||R===!0){const Y=this.type!==di?{minFilter:sn,magFilter:sn}:{};N.map!==null&&N.map.dispose(),N.map=new ki(i.x,i.y,Y),N.map.texture.name=D.name+".shadowMap",N.camera.updateProjectionMatrix()}s.setRenderTarget(N.map),s.clear();const k=N.getViewportCount();for(let Y=0;Y<k;Y++){const j=N.getViewport(Y);o.set(r.x*j.x,r.y*j.y,r.x*j.z,r.y*j.w),O.viewport(o),N.updateMatrices(D,Y),n=N.getFrustum(),b(L,C,N.camera,D,this.type)}N.isPointLightShadow!==!0&&this.type===di&&v(N,C),N.needsUpdate=!1}f=this.type,g.needsUpdate=!1,s.setRenderTarget(E,M,w)};function v(P,L){const C=e.update(_);d.defines.VSM_SAMPLES!==P.blurSamples&&(d.defines.VSM_SAMPLES=P.blurSamples,h.defines.VSM_SAMPLES=P.blurSamples,d.needsUpdate=!0,h.needsUpdate=!0),P.mapPass===null&&(P.mapPass=new ki(i.x,i.y)),d.uniforms.shadow_pass.value=P.map.texture,d.uniforms.resolution.value=P.mapSize,d.uniforms.radius.value=P.radius,s.setRenderTarget(P.mapPass),s.clear(),s.renderBufferDirect(L,null,C,d,_,null),h.uniforms.shadow_pass.value=P.mapPass.texture,h.uniforms.resolution.value=P.mapSize,h.uniforms.radius.value=P.radius,s.setRenderTarget(P.map),s.clear(),s.renderBufferDirect(L,null,C,h,_,null)}function S(P,L,C,E){let M=null;const w=C.isPointLight===!0?P.customDistanceMaterial:P.customDepthMaterial;if(w!==void 0)M=w;else if(M=C.isPointLight===!0?l:a,s.localClippingEnabled&&L.clipShadows===!0&&Array.isArray(L.clippingPlanes)&&L.clippingPlanes.length!==0||L.displacementMap&&L.displacementScale!==0||L.alphaMap&&L.alphaTest>0||L.map&&L.alphaTest>0||L.alphaToCoverage===!0){const O=M.uuid,I=L.uuid;let R=c[O];R===void 0&&(R={},c[O]=R);let U=R[I];U===void 0&&(U=M.clone(),R[I]=U,L.addEventListener("dispose",A)),M=U}if(M.visible=L.visible,M.wireframe=L.wireframe,E===di?M.side=L.shadowSide!==null?L.shadowSide:L.side:M.side=L.shadowSide!==null?L.shadowSide:p[L.side],M.alphaMap=L.alphaMap,M.alphaTest=L.alphaToCoverage===!0?.5:L.alphaTest,M.map=L.map,M.clipShadows=L.clipShadows,M.clippingPlanes=L.clippingPlanes,M.clipIntersection=L.clipIntersection,M.displacementMap=L.displacementMap,M.displacementScale=L.displacementScale,M.displacementBias=L.displacementBias,M.wireframeLinewidth=L.wireframeLinewidth,M.linewidth=L.linewidth,C.isPointLight===!0&&M.isMeshDistanceMaterial===!0){const O=s.properties.get(M);O.light=C}return M}function b(P,L,C,E,M){if(P.visible===!1)return;if(P.layers.test(L.layers)&&(P.isMesh||P.isLine||P.isPoints)&&(P.castShadow||P.receiveShadow&&M===di)&&(!P.frustumCulled||n.intersectsObject(P))){P.modelViewMatrix.multiplyMatrices(C.matrixWorldInverse,P.matrixWorld);const I=e.update(P),R=P.material;if(Array.isArray(R)){const U=I.groups;for(let T=0,D=U.length;T<D;T++){const N=U[T],V=R[N.materialIndex];if(V&&V.visible){const k=S(P,V,E,M);P.onBeforeShadow(s,P,L,C,I,k,N),s.renderBufferDirect(C,null,I,k,P,N),P.onAfterShadow(s,P,L,C,I,k,N)}}}else if(R.visible){const U=S(P,R,E,M);P.onBeforeShadow(s,P,L,C,I,U,null),s.renderBufferDirect(C,null,I,U,P,null),P.onAfterShadow(s,P,L,C,I,U,null)}}const O=P.children;for(let I=0,R=O.length;I<R;I++)b(O[I],L,C,E,M)}function A(P){P.target.removeEventListener("dispose",A);for(const C in c){const E=c[C],M=P.target.uuid;M in E&&(E[M].dispose(),delete E[M])}}}const G_={[ec]:tc,[nc]:rc,[ic]:oc,[Us]:sc,[tc]:ec,[rc]:nc,[oc]:ic,[sc]:Us};function W_(s,e){function t(){let $=!1;const _e=new Ze;let xe=null;const Le=new Ze(0,0,0,0);return{setMask:function(de){xe!==de&&!$&&(s.colorMask(de,de,de,de),xe=de)},setLocked:function(de){$=de},setClear:function(de,ue,De,Xe,ft){ft===!0&&(de*=Xe,ue*=Xe,De*=Xe),_e.set(de,ue,De,Xe),Le.equals(_e)===!1&&(s.clearColor(de,ue,De,Xe),Le.copy(_e))},reset:function(){$=!1,xe=null,Le.set(-1,0,0,0)}}}function n(){let $=!1,_e=!1,xe=null,Le=null,de=null;return{setReversed:function(ue){if(_e!==ue){const De=e.get("EXT_clip_control");ue?De.clipControlEXT(De.LOWER_LEFT_EXT,De.ZERO_TO_ONE_EXT):De.clipControlEXT(De.LOWER_LEFT_EXT,De.NEGATIVE_ONE_TO_ONE_EXT),_e=ue;const Xe=de;de=null,this.setClear(Xe)}},getReversed:function(){return _e},setTest:function(ue){ue?W(s.DEPTH_TEST):ee(s.DEPTH_TEST)},setMask:function(ue){xe!==ue&&!$&&(s.depthMask(ue),xe=ue)},setFunc:function(ue){if(_e&&(ue=G_[ue]),Le!==ue){switch(ue){case ec:s.depthFunc(s.NEVER);break;case tc:s.depthFunc(s.ALWAYS);break;case nc:s.depthFunc(s.LESS);break;case Us:s.depthFunc(s.LEQUAL);break;case ic:s.depthFunc(s.EQUAL);break;case sc:s.depthFunc(s.GEQUAL);break;case rc:s.depthFunc(s.GREATER);break;case oc:s.depthFunc(s.NOTEQUAL);break;default:s.depthFunc(s.LEQUAL)}Le=ue}},setLocked:function(ue){$=ue},setClear:function(ue){de!==ue&&(_e&&(ue=1-ue),s.clearDepth(ue),de=ue)},reset:function(){$=!1,xe=null,Le=null,de=null,_e=!1}}}function i(){let $=!1,_e=null,xe=null,Le=null,de=null,ue=null,De=null,Xe=null,ft=null;return{setTest:function(rt){$||(rt?W(s.STENCIL_TEST):ee(s.STENCIL_TEST))},setMask:function(rt){_e!==rt&&!$&&(s.stencilMask(rt),_e=rt)},setFunc:function(rt,si,Xn){(xe!==rt||Le!==si||de!==Xn)&&(s.stencilFunc(rt,si,Xn),xe=rt,Le=si,de=Xn)},setOp:function(rt,si,Xn){(ue!==rt||De!==si||Xe!==Xn)&&(s.stencilOp(rt,si,Xn),ue=rt,De=si,Xe=Xn)},setLocked:function(rt){$=rt},setClear:function(rt){ft!==rt&&(s.clearStencil(rt),ft=rt)},reset:function(){$=!1,_e=null,xe=null,Le=null,de=null,ue=null,De=null,Xe=null,ft=null}}}const r=new t,o=new n,a=new i,l=new WeakMap,c=new WeakMap;let u={},p={},d=new WeakMap,h=[],m=null,_=!1,g=null,f=null,v=null,S=null,b=null,A=null,P=null,L=new Be(0,0,0),C=0,E=!1,M=null,w=null,O=null,I=null,R=null;const U=s.getParameter(s.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let T=!1,D=0;const N=s.getParameter(s.VERSION);N.indexOf("WebGL")!==-1?(D=parseFloat(/^WebGL (\d)/.exec(N)[1]),T=D>=1):N.indexOf("OpenGL ES")!==-1&&(D=parseFloat(/^OpenGL ES (\d)/.exec(N)[1]),T=D>=2);let V=null,k={};const Y=s.getParameter(s.SCISSOR_BOX),j=s.getParameter(s.VIEWPORT),q=new Ze().fromArray(Y),ie=new Ze().fromArray(j);function fe($,_e,xe,Le){const de=new Uint8Array(4),ue=s.createTexture();s.bindTexture($,ue),s.texParameteri($,s.TEXTURE_MIN_FILTER,s.NEAREST),s.texParameteri($,s.TEXTURE_MAG_FILTER,s.NEAREST);for(let De=0;De<xe;De++)$===s.TEXTURE_3D||$===s.TEXTURE_2D_ARRAY?s.texImage3D(_e,0,s.RGBA,1,1,Le,0,s.RGBA,s.UNSIGNED_BYTE,de):s.texImage2D(_e+De,0,s.RGBA,1,1,0,s.RGBA,s.UNSIGNED_BYTE,de);return ue}const J={};J[s.TEXTURE_2D]=fe(s.TEXTURE_2D,s.TEXTURE_2D,1),J[s.TEXTURE_CUBE_MAP]=fe(s.TEXTURE_CUBE_MAP,s.TEXTURE_CUBE_MAP_POSITIVE_X,6),J[s.TEXTURE_2D_ARRAY]=fe(s.TEXTURE_2D_ARRAY,s.TEXTURE_2D_ARRAY,1,1),J[s.TEXTURE_3D]=fe(s.TEXTURE_3D,s.TEXTURE_3D,1,1),r.setClear(0,0,0,1),o.setClear(1),a.setClear(0),W(s.DEPTH_TEST),o.setFunc(Us),ye(!1),be(kl),W(s.CULL_FACE),He(Fi);function W($){u[$]!==!0&&(s.enable($),u[$]=!0)}function ee($){u[$]!==!1&&(s.disable($),u[$]=!1)}function se($,_e){return p[$]!==_e?(s.bindFramebuffer($,_e),p[$]=_e,$===s.DRAW_FRAMEBUFFER&&(p[s.FRAMEBUFFER]=_e),$===s.FRAMEBUFFER&&(p[s.DRAW_FRAMEBUFFER]=_e),!0):!1}function oe($,_e){let xe=h,Le=!1;if($){xe=d.get(_e),xe===void 0&&(xe=[],d.set(_e,xe));const de=$.textures;if(xe.length!==de.length||xe[0]!==s.COLOR_ATTACHMENT0){for(let ue=0,De=de.length;ue<De;ue++)xe[ue]=s.COLOR_ATTACHMENT0+ue;xe.length=de.length,Le=!0}}else xe[0]!==s.BACK&&(xe[0]=s.BACK,Le=!0);Le&&s.drawBuffers(xe)}function he($){return m!==$?(s.useProgram($),m=$,!0):!1}const We={[es]:s.FUNC_ADD,[kf]:s.FUNC_SUBTRACT,[Vf]:s.FUNC_REVERSE_SUBTRACT};We[Hf]=s.MIN,We[Gf]=s.MAX;const H={[Wf]:s.ZERO,[Xf]:s.ONE,[qf]:s.SRC_COLOR,[Za]:s.SRC_ALPHA,[Zf]:s.SRC_ALPHA_SATURATE,[$f]:s.DST_COLOR,[Kf]:s.DST_ALPHA,[Yf]:s.ONE_MINUS_SRC_COLOR,[Qa]:s.ONE_MINUS_SRC_ALPHA,[Jf]:s.ONE_MINUS_DST_COLOR,[jf]:s.ONE_MINUS_DST_ALPHA,[Qf]:s.CONSTANT_COLOR,[ed]:s.ONE_MINUS_CONSTANT_COLOR,[td]:s.CONSTANT_ALPHA,[nd]:s.ONE_MINUS_CONSTANT_ALPHA};function He($,_e,xe,Le,de,ue,De,Xe,ft,rt){if($===Fi){_===!0&&(ee(s.BLEND),_=!1);return}if(_===!1&&(W(s.BLEND),_=!0),$!==zf){if($!==g||rt!==E){if((f!==es||b!==es)&&(s.blendEquation(s.FUNC_ADD),f=es,b=es),rt)switch($){case is:s.blendFuncSeparate(s.ONE,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Vl:s.blendFunc(s.ONE,s.ONE);break;case Hl:s.blendFuncSeparate(s.ZERO,s.ONE_MINUS_SRC_COLOR,s.ZERO,s.ONE);break;case Gl:s.blendFuncSeparate(s.DST_COLOR,s.ONE_MINUS_SRC_ALPHA,s.ZERO,s.ONE);break;default:console.error("THREE.WebGLState: Invalid blending: ",$);break}else switch($){case is:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE_MINUS_SRC_ALPHA,s.ONE,s.ONE_MINUS_SRC_ALPHA);break;case Vl:s.blendFuncSeparate(s.SRC_ALPHA,s.ONE,s.ONE,s.ONE);break;case Hl:console.error("THREE.WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case Gl:console.error("THREE.WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:console.error("THREE.WebGLState: Invalid blending: ",$);break}v=null,S=null,A=null,P=null,L.set(0,0,0),C=0,g=$,E=rt}return}de=de||_e,ue=ue||xe,De=De||Le,(_e!==f||de!==b)&&(s.blendEquationSeparate(We[_e],We[de]),f=_e,b=de),(xe!==v||Le!==S||ue!==A||De!==P)&&(s.blendFuncSeparate(H[xe],H[Le],H[ue],H[De]),v=xe,S=Le,A=ue,P=De),(Xe.equals(L)===!1||ft!==C)&&(s.blendColor(Xe.r,Xe.g,Xe.b,ft),L.copy(Xe),C=ft),g=$,E=!1}function ve($,_e){$.side===_t?ee(s.CULL_FACE):W(s.CULL_FACE);let xe=$.side===nn;_e&&(xe=!xe),ye(xe),$.blending===is&&$.transparent===!1?He(Fi):He($.blending,$.blendEquation,$.blendSrc,$.blendDst,$.blendEquationAlpha,$.blendSrcAlpha,$.blendDstAlpha,$.blendColor,$.blendAlpha,$.premultipliedAlpha),o.setFunc($.depthFunc),o.setTest($.depthTest),o.setMask($.depthWrite),r.setMask($.colorWrite);const Le=$.stencilWrite;a.setTest(Le),Le&&(a.setMask($.stencilWriteMask),a.setFunc($.stencilFunc,$.stencilRef,$.stencilFuncMask),a.setOp($.stencilFail,$.stencilZFail,$.stencilZPass)),Ae($.polygonOffset,$.polygonOffsetFactor,$.polygonOffsetUnits),$.alphaToCoverage===!0?W(s.SAMPLE_ALPHA_TO_COVERAGE):ee(s.SAMPLE_ALPHA_TO_COVERAGE)}function ye($){M!==$&&($?s.frontFace(s.CW):s.frontFace(s.CCW),M=$)}function be($){$!==Ff?(W(s.CULL_FACE),$!==w&&($===kl?s.cullFace(s.BACK):$===Of?s.cullFace(s.FRONT):s.cullFace(s.FRONT_AND_BACK))):ee(s.CULL_FACE),w=$}function $e($){$!==O&&(T&&s.lineWidth($),O=$)}function Ae($,_e,xe){$?(W(s.POLYGON_OFFSET_FILL),(I!==_e||R!==xe)&&(s.polygonOffset(_e,xe),I=_e,R=xe)):ee(s.POLYGON_OFFSET_FILL)}function Ve($){$?W(s.SCISSOR_TEST):ee(s.SCISSOR_TEST)}function dt($){$===void 0&&($=s.TEXTURE0+U-1),V!==$&&(s.activeTexture($),V=$)}function pt($,_e,xe){xe===void 0&&(V===null?xe=s.TEXTURE0+U-1:xe=V);let Le=k[xe];Le===void 0&&(Le={type:void 0,texture:void 0},k[xe]=Le),(Le.type!==$||Le.texture!==_e)&&(V!==xe&&(s.activeTexture(xe),V=xe),s.bindTexture($,_e||J[$]),Le.type=$,Le.texture=_e)}function y(){const $=k[V];$!==void 0&&$.type!==void 0&&(s.bindTexture($.type,null),$.type=void 0,$.texture=void 0)}function x(){try{s.compressedTexImage2D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function F(){try{s.compressedTexImage3D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function z(){try{s.texSubImage2D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function X(){try{s.texSubImage3D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function K(){try{s.compressedTexSubImage2D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function ce(){try{s.compressedTexSubImage3D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function re(){try{s.texStorage2D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function pe(){try{s.texStorage3D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function Ee(){try{s.texImage2D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function ae(){try{s.texImage3D(...arguments)}catch($){console.error("THREE.WebGLState:",$)}}function ge($){q.equals($)===!1&&(s.scissor($.x,$.y,$.z,$.w),q.copy($))}function Ue($){ie.equals($)===!1&&(s.viewport($.x,$.y,$.z,$.w),ie.copy($))}function Re($,_e){let xe=c.get(_e);xe===void 0&&(xe=new WeakMap,c.set(_e,xe));let Le=xe.get($);Le===void 0&&(Le=s.getUniformBlockIndex(_e,$.name),xe.set($,Le))}function Te($,_e){const Le=c.get(_e).get($);l.get(_e)!==Le&&(s.uniformBlockBinding(_e,Le,$.__bindingPointIndex),l.set(_e,Le))}function qe(){s.disable(s.BLEND),s.disable(s.CULL_FACE),s.disable(s.DEPTH_TEST),s.disable(s.POLYGON_OFFSET_FILL),s.disable(s.SCISSOR_TEST),s.disable(s.STENCIL_TEST),s.disable(s.SAMPLE_ALPHA_TO_COVERAGE),s.blendEquation(s.FUNC_ADD),s.blendFunc(s.ONE,s.ZERO),s.blendFuncSeparate(s.ONE,s.ZERO,s.ONE,s.ZERO),s.blendColor(0,0,0,0),s.colorMask(!0,!0,!0,!0),s.clearColor(0,0,0,0),s.depthMask(!0),s.depthFunc(s.LESS),o.setReversed(!1),s.clearDepth(1),s.stencilMask(4294967295),s.stencilFunc(s.ALWAYS,0,4294967295),s.stencilOp(s.KEEP,s.KEEP,s.KEEP),s.clearStencil(0),s.cullFace(s.BACK),s.frontFace(s.CCW),s.polygonOffset(0,0),s.activeTexture(s.TEXTURE0),s.bindFramebuffer(s.FRAMEBUFFER,null),s.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),s.bindFramebuffer(s.READ_FRAMEBUFFER,null),s.useProgram(null),s.lineWidth(1),s.scissor(0,0,s.canvas.width,s.canvas.height),s.viewport(0,0,s.canvas.width,s.canvas.height),u={},V=null,k={},p={},d=new WeakMap,h=[],m=null,_=!1,g=null,f=null,v=null,S=null,b=null,A=null,P=null,L=new Be(0,0,0),C=0,E=!1,M=null,w=null,O=null,I=null,R=null,q.set(0,0,s.canvas.width,s.canvas.height),ie.set(0,0,s.canvas.width,s.canvas.height),r.reset(),o.reset(),a.reset()}return{buffers:{color:r,depth:o,stencil:a},enable:W,disable:ee,bindFramebuffer:se,drawBuffers:oe,useProgram:he,setBlending:He,setMaterial:ve,setFlipSided:ye,setCullFace:be,setLineWidth:$e,setPolygonOffset:Ae,setScissorTest:Ve,activeTexture:dt,bindTexture:pt,unbindTexture:y,compressedTexImage2D:x,compressedTexImage3D:F,texImage2D:Ee,texImage3D:ae,updateUBOMapping:Re,uniformBlockBinding:Te,texStorage2D:re,texStorage3D:pe,texSubImage2D:z,texSubImage3D:X,compressedTexSubImage2D:K,compressedTexSubImage3D:ce,scissor:ge,viewport:Ue,reset:qe}}function X_(s,e,t,n,i,r,o){const a=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new Pe,u=new WeakMap;let p;const d=new WeakMap;let h=!1;try{h=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(y,x){return h?new OffscreenCanvas(y,x):Lr("canvas")}function _(y,x,F){let z=1;const X=pt(y);if((X.width>F||X.height>F)&&(z=F/Math.max(X.width,X.height)),z<1)if(typeof HTMLImageElement<"u"&&y instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&y instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&y instanceof ImageBitmap||typeof VideoFrame<"u"&&y instanceof VideoFrame){const K=Math.floor(z*X.width),ce=Math.floor(z*X.height);p===void 0&&(p=m(K,ce));const re=x?m(K,ce):p;return re.width=K,re.height=ce,re.getContext("2d").drawImage(y,0,0,K,ce),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+X.width+"x"+X.height+") to ("+K+"x"+ce+")."),re}else return"data"in y&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+X.width+"x"+X.height+")."),y;return y}function g(y){return y.generateMipmaps}function f(y){s.generateMipmap(y)}function v(y){return y.isWebGLCubeRenderTarget?s.TEXTURE_CUBE_MAP:y.isWebGL3DRenderTarget?s.TEXTURE_3D:y.isWebGLArrayRenderTarget||y.isCompressedArrayTexture?s.TEXTURE_2D_ARRAY:s.TEXTURE_2D}function S(y,x,F,z,X=!1){if(y!==null){if(s[y]!==void 0)return s[y];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+y+"'")}let K=x;if(x===s.RED&&(F===s.FLOAT&&(K=s.R32F),F===s.HALF_FLOAT&&(K=s.R16F),F===s.UNSIGNED_BYTE&&(K=s.R8)),x===s.RED_INTEGER&&(F===s.UNSIGNED_BYTE&&(K=s.R8UI),F===s.UNSIGNED_SHORT&&(K=s.R16UI),F===s.UNSIGNED_INT&&(K=s.R32UI),F===s.BYTE&&(K=s.R8I),F===s.SHORT&&(K=s.R16I),F===s.INT&&(K=s.R32I)),x===s.RG&&(F===s.FLOAT&&(K=s.RG32F),F===s.HALF_FLOAT&&(K=s.RG16F),F===s.UNSIGNED_BYTE&&(K=s.RG8)),x===s.RG_INTEGER&&(F===s.UNSIGNED_BYTE&&(K=s.RG8UI),F===s.UNSIGNED_SHORT&&(K=s.RG16UI),F===s.UNSIGNED_INT&&(K=s.RG32UI),F===s.BYTE&&(K=s.RG8I),F===s.SHORT&&(K=s.RG16I),F===s.INT&&(K=s.RG32I)),x===s.RGB_INTEGER&&(F===s.UNSIGNED_BYTE&&(K=s.RGB8UI),F===s.UNSIGNED_SHORT&&(K=s.RGB16UI),F===s.UNSIGNED_INT&&(K=s.RGB32UI),F===s.BYTE&&(K=s.RGB8I),F===s.SHORT&&(K=s.RGB16I),F===s.INT&&(K=s.RGB32I)),x===s.RGBA_INTEGER&&(F===s.UNSIGNED_BYTE&&(K=s.RGBA8UI),F===s.UNSIGNED_SHORT&&(K=s.RGBA16UI),F===s.UNSIGNED_INT&&(K=s.RGBA32UI),F===s.BYTE&&(K=s.RGBA8I),F===s.SHORT&&(K=s.RGBA16I),F===s.INT&&(K=s.RGBA32I)),x===s.RGB&&(F===s.UNSIGNED_INT_5_9_9_9_REV&&(K=s.RGB9_E5),F===s.UNSIGNED_INT_10F_11F_11F_REV&&(K=s.R11F_G11F_B10F)),x===s.RGBA){const ce=X?zo:et.getTransfer(z);F===s.FLOAT&&(K=s.RGBA32F),F===s.HALF_FLOAT&&(K=s.RGBA16F),F===s.UNSIGNED_BYTE&&(K=ce===lt?s.SRGB8_ALPHA8:s.RGBA8),F===s.UNSIGNED_SHORT_4_4_4_4&&(K=s.RGBA4),F===s.UNSIGNED_SHORT_5_5_5_1&&(K=s.RGB5_A1)}return(K===s.R16F||K===s.R32F||K===s.RG16F||K===s.RG32F||K===s.RGBA16F||K===s.RGBA32F)&&e.get("EXT_color_buffer_float"),K}function b(y,x){let F;return y?x===null||x===zi||x===wr?F=s.DEPTH24_STENCIL8:x===an?F=s.DEPTH32F_STENCIL8:x===Tr&&(F=s.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):x===null||x===zi||x===wr?F=s.DEPTH_COMPONENT24:x===an?F=s.DEPTH_COMPONENT32F:x===Tr&&(F=s.DEPTH_COMPONENT16),F}function A(y,x){return g(y)===!0||y.isFramebufferTexture&&y.minFilter!==sn&&y.minFilter!==Rt?Math.log2(Math.max(x.width,x.height))+1:y.mipmaps!==void 0&&y.mipmaps.length>0?y.mipmaps.length:y.isCompressedTexture&&Array.isArray(y.image)?x.mipmaps.length:1}function P(y){const x=y.target;x.removeEventListener("dispose",P),C(x),x.isVideoTexture&&u.delete(x)}function L(y){const x=y.target;x.removeEventListener("dispose",L),M(x)}function C(y){const x=n.get(y);if(x.__webglInit===void 0)return;const F=y.source,z=d.get(F);if(z){const X=z[x.__cacheKey];X.usedTimes--,X.usedTimes===0&&E(y),Object.keys(z).length===0&&d.delete(F)}n.remove(y)}function E(y){const x=n.get(y);s.deleteTexture(x.__webglTexture);const F=y.source,z=d.get(F);delete z[x.__cacheKey],o.memory.textures--}function M(y){const x=n.get(y);if(y.depthTexture&&(y.depthTexture.dispose(),n.remove(y.depthTexture)),y.isWebGLCubeRenderTarget)for(let z=0;z<6;z++){if(Array.isArray(x.__webglFramebuffer[z]))for(let X=0;X<x.__webglFramebuffer[z].length;X++)s.deleteFramebuffer(x.__webglFramebuffer[z][X]);else s.deleteFramebuffer(x.__webglFramebuffer[z]);x.__webglDepthbuffer&&s.deleteRenderbuffer(x.__webglDepthbuffer[z])}else{if(Array.isArray(x.__webglFramebuffer))for(let z=0;z<x.__webglFramebuffer.length;z++)s.deleteFramebuffer(x.__webglFramebuffer[z]);else s.deleteFramebuffer(x.__webglFramebuffer);if(x.__webglDepthbuffer&&s.deleteRenderbuffer(x.__webglDepthbuffer),x.__webglMultisampledFramebuffer&&s.deleteFramebuffer(x.__webglMultisampledFramebuffer),x.__webglColorRenderbuffer)for(let z=0;z<x.__webglColorRenderbuffer.length;z++)x.__webglColorRenderbuffer[z]&&s.deleteRenderbuffer(x.__webglColorRenderbuffer[z]);x.__webglDepthRenderbuffer&&s.deleteRenderbuffer(x.__webglDepthRenderbuffer)}const F=y.textures;for(let z=0,X=F.length;z<X;z++){const K=n.get(F[z]);K.__webglTexture&&(s.deleteTexture(K.__webglTexture),o.memory.textures--),n.remove(F[z])}n.remove(y)}let w=0;function O(){w=0}function I(){const y=w;return y>=i.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+y+" texture units while this GPU supports only "+i.maxTextures),w+=1,y}function R(y){const x=[];return x.push(y.wrapS),x.push(y.wrapT),x.push(y.wrapR||0),x.push(y.magFilter),x.push(y.minFilter),x.push(y.anisotropy),x.push(y.internalFormat),x.push(y.format),x.push(y.type),x.push(y.generateMipmaps),x.push(y.premultiplyAlpha),x.push(y.flipY),x.push(y.unpackAlignment),x.push(y.colorSpace),x.join()}function U(y,x){const F=n.get(y);if(y.isVideoTexture&&Ve(y),y.isRenderTargetTexture===!1&&y.isExternalTexture!==!0&&y.version>0&&F.__version!==y.version){const z=y.image;if(z===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(z.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{J(F,y,x);return}}else y.isExternalTexture&&(F.__webglTexture=y.sourceTexture?y.sourceTexture:null);t.bindTexture(s.TEXTURE_2D,F.__webglTexture,s.TEXTURE0+x)}function T(y,x){const F=n.get(y);if(y.isRenderTargetTexture===!1&&y.version>0&&F.__version!==y.version){J(F,y,x);return}t.bindTexture(s.TEXTURE_2D_ARRAY,F.__webglTexture,s.TEXTURE0+x)}function D(y,x){const F=n.get(y);if(y.isRenderTargetTexture===!1&&y.version>0&&F.__version!==y.version){J(F,y,x);return}t.bindTexture(s.TEXTURE_3D,F.__webglTexture,s.TEXTURE0+x)}function N(y,x){const F=n.get(y);if(y.version>0&&F.__version!==y.version){W(F,y,x);return}t.bindTexture(s.TEXTURE_CUBE_MAP,F.__webglTexture,s.TEXTURE0+x)}const V={[_n]:s.REPEAT,[Zn]:s.CLAMP_TO_EDGE,[Bo]:s.MIRRORED_REPEAT},k={[sn]:s.NEAREST,[Ch]:s.NEAREST_MIPMAP_NEAREST,[dr]:s.NEAREST_MIPMAP_LINEAR,[Rt]:s.LINEAR,[To]:s.LINEAR_MIPMAP_NEAREST,[Pn]:s.LINEAR_MIPMAP_LINEAR},Y={[gd]:s.NEVER,[Sd]:s.ALWAYS,[_d]:s.LESS,[Bh]:s.LEQUAL,[vd]:s.EQUAL,[Md]:s.GEQUAL,[xd]:s.GREATER,[yd]:s.NOTEQUAL};function j(y,x){if(x.type===an&&e.has("OES_texture_float_linear")===!1&&(x.magFilter===Rt||x.magFilter===To||x.magFilter===dr||x.magFilter===Pn||x.minFilter===Rt||x.minFilter===To||x.minFilter===dr||x.minFilter===Pn)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),s.texParameteri(y,s.TEXTURE_WRAP_S,V[x.wrapS]),s.texParameteri(y,s.TEXTURE_WRAP_T,V[x.wrapT]),(y===s.TEXTURE_3D||y===s.TEXTURE_2D_ARRAY)&&s.texParameteri(y,s.TEXTURE_WRAP_R,V[x.wrapR]),s.texParameteri(y,s.TEXTURE_MAG_FILTER,k[x.magFilter]),s.texParameteri(y,s.TEXTURE_MIN_FILTER,k[x.minFilter]),x.compareFunction&&(s.texParameteri(y,s.TEXTURE_COMPARE_MODE,s.COMPARE_REF_TO_TEXTURE),s.texParameteri(y,s.TEXTURE_COMPARE_FUNC,Y[x.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(x.magFilter===sn||x.minFilter!==dr&&x.minFilter!==Pn||x.type===an&&e.has("OES_texture_float_linear")===!1)return;if(x.anisotropy>1||n.get(x).__currentAnisotropy){const F=e.get("EXT_texture_filter_anisotropic");s.texParameterf(y,F.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(x.anisotropy,i.getMaxAnisotropy())),n.get(x).__currentAnisotropy=x.anisotropy}}}function q(y,x){let F=!1;y.__webglInit===void 0&&(y.__webglInit=!0,x.addEventListener("dispose",P));const z=x.source;let X=d.get(z);X===void 0&&(X={},d.set(z,X));const K=R(x);if(K!==y.__cacheKey){X[K]===void 0&&(X[K]={texture:s.createTexture(),usedTimes:0},o.memory.textures++,F=!0),X[K].usedTimes++;const ce=X[y.__cacheKey];ce!==void 0&&(X[y.__cacheKey].usedTimes--,ce.usedTimes===0&&E(x)),y.__cacheKey=K,y.__webglTexture=X[K].texture}return F}function ie(y,x,F){return Math.floor(Math.floor(y/F)/x)}function fe(y,x,F,z){const K=y.updateRanges;if(K.length===0)t.texSubImage2D(s.TEXTURE_2D,0,0,0,x.width,x.height,F,z,x.data);else{K.sort((ae,ge)=>ae.start-ge.start);let ce=0;for(let ae=1;ae<K.length;ae++){const ge=K[ce],Ue=K[ae],Re=ge.start+ge.count,Te=ie(Ue.start,x.width,4),qe=ie(ge.start,x.width,4);Ue.start<=Re+1&&Te===qe&&ie(Ue.start+Ue.count-1,x.width,4)===Te?ge.count=Math.max(ge.count,Ue.start+Ue.count-ge.start):(++ce,K[ce]=Ue)}K.length=ce+1;const re=s.getParameter(s.UNPACK_ROW_LENGTH),pe=s.getParameter(s.UNPACK_SKIP_PIXELS),Ee=s.getParameter(s.UNPACK_SKIP_ROWS);s.pixelStorei(s.UNPACK_ROW_LENGTH,x.width);for(let ae=0,ge=K.length;ae<ge;ae++){const Ue=K[ae],Re=Math.floor(Ue.start/4),Te=Math.ceil(Ue.count/4),qe=Re%x.width,$=Math.floor(Re/x.width),_e=Te,xe=1;s.pixelStorei(s.UNPACK_SKIP_PIXELS,qe),s.pixelStorei(s.UNPACK_SKIP_ROWS,$),t.texSubImage2D(s.TEXTURE_2D,0,qe,$,_e,xe,F,z,x.data)}y.clearUpdateRanges(),s.pixelStorei(s.UNPACK_ROW_LENGTH,re),s.pixelStorei(s.UNPACK_SKIP_PIXELS,pe),s.pixelStorei(s.UNPACK_SKIP_ROWS,Ee)}}function J(y,x,F){let z=s.TEXTURE_2D;(x.isDataArrayTexture||x.isCompressedArrayTexture)&&(z=s.TEXTURE_2D_ARRAY),x.isData3DTexture&&(z=s.TEXTURE_3D);const X=q(y,x),K=x.source;t.bindTexture(z,y.__webglTexture,s.TEXTURE0+F);const ce=n.get(K);if(K.version!==ce.__version||X===!0){t.activeTexture(s.TEXTURE0+F);const re=et.getPrimaries(et.workingColorSpace),pe=x.colorSpace===pi?null:et.getPrimaries(x.colorSpace),Ee=x.colorSpace===pi||re===pe?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,x.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,x.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ee);let ae=_(x.image,!1,i.maxTextureSize);ae=dt(x,ae);const ge=r.convert(x.format,x.colorSpace),Ue=r.convert(x.type);let Re=S(x.internalFormat,ge,Ue,x.colorSpace,x.isVideoTexture);j(z,x);let Te;const qe=x.mipmaps,$=x.isVideoTexture!==!0,_e=ce.__version===void 0||X===!0,xe=K.dataReady,Le=A(x,ae);if(x.isDepthTexture)Re=b(x.format===Rr,x.type),_e&&($?t.texStorage2D(s.TEXTURE_2D,1,Re,ae.width,ae.height):t.texImage2D(s.TEXTURE_2D,0,Re,ae.width,ae.height,0,ge,Ue,null));else if(x.isDataTexture)if(qe.length>0){$&&_e&&t.texStorage2D(s.TEXTURE_2D,Le,Re,qe[0].width,qe[0].height);for(let de=0,ue=qe.length;de<ue;de++)Te=qe[de],$?xe&&t.texSubImage2D(s.TEXTURE_2D,de,0,0,Te.width,Te.height,ge,Ue,Te.data):t.texImage2D(s.TEXTURE_2D,de,Re,Te.width,Te.height,0,ge,Ue,Te.data);x.generateMipmaps=!1}else $?(_e&&t.texStorage2D(s.TEXTURE_2D,Le,Re,ae.width,ae.height),xe&&fe(x,ae,ge,Ue)):t.texImage2D(s.TEXTURE_2D,0,Re,ae.width,ae.height,0,ge,Ue,ae.data);else if(x.isCompressedTexture)if(x.isCompressedArrayTexture){$&&_e&&t.texStorage3D(s.TEXTURE_2D_ARRAY,Le,Re,qe[0].width,qe[0].height,ae.depth);for(let de=0,ue=qe.length;de<ue;de++)if(Te=qe[de],x.format!==cn)if(ge!==null)if($){if(xe)if(x.layerUpdates.size>0){const De=Du(Te.width,Te.height,x.format,x.type);for(const Xe of x.layerUpdates){const ft=Te.data.subarray(Xe*De/Te.data.BYTES_PER_ELEMENT,(Xe+1)*De/Te.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,de,0,0,Xe,Te.width,Te.height,1,ge,ft)}x.clearLayerUpdates()}else t.compressedTexSubImage3D(s.TEXTURE_2D_ARRAY,de,0,0,0,Te.width,Te.height,ae.depth,ge,Te.data)}else t.compressedTexImage3D(s.TEXTURE_2D_ARRAY,de,Re,Te.width,Te.height,ae.depth,0,Te.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else $?xe&&t.texSubImage3D(s.TEXTURE_2D_ARRAY,de,0,0,0,Te.width,Te.height,ae.depth,ge,Ue,Te.data):t.texImage3D(s.TEXTURE_2D_ARRAY,de,Re,Te.width,Te.height,ae.depth,0,ge,Ue,Te.data)}else{$&&_e&&t.texStorage2D(s.TEXTURE_2D,Le,Re,qe[0].width,qe[0].height);for(let de=0,ue=qe.length;de<ue;de++)Te=qe[de],x.format!==cn?ge!==null?$?xe&&t.compressedTexSubImage2D(s.TEXTURE_2D,de,0,0,Te.width,Te.height,ge,Te.data):t.compressedTexImage2D(s.TEXTURE_2D,de,Re,Te.width,Te.height,0,Te.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):$?xe&&t.texSubImage2D(s.TEXTURE_2D,de,0,0,Te.width,Te.height,ge,Ue,Te.data):t.texImage2D(s.TEXTURE_2D,de,Re,Te.width,Te.height,0,ge,Ue,Te.data)}else if(x.isDataArrayTexture)if($){if(_e&&t.texStorage3D(s.TEXTURE_2D_ARRAY,Le,Re,ae.width,ae.height,ae.depth),xe)if(x.layerUpdates.size>0){const de=Du(ae.width,ae.height,x.format,x.type);for(const ue of x.layerUpdates){const De=ae.data.subarray(ue*de/ae.data.BYTES_PER_ELEMENT,(ue+1)*de/ae.data.BYTES_PER_ELEMENT);t.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,ue,ae.width,ae.height,1,ge,Ue,De)}x.clearLayerUpdates()}else t.texSubImage3D(s.TEXTURE_2D_ARRAY,0,0,0,0,ae.width,ae.height,ae.depth,ge,Ue,ae.data)}else t.texImage3D(s.TEXTURE_2D_ARRAY,0,Re,ae.width,ae.height,ae.depth,0,ge,Ue,ae.data);else if(x.isData3DTexture)$?(_e&&t.texStorage3D(s.TEXTURE_3D,Le,Re,ae.width,ae.height,ae.depth),xe&&t.texSubImage3D(s.TEXTURE_3D,0,0,0,0,ae.width,ae.height,ae.depth,ge,Ue,ae.data)):t.texImage3D(s.TEXTURE_3D,0,Re,ae.width,ae.height,ae.depth,0,ge,Ue,ae.data);else if(x.isFramebufferTexture){if(_e)if($)t.texStorage2D(s.TEXTURE_2D,Le,Re,ae.width,ae.height);else{let de=ae.width,ue=ae.height;for(let De=0;De<Le;De++)t.texImage2D(s.TEXTURE_2D,De,Re,de,ue,0,ge,Ue,null),de>>=1,ue>>=1}}else if(qe.length>0){if($&&_e){const de=pt(qe[0]);t.texStorage2D(s.TEXTURE_2D,Le,Re,de.width,de.height)}for(let de=0,ue=qe.length;de<ue;de++)Te=qe[de],$?xe&&t.texSubImage2D(s.TEXTURE_2D,de,0,0,ge,Ue,Te):t.texImage2D(s.TEXTURE_2D,de,Re,ge,Ue,Te);x.generateMipmaps=!1}else if($){if(_e){const de=pt(ae);t.texStorage2D(s.TEXTURE_2D,Le,Re,de.width,de.height)}xe&&t.texSubImage2D(s.TEXTURE_2D,0,0,0,ge,Ue,ae)}else t.texImage2D(s.TEXTURE_2D,0,Re,ge,Ue,ae);g(x)&&f(z),ce.__version=K.version,x.onUpdate&&x.onUpdate(x)}y.__version=x.version}function W(y,x,F){if(x.image.length!==6)return;const z=q(y,x),X=x.source;t.bindTexture(s.TEXTURE_CUBE_MAP,y.__webglTexture,s.TEXTURE0+F);const K=n.get(X);if(X.version!==K.__version||z===!0){t.activeTexture(s.TEXTURE0+F);const ce=et.getPrimaries(et.workingColorSpace),re=x.colorSpace===pi?null:et.getPrimaries(x.colorSpace),pe=x.colorSpace===pi||ce===re?s.NONE:s.BROWSER_DEFAULT_WEBGL;s.pixelStorei(s.UNPACK_FLIP_Y_WEBGL,x.flipY),s.pixelStorei(s.UNPACK_PREMULTIPLY_ALPHA_WEBGL,x.premultiplyAlpha),s.pixelStorei(s.UNPACK_ALIGNMENT,x.unpackAlignment),s.pixelStorei(s.UNPACK_COLORSPACE_CONVERSION_WEBGL,pe);const Ee=x.isCompressedTexture||x.image[0].isCompressedTexture,ae=x.image[0]&&x.image[0].isDataTexture,ge=[];for(let ue=0;ue<6;ue++)!Ee&&!ae?ge[ue]=_(x.image[ue],!0,i.maxCubemapSize):ge[ue]=ae?x.image[ue].image:x.image[ue],ge[ue]=dt(x,ge[ue]);const Ue=ge[0],Re=r.convert(x.format,x.colorSpace),Te=r.convert(x.type),qe=S(x.internalFormat,Re,Te,x.colorSpace),$=x.isVideoTexture!==!0,_e=K.__version===void 0||z===!0,xe=X.dataReady;let Le=A(x,Ue);j(s.TEXTURE_CUBE_MAP,x);let de;if(Ee){$&&_e&&t.texStorage2D(s.TEXTURE_CUBE_MAP,Le,qe,Ue.width,Ue.height);for(let ue=0;ue<6;ue++){de=ge[ue].mipmaps;for(let De=0;De<de.length;De++){const Xe=de[De];x.format!==cn?Re!==null?$?xe&&t.compressedTexSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De,0,0,Xe.width,Xe.height,Re,Xe.data):t.compressedTexImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De,qe,Xe.width,Xe.height,0,Xe.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):$?xe&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De,0,0,Xe.width,Xe.height,Re,Te,Xe.data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De,qe,Xe.width,Xe.height,0,Re,Te,Xe.data)}}}else{if(de=x.mipmaps,$&&_e){de.length>0&&Le++;const ue=pt(ge[0]);t.texStorage2D(s.TEXTURE_CUBE_MAP,Le,qe,ue.width,ue.height)}for(let ue=0;ue<6;ue++)if(ae){$?xe&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,0,0,ge[ue].width,ge[ue].height,Re,Te,ge[ue].data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,qe,ge[ue].width,ge[ue].height,0,Re,Te,ge[ue].data);for(let De=0;De<de.length;De++){const ft=de[De].image[ue].image;$?xe&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De+1,0,0,ft.width,ft.height,Re,Te,ft.data):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De+1,qe,ft.width,ft.height,0,Re,Te,ft.data)}}else{$?xe&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,0,0,Re,Te,ge[ue]):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,0,qe,Re,Te,ge[ue]);for(let De=0;De<de.length;De++){const Xe=de[De];$?xe&&t.texSubImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De+1,0,0,Re,Te,Xe.image[ue]):t.texImage2D(s.TEXTURE_CUBE_MAP_POSITIVE_X+ue,De+1,qe,Re,Te,Xe.image[ue])}}}g(x)&&f(s.TEXTURE_CUBE_MAP),K.__version=X.version,x.onUpdate&&x.onUpdate(x)}y.__version=x.version}function ee(y,x,F,z,X,K){const ce=r.convert(F.format,F.colorSpace),re=r.convert(F.type),pe=S(F.internalFormat,ce,re,F.colorSpace),Ee=n.get(x),ae=n.get(F);if(ae.__renderTarget=x,!Ee.__hasExternalTextures){const ge=Math.max(1,x.width>>K),Ue=Math.max(1,x.height>>K);X===s.TEXTURE_3D||X===s.TEXTURE_2D_ARRAY?t.texImage3D(X,K,pe,ge,Ue,x.depth,0,ce,re,null):t.texImage2D(X,K,pe,ge,Ue,0,ce,re,null)}t.bindFramebuffer(s.FRAMEBUFFER,y),Ae(x)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,z,X,ae.__webglTexture,0,$e(x)):(X===s.TEXTURE_2D||X>=s.TEXTURE_CUBE_MAP_POSITIVE_X&&X<=s.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&s.framebufferTexture2D(s.FRAMEBUFFER,z,X,ae.__webglTexture,K),t.bindFramebuffer(s.FRAMEBUFFER,null)}function se(y,x,F){if(s.bindRenderbuffer(s.RENDERBUFFER,y),x.depthBuffer){const z=x.depthTexture,X=z&&z.isDepthTexture?z.type:null,K=b(x.stencilBuffer,X),ce=x.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,re=$e(x);Ae(x)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,re,K,x.width,x.height):F?s.renderbufferStorageMultisample(s.RENDERBUFFER,re,K,x.width,x.height):s.renderbufferStorage(s.RENDERBUFFER,K,x.width,x.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,ce,s.RENDERBUFFER,y)}else{const z=x.textures;for(let X=0;X<z.length;X++){const K=z[X],ce=r.convert(K.format,K.colorSpace),re=r.convert(K.type),pe=S(K.internalFormat,ce,re,K.colorSpace),Ee=$e(x);F&&Ae(x)===!1?s.renderbufferStorageMultisample(s.RENDERBUFFER,Ee,pe,x.width,x.height):Ae(x)?a.renderbufferStorageMultisampleEXT(s.RENDERBUFFER,Ee,pe,x.width,x.height):s.renderbufferStorage(s.RENDERBUFFER,pe,x.width,x.height)}}s.bindRenderbuffer(s.RENDERBUFFER,null)}function oe(y,x){if(x&&x.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(t.bindFramebuffer(s.FRAMEBUFFER,y),!(x.depthTexture&&x.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const z=n.get(x.depthTexture);z.__renderTarget=x,(!z.__webglTexture||x.depthTexture.image.width!==x.width||x.depthTexture.image.height!==x.height)&&(x.depthTexture.image.width=x.width,x.depthTexture.image.height=x.height,x.depthTexture.needsUpdate=!0),U(x.depthTexture,0);const X=z.__webglTexture,K=$e(x);if(x.depthTexture.format===Ar)Ae(x)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,X,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_ATTACHMENT,s.TEXTURE_2D,X,0);else if(x.depthTexture.format===Rr)Ae(x)?a.framebufferTexture2DMultisampleEXT(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,X,0,K):s.framebufferTexture2D(s.FRAMEBUFFER,s.DEPTH_STENCIL_ATTACHMENT,s.TEXTURE_2D,X,0);else throw new Error("Unknown depthTexture format")}function he(y){const x=n.get(y),F=y.isWebGLCubeRenderTarget===!0;if(x.__boundDepthTexture!==y.depthTexture){const z=y.depthTexture;if(x.__depthDisposeCallback&&x.__depthDisposeCallback(),z){const X=()=>{delete x.__boundDepthTexture,delete x.__depthDisposeCallback,z.removeEventListener("dispose",X)};z.addEventListener("dispose",X),x.__depthDisposeCallback=X}x.__boundDepthTexture=z}if(y.depthTexture&&!x.__autoAllocateDepthBuffer){if(F)throw new Error("target.depthTexture not supported in Cube render targets");const z=y.texture.mipmaps;z&&z.length>0?oe(x.__webglFramebuffer[0],y):oe(x.__webglFramebuffer,y)}else if(F){x.__webglDepthbuffer=[];for(let z=0;z<6;z++)if(t.bindFramebuffer(s.FRAMEBUFFER,x.__webglFramebuffer[z]),x.__webglDepthbuffer[z]===void 0)x.__webglDepthbuffer[z]=s.createRenderbuffer(),se(x.__webglDepthbuffer[z],y,!1);else{const X=y.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,K=x.__webglDepthbuffer[z];s.bindRenderbuffer(s.RENDERBUFFER,K),s.framebufferRenderbuffer(s.FRAMEBUFFER,X,s.RENDERBUFFER,K)}}else{const z=y.texture.mipmaps;if(z&&z.length>0?t.bindFramebuffer(s.FRAMEBUFFER,x.__webglFramebuffer[0]):t.bindFramebuffer(s.FRAMEBUFFER,x.__webglFramebuffer),x.__webglDepthbuffer===void 0)x.__webglDepthbuffer=s.createRenderbuffer(),se(x.__webglDepthbuffer,y,!1);else{const X=y.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,K=x.__webglDepthbuffer;s.bindRenderbuffer(s.RENDERBUFFER,K),s.framebufferRenderbuffer(s.FRAMEBUFFER,X,s.RENDERBUFFER,K)}}t.bindFramebuffer(s.FRAMEBUFFER,null)}function We(y,x,F){const z=n.get(y);x!==void 0&&ee(z.__webglFramebuffer,y,y.texture,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,0),F!==void 0&&he(y)}function H(y){const x=y.texture,F=n.get(y),z=n.get(x);y.addEventListener("dispose",L);const X=y.textures,K=y.isWebGLCubeRenderTarget===!0,ce=X.length>1;if(ce||(z.__webglTexture===void 0&&(z.__webglTexture=s.createTexture()),z.__version=x.version,o.memory.textures++),K){F.__webglFramebuffer=[];for(let re=0;re<6;re++)if(x.mipmaps&&x.mipmaps.length>0){F.__webglFramebuffer[re]=[];for(let pe=0;pe<x.mipmaps.length;pe++)F.__webglFramebuffer[re][pe]=s.createFramebuffer()}else F.__webglFramebuffer[re]=s.createFramebuffer()}else{if(x.mipmaps&&x.mipmaps.length>0){F.__webglFramebuffer=[];for(let re=0;re<x.mipmaps.length;re++)F.__webglFramebuffer[re]=s.createFramebuffer()}else F.__webglFramebuffer=s.createFramebuffer();if(ce)for(let re=0,pe=X.length;re<pe;re++){const Ee=n.get(X[re]);Ee.__webglTexture===void 0&&(Ee.__webglTexture=s.createTexture(),o.memory.textures++)}if(y.samples>0&&Ae(y)===!1){F.__webglMultisampledFramebuffer=s.createFramebuffer(),F.__webglColorRenderbuffer=[],t.bindFramebuffer(s.FRAMEBUFFER,F.__webglMultisampledFramebuffer);for(let re=0;re<X.length;re++){const pe=X[re];F.__webglColorRenderbuffer[re]=s.createRenderbuffer(),s.bindRenderbuffer(s.RENDERBUFFER,F.__webglColorRenderbuffer[re]);const Ee=r.convert(pe.format,pe.colorSpace),ae=r.convert(pe.type),ge=S(pe.internalFormat,Ee,ae,pe.colorSpace,y.isXRRenderTarget===!0),Ue=$e(y);s.renderbufferStorageMultisample(s.RENDERBUFFER,Ue,ge,y.width,y.height),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+re,s.RENDERBUFFER,F.__webglColorRenderbuffer[re])}s.bindRenderbuffer(s.RENDERBUFFER,null),y.depthBuffer&&(F.__webglDepthRenderbuffer=s.createRenderbuffer(),se(F.__webglDepthRenderbuffer,y,!0)),t.bindFramebuffer(s.FRAMEBUFFER,null)}}if(K){t.bindTexture(s.TEXTURE_CUBE_MAP,z.__webglTexture),j(s.TEXTURE_CUBE_MAP,x);for(let re=0;re<6;re++)if(x.mipmaps&&x.mipmaps.length>0)for(let pe=0;pe<x.mipmaps.length;pe++)ee(F.__webglFramebuffer[re][pe],y,x,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+re,pe);else ee(F.__webglFramebuffer[re],y,x,s.COLOR_ATTACHMENT0,s.TEXTURE_CUBE_MAP_POSITIVE_X+re,0);g(x)&&f(s.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(ce){for(let re=0,pe=X.length;re<pe;re++){const Ee=X[re],ae=n.get(Ee);let ge=s.TEXTURE_2D;(y.isWebGL3DRenderTarget||y.isWebGLArrayRenderTarget)&&(ge=y.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),t.bindTexture(ge,ae.__webglTexture),j(ge,Ee),ee(F.__webglFramebuffer,y,Ee,s.COLOR_ATTACHMENT0+re,ge,0),g(Ee)&&f(ge)}t.unbindTexture()}else{let re=s.TEXTURE_2D;if((y.isWebGL3DRenderTarget||y.isWebGLArrayRenderTarget)&&(re=y.isWebGL3DRenderTarget?s.TEXTURE_3D:s.TEXTURE_2D_ARRAY),t.bindTexture(re,z.__webglTexture),j(re,x),x.mipmaps&&x.mipmaps.length>0)for(let pe=0;pe<x.mipmaps.length;pe++)ee(F.__webglFramebuffer[pe],y,x,s.COLOR_ATTACHMENT0,re,pe);else ee(F.__webglFramebuffer,y,x,s.COLOR_ATTACHMENT0,re,0);g(x)&&f(re),t.unbindTexture()}y.depthBuffer&&he(y)}function He(y){const x=y.textures;for(let F=0,z=x.length;F<z;F++){const X=x[F];if(g(X)){const K=v(y),ce=n.get(X).__webglTexture;t.bindTexture(K,ce),f(K),t.unbindTexture()}}}const ve=[],ye=[];function be(y){if(y.samples>0){if(Ae(y)===!1){const x=y.textures,F=y.width,z=y.height;let X=s.COLOR_BUFFER_BIT;const K=y.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT,ce=n.get(y),re=x.length>1;if(re)for(let Ee=0;Ee<x.length;Ee++)t.bindFramebuffer(s.FRAMEBUFFER,ce.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ee,s.RENDERBUFFER,null),t.bindFramebuffer(s.FRAMEBUFFER,ce.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ee,s.TEXTURE_2D,null,0);t.bindFramebuffer(s.READ_FRAMEBUFFER,ce.__webglMultisampledFramebuffer);const pe=y.texture.mipmaps;pe&&pe.length>0?t.bindFramebuffer(s.DRAW_FRAMEBUFFER,ce.__webglFramebuffer[0]):t.bindFramebuffer(s.DRAW_FRAMEBUFFER,ce.__webglFramebuffer);for(let Ee=0;Ee<x.length;Ee++){if(y.resolveDepthBuffer&&(y.depthBuffer&&(X|=s.DEPTH_BUFFER_BIT),y.stencilBuffer&&y.resolveStencilBuffer&&(X|=s.STENCIL_BUFFER_BIT)),re){s.framebufferRenderbuffer(s.READ_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.RENDERBUFFER,ce.__webglColorRenderbuffer[Ee]);const ae=n.get(x[Ee]).__webglTexture;s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0,s.TEXTURE_2D,ae,0)}s.blitFramebuffer(0,0,F,z,0,0,F,z,X,s.NEAREST),l===!0&&(ve.length=0,ye.length=0,ve.push(s.COLOR_ATTACHMENT0+Ee),y.depthBuffer&&y.resolveDepthBuffer===!1&&(ve.push(K),ye.push(K),s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,ye)),s.invalidateFramebuffer(s.READ_FRAMEBUFFER,ve))}if(t.bindFramebuffer(s.READ_FRAMEBUFFER,null),t.bindFramebuffer(s.DRAW_FRAMEBUFFER,null),re)for(let Ee=0;Ee<x.length;Ee++){t.bindFramebuffer(s.FRAMEBUFFER,ce.__webglMultisampledFramebuffer),s.framebufferRenderbuffer(s.FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ee,s.RENDERBUFFER,ce.__webglColorRenderbuffer[Ee]);const ae=n.get(x[Ee]).__webglTexture;t.bindFramebuffer(s.FRAMEBUFFER,ce.__webglFramebuffer),s.framebufferTexture2D(s.DRAW_FRAMEBUFFER,s.COLOR_ATTACHMENT0+Ee,s.TEXTURE_2D,ae,0)}t.bindFramebuffer(s.DRAW_FRAMEBUFFER,ce.__webglMultisampledFramebuffer)}else if(y.depthBuffer&&y.resolveDepthBuffer===!1&&l){const x=y.stencilBuffer?s.DEPTH_STENCIL_ATTACHMENT:s.DEPTH_ATTACHMENT;s.invalidateFramebuffer(s.DRAW_FRAMEBUFFER,[x])}}}function $e(y){return Math.min(i.maxSamples,y.samples)}function Ae(y){const x=n.get(y);return y.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&x.__useRenderToTexture!==!1}function Ve(y){const x=o.render.frame;u.get(y)!==x&&(u.set(y,x),y.update())}function dt(y,x){const F=y.colorSpace,z=y.format,X=y.type;return y.isCompressedTexture===!0||y.isVideoTexture===!0||F!==Kt&&F!==pi&&(et.getTransfer(F)===lt?(z!==cn||X!==ti)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",F)),x}function pt(y){return typeof HTMLImageElement<"u"&&y instanceof HTMLImageElement?(c.width=y.naturalWidth||y.width,c.height=y.naturalHeight||y.height):typeof VideoFrame<"u"&&y instanceof VideoFrame?(c.width=y.displayWidth,c.height=y.displayHeight):(c.width=y.width,c.height=y.height),c}this.allocateTextureUnit=I,this.resetTextureUnits=O,this.setTexture2D=U,this.setTexture2DArray=T,this.setTexture3D=D,this.setTextureCube=N,this.rebindTextures=We,this.setupRenderTarget=H,this.updateRenderTargetMipmap=He,this.updateMultisampleRenderTarget=be,this.setupDepthRenderbuffer=he,this.setupFrameBufferTexture=ee,this.useMultisampledRTT=Ae}function q_(s,e){function t(n,i=pi){let r;const o=et.getTransfer(i);if(n===ti)return s.UNSIGNED_BYTE;if(n===nl)return s.UNSIGNED_SHORT_4_4_4_4;if(n===il)return s.UNSIGNED_SHORT_5_5_5_1;if(n===Ih)return s.UNSIGNED_INT_5_9_9_9_REV;if(n===Dh)return s.UNSIGNED_INT_10F_11F_11F_REV;if(n===Ph)return s.BYTE;if(n===Lh)return s.SHORT;if(n===Tr)return s.UNSIGNED_SHORT;if(n===tl)return s.INT;if(n===zi)return s.UNSIGNED_INT;if(n===an)return s.FLOAT;if(n===Vn)return s.HALF_FLOAT;if(n===Uh)return s.ALPHA;if(n===Nh)return s.RGB;if(n===cn)return s.RGBA;if(n===Ar)return s.DEPTH_COMPONENT;if(n===Rr)return s.DEPTH_STENCIL;if(n===qo)return s.RED;if(n===sl)return s.RED_INTEGER;if(n===Fh)return s.RG;if(n===rl)return s.RG_INTEGER;if(n===ol)return s.RGBA_INTEGER;if(n===wo||n===Ao||n===Ro||n===Co)if(o===lt)if(r=e.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===wo)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Ao)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Ro)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Co)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=e.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===wo)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Ao)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Ro)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Co)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===cc||n===lc||n===uc||n===hc)if(r=e.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===cc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===lc)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===uc)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===hc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===fc||n===dc||n===pc)if(r=e.get("WEBGL_compressed_texture_etc"),r!==null){if(n===fc||n===dc)return o===lt?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===pc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===mc||n===gc||n===_c||n===vc||n===xc||n===yc||n===Mc||n===Sc||n===bc||n===Ec||n===Tc||n===wc||n===Ac||n===Rc)if(r=e.get("WEBGL_compressed_texture_astc"),r!==null){if(n===mc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===gc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===_c)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===vc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===xc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===yc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Mc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Sc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===bc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Ec)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Tc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===wc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Ac)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Rc)return o===lt?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Cc||n===Pc||n===Lc)if(r=e.get("EXT_texture_compression_bptc"),r!==null){if(n===Cc)return o===lt?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Pc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Lc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Ic||n===Dc||n===Uc||n===Nc)if(r=e.get("EXT_texture_compression_rgtc"),r!==null){if(n===Ic)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Dc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Uc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===Nc)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===wr?s.UNSIGNED_INT_24_8:s[n]!==void 0?s[n]:null}return{convert:t}}const Y_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,K_=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class j_{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){const n=new Qh(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new ln({vertexShader:Y_,fragmentShader:K_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Et(new Ws(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class $_ extends Gs{constructor(e,t){super();const n=this;let i=null,r=1,o=null,a="local-floor",l=1,c=null,u=null,p=null,d=null,h=null,m=null;const _=typeof XRWebGLBinding<"u",g=new j_,f={},v=t.getContextAttributes();let S=null,b=null;const A=[],P=[],L=new Pe;let C=null;const E=new en;E.viewport=new Ze;const M=new en;M.viewport=new Ze;const w=[E,M],O=new cm;let I=null,R=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(J){let W=A[J];return W===void 0&&(W=new Ma,A[J]=W),W.getTargetRaySpace()},this.getControllerGrip=function(J){let W=A[J];return W===void 0&&(W=new Ma,A[J]=W),W.getGripSpace()},this.getHand=function(J){let W=A[J];return W===void 0&&(W=new Ma,A[J]=W),W.getHandSpace()};function U(J){const W=P.indexOf(J.inputSource);if(W===-1)return;const ee=A[W];ee!==void 0&&(ee.update(J.inputSource,J.frame,c||o),ee.dispatchEvent({type:J.type,data:J.inputSource}))}function T(){i.removeEventListener("select",U),i.removeEventListener("selectstart",U),i.removeEventListener("selectend",U),i.removeEventListener("squeeze",U),i.removeEventListener("squeezestart",U),i.removeEventListener("squeezeend",U),i.removeEventListener("end",T),i.removeEventListener("inputsourceschange",D);for(let J=0;J<A.length;J++){const W=P[J];W!==null&&(P[J]=null,A[J].disconnect(W))}I=null,R=null,g.reset();for(const J in f)delete f[J];e.setRenderTarget(S),h=null,d=null,p=null,i=null,b=null,fe.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(L.width,L.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(J){r=J,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(J){a=J,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||o},this.setReferenceSpace=function(J){c=J},this.getBaseLayer=function(){return d!==null?d:h},this.getBinding=function(){return p===null&&_&&(p=new XRWebGLBinding(i,t)),p},this.getFrame=function(){return m},this.getSession=function(){return i},this.setSession=async function(J){if(i=J,i!==null){if(S=e.getRenderTarget(),i.addEventListener("select",U),i.addEventListener("selectstart",U),i.addEventListener("selectend",U),i.addEventListener("squeeze",U),i.addEventListener("squeezestart",U),i.addEventListener("squeezeend",U),i.addEventListener("end",T),i.addEventListener("inputsourceschange",D),v.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(L),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let ee=null,se=null,oe=null;v.depth&&(oe=v.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,ee=v.stencil?Rr:Ar,se=v.stencil?wr:zi);const he={colorFormat:t.RGBA8,depthFormat:oe,scaleFactor:r};p=this.getBinding(),d=p.createProjectionLayer(he),i.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),b=new ki(d.textureWidth,d.textureHeight,{format:cn,type:ti,depthTexture:new gl(d.textureWidth,d.textureHeight,se,void 0,void 0,void 0,void 0,void 0,void 0,ee),stencilBuffer:v.stencil,colorSpace:e.outputColorSpace,samples:v.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}else{const ee={antialias:v.antialias,alpha:!0,depth:v.depth,stencil:v.stencil,framebufferScaleFactor:r};h=new XRWebGLLayer(i,t,ee),i.updateRenderState({baseLayer:h}),e.setPixelRatio(1),e.setSize(h.framebufferWidth,h.framebufferHeight,!1),b=new ki(h.framebufferWidth,h.framebufferHeight,{format:cn,type:ti,colorSpace:e.outputColorSpace,stencilBuffer:v.stencil,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1})}b.isXRRenderTarget=!0,this.setFoveation(l),c=null,o=await i.requestReferenceSpace(a),fe.setContext(i),fe.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function D(J){for(let W=0;W<J.removed.length;W++){const ee=J.removed[W],se=P.indexOf(ee);se>=0&&(P[se]=null,A[se].disconnect(ee))}for(let W=0;W<J.added.length;W++){const ee=J.added[W];let se=P.indexOf(ee);if(se===-1){for(let he=0;he<A.length;he++)if(he>=P.length){P.push(ee),se=he;break}else if(P[he]===null){P[he]=ee,se=he;break}if(se===-1)break}const oe=A[se];oe&&oe.connect(ee)}}const N=new G,V=new G;function k(J,W,ee){N.setFromMatrixPosition(W.matrixWorld),V.setFromMatrixPosition(ee.matrixWorld);const se=N.distanceTo(V),oe=W.projectionMatrix.elements,he=ee.projectionMatrix.elements,We=oe[14]/(oe[10]-1),H=oe[14]/(oe[10]+1),He=(oe[9]+1)/oe[5],ve=(oe[9]-1)/oe[5],ye=(oe[8]-1)/oe[0],be=(he[8]+1)/he[0],$e=We*ye,Ae=We*be,Ve=se/(-ye+be),dt=Ve*-ye;if(W.matrixWorld.decompose(J.position,J.quaternion,J.scale),J.translateX(dt),J.translateZ(Ve),J.matrixWorld.compose(J.position,J.quaternion,J.scale),J.matrixWorldInverse.copy(J.matrixWorld).invert(),oe[10]===-1)J.projectionMatrix.copy(W.projectionMatrix),J.projectionMatrixInverse.copy(W.projectionMatrixInverse);else{const pt=We+Ve,y=H+Ve,x=$e-dt,F=Ae+(se-dt),z=He*H/y*pt,X=ve*H/y*pt;J.projectionMatrix.makePerspective(x,F,z,X,pt,y),J.projectionMatrixInverse.copy(J.projectionMatrix).invert()}}function Y(J,W){W===null?J.matrixWorld.copy(J.matrix):J.matrixWorld.multiplyMatrices(W.matrixWorld,J.matrix),J.matrixWorldInverse.copy(J.matrixWorld).invert()}this.updateCamera=function(J){if(i===null)return;let W=J.near,ee=J.far;g.texture!==null&&(g.depthNear>0&&(W=g.depthNear),g.depthFar>0&&(ee=g.depthFar)),O.near=M.near=E.near=W,O.far=M.far=E.far=ee,(I!==O.near||R!==O.far)&&(i.updateRenderState({depthNear:O.near,depthFar:O.far}),I=O.near,R=O.far),O.layers.mask=J.layers.mask|6,E.layers.mask=O.layers.mask&3,M.layers.mask=O.layers.mask&5;const se=J.parent,oe=O.cameras;Y(O,se);for(let he=0;he<oe.length;he++)Y(oe[he],se);oe.length===2?k(O,E,M):O.projectionMatrix.copy(E.projectionMatrix),j(J,O,se)};function j(J,W,ee){ee===null?J.matrix.copy(W.matrixWorld):(J.matrix.copy(ee.matrixWorld),J.matrix.invert(),J.matrix.multiply(W.matrixWorld)),J.matrix.decompose(J.position,J.quaternion,J.scale),J.updateMatrixWorld(!0),J.projectionMatrix.copy(W.projectionMatrix),J.projectionMatrixInverse.copy(W.projectionMatrixInverse),J.isPerspectiveCamera&&(J.fov=Os*2*Math.atan(1/J.projectionMatrix.elements[5]),J.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(!(d===null&&h===null))return l},this.setFoveation=function(J){l=J,d!==null&&(d.fixedFoveation=J),h!==null&&h.fixedFoveation!==void 0&&(h.fixedFoveation=J)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(O)},this.getCameraTexture=function(J){return f[J]};let q=null;function ie(J,W){if(u=W.getViewerPose(c||o),m=W,u!==null){const ee=u.views;h!==null&&(e.setRenderTargetFramebuffer(b,h.framebuffer),e.setRenderTarget(b));let se=!1;ee.length!==O.cameras.length&&(O.cameras.length=0,se=!0);for(let H=0;H<ee.length;H++){const He=ee[H];let ve=null;if(h!==null)ve=h.getViewport(He);else{const be=p.getViewSubImage(d,He);ve=be.viewport,H===0&&(e.setRenderTargetTextures(b,be.colorTexture,be.depthStencilTexture),e.setRenderTarget(b))}let ye=w[H];ye===void 0&&(ye=new en,ye.layers.enable(H),ye.viewport=new Ze,w[H]=ye),ye.matrix.fromArray(He.transform.matrix),ye.matrix.decompose(ye.position,ye.quaternion,ye.scale),ye.projectionMatrix.fromArray(He.projectionMatrix),ye.projectionMatrixInverse.copy(ye.projectionMatrix).invert(),ye.viewport.set(ve.x,ve.y,ve.width,ve.height),H===0&&(O.matrix.copy(ye.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),se===!0&&O.cameras.push(ye)}const oe=i.enabledFeatures;if(oe&&oe.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&_){p=n.getBinding();const H=p.getDepthInformation(ee[0]);H&&H.isValid&&H.texture&&g.init(H,i.renderState)}if(oe&&oe.includes("camera-access")&&_){e.state.unbindTexture(),p=n.getBinding();for(let H=0;H<ee.length;H++){const He=ee[H].camera;if(He){let ve=f[He];ve||(ve=new Qh,f[He]=ve);const ye=p.getCameraImage(He);ve.sourceTexture=ye}}}}for(let ee=0;ee<A.length;ee++){const se=P[ee],oe=A[ee];se!==null&&oe!==void 0&&oe.update(se,W,c||o)}q&&q(J,W),W.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:W}),m=null}const fe=new uf;fe.setAnimationLoop(ie),this.setAnimationLoop=function(J){q=J},this.dispose=function(){}}}const Ki=new vn,J_=new ze;function Z_(s,e){function t(g,f){g.matrixAutoUpdate===!0&&g.updateMatrix(),f.value.copy(g.matrix)}function n(g,f){f.color.getRGB(g.fogColor.value,qh(s)),f.isFog?(g.fogNear.value=f.near,g.fogFar.value=f.far):f.isFogExp2&&(g.fogDensity.value=f.density)}function i(g,f,v,S,b){f.isMeshBasicMaterial||f.isMeshLambertMaterial?r(g,f):f.isMeshToonMaterial?(r(g,f),p(g,f)):f.isMeshPhongMaterial?(r(g,f),u(g,f)):f.isMeshStandardMaterial?(r(g,f),d(g,f),f.isMeshPhysicalMaterial&&h(g,f,b)):f.isMeshMatcapMaterial?(r(g,f),m(g,f)):f.isMeshDepthMaterial?r(g,f):f.isMeshDistanceMaterial?(r(g,f),_(g,f)):f.isMeshNormalMaterial?r(g,f):f.isLineBasicMaterial?(o(g,f),f.isLineDashedMaterial&&a(g,f)):f.isPointsMaterial?l(g,f,v,S):f.isSpriteMaterial?c(g,f):f.isShadowMaterial?(g.color.value.copy(f.color),g.opacity.value=f.opacity):f.isShaderMaterial&&(f.uniformsNeedUpdate=!1)}function r(g,f){g.opacity.value=f.opacity,f.color&&g.diffuse.value.copy(f.color),f.emissive&&g.emissive.value.copy(f.emissive).multiplyScalar(f.emissiveIntensity),f.map&&(g.map.value=f.map,t(f.map,g.mapTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,t(f.alphaMap,g.alphaMapTransform)),f.bumpMap&&(g.bumpMap.value=f.bumpMap,t(f.bumpMap,g.bumpMapTransform),g.bumpScale.value=f.bumpScale,f.side===nn&&(g.bumpScale.value*=-1)),f.normalMap&&(g.normalMap.value=f.normalMap,t(f.normalMap,g.normalMapTransform),g.normalScale.value.copy(f.normalScale),f.side===nn&&g.normalScale.value.negate()),f.displacementMap&&(g.displacementMap.value=f.displacementMap,t(f.displacementMap,g.displacementMapTransform),g.displacementScale.value=f.displacementScale,g.displacementBias.value=f.displacementBias),f.emissiveMap&&(g.emissiveMap.value=f.emissiveMap,t(f.emissiveMap,g.emissiveMapTransform)),f.specularMap&&(g.specularMap.value=f.specularMap,t(f.specularMap,g.specularMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest);const v=e.get(f),S=v.envMap,b=v.envMapRotation;S&&(g.envMap.value=S,Ki.copy(b),Ki.x*=-1,Ki.y*=-1,Ki.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(Ki.y*=-1,Ki.z*=-1),g.envMapRotation.value.setFromMatrix4(J_.makeRotationFromEuler(Ki)),g.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=f.reflectivity,g.ior.value=f.ior,g.refractionRatio.value=f.refractionRatio),f.lightMap&&(g.lightMap.value=f.lightMap,g.lightMapIntensity.value=f.lightMapIntensity,t(f.lightMap,g.lightMapTransform)),f.aoMap&&(g.aoMap.value=f.aoMap,g.aoMapIntensity.value=f.aoMapIntensity,t(f.aoMap,g.aoMapTransform))}function o(g,f){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,f.map&&(g.map.value=f.map,t(f.map,g.mapTransform))}function a(g,f){g.dashSize.value=f.dashSize,g.totalSize.value=f.dashSize+f.gapSize,g.scale.value=f.scale}function l(g,f,v,S){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,g.size.value=f.size*v,g.scale.value=S*.5,f.map&&(g.map.value=f.map,t(f.map,g.uvTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,t(f.alphaMap,g.alphaMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest)}function c(g,f){g.diffuse.value.copy(f.color),g.opacity.value=f.opacity,g.rotation.value=f.rotation,f.map&&(g.map.value=f.map,t(f.map,g.mapTransform)),f.alphaMap&&(g.alphaMap.value=f.alphaMap,t(f.alphaMap,g.alphaMapTransform)),f.alphaTest>0&&(g.alphaTest.value=f.alphaTest)}function u(g,f){g.specular.value.copy(f.specular),g.shininess.value=Math.max(f.shininess,1e-4)}function p(g,f){f.gradientMap&&(g.gradientMap.value=f.gradientMap)}function d(g,f){g.metalness.value=f.metalness,f.metalnessMap&&(g.metalnessMap.value=f.metalnessMap,t(f.metalnessMap,g.metalnessMapTransform)),g.roughness.value=f.roughness,f.roughnessMap&&(g.roughnessMap.value=f.roughnessMap,t(f.roughnessMap,g.roughnessMapTransform)),f.envMap&&(g.envMapIntensity.value=f.envMapIntensity)}function h(g,f,v){g.ior.value=f.ior,f.sheen>0&&(g.sheenColor.value.copy(f.sheenColor).multiplyScalar(f.sheen),g.sheenRoughness.value=f.sheenRoughness,f.sheenColorMap&&(g.sheenColorMap.value=f.sheenColorMap,t(f.sheenColorMap,g.sheenColorMapTransform)),f.sheenRoughnessMap&&(g.sheenRoughnessMap.value=f.sheenRoughnessMap,t(f.sheenRoughnessMap,g.sheenRoughnessMapTransform))),f.clearcoat>0&&(g.clearcoat.value=f.clearcoat,g.clearcoatRoughness.value=f.clearcoatRoughness,f.clearcoatMap&&(g.clearcoatMap.value=f.clearcoatMap,t(f.clearcoatMap,g.clearcoatMapTransform)),f.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=f.clearcoatRoughnessMap,t(f.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),f.clearcoatNormalMap&&(g.clearcoatNormalMap.value=f.clearcoatNormalMap,t(f.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(f.clearcoatNormalScale),f.side===nn&&g.clearcoatNormalScale.value.negate())),f.dispersion>0&&(g.dispersion.value=f.dispersion),f.iridescence>0&&(g.iridescence.value=f.iridescence,g.iridescenceIOR.value=f.iridescenceIOR,g.iridescenceThicknessMinimum.value=f.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=f.iridescenceThicknessRange[1],f.iridescenceMap&&(g.iridescenceMap.value=f.iridescenceMap,t(f.iridescenceMap,g.iridescenceMapTransform)),f.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=f.iridescenceThicknessMap,t(f.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),f.transmission>0&&(g.transmission.value=f.transmission,g.transmissionSamplerMap.value=v.texture,g.transmissionSamplerSize.value.set(v.width,v.height),f.transmissionMap&&(g.transmissionMap.value=f.transmissionMap,t(f.transmissionMap,g.transmissionMapTransform)),g.thickness.value=f.thickness,f.thicknessMap&&(g.thicknessMap.value=f.thicknessMap,t(f.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=f.attenuationDistance,g.attenuationColor.value.copy(f.attenuationColor)),f.anisotropy>0&&(g.anisotropyVector.value.set(f.anisotropy*Math.cos(f.anisotropyRotation),f.anisotropy*Math.sin(f.anisotropyRotation)),f.anisotropyMap&&(g.anisotropyMap.value=f.anisotropyMap,t(f.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=f.specularIntensity,g.specularColor.value.copy(f.specularColor),f.specularColorMap&&(g.specularColorMap.value=f.specularColorMap,t(f.specularColorMap,g.specularColorMapTransform)),f.specularIntensityMap&&(g.specularIntensityMap.value=f.specularIntensityMap,t(f.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,f){f.matcap&&(g.matcap.value=f.matcap)}function _(g,f){const v=e.get(f).light;g.referencePosition.value.setFromMatrixPosition(v.matrixWorld),g.nearDistance.value=v.shadow.camera.near,g.farDistance.value=v.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function Q_(s,e,t,n){let i={},r={},o=[];const a=s.getParameter(s.MAX_UNIFORM_BUFFER_BINDINGS);function l(v,S){const b=S.program;n.uniformBlockBinding(v,b)}function c(v,S){let b=i[v.id];b===void 0&&(m(v),b=u(v),i[v.id]=b,v.addEventListener("dispose",g));const A=S.program;n.updateUBOMapping(v,A);const P=e.render.frame;r[v.id]!==P&&(d(v),r[v.id]=P)}function u(v){const S=p();v.__bindingPointIndex=S;const b=s.createBuffer(),A=v.__size,P=v.usage;return s.bindBuffer(s.UNIFORM_BUFFER,b),s.bufferData(s.UNIFORM_BUFFER,A,P),s.bindBuffer(s.UNIFORM_BUFFER,null),s.bindBufferBase(s.UNIFORM_BUFFER,S,b),b}function p(){for(let v=0;v<a;v++)if(o.indexOf(v)===-1)return o.push(v),v;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function d(v){const S=i[v.id],b=v.uniforms,A=v.__cache;s.bindBuffer(s.UNIFORM_BUFFER,S);for(let P=0,L=b.length;P<L;P++){const C=Array.isArray(b[P])?b[P]:[b[P]];for(let E=0,M=C.length;E<M;E++){const w=C[E];if(h(w,P,E,A)===!0){const O=w.__offset,I=Array.isArray(w.value)?w.value:[w.value];let R=0;for(let U=0;U<I.length;U++){const T=I[U],D=_(T);typeof T=="number"||typeof T=="boolean"?(w.__data[0]=T,s.bufferSubData(s.UNIFORM_BUFFER,O+R,w.__data)):T.isMatrix3?(w.__data[0]=T.elements[0],w.__data[1]=T.elements[1],w.__data[2]=T.elements[2],w.__data[3]=0,w.__data[4]=T.elements[3],w.__data[5]=T.elements[4],w.__data[6]=T.elements[5],w.__data[7]=0,w.__data[8]=T.elements[6],w.__data[9]=T.elements[7],w.__data[10]=T.elements[8],w.__data[11]=0):(T.toArray(w.__data,R),R+=D.storage/Float32Array.BYTES_PER_ELEMENT)}s.bufferSubData(s.UNIFORM_BUFFER,O,w.__data)}}}s.bindBuffer(s.UNIFORM_BUFFER,null)}function h(v,S,b,A){const P=v.value,L=S+"_"+b;if(A[L]===void 0)return typeof P=="number"||typeof P=="boolean"?A[L]=P:A[L]=P.clone(),!0;{const C=A[L];if(typeof P=="number"||typeof P=="boolean"){if(C!==P)return A[L]=P,!0}else if(C.equals(P)===!1)return C.copy(P),!0}return!1}function m(v){const S=v.uniforms;let b=0;const A=16;for(let L=0,C=S.length;L<C;L++){const E=Array.isArray(S[L])?S[L]:[S[L]];for(let M=0,w=E.length;M<w;M++){const O=E[M],I=Array.isArray(O.value)?O.value:[O.value];for(let R=0,U=I.length;R<U;R++){const T=I[R],D=_(T),N=b%A,V=N%D.boundary,k=N+V;b+=V,k!==0&&A-k<D.storage&&(b+=A-k),O.__data=new Float32Array(D.storage/Float32Array.BYTES_PER_ELEMENT),O.__offset=b,b+=D.storage}}}const P=b%A;return P>0&&(b+=A-P),v.__size=b,v.__cache={},this}function _(v){const S={boundary:0,storage:0};return typeof v=="number"||typeof v=="boolean"?(S.boundary=4,S.storage=4):v.isVector2?(S.boundary=8,S.storage=8):v.isVector3||v.isColor?(S.boundary=16,S.storage=12):v.isVector4?(S.boundary=16,S.storage=16):v.isMatrix3?(S.boundary=48,S.storage=48):v.isMatrix4?(S.boundary=64,S.storage=64):v.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",v),S}function g(v){const S=v.target;S.removeEventListener("dispose",g);const b=o.indexOf(S.__bindingPointIndex);o.splice(b,1),s.deleteBuffer(i[S.id]),delete i[S.id],delete r[S.id]}function f(){for(const v in i)s.deleteBuffer(i[v]);o=[],i={},r={}}return{bind:l,update:c,dispose:f}}class ev{constructor(e={}){const{canvas:t=kd(),context:n=null,depth:i=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:u="default",failIfMajorPerformanceCaveat:p=!1,reversedDepthBuffer:d=!1}=e;this.isWebGLRenderer=!0;let h;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");h=n.getContextAttributes().alpha}else h=o;const m=new Uint32Array(4),_=new Int32Array(4);let g=null,f=null;const v=[],S=[];this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Oi,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const b=this;let A=!1;this._outputColorSpace=Mt;let P=0,L=0,C=null,E=-1,M=null;const w=new Ze,O=new Ze;let I=null;const R=new Be(0);let U=0,T=t.width,D=t.height,N=1,V=null,k=null;const Y=new Ze(0,0,T,D),j=new Ze(0,0,T,D);let q=!1;const ie=new dl;let fe=!1,J=!1;const W=new ze,ee=new G,se=new Ze,oe={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let he=!1;function We(){return C===null?N:1}let H=n;function He(B,Z){return t.getContext(B,Z)}try{const B={alpha:!0,depth:i,stencil:r,antialias:a,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:u,failIfMajorPerformanceCaveat:p};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${Zc}`),t.addEventListener("webglcontextlost",xe,!1),t.addEventListener("webglcontextrestored",Le,!1),t.addEventListener("webglcontextcreationerror",de,!1),H===null){const Z="webgl2";if(H=He(Z,B),H===null)throw He(Z)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(B){throw console.error("THREE.WebGLRenderer: "+B.message),B}let ve,ye,be,$e,Ae,Ve,dt,pt,y,x,F,z,X,K,ce,re,pe,Ee,ae,ge,Ue,Re,Te,qe;function $(){ve=new u1(H),ve.init(),Re=new q_(H,ve),ye=new i1(H,ve,e,Re),be=new W_(H,ve),ye.reversedDepthBuffer&&d&&be.buffers.depth.setReversed(!0),$e=new d1(H),Ae=new L_,Ve=new X_(H,ve,be,Ae,ye,Re,$e),dt=new r1(b),pt=new l1(b),y=new xm(H),Te=new t1(H,y),x=new h1(H,y,$e,Te),F=new m1(H,x,y,$e),ae=new p1(H,ye,Ve),re=new s1(Ae),z=new P_(b,dt,pt,ve,ye,Te,re),X=new Z_(b,Ae),K=new D_,ce=new z_(ve),Ee=new e1(b,dt,pt,be,F,h,l),pe=new H_(b,F,ye),qe=new Q_(H,$e,ye,be),ge=new n1(H,ve,$e),Ue=new f1(H,ve,$e),$e.programs=z.programs,b.capabilities=ye,b.extensions=ve,b.properties=Ae,b.renderLists=K,b.shadowMap=pe,b.state=be,b.info=$e}$();const _e=new $_(b,H);this.xr=_e,this.getContext=function(){return H},this.getContextAttributes=function(){return H.getContextAttributes()},this.forceContextLoss=function(){const B=ve.get("WEBGL_lose_context");B&&B.loseContext()},this.forceContextRestore=function(){const B=ve.get("WEBGL_lose_context");B&&B.restoreContext()},this.getPixelRatio=function(){return N},this.setPixelRatio=function(B){B!==void 0&&(N=B,this.setSize(T,D,!1))},this.getSize=function(B){return B.set(T,D)},this.setSize=function(B,Z,te=!0){if(_e.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}T=B,D=Z,t.width=Math.floor(B*N),t.height=Math.floor(Z*N),te===!0&&(t.style.width=B+"px",t.style.height=Z+"px"),this.setViewport(0,0,B,Z)},this.getDrawingBufferSize=function(B){return B.set(T*N,D*N).floor()},this.setDrawingBufferSize=function(B,Z,te){T=B,D=Z,N=te,t.width=Math.floor(B*te),t.height=Math.floor(Z*te),this.setViewport(0,0,B,Z)},this.getCurrentViewport=function(B){return B.copy(w)},this.getViewport=function(B){return B.copy(Y)},this.setViewport=function(B,Z,te,ne){B.isVector4?Y.set(B.x,B.y,B.z,B.w):Y.set(B,Z,te,ne),be.viewport(w.copy(Y).multiplyScalar(N).round())},this.getScissor=function(B){return B.copy(j)},this.setScissor=function(B,Z,te,ne){B.isVector4?j.set(B.x,B.y,B.z,B.w):j.set(B,Z,te,ne),be.scissor(O.copy(j).multiplyScalar(N).round())},this.getScissorTest=function(){return q},this.setScissorTest=function(B){be.setScissorTest(q=B)},this.setOpaqueSort=function(B){V=B},this.setTransparentSort=function(B){k=B},this.getClearColor=function(B){return B.copy(Ee.getClearColor())},this.setClearColor=function(){Ee.setClearColor(...arguments)},this.getClearAlpha=function(){return Ee.getClearAlpha()},this.setClearAlpha=function(){Ee.setClearAlpha(...arguments)},this.clear=function(B=!0,Z=!0,te=!0){let ne=0;if(B){let Q=!1;if(C!==null){const me=C.texture.format;Q=me===ol||me===rl||me===sl}if(Q){const me=C.texture.type,we=me===ti||me===zi||me===Tr||me===wr||me===nl||me===il,Ie=Ee.getClearColor(),Ce=Ee.getClearAlpha(),ke=Ie.r,Ge=Ie.g,Ne=Ie.b;we?(m[0]=ke,m[1]=Ge,m[2]=Ne,m[3]=Ce,H.clearBufferuiv(H.COLOR,0,m)):(_[0]=ke,_[1]=Ge,_[2]=Ne,_[3]=Ce,H.clearBufferiv(H.COLOR,0,_))}else ne|=H.COLOR_BUFFER_BIT}Z&&(ne|=H.DEPTH_BUFFER_BIT),te&&(ne|=H.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),H.clear(ne)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",xe,!1),t.removeEventListener("webglcontextrestored",Le,!1),t.removeEventListener("webglcontextcreationerror",de,!1),Ee.dispose(),K.dispose(),ce.dispose(),Ae.dispose(),dt.dispose(),pt.dispose(),F.dispose(),Te.dispose(),qe.dispose(),z.dispose(),_e.dispose(),_e.removeEventListener("sessionstart",Xn),_e.removeEventListener("sessionend",Ul),Vi.stop()};function xe(B){B.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),A=!0}function Le(){console.log("THREE.WebGLRenderer: Context Restored."),A=!1;const B=$e.autoReset,Z=pe.enabled,te=pe.autoUpdate,ne=pe.needsUpdate,Q=pe.type;$(),$e.autoReset=B,pe.enabled=Z,pe.autoUpdate=te,pe.needsUpdate=ne,pe.type=Q}function de(B){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",B.statusMessage)}function ue(B){const Z=B.target;Z.removeEventListener("dispose",ue),De(Z)}function De(B){Xe(B),Ae.remove(B)}function Xe(B){const Z=Ae.get(B).programs;Z!==void 0&&(Z.forEach(function(te){z.releaseProgram(te)}),B.isShaderMaterial&&z.releaseShaderCache(B))}this.renderBufferDirect=function(B,Z,te,ne,Q,me){Z===null&&(Z=oe);const we=Q.isMesh&&Q.matrixWorld.determinant()<0,Ie=Pf(B,Z,te,ne,Q);be.setMaterial(ne,we);let Ce=te.index,ke=1;if(ne.wireframe===!0){if(Ce=x.getWireframeAttribute(te),Ce===void 0)return;ke=2}const Ge=te.drawRange,Ne=te.attributes.position;let Qe=Ge.start*ke,ct=(Ge.start+Ge.count)*ke;me!==null&&(Qe=Math.max(Qe,me.start*ke),ct=Math.min(ct,(me.start+me.count)*ke)),Ce!==null?(Qe=Math.max(Qe,0),ct=Math.min(ct,Ce.count)):Ne!=null&&(Qe=Math.max(Qe,0),ct=Math.min(ct,Ne.count));const Tt=ct-Qe;if(Tt<0||Tt===1/0)return;Te.setup(Q,ne,Ie,te,Ce);let mt,ut=ge;if(Ce!==null&&(mt=y.get(Ce),ut=Ue,ut.setIndex(mt)),Q.isMesh)ne.wireframe===!0?(be.setLineWidth(ne.wireframeLinewidth*We()),ut.setMode(H.LINES)):ut.setMode(H.TRIANGLES);else if(Q.isLine){let Oe=ne.linewidth;Oe===void 0&&(Oe=1),be.setLineWidth(Oe*We()),Q.isLineSegments?ut.setMode(H.LINES):Q.isLineLoop?ut.setMode(H.LINE_LOOP):ut.setMode(H.LINE_STRIP)}else Q.isPoints?ut.setMode(H.POINTS):Q.isSprite&&ut.setMode(H.TRIANGLES);if(Q.isBatchedMesh)if(Q._multiDrawInstances!==null)Ir("THREE.WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),ut.renderMultiDrawInstances(Q._multiDrawStarts,Q._multiDrawCounts,Q._multiDrawCount,Q._multiDrawInstances);else if(ve.get("WEBGL_multi_draw"))ut.renderMultiDraw(Q._multiDrawStarts,Q._multiDrawCounts,Q._multiDrawCount);else{const Oe=Q._multiDrawStarts,St=Q._multiDrawCounts,it=Q._multiDrawCount,un=Ce?y.get(Ce).bytesPerElement:1,os=Ae.get(ne).currentProgram.getUniforms();for(let hn=0;hn<it;hn++)os.setValue(H,"_gl_DrawID",hn),ut.render(Oe[hn]/un,St[hn])}else if(Q.isInstancedMesh)ut.renderInstances(Qe,Tt,Q.count);else if(te.isInstancedBufferGeometry){const Oe=te._maxInstanceCount!==void 0?te._maxInstanceCount:1/0,St=Math.min(te.instanceCount,Oe);ut.renderInstances(Qe,Tt,St)}else ut.render(Qe,Tt)};function ft(B,Z,te){B.transparent===!0&&B.side===_t&&B.forceSinglePass===!1?(B.side=nn,B.needsUpdate=!0,Gr(B,Z,te),B.side=yi,B.needsUpdate=!0,Gr(B,Z,te),B.side=_t):Gr(B,Z,te)}this.compile=function(B,Z,te=null){te===null&&(te=B),f=ce.get(te),f.init(Z),S.push(f),te.traverseVisible(function(Q){Q.isLight&&Q.layers.test(Z.layers)&&(f.pushLight(Q),Q.castShadow&&f.pushShadow(Q))}),B!==te&&B.traverseVisible(function(Q){Q.isLight&&Q.layers.test(Z.layers)&&(f.pushLight(Q),Q.castShadow&&f.pushShadow(Q))}),f.setupLights();const ne=new Set;return B.traverse(function(Q){if(!(Q.isMesh||Q.isPoints||Q.isLine||Q.isSprite))return;const me=Q.material;if(me)if(Array.isArray(me))for(let we=0;we<me.length;we++){const Ie=me[we];ft(Ie,te,Q),ne.add(Ie)}else ft(me,te,Q),ne.add(me)}),f=S.pop(),ne},this.compileAsync=function(B,Z,te=null){const ne=this.compile(B,Z,te);return new Promise(Q=>{function me(){if(ne.forEach(function(we){Ae.get(we).currentProgram.isReady()&&ne.delete(we)}),ne.size===0){Q(B);return}setTimeout(me,10)}ve.get("KHR_parallel_shader_compile")!==null?me():setTimeout(me,10)})};let rt=null;function si(B){rt&&rt(B)}function Xn(){Vi.stop()}function Ul(){Vi.start()}const Vi=new uf;Vi.setAnimationLoop(si),typeof self<"u"&&Vi.setContext(self),this.setAnimationLoop=function(B){rt=B,_e.setAnimationLoop(B),B===null?Vi.stop():Vi.start()},_e.addEventListener("sessionstart",Xn),_e.addEventListener("sessionend",Ul),this.render=function(B,Z){if(Z!==void 0&&Z.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(A===!0)return;if(B.matrixWorldAutoUpdate===!0&&B.updateMatrixWorld(),Z.parent===null&&Z.matrixWorldAutoUpdate===!0&&Z.updateMatrixWorld(),_e.enabled===!0&&_e.isPresenting===!0&&(_e.cameraAutoUpdate===!0&&_e.updateCamera(Z),Z=_e.getCamera()),B.isScene===!0&&B.onBeforeRender(b,B,Z,C),f=ce.get(B,S.length),f.init(Z),S.push(f),W.multiplyMatrices(Z.projectionMatrix,Z.matrixWorldInverse),ie.setFromProjectionMatrix(W,Qn,Z.reversedDepth),J=this.localClippingEnabled,fe=re.init(this.clippingPlanes,J),g=K.get(B,v.length),g.init(),v.push(g),_e.enabled===!0&&_e.isPresenting===!0){const me=b.xr.getDepthSensingMesh();me!==null&&Zo(me,Z,-1/0,b.sortObjects)}Zo(B,Z,0,b.sortObjects),g.finish(),b.sortObjects===!0&&g.sort(V,k),he=_e.enabled===!1||_e.isPresenting===!1||_e.hasDepthSensing()===!1,he&&Ee.addToRenderList(g,B),this.info.render.frame++,fe===!0&&re.beginShadows();const te=f.state.shadowsArray;pe.render(te,B,Z),fe===!0&&re.endShadows(),this.info.autoReset===!0&&this.info.reset();const ne=g.opaque,Q=g.transmissive;if(f.setupLights(),Z.isArrayCamera){const me=Z.cameras;if(Q.length>0)for(let we=0,Ie=me.length;we<Ie;we++){const Ce=me[we];Fl(ne,Q,B,Ce)}he&&Ee.render(B);for(let we=0,Ie=me.length;we<Ie;we++){const Ce=me[we];Nl(g,B,Ce,Ce.viewport)}}else Q.length>0&&Fl(ne,Q,B,Z),he&&Ee.render(B),Nl(g,B,Z);C!==null&&L===0&&(Ve.updateMultisampleRenderTarget(C),Ve.updateRenderTargetMipmap(C)),B.isScene===!0&&B.onAfterRender(b,B,Z),Te.resetDefaultState(),E=-1,M=null,S.pop(),S.length>0?(f=S[S.length-1],fe===!0&&re.setGlobalState(b.clippingPlanes,f.state.camera)):f=null,v.pop(),v.length>0?g=v[v.length-1]:g=null};function Zo(B,Z,te,ne){if(B.visible===!1)return;if(B.layers.test(Z.layers)){if(B.isGroup)te=B.renderOrder;else if(B.isLOD)B.autoUpdate===!0&&B.update(Z);else if(B.isLight)f.pushLight(B),B.castShadow&&f.pushShadow(B);else if(B.isSprite){if(!B.frustumCulled||ie.intersectsSprite(B)){ne&&se.setFromMatrixPosition(B.matrixWorld).applyMatrix4(W);const we=F.update(B),Ie=B.material;Ie.visible&&g.push(B,we,Ie,te,se.z,null)}}else if((B.isMesh||B.isLine||B.isPoints)&&(!B.frustumCulled||ie.intersectsObject(B))){const we=F.update(B),Ie=B.material;if(ne&&(B.boundingSphere!==void 0?(B.boundingSphere===null&&B.computeBoundingSphere(),se.copy(B.boundingSphere.center)):(we.boundingSphere===null&&we.computeBoundingSphere(),se.copy(we.boundingSphere.center)),se.applyMatrix4(B.matrixWorld).applyMatrix4(W)),Array.isArray(Ie)){const Ce=we.groups;for(let ke=0,Ge=Ce.length;ke<Ge;ke++){const Ne=Ce[ke],Qe=Ie[Ne.materialIndex];Qe&&Qe.visible&&g.push(B,we,Qe,te,se.z,Ne)}}else Ie.visible&&g.push(B,we,Ie,te,se.z,null)}}const me=B.children;for(let we=0,Ie=me.length;we<Ie;we++)Zo(me[we],Z,te,ne)}function Nl(B,Z,te,ne){const Q=B.opaque,me=B.transmissive,we=B.transparent;f.setupLightsView(te),fe===!0&&re.setGlobalState(b.clippingPlanes,te),ne&&be.viewport(w.copy(ne)),Q.length>0&&Hr(Q,Z,te),me.length>0&&Hr(me,Z,te),we.length>0&&Hr(we,Z,te),be.buffers.depth.setTest(!0),be.buffers.depth.setMask(!0),be.buffers.color.setMask(!0),be.setPolygonOffset(!1)}function Fl(B,Z,te,ne){if((te.isScene===!0?te.overrideMaterial:null)!==null)return;f.state.transmissionRenderTarget[ne.id]===void 0&&(f.state.transmissionRenderTarget[ne.id]=new ki(1,1,{generateMipmaps:!0,type:ve.has("EXT_color_buffer_half_float")||ve.has("EXT_color_buffer_float")?Vn:ti,minFilter:Pn,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:et.workingColorSpace}));const me=f.state.transmissionRenderTarget[ne.id],we=ne.viewport||w;me.setSize(we.z*b.transmissionResolutionScale,we.w*b.transmissionResolutionScale);const Ie=b.getRenderTarget(),Ce=b.getActiveCubeFace(),ke=b.getActiveMipmapLevel();b.setRenderTarget(me),b.getClearColor(R),U=b.getClearAlpha(),U<1&&b.setClearColor(16777215,.5),b.clear(),he&&Ee.render(te);const Ge=b.toneMapping;b.toneMapping=Oi;const Ne=ne.viewport;if(ne.viewport!==void 0&&(ne.viewport=void 0),f.setupLightsView(ne),fe===!0&&re.setGlobalState(b.clippingPlanes,ne),Hr(B,te,ne),Ve.updateMultisampleRenderTarget(me),Ve.updateRenderTargetMipmap(me),ve.has("WEBGL_multisampled_render_to_texture")===!1){let Qe=!1;for(let ct=0,Tt=Z.length;ct<Tt;ct++){const mt=Z[ct],ut=mt.object,Oe=mt.geometry,St=mt.material,it=mt.group;if(St.side===_t&&ut.layers.test(ne.layers)){const un=St.side;St.side=nn,St.needsUpdate=!0,Ol(ut,te,ne,Oe,St,it),St.side=un,St.needsUpdate=!0,Qe=!0}}Qe===!0&&(Ve.updateMultisampleRenderTarget(me),Ve.updateRenderTargetMipmap(me))}b.setRenderTarget(Ie,Ce,ke),b.setClearColor(R,U),Ne!==void 0&&(ne.viewport=Ne),b.toneMapping=Ge}function Hr(B,Z,te){const ne=Z.isScene===!0?Z.overrideMaterial:null;for(let Q=0,me=B.length;Q<me;Q++){const we=B[Q],Ie=we.object,Ce=we.geometry,ke=we.group;let Ge=we.material;Ge.allowOverride===!0&&ne!==null&&(Ge=ne),Ie.layers.test(te.layers)&&Ol(Ie,Z,te,Ce,Ge,ke)}}function Ol(B,Z,te,ne,Q,me){B.onBeforeRender(b,Z,te,ne,Q,me),B.modelViewMatrix.multiplyMatrices(te.matrixWorldInverse,B.matrixWorld),B.normalMatrix.getNormalMatrix(B.modelViewMatrix),Q.onBeforeRender(b,Z,te,ne,B,me),Q.transparent===!0&&Q.side===_t&&Q.forceSinglePass===!1?(Q.side=nn,Q.needsUpdate=!0,b.renderBufferDirect(te,Z,ne,Q,B,me),Q.side=yi,Q.needsUpdate=!0,b.renderBufferDirect(te,Z,ne,Q,B,me),Q.side=_t):b.renderBufferDirect(te,Z,ne,Q,B,me),B.onAfterRender(b,Z,te,ne,Q,me)}function Gr(B,Z,te){Z.isScene!==!0&&(Z=oe);const ne=Ae.get(B),Q=f.state.lights,me=f.state.shadowsArray,we=Q.state.version,Ie=z.getParameters(B,Q.state,me,Z,te),Ce=z.getProgramCacheKey(Ie);let ke=ne.programs;ne.environment=B.isMeshStandardMaterial?Z.environment:null,ne.fog=Z.fog,ne.envMap=(B.isMeshStandardMaterial?pt:dt).get(B.envMap||ne.environment),ne.envMapRotation=ne.environment!==null&&B.envMap===null?Z.environmentRotation:B.envMapRotation,ke===void 0&&(B.addEventListener("dispose",ue),ke=new Map,ne.programs=ke);let Ge=ke.get(Ce);if(Ge!==void 0){if(ne.currentProgram===Ge&&ne.lightsStateVersion===we)return zl(B,Ie),Ge}else Ie.uniforms=z.getUniforms(B),B.onBeforeCompile(Ie,b),Ge=z.acquireProgram(Ie,Ce),ke.set(Ce,Ge),ne.uniforms=Ie.uniforms;const Ne=ne.uniforms;return(!B.isShaderMaterial&&!B.isRawShaderMaterial||B.clipping===!0)&&(Ne.clippingPlanes=re.uniform),zl(B,Ie),ne.needsLights=If(B),ne.lightsStateVersion=we,ne.needsLights&&(Ne.ambientLightColor.value=Q.state.ambient,Ne.lightProbe.value=Q.state.probe,Ne.directionalLights.value=Q.state.directional,Ne.directionalLightShadows.value=Q.state.directionalShadow,Ne.spotLights.value=Q.state.spot,Ne.spotLightShadows.value=Q.state.spotShadow,Ne.rectAreaLights.value=Q.state.rectArea,Ne.ltc_1.value=Q.state.rectAreaLTC1,Ne.ltc_2.value=Q.state.rectAreaLTC2,Ne.pointLights.value=Q.state.point,Ne.pointLightShadows.value=Q.state.pointShadow,Ne.hemisphereLights.value=Q.state.hemi,Ne.directionalShadowMap.value=Q.state.directionalShadowMap,Ne.directionalShadowMatrix.value=Q.state.directionalShadowMatrix,Ne.spotShadowMap.value=Q.state.spotShadowMap,Ne.spotLightMatrix.value=Q.state.spotLightMatrix,Ne.spotLightMap.value=Q.state.spotLightMap,Ne.pointShadowMap.value=Q.state.pointShadowMap,Ne.pointShadowMatrix.value=Q.state.pointShadowMatrix),ne.currentProgram=Ge,ne.uniformsList=null,Ge}function Bl(B){if(B.uniformsList===null){const Z=B.currentProgram.getUniforms();B.uniformsList=Po.seqWithValue(Z.seq,B.uniforms)}return B.uniformsList}function zl(B,Z){const te=Ae.get(B);te.outputColorSpace=Z.outputColorSpace,te.batching=Z.batching,te.batchingColor=Z.batchingColor,te.instancing=Z.instancing,te.instancingColor=Z.instancingColor,te.instancingMorph=Z.instancingMorph,te.skinning=Z.skinning,te.morphTargets=Z.morphTargets,te.morphNormals=Z.morphNormals,te.morphColors=Z.morphColors,te.morphTargetsCount=Z.morphTargetsCount,te.numClippingPlanes=Z.numClippingPlanes,te.numIntersection=Z.numClipIntersection,te.vertexAlphas=Z.vertexAlphas,te.vertexTangents=Z.vertexTangents,te.toneMapping=Z.toneMapping}function Pf(B,Z,te,ne,Q){Z.isScene!==!0&&(Z=oe),Ve.resetTextureUnits();const me=Z.fog,we=ne.isMeshStandardMaterial?Z.environment:null,Ie=C===null?b.outputColorSpace:C.isXRRenderTarget===!0?C.texture.colorSpace:Kt,Ce=(ne.isMeshStandardMaterial?pt:dt).get(ne.envMap||we),ke=ne.vertexColors===!0&&!!te.attributes.color&&te.attributes.color.itemSize===4,Ge=!!te.attributes.tangent&&(!!ne.normalMap||ne.anisotropy>0),Ne=!!te.morphAttributes.position,Qe=!!te.morphAttributes.normal,ct=!!te.morphAttributes.color;let Tt=Oi;ne.toneMapped&&(C===null||C.isXRRenderTarget===!0)&&(Tt=b.toneMapping);const mt=te.morphAttributes.position||te.morphAttributes.normal||te.morphAttributes.color,ut=mt!==void 0?mt.length:0,Oe=Ae.get(ne),St=f.state.lights;if(fe===!0&&(J===!0||B!==M)){const jt=B===M&&ne.id===E;re.setState(ne,B,jt)}let it=!1;ne.version===Oe.__version?(Oe.needsLights&&Oe.lightsStateVersion!==St.state.version||Oe.outputColorSpace!==Ie||Q.isBatchedMesh&&Oe.batching===!1||!Q.isBatchedMesh&&Oe.batching===!0||Q.isBatchedMesh&&Oe.batchingColor===!0&&Q.colorTexture===null||Q.isBatchedMesh&&Oe.batchingColor===!1&&Q.colorTexture!==null||Q.isInstancedMesh&&Oe.instancing===!1||!Q.isInstancedMesh&&Oe.instancing===!0||Q.isSkinnedMesh&&Oe.skinning===!1||!Q.isSkinnedMesh&&Oe.skinning===!0||Q.isInstancedMesh&&Oe.instancingColor===!0&&Q.instanceColor===null||Q.isInstancedMesh&&Oe.instancingColor===!1&&Q.instanceColor!==null||Q.isInstancedMesh&&Oe.instancingMorph===!0&&Q.morphTexture===null||Q.isInstancedMesh&&Oe.instancingMorph===!1&&Q.morphTexture!==null||Oe.envMap!==Ce||ne.fog===!0&&Oe.fog!==me||Oe.numClippingPlanes!==void 0&&(Oe.numClippingPlanes!==re.numPlanes||Oe.numIntersection!==re.numIntersection)||Oe.vertexAlphas!==ke||Oe.vertexTangents!==Ge||Oe.morphTargets!==Ne||Oe.morphNormals!==Qe||Oe.morphColors!==ct||Oe.toneMapping!==Tt||Oe.morphTargetsCount!==ut)&&(it=!0):(it=!0,Oe.__version=ne.version);let un=Oe.currentProgram;it===!0&&(un=Gr(ne,Z,Q));let os=!1,hn=!1,js=!1;const bt=un.getUniforms(),xn=Oe.uniforms;if(be.useProgram(un.program)&&(os=!0,hn=!0,js=!0),ne.id!==E&&(E=ne.id,hn=!0),os||M!==B){be.buffers.depth.getReversed()&&B.reversedDepth!==!0&&(B._reversedDepth=!0,B.updateProjectionMatrix()),bt.setValue(H,"projectionMatrix",B.projectionMatrix),bt.setValue(H,"viewMatrix",B.matrixWorldInverse);const rn=bt.map.cameraPosition;rn!==void 0&&rn.setValue(H,ee.setFromMatrixPosition(B.matrixWorld)),ye.logarithmicDepthBuffer&&bt.setValue(H,"logDepthBufFC",2/(Math.log(B.far+1)/Math.LN2)),(ne.isMeshPhongMaterial||ne.isMeshToonMaterial||ne.isMeshLambertMaterial||ne.isMeshBasicMaterial||ne.isMeshStandardMaterial||ne.isShaderMaterial)&&bt.setValue(H,"isOrthographic",B.isOrthographicCamera===!0),M!==B&&(M=B,hn=!0,js=!0)}if(Q.isSkinnedMesh){bt.setOptional(H,Q,"bindMatrix"),bt.setOptional(H,Q,"bindMatrixInverse");const jt=Q.skeleton;jt&&(jt.boneTexture===null&&jt.computeBoneTexture(),bt.setValue(H,"boneTexture",jt.boneTexture,Ve))}Q.isBatchedMesh&&(bt.setOptional(H,Q,"batchingTexture"),bt.setValue(H,"batchingTexture",Q._matricesTexture,Ve),bt.setOptional(H,Q,"batchingIdTexture"),bt.setValue(H,"batchingIdTexture",Q._indirectTexture,Ve),bt.setOptional(H,Q,"batchingColorTexture"),Q._colorsTexture!==null&&bt.setValue(H,"batchingColorTexture",Q._colorsTexture,Ve));const yn=te.morphAttributes;if((yn.position!==void 0||yn.normal!==void 0||yn.color!==void 0)&&ae.update(Q,te,un),(hn||Oe.receiveShadow!==Q.receiveShadow)&&(Oe.receiveShadow=Q.receiveShadow,bt.setValue(H,"receiveShadow",Q.receiveShadow)),ne.isMeshGouraudMaterial&&ne.envMap!==null&&(xn.envMap.value=Ce,xn.flipEnvMap.value=Ce.isCubeTexture&&Ce.isRenderTargetTexture===!1?-1:1),ne.isMeshStandardMaterial&&ne.envMap===null&&Z.environment!==null&&(xn.envMapIntensity.value=Z.environmentIntensity),hn&&(bt.setValue(H,"toneMappingExposure",b.toneMappingExposure),Oe.needsLights&&Lf(xn,js),me&&ne.fog===!0&&X.refreshFogUniforms(xn,me),X.refreshMaterialUniforms(xn,ne,N,D,f.state.transmissionRenderTarget[B.id]),Po.upload(H,Bl(Oe),xn,Ve)),ne.isShaderMaterial&&ne.uniformsNeedUpdate===!0&&(Po.upload(H,Bl(Oe),xn,Ve),ne.uniformsNeedUpdate=!1),ne.isSpriteMaterial&&bt.setValue(H,"center",Q.center),bt.setValue(H,"modelViewMatrix",Q.modelViewMatrix),bt.setValue(H,"normalMatrix",Q.normalMatrix),bt.setValue(H,"modelMatrix",Q.matrixWorld),ne.isShaderMaterial||ne.isRawShaderMaterial){const jt=ne.uniformsGroups;for(let rn=0,Qo=jt.length;rn<Qo;rn++){const Hi=jt[rn];qe.update(Hi,un),qe.bind(Hi,un)}}return un}function Lf(B,Z){B.ambientLightColor.needsUpdate=Z,B.lightProbe.needsUpdate=Z,B.directionalLights.needsUpdate=Z,B.directionalLightShadows.needsUpdate=Z,B.pointLights.needsUpdate=Z,B.pointLightShadows.needsUpdate=Z,B.spotLights.needsUpdate=Z,B.spotLightShadows.needsUpdate=Z,B.rectAreaLights.needsUpdate=Z,B.hemisphereLights.needsUpdate=Z}function If(B){return B.isMeshLambertMaterial||B.isMeshToonMaterial||B.isMeshPhongMaterial||B.isMeshStandardMaterial||B.isShadowMaterial||B.isShaderMaterial&&B.lights===!0}this.getActiveCubeFace=function(){return P},this.getActiveMipmapLevel=function(){return L},this.getRenderTarget=function(){return C},this.setRenderTargetTextures=function(B,Z,te){const ne=Ae.get(B);ne.__autoAllocateDepthBuffer=B.resolveDepthBuffer===!1,ne.__autoAllocateDepthBuffer===!1&&(ne.__useRenderToTexture=!1),Ae.get(B.texture).__webglTexture=Z,Ae.get(B.depthTexture).__webglTexture=ne.__autoAllocateDepthBuffer?void 0:te,ne.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(B,Z){const te=Ae.get(B);te.__webglFramebuffer=Z,te.__useDefaultFramebuffer=Z===void 0};const Df=H.createFramebuffer();this.setRenderTarget=function(B,Z=0,te=0){C=B,P=Z,L=te;let ne=!0,Q=null,me=!1,we=!1;if(B){const Ce=Ae.get(B);if(Ce.__useDefaultFramebuffer!==void 0)be.bindFramebuffer(H.FRAMEBUFFER,null),ne=!1;else if(Ce.__webglFramebuffer===void 0)Ve.setupRenderTarget(B);else if(Ce.__hasExternalTextures)Ve.rebindTextures(B,Ae.get(B.texture).__webglTexture,Ae.get(B.depthTexture).__webglTexture);else if(B.depthBuffer){const Ne=B.depthTexture;if(Ce.__boundDepthTexture!==Ne){if(Ne!==null&&Ae.has(Ne)&&(B.width!==Ne.image.width||B.height!==Ne.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");Ve.setupDepthRenderbuffer(B)}}const ke=B.texture;(ke.isData3DTexture||ke.isDataArrayTexture||ke.isCompressedArrayTexture)&&(we=!0);const Ge=Ae.get(B).__webglFramebuffer;B.isWebGLCubeRenderTarget?(Array.isArray(Ge[Z])?Q=Ge[Z][te]:Q=Ge[Z],me=!0):B.samples>0&&Ve.useMultisampledRTT(B)===!1?Q=Ae.get(B).__webglMultisampledFramebuffer:Array.isArray(Ge)?Q=Ge[te]:Q=Ge,w.copy(B.viewport),O.copy(B.scissor),I=B.scissorTest}else w.copy(Y).multiplyScalar(N).floor(),O.copy(j).multiplyScalar(N).floor(),I=q;if(te!==0&&(Q=Df),be.bindFramebuffer(H.FRAMEBUFFER,Q)&&ne&&be.drawBuffers(B,Q),be.viewport(w),be.scissor(O),be.setScissorTest(I),me){const Ce=Ae.get(B.texture);H.framebufferTexture2D(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_CUBE_MAP_POSITIVE_X+Z,Ce.__webglTexture,te)}else if(we){const Ce=Z;for(let ke=0;ke<B.textures.length;ke++){const Ge=Ae.get(B.textures[ke]);H.framebufferTextureLayer(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0+ke,Ge.__webglTexture,te,Ce)}}else if(B!==null&&te!==0){const Ce=Ae.get(B.texture);H.framebufferTexture2D(H.FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,Ce.__webglTexture,te)}E=-1},this.readRenderTargetPixels=function(B,Z,te,ne,Q,me,we,Ie=0){if(!(B&&B.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let Ce=Ae.get(B).__webglFramebuffer;if(B.isWebGLCubeRenderTarget&&we!==void 0&&(Ce=Ce[we]),Ce){be.bindFramebuffer(H.FRAMEBUFFER,Ce);try{const ke=B.textures[Ie],Ge=ke.format,Ne=ke.type;if(!ye.textureFormatReadable(Ge)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!ye.textureTypeReadable(Ne)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}Z>=0&&Z<=B.width-ne&&te>=0&&te<=B.height-Q&&(B.textures.length>1&&H.readBuffer(H.COLOR_ATTACHMENT0+Ie),H.readPixels(Z,te,ne,Q,Re.convert(Ge),Re.convert(Ne),me))}finally{const ke=C!==null?Ae.get(C).__webglFramebuffer:null;be.bindFramebuffer(H.FRAMEBUFFER,ke)}}},this.readRenderTargetPixelsAsync=async function(B,Z,te,ne,Q,me,we,Ie=0){if(!(B&&B.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let Ce=Ae.get(B).__webglFramebuffer;if(B.isWebGLCubeRenderTarget&&we!==void 0&&(Ce=Ce[we]),Ce)if(Z>=0&&Z<=B.width-ne&&te>=0&&te<=B.height-Q){be.bindFramebuffer(H.FRAMEBUFFER,Ce);const ke=B.textures[Ie],Ge=ke.format,Ne=ke.type;if(!ye.textureFormatReadable(Ge))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!ye.textureTypeReadable(Ne))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const Qe=H.createBuffer();H.bindBuffer(H.PIXEL_PACK_BUFFER,Qe),H.bufferData(H.PIXEL_PACK_BUFFER,me.byteLength,H.STREAM_READ),B.textures.length>1&&H.readBuffer(H.COLOR_ATTACHMENT0+Ie),H.readPixels(Z,te,ne,Q,Re.convert(Ge),Re.convert(Ne),0);const ct=C!==null?Ae.get(C).__webglFramebuffer:null;be.bindFramebuffer(H.FRAMEBUFFER,ct);const Tt=H.fenceSync(H.SYNC_GPU_COMMANDS_COMPLETE,0);return H.flush(),await Vd(H,Tt,4),H.bindBuffer(H.PIXEL_PACK_BUFFER,Qe),H.getBufferSubData(H.PIXEL_PACK_BUFFER,0,me),H.deleteBuffer(Qe),H.deleteSync(Tt),me}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(B,Z=null,te=0){const ne=Math.pow(2,-te),Q=Math.floor(B.image.width*ne),me=Math.floor(B.image.height*ne),we=Z!==null?Z.x:0,Ie=Z!==null?Z.y:0;Ve.setTexture2D(B,0),H.copyTexSubImage2D(H.TEXTURE_2D,te,0,0,we,Ie,Q,me),be.unbindTexture()};const Uf=H.createFramebuffer(),Nf=H.createFramebuffer();this.copyTextureToTexture=function(B,Z,te=null,ne=null,Q=0,me=null){me===null&&(Q!==0?(Ir("WebGLRenderer: copyTextureToTexture function signature has changed to support src and dst mipmap levels."),me=Q,Q=0):me=0);let we,Ie,Ce,ke,Ge,Ne,Qe,ct,Tt;const mt=B.isCompressedTexture?B.mipmaps[me]:B.image;if(te!==null)we=te.max.x-te.min.x,Ie=te.max.y-te.min.y,Ce=te.isBox3?te.max.z-te.min.z:1,ke=te.min.x,Ge=te.min.y,Ne=te.isBox3?te.min.z:0;else{const yn=Math.pow(2,-Q);we=Math.floor(mt.width*yn),Ie=Math.floor(mt.height*yn),B.isDataArrayTexture?Ce=mt.depth:B.isData3DTexture?Ce=Math.floor(mt.depth*yn):Ce=1,ke=0,Ge=0,Ne=0}ne!==null?(Qe=ne.x,ct=ne.y,Tt=ne.z):(Qe=0,ct=0,Tt=0);const ut=Re.convert(Z.format),Oe=Re.convert(Z.type);let St;Z.isData3DTexture?(Ve.setTexture3D(Z,0),St=H.TEXTURE_3D):Z.isDataArrayTexture||Z.isCompressedArrayTexture?(Ve.setTexture2DArray(Z,0),St=H.TEXTURE_2D_ARRAY):(Ve.setTexture2D(Z,0),St=H.TEXTURE_2D),H.pixelStorei(H.UNPACK_FLIP_Y_WEBGL,Z.flipY),H.pixelStorei(H.UNPACK_PREMULTIPLY_ALPHA_WEBGL,Z.premultiplyAlpha),H.pixelStorei(H.UNPACK_ALIGNMENT,Z.unpackAlignment);const it=H.getParameter(H.UNPACK_ROW_LENGTH),un=H.getParameter(H.UNPACK_IMAGE_HEIGHT),os=H.getParameter(H.UNPACK_SKIP_PIXELS),hn=H.getParameter(H.UNPACK_SKIP_ROWS),js=H.getParameter(H.UNPACK_SKIP_IMAGES);H.pixelStorei(H.UNPACK_ROW_LENGTH,mt.width),H.pixelStorei(H.UNPACK_IMAGE_HEIGHT,mt.height),H.pixelStorei(H.UNPACK_SKIP_PIXELS,ke),H.pixelStorei(H.UNPACK_SKIP_ROWS,Ge),H.pixelStorei(H.UNPACK_SKIP_IMAGES,Ne);const bt=B.isDataArrayTexture||B.isData3DTexture,xn=Z.isDataArrayTexture||Z.isData3DTexture;if(B.isDepthTexture){const yn=Ae.get(B),jt=Ae.get(Z),rn=Ae.get(yn.__renderTarget),Qo=Ae.get(jt.__renderTarget);be.bindFramebuffer(H.READ_FRAMEBUFFER,rn.__webglFramebuffer),be.bindFramebuffer(H.DRAW_FRAMEBUFFER,Qo.__webglFramebuffer);for(let Hi=0;Hi<Ce;Hi++)bt&&(H.framebufferTextureLayer(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,Ae.get(B).__webglTexture,Q,Ne+Hi),H.framebufferTextureLayer(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,Ae.get(Z).__webglTexture,me,Tt+Hi)),H.blitFramebuffer(ke,Ge,we,Ie,Qe,ct,we,Ie,H.DEPTH_BUFFER_BIT,H.NEAREST);be.bindFramebuffer(H.READ_FRAMEBUFFER,null),be.bindFramebuffer(H.DRAW_FRAMEBUFFER,null)}else if(Q!==0||B.isRenderTargetTexture||Ae.has(B)){const yn=Ae.get(B),jt=Ae.get(Z);be.bindFramebuffer(H.READ_FRAMEBUFFER,Uf),be.bindFramebuffer(H.DRAW_FRAMEBUFFER,Nf);for(let rn=0;rn<Ce;rn++)bt?H.framebufferTextureLayer(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,yn.__webglTexture,Q,Ne+rn):H.framebufferTexture2D(H.READ_FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,yn.__webglTexture,Q),xn?H.framebufferTextureLayer(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,jt.__webglTexture,me,Tt+rn):H.framebufferTexture2D(H.DRAW_FRAMEBUFFER,H.COLOR_ATTACHMENT0,H.TEXTURE_2D,jt.__webglTexture,me),Q!==0?H.blitFramebuffer(ke,Ge,we,Ie,Qe,ct,we,Ie,H.COLOR_BUFFER_BIT,H.NEAREST):xn?H.copyTexSubImage3D(St,me,Qe,ct,Tt+rn,ke,Ge,we,Ie):H.copyTexSubImage2D(St,me,Qe,ct,ke,Ge,we,Ie);be.bindFramebuffer(H.READ_FRAMEBUFFER,null),be.bindFramebuffer(H.DRAW_FRAMEBUFFER,null)}else xn?B.isDataTexture||B.isData3DTexture?H.texSubImage3D(St,me,Qe,ct,Tt,we,Ie,Ce,ut,Oe,mt.data):Z.isCompressedArrayTexture?H.compressedTexSubImage3D(St,me,Qe,ct,Tt,we,Ie,Ce,ut,mt.data):H.texSubImage3D(St,me,Qe,ct,Tt,we,Ie,Ce,ut,Oe,mt):B.isDataTexture?H.texSubImage2D(H.TEXTURE_2D,me,Qe,ct,we,Ie,ut,Oe,mt.data):B.isCompressedTexture?H.compressedTexSubImage2D(H.TEXTURE_2D,me,Qe,ct,mt.width,mt.height,ut,mt.data):H.texSubImage2D(H.TEXTURE_2D,me,Qe,ct,we,Ie,ut,Oe,mt);H.pixelStorei(H.UNPACK_ROW_LENGTH,it),H.pixelStorei(H.UNPACK_IMAGE_HEIGHT,un),H.pixelStorei(H.UNPACK_SKIP_PIXELS,os),H.pixelStorei(H.UNPACK_SKIP_ROWS,hn),H.pixelStorei(H.UNPACK_SKIP_IMAGES,js),me===0&&Z.generateMipmaps&&H.generateMipmap(St),be.unbindTexture()},this.initRenderTarget=function(B){Ae.get(B).__webglFramebuffer===void 0&&Ve.setupRenderTarget(B)},this.initTexture=function(B){B.isCubeTexture?Ve.setTextureCube(B,0):B.isData3DTexture?Ve.setTexture3D(B,0):B.isDataArrayTexture||B.isCompressedArrayTexture?Ve.setTexture2DArray(B,0):Ve.setTexture2D(B,0),be.unbindTexture()},this.resetState=function(){P=0,L=0,C=null,be.reset(),Te.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return Qn}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=et._getDrawingBufferColorSpace(e),t.unpackColorSpace=et._getUnpackColorSpace()}}const Fe=(s,e=0,t=1)=>Math.max(e,Math.min(t,s)),Lt=(s,e,t)=>s+(e-s)*t,nt=(s,e=0,t=1)=>{let n=Fe((s-e)/(t-e));return n*n*(3-2*n)},Ks=s=>()=>(s=Math.imul(1664525,s)+1013904223>>>0)/4294967296,{sin:gt,cos:Di,abs:ws,min:Ba,max:xo,floor:tv,exp:nv}=Math,gn=(s,e,t,n,i)=>nt(s,e,t)*nt(s,i,n),mf=2940,gf=[[28,93,-26],[105,168,37],[183,238,-23],[340,406,39],[438,541,-58],[568,650,24],[701,786,124],[821,921,-143],[986,1076,56],[1133,1195,-38],[1227,1312,-63],[1360,1412,21],[1478,1567,48],[1591,1687,-30],[1750,1848,137],[1884,1980,-135],[2032,2098,-31],[2135,2214,29],[2303,2369,32],[2405,2495,-51],[2530,2601,31],[2642,2728,-32],[2823,2892,24]],_f=[[256,330]],iv=[416,952,1434,2015,2506],sv=[[54,1.76,2.25,6,.068],[98,-1.25,1.54,4,.085],[148,-.3,4.8,4,.092],[190,-2,1.5,7,.05],[235,1.18,1.66,6.4,.236],[249,-1.8,1.2,3,.042],[387,1.4,2.2,6,.11],[498,-1.5,1.87,4,.114],[615,1.6,2.72,6.8,.072],[722,-1.7,1.87,5,.093],[770,1.75,1.42,4,.081],[850,-1.83,1.55,6,.089],[974,0,5.4,5.5,.127],[1004,-1.6,2.3,8,.074],[1120,1,2,5,.074],[1175,-1,1.63,4,.08],[1240,1.9,2.45,6.5,.096],[1294,-1.83,1.6,5,.116],[1380,.4,5.77,7,.139],[1392,-2,3,3,.086],[1475,1,1.6,5.2,.085],[1562,-2,1.8,6.6,.101],[1640,1,1.7,6,.058],[1700,-1,1.7,6,.075],[1761,2.1,1.22,4.1,.11],[1864,-2.2,1.34,4.7,.086],[1949,1.2,2.34,3.97,.105],[2075,1.53,2.45,6.6,.072],[2200,-1,2,5,.088],[2268,-.1,5.42,6.8,.121],[2370,.5,2.2,4,.09],[2443,-.8,2.35,6.2,.119],[2548,1.9,1.73,4,.1],[2650,0,3.7,5,.094],[2757,1.6,1.82,5.2,.126],[2866,-2.1,1.83,5.7,.128],[2928,1.3,1.62,7,.064]],rv=[593,1511,1628,2121,2231,2322,2736],ov=(s,e)=>{const t=(s-e)/7;return Math.abs(t)>3?0:.65*nv(-t*t)},av=s=>-23*nt(s,426,691)+12*nt(s,766,1167)+15*nt(s,1220,1520)-14*nt(s,1600,1790)+18*nt(s,1810,2090)-21*nt(s,2475,2780),za=s=>3.7*gt(s*.021)+.67*gt(s*.042)+.26*gt(s*.086)-.045*s+av(s)+rv.reduce((e,t)=>e+ov(s,t),0)+gn(s,2020,2070,2450,2500)*.63*gt(s*.118);function cv(s){let e=0;for(const[l,c,u]of gf)e+=u*nt(s,l,c);e*=Math.PI/180;let t=za(s),n=4.08+.41*gt(s*.051)+.19*gt(s*.113)+.14*Di(s*.27),i=gn(s,163,219,363,428)-.94*gn(s,479,527,640,692)-gn(s,685,731,765,802)+gn(s,808,844,900,954)-.84*gn(s,1288,1337,1440,1490)-gn(s,1708,1757,1832,1868)+gn(s,1873,1915,1987,2020)+.86*gn(s,2240,2298,2370,2425)-gn(s,2570,2631,2788,2869),r=!1,o=0;n+=.92*(gn(s,660,687,940,980)+gn(s,1710,1741,2e3,2044))+.56*nt(s,2780,2876);for(const[l,c]of _f){const u=Lt(za(l),za(c),Fe((s-l)/(c-l)))-.44*gt(Math.PI*Fe((s-l)/(c-l)));if(o=gn(s,l-16,l,c,c+13),o>0){t=Lt(t,u,o),n=Lt(n,2.64,o),r=s>=l&&s<=c;break}}let a=(.034*gt(s*.044)+.014*gt(s*.123))*(1-o);return{x:0,z:0,y:t,a:e,w:n,open:i,bank:a,bridge:r,rough:1-o}}const Lo=[];let sh=0,rh=0;for(let s=0;s<mf+225;s++){const e=cv(s-90);sh+=gt(e.a),rh-=Di(e.a),Lo.push(Object.assign(e,{x:sh,z:rh,pools:sv.filter(t=>ws(t[0]-s+90)<=t[3]+3)}))}function vf(s){const e=Fe(s+90,0,Lo.length-1.001),t=tv(e),n=e-t,i=Lo[t],r=Lo[t+1];return{x:Lt(i.x,r.x,n),y:Lt(i.y,r.y,n),z:Lt(i.z,r.z,n),a:Lt(i.a,r.a,n),bank:Lt(i.bank,r.bank,n),w:Lt(i.w,r.w,n),bridge:i.bridge&&(r.bridge||n===0),open:Lt(i.open,r.open,n),rough:Lt(i.rough,r.rough,n),pools:i.pools}}function lv(s,e=0){const t=vf(s),n=ws(e),i=t.rough,r=e-.24*gt(.084*s)-.13*Di(.217*s),o=xo(0,1-ws(ws(r)-1.04)*1.72)**2,a=.012*gt(s*2.74+e*2.7)+.01*Di(s*4.3-e*2.1)+.025*gt(s*.71+e)*gt(s*.23)+.018*Di(e*3.3-s*.31);let l=0;if(n<t.w+.65)for(const[v,S,b,A,P]of t.pools){let L=(s-v)/A,C=(e-S+.22*gt(3*L)+.085*gt(12*L))/b;l=xo(l,P*(1-C*C-L*L))}let c=nt(n-t.w,-.5,1.4),u=.053-.007*e*e,p=i*(u-o*.084+a*1.14-l),d=xo(0,l*.86-a*.79+o*.062-.027+.011*Di(.5*s+e))*i*(1-c);const h=Fe(t.open*Math.sign(e)),m=Fe(-t.open*Math.sign(e)),_=xo(0,n-t.w+.3);let g=_*(.27+.31*gt(s*.047+e*.07)+.16*gt(s*.19)+.87*m)+.27*gt(s*.74+e*.86)+.39*gt(s*.22+e*1.42);if(g=Lt(g,-_*1.58,h),g=Lt(g,Ba(13+4*gt(s*.066)+2.4*gt(.24*e+s*.18),g),nt(n,12,24)),(s>330&&s<366||s>=220&&s<256)&&(g-=nt(Ba(ws(s-330),ws(s-256)),33,0)*nt(n,4,27)*17*m),t.open>0&&e<0&&s>318&&s<404){const v=nt(n,13,36)*nt(s,396,341);g=Lt(g,-18-3*gt(s*.42+e*.29),v)}n>12&&(g-=nt(n,14,31)*(29+12*gt(s*.19+.063*e)+6*Di(s*.41+e*.15))),t.bridge&&(g=-Ba(40,12+_),c=nt(n,t.w,t.w+.48));const f=t.y+Fe(e,-7,7)*t.bank+Lt(p,g,c);return{x:t.x+e*Di(t.a),z:t.z+e*gt(t.a),y:f,a:t.a,w:t.w,open:t.open,bridge:t.bridge,depth:d,rut:o,shoulder:c}}const Se={length:mf,base:vf,at:lv,checks:iv,spans:_f,bends:gf},{sin:wn,cos:An,abs:Bn,max:Jn,min:Io,exp:Qi,hypot:Hc,sign:Go}=Math,tn=(...s)=>new G(...s),Bi=.79,gr=1.81,_r=.63,Gc=1.72,uv=Se.bends.filter(s=>Bn(s[2])>=90);function Do(s,e){const t=Se.base(s),n=nt(s,251,256)*nt(s,335,330),i=uv.some(([r,o,a])=>s>=r-1&&s<=o+1&&Go(a)===-e);return{x:t.w+(i?.11:.63)-n*.77,hard:n>.45||i,bridge:n}}const hv=[[2.18,.91],[1.39,1.145],[-1.39,1.145],[-2.17,.91]];function fv(s,e){const t=Se.base(s.s),n=s.a-t.a,i=wn(n),r=An(n);if(Bn(s.d)+2.22*Bn(i)+1.2<t.w-.42)return;const o=s.v*r-s.lateral*i,a=s.v*i+s.lateral*r;let l=null;for(const k of[-1,1])for(const[Y,j]of hv){const q=k*j*(r<0?-1:1),ie=s.s+Y*r-q*i,fe=Do(ie,k),J=k*(s.d+Y*i+q*r)-fe.x;J>0&&(!l||l.depth<J)&&(l={f:Y,r:q,s:ie,k,b:fe,depth:J})}if(!l)return;const{f:c,r:u,s:p,k:d,b:h,depth:m}=l,_=Fe((Do(p+.36,d).x-Do(p-.36,d).x)/.72,-.32,.32),g=1/Hc(1,_),f=(-d*r-_*i)*g,v=(-d*i+_*r)*g,S=c*f-u*v,b=-(s.lateral*f+s.v*v+s.rate*S);if(s.d-=d*Io(m*.72,.13),b<=0)return;const A=(d*a-o*_)*g,P=s.v*f-s.lateral*v-s.rate*(u*f+c*v),L=h.hard,C=(L?.21:.105)*nt(b,.7,6),E=b*(1+C)/(1+S*S/gr),M=Fe(-P/(1+(u*f+c*v)**2/gr),-E*(L?.21:.46),E*(L?.21:.46)),w=f*E-v*M,O=v*E+f*M;b>1.05&&(s.impact=Jn(s.impact,Fe((b-.65)*.104)),s.hitSide=d),s.scrape=Jn(s.scrape,nt(Bn(P),2,21)*Io(1,E*5)*(L?1:.46));const I=L?.4:Bi,R=.91,U=o*(Se.base(s.s+1).y-Se.base(s.s-1).y)*.5,T=Fe(s.vy-U,-1.8,1.8),D=(Bn(r)*A*I-d*s.rr*_r-R*T)/(_r+I*I+R*R),N=.5*Jn(0,D)**2*(_r+I*I+R*R),V=9.81*(Hc(R,Bi)-Bi+d*s.roll*R);if(Bn(r)>.53&&A>(L?11:8.4)&&N>Jn(2.8,V)*1.4&&s.contacts>=2&&s.cooldown<=0){const k=(o+d*_*a)*g,Y=Go(k)*Jn(0,Bn(k)-A*(L?.21:.41)),j=-A*C,q=(Y-j*_)*g,ie=d*(j+Y*_)*g;s.v=q*r+ie*i,s.lateral=ie*r-q*i;const fe=L?0:Io(1.45,A*.135);s.rr=-d*D,s.vy=U+R*D+fe,s.rate+=Fe((c*w-u*O)/gr,-1.7,1.7),s.pr+=Fe(O*.15/Gc,-.55,.55),dv(s,e);return}s.v+=O,s.lateral+=w,s.rate=Fe(s.rate+(c*w-u*O)/gr,-3.6,3.6),s.rr+=Fe(w*(L?.14:.32)/_r,-2.65,2.65),s.pr+=Fe(O*.24/Gc,-1.17,1.17)}const Er=[];for(const s of[-1,1]){for(const e of[-1.39,1.39])Er.push([s*1.085,.44,e,.07],[s*1.013,1.01,e,.07]);for(const e of[-2.1,2.1])Er.push([s*.87,.48,e,.115],[s*.86,1.01,e,.09]);Er.push([s*.61,1.741,-.244,.108],[s*.61,1.608,1.02,.095],[s*.99,1.49,2.02,.087],[s*1.05,1.222,-.63,.106])}Er.push([0,1.664,.53,.095]);function dv(s,e){const t=new Dn().setFromEuler(new vn(s.pitch,-s.a,s.roll,"YXZ")),n=Se.at(s.s,s.d),i=tn(0,Bi,0).applyQuaternion(t).add(tn(n.x,s.y,n.z)),r=tn(s.lateral,s.vy,-s.v).applyAxisAngle(tn(0,1,0),-s.a),o=tn(s.pr,0,s.rr).applyAxisAngle(tn(0,1,0),-s.a);o.y=-s.rate,s.body={q:t,center:i,v:r,omega:o,contact:0,initial:s.roll,wheelSpeed:s.v},s.crash=e,s.settled=0}const pv=tn(1/Gc,1/gr,1/_r),Wc=tn(0,1,0);function mv(s,e){const{q:t,center:n,v:i,omega:r}=s.body,o=t.clone().conjugate();s.rub=null;const a=Se.base(s.s),l=wn(a.a),c=An(a.a),u=tn(c,0,l),p=tn(l,0,-c),d=[];let h=0;const m=f=>f.applyQuaternion(o).multiply(pv).applyQuaternion(t);function _(f,v,S,b,A,P){if(S<-.004)return;const L=m(f.clone().cross(v)),C=-v.dot(r.clone().cross(f).add(i)),E=Io(1.65,Jn(0,S-.004)*.17/e)+(C>1.35?C*A:0);d.push({r:f,n:v,b:L,mu:b,speed:E,eff:1/(1+L.clone().cross(f).dot(v)),j:0,tangent:tn()}),P&&(h++,(!s.rub||s.rub.y>n.y+f.y)&&(s.rub=n.clone().add(f))),C>1.5&&(s.impact=Jn(s.impact,Fe((C-1)*.13)),s.hitSide=Go(f.dot(u)))}function g(f,v,S,b,A=null){const P=tn(f,v-Bi,S).applyQuaternion(t),L=n.clone().add(P),C=L.clone().sub(tn(a.x,0,a.z)),E=s.s+C.dot(p),M=C.dot(u),w=Go(M),O=Do(E,w),I=(D,N)=>Se.at(D,Fe(N,-O.x+.11,O.x-.11)).y,R=I(E,M),U=R+b-L.y;if(A&&(A.x=L.x,A.z=L.z,A.y=R,A.depth=Se.at(E,M).depth,A.contact=U>-.024,A.slip=.92),U>-.01){const D=Fe((I(E+.23,M)-I(E-.23,M))/.46,-.38,.38),N=Fe((I(E,M+.23)-I(E,M-.23))/.46,-.35,.35),V=Wc.clone().addScaledVector(p,-D).addScaledVector(u,-N).normalize();_(P.clone().addScaledVector(V,-b),V,U*V.y,A?.44:.63,A?.26:.18,!0)}const T=Bn(M)+b-O.x;if(T>-.004){const D=u.clone().multiplyScalar(-w);_(P.addScaledVector(D,-b),D,T,O.hard?.24:.45,.13,!1)}}for(const f of Er)g(...f);for(const f of s.wheels){f.travel+=((f.contact?.035:-.13)-f.travel)*(1-Qi(-e*13));const v=tn(0,1,0).applyQuaternion(o),S=Hc(v.y,v.z)||1,b=f.r-Fe(v.x*1.7,-1,1)*.13;g(b,.435+f.travel-.355*v.y/S,-f.f-.355*v.z/S,.08,f)}for(let f=0;f<9;f++)for(const v of d){const{r:S,n:b,b:A,mu:P}=v,L=r.clone().cross(S).add(i),C=v.j;v.j=Jn(0,C+(v.speed-L.dot(b))*v.eff),i.addScaledVector(b,v.j-C),r.addScaledVector(A,v.j-C);const E=r.clone().cross(S).add(i);E.addScaledVector(b,-E.dot(b));const M=E.length();if(M<1e-6)continue;E.multiplyScalar(1/M);const w=m(S.clone().cross(E)),O=v.tangent.clone().addScaledVector(E,-M/(1+w.cross(S).dot(E)));O.clampLength(0,P*v.j);const I=O.clone().sub(v.tangent);v.tangent.copy(O),i.add(I),r.add(m(S.clone().cross(I)))}return h}function gv(s,e){const t=s.body,{center:n,q:i,v:r,omega:o}=t;s.crash+=e;const a=e/2;for(let p=0;p<2;p++){if(r.y-=9.81*a,r.multiplyScalar(Qi(-a*.058)),o.multiplyScalar(Qi(-a*.19)),t.contact=mv(s,a),t.contact){const v=1-nt(r.length(),.4,3.4);o.multiplyScalar(Qi(-a*v*2.9)),r.multiplyScalar(Qi(-a*v*1.06))}n.addScaledVector(r,a);const d=o.length();d>1e-6&&i.premultiply(new Dn().setFromAxisAngle(o.clone().normalize(),d*a)).normalize();const h=Se.base(s.s),m=wn(h.a),_=An(h.a),g=(n.x-h.x)*m-(n.z-h.z)*_;s.s=Jn(-3,s.s+g);const f=Se.base(s.s);s.d=(n.x-f.x)*An(f.a)+(n.z-f.z)*wn(f.a)}s.p=Se.at(s.s,s.d);const l=new vn().setFromQuaternion(i,"YXZ");s.a+=Math.atan2(wn(-l.y-s.a),An(-l.y-s.a)),s.pitch=l.x,s.roll=l.z;const c=l.z-t.initial;s.flip+=Math.atan2(wn(c-s.flip),An(c-s.flip)),s.y=n.y-Bi,s.vy=r.y,s.rate=-o.y,s.v=r.x*wn(s.a)-r.z*An(s.a),s.lateral=r.x*An(s.a)+r.z*wn(s.a),s.rr=o.x*-wn(s.a)+o.z*An(s.a),s.pr=o.x*An(s.a)+o.z*wn(s.a),s.contacts=s.wheels.filter(p=>p.contact).length,s.spin+=t.wheelSpeed*e/.435,t.wheelSpeed*=Qi(-1.5*e),s.rpm+=(980-s.rpm)*(1-Qi(-3.8*e));const u=Wc.dot(Wc.clone().applyQuaternion(i));if(s.slide=t.contact?nt(r.length(),.35,10):0,t.contact&&u<.86&&r.length()<.64&&o.length()<.59?s.settled+=e:s.settled=0,s.crash>.27&&u>.933&&Bn(s.roll)<.27&&s.contacts>=2&&Bn(s.rr)<1.6&&Bn(s.pr)<1.45){const p=tn(0,-Bi,0).applyQuaternion(i).add(n),d=Se.base(s.s);s.s=Jn(-3,s.s+(p.x-d.x)*wn(d.a)-(p.z-d.z)*An(d.a));const h=Se.base(s.s);s.d=(p.x-h.x)*An(h.a)+(p.z-h.z)*wn(h.a),s.y=p.y,s.body=s.rub=null,s.crash=s.settled=s.flip=s.slide=0,s.cooldown=.32,s.poll();for(const m of s.wheels)m.last=m.travel}}class _v extends Qp{constructor(e){super(e),this.type=Vn}parse(e){const o=function(C,E){switch(C){case 1:throw new Error("THREE.HDRLoader: Read Error: "+(E||""));case 2:throw new Error("THREE.HDRLoader: Write Error: "+(E||""));case 3:throw new Error("THREE.HDRLoader: Bad File Format: "+(E||""));default:case 4:throw new Error("THREE.HDRLoader: Memory Error: "+(E||""))}},p=function(C,E,M){E=E||1024;let O=C.pos,I=-1,R=0,U="",T=String.fromCharCode.apply(null,new Uint16Array(C.subarray(O,O+128)));for(;0>(I=T.indexOf(`
`))&&R<E&&O<C.byteLength;)U+=T,R+=T.length,O+=128,T+=String.fromCharCode.apply(null,new Uint16Array(C.subarray(O,O+128)));return-1<I?(C.pos+=R+I+1,U+T.slice(0,I)):!1},d=function(C){const E=/^#\?(\S+)/,M=/^\s*GAMMA\s*=\s*(\d+(\.\d+)?)\s*$/,w=/^\s*EXPOSURE\s*=\s*(\d+(\.\d+)?)\s*$/,O=/^\s*FORMAT=(\S+)\s*$/,I=/^\s*\-Y\s+(\d+)\s+\+X\s+(\d+)\s*$/,R={valid:0,string:"",comments:"",programtype:"RGBE",format:"",gamma:1,exposure:1,width:0,height:0};let U,T;for((C.pos>=C.byteLength||!(U=p(C)))&&o(1,"no header found"),(T=U.match(E))||o(3,"bad initial token"),R.valid|=1,R.programtype=T[1],R.string+=U+`
`;U=p(C),U!==!1;){if(R.string+=U+`
`,U.charAt(0)==="#"){R.comments+=U+`
`;continue}if((T=U.match(M))&&(R.gamma=parseFloat(T[1])),(T=U.match(w))&&(R.exposure=parseFloat(T[1])),(T=U.match(O))&&(R.valid|=2,R.format=T[1]),(T=U.match(I))&&(R.valid|=4,R.height=parseInt(T[1],10),R.width=parseInt(T[2],10)),R.valid&2&&R.valid&4)break}return R.valid&2||o(3,"missing format specifier"),R.valid&4||o(3,"missing image size specifier"),R},h=function(C,E,M){const w=E;if(w<8||w>32767||C[0]!==2||C[1]!==2||C[2]&128)return new Uint8Array(C);w!==(C[2]<<8|C[3])&&o(3,"wrong scanline width");const O=new Uint8Array(4*E*M);O.length||o(4,"unable to allocate buffer space");let I=0,R=0;const U=4*w,T=new Uint8Array(4),D=new Uint8Array(U);let N=M;for(;N>0&&R<C.byteLength;){R+4>C.byteLength&&o(1),T[0]=C[R++],T[1]=C[R++],T[2]=C[R++],T[3]=C[R++],(T[0]!=2||T[1]!=2||(T[2]<<8|T[3])!=w)&&o(3,"bad rgbe scanline format");let V=0,k;for(;V<U&&R<C.byteLength;){k=C[R++];const j=k>128;if(j&&(k-=128),(k===0||V+k>U)&&o(3,"bad scanline data"),j){const q=C[R++];for(let ie=0;ie<k;ie++)D[V++]=q}else D.set(C.subarray(R,R+k),V),V+=k,R+=k}const Y=w;for(let j=0;j<Y;j++){let q=0;O[I]=D[j+q],q+=w,O[I+1]=D[j+q],q+=w,O[I+2]=D[j+q],q+=w,O[I+3]=D[j+q],I+=4}N--}return O},m=function(C,E,M,w){const O=C[E+3],I=Math.pow(2,O-128)/255;M[w+0]=C[E+0]*I,M[w+1]=C[E+1]*I,M[w+2]=C[E+2]*I,M[w+3]=1},_=function(C,E,M,w){const O=C[E+3],I=Math.pow(2,O-128)/255;M[w+0]=pr.toHalfFloat(Math.min(C[E+0]*I,65504)),M[w+1]=pr.toHalfFloat(Math.min(C[E+1]*I,65504)),M[w+2]=pr.toHalfFloat(Math.min(C[E+2]*I,65504)),M[w+3]=pr.toHalfFloat(1)},g=new Uint8Array(e);g.pos=0;const f=d(g),v=f.width,S=f.height,b=h(g.subarray(g.pos),v,S);let A,P,L;switch(this.type){case an:L=b.length/4;const C=new Float32Array(L*4);for(let M=0;M<L;M++)m(b,M*4,C,M*4);A=C,P=an;break;case Vn:L=b.length/4;const E=new Uint16Array(L*4);for(let M=0;M<L;M++)_(b,M*4,E,M*4);A=E,P=Vn;break;default:throw new Error("THREE.HDRLoader: Unsupported type: "+this.type)}return{width:v,height:S,data:A,header:f.string,gamma:f.gamma,exposure:f.exposure,type:P}}setDataType(e){return this.type=e,this}load(e,t,n,i){function r(o,a){switch(o.type){case an:case Vn:o.colorSpace=Kt,o.minFilter=Rt,o.magFilter=Rt,o.generateMipmaps=!1,o.flipY=!0;break}t&&t(o,a)}return super.load(e,r,n,i)}}const{sin:st,cos:Vt,abs:ei,floor:ns,min:Ni,max:Dr,PI:In,sqrt:vv}=Math,gi=2*In,yt=(s=0,e=0,t=0)=>new G(s,e,t),Yt=(s,e,t=0)=>yt(Vt(s)*e,t,st(s)*e),Qt=(s,e,t,n)=>Yt(e,t,n).add(s),Is=s=>()=>(s=Math.imul(1664525,s)+1013904223>>>0)/4294967296,Xc=s=>Dr(0,Ni(1,s));function qc(s){return Xc(.64+.27*Vt(s*.042)+.21*st(s*.115+.8)+.12*Vt(s*.24)+.085*st(s*.47))}const Gt=(s,e,t,n,i=.5)=>[s/2048,1-(e+n)/2048,t/2048,n/2048,i],xf=[Gt(7,8,667,1009),Gt(690,8,664,1009)],Ur=[Gt(1032,1544,496,496,.46),Gt(1544,1544,496,496,.46)],Nr=[Gt(76,1124,177,874,.53),Gt(303,1036,175,761,.63),Gt(717,1126,159,820,.62),Gt(510,1540,145,480,.54)],Cl=[Gt(1118,1232,150,204,.58),Gt(1362,1223,146,199,.55),Gt(1242,1035,138,199,.65)],xv=[Gt(1635,1403,151,80),Gt(1830,1405,127,62),Gt(1650,1481,125,50),Gt(1823,1472,114,60)],yv=[Gt(1370,5,330,1014),Gt(1707,5,330,1014)],ss=(s,e)=>s[ns(e()*s.length)];function Mv(s){const e=document.createElement("canvas");e.width=e.height=2048;const t=e.getContext("2d"),n=Is(2314);t.drawImage(s.image,0,0);for(let i=0;i<2;i++){const r=t.createImageData(330,1014),o=r.data,a=Array.from({length:32},()=>[n(),n()*.58+.055,n()*.019+.006,n()>.5]);for(let l=0;l<1014;l++)for(let c=0;c<330;c++){const u=(c-165)/165,p=ei(u),d=(1014-l)/1014,h=(l*330+c)*4,m=d-p*(.043+.123*d*d)+.0037*st(d*72)+.0017*st(p*12+d*104),_=.926*Math.pow(Dr(0,st(In*Xc((d-.115)/.88))),.38)*(.85+.3*d)+.012*Vt(m*137)+.006*st(m*501),g=.027*(1.1-d)+.004;let f=p<g||p<_;if(f&&p>g)for(let b=0;b<(i?26:14);b++){const A=a[b];if(A[3]===u>0&&p>A[1]&&ei(m-A[0])<(p-A[1])*A[2]){f=!1;break}}let v=.83+.054*Vt(m*215)+.082*st(m*831)+.134*n()+.127*st(u*3.03);v+=.054*Vt(u*16+st(m*12))+.046*st(d*27+u*8)+.053*st(m*531)*Vt(m*641);const S=Xc((p-_+.097)*13)*(.7+.34*st(52*m));o[h]=p<g?143:72*v+S*53,o[h+1]=p<g?166:112*v+S*18,o[h+2]=p<g?67:48*v,o[h+3]=f?255:0}t.putImageData(r,1370+i*337,5)}s.image=e,s.needsUpdate=!0}class oh{pos=[];normal=[];uv=[];tint=[];weight=[];faces=[];vert(e,t,n,i,r,o,a,l){this.pos.push(e.x,e.y,e.z),this.normal.push(t.x,t.y,t.z),this.uv.push(n,i),this.tint.push(r,o,a),this.weight.push(l)}connect(e,t){const n=e-t;this.faces.push(n-1,n,e-1,e-1,n,e)}geometry(){const e=new wt;for(const[t,n,i]of[["position",this.pos,3],["normal",this.normal,3],["uv",this.uv,2],["color",this.tint,3],["give",this.weight,1]])e.setAttribute(t,new tt(n,i));return e.setIndex(this.faces),e.computeBoundingSphere(),e}wood(e,t=5,n=.5,i=0){const r=yt(),o=yt(),a=yt(),l=yt();let c,u=i;const p=Dr(1,Math.round(e[1][1]*4.3));for(let d=0;d<e.length;d++){const[h,m,_=0,g=1]=e[d];d&&(u+=h.distanceTo(e[d-1][0])*.645),a.subVectors(e[Ni(d+1,e.length-1)][0],e[Dr(d-1,0)][0]).normalize(),c||(c=yt().crossVectors(a,ei(a.y)>.9?yt(0,0,1):yt(0,1,0)).normalize()),o.crossVectors(a,c).normalize(),c.crossVectors(o,a).normalize();for(let f=0;f<=t;f++){const v=f*gi/t;r.copy(c).multiplyScalar(Vt(v)).addScaledVector(o,st(v));const S=.065*st(v*3+u)+.056*Vt(v*5-i+.27*u);l.copy(h).addScaledVector(r,m*(1+S)),this.vert(l,r,i+p*f/t,u,g*(1+S),n+.38*r.y+.2*st(2*v+u),0,_),d&&f&&this.connect(this.weight.length-1,t+1)}}}reed(e,t,n,i){const r=.708+t()*.022,o=.67+t()*.1,a=this.weight.length,l=.008+t()*.016,c=Qt(e,n,t()*.105,0),u=Qt(c,n,i*(t()*.92+.29),i*.87),p=Qt(c,n,i*.142,i*.633),d=Yt(n,-.66,.751),h=.86+t()*.51,m=t()<.25;for(let _=0;_<2;_++)this.vert(Qt(c,n+In/2,(_-.5)*l,0),d,r,o,.31,.37,.31,0);for(let _=0;_<2;_++)this.vert(Qt(p,n+In/2,(_-.5)*l*.92,0),d,r,o+.04,m?2.91:h,m?.95:h*1.13,m?.61:h*.83,i*.061);this.vert(u,Yt(n,-.2,.98),r,o+.062,m?2.86:h*1.63,m?.72:h*1.39,h*.89,i*.119),this.faces.push(a,a+1,a+2,a+2,a+1,a+3,a+2,a+3,a+4)}blade(e,t,n,i,r,o,a,l,c,u,p=1,d=0,h=0){const[m,_,g,f,v]=l,S=h?3:2,b=Yt(t,n,i),A=Yt(t+In/2,1).applyAxisAngle(b.clone().normalize(),a),P=yt(),L=yt(),C=yt(),E=yt();for(let M=0;M<=p;M++){const w=M/p,O=w*(1-w),I=(p>1?.24:.49)+.72*vv(w);L.copy(b),L.y+=o*(1-2*w),P.crossVectors(A,L).normalize(),P.y<0&&P.negate(),P.y+=.6,P.normalize();for(let R=0;R<S;R++){const U=R/(S-1),T=U-v;C.copy(e).addScaledVector(b,w).addScaledVector(A,T*r),C.y+=O*(o+T*h*r*1.5*st(9*w+a))-ei(T)*h*r,E.copy(P).addScaledVector(A,T*h*2).normalize(),this.vert(C,E,m+g*U,_+f*w,c[0]*I,c[1]*I,c[2]*I,d+(u-d)*w),M&&R&&this.connect(this.weight.length-1,S)}}}}function Sv(s,e,t,n,i){const r=n===0,o=n===1,a=n===2,l=r?14+8*t():o?6+t()*6:16+t()*10,c=l*(r?.017+.019*t():o?.012+.01*t():.019),u=t()*gi,p=(r?.08:.115)*l*t(),d=r?4.4:o?1.9:5.4,h=i%2;function m(f){return Yt(u,p*f*f,f*l).add(Yt(u+1.3,.018*l*st(7*f)))}const _=[[yt(0,a?-4.1:-2.3,0),1.4*c,0,.25],[yt(),1.55*c,0,.41]];for(let f=1;f<=(a?3:7);f++){const v=f/(a?3:7);_.push([m(v),c*(1.08-.99*v*v),.37*v*v,.65+.23*v])}if(s.wood(_,r?11:a?4:6,.36+t()*.41,t()*21),r){for(let f=0;f<7;f++){const v=f*gi/7+t()*.46,S=c*(2.35+t()*1.86),b=Yt(v+.15,S*.69,.067);s.wood([[m(.04+t()*.085),c*.55],[Yt(v,1.1*c,.86*c),c*.61],[Yt(v+.093,S*.54,.184),c*.38],[b,c*.25],[Yt(v-.023,S*.81,-.26),c*.15],[Yt(v-.136,S*.95,-.64),c*.075],[Yt(v,S*1.017,-1.08),.031]],6,.58,t()),s.wood([[b,c*.19],[Yt(v+.29,S*.74,.04),c*.11],[Yt(v+.58,S*.91,-.42),.033]],4,.47);for(let A=0;A<4;A++){const P=v+A*1.46;e.blade(Qt(b,P,.17,.085),P,.41,.19,.126,.63,.4*Vt(v),Nr[(f+A)%3],[.62,.75,.58],.045,3)}}for(let f=0;f<6;f++){const v=.032+t()*.31,S=t()*gi,b=Qt(m(v),S,c*.88,0);for(let A=0;A<7;A++){const P=S-1.42+t()*2.84,L=.4+t()*.95;e.blade(b,P,L,L*(t()-.61),L*.31,L*1.42,t()-.5,ss(Nr,t),[.55,.78,.53],.07,4,.37*v*v)}}}if(r){const f=Is(7911+i*3713);for(let v=0;v<(i%2?2:1);v++){const S=[],b=f()*gi;for(let A=0;A<=24;A++){const P=.67*A/24,L=b+P*13+st(A*.57)*.45,C=Qt(m(P),L,c*(1.16-.87*P*P+.062*Vt(A*1.37)),A>0?0:-.35);if(S.push([C,.021+.04*c,.37*P*P,.86]),A>2&&f()>.25){const E=L+st(A*2.43),M=.14+f()*.32;e.blade(C,E,M,M*(.71-f()),M*.91,M*.58,f()-.5,ss(Cl,f),[.83,.87,.54],.37*P*P+.036,2,.37*P*P)}}s.wood(S,4,.72,f()*9)}}const g=a?5:r?10:6;for(let f=0;f<g;f++){const v=.34+.62*f/g+t()*.045,S=f*2.4+u+t()*.44,b=d*(.53+.71*t())*(1-.41*v),A=m(v),P=Qt(A,S,b,l*(.09+.19*t())),L=Qt(A,S-.29,b*.47,(P.y-A.y)*.29),C=.37*v*v,E=C+.102;if(s.wood([[A,c*(.54-.35*v),C],[L,c*(.35-.2*v),C+.04],[P,.025,E]],a?3:r?6:4,.39,t()),r&&f<5&&t()<.71){const w=Ni(2.8+t()*5,P.y-3.8),O=[];for(let I=0;I<=9;I++){const R=I/9,U=Qt(P,S+1.3,.18*st(10*R),-R*w);O.push([U,.036-.022*R,E+.13*R]),I&&t()<.76&&e.blade(U,S+I*2.4,.24,-.37,.34,.17,t()-.5,Ur[0],[.55,.76,.4],E+.18,1,E+.13*R)}s.wood(O,4,.7)}if(r&&f===1&&i!==2){const w=Is(239129+i*331),O=Ni(P.y-5,l*.21),I=[];for(let R=0;R<=14;R++){const U=R/14,T=.23+.09*U,D=m(T).lerp(P,U);D.y-=O*4*U*(1-U),D.addScaledVector(Yt(S+In/2,1),.09*st(U*gi*2.5));const N=.37*T*T*(1-U)+E*U+.145*st(In*U);if(I.push([D,.044,N,.89]),R&1&&R<13){const V=S+In*.5+R*In,k=.38+w()*.51;e.blade(D,V,.42*k,-k,k*.68,.28,w()-.5,Ur[0],[.56,.87,.44],N+.07,2,N)}}s.wood(I,4,.68)}const M=a?1:r?3:2;for(let w=0;w<M;w++){const O=S+(w===0?0:(w===1?1:-1)*(.4+t()*.88)),I=w?Qt(L,O,b*.68,(P.y-L.y)*(.36+t()*.5)):P;w&&s.wood([[L,c*.205,C+.04],[I,.028,E]],4,.33);const R=.43+.39*t(),U=h?[R*.65,R*.91,R*.88]:[R*.77,R*1.05,R*.84];for(let T=0;T<(a?4:r?6:4);T++){const D=O+(t()-.5)*3.67,N=(.48+.54*t())*d*(a?1.37:.91),V=T%2?-.57+t()*.9:.2+t()*.95;e.blade(I,D,N,N*V,N*(.89+t()*.38),0,(t()-.5)*2.95,xf[h],U,E+.17,1,E)}}}}function bv(s,e,t,n,i){const r=n==="palm",o=n==="banana",a=n==="fern",l=r?2.45+t()*2.7:o?.42+t()*.93:0,c=yt(.11*l,l,0);l&&s.wood([[yt(0,-.91,0),.17],[yt(0,l*.33,0),.127],[c,.096,.072]],7,.61);const u=r?17:o?10:a||n==="bush"?13:n==="copse"?7:8,p=.68+.46*t(),d=l?.072:0;for(let h=0;h<u;h++){const m=h*2.4+t()*.46,_=h/u,g=1-.68*_,f=p*(.74+.35*t()),v=[f*.71,f*1.01,f*.73];if(r||a){const S=(r?2.72:1.05)*(.65+t()*.53);e.blade(c,m,S*g,S*(_*(r?1.4:.96)-(r?.58:.072)),S*(r?.33:.28),S*(1.42+t()*.67),t()-.5,Nr[(i+h)%3],v,S*.119,r?8:5,d)}else if(o){const S=1.58+t()*.84;e.blade(c,m,S*g,S*(_*1.56-.43),S*(.26+t()*.14),S*(1.14+t()*.74),t()*1.6-.8,yv[(i+h)%2],v,S*.12,8,d,.31)}else if(n==="copse"){const S=2.4+t()*1.93;e.blade(c,m,S*g,S*(_+.42),S*(.84+t()*.43),0,t()*2.6-1.3,xf[i%2],v,.24)}else if(n==="bush"){const S=.67+t()*.9;e.blade(c,m,S*g,S*(_+.31),S*(.73+t()*.31),S*.65,t()*2.8-1.4,Ur[i%2],v,.13,2)}else if(n==="grass"){const S=.22+.27*t();h<5&&e.blade(c,m,S*.41,S*.81,S*1.93,0,t()*1.4-.7,ss(xv,t),[f*2.52,f*2.13,f*1.53],.038),e.reed(c,t,m,S*(.57+t()*.92))}else{const S=.29+t()*.48;e.blade(c,m,S*g,S*(_+.24),S*.59,S*.66,t()*1.3-.65,ss(Cl,t),v,.057,3)}}}function Ev(s,e,t,n){const i=yt(0,0,0);for(let r=0;r<14;r++){const o=(t()-.5)*3.92,a=.65+t()*.81;r<7?e.blade(i,o,a,a*(t()*.94-.12),a*.91,0,t()*2.68-1.34,Ur[n%2],[.62,.88,.65],a*.14):e.blade(i,o,a*.83,-a*.67,a*.37,a*2.45,t()-.5,ss(Nr,t),[.91,1.13,.69],a*.14,5)}for(let r=-1;r<=1;r++){const o=(r+t()*.53)*.55,a=(1.66+1.52*t())*(r===0?1.06:.74),l=[];for(let c=0;c<=10;c++){const u=c*.1,p=st(u*In*.54),d=.25+.83*(1-u),h=yt(p*a*.71,-u*a*(.43+.62*u),p*o+.098*st(14*u+r*2));if(l.push([h,.024*d,u*.16]),c<2)continue;const m=(c%2?1:-1)*(.52+t()*.91),_=(.37+.51*t())*d;e.blade(h,m,_,-_*(.25+t()),_*.94,_*.64,t()*2.3-1.15,c<7?Ur[n%2]:Cl[2],[.71,.97,.81],u*.16+.058,2,u*.16)}s.wood(l,3,.74)}}function Tv(s,e,t){const n=1.6+t()*2.4,i=.16+t()*.23,r=yt(0,.1,0),o=yt(0,.27,n);s.wood([[yt(0,-.41,-n),i],[r,i],[o,i*.73],[yt(.04,.27,n+.031),.002]],10,.76);for(let a=0;a<7;a++){const l=o.clone().multiplyScalar(t()*1.62-.72),c=t()*gi;s.wood([[l,i*.41],[Qt(l,c,.42,.31),i*.23],[Qt(l,c+1,.61,.42),.012]],4,.47);for(let u=0;u<5;u++)e.blade(Qt(l,c,.11,i*.9),c+u*2.4,.68,.089,.136,.84,t()-.5,Nr[2],[.56,.81,.55],.06,4)}}async function wv(s){const e=new kr,[t,n,i,r,o,a]=await Promise.all(["leaf","leaf-surface","camphor-diff","camphor-nor_gl","camphor-arm","moss"].map(async h=>{const m=await e.loadAsync("./forest/"+h+".webp");return/surface|nor_gl|arm/.test(h)||(m.colorSpace=Mt),h.startsWith("leaf")||(m.wrapS=m.wrapT=_n),m.anisotropy=h.startsWith("leaf")?2:4,m}));Mv(t),n.repeat.y=2;const l=new Ut({map:i,normalMap:r,normalScale:new Pe(1.37,1.37),roughnessMap:o,roughness:.61,vertexColors:!0}),c=new nf({map:t,normalMap:n,alphaTest:.34,side:_t,vertexColors:!0});function u(h){h.uniforms.squall=s,h.vertexShader=`uniform vec3 squall; attribute float give; attribute vec2 basalSlope;
`+h.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      vec3 loc=mat3(instanceMatrix)*position;
      // Tilt buttresses into the hillside while keeping the tree vertical.
      float cling=1.-smoothstep(.16,1.75,position.y);
      transformed.y+=cling*clamp(dot(loc.xz,basalSlope),-4.,4.)/max(.28,length(instanceMatrix[1].xyz));
      float ph=dot(root.xz,vec2(-.34,.128))+squall.x*1.71;
      float sway=(.42+.68*sin(ph+loc.y*.092)+.36*sin(ph*1.77+loc.z*.3))*(.39+1.24*squall.y);
      float flutter=.16*sin(ph*3.16+dot(loc,vec3(3.3,1.2,-1.73)))*(.39+squall.y);
      vec3 delta=vec3(sway+flutter,-.076*sway+.74*flutter,sway*(.38+.24*sin(squall.x*.23))-.32*flutter);
      transformed+=give*(delta*mat3(instanceMatrix))/max(.3,length(instanceMatrix[1].xyz));
    `)}l.onBeforeCompile=h=>{u(h),h.uniforms.lichen={value:a},h.fragmentShader=`uniform sampler2D lichen;
`+h.fragmentShader.replace("#include <color_fragment>",`
      vec3 cover=texture2D(lichen,vMapUv*1.86).rgb;
      vec3 pores=texture2D(roughnessMap,vRoughnessMapUv).rgb;
      float l=smoothstep(.49,.98,vColor.g+.97*cover.g+.46*pores.r-.47+.23*diffuseColor.r);
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.35,.392,.367),cover*vec3(.43,.539,.46),l)*vColor.r*mix(.33,1.,pores.r);
    `).replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(.23+.31*pores.g,.85,l);")},c.onBeforeCompile=h=>{u(h),h.fragmentShader=h.fragmentShader.replace("#include <alphatest_fragment>",`
        #include <alphatest_fragment>
        if(length(vViewPosition)<.97){
          float dither=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          if(smoothstep(.18,.97,length(vViewPosition))<dither)discard;
        }
        float greenLuma=dot(diffuseColor.rgb,vec3(.27,.54,.19));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(greenLuma),.169)*vec3(1.04,.98,1.05);
      `).replace("#include <normal_fragment_begin>",`
        #include <normal_fragment_begin>
        normal*=faceDirection;
        tbn[2]=normal;
      `).replace("#include <normal_fragment_maps>",`
        vec3 pulp=texture2D(normalMap,vNormalMapUv).rgb;
        float nearLeaf=(1.-smoothstep(9.,29.,length(vViewPosition)))*step(vMapUv.y,.4998);
        vec2 grad=(pulp.xy*2.-1.)*nearLeaf*.93;
        normal=normalize(tbn*vec3(grad,sqrt(max(.32,1.-dot(grad,grad)))));
      `).replace("#include <lights_fragment_end>",`
        #include <lights_fragment_end>
        // A thin wet cuticle still reflects patches of overcast sky where
        // there is no direct sun. Use the upward reflected solid angle as
        // a low-frequency estimate, attenuated by the blade's baked occlusion.
        #if NUM_HEMI_LIGHTS > 0
          float cosNV=abs(dot(geometryNormal,geometryViewDir));
          float skyUp=dot(reflect(-geometryViewDir,geometryNormal),hemisphereLights[0].direction);
          float skyMask=saturate(.39+.61*skyUp);
          float film=skyMask*skyMask*(.017+.071*pow(1.-saturate(cosNV),3.));
          vec3 sky=hemisphereLights[0].skyColor;
          reflectedLight.indirectDiffuse+=(diffuseColor.rgb*.092+film*(.32+.93*nearLeaf)*(1.14-.4*pulp.b))*sky*min(1.,vColor.g*1.25);
        #endif
        #if NUM_DIR_LIGHTS > 0
          float wrap=saturate(dot(-geometryViewDir,directLight.direction));
          float transmission=(.11+.64*max(0.,-dot(geometryNormal,directLight.direction)))*(.42+wrap*wrap);
          reflectedLight.directDiffuse+=transmission*RECIPROCAL_PI*directLight.color*diffuseColor.rgb*vec3(.93,1.,.64);
          vec3 wh=normalize(directLight.direction+geometryViewDir);
          float spec=pow(saturate(dot(normal,wh)),48.)*mix(.029,.119,nearLeaf*(1.-pulp.b));
          float rim=pow(1.-saturate(abs(dot(normal,geometryViewDir))),5.)*.025;
          reflectedLight.directDiffuse+=directLight.color*(spec+rim)*(.2+.8*vColor.g);
        #endif
      `)};const p=new kc({map:t,alphaTest:.34,depthPacking:Oc,side:_t}),d=new kc({depthPacking:Oc});return p.onBeforeCompile=d.onBeforeCompile=u,{wood:l,green:c,ld:p,bd:d}}function Av(s){const e=new Map;for(let t=-64;t<=s.length+98;t+=3){const{x:n,z:i,w:r,y:o}=s.at(t),a=ns(n*.1)+8192*ns(i*.1);e.has(a)||e.set(a,[]),e.get(a).push({x:n,z:i,w:r,y:o,s:t})}return({x:t,z:n,y:i},r,o)=>{const a=ns(t*.1)+8192*ns(n*.1);for(let l=-1;l<2;l++)for(let c=-1;c<2;c++){const u=e.get(a+l+8192*c);if(u){for(const p of u)if(ei(p.s-r)>9&&(p.x-t)**2+(p.z-n)**2<(p.w+o)**2&&ei(p.y-i)<22)return!1}}return!0}}async function Rv(s,e){const t={value:yt()},n=await wv(t),i=Av(e),r=new Pt;r.name="雨林",s.add(r);const o=[["grass",3,10.1,-.43,1.34,.38,1.35,41,!1],["herb",3,2.9,-.16,1.94,.53,1.51,47,!1],["fern",4,1.66,.19,3.35,.49,1.57,58,!1],["bush",4,3.02,.77,9.33,.54,1.93,83,!1],["banana",3,.3,1.41,5.22,.62,1.52,84,!0],["palm",3,.16,1.48,5.94,.65,1.5,99,!0],["log",2,.062,.94,3.39,.61,1.14,72,!0],["young",3,.51,2.4,11.26,.77,1.37,115,!0],["giant",5,.3,1.31,8.72,.81,1.31,134,!0],["hill",3,1.18,8.1,26,.69,1.3,142,!1],["copse",2,.88,7.2,17.3,.67,1.71,104,!1],["drape",3,1.67,1.55,6.74,.62,1.52,102,!1]],a=[],l=new ht,c=new Be;for(let h=0;h<o.length;h++){const[m,_,g,f,v,S,b,A,P]=o[h],L=[];for(let w=0;w<_;w++){const O=new oh,I=new oh,R=Is(8357+h*31415+w*4689);h>=7&&h<=9?Sv(O,I,R,h===8?0:h===7?1:2,w):m==="log"?Tv(O,I,R):m==="drape"?Ev(O,I,R,w):bv(O,I,R,m,w),L.push({b:O,l:I,points:[]})}const C=Is(191810+h*73439),E=m==="drape",M=h>=7&&!E;for(let w=-65;w<e.length+103;w+=1/g)for(let O=-1;O<=1;O+=2){const I=w+C()/g,R=e.at(I),U=O*R.open;if(R.bridge||(E?ei(U)<.4:U>(M?.24:h>2?.46:.91)))continue;const T=.5+.24*st(I*.25+O*3.8+h)+.19*st(I*.49+O+h*1.35)+.14*Vt(I*.09+O+h*.15),D=qc(I)*(1-ei(R.open));if(C()>(M?.49+.62*D:.51+.81*T))continue;const N=E&&U>0;if(N&&st(I*.73+O)+.65*Vt(I*1.8-.87*O)<-.4)continue;const V=N?.24+C()*1.21:f+(v-f)*C(),k=M&&V>13?Ni(1,ei(e.at(I+5).a-e.at(I-5).a)*3):0,Y=O*Ni(R.w+V,54-35.7*k);if(R.w+V>ei(Y))continue;const j=e.at(I,Y);if((M||h>=3)&&!i(j,I,M?3:1.4))continue;const q=.46*st(I*.031)+.43*Vt(I*.064+O)+.11*Vt(I*.93),ie=m==="fern"||m==="palm"?1+q*.3:m==="banana"?.93-q*.2:1,fe=(S+(b-S)*C())*(h<5?.65+.56*T:1)*ie,J=Ni(fe,E&&!N?.39*V:m==="giant"?.48+.284*V:m==="banana"||m==="palm"?.65+.195*V:3),W=E?-j.a+(R.open<0?In:0)+(C()-.5)*.72:m==="log"?-j.a+(C()-.5)*.69:C()*gi,ee=M?.23:h>=4?.096:.039,se=J*(.79+.48*C()),oe=(.77+.49*C())*(1-D*.22)*(M?.86:1),he=C()-.5+q*.16;let We=0,H=0;if(h>=6&&h<10){const ve=(e.at(I+.8,Y).y-e.at(I-.8,Y).y)/1.6,ye=(e.at(I,Y+.8).y-e.at(I,Y-.8).y)/1.6;We=st(j.a)*ve+Vt(j.a)*ye,H=-Vt(j.a)*ve+st(j.a)*ye}const He=ss(L,C);m==="giant"&&U<-.64&&V<3.8||He.points.push({s:I,gx:We,gz:H,x:j.x,y:j.y-ee*J,z:j.z,angle:W,size:J,yScale:se,red:oe*(.88+he*.48),green:oe,blue:oe*(1.12-he*.23)})}if(E||m==="copse"||m==="young")for(const[,w]of e.spans||[]){const O=e.at(w+1.34),I=Is(81930+ns(w)*47+h),R=O.open<0?1:-1;for(let U=0;U<(E?62:m==="copse"?56:27);U++){const T=3.87+I()*21.8,D=R*(O.w+T),N=w+(E?1.12+I()*.55:1.48+I()*6.73),V=e.at(N,D);if(!i(V,N,2.1)||V.bridge)continue;const k=E?.86+I()*1.69:m==="copse"?.81+I()*1.44:.72+.58*I(),Y=E?-In/2-V.a+(I()-.5)*.74:I()*gi,j=k*(E?1.62:1)*(.85+I()*.63),q=.71+I()*.38,ie=E?1.93+.94*I():0;ss(L,I).points.push({s:N,gx:0,gz:0,x:V.x-st(V.a)*ie,y:V.y+(E?.12:-.29),z:V.z+Vt(V.a)*ie,angle:Y,size:k,yScale:j,red:q*.78,green:q,blue:q*1.13})}}for(let w=0;w<L.length;w++){const{b:O,l:I,points:R}=L[w],U=[];if(R.length===0)continue;R.sort((V,k)=>V.s-k.s);let T=0,D=0;for(let V=0;V<R.length;V++){for(;R[V].s-R[T].s>A+40;)T++;D=Dr(D,V-T+1)}const N=new zs(new Float32Array(D*2),2);N.setUsage(Ps);for(const V of[O,I]){if(!V.faces.length)continue;const k=V===I,Y=new Ko(V.geometry(),k?n.green:n.wood,D);Y.geometry.setAttribute("basalSlope",N),Y.name="植被 / "+m+" "+w+(k?" 葉":" 木"),Y.instanceMatrix.setUsage(Ps),Y.setColorAt(0,new Be),Y.instanceColor.setUsage(Ps),Y.frustumCulled=!1,Y.customDepthMaterial=k?n.ld:n.bd,Y.receiveShadow=m!=="hill",Y.castShadow=P,P&&(Y.onBeforeShadow=function(){this.count=this.shadowCount},Y.onAfterShadow=function(){this.count=this.mainCount}),Y.renderOrder=k?h+1:0,r.add(Y),U.push(Y)}a.push({points:R,meshes:U,slopes:N,range:A,from:-1,to:-1})}}function u(h,m){let _=0,g=h.length;for(;_<g;){const f=_+g>>1;h[f].s<m?_=f+1:g=f}return _}let p=-1/0;function d(h,m,_=1,g=0){t.value.set(m,_,g);const f=ns(h/3);if(f===p)return;p=f;const v=f*3;for(const S of a){const{points:b,meshes:A,slopes:P,range:L}=S,C=u(b,v-25),E=u(b,v+L);if(A[0].castShadow){const w=Ni(E,u(b,v+57))-C;for(const O of A)O.shadowCount=w}if(C===S.from&&E===S.to)continue;S.from=C,S.to=E;const M=A[0];for(let w=C;w<E;w++){const O=b[w];l.position.set(O.x,O.y,O.z),l.rotation.y=O.angle,l.scale.set(O.size,O.yScale,O.size),l.updateMatrix(),M.setMatrixAt(w-C,l.matrix),P.setXY(w-C,O.gx,O.gz),M.setColorAt(w-C,c.setRGB(O.red,O.green,O.blue))}P.needsUpdate=!0;for(const w of A)w.mainCount=w.count=E-C,w.visible=w.count>0,w!==M&&(w.instanceMatrix.array.set(M.instanceMatrix.array),w.instanceColor.array.set(M.instanceColor.array)),w.instanceMatrix.needsUpdate=w.instanceColor.needsUpdate=!0}}return d(0,0),{update:d,canopy:qc,root:r}}const{sin:Uo,cos:ah,min:ch,max:yo,abs:yf}=Math,Pl=s=>{const e=Se.base(s);return e.bridge?0:qc(s)*(1-yf(e.open)*.82)};function Cv(s){const e=new G,{width:t,height:n,data:i}=s.image;let r=0;for(let p=Math.floor(n*.58);p<n;p+=6)for(let d=0;d<t;d+=8){const h=Uo(Math.PI*(p+.5)/n),m=(p*t+d)*4;for(let _=0;_<3;_++)e.setComponent(_,e.getComponent(_)+h*ch(7,s.type===Vn?pr.fromHalfFloat(i[m+_]):i[m+_]));r+=h}e.divideScalar(r),e.multiplyScalar(2.2/yo(.012,e.dot(new G(.21,.72,.07)))),e.lerp(new G(1.76,2.1,2.55),.68);const o=9,a=Math.ceil((Se.length+200)/5),l=[],c=(...p)=>new G(...p);for(let p=0;p<a;p++){const d=p*5-85,h=Se.base(d),m=Pl(d);for(let _=0;_<o;_++){const g=_%2?1:-1,f=Math.ceil(_/2);let v=g*[0,3,7,9,5][f],S=Se.at(d,v);const b=c(S.x,S.y,S.z),A=c(0,1,0);let P=f<2?c(.135,.084,.044):c(.079,.135,.053),L=[14,17,23,47,39][f];f>=3?(b.y=h.y+(f===3?5:11),A.set(-g*ah(h.a),f===4?-1.7:0,-g*Uo(h.a)).normalize(),L*=f===3?(1-Fe(g*h.open))*(h.bridge?0:1):m):h.bridge&&f>1?L=0:f===2&&A.set(-g*ah(h.a),1,-g*Uo(h.a)).normalize();const C=f===4?.47:f===3?.44:.96-m*(.5+f*.134);l.push({normal:A,pos:b,rho:P,area:L,light:e.clone().multiply(P).multiplyScalar(C),incoming:c(),links:[]})}}const u=c();for(let p=0;p<l.length;p++){const d=l[p];for(let h=yo(0,p-4*o);h<ch(l.length,p+4*o);h++){const m=l[h];u.subVectors(m.pos,d.pos);let _=u.lengthSq();if(_<.1||!m.area)continue;const g=yo(0,d.normal.dot(u))*yo(0,-m.normal.dot(u))/_*m.area/(Math.PI*_+m.area);g>6e-4&&d.links.push([h,g])}}for(let p=0;p<2;p++){const d=l.map(h=>{const m=c();for(const[_,g]of h.links)m.addScaledVector(l[_].light,g);return h.incoming.add(m),m.multiply(h.rho)});l.forEach((h,m)=>h.light=d[m])}return(p,d=0)=>{const h=Fe((p+85)*.2,0,a-1.01),m=Math.floor(h)*o,_=m+o,g=h%1,f=d<0?2:1,v=Fe(yf(d)/5);return l[m].incoming.clone().lerp(l[m+f].incoming,v).multiplyScalar(1-g).addScaledVector(l[_].incoming,g*(1-v)).addScaledVector(l[_+f].incoming,g*v)}}async function Pv(s,e){const t=new _v,[n,i]=await Promise.all(["sunset_forest_2k.hdr","clouds.hdr"].map(u=>t.loadAsync("./"+u))),r=Cv(n);n.mapping=Oo,s.environment=n,s.environmentRotation.y=2.02;const o=new em(13493759,6511170,1.4),a=new cf(16773851,1.6);a.castShadow=!0,Object.assign(a.shadow.camera,{left:-18,right:18,bottom:-18,top:18,near:1,far:90}),a.shadow.mapSize.set(1536,1536),a.shadow.bias=-29e-5,a.shadow.normalBias=.034,a.shadow.radius=2.3;const l=new om;return s.add(o,a,a.target,l),e.shadowMap.enabled=!0,e.shadowMap.type=Qc,s.fog=new ul(10335678,.016),{gi:r,clouds:i,tick:(u,p,d,h)=>{const m=Se.base(u+6),_=Pl(u);a.target.position.set(m.x,m.y,m.z),a.position.copy(a.target.position).add(new G(-20,37,-19)),a.intensity=1.17+d*3.56,o.intensity=1.16-.35*_+d*2.72,s.environmentIntensity=(.52-.17*_)*(1+d*1.32),s.fog.color.setRGB(.246,.343,.398).multiplyScalar(.91-.2*_+d*.84),s.fog.density=.0058+h*.0051+_*.0083+7e-4*Uo(p*.47);const g=l.sh.coefficients;g[0].copy(r(u)).multiplyScalar(3.545*(1+d)),g[1].set(-.058,-.072,-.024),g[3].subVectors(r(u,4),r(u,-4)).multiplyScalar(.8)},sun:a}}function Lv(s,e=!1){const t=s[0].index!==null,n=new Set(Object.keys(s[0].attributes)),i=new Set(Object.keys(s[0].morphAttributes)),r={},o={},a=s[0].morphTargetsRelative,l=new wt;let c=0;for(let u=0;u<s.length;++u){const p=s[u];let d=0;if(t!==(p.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const h in p.attributes){if(!n.has(h))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+'. All geometries must have compatible attributes; make sure "'+h+'" attribute exists among all geometries, or in none of them.'),null;r[h]===void 0&&(r[h]=[]),r[h].push(p.attributes[h]),d++}if(d!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". Make sure all geometries have the same number of attributes."),null;if(a!==p.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const h in p.morphAttributes){if(!i.has(h))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+".  .morphAttributes must be consistent throughout all geometries."),null;o[h]===void 0&&(o[h]=[]),o[h].push(p.morphAttributes[h])}if(e){let h;if(t)h=p.index.count;else if(p.attributes.position!==void 0)h=p.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+u+". The geometry must have either an index or a position attribute"),null;l.addGroup(c,h,u),c+=h}}if(t){let u=0;const p=[];for(let d=0;d<s.length;++d){const h=s[d].index;for(let m=0;m<h.count;++m)p.push(h.getX(m)+u);u+=s[d].attributes.position.count}l.setIndex(p)}for(const u in r){const p=lh(r[u]);if(!p)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" attribute."),null;l.setAttribute(u,p)}for(const u in o){const p=o[u][0].length;if(p===0)break;l.morphAttributes=l.morphAttributes||{},l.morphAttributes[u]=[];for(let d=0;d<p;++d){const h=[];for(let _=0;_<o[u].length;++_)h.push(o[u][_][d]);const m=lh(h);if(!m)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+u+" morphAttribute."),null;l.morphAttributes[u].push(m)}}return l}function lh(s){let e,t,n,i=-1,r=0;for(let c=0;c<s.length;++c){const u=s[c];if(e===void 0&&(e=u.array.constructor),e!==u.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=u.itemSize),t!==u.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=u.normalized),n!==u.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(i===-1&&(i=u.gpuType),i!==u.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=u.count*t}const o=new e(r),a=new Ft(o,t,n);let l=0;for(let c=0;c<s.length;++c){const u=s[c];if(u.isInterleavedBufferAttribute){const p=l/t;for(let d=0,h=u.count;d<h;d++)for(let m=0;m<t;m++){const _=u.getComponent(d,m);a.setComponent(d+p,m,_)}}else o.set(u.array,l);l+=u.count*t}return i!==void 0&&(a.gpuType=i),a}function uh(s,e){if(e===dd)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),s;if(e===Fc||e===Oh){let t=s.getIndex();if(t===null){const o=[],a=s.getAttribute("position");if(a!==void 0){for(let l=0;l<a.count;l++)o.push(l);s.setIndex(o),t=s.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),s}const n=t.count-2,i=[];if(e===Fc)for(let o=1;o<=n;o++)i.push(t.getX(0)),i.push(t.getX(o)),i.push(t.getX(o+1));else for(let o=0;o<n;o++)o%2===0?(i.push(t.getX(o)),i.push(t.getX(o+1)),i.push(t.getX(o+2))):(i.push(t.getX(o+2)),i.push(t.getX(o+1)),i.push(t.getX(o)));i.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");const r=s.clone();return r.setIndex(i),r.clearGroups(),r}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),s}class Iv extends rs{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Ov(t)}),this.register(function(t){return new Bv(t)}),this.register(function(t){return new Yv(t)}),this.register(function(t){return new Kv(t)}),this.register(function(t){return new jv(t)}),this.register(function(t){return new kv(t)}),this.register(function(t){return new Vv(t)}),this.register(function(t){return new Hv(t)}),this.register(function(t){return new Gv(t)}),this.register(function(t){return new Fv(t)}),this.register(function(t){return new Wv(t)}),this.register(function(t){return new zv(t)}),this.register(function(t){return new qv(t)}),this.register(function(t){return new Xv(t)}),this.register(function(t){return new Uv(t)}),this.register(function(t){return new $v(t)}),this.register(function(t){return new Jv(t)})}load(e,t,n,i){const r=this;let o;if(this.resourcePath!=="")o=this.resourcePath;else if(this.path!==""){const c=br.extractUrlBase(e);o=br.resolveURL(c,this.path)}else o=br.extractUrlBase(e);this.manager.itemStart(e);const a=function(c){i?i(c):console.error(c),r.manager.itemError(e),r.manager.itemEnd(e)},l=new El(this.manager);l.setPath(this.path),l.setResponseType("arraybuffer"),l.setRequestHeader(this.requestHeader),l.setWithCredentials(this.withCredentials),l.load(e,function(c){try{r.parse(c,o,function(u){t(u),r.manager.itemEnd(e)},a)}catch(u){a(u)}},n,a)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,i){let r;const o={},a={},l=new TextDecoder;if(typeof e=="string")r=JSON.parse(e);else if(e instanceof ArrayBuffer)if(l.decode(new Uint8Array(e,0,4))===Mf){try{o[Je.KHR_BINARY_GLTF]=new Zv(e)}catch(p){i&&i(p);return}r=JSON.parse(o[Je.KHR_BINARY_GLTF].content)}else r=JSON.parse(l.decode(e));else r=e;if(r.asset===void 0||r.asset.version[0]<2){i&&i(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}const c=new hx(r,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let u=0;u<this.pluginCallbacks.length;u++){const p=this.pluginCallbacks[u](c);p.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),a[p.name]=p,o[p.name]=!0}if(r.extensionsUsed)for(let u=0;u<r.extensionsUsed.length;++u){const p=r.extensionsUsed[u],d=r.extensionsRequired||[];switch(p){case Je.KHR_MATERIALS_UNLIT:o[p]=new Nv;break;case Je.KHR_DRACO_MESH_COMPRESSION:o[p]=new Qv(r,this.dracoLoader);break;case Je.KHR_TEXTURE_TRANSFORM:o[p]=new ex;break;case Je.KHR_MESH_QUANTIZATION:o[p]=new tx;break;default:d.indexOf(p)>=0&&a[p]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+p+'".')}}c.setExtensions(o),c.setPlugins(a),c.parse(n,i)}parseAsync(e,t){const n=this;return new Promise(function(i,r){n.parse(e,t,i,r)})}}function Dv(){let s={};return{get:function(e){return s[e]},add:function(e,t){s[e]=t},remove:function(e){delete s[e]},removeAll:function(){s={}}}}const Je={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"};class Uv{constructor(e){this.parser=e,this.name=Je.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){const e=this.parser,t=this.parser.json.nodes||[];for(let n=0,i=t.length;n<i;n++){const r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){const t=this.parser,n="light:"+e;let i=t.cache.get(n);if(i)return i;const r=t.json,l=((r.extensions&&r.extensions[this.name]||{}).lights||[])[e];let c;const u=new Be(16777215);l.color!==void 0&&u.setRGB(l.color[0],l.color[1],l.color[2],Kt);const p=l.range!==void 0?l.range:0;switch(l.type){case"directional":c=new cf(u),c.target.position.set(0,0,-1),c.add(c.target);break;case"point":c=new im(u),c.distance=p;break;case"spot":c=new af(u),c.distance=p,l.spot=l.spot||{},l.spot.innerConeAngle=l.spot.innerConeAngle!==void 0?l.spot.innerConeAngle:0,l.spot.outerConeAngle=l.spot.outerConeAngle!==void 0?l.spot.outerConeAngle:Math.PI/4,c.angle=l.spot.outerConeAngle,c.penumbra=1-l.spot.innerConeAngle/l.spot.outerConeAngle,c.target.position.set(0,0,-1),c.add(c.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+l.type)}return c.position.set(0,0,0),Kn(c,l),l.intensity!==void 0&&(c.intensity=l.intensity),c.name=t.createUniqueName(l.name||"light_"+e),i=Promise.resolve(c),t.cache.add(n,i),i}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){const t=this,n=this.parser,r=n.json.nodes[e],a=(r.extensions&&r.extensions[this.name]||{}).light;return a===void 0?null:this._loadLight(a).then(function(l){return n._getNodeRef(t.cache,a,l)})}}class Nv{constructor(){this.name=Je.KHR_MATERIALS_UNLIT}getMaterialType(){return Ui}extendParams(e,t,n){const i=[];e.color=new Be(1,1,1),e.opacity=1;const r=t.pbrMetallicRoughness;if(r){if(Array.isArray(r.baseColorFactor)){const o=r.baseColorFactor;e.color.setRGB(o[0],o[1],o[2],Kt),e.opacity=o[3]}r.baseColorTexture!==void 0&&i.push(n.assignTexture(e,"map",r.baseColorTexture,Mt))}return Promise.all(i)}}class Fv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){const i=this.parser.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=i.extensions[this.name].emissiveStrength;return r!==void 0&&(t.emissiveIntensity=r),Promise.resolve()}}class Ov{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[],o=i.extensions[this.name];if(o.clearcoatFactor!==void 0&&(t.clearcoat=o.clearcoatFactor),o.clearcoatTexture!==void 0&&r.push(n.assignTexture(t,"clearcoatMap",o.clearcoatTexture)),o.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=o.clearcoatRoughnessFactor),o.clearcoatRoughnessTexture!==void 0&&r.push(n.assignTexture(t,"clearcoatRoughnessMap",o.clearcoatRoughnessTexture)),o.clearcoatNormalTexture!==void 0&&(r.push(n.assignTexture(t,"clearcoatNormalMap",o.clearcoatNormalTexture)),o.clearcoatNormalTexture.scale!==void 0)){const a=o.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Pe(a,a)}return Promise.all(r)}}class Bv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_DISPERSION}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const i=this.parser.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=i.extensions[this.name];return t.dispersion=r.dispersion!==void 0?r.dispersion:0,Promise.resolve()}}class zv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[],o=i.extensions[this.name];return o.iridescenceFactor!==void 0&&(t.iridescence=o.iridescenceFactor),o.iridescenceTexture!==void 0&&r.push(n.assignTexture(t,"iridescenceMap",o.iridescenceTexture)),o.iridescenceIor!==void 0&&(t.iridescenceIOR=o.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),o.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=o.iridescenceThicknessMaximum),o.iridescenceThicknessTexture!==void 0&&r.push(n.assignTexture(t,"iridescenceThicknessMap",o.iridescenceThicknessTexture)),Promise.all(r)}}class kv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_SHEEN}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[];t.sheenColor=new Be(0,0,0),t.sheenRoughness=0,t.sheen=1;const o=i.extensions[this.name];if(o.sheenColorFactor!==void 0){const a=o.sheenColorFactor;t.sheenColor.setRGB(a[0],a[1],a[2],Kt)}return o.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=o.sheenRoughnessFactor),o.sheenColorTexture!==void 0&&r.push(n.assignTexture(t,"sheenColorMap",o.sheenColorTexture,Mt)),o.sheenRoughnessTexture!==void 0&&r.push(n.assignTexture(t,"sheenRoughnessMap",o.sheenRoughnessTexture)),Promise.all(r)}}class Vv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[],o=i.extensions[this.name];return o.transmissionFactor!==void 0&&(t.transmission=o.transmissionFactor),o.transmissionTexture!==void 0&&r.push(n.assignTexture(t,"transmissionMap",o.transmissionTexture)),Promise.all(r)}}class Hv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_VOLUME}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[],o=i.extensions[this.name];t.thickness=o.thicknessFactor!==void 0?o.thicknessFactor:0,o.thicknessTexture!==void 0&&r.push(n.assignTexture(t,"thicknessMap",o.thicknessTexture)),t.attenuationDistance=o.attenuationDistance||1/0;const a=o.attenuationColor||[1,1,1];return t.attenuationColor=new Be().setRGB(a[0],a[1],a[2],Kt),Promise.all(r)}}class Gv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_IOR}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const i=this.parser.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=i.extensions[this.name];return t.ior=r.ior!==void 0?r.ior:1.5,Promise.resolve()}}class Wv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_SPECULAR}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[],o=i.extensions[this.name];t.specularIntensity=o.specularFactor!==void 0?o.specularFactor:1,o.specularTexture!==void 0&&r.push(n.assignTexture(t,"specularIntensityMap",o.specularTexture));const a=o.specularColorFactor||[1,1,1];return t.specularColor=new Be().setRGB(a[0],a[1],a[2],Kt),o.specularColorTexture!==void 0&&r.push(n.assignTexture(t,"specularColorMap",o.specularColorTexture,Mt)),Promise.all(r)}}class Xv{constructor(e){this.parser=e,this.name=Je.EXT_MATERIALS_BUMP}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[],o=i.extensions[this.name];return t.bumpScale=o.bumpFactor!==void 0?o.bumpFactor:1,o.bumpTexture!==void 0&&r.push(n.assignTexture(t,"bumpMap",o.bumpTexture)),Promise.all(r)}}class qv{constructor(e){this.parser=e,this.name=Je.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){const n=this.parser.json.materials[e];return!n.extensions||!n.extensions[this.name]?null:ii}extendMaterialParams(e,t){const n=this.parser,i=n.json.materials[e];if(!i.extensions||!i.extensions[this.name])return Promise.resolve();const r=[],o=i.extensions[this.name];return o.anisotropyStrength!==void 0&&(t.anisotropy=o.anisotropyStrength),o.anisotropyRotation!==void 0&&(t.anisotropyRotation=o.anisotropyRotation),o.anisotropyTexture!==void 0&&r.push(n.assignTexture(t,"anisotropyMap",o.anisotropyTexture)),Promise.all(r)}}class Yv{constructor(e){this.parser=e,this.name=Je.KHR_TEXTURE_BASISU}loadTexture(e){const t=this.parser,n=t.json,i=n.textures[e];if(!i.extensions||!i.extensions[this.name])return null;const r=i.extensions[this.name],o=t.options.ktx2Loader;if(!o){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,r.source,o)}}class Kv{constructor(e){this.parser=e,this.name=Je.EXT_TEXTURE_WEBP}loadTexture(e){const t=this.name,n=this.parser,i=n.json,r=i.textures[e];if(!r.extensions||!r.extensions[t])return null;const o=r.extensions[t],a=i.images[o.source];let l=n.textureLoader;if(a.uri){const c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}}class jv{constructor(e){this.parser=e,this.name=Je.EXT_TEXTURE_AVIF}loadTexture(e){const t=this.name,n=this.parser,i=n.json,r=i.textures[e];if(!r.extensions||!r.extensions[t])return null;const o=r.extensions[t],a=i.images[o.source];let l=n.textureLoader;if(a.uri){const c=n.options.manager.getHandler(a.uri);c!==null&&(l=c)}return n.loadTextureImage(e,o.source,l)}}class $v{constructor(e){this.name=Je.EXT_MESHOPT_COMPRESSION,this.parser=e}loadBufferView(e){const t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){const i=n.extensions[this.name],r=this.parser.getDependency("buffer",i.buffer),o=this.parser.options.meshoptDecoder;if(!o||!o.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return r.then(function(a){const l=i.byteOffset||0,c=i.byteLength||0,u=i.count,p=i.byteStride,d=new Uint8Array(a,l,c);return o.decodeGltfBufferAsync?o.decodeGltfBufferAsync(u,p,d,i.mode,i.filter).then(function(h){return h.buffer}):o.ready.then(function(){const h=new ArrayBuffer(u*p);return o.decodeGltfBuffer(new Uint8Array(h),u,p,d,i.mode,i.filter),h})})}else return null}}class Jv{constructor(e){this.name=Je.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){const t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;const i=t.meshes[n.mesh];for(const c of i.primitives)if(c.mode!==Rn.TRIANGLES&&c.mode!==Rn.TRIANGLE_STRIP&&c.mode!==Rn.TRIANGLE_FAN&&c.mode!==void 0)return null;const o=n.extensions[this.name].attributes,a=[],l={};for(const c in o)a.push(this.parser.getDependency("accessor",o[c]).then(u=>(l[c]=u,l[c])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(c=>{const u=c.pop(),p=u.isGroup?u.children:[u],d=c[0].count,h=[];for(const m of p){const _=new ze,g=new G,f=new Dn,v=new G(1,1,1),S=new Ko(m.geometry,m.material,d);for(let b=0;b<d;b++)l.TRANSLATION&&g.fromBufferAttribute(l.TRANSLATION,b),l.ROTATION&&f.fromBufferAttribute(l.ROTATION,b),l.SCALE&&v.fromBufferAttribute(l.SCALE,b),S.setMatrixAt(b,_.compose(g,f,v));for(const b in l)if(b==="_COLOR_0"){const A=l[b];S.instanceColor=new zs(A.array,A.itemSize,A.normalized)}else b!=="TRANSLATION"&&b!=="ROTATION"&&b!=="SCALE"&&m.geometry.setAttribute(b,l[b]);ht.prototype.copy.call(S,m),this.parser.assignFinalMaterial(S),h.push(S)}return u.isGroup?(u.clear(),u.add(...h),u):h[0]}))}}const Mf="glTF",sr=12,hh={JSON:1313821514,BIN:5130562};class Zv{constructor(e){this.name=Je.KHR_BINARY_GLTF,this.content=null,this.body=null;const t=new DataView(e,0,sr),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Mf)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");const i=this.header.length-sr,r=new DataView(e,sr);let o=0;for(;o<i;){const a=r.getUint32(o,!0);o+=4;const l=r.getUint32(o,!0);if(o+=4,l===hh.JSON){const c=new Uint8Array(e,sr+o,a);this.content=n.decode(c)}else if(l===hh.BIN){const c=sr+o;this.body=e.slice(c,c+a)}o+=a}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}}class Qv{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=Je.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){const n=this.json,i=this.dracoLoader,r=e.extensions[this.name].bufferView,o=e.extensions[this.name].attributes,a={},l={},c={};for(const u in o){const p=Yc[u]||u.toLowerCase();a[p]=o[u]}for(const u in e.attributes){const p=Yc[u]||u.toLowerCase();if(o[u]!==void 0){const d=n.accessors[e.attributes[u]],h=Ds[d.componentType];c[p]=h.name,l[p]=d.normalized===!0}}return t.getDependency("bufferView",r).then(function(u){return new Promise(function(p,d){i.decodeDracoFile(u,function(h){for(const m in h.attributes){const _=h.attributes[m],g=l[m];g!==void 0&&(_.normalized=g)}p(h)},a,c,Kt,d)})})}}class ex{constructor(){this.name=Je.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}}class tx{constructor(){this.name=Je.KHR_MESH_QUANTIZATION}}class Sf extends zr{constructor(e,t,n,i){super(e,t,n,i)}copySampleValue_(e){const t=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=e*i*3+i;for(let o=0;o!==i;o++)t[o]=n[r+o];return t}interpolate_(e,t,n,i){const r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,l=a*2,c=a*3,u=i-t,p=(n-t)/u,d=p*p,h=d*p,m=e*c,_=m-c,g=-2*h+3*d,f=h-d,v=1-g,S=f-d+p;for(let b=0;b!==a;b++){const A=o[_+b+a],P=o[_+b+l]*u,L=o[m+b+a],C=o[m+b]*u;r[b]=v*A+S*P+g*L+f*C}return r}}const nx=new Dn;class ix extends Sf{interpolate_(e,t,n,i){const r=super.interpolate_(e,t,n,i);return nx.fromArray(r).normalize().toArray(r),r}}const Rn={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6},Ds={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},fh={9728:sn,9729:Rt,9984:Ch,9985:To,9986:dr,9987:Pn},dh={33071:Zn,33648:Bo,10497:_n},ka={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},Yc={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},Ci={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},sx={CUBICSPLINE:void 0,LINEAR:Pr,STEP:Cr},Va={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function rx(s){return s.DefaultMaterial===void 0&&(s.DefaultMaterial=new Ut({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:yi})),s.DefaultMaterial}function ji(s,e,t){for(const n in t.extensions)s[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function Kn(s,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(s.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function ox(s,e,t){let n=!1,i=!1,r=!1;for(let c=0,u=e.length;c<u;c++){const p=e[c];if(p.POSITION!==void 0&&(n=!0),p.NORMAL!==void 0&&(i=!0),p.COLOR_0!==void 0&&(r=!0),n&&i&&r)break}if(!n&&!i&&!r)return Promise.resolve(s);const o=[],a=[],l=[];for(let c=0,u=e.length;c<u;c++){const p=e[c];if(n){const d=p.POSITION!==void 0?t.getDependency("accessor",p.POSITION):s.attributes.position;o.push(d)}if(i){const d=p.NORMAL!==void 0?t.getDependency("accessor",p.NORMAL):s.attributes.normal;a.push(d)}if(r){const d=p.COLOR_0!==void 0?t.getDependency("accessor",p.COLOR_0):s.attributes.color;l.push(d)}}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l)]).then(function(c){const u=c[0],p=c[1],d=c[2];return n&&(s.morphAttributes.position=u),i&&(s.morphAttributes.normal=p),r&&(s.morphAttributes.color=d),s.morphTargetsRelative=!0,s})}function ax(s,e){if(s.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)s.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){const t=e.extras.targetNames;if(s.morphTargetInfluences.length===t.length){s.morphTargetDictionary={};for(let n=0,i=t.length;n<i;n++)s.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function cx(s){let e;const t=s.extensions&&s.extensions[Je.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Ha(t.attributes):e=s.indices+":"+Ha(s.attributes)+":"+s.mode,s.targets!==void 0)for(let n=0,i=s.targets.length;n<i;n++)e+=":"+Ha(s.targets[n]);return e}function Ha(s){let e="";const t=Object.keys(s).sort();for(let n=0,i=t.length;n<i;n++)e+=t[n]+":"+s[t[n]]+";";return e}function Kc(s){switch(s){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function lx(s){return s.search(/\.jpe?g($|\?)/i)>0||s.search(/^data\:image\/jpeg/)===0?"image/jpeg":s.search(/\.webp($|\?)/i)>0||s.search(/^data\:image\/webp/)===0?"image/webp":s.search(/\.ktx2($|\?)/i)>0||s.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}const ux=new ze;class hx{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new Dv,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,i=-1,r=!1,o=-1;if(typeof navigator<"u"){const a=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(a)===!0;const l=a.match(/Version\/(\d+)/);i=n&&l?parseInt(l[1],10):-1,r=a.indexOf("Firefox")>-1,o=r?a.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&i<17||r&&o<98?this.textureLoader=new kr(this.options.manager):this.textureLoader=new am(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new El(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){const n=this,i=this.json,r=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(o){return o._markDefs&&o._markDefs()}),Promise.all(this._invokeAll(function(o){return o.beforeRoot&&o.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(o){const a={scene:o[0][i.scene||0],scenes:o[0],animations:o[1],cameras:o[2],asset:i.asset,parser:n,userData:{}};return ji(r,a,i),Kn(a,i),Promise.all(n._invokeAll(function(l){return l.afterRoot&&l.afterRoot(a)})).then(function(){for(const l of a.scenes)l.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){const e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let i=0,r=t.length;i<r;i++){const o=t[i].joints;for(let a=0,l=o.length;a<l;a++)e[o[a]].isBone=!0}for(let i=0,r=e.length;i<r;i++){const o=e[i];o.mesh!==void 0&&(this._addNodeRef(this.meshCache,o.mesh),o.skin!==void 0&&(n[o.mesh].isSkinnedMesh=!0)),o.camera!==void 0&&this._addNodeRef(this.cameraCache,o.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;const i=n.clone(),r=(o,a)=>{const l=this.associations.get(o);l!=null&&this.associations.set(a,l);for(const[c,u]of o.children.entries())r(u,a.children[c])};return r(n,i),i.name+="_instance_"+e.uses[t]++,i}_invokeOne(e){const t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){const i=e(t[n]);if(i)return i}return null}_invokeAll(e){const t=Object.values(this.plugins);t.unshift(this);const n=[];for(let i=0;i<t.length;i++){const r=e(t[i]);r&&n.push(r)}return n}getDependency(e,t){const n=e+":"+t;let i=this.cache.get(n);if(!i){switch(e){case"scene":i=this.loadScene(t);break;case"node":i=this._invokeOne(function(r){return r.loadNode&&r.loadNode(t)});break;case"mesh":i=this._invokeOne(function(r){return r.loadMesh&&r.loadMesh(t)});break;case"accessor":i=this.loadAccessor(t);break;case"bufferView":i=this._invokeOne(function(r){return r.loadBufferView&&r.loadBufferView(t)});break;case"buffer":i=this.loadBuffer(t);break;case"material":i=this._invokeOne(function(r){return r.loadMaterial&&r.loadMaterial(t)});break;case"texture":i=this._invokeOne(function(r){return r.loadTexture&&r.loadTexture(t)});break;case"skin":i=this.loadSkin(t);break;case"animation":i=this._invokeOne(function(r){return r.loadAnimation&&r.loadAnimation(t)});break;case"camera":i=this.loadCamera(t);break;default:if(i=this._invokeOne(function(r){return r!=this&&r.getDependency&&r.getDependency(e,t)}),!i)throw new Error("Unknown type: "+e);break}this.cache.add(n,i)}return i}getDependencies(e){let t=this.cache.get(e);if(!t){const n=this,i=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(i.map(function(r,o){return n.getDependency(e,o)})),this.cache.add(e,t)}return t}loadBuffer(e){const t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[Je.KHR_BINARY_GLTF].body);const i=this.options;return new Promise(function(r,o){n.load(br.resolveURL(t.uri,i.path),r,void 0,function(){o(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){const t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){const i=t.byteLength||0,r=t.byteOffset||0;return n.slice(r,r+i)})}loadAccessor(e){const t=this,n=this.json,i=this.json.accessors[e];if(i.bufferView===void 0&&i.sparse===void 0){const o=ka[i.type],a=Ds[i.componentType],l=i.normalized===!0,c=new a(i.count*o);return Promise.resolve(new Ft(c,o,l))}const r=[];return i.bufferView!==void 0?r.push(this.getDependency("bufferView",i.bufferView)):r.push(null),i.sparse!==void 0&&(r.push(this.getDependency("bufferView",i.sparse.indices.bufferView)),r.push(this.getDependency("bufferView",i.sparse.values.bufferView))),Promise.all(r).then(function(o){const a=o[0],l=ka[i.type],c=Ds[i.componentType],u=c.BYTES_PER_ELEMENT,p=u*l,d=i.byteOffset||0,h=i.bufferView!==void 0?n.bufferViews[i.bufferView].byteStride:void 0,m=i.normalized===!0;let _,g;if(h&&h!==p){const f=Math.floor(d/h),v="InterleavedBuffer:"+i.bufferView+":"+i.componentType+":"+f+":"+i.count;let S=t.cache.get(v);S||(_=new c(a,f*h,i.count*h/u),S=new pp(_,h/u),t.cache.add(v,S)),g=new hl(S,l,d%h/u,m)}else a===null?_=new c(i.count*l):_=new c(a,d,i.count*l),g=new Ft(_,l,m);if(i.sparse!==void 0){const f=ka.SCALAR,v=Ds[i.sparse.indices.componentType],S=i.sparse.indices.byteOffset||0,b=i.sparse.values.byteOffset||0,A=new v(o[1],S,i.sparse.count*f),P=new c(o[2],b,i.sparse.count*l);a!==null&&(g=new Ft(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let L=0,C=A.length;L<C;L++){const E=A[L];if(g.setX(E,P[L*l]),l>=2&&g.setY(E,P[L*l+1]),l>=3&&g.setZ(E,P[L*l+2]),l>=4&&g.setW(E,P[L*l+3]),l>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=m}return g})}loadTexture(e){const t=this.json,n=this.options,r=t.textures[e].source,o=t.images[r];let a=this.textureLoader;if(o.uri){const l=n.manager.getHandler(o.uri);l!==null&&(a=l)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){const i=this,r=this.json,o=r.textures[e],a=r.images[t],l=(a.uri||a.bufferView)+":"+o.sampler;if(this.textureCache[l])return this.textureCache[l];const c=this.loadImageSource(t,n).then(function(u){u.flipY=!1,u.name=o.name||a.name||"",u.name===""&&typeof a.uri=="string"&&a.uri.startsWith("data:image/")===!1&&(u.name=a.uri);const d=(r.samplers||{})[o.sampler]||{};return u.magFilter=fh[d.magFilter]||Rt,u.minFilter=fh[d.minFilter]||Pn,u.wrapS=dh[d.wrapS]||_n,u.wrapT=dh[d.wrapT]||_n,u.generateMipmaps=!u.isCompressedTexture&&u.minFilter!==sn&&u.minFilter!==Rt,i.associations.set(u,{textures:e}),u}).catch(function(){return null});return this.textureCache[l]=c,c}loadImageSource(e,t){const n=this,i=this.json,r=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(p=>p.clone());const o=i.images[e],a=self.URL||self.webkitURL;let l=o.uri||"",c=!1;if(o.bufferView!==void 0)l=n.getDependency("bufferView",o.bufferView).then(function(p){c=!0;const d=new Blob([p],{type:o.mimeType});return l=a.createObjectURL(d),l});else if(o.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");const u=Promise.resolve(l).then(function(p){return new Promise(function(d,h){let m=d;t.isImageBitmapLoader===!0&&(m=function(_){const g=new Nt(_);g.needsUpdate=!0,d(g)}),t.load(br.resolveURL(p,r.path),m,void 0,h)})}).then(function(p){return c===!0&&a.revokeObjectURL(l),Kn(p,o),p.userData.mimeType=o.mimeType||lx(o.uri),p}).catch(function(p){throw console.error("THREE.GLTFLoader: Couldn't load texture",l),p});return this.sourceCache[e]=u,u}assignTexture(e,t,n,i){const r=this;return this.getDependency("texture",n.index).then(function(o){if(!o)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(o=o.clone(),o.channel=n.texCoord),r.extensions[Je.KHR_TEXTURE_TRANSFORM]){const a=n.extensions!==void 0?n.extensions[Je.KHR_TEXTURE_TRANSFORM]:void 0;if(a){const l=r.associations.get(o);o=r.extensions[Je.KHR_TEXTURE_TRANSFORM].extendTexture(o,a),r.associations.set(o,l)}}return i!==void 0&&(o.colorSpace=i),e[t]=o,o})}assignFinalMaterial(e){const t=e.geometry;let n=e.material;const i=t.attributes.tangent===void 0,r=t.attributes.color!==void 0,o=t.attributes.normal===void 0;if(e.isPoints){const a="PointsMaterial:"+n.uuid;let l=this.cache.get(a);l||(l=new Zh,Gn.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,l.sizeAttenuation=!1,this.cache.add(a,l)),n=l}else if(e.isLine){const a="LineBasicMaterial:"+n.uuid;let l=this.cache.get(a);l||(l=new Jh,Gn.prototype.copy.call(l,n),l.color.copy(n.color),l.map=n.map,this.cache.add(a,l)),n=l}if(i||r||o){let a="ClonedMaterial:"+n.uuid+":";i&&(a+="derivative-tangents:"),r&&(a+="vertex-colors:"),o&&(a+="flat-shading:");let l=this.cache.get(a);l||(l=n.clone(),r&&(l.vertexColors=!0),o&&(l.flatShading=!0),i&&(l.normalScale&&(l.normalScale.y*=-1),l.clearcoatNormalScale&&(l.clearcoatNormalScale.y*=-1)),this.cache.add(a,l),this.associations.set(l,this.associations.get(n))),n=l}e.material=n}getMaterialType(){return Ut}loadMaterial(e){const t=this,n=this.json,i=this.extensions,r=n.materials[e];let o;const a={},l=r.extensions||{},c=[];if(l[Je.KHR_MATERIALS_UNLIT]){const p=i[Je.KHR_MATERIALS_UNLIT];o=p.getMaterialType(),c.push(p.extendParams(a,r,t))}else{const p=r.pbrMetallicRoughness||{};if(a.color=new Be(1,1,1),a.opacity=1,Array.isArray(p.baseColorFactor)){const d=p.baseColorFactor;a.color.setRGB(d[0],d[1],d[2],Kt),a.opacity=d[3]}p.baseColorTexture!==void 0&&c.push(t.assignTexture(a,"map",p.baseColorTexture,Mt)),a.metalness=p.metallicFactor!==void 0?p.metallicFactor:1,a.roughness=p.roughnessFactor!==void 0?p.roughnessFactor:1,p.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(a,"metalnessMap",p.metallicRoughnessTexture)),c.push(t.assignTexture(a,"roughnessMap",p.metallicRoughnessTexture))),o=this._invokeOne(function(d){return d.getMaterialType&&d.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(d){return d.extendMaterialParams&&d.extendMaterialParams(e,a)})))}r.doubleSided===!0&&(a.side=_t);const u=r.alphaMode||Va.OPAQUE;if(u===Va.BLEND?(a.transparent=!0,a.depthWrite=!1):(a.transparent=!1,u===Va.MASK&&(a.alphaTest=r.alphaCutoff!==void 0?r.alphaCutoff:.5)),r.normalTexture!==void 0&&o!==Ui&&(c.push(t.assignTexture(a,"normalMap",r.normalTexture)),a.normalScale=new Pe(1,1),r.normalTexture.scale!==void 0)){const p=r.normalTexture.scale;a.normalScale.set(p,p)}if(r.occlusionTexture!==void 0&&o!==Ui&&(c.push(t.assignTexture(a,"aoMap",r.occlusionTexture)),r.occlusionTexture.strength!==void 0&&(a.aoMapIntensity=r.occlusionTexture.strength)),r.emissiveFactor!==void 0&&o!==Ui){const p=r.emissiveFactor;a.emissive=new Be().setRGB(p[0],p[1],p[2],Kt)}return r.emissiveTexture!==void 0&&o!==Ui&&c.push(t.assignTexture(a,"emissiveMap",r.emissiveTexture,Mt)),Promise.all(c).then(function(){const p=new o(a);return r.name&&(p.name=r.name),Kn(p,r),t.associations.set(p,{materials:e}),r.extensions&&ji(i,p,r),p})}createUniqueName(e){const t=at.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){const t=this,n=this.extensions,i=this.primitiveCache;function r(a){return n[Je.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(a,t).then(function(l){return ph(l,a,t)})}const o=[];for(let a=0,l=e.length;a<l;a++){const c=e[a],u=cx(c),p=i[u];if(p)o.push(p.promise);else{let d;c.extensions&&c.extensions[Je.KHR_DRACO_MESH_COMPRESSION]?d=r(c):d=ph(new wt,c,t),i[u]={primitive:c,promise:d},o.push(d)}}return Promise.all(o)}loadMesh(e){const t=this,n=this.json,i=this.extensions,r=n.meshes[e],o=r.primitives,a=[];for(let l=0,c=o.length;l<c;l++){const u=o[l].material===void 0?rx(this.cache):this.getDependency("material",o[l].material);a.push(u)}return a.push(t.loadGeometries(o)),Promise.all(a).then(function(l){const c=l.slice(0,l.length-1),u=l[l.length-1],p=[];for(let h=0,m=u.length;h<m;h++){const _=u[h],g=o[h];let f;const v=c[h];if(g.mode===Rn.TRIANGLES||g.mode===Rn.TRIANGLE_STRIP||g.mode===Rn.TRIANGLE_FAN||g.mode===void 0)f=r.isSkinnedMesh===!0?new gp(_,v):new Et(_,v),f.isSkinnedMesh===!0&&f.normalizeSkinWeights(),g.mode===Rn.TRIANGLE_STRIP?f.geometry=uh(f.geometry,Oh):g.mode===Rn.TRIANGLE_FAN&&(f.geometry=uh(f.geometry,Fc));else if(g.mode===Rn.LINES)f=new Sp(_,v);else if(g.mode===Rn.LINE_STRIP)f=new pl(_,v);else if(g.mode===Rn.LINE_LOOP)f=new bp(_,v);else if(g.mode===Rn.POINTS)f=new Ep(_,v);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(f.geometry.morphAttributes).length>0&&ax(f,r),f.name=t.createUniqueName(r.name||"mesh_"+e),Kn(f,r),g.extensions&&ji(i,f,g),t.assignFinalMaterial(f),p.push(f)}for(let h=0,m=p.length;h<m;h++)t.associations.set(p[h],{meshes:e,primitives:h});if(p.length===1)return r.extensions&&ji(i,p[0],r),p[0];const d=new Pt;r.extensions&&ji(i,d,r),t.associations.set(d,{meshes:e});for(let h=0,m=p.length;h<m;h++)d.add(p[h]);return d})}loadCamera(e){let t;const n=this.json.cameras[e],i=n[n.type];if(!i){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new en(zd.radToDeg(i.yfov),i.aspectRatio||1,i.znear||1,i.zfar||2e6):n.type==="orthographic"&&(t=new $o(-i.xmag,i.xmag,i.ymag,-i.ymag,i.znear,i.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),Kn(t,n),Promise.resolve(t)}loadSkin(e){const t=this.json.skins[e],n=[];for(let i=0,r=t.joints.length;i<r;i++)n.push(this._loadNodeShallow(t.joints[i]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(i){const r=i.pop(),o=i,a=[],l=[];for(let c=0,u=o.length;c<u;c++){const p=o[c];if(p){a.push(p);const d=new ze;r!==null&&d.fromArray(r.array,c*16),l.push(d)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[c])}return new fl(a,l)})}loadAnimation(e){const t=this.json,n=this,i=t.animations[e],r=i.name?i.name:"animation_"+e,o=[],a=[],l=[],c=[],u=[];for(let p=0,d=i.channels.length;p<d;p++){const h=i.channels[p],m=i.samplers[h.sampler],_=h.target,g=_.node,f=i.parameters!==void 0?i.parameters[m.input]:m.input,v=i.parameters!==void 0?i.parameters[m.output]:m.output;_.node!==void 0&&(o.push(this.getDependency("node",g)),a.push(this.getDependency("accessor",f)),l.push(this.getDependency("accessor",v)),c.push(m),u.push(_))}return Promise.all([Promise.all(o),Promise.all(a),Promise.all(l),Promise.all(c),Promise.all(u)]).then(function(p){const d=p[0],h=p[1],m=p[2],_=p[3],g=p[4],f=[];for(let S=0,b=d.length;S<b;S++){const A=d[S],P=h[S],L=m[S],C=_[S],E=g[S];if(A===void 0)continue;A.updateMatrix&&A.updateMatrix();const M=n._createAnimationTracks(A,P,L,C,E);if(M)for(let w=0;w<M.length;w++)f.push(M[w])}const v=new Yp(r,void 0,f);return Kn(v,i),v})}createNodeMesh(e){const t=this.json,n=this,i=t.nodes[e];return i.mesh===void 0?null:n.getDependency("mesh",i.mesh).then(function(r){const o=n._getNodeRef(n.meshCache,i.mesh,r);return i.weights!==void 0&&o.traverse(function(a){if(a.isMesh)for(let l=0,c=i.weights.length;l<c;l++)a.morphTargetInfluences[l]=i.weights[l]}),o})}loadNode(e){const t=this.json,n=this,i=t.nodes[e],r=n._loadNodeShallow(e),o=[],a=i.children||[];for(let c=0,u=a.length;c<u;c++)o.push(n.getDependency("node",a[c]));const l=i.skin===void 0?Promise.resolve(null):n.getDependency("skin",i.skin);return Promise.all([r,Promise.all(o),l]).then(function(c){const u=c[0],p=c[1],d=c[2];d!==null&&u.traverse(function(h){h.isSkinnedMesh&&h.bind(d,ux)});for(let h=0,m=p.length;h<m;h++)u.add(p[h]);return u})}_loadNodeShallow(e){const t=this.json,n=this.extensions,i=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];const r=t.nodes[e],o=r.name?i.createUniqueName(r.name):"",a=[],l=i._invokeOne(function(c){return c.createNodeMesh&&c.createNodeMesh(e)});return l&&a.push(l),r.camera!==void 0&&a.push(i.getDependency("camera",r.camera).then(function(c){return i._getNodeRef(i.cameraCache,r.camera,c)})),i._invokeAll(function(c){return c.createNodeAttachment&&c.createNodeAttachment(e)}).forEach(function(c){a.push(c)}),this.nodeCache[e]=Promise.all(a).then(function(c){let u;if(r.isBone===!0?u=new $h:c.length>1?u=new Pt:c.length===1?u=c[0]:u=new ht,u!==c[0])for(let p=0,d=c.length;p<d;p++)u.add(c[p]);if(r.name&&(u.userData.name=r.name,u.name=o),Kn(u,r),r.extensions&&ji(n,u,r),r.matrix!==void 0){const p=new ze;p.fromArray(r.matrix),u.applyMatrix4(p)}else r.translation!==void 0&&u.position.fromArray(r.translation),r.rotation!==void 0&&u.quaternion.fromArray(r.rotation),r.scale!==void 0&&u.scale.fromArray(r.scale);if(!i.associations.has(u))i.associations.set(u,{});else if(r.mesh!==void 0&&i.meshCache.refs[r.mesh]>1){const p=i.associations.get(u);i.associations.set(u,{...p})}return i.associations.get(u).nodes=e,u}),this.nodeCache[e]}loadScene(e){const t=this.extensions,n=this.json.scenes[e],i=this,r=new Pt;n.name&&(r.name=i.createUniqueName(n.name)),Kn(r,n),n.extensions&&ji(t,r,n);const o=n.nodes||[],a=[];for(let l=0,c=o.length;l<c;l++)a.push(i.getDependency("node",o[l]));return Promise.all(a).then(function(l){for(let u=0,p=l.length;u<p;u++)r.add(l[u]);const c=u=>{const p=new Map;for(const[d,h]of i.associations)(d instanceof Gn||d instanceof Nt)&&p.set(d,h);return u.traverse(d=>{const h=i.associations.get(d);h!=null&&p.set(d,h)}),p};return i.associations=c(r),r})}_createAnimationTracks(e,t,n,i,r){const o=[],a=e.name?e.name:e.uuid,l=[];Ci[r.path]===Ci.weights?e.traverse(function(d){d.morphTargetInfluences&&l.push(d.name?d.name:d.uuid)}):l.push(a);let c;switch(Ci[r.path]){case Ci.weights:c=ks;break;case Ci.rotation:c=Vs;break;case Ci.translation:case Ci.scale:c=Hs;break;default:n.itemSize===1?c=ks:c=Hs;break}const u=i.interpolation!==void 0?sx[i.interpolation]:Pr,p=this._getArrayFromAccessor(n);for(let d=0,h=l.length;d<h;d++){const m=new c(l[d]+"."+Ci[r.path],t.array,p,u);i.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(m),o.push(m)}return o}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){const n=Kc(t.constructor),i=new Float32Array(t.length);for(let r=0,o=t.length;r<o;r++)i[r]=t[r]*n;t=i}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){const i=this instanceof Vs?ix:Sf;return new i(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}}function fx(s,e,t){const n=e.attributes,i=new Mi;if(n.POSITION!==void 0){const a=t.json.accessors[n.POSITION],l=a.min,c=a.max;if(l!==void 0&&c!==void 0){if(i.set(new G(l[0],l[1],l[2]),new G(c[0],c[1],c[2])),a.normalized){const u=Kc(Ds[a.componentType]);i.min.multiplyScalar(u),i.max.multiplyScalar(u)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;const r=e.targets;if(r!==void 0){const a=new G,l=new G;for(let c=0,u=r.length;c<u;c++){const p=r[c];if(p.POSITION!==void 0){const d=t.json.accessors[p.POSITION],h=d.min,m=d.max;if(h!==void 0&&m!==void 0){if(l.setX(Math.max(Math.abs(h[0]),Math.abs(m[0]))),l.setY(Math.max(Math.abs(h[1]),Math.abs(m[1]))),l.setZ(Math.max(Math.abs(h[2]),Math.abs(m[2]))),d.normalized){const _=Kc(Ds[d.componentType]);l.multiplyScalar(_)}a.max(l)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}i.expandByVector(a)}s.boundingBox=i;const o=new ni;i.getCenter(o.center),o.radius=i.min.distanceTo(i.max)/2,s.boundingSphere=o}function ph(s,e,t){const n=e.attributes,i=[];function r(o,a){return t.getDependency("accessor",o).then(function(l){s.setAttribute(a,l)})}for(const o in n){const a=Yc[o]||o.toLowerCase();a in s.attributes||i.push(r(n[o],a))}if(e.indices!==void 0&&!s.index){const o=t.getDependency("accessor",e.indices).then(function(a){s.setIndex(a)});i.push(o)}return et.workingColorSpace!==Kt&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${et.workingColorSpace}" not supported.`),Kn(s,e),fx(s,e,t),Promise.all(i).then(function(){return e.targets!==void 0?ox(s,e.targets,t):s})}const{abs:mh,max:dx}=Math,px=`
uniform sampler2D mud, earthN, leaves, leavesN, gravel, gravelN, rock, rockN, relief;
varying vec3 soilGI;
varying vec4 bed;
varying vec3 ws;
uniform vec4 vehicle,storm;
uniform vec2 heading;
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
}
vec2 ring(vec2 p){
 vec2 cell=floor(p),b=fract(p);
 float n=hash(cell);
 vec2 q=b-vec2(.27+n*.42,.3+hash(cell+1.)*.4);
 float t=fract(n*7.+storm.x*2.08);
 float r=length(q)-t*.4;
 return q*sin(r*105.)*exp(-r*r*790.)*(1.-t)*3.;
}
`;function mx(s,e){const t=new Ut({roughness:.62});return t.onBeforeCompile=n=>{Object.assign(n.uniforms,s,e),n.vertexShader=`attribute vec4 track; attribute vec3 bounce;
  varying vec4 bed;varying vec3 soilGI,ws;
  `+n.vertexShader.replace("#include <begin_vertex>",`
   #include <begin_vertex>
   bed=track; soilGI=bounce;ws=position;
  `),n.fragmentShader=px+n.fragmentShader.replace("#include <map_fragment>",`
  if(abs(bed.x)>12.&&smoothstep(14.,30.,abs(bed.x))>hash(floor(gl_FragCoord.xy)))discard;
  vec2 p=ws.xz;
  vec2 uvA=p*.27;
  vec4 erode=texture2D(relief,p*.126);
  vec4 grit=texture2D(relief,p*1.34);
  vec2 duv=vec2(bed.x,bed.y)*vec2(.82,.31);
  vec2 rutUV=duv+vec2(.097,.01)*(erode.r-.5);
  float rutted=bed.w;
  float edge=smoothstep(-.68,.44,bed.z+(erode.g-.52)*1.97+(grit.r-.5)*.65);
  float bank=smoothstep(1.5,5.,bed.z+2.*(erode.b-.5)+4.*(1.-vNormal.y));
  float stones=clamp((erode.r-.47)*1.85+(grit.a-.45)*.53+.12,0.,.82)*(1.-rutted);
  vec2 sideUV=mix(uvA,vec2(bed.y,ws.y+bed.x*.24)*.228,smoothstep(.3,1.5,bed.z));
  vec4 mn=texture2D(earthN,rutUV);
  vec4 gn=texture2D(gravelN,p*.7);
  vec4 ln=texture2D(leavesN,uvA*1.54);
  vec4 sn=texture2D(rockN,sideUV);
  vec3 a=mix(texture2D(mud,rutUV).rgb*vec3(.88,.60,.411),texture2D(gravel,p*.70).rgb*vec3(.52,.40,.29),stones);
  vec3 b=mix(texture2D(leaves,uvA*1.54).rgb*vec3(.34,.46,.25),texture2D(rock,sideUV).rgb*vec3(.19,.27,.195),bank);
  vec3 surface=mix(mix(mn.rgb,gn.rgb,stones),mix(ln.rgb,sn.rgb,bank),edge);
  float water=smoothstep(.001,.024,bedDepth+(grit.r+mn.z-1.2)*.032);
  vec2 rip=vec2(0.);
  if(water>.01)rip=(ring(p*2.5)+ring(p*4.1+21.))*.14;
  float wash=texture2D(relief,duv*vec2(3.,1.6)+storm.x*vec2(0.,.21)).b;
  vec2 perturb=mix((surface.xy-.5)*1.22+.11*(grit.xy-.5),vec2(.01*(wash-.5))+rip,water);
  float tire=abs(abs(bed.x-.24*sin(.084*bed.y)-.13*cos(.217*bed.y))-1.04);
  float groove=1.-smoothstep(.11,.42,tire+.124*(grit.r-.45));
  float tread=.5+.5*cos((bed.y+abs(bed.x)*.62+grit.r*.086)*38.);
  a*=1.-groove*(.16+.33*pow(tread,4.));
  float ao=clamp((.49+erode.g*.81)*(1.-rutted*.48),.38,1.2);
  diffuseColor.rgb=mix(mix(a,b,edge)*ao,vec3(.023,.016,.009),water);
  vec2 fromCar=p-vehicle.xz;
  vec2 rel=vec2(dot(fromCar,vec2(-heading.y,heading.x)),dot(fromCar,heading));
  vec2 closest=abs(rel)-vec2(.90,1.35);
  float grounded=1.-smoothstep(.35,1.5,vehicle.y-ws.y);
  float shadow=(min(.91,.96*exp(-dot(rel*vec2(.63,.41),rel*vec2(.63,.41)))+.56*exp(-dot(closest*vec2(2.8,1.8),closest*vec2(2.8,1.8)))))*grounded;
  float beam=step(0.,vehicle.w)*smoothstep(1.85,4.2,rel.y)*exp(-length(vec2(max(0.,abs(rel.x)-.83)*3.5,rel.y-5.))*0.142);
  float aim=1.-smoothstep(.24,.62,abs(rel.x)/(abs(rel.y)+.01));
  float rear=step(0.,vehicle.w)*exp(-abs(abs(rel.x)-.78)*4.-abs(rel.y+2.63)*1.18);
  `).replace("#include <roughnessmap_fragment>","float roughnessFactor=mix(clamp(surface.z*.88-.14+edge*.19-.075*rutted,.22,.84),.074,water);").replace("#include <normal_fragment_maps>",`
  vec3 tx=normalize(cross(vec3(0.,0.,1.),normal));
  normal=normalize(normal+tx*perturb.x+cross(normal,tx)*perturb.y);
  `).replace("#include <opaque_fragment>",`
   outgoingLight=totalDiffuse*mix(.66,.32,edge)+totalSpecular*mix(.26,.075,edge)*(.86-.37*water);
   outgoingLight*=.65+.55*erode.r;
   outgoingLight+=diffuseColor.rgb*(soilGI*(.7+storm.z)+beam*aim*vec3(4.4,4.21,3.3));
   outgoingLight+=beam*aim*vec3(.145,.118,.083)*(.23+water)+vec3(1.,.024,.002)*rear*(.17+vehicle.w*.53);
   outgoingLight*=1.-shadow;
   float mirror=mix(.01+.092*rutted,.85,water)*(1.-edge)*(1.-shadow);
   gl_FragColor=vec4(mix(outgoingLight,fogColor,smoothstep(12.,27.,abs(bed.x))),1.-mirror);
  `),n.vertexShader=`attribute float puddle;varying float bedDepth;
`+n.vertexShader.replace("bed=track;","bed=track;bedDepth=puddle;"),n.fragmentShader=`varying float bedDepth;
`+n.fragmentShader},t}async function gx(s,e,t){const n=["earth","earth-n","litter","litter-n","gravel","gravel-n","stone","stone-n","relief"],i=new kr,r={};await Promise.all(n.map(async(_,g)=>{const f=await i.loadAsync("./terrain/"+_+(g===8?".png":".jpg"));f.wrapS=f.wrapT=_n,f.anisotropy=g===8?2:4,g%2===0&&g<8&&(f.colorSpace=Mt),r[["mud","earthN","leaves","leavesN","gravel","gravelN","rock","rockN","relief"][g]]={value:f}}));const o=mx(r,t),a=[],l=(await new Iv().loadAsync("./terrain/boulders.glb")).scene.children,c=l[0].material;c.color.setRGB(.31,.43,.342),c.roughness=.6;const u=new Ut({color:12035977,roughness:.58}),p=new xl(1,0),d=Ks(40043),h=[0];for(let _=1;_<=23;_++)h.push(_*.24);h.push(5.9,6.4,7,8,9.5,11,14,18,23,30,40,55),h.unshift(...h.slice(1).reverse().map(_=>-_));const m=h.length;for(let _=-40;_<Se.length+75;_+=40){const g=new Pt,f=[],v=[],S=[],b=[],A=[];for(let M=0;M<=120;M++){const w=_+M/3;Se.base(w);const O=Math.min(1,Math.abs(Se.base(w+5).a-Se.base(w-5).a)*3);for(let I=0;I<m;I++){let R=h[I];Math.abs(R)>18&&(R*=1-.63*O*nt(Math.abs(R),18,55));let U=Se.at(w,R);w===330&&(U=Se.at(w+.001,R)),w===256&&(U.y=Se.at(w-.001,R).y),f.push(U.x,U.y+U.depth,U.z),v.push(R,w,mh(R)-U.w,U.rut),b.push(U.depth),e.gi(w,R).toArray(S,S.length);const T=M*m+I;M&&I&&!Se.spans.some(([D,N])=>w>D&&w<=N)&&A.push(T-m-1,T-m,T-1,T-1,T-m,T)}}const P=new wt;for(const[M,w,O]of[["position",f,3],["track",v,4],["bounce",S,3],["puddle",b,1]])P.setAttribute(M,new tt(w,O));P.setIndex(A),P.computeVertexNormals();const L=new Et(P,o);L.receiveShadow=!0,g.add(L);const C=[[],[],[]],E=new ht;for(let M=0;M<670;M++){const w=_+40*d(),O=Se.base(w);if(O.bridge||w>251&&w<335)continue;const I=M<24?0:M<72?1:2,R=d()>.5?1:-1,U=R*O.open;let T=I===0?.68+2.1*d()+(U<-.4?2.7*d():0):I===1?.11+d()*.39:.014+.102*d()**2;const D=R*(I===0?O.w+.82+T*(1.32+1.04*d())+d()*4:I===1?O.w-.14+d()*2.8:.43+5.3*d()),N=Se.at(w,D);U>.6&&I===0||N.depth>.02||I===1&&U<-.4||(I===2&&mh(D)<O.w-.4&&(T*=.61),E.position.set(N.x,N.y-T*(I===0?.33:.16),N.z),E.scale.set(T,T*(I===0?.79+.63*d()+dx(0,-U)*1.9:.24+.52*d()),T*(.5+d()*.69)),E.rotation.set(d()*.35,d()*6.28,d()*.26),E.updateMatrix(),C[I].push(E.matrix.clone()))}for(const[M,w]of[[256,-1],[330,1]])if(_<=M&&M<_+40)for(let O=-10;O<=10;O++){const I=O*2.25,R=Se.at(M+w*1.26,I),U=1.6+d()*1.7;E.rotation.set(.04,d()*6.28,.06),E.scale.set(U,Math.max(4,R.y-Se.base(M).y+17),U*1.45),E.position.set(R.x,R.y-E.scale.y*.77+(Math.abs(O)>2?1.9*d():-.69),R.z),E.updateMatrix(),C[0].push(E.matrix.clone())}if(_===320)for(let M=0;M<42;M++){const w=-6-d()*39,O=330+d()*23,I=Se.at(O,w),R=4.2+2.3*d();E.scale.set(R,R*(.87+d()),R),E.position.set(I.x,Math.max(Se.base(330).y-13,I.y-.39*R),I.z),E.rotation.set(d()*.34,d()*6.28,d()*.18),E.updateMatrix(),w<-12&&C[0].push(E.matrix.clone())}for(let M=0;M<3;M++){if(!C[M].length)continue;const w=new Ko(M===0?l[2].geometry:p,M===0?c:u,C[M].length);C[M].forEach((O,I)=>{w.setMatrixAt(I,O),M&&w.setColorAt(I,new Be().setScalar(.048+d()*.23))}),w.receiveShadow=!0,w.castShadow=M===0,g.add(w)}a.push({start:_,group:g}),s.add(g)}return _=>{for(let{start:g,group:f}of a)f.visible=g+40>_-18&&g<_+159}}function _x(s,e){const t=(E=!1)=>new ki(8,8,{type:Vn,depthBuffer:E}),n=t(!0),i=t(),r=t(),o=[t(),t()],a=new ze,l=new ze,c=new ze,u=new ze;let p=0,d=!1;const h=[[0,-.1667],[-.25,.1667],[.25,-.3889],[-.375,-.0556],[.125,.2778],[-.125,-.2778],[.375,.0556],[-.4375,.3889]];n.depthTexture=new gl(8,8,zi);const m=new $o(-1,1,1,-1,0,1),_=new Et(new Ws(2,2));_.frustumCulled=!1;let g=0;const f={spray:{value:0},eyeToCar:{value:new ze},hist:{value:null},lastClip:{value:new ze},invCar:{value:new ze},oldCar:{value:new ze},useHistory:{value:0},worldFromView:{value:new ze},mistColor:{value:new Be},volume:{value:null},src:{value:n.texture},depthMap:{value:n.depthTexture},bloom:{value:r.texture},small:{value:i.texture},pixel:{value:new Pe},optics:{value:new Ze},lens:{value:new Ze},upDir:{value:new G},time:{value:0}};function v(E,M=!1){return new ln({uniforms:f,toneMapped:M,depthWrite:!1,depthTest:!1,vertexShader:`varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`varying vec2 uv0;
   uniform sampler2D src,small,bloom,depthMap;
   uniform vec2 pixel;uniform vec4 optics,lens;
   uniform vec3 upDir;
   uniform float time;
   #define tau 6.2831853
   `+E})}const S=v(`
 uniform mat4 lastClip,invCar,oldCar;
 uniform float useHistory;
 uniform sampler2D hist;
 void main(){
   vec4 cur=texture2D(src,uv0);
   vec4 clip=vec4(uv0*2.-1.,texture2D(depthMap,uv0).x*2.-1.,1.);
   vec4 car=invCar*clip;
   vec3 local=car.xyz/car.w;
   bool body=abs(local.x)<1.21&&abs(local.z)<2.34&&local.y>.06&&local.y<2.05;
   vec4 old=body?oldCar*car:lastClip*clip;
   vec2 uv=.5+old.xy/old.w*.5;
   vec3 hi=cur.rgb,lo=cur.rgb;
   vec3 sum=cur.rgb;
   for(int i=0;i<4;i++){
    vec2 v=vec2(i<2?float(2*i-1):0.,i>=2?float(2*i-5):0.);
    vec3 p=texture2D(src,uv0+pixel*v).rgb;
    hi=max(hi,p);lo=min(lo,p);sum+=p;
   }
   vec4 h=texture2D(hist,uv);
   vec3 past=clamp(h.rgb,lo,hi);
   float delta=length(past-cur.rgb)/(length(cur.rgb)+.11);
   float weight=useHistory*(body?.76:.68)*(1.-.57*smoothstep(.43,1.7,delta));
   if(old.w<=0.||any(greaterThan(abs(uv-.5),vec2(.5))))weight=0.;
   vec3 resolved=mix(cur.rgb,past,weight);
   gl_FragColor=vec4(max(vec3(0.),resolved+.052*(cur.rgb-sum*.2)),cur.a);
 }`),b=v(`
 void main(){
   vec3 sum=vec3(0.);
   for(int i=0;i<9;i++){
    vec2 dp=vec2(i%3-1,i/3-1)*pixel*1.6;
    vec3 color=texture2D(src,uv0+dp).rgb;
    sum+=min(vec3(8.),color)*smoothstep(.42,1.5,max(max(color.r,color.g),color.b));
   }
   gl_FragColor=vec4(sum/9.,1.);
 }`),A=v(`
 void main(){
   vec3 sum=vec3(0.);
   for(int i=0;i<16;i++){
    float a=float(i)*2.39996;
    sum+=texture2D(small,uv0+pixel*sqrt(float(i))*vec2(cos(a),sin(a))*5.5).rgb;
   }
   gl_FragColor=vec4(sum*.0625,1.);
 }`),P=v(`
 uniform mat4 worldFromView,eyeToCar;uniform vec3 mistColor;uniform float spray;
 uniform highp sampler3D volume;
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 float depth(vec2 p){return optics.x/(optics.y+texture2D(depthMap,p).x*(optics.z-optics.y));}
 vec3 positionAt(vec2 uv){return vec3((uv*2.-1.)*lens.xy,-1.)*depth(uv);}
 vec3 reflectWet(vec3 pos,vec2 uv,float amount){
  float jitter=hash(floor(uv*535.));
  vec3 normal=normalize(upDir+vec3(.027*sin(uv.y*297.+time)+.011*(jitter-.5),0.,.012*sin(uv.y*1011.+uv.x*370.+time)));
  vec3 dir=reflect(normalize(pos),normal);
  vec3 p=pos;
  vec2 q=uv;
  float confidence=0.,dz=0.;
  float stepLen=.17+.013*jitter;
  for(int i=0;i<14;i++){
    p+=dir*stepLen;stepLen*=1.47;
    q=.5+.5*p.xy/(-p.z*lens.xy);
    if(q.y>1.||q.x>1.||q.x<0.)break;
    dz=-p.z-depth(q);
    if(dz>.013){
     if(dz<stepLen*1.65+.3)confidence=1.;
     break;
    }
  }
  float fresnel=pow(1.-clamp(-dot(normalize(pos),normal),0.,1.),3.);
  vec3 env=texture2D(src,clamp(q,.001,.998)).rgb;
  env=mix(vec3(.202,.274,.32),min(env,vec3(.92,1.42,1.68)),.46+.54*confidence);
  env.r=min(env.r,env.g*2.+.27);
  return env*(.23+fresnel*.68)*amount;
 }
 void main(){
  vec2 uv=uv0;
  float droplet=0.;
  if(spray>.01){
   vec2 grid=vec2(32.,18.);
   vec2 q=uv*grid-vec2(.0,-time*.76);
   vec2 id=floor(q),a=fract(q)-.5;
   float seed=hash(id);
   a+=.19*vec2(sin(seed*63.),cos(seed*18.));
   a.y*=.78;
   float rad=dot(a,a);
   droplet=(1.-smoothstep(.001,.058*seed,rad))*smoothstep(.84,.99,seed)*spray*smoothstep(.093,.45,length(uv-.5));
   uv+=droplet*.041*a;
  }
  vec3 p=positionAt(uv);
  vec4 center=texture2D(src,uv);
  vec3 c=center.rgb;
  float z=-p.z,random=hash(gl_FragCoord.xy);
  vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  if(z<39.){
    float occ=0.;
    vec3 bounce=vec3(0.);
    for(int i=0;i<7;i++){
     float a=float(i)*2.39996+random*tau;
     vec2 u=uv+min(.053,.24/z)*(.17+float(i)*.13)*vec2(cos(a)*lens.y/lens.x,sin(a));
     vec3 d=positionAt(u)-p; float len=length(d);
     float weight=max(0.,dot(n,d)/max(.001,len)-.11)*(1.-smoothstep(.03,.85,len));
     occ+=weight;
     bounce+=min(vec3(1.),texture2D(src,u).rgb)*weight;
    }
    c=c*max(.48,1.-occ*.188)+c*bounce*.082;
  }
  if(center.a<.993&&z<60.)c+=reflectWet(p,uv,1.-center.a);
  vec2 outward=uv-vec2(.5,.54);
  float d=dot(outward,outward);
  vec2 movement=outward*(.003+smoothstep(.009,.32,d)*.048)*optics.w*min(1.,9./z);
  if(optics.w>.15&&d>.035){
   vec3 sum=c;
   for(int i=1;i<5;i++){
    vec2 r=uv+movement*(float(i)+random-2.5)*.25;
    float blend=clamp(abs(depth(r)-z)/max(.1,z*.31),0.,1.);
    sum+=mix(texture2D(src,r).rgb,c,blend);
   }
   c=mix(c,sum*.2,smoothstep(.04,.29,d));
  }
  // Integrate slowly advecting pockets of mist through the view frustum.
  if(z>6.){
    float path=min(56.,z);
    vec3 eye=worldFromView[3].xyz, ray=mat3(worldFromView)*(p/z);
    vec3 wind=vec3(time*-.84,time*.035,-time*.27);
    float fog=0.,shaft=0.;
    vec3 localEye=eyeToCar[3].xyz,localDir=mat3(eyeToCar)*p/z;
    for(int k=0;k<7;k++){
      float l=(float(k)+random)*path/7.;
      vec3 q=eye+ray*l;
      vec3 rel=localEye+localDir*l;
      float run=-rel.z-2.2;
      float width=clamp(run*.238,.22,3.);
      vec2 dL=vec2(max(0.,abs(rel.x)-.72),(rel.y-1.23+run*.11)*1.45)/width;
      shaft+=smoothstep(.15,1.3,run)*(1.-smoothstep(4.,16.,run))*max(0.,1.-dot(dL,dL));
      float density=texture(volume,(q+wind)*vec3(.012,.031,.012)).r;
      density+=.22*texture(volume,(q+wind)*.038).r;
      fog+=max(0.,density-.617)*smoothstep(-7.,-.6,q.y-eye.y);
    }
    c=mix(c,mistColor*1.21,min(.48,.006*fog*(path-6.)));
    c+=vec3(.0025,.0023,.0019)*shaft*path/7.;
  }
  c+=texture2D(bloom,uv).rgb*.286+texture2D(small,uv).rgb*.062;
  c=mix(c,texture2D(small,uv).rgb*.1+vec3(.115,.13,.14),droplet*.44);
  c*=1.075-.57*d;
  c=max(vec3(0.),c*vec3(.99,1.019,1.015));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=(gl_FragColor.rgb-.42)*1.055+.42+vec3(.009,.016,.02)+.014*(random-.5);
 }`,!0);function L(E,M){_.material=E,s.setRenderTarget(M),s.render(_,m)}const C=new Vh(vx(),48,48,48);return C.format=qo,C.wrapS=C.wrapT=C.wrapR=_n,C.minFilter=C.magFilter=Rt,C.needsUpdate=!0,f.volume.value=C,{reset(){d=!1,g=0},resize(E,M){for(const w of o)w.setSize(E,M);d=!1,n.setSize(E,M),i.setSize(Math.ceil(E/4),Math.ceil(M/4)),r.setSize(Math.ceil(E/6),Math.ceil(M/6)),f.pixel.value.set(1/E,1/M)},render(E,M,w,O,I){s.info.reset();const R=h[p%8];e.projectionMatrix.elements[8]=R[0]*2/n.width,e.projectionMatrix.elements[9]=R[1]*2/n.height,e.projectionMatrixInverse.copy(e.projectionMatrix).invert(),f.src.value=n.texture,s.setRenderTarget(n),s.render(E,e);const U=Math.tan(e.fov*Math.PI/360);f.upDir.value.set(0,1,0).transformDirection(e.matrixWorldInverse),f.lens.value.set(U*e.aspect,U,0,0),f.optics.value.set(e.near*e.far,e.far,e.near,Math.min(1,M/38)),f.time.value=w,a.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),u.copy(a).invert(),f.worldFromView.value.copy(e.matrixWorld),f.eyeToCar.value.copy(O.matrixWorld).invert().multiply(e.matrixWorld),g*=Math.exp(-I.dt*1.25);for(const D of I.wheels)D.contact&&(g=Math.max(g,Math.min(1,(D.depth-.03)*M*.38)));f.spray.value=g,f.mistColor.value.copy(E.fog.color),f.lastClip.value.multiplyMatrices(l,u),f.invCar.value.copy(O.matrixWorld).invert().multiply(u),f.oldCar.value.multiplyMatrices(l,c),f.useHistory.value=d?1:0;const T=o[p%2];f.hist.value=o[1-p%2].texture,L(S,T),f.src.value=T.texture,l.copy(a),c.copy(O.matrixWorld),d=!0,p++,L(b,i),L(A,r),L(P,null)},rt:n}}function vx(){let s=1897;const e=new Uint8Array(48**3),t=[4,8,16].map(n=>[n,Float32Array.from({length:n**3},()=>(s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)]);for(let n=0;n<e.length;n++){let i=0,r=.576;for(const[o,a]of t){const l=n%48*o/48,c=Math.floor(n/48)%48*o/48,u=Math.floor(n/2304)*o/48;for(let p=0;p<8;p++){const d=p&1,h=p>>1&1,m=p>>2,_=(Math.floor(l)+d)%o+(Math.floor(c)+h)%o*o+(Math.floor(u)+m)%o*o*o;i+=r*a[_]*(d?l%1:1-l%1)*(h?c%1:1-c%1)*(m?u%1:1-u%1)}r*=.5}e[n]=Math.min(255,Math.round(255*i))}return e}const rr=new G;function Sn(s,e,t,n,i,r){const o=2*Math.PI*i/4,a=Math.max(r-2*i,0),l=Math.PI/4;rr.copy(e),rr[n]=0,rr.normalize();const c=.5*o/(o+a),u=1-rr.angleTo(s)/l;return Math.sign(rr[t])===1?u*c:a/(o+a)+c+c*(1-u)}class Ll extends Ln{constructor(e=1,t=1,n=1,i=2,r=.1){const o=i*2+1;if(r=Math.min(e/2,t/2,n/2,r),super(1,1,1,o,o,o),this.type="RoundedBoxGeometry",this.parameters={width:e,height:t,depth:n,segments:i,radius:r},o===1)return;const a=this.toNonIndexed();this.index=null,this.attributes.position=a.attributes.position,this.attributes.normal=a.attributes.normal,this.attributes.uv=a.attributes.uv;const l=new G,c=new G,u=new G(e,t,n).divideScalar(2).subScalar(r),p=this.attributes.position.array,d=this.attributes.normal.array,h=this.attributes.uv.array,m=p.length/6,_=new G,g=.5/o;for(let f=0,v=0;f<p.length;f+=3,v+=2)switch(l.fromArray(p,f),c.copy(l),c.x-=Math.sign(c.x)*g,c.y-=Math.sign(c.y)*g,c.z-=Math.sign(c.z)*g,c.normalize(),p[f+0]=u.x*Math.sign(l.x)+c.x*r,p[f+1]=u.y*Math.sign(l.y)+c.y*r,p[f+2]=u.z*Math.sign(l.z)+c.z*r,d[f+0]=c.x,d[f+1]=c.y,d[f+2]=c.z,Math.floor(f/m)){case 0:_.set(1,0,0),h[v+0]=Sn(_,c,"z","y",r,n),h[v+1]=1-Sn(_,c,"y","z",r,t);break;case 1:_.set(-1,0,0),h[v+0]=1-Sn(_,c,"z","y",r,n),h[v+1]=1-Sn(_,c,"y","z",r,t);break;case 2:_.set(0,1,0),h[v+0]=1-Sn(_,c,"x","z",r,e),h[v+1]=Sn(_,c,"z","x",r,n);break;case 3:_.set(0,-1,0),h[v+0]=1-Sn(_,c,"x","z",r,e),h[v+1]=1-Sn(_,c,"z","x",r,n);break;case 4:_.set(0,0,1),h[v+0]=1-Sn(_,c,"x","y",r,e),h[v+1]=1-Sn(_,c,"y","x",r,t);break;case 5:_.set(0,0,-1),h[v+0]=Sn(_,c,"x","y",r,e),h[v+1]=1-Sn(_,c,"y","x",r,t);break}}static fromJSON(e){return new Ll(e.width,e.height,e.depth,e.segments,e.radius)}}const At=Math.PI,{sin:It,cos:bn,abs:$i,sqrt:xx,exp:gh}=Math,le=(s,e,t)=>new G(s,e,t),bs=(s,e)=>s.clone().add(e),qt=(s,e,t)=>s+(e-s)*t,_i=(s,e,t)=>s.clone().lerp(e,t),Ht=[-1,1],bf=le(0,1,0),yx=le(1,0,0),Dt=(s,e=.36,t=.2,n={})=>new Ut({color:s,roughness:e,metalness:t,...n,side:_t}),Mo=(s,e)=>Dt(s,.19,.04,{emissive:s,emissiveIntensity:e});function Ef(s,e,t,n=!1){const i=document.createElement("canvas");i.width=s,i.height=e,t(i.getContext("2d"),s,e);const r=new ml(i);return r.anisotropy=4,r.colorSpace=n?pi:Mt,r}function Es(s,e,t){return Dt(16777215,.39,.11,{map:Ef(s,e,t),alphaTest:.37,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1})}function Pi(s,e,t,n,i,r,o){s.font="italic 1000 "+i+"px Arial, sans-serif",s.textAlign="center",s.textBaseline="middle",s.fillStyle=r,s.fillText(e,t,n,o)}function _h(s,e,t,n,i){s.fillStyle=i;for(let r=0;r<3;r++){let o=e+n*(r*.34-.35),a=t+n*(1-r)*.15;s.beginPath(),s.moveTo(o-n*.22,a+n*.32),s.lineTo(o+n*.04,a-n*.32),s.lineTo(o+n*.28,a-n*.32),s.lineTo(o+.02*n,a+n*.32),s.fill()}}function or(s){const e=new Map;function t(p,d){return e.has(d)||e.set(d,[]),p.index&&(p=p.toNonIndexed()),e.get(d).push(p),p}function n(p,d,h,m,_=!1,g=!1){const f=new Ws(1,1,d,h),{position:v,uv:S}=f.attributes;for(let b=0;b<=h;b++)for(let A=0;A<=d;A++){let P=A/d,L=b/h,C=b*(d+1)+A,E=m(P,L);v.setXYZ(C,E.x,E.y,E.z),S.setXY(C,_?1-P:P,g?1-L:L)}return f.computeVertexNormals(),t(f,p)}function i(p,d,h,m,_){return n(p,1,1,(g,f)=>_i(_i(d,h,g),_i(m,_,g),f))}function r(p,d,h,m,_,g,f,v=0,S=0,b=0,A=0){let P=v?new Ll(_,g,f,1,v):new Ln(_,g,f);return t(P.rotateX(S).rotateY(b).rotateZ(A).translate(d,h,m),p)}function o(p,d,h,m,_=8,g=m){const f=new _l(g,m,d.distanceTo(h),_);return f.applyQuaternion(new Dn().setFromUnitVectors(bf,h.clone().sub(d).normalize())),t(f.translate(..._i(d,h,.5).toArray()),p)}function a(p,d,h,m=6,_=d.length*2){return t(new jo(new Ml(d),_,h,m,!1),p)}function l(p,d,h,m,_=yx,g=40){const f=new bl(h,m,8,g);return f.applyQuaternion(new Dn().setFromUnitVectors(le(0,0,1),_)),t(f.translate(...d.toArray()),p)}function c(p,d){const h=[];for(const m of d){for(const _ of e.get(m)||[]){const g=_.attributes.position.count,f=new Ft(new Float32Array(g*3),3);for(let v=0;v<g;v++)f.setXYZ(v,m.color.r,m.color.g,m.color.b);_.setAttribute("color",f),h.push(_)}e.delete(m)}h.length&&e.set(p,h)}function u(){for(const[p,d]of e){let h=Lv(d),m=new Et(h,p);m.castShadow=m.receiveShadow=!0,s.add(m);for(const _ of d)_.dispose()}e.clear()}return{part:t,patch:n,plate:i,box:r,pipe:o,tube:a,ring:l,commit:u,tint:c}}function Mx(){let s=781324;function e(){return s=Math.imul(1664525,s)+1013904223>>>0,s/4294967296}const t=Ef(768,768,(o,a,l)=>{o.fillStyle="black",o.fillRect(0,0,a,l);const c=o.getImageData(0,0,a,l);for(let u=2;u<c.data.length;u+=4)c.data[u]=e()*250;o.putImageData(c,0,0),o.globalCompositeOperation="lighter";for(let u=0;u<420;u++){const p=e()*a,d=e()*l,h=.8+e()**3*11;for(let m=0;m<34;m++){const _=e()**2,g=h*(1-_)*e()+.23;o.fillStyle="rgba(255,0,0,"+(.04+.75*e())+")",o.beginPath(),o.ellipse(p+(e()-.5)*h*_*9,d+(e()-.5)*h*_*16,g*.8,g*1.12,e()*.38,0,At*2),o.fill()}}for(let u=0;u<5500;u++){const p=e()*a,d=e()*l,h=1+e()**4*3.3,m=o.createRadialGradient(p,d,0,p,d,h);m.addColorStop(0,"#00ff00"),m.addColorStop(.72,"#008800"),m.addColorStop(1,"#000000"),o.fillStyle=m,o.fillRect(p-h,d-h,2*h,2*h)}},!0);t.wrapS=t.wrapT=_n;const n={value:.03},i={value:new Pe(0,0)};function r(...o){for(const a of o)a.onBeforeCompile=l=>{l.uniforms.roadMud=n,l.uniforms.filmWeather=i,l.uniforms.filmMap={value:t},l.vertexShader=`varying vec3 filmP;
`+l.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 filmP=position;`),l.fragmentShader=`uniform float roadMud; uniform vec2 filmWeather; uniform sampler2D filmMap; varying vec3 filmP;
`+l.fragmentShader.replace("#include <color_fragment>",`
          #include <color_fragment>
          vec2 filmUV=vec2(filmP.x+filmP.z*.67,filmP.y-abs(filmP.z)*.91);
          vec3 beads=texture2D(filmMap,filmUV*1.1).rgb;
          vec3 stains=texture2D(filmMap,filmUV*.36).rgb;
          vec3 speck=texture2D(filmMap,filmUV*.173+filmP.z*.17).rgb;
          float creep=filmWeather.x*.014+filmP.x*.007+filmWeather.y*.007;
          float beadsH=.72*beads.g+.51*texture2D(filmMap,filmUV*vec2(1.52,.92)+vec2(.23,creep)).g;
          float coatWeight=clamp(roadMud * (1.61-filmP.y*.90)+.08,0.,1.);
          float mudMix=clamp(coatWeight*(.24+stains.r*.8+speck.r*.43+beads.r*1.26+beads.b*.22),0.,1.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.106,.054,.024)*(.45+.82*beads.b),mudMix);
        `).replace("#include <roughnessmap_fragment>",`
          #include <roughnessmap_fragment>
          roughnessFactor=mix(roughnessFactor,.54,mudMix);
          roughnessFactor*=1.-.61*beadsH;
        `).replace("#include <normal_fragment_maps>",`
          #include <normal_fragment_maps>
          normal=normalize(normal+vec3(dFdx(beadsH),dFdy(beadsH),0.)*.52*(1.-mudMix));
        `)}}return{coat:r,dirt:n,weather:i}}function Sx(){const s=new Pt,e=new Pt,t=[],n=[],i=[];s.name="Kestrel 07 AWD",s.add(e);const{patch:r,plate:o,box:a,pipe:l,tube:c,ring:u,commit:p}=or(e),d=Dt(16757255,.223,.22),h=Dt(2500914,.35,.35),m=Dt(922134,.51,.13),_=Dt(526861,.59,.11),g=Dt(10265259,.26,.83),f=Dt(5396578,.32,.77),v=Dt(15789539,.31,.25),S=Dt(15871251,.31,.35),b=Dt(15170820,.29,.37),A=Dt(1516587,.125,.33,{transparent:!0,opacity:.78,envMapIntensity:1.46});A.forceSinglePass=!0;const P=Dt(2368547,.64,.025),L=Dt(3157547,.62,.04),C=Dt(8350546,.29,.77),E=Mo(16715792,4),M=Mo(16717318,3.5),w=Mo(16732672,2.6),O=Mo(16773066,4),I=Dt(5378070,.16,.39),R=Dt(16777215,.331,.72,{vertexColors:!0}),U=Dt(16777215,.611,.028,{vertexColors:!0}),T=Dt(16777215,.321,.46,{vertexColors:!0}),{coat:D,dirt:N,weather:V}=Mx();D(d,h,m,A,b,v,f,U,R);const k=Es(512,448,(y,x,F)=>{y.fillStyle="#f3f2ec",y.fillRect(0,0,x,F),y.fillStyle="#10141a",y.fillRect(9,9,x-18,F-18),Pi(y,"M O N S O O N",x/2,57,60,"#ffbc06",420),y.fillStyle="#f8f8f3",y.fillRect(9,98,x-18,F-107),Pi(y,"07",x/2-8,300,407,"#101318",473)}),Y=Es(1024,192,(y,x,F)=>{_h(y,518,58,91,"#ffb010"),Pi(y,"K  E  S  T  R  E  L",x/2,150,83,"white",813)}),j=Es(512,288,(y,x,F)=>{Pi(y,"07",152,118,236,"#ffae05",291),Pi(y,"A W D   /   T 1",154,257,43,"#fafaf4",265)}),q=Es(640,144,(y,x,F)=>{_h(y,73,74,120,"#ffe3a2"),Pi(y,"KESTREL",387,82,108,"white",483)}),ie=Es(480,138,(y,x,F)=>{y.fillStyle="#f0ebd3",y.fillRect(0,0,x,F),y.strokeStyle="#262321",y.lineWidth=10,y.strokeRect(11,11,x-22,F-22),Pi(y,"M R • 0 7",242,76,106,"#171914",415)});D(k,q,ie);const fe=[[-2.15,.945,.964],[-2.06,1.005,1.012],[-1.83,1.066,1.067],[-1.39,1.086,1.102],[-.95,1.04,1.139],[-.71,.993,1.153],[-.22,.968,1.17],[.52,.987,1.194],[.91,1.039,1.215],[1.38,1.087,1.238],[1.88,1.078,1.243],[2.15,1.019,1.197]];function J(y,x){let F=1;for(;F<fe.length-1&&y>fe[F][0];)F++;let z=fe[F-1],X=fe[F],K=(y-z[0])/(X[0]-z[0]);return qt(z[x],X[x],K)}function W(y){let x=$i(y)-1.39;return .445+xx(Math.max(0,.607**2-x*x))}function ee(y){return gh(-(($i(y)-1.39)**2)*4.4)}function se(y,x,F=0){const z=$i(y),X=J(x,1),K=J(x,2);return le(y*X,K+.035-.089*z*z*z*z+.074*ee(x)*gh(-((z-.84)**2)*54)+F,x)}function oe(y,x,F,z=0){let X=J(x,1),K=se(1,x).y,ce=W(x);return le(y*(X+.014*It(F*At)-.049*F*F+.068*F*ee(x)+z),qt(K,ce,F),x)}function he(y,x,F,z=0){return oe(y,x,(se(1,x).y-F)/(se(1,x).y-W(x)),z)}for(let[y,x]of[[-2.15,-.88],[1.812,2.15]])r(d,40,31,(F,z)=>se(2*F-1,qt(y,x,z)));r(m,20,13,(y,x)=>le((y-.5)*1.8,1.036,-.9+2.761*x));for(const y of Ht){r(d,9,52,(F,z)=>se(y*(.838+.162*F),-.9+z*2.74)),r(m,28,6,(F,z)=>le(y*(.814+.019*z),1.04+.17*z,-.86+F*2.671)),r(d,118,8,(F,z)=>oe(y,F*4.3-2.15,z)),r(h,60,1,(F,z)=>oe(y,F*4.3-2.15,1-z*.13,.003)),r(h,14,8,(F,z)=>he(y,qt(-.75,.67,F)+.13*z,.5+z*.18,.012)),r(b,10,1,(F,z)=>he(y,qt(-.76,.63,F),.48+z*.031,.015)),r(k,20,12,(F,z)=>he(y,qt(-.562,.07,F),.528+z*.552,.017),y>0),r(q,12,4,(F,z)=>he(y,qt(.118,.678,F),.548+z*.127,.025),y>0);for(let F=0;F<3;F++)r(F===2?v:m,3,7,(z,X)=>he(y,.115+F*.122+.086*z+.325*X,.692+X*.467,.005));for(let F of[-.71,.645])c(_,Array.from({length:8},(z,X)=>oe(y,F+.034*It(X*.46),X/7,.003)),.0065);a(m,y,1.057,.444,.032,.035,.189,.014),a(g,y*1.019,1.06,.429,.012,.018,.121,.004),a(h,y*.972,.419,0,.12,.101,1.56,.03),l(f,le(y*1.036,.393,-.708),le(y*1.036,.393,.708),.034);for(let F of[-1.39,1.39]){let z=function(K,ce,re){let pe=K*At,Ee=F+ce*bn(pe),ae=.445+ce*It(pe);return le(y*(J(Ee,1)+re),ae,Ee)};var dt=z;r(m,38,3,(K,ce)=>z(K,.611-ce*.005,.084-ce*.49)),r(m,38,2,(K,ce)=>z(K,.613*ce,-.451)),r(h,38,5,(K,ce)=>z(K,.597+.076*ce,.089-.066*ce*ce)),r(d,38,3,(K,ce)=>z(K,.673+.025*ce,.023-.027*ce));for(let K=0;K<=10;K++){let ce=z(K/10,.644,.064);l(g,ce,bs(ce,le(y*.011,0,0)),.009,6)}let X=F+.525;r(m,7,7,(K,ce)=>le(y*(.79+K*.34),.266+.361*ce+.015*bn(K*5),X+.066*(1-ce)**2+.021*It(3*K))),a(h,y*.939,.572,X+.029,.374,.065,.027,.009);for(let K=0;K<4;K++)a(g,y*(.81+K*.09),.571,X+.045,.014,.014,.009);F>0&&r(q,6,2,(K,ce)=>le(y*(.811+.298*K),.297+.072*ce,X+.073),y<0)}r(h,8,27,(F,z)=>se(y*(.285+.162*F+.108*z),-2.15+z*1.236,.004)),r(v,2,27,(F,z)=>se(y*(.483+.029*F+.108*z),-2.15+z*1.236,.005)),c(_,Array.from({length:14},(F,z)=>se(y*.708,-2.144+.087*z,.003)),.005);for(let F=0;F<5;F++){let z=-1.66+.065*F;a(m,y*.574,se(.548,z).y+.015,z,.221,.029,.052,.009,.24,-y*.1,y*.093)}const x=se(y*.81,-1.789,.008);a(m,x.x,x.y,x.z,.056,.021,.096,.008),l(g,x,bs(x,le(0,.017,0)),.014),u(f,bs(x,le(0,.017,.003)),.018,.003,bf,14)}a(m,0,.702,.02,1.516,.583,3.49,.103),a(f,0,.397,0,1.381,.126,3.8,.051),a(_,0,.899,.171,1.796,.32,2.27,.09);const We=(y,x,F=0)=>le(.718*y,1.747-.06*y**4-.031*((x-.282)/.78)**2+F,x),H=(y,x,F,z=0)=>{let X=F?-.983:1.888,K=F?-.337:1.067,ce=se(.866*y,X+(F?.078:-.058)*y*y),re=We(y,K),pe=_i(ce,re,x);return pe.y+=It(At*x)*.034+z,pe};r(d,28,20,(y,x)=>We(2*y-1,qt(-.337,1.067,x)));for(let y of[!1,!0]){let x=(F,z,X)=>H(F,z,y,X);for(let F of[0,.951])r(_,28,3,(z,X)=>x(2*z-1,F+X*(F?.049:.08),.006));for(let F of Ht)r(_,4,8,(z,X)=>x(F*(.925+z*.075),X,.006));r(A,32,14,(F,z)=>x(1.874*F-.937,.072+z*.885,.011)),r(y?q:j,18,9,(F,z)=>y?x(.52-1.04*F,.746+.185*z,.015):x(-.841+.564*F,.411+.442*z,.017));for(let F of Ht)r(d,5,10,(z,X)=>x(F*(.948+.06*z),X,.013)),c(m,Array.from({length:8},(z,X)=>x(F*.924,X/7,.019)),.014),y&&r(h,4,19,(z,X)=>We(F*(.275+.148*z),qt(-.337,1.067,X),.003))}r(k,12,12,(y,x)=>We(-.434+.868*y,.739-x*.596,.008));for(const y of Ht){let x=function(z,X,K=0){const ce=qt(-.905,1.83,z),re=_i(se(.866*y,ce),We(y,qt(-.337,1.067,z)),X);return re.x+=y*(.017*It(At*X)+K),re};var pt=x;for(let z of[0,.916])r(_,23,2,(X,K)=>x(X,z+.084*K,.007));for(let[z,X]of[[0,.036],[.526,.583],[.939,1]])r(_,3,8,(K,ce)=>x(qt(z,X,K),ce,.006));for(let[z,X]of[[.027,.533],[.579,.943]])r(A,12,7,(K,ce)=>x(qt(z,X,K),qt(.077,.922,ce),.018));r(d,3,9,(z,X)=>x(.934+.071*z,X,.023)),c(d,Array.from({length:17},(z,X)=>x(X/16,.977,.019)),.021),c(m,Array.from({length:17},(z,X)=>x(X/16,.034,.022)),.022),l(m,le(y*.88,1.18,-.634),le(y*1.103,1.255,-.604),.031),a(h,y*1.124,1.289,-.637,.232,.129,.148,.046,.14,y*.26),a(d,y*1.124,1.322,-.642,.226,.071,.151,.033,.1,y*.26),a(g,y*1.118,1.281,-.568,.182,.085,.016,.008,.12,y*.26),c(v,[le(y*.75,.7,-.64),le(y*.79,1.059,-.7),le(y*.585,1.522,-.221),le(y*.585,1.514,.978),le(y*.631,.86,1.45)],.032),l(v,le(y*.613,1.558,.84),le(-y*.628,1.102,1.539),.032),a(m,y*.413,1.2,.387,.49,.723,.165,.068,-.17),a(_,y*.413,1.476,.446,.253,.266,.199,.057),l(S,le(y*.345,.838,.053),le(y*.343,1.404,.356),.05);const F=.413*y;r(v,22,13,(z,X)=>le(F+.145*It(z*At*2)*It(X*At),1.415-.17*bn(X*At),.174+.164*bn(z*At*2)*It(X*At))),r(_,18,6,(z,X)=>le(F+.15*It((z-.5)*3.14)*It((.41+X*.18)*At),1.426-.17*bn((.41+X*.18)*At),.174-.171*bn((z-.5)*3.14)*It((.41+X*.18)*At))),a(h,F,1.186,.168,.426,.303,.267,.119);for(let z of[-.113,.113])l(S,le(F+z,1.265,.297),le(F+z*.7,1.098,-.013),.031);c(_,[le(F+y*.138,1.375,.164),le(F+y*.157,1.324,.343),le(F+y*.147,1.143,.441)],.01)}a(m,0,1.099,-.681,1.49,.158,.388,.047),u(m,le(-.413,1.246,-.336),.151,.021,le(0,.3,.92));for(let y of Ht)l(m,le(-.413,1.246,-.336),le(-.413+y*.151,1.246,-.336),.019);a(h,0,1.78,-.243,1.285,.146,.173,.041);for(let y=-6;y<=6;y++){let x=y*.094;a(g,x,1.784,-.332,.082,.087,.023,.011),a(O,x,1.786,-.344,.061,.061,.012,.005)}for(let y of Ht)a(m,y*.545,1.733,-.239,.054,.162,.182,.023);l(m,le(.23,1.71,.893),le(.23,1.993,1.153),.009,6,.004);function He(y,x,F,z=0){return le(x*(1-.05*(1-F)),F,y*(2.15+.041*(1-x*x)+z-.102*Math.max(.64-F,0)))}for(let y of Ht){r(d,25,8,(F,z)=>{let X=se(2*F-1,y*2.15),K=He(y,X.x,qt(.487,X.y,z));return _i(K,X,z**8)});const x=y<0?0:.062;a(m,0,.523+x,y*2.069,y>0?1.36:1.862,.201,.215,.062),a(h,0,.485+x,y*2.185,y>0?1.397:1.772,.15,.136,.041),a(f,0,.39+x,y*2.07,y>0?.728:1.192,.097,.375,.037,-y*.2);for(let F=-3;F<=3;F++)a(m,F*(y>0?.084:.14),.424+x,y*2.247,.057,.052,.021,.006);for(let F of Ht){r(d,5,11,(z,X)=>{const K=se(F,y*2.15),ce=He(y,K.x,qt(.487,K.y,X));return _i(oe(F,y*2.15,1-X),_i(ce,K,X**8),z)}),a(m,F*.906,.726,y*2.061,.213,.513,.195,.044),a(h,F*.924,.702,y*2.154,.179,.339,.059,.023);for(let z=0;z<4;z++)a(_,F*.926,.607+z*.061,y*2.186,.131,.037,.019,.008);u(S,le(F*.509,.483+x,y*2.271),.049,.015,le(0,0,1),16),a(S,F*.509,.518+x,y*2.232,.092,.062,.081,.019)}}a(_,0,.798,-2.181,.997,.379,.067,.033),a(m,0,.714,-2.206,1.474,.213,.044,.021);for(let y=0;y<6;y++)a(h,0,.635+y*.037,-2.232,1.391,.014,.012);for(let y=-13;y<=13;y++)a(m,y*.052,.722,-2.239,.009,.196,.008);a(h,0,.934,-2.217,1.117,.149,.033,.016),o(Y,le(.364,.854,-2.237),le(-.364,.854,-2.237),le(.364,1.006,-2.237),le(-.364,1.006,-2.237));for(let y of Ht){a(m,y*.721,.917,-2.17,.484,.193,.097,.04,-.075,-y*.143,y*.063);for(let x=0;x<3;x++){let F=y*(.589+x*.123),z=.918+.008*x,X=-2.213+.017*x;l(g,le(F,z,X+.014),le(F,z,X-.032),.054,14,.052),l(O,le(F,z,X-.031),le(F,z,X-.036),.038,14)}a(O,y*.718,.989,-2.22,.393,.017,.019,.007,0,-y*.143,y*.063),a(w,y*.914,.949,-2.193,.022,.095,.017,.006,0,0,y*.136)}function ve(y,x,F,z,X=0){return He(1,y,F+x*z+.025*y*y,.022+X-.026*y**8)}r(m,40,6,(y,x)=>ve(1.954*y-.977,x,.929,.211,0));for(const y of[0,1])r(h,40,3,(x,F)=>ve(1.954*x-.977,y,.929,.211,-F*.043));for(const y of Ht){r(m,5,5,(F,z)=>ve(y*.977,z,.929,.211,-F*.046)),c(_,Array.from({length:13},(F,z)=>se(y*(.759+.1*z/12),1.747+.033*z,.004)),.006);for(let F of[1.931,2.071])a(h,y*.59,1.248,F,.121,.035,.124,.013),l(g,le(y*.625,1.252,F),le(y*.625,1.277,F),.011,6);const x=se(y*.913,2.05);l(m,x,bs(x,le(0,.015,0)),.038,12),a(g,x.x,x.y+.018,x.z,.042,.009,.011,.003),r(m,12,4,(F,z)=>he(y,1.319+.556*F+.072*z,1.117+z*.06,.007));for(let F=0;F<5;F++)r(h,3,2,(z,X)=>he(y,1.416+.074*F+.022*z+.062*X,1.114+X*.065,.023))}r(h,26,4,(y,x)=>ve(1.658*y-.829,x,.635,.252,.008));for(let y of[0,1])r(m,28,2,(x,F)=>ve(1.658*x-.829,y,.635,.252,.008-F*.044));r(Y,14,3,(y,x)=>ve(.779*y-.3895,x,.963,.164,.011)),r(ie,10,3,(y,x)=>ve(.506*y-.253,x,.694,.149,.016));for(let y of Ht){r(I,14,4,(z,X)=>ve(y*(.423+z*.54+.031*X),X,.95,.169,.009)),r(M,21,2,(z,X)=>ve(y*(.444+z*.51+.015*X),X,1.074,.029,.019)),r(E,18,2,(z,X)=>ve(y*(.503+z*.393+.017*X),X,.987,.019,.02));for(let z=0;z<3;z++)r(E,3,3,(X,K)=>ve(y*(.629+z*.102+X*.048+.05*K),K,1.011,.056,.024));r(M,3,3,(z,X)=>ve(y*(.876+z*.034+.047*X),X,.979,.111,.019)),r(w,6,1,(z,X)=>ve(y*(.546+z*.224),X,.642,.019,.023));for(let z=0;z<4;z++)a(_,y*(.354+z*.048),.767,2.231,.025,.131,.009,0,0,0,y*.196);let x=y*.66,F=.787;l(f,le(x,F,2.149),le(x,F,2.265),.099,26,.087),l(_,le(x,F,2.265),le(x,F,2.268),.081,26),u(g,le(x,F,2.268),.085,.008,le(0,0,1),28);for(let z=0;z<3;z++)a(m,y*(.257+.118*z),.503,2.178,.03,.114,.131,.012,-.245);a(h,y*.589,1.35,1.956,.044,.297,.191,.017,.231),a(m,y*.589,1.484,2.021,.112,.068,.153,.014,-.228);for(let z of Ht){const X=y*.239,K=.768+z*.055;l(g,le(X,K,2.197),le(X,K,2.24),.008,8)}l(f,le(y*.588,1.27,1.667),le(y*.588,1.514,2.069),.022),a(m,y*1.064,1.559,2.016,.037,.24,.403,.018,-.22),a(d,y*1.084,1.582,2.017,.007,.048,.378,0,-.22),a(b,y*1.084,1.53,2.009,.007,.016,.378,0,-.22)}const ye=(y,x,F=0)=>le((y-.5)*2.122,1.511+.086*x+.049*(2*y-1)**4-.024*It(At*x)+F,1.852+.33*x-.055*(2*y-1)**2);for(let y of[0,-.043])r(h,24,5,(x,F)=>ye(x,F,y));r(m,24,1,(y,x)=>ye(y,0,-.043*x)),r(d,24,1,(y,x)=>ye(y,1,-.043*x)),r(q,12,3,(y,x)=>ye(.27+.46*y,.834-.691*x,.005)),a(m,0,1.492,2.103,.382,.061,.064,.02),a(E,0,1.496,2.136,.341,.024,.016,.007),l(m,le(.462,1.254,1.829),le(-.068,1.302,1.84),.013),l(_,le(-.124,1.315,1.847),le(.613,1.301,1.822),.009),l(f,le(0,.398,-1.39),le(0,.398,1.39),.061);for(let y of[-1.39,1.39]){a(h,0,.407,y,.52,.29,.408,.099),u(f,le(0,.401,y+.208),.128,.018,le(0,0,1),18);for(let x of Ht)c(m,[le(x*.267,.355,y),le(x*.461,.316,y+.061),le(x*.672,.429,y+.421)],.038),a(m,x*.593,.758,y,.133,.291,.374,.039)}p();for(const y of e.children){const x=y.geometry.attributes.position,F=y.geometry.attributes.normal;for(let z=0;z<x.count;z++){let X=x.getX(z),K=x.getY(z),ce=x.getZ(z);if(K>1.28||$i(X)<.755||$i(ce)<1.89)continue;let re=Math.min(1.28,($i(X)-.755)/.298),pe=Math.min(1.26,($i(ce)-1.89)/.32);const Ee=Math.sign(X),ae=Math.sign(ce),ge=F.getX(z),Ue=F.getZ(z);x.setXYZ(z,X-Ee*.066*re*pe*pe,K,ce-ae*.098*pe*re*re);let Re=le(ge*(1-.31*re*re)+Ue*Ee*ae*.658*re*pe,F.getY(z),Ue*(1-.22*pe*pe)+ge*Ee*ae*.412*re*pe).normalize();F.setXYZ(z,Re.x,Re.y,Re.z)}y.castShadow=[m,d,h,A,_].includes(y.material)}const be=Es(512,96,(y,x,F)=>{Pi(y,"T E R R A   •   A/T",x/2,55,76,"#cabfa8",483)});function $e(y){const x=new Pt,F=or(x),z=[[-.161,.257],[-.178,.279],[-.186,.317],[-.18,.361],[-.157,.399],[-.133,.411],[-.106,.413],[.106,.413],[.133,.411],[.157,.399],[.18,.361],[.186,.317],[.178,.279],[.161,.257]];F.patch(P,50,z.length-1,(X,K)=>{const[ce,re]=z[Math.round(K*(z.length-1))];return le(ce,re*bn(X*At*2),re*It(X*At*2))});for(let X=0;X<41;X++)for(let K of Ht){let ce=(X+.19*K)*At*2/41;F.part(new Ln(.112,.046,.052).rotateY(K*.26).translate(K*.124,.408,0).rotateX(ce),L);let re=(X+.42+.12*K)*At*2/41;F.part(new Ln(.108,.027,.045).rotateY(-K*.51).translate(K*.047,.421,0).rotateX(re),L),F.part(new Ln(.044,.063,.039).rotateZ(-K*.47).translate(K*.163,.384,0).rotateX(ce),P)}F.pipe(m,le(-.162,0,0),le(.138,0,0),.263,42),F.pipe(f,le(.138,0,0),le(.15,0,0),.199,42),F.ring(g,le(.15,0,0),.162,.012),F.ring(C,le(.178,0,0),.247,.022),F.ring(g,le(.182,0,0),.266,.006),F.ring(P,le(.18,0,0),.346,.006),F.ring(P,le(.185,0,0),.29,.005);for(let X=0;X<12;X++){const K=X*At*2/12;F.part(new Ln(.042,.173,.04).rotateX(.11).translate(.169,.145,0).rotateX(K),C);for(let ce=0;ce<2;ce++){const re=K+ce*At/12,pe=le(.193,.246*bn(re),.246*It(re));F.pipe(g,pe,bs(pe,le(.012,0,0)),.009,6)}if(X%2===0){const ce=le(.197,.053*bn(K),.053*It(K));F.pipe(g,ce,bs(ce,le(.019,0,0)),.012,6)}}for(let X of[0,At])F.patch(be,30,2,(K,ce)=>{let re=X+y*(K-.5)*.99,pe=.294+.046*ce;return le(.187,pe*bn(re),-pe*It(re))});return F.pipe(C,le(.116,0,0),le(.199,0,0),.081,22),F.pipe(m,le(.199,0,0),le(.211,0,0),.037,18),F.tint(U,[P,L]),F.tint(R,[m,g,f,C]),F.commit(),x}const Ae=[$e(-1),$e(1)];for(let y of[-1.39,1.39])for(let x of Ht){const F=new Pt,z=new Pt,X=Ae[(x+1)/2].clone();X.scale.x=x;for(const ae of X.children)ae.castShadow=ae.material===U||ae.material===R;F.position.set(x*.94,.435,y),z.add(X),F.add(z),s.add(F),t.push(F),i.push(z);const K=new Pt,ce=or(K);K.position.set(x*.316,.372,y);for(let ae of Ht)for(let ge of Ht)ce.pipe(ge<0?f:h,le(0,ge*.099,.17*ae),le(x*.486,ge*.061+.042,0),ge<0?.035:.024);ce.pipe(g,le(-x*.25,.043,0),le(x*.529,.043,0),.032);for(let ae=0;ae<=4;ae++)ce.pipe(m,le(x*(.315+.025*ae),.043,0),le(x*(.332+.025*ae),.043,0),.056+.005*ae);ce.tint(T,[f,h,g,m]),ce.commit(),s.add(K);const re=new Pt,pe=or(re);re.position.set(x*.556,.929,y+.094),re.rotation.z=x*.307,pe.pipe(g,le(0,0,0),le(0,-.529,0),.032),pe.pipe(b,le(0,-.119,0),le(0,-.488,0),.044),pe.tube(S,Array.from({length:61},(ae,ge)=>le(.071*It(ge*.704),-.04-.0064*ge,.071*bn(ge*.704))),.011,5,70),pe.tint(T,[g,b,S]),pe.commit(),s.add(re);let Ee;if(y>0){Ee=new Pt;const ae=or(Ee);Ee.position.set(.358*x,.561,1.821),ae.pipe(g,le(0,0,0),le(0,-.496,0),.028),ae.pipe(b,le(0,-.01,0),le(0,-.251,0),.051),ae.pipe(f,le(0,-.232,0),le(0,-.269,0),.059),ae.tube(S,Array.from({length:47},(ge,Ue)=>le(.066*It(Ue*.709),-.094-.0061*Ue,.066*bn(Ue*.709))),.012,5,55),ae.tint(T,[g,b,S,f]),ae.commit(),s.add(Ee)}n.push({arm:K,spring:re,d:x,secondary:Ee});for(let ae of[re,K,Ee])if(ae)for(let ge of ae.children)ge.castShadow=!1}function Ve({time:y=0,speed:x=0,spin:F=0,steer:z=0,brake:X=0,mud:K=0,travel:ce=[]}={}){V.value.set(y,Math.abs(x)),N.value=K,E.emissiveIntensity=2.45+8.2*X,M.emissiveIntensity=3.72+2.9*X;for(let re=0;re<4;re++){const pe=ce[re]||0,Ee=t[re],{arm:ae,spring:ge,d:Ue,secondary:Re}=n[re];Ee.position.y=.435+pe,Ee.rotation.y=re<2?-z:0,i[re].rotation.x=-F,ae.rotation.z=Ue*Math.atan2(pe,.56),ge.scale.y=1-pe*1.85,Re&&(Re.rotation.z=Ue*Math.atan2(.414,.246-pe),Re.scale.y=Math.hypot(.414,.246-pe)/.496)}}return Ve(),{root:s,body:e,wheels:t,update:Ve}}const Ts=12288,ar=768,Cn=s=>Math.min(1,Math.max(0,s));function bx(s){const t=new Uint8Array(65536),n=new Float32Array(16384);for(let r=4;r<=128;r*=2){const o=Float32Array.from({length:r*r},()=>s()-.5),a=(c,u)=>o[u%r*r+c%r],l=c=>c*c*(3-2*c);for(let c=0;c<128;c++)for(let u=0;u<128;u++){const p=u*r/128,d=c*r/128,h=Math.floor(p),m=Math.floor(d),_=l(p-h),g=l(d-m);n[128*c+u]+=((a(h,m)*(1-_)+a(h+1,m)*_)*(1-g)+(a(h,m+1)*(1-_)+a(h+1,m+1)*_)*g)*Math.pow(4/r,.37)}}for(let r=0;r<n.length;r++){const o=(r%128+.5)/128*2-1,a=(Math.floor(r/128)+.5)/128*2-1,l=1-o*o-a*a;t[4*r]=255*Cn(l)*Cn(.58+n[r]*.9+s()*.15),t[4*r+1]=255*Cn(l*3.5)*Cn(.32+n[r]*1.4+s()*.49),t[4*r+2]=255*Cn(l*2.6)*Cn(.84+n[r]*.56),t[4*r+3]=255*Cn(l*3.3)}const i=new Br(t,128,128,cn);return i.generateMipmaps=!0,i.minFilter=Pn,i.magFilter=Rt,i.needsUpdate=!0,i}const Ex=`
attribute vec4 birth;
attribute vec4 motion;
attribute vec4 shape;
uniform float clock;
uniform float gust;
uniform float flash;
varying vec2 vUv;
varying vec4 vTint;
varying float vKind;

void main(){
  float age=clock-birth.w;
  float life=motion.w;
  if(age<0.0||age>=life){
    gl_Position=vec4(2.,2.,2.,1.);
    return;
  }
  float f=age/life;
  float size=shape.x;
  float kind=shape.y;
  float seed=shape.z;
  float water=shape.w;
  vKind=kind;
  vec3 vel=motion.xyz;
  float air=kind<1.5?2.55:.87;
  float decay=exp(-age*air);
  float displacement=(1.-decay)/air;
  vec3 p=birth.xyz+vel*displacement;
  vel*=decay;
  if(kind<.5){
    // Aerosols follow the wind as soon as they lose their initial momentum.
    p.x+=gust*(age-displacement)*2.4;
    p.y+=age*.16;
  }else{
    float acceleration=kind<1.5?6.7:9.81;
    p.y-=(age-displacement)*acceleration/air;
    vel.y-=acceleration*displacement;
    if(p.y<birth.y-.11){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
  }
  vec4 mv=viewMatrix*vec4(p,1.);
  vec2 dir=(mat3(viewMatrix)*vel).xy;
  float streak=length(dir);
  dir=dir/max(.00001,streak);
  vec2 across=vec2(dir.y,-dir.x);
  float bright=.59+.79*seed;
  float fade=smoothstep(.77,1.83,-mv.z)*(1.-smoothstep(.20,1.,f));
  vec3 color;
  float alpha;
  vec2 extent;
  if(kind<.5){
    float angle=seed*6.283185+age*(seed-.5)*3.;
    dir=vec2(sin(angle),cos(angle));
    across=vec2(dir.y,-dir.x);
    extent=vec2(.79,1.)*size*(.51+f*1.69);
    color=mix(vec3(.112,.092,.075),vec3(.282,.255,.218),water);
    alpha=fade*(.145+.211*smoothstep(.41,.88,water));
  }else if(kind<1.5){
    extent=vec2(size*(.77+.52*f),size+streak*.029);
    color=mix(vec3(.078,.041,.019),vec3(.243,.174,.121),water);
    alpha=fade*.59;
  }else if(kind<2.5){
    extent=vec2(size,size+min(.057,streak*.0026));
    color=mix(vec3(.126,.089,.057),vec3(.545,.488,.435),water);
    alpha=fade*(.44+.47*seed);
  }else{
    extent=vec2(size,size*1.35+min(.029,streak*.003));
    color=vec3(.045,.022,.006);
    alpha=fade*.96;
  }
  mv.xy+=position.x*extent.x*across+position.y*extent.y*dir;
  vUv=position.xy*.5+.5;
  vTint=vec4(color*bright*(1.+flash*1.5),alpha);
  gl_Position=projectionMatrix*mv;
}`,Tx=`
uniform sampler2D mist;
varying vec2 vUv;
varying vec4 vTint;
varying float vKind;
void main(){
  vec4 a=texture2D(mist,vUv);
  float mask=vKind<.5?a.r:(vKind<1.5?a.g:(vKind<2.5?a.a:a.b));
  float alpha=vTint.a*mask;
  if(alpha<.008)discard;
  gl_FragColor=vec4(vTint.rgb,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;function wx(s,e){const t=new wt,n=new Ft(new Float32Array(ar*12),3).setUsage(Ps),i=new Ft(new Float32Array(ar*16),4).setUsage(Ps);t.setAttribute("position",n),t.setAttribute("mark",i);const r=[];for(let h=0;h<ar;h++){const m=h*4;r.push(m,m+1,m+2,m+2,m+1,m+3)}t.setIndex(r);const o=new ln({uniforms:{clock:e},vertexShader:`
      attribute vec4 mark;
      varying vec4 info;
      void main(){
        info=mark;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,fragmentShader:`
      uniform float clock;
      varying vec4 info;
      void main(){
        float a=abs(info.x);
        float dist=info.y;
        float edge=1.-smoothstep(.76,1.,a+.04*sin(dist*41.));
        float lug=smoothstep(.28,.37,fract(dist*6.6+a*.36+.5*step(0.,info.x)));
        float mark=mix(.49,.81,lug)*(1.-smoothstep(.12,.96,sin(info.x*12.+.3)*.43));
        float fade=1.-smoothstep(2.,9.,clock-info.z);
        gl_FragColor=vec4(.014,.009,.004,edge*info.w*mark*fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,side:_t,transparent:!0,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2});o.forceSinglePass=!0;const a=new Et(t,o);a.frustumCulled=!1,a.renderOrder=1,s.add(a);let l=0,c=0;const u=[null,null,null,null];function p(h,m,_,g){const f=u[m];if(!h.contact||_.bridge||h.depth>.024){u[m]=null;return}const v=f?Math.hypot(h.x-f.x,h.z-f.z):0;if(f&&v<.095)return;const S=.16+.036*h.slip,b={x:h.x,y:h.y+.012,z:h.z,dx:g.x*S,dz:g.z*S,dist:(f?.dist||0)+v};if(u[m]=b,!f||v>2.5)return;const A=.29+.28*h.slip,P=l*4;for(let L=0;L<4;L++){const C=L<2?f:b,E=L%2?1:-1;n.setXYZ(P+L,C.x+C.dx*E,C.y,C.z+C.dz*E),i.setXYZW(P+L,E,C.dist,_.time,A)}l=(l+1)%ar,c=Math.min(ar,c+1),t.setDrawRange(0,c*6),n.needsUpdate=i.needsUpdate=!0}function d(){l=c=0,u.fill(null),t.setDrawRange(0,0)}return d(),{add:p,reset:d}}function Ax(s){let e=474029;const t=()=>(e=Math.imul(e,1664525)+1013904223>>>0)/4294967296,n=new lf;n.setAttribute("position",new tt([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),n.setIndex([0,1,2,2,1,3]);const i=A=>{const P=new zs(new Float32Array(Ts*4),4);return P.setUsage(Ps),n.setAttribute(A,P),P},r=i("birth"),o=i("motion"),a=i("shape"),l={clock:{value:0},mist:{value:bx(t)},gust:{value:0},flash:{value:0}},c=new ln({uniforms:l,vertexShader:Ex,fragmentShader:Tx,transparent:!0,depthWrite:!1,blending:is}),u=new Et(n,c);u.frustumCulled=!1,u.renderOrder=3,s.add(u);const p=wx(s,l.clock),d=new G,h=new G,m=new Float32Array(16),_=Array.from({length:4},()=>new G),g=[!1,!1,!1,!1];let f=0,v=0;function S(){f=v=n.instanceCount=0,m.fill(0),g.fill(!1),p.reset()}S();function b(A){if(A.paused||A.dt<=0)return;const P=Math.min(.075,A.dt),L=Math.abs(A.speed),C=A.speed<0?-1:1,E=Cn((L-.54)/9);d.set(1,0,0).applyQuaternion(A.car.quaternion),h.set(0,0,C).applyQuaternion(A.car.quaternion),l.clock.value=A.time,l.gust.value=A.wind||0,l.flash.value=A.flash||0;const M=f;if(A.rub&&A.slide>0){const w=A.rub,O=Math.floor((170*P+A.impact*27)*A.slide+t());for(let I=0;I<O;I++){const R=t()*6.283,U=t()*3.5;r.setXYZW(f,w.x+.3*Math.cos(R),w.y+.07,w.z+.3*Math.sin(R),A.time-t()*P),o.setXYZW(f,U*Math.cos(R),.7+t()*(1.8+2*A.impact),U*Math.sin(R),.22+t()*.34),a.setXYZW(f,.004+t()*.014,!A.bridge&&t()<.42?3:2,t(),A.bridge?.9:.44),f=(f+1)%Ts,v=Math.min(Ts,v+1)}}for(let w=0;w<4;w++){const O=A.wheels[w],I=w%2?1:-1,R=w>1==A.speed>=0;if(p.add(O,w,A,d),!O.contact){g[w]=!1;continue}(!g[w]||_[w].distanceToSquared(O)>12)&&_[w].set(O.x,O.y,O.z),g[w]=!0;const U=Cn((O.depth-.012)/.108)**.88,T=Cn(O.slip),D=A.bridge?.37:.77+.23*A.rain,N=E*(R?1:.67+.37*U)*D,V=Cn(L/28);for(let k=0;k<4;k++){let Y;k===0&&(Y=N*(86+168*V+133*U+54*T)),k===1&&(Y=E*(U*(165+276*V)+29*T)),k===2&&(Y=N*(292+520*V+2900*U+211*T)),k===3&&(Y=A.bridge?0:N*(84+111*T+U*126));const j=4*w+k;m[j]+=Y*P;const q=Math.floor(m[j]);m[j]-=q;for(let ie=0;ie<q;ie++){const fe=(ie+t())/q,J=t(),W=t(),ee=t(),se=I*(.067+.132*t()),oe=.11+t()*.19,he=O.x+(_[w].x-O.x)*fe+d.x*se+h.x*oe,We=O.z+(_[w].z-O.z)*fe+d.z*se+h.z*oe,H=O.y+(_[w].y-O.y)*fe+.08+.09*t()+Math.min(.16,O.depth);let He,ve,ye,be,$e;if(k===0)He=((J-.34)*6.18+U*5.34+T*1.35)*E,ve=(.41+W*2.92+U*5.86)*E,ye=L*(-.21+ee*.24-.34*U),be=(.297+J*.43+.136*U)*(.72+.58*V),$e=.55+.42*W;else{const dt=E*(.49+.51*V);He=dt*(.26+J*4.7+U*(2.7+J*9.7)+T*1.6),ve=dt*(.92+4.4*W+U*(3.4+8.73*W))*(1-.29*J),ye=L*((ee-.67)*.35-U*(R?.3:.56)),be=k===1?.082+.18*ee:k===2?.0028+.0078*ee:.008+.024*J,$e=.39+.28*W+.44*U,k===3&&(He*=.82,ve*=.79,$e*=1.1)}const Ae=d.x*He*I+h.x*ye,Ve=d.z*He*I+h.z*ye;r.setXYZW(f,he,H,We,A.time-fe*P),o.setXYZW(f,Ae,ve,Ve,$e),a.setXYZW(f,be,k,t(),Cn(.19+.64*U+.2*t()+(A.bridge?.34:0))),f=(f+1)%Ts,v=Math.min(Ts,v+1)}}_[w].set(O.x,O.y,O.z)}if(n.instanceCount=v,f!==M)for(const w of[r,o,a])f>M?w.addUpdateRange(M*4,(f-M)*4):(w.addUpdateRange(M*4,(Ts-M)*4),f&&w.addUpdateRange(0,f*4)),w.needsUpdate=!0}return{update:b,reset:S}}const{sin:Rx,cos:Cx,abs:vh}=Math,jc=(s,e,t)=>{const n=document.createElement("canvas");n.width=s,n.height=e;const i=n.getContext("2d");t(i,s,e);const r=new ml(n);return r.colorSpace=Mt,r.anisotropy=4,new Ut({map:r,emissiveMap:r,emissive:16777215,emissiveIntensity:.24,roughness:.57,side:_t})};function Px(s){return jc(1280,160,(e,t,n)=>{e.fillStyle="#151a19",e.fillRect(0,0,t,n);for(let i=0;i<5;i++)for(let r=0;r<5;r++)(i+r)%2===0&&(e.fillStyle="#f2efe3",e.fillRect(i*32,r*32,32,32),e.fillRect(t-32-i*32,r*32,32,32));e.setTransform(1,0,-.17,1,0,0),e.fillStyle="#fbbb21",e.font="110px Anton",e.textAlign="right",e.fillText("MONSOON",711,128),e.fillStyle="#fff",e.textAlign="left",e.fillText("RUN",724,128),e.font='bold 59px "PingFang TC",sans-serif',e.fillText(s?"終點":"起點",945,108)})}function Lx(s){const e=Ks(157),t=new Ut({color:4277830,roughness:.43,metalness:.57}),n=new Ut({color:8489093,roughness:.5,metalness:.5}),i=new Ut({color:16759591,emissive:16736512,emissiveIntensity:1.14}),r=new Ut({color:15000015,emissive:16771772,emissiveIntensity:.17}),o=[1,-1].map(h=>jc(256,320,(m,_,g)=>{m.fillStyle="#1e2322",m.fillRect(0,0,_,g),m.fillStyle="#ffb205",m.fillRect(4,4,_-8,g-8),m.fillStyle="#111718",m.translate(_/2,g/2),m.scale(h,1),m.beginPath();for(const[f,v]of[[-93,-117],[5,-117],[100,0],[5,117],[-93,117],[2,0]])m.lineTo(f,v);m.closePath(),m.fill()})),a=[],l=64,c=new Ln(1,1,1),u=(h,m,_,g,f,v,S,b=0,A=0)=>{const P=Se.base(h),L=new ht;L.position.set(P.x+m*Cx(P.a),_,P.z+m*Rx(P.a)),L.rotation.set(0,-P.a+b,A,"YXZ"),L.scale.set(g,f,v),L.updateMatrix();const C=Math.floor(h/l);a[C]||(a[C]=new Map),a[C].has(S)||a[C].set(S,[]),a[C].get(S).push(L.matrix)};for(let h=8;h<Se.length;h+=13){const m=Se.base(h);if(!(m.bridge||h>240&&h<340))for(const _ of[-1,1]){if(e()<.44&&_*m.open<.4)continue;const g=(m.w+.05)*_,f=Se.at(h,g).y,v=(e()-.5)*.14;u(h,g,f+.32,.105,1.16,.1,t,0,v),u(h,g-.44*v,f+.7,.112,.34,.115,r,0,v),u(h,g-.48*v,f+.77,.123,.091,.13,i,0,v)}}for(const[h,m,_]of Se.bends){if(vh(_)<50)continue;const g=_>0?-1:1;for(let f=h+5;f<m-4;f+=10){const v=Se.base(f),S=g*(v.w+.17),b=Se.at(f,S).y;u(f,S,b+.64,.087,1.85,.09,t),u(f,S,b+1.31,.64,.77,.048,o[g>0?1:0],g*-.24)}if(!(vh(_)<90))for(let f=h;f<m;f+=2.4){const v=Se.base(f),S=(v.w+.2)*g,b=Se.at(f,S).y;u(f,S,b+.24,.12,1.32,.16,t),u(f,S,b+.76,.14,.079,.175,i),u(f,S,b+.52,.13,.295,2.95,n),u(f,S,b+.52,.16,.085,2.95,t)}}for(const[h,m]of[4,Se.length].entries()){const _=Se.base(m),g=_.w+.24;for(const f of[-1,1]){for(const v of[-.28,.28])for(const S of[-.23,.23])u(m+v,f*g+S,_.y+2.36,.109,6,.109,n);for(let v=0;v<11;v++)u(m,g*f,_.y+v*.49,.79,.066,.63,t);u(m,g*f,_.y+1.26,.72,2.53,.73,t);for(let v=0;v<3;v++)u(m,g*f,_.y+.86+v*.33,.735,.163,.746,i);for(let v=0;v<3;v++)u(m-.345,g*f+v*.24*f,_.y+5.05,.19,.19,.12,r)}u(m,0,_.y+4.89,g*2.1,1.17,.48,t),u(m-.266,0,_.y+4.89,g*2,1.11,.03,Px(h))}const p=jc(192,768,(h,m,_)=>{h.fillStyle="#ffb714",h.fillRect(0,0,m,_),h.fillStyle="#101818",h.fillRect(0,0,m,67),h.fillRect(0,_-68,m,68),h.translate(141,700),h.rotate(-Math.PI/2),h.font="117px Anton",h.fillText("MONSOON RUN",21,0,589)});for(const h of[...Se.checks,Se.length-14,Se.length-30]){const m=Se.base(h);for(const _ of[-1,1]){const g=_*(m.w-.06);u(h,g,m.y+1.25,.061,4.1,.061,t),u(h,g+_*.246,m.y+2.1,.51,2.25,.025,p,-_*.3),u(h,g,m.y+.54,.133,.25,.19,i)}}const d=[];return a.forEach((h,m)=>{const _=new Pt;for(const[g,f]of h){const v=new Ko(c,g,f.length);v.receiveShadow=!0,v.castShadow=g!==i,f.forEach((S,b)=>v.setMatrixAt(b,S)),_.add(v)}s.add(_),d.push({group:_,s:m*l})}),h=>{for(const m of d)m.group.visible=m.s>h-85&&m.s<h+135}}function Ix(s,e,t){const n=Ks(55112),i=new Et(new Sl(240,48,24),new ln({uniforms:{...t,clouds:{value:e},mist:{value:s.fog.color}},depthWrite:!1,side:nn,vertexShader:`varying vec3 ray;
  void main(){ray=position;vec4 c=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=c.xyww;}`,fragmentShader:`
  varying vec3 ray;
  uniform sampler2D clouds;uniform vec4 storm;uniform vec3 mist;
  float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
   vec2 i=floor(p),t=fract(p);t=t*t*(3.-2.*t);
   return mix(mix(hash(i),hash(i+vec2(1,0)),t.x),mix(hash(i+vec2(0,1)),hash(i+1.),t.x),t.y);
  }
  float fbm(vec2 p){
   return .52*noise(p)+.26*noise(p*2.1)+.13*noise(p*4.22)+.063*noise(p*9.)+.033*noise(p*21.2);
  }
  void main(){
   vec3 r=normalize(ray);
   vec2 dir=normalize(r.xz);
   float y=max(.005,r.y);
   vec2 uv=vec2(fract(.56+atan(r.x,-r.z)*.15915+.00093*storm.x),.524+asin(y)*.299);
   vec3 photo=texture2D(clouds,uv).rgb;
   float grey=dot(photo,vec3(.26,.55,.19));
   float vapor=fbm(r.xz*1.45/(y+.12)+vec2(storm.x*.027,.0));
   vec3 sky=mix(vec3(.157,.19,.247),vec3(.47,.544,.60),clamp(grey*.43+vapor-.26,0.,1.));
   sky*=.52+.74*vapor;
   sky+=vec3(1.,.73,.51)*pow(max(0.,dot(r,normalize(vec3(-.28,.13,-1.)))),16.)*.55;
   sky*=1.+storm.z*2.14;
   sky=mix(mist*1.36,sky,smoothstep(.01,.48,y));
   for(int i=0;i<3;i++){
    float f=float(i);
    vec2 m=dir*(3.+1.8*f)+cameraPosition.xz*(.001+.0013*f)+66.*f;
    float altitude=fbm(m)*.42+.072-.061*f+noise(m*101.)*.012;
    float a=smoothstep(0.,.14,altitude-r.y);
    vec3 ridge=mix(mist*(.96-.108*f),mist*1.13,a*.49+.25*noise(m*3.));
    sky=mix(sky,ridge,1.-smoothstep(altitude-.002,altitude+.001,r.y));
   }
   // Low ridgelines emerge between the cloud banks below the high peaks.
   for(int j=0;j<2;j++){
     float k=float(j);
     vec2 q=dir*(3.9+k*1.6)+cameraPosition.xz*(.0024+.0014*k)+vec2(16.,44.*k);
     float tree=noise(q*104.)*.009+noise(q*49.)*.009;
     float ridge=fbm(q)*.45-.203-.115*k+tree;
     float veil=fbm(vec2(q.x+q.y,r.y*5.)+vec2(.006*storm.x,0.));
     float below=clamp((ridge-r.y)*5.,0.,1.);
     vec3 side=mist*(.31-.16*k+veil*.48+below*.14+.12*fbm(q+vec2(r.y*1.4,0.)));
     float bank=smoothstep(.14,.78,veil+.27*below);
     sky=mix(sky,mix(side,mist,bank*.73),1.-smoothstep(ridge-.001,ridge+.001,r.y));
   }
   gl_FragColor=vec4(sky,1.);
  }`}));i.frustumCulled=!1,i.renderOrder=20,s.add(i);const r=new lf,o=26500;r.setAttribute("position",new tt([-1,0,0,1,0,0,-1,1,0,1,1,0],3)),r.setIndex([0,1,2,2,1,3]),r.setAttribute("drop",new zs(Float32Array.from({length:o*4},n),4)),r.instanceCount=o;const a=new Et(r,new ln({transparent:!0,depthWrite:!1,side:_t,forceSinglePass:!0,uniforms:{...t,flow:{value:new G}},vertexShader:`attribute vec4 drop;uniform vec4 storm;uniform vec3 flow;uniform vec2 heading;
  varying float alpha;varying vec2 band;
  void main(){
   vec3 size=vec3(41.,21.,41.);
   vec3 v=vec3(4.8,-19.-drop.w*9.,1.9);
   vec3 pos=mod(drop.xyz*size+v*storm.x+vec3(flow.x,0.,flow.y)-cameraPosition+size*.5,size)-size*.5;
   vec3 r=vec3(heading.x,0.,heading.y);
   vec3 streak=vec3(v.x*storm.y*1.68,v.y,v.z*(.84+sin(storm.x*.65)))-r*flow.z;
   float len=length(pos);
   float drip=step(.96,drop.w);
   float canopy=mix(1.-storm.w*.5,1.,smoothstep(5.,12.,abs(pos.x)));
   alpha=(.136+.229*drop.w*drop.w)*smoothstep(.83,4.,len)*(1.-smoothstep(13.,22.,len))*mix(canopy,1.,drip);
   float width=(.00274+len*.000457)*(1.+drip);
   vec4 p=modelViewMatrix*vec4(cameraPosition+pos+streak*position.y*mix(.013,.023,drop.z),1.);
   p.x+=position.x*width;
   band=position.xy;
   gl_Position=projectionMatrix*p;
  }`,fragmentShader:`varying float alpha;varying vec2 band;uniform vec4 storm;void main(){
   float fade=(1.-abs(band.x))*(1.-abs(band.y*2.-1.));
   gl_FragColor=vec4(vec3(.70,.824,.91)*(1.+storm.z*3.),alpha*fade);
  }`}));a.frustumCulled=!1,a.renderOrder=80,s.add(a);const l=[];for(let g=0;g<7;g++){const f=[];let v=new G(g===0?0:(n()-.5)*10,g===0?3:23+n()*42,0);for(let b=0;b<42;b++)f.push(v.clone()),v.x+=(n()-.49)*4+(g?g%2?.52:-.67:.09),v.y+=g?1.12:2.67,v.z+=n()-.5;const S=new Et(new jo(new Ml(f),76,g?.045:.164,4,!1),new Ui({color:16777215,fog:!1,transparent:!0,depthWrite:!1}));s.add(S),l.push(S)}let c=-20,u=6.4,p=!1,d=!1;const h=new G,m=a.material.uniforms.flow.value;function _(g,f,v,S){const b=g.s;let A=.67+.18*Math.sin(f*.51)+.117*Math.sin(f*1.44),P=.814+.136*Math.sin(f*.183+4)+.047*Math.cos(f*1.42);b<155&&(p=!1,d=!1),b>2760&&(P=Fe(P+(b-2760)*.003)),f<c&&(c=-25,u=f+6.4);const L=g.v>0&&b>=213&&b<242&&!p,C=b>2850&&!d;if(L||C||f>=u){C&&(d=!0),L&&(p=!0),c=f,u=f+7.4+n()*13;const O=Se.at(b+112,L?10:C?-4:(n()-.5)*76);h.set(O.x,g.p.y-3,O.z),S(L?726:580+n()*1320)}const E=f-c,M=Fe(Math.exp(-E*8)+.86*Math.exp(-Math.abs(E-.177)*28)+.38*Math.exp(-Math.abs(E-.32)*45));for(const O of l)O.position.copy(h),O.visible=M>.18,O.material.opacity=M,O.material.color.setRGB(3.3,4.5,6.1);const w=Pl(b);return t.storm.value.set(f,A,M,w),m.set(-1.2*Math.sin(f*.51),2.7*Math.sin(f*.38),g.v),r.instanceCount=Math.floor(o*P),{rain:P,wind:A,flash:M,thunder:E===0}}return{update:_}}const{abs:Ga,cos:Tf,sin:$c,PI:Fr,min:Dx}=Math,Il=(s,e,t)=>new G(s,e,t),xh=(s,e,t,n)=>Il(s.x+e,s.y+t,s.z+n),On=[-1,1];function yh(s){const e=document.createElement("canvas"),t=s==="plate",n=e.height=512,i=e.width=t?1536:256,r=e.getContext("2d");if(r.fillStyle=t?"#143a36":"#f2a22a",r.fillRect(0,0,i,n),t)r.fillStyle="#d5d1b6",r.textAlign="center",r.font='bold 252px "PingFang TC", sans-serif',r.fillText("龍　瀑　橋",i/2,283),r.font="bold 92px Arial",r.fillText("L O N G P U    /    0 7",i/2,434),r.lineWidth=13,r.strokeStyle="#e1dcc5",r.strokeRect(21,21,i-42,n-42);else{r.fillStyle="#161a1b";for(let l=-1;l<5;l++)r.beginPath(),r.moveTo(0,l*144),r.lineTo(i,l*144+127),r.lineTo(i,l*144+202),r.lineTo(0,l*144+75),r.fill();r.lineWidth=11,r.strokeStyle="#ece6d5",r.strokeRect(7,7,i-14,n-14)}const o=Ks(1943);for(let l=0;l<9600;l++){let c=i*o(),u=n*o(),p=Dx(c,i-c,u,n-u);r.fillStyle=o()>.3?"#332f2a56":"#b8b29348";let d=o()*(p<23?9:3.3);r.fillRect(c,u,d,d*.8)}for(let l of[.075,.925])for(let c of[.09,.91])r.fillStyle="#101d1c",r.beginPath(),r.arc(i*l,n*c,10,0,2*Fr),r.fill(),r.fillStyle="#867d6a",r.beginPath(),r.arc(i*l,n*c-3,7,0,2*Fr),r.fill();const a=new ml(e);return a.colorSpace=Mt,a.anisotropy=4,new Ut({map:a,emissiveMap:a,emissive:16777215,emissiveIntensity:t?.16:.33,roughness:.36,side:_t})}function Ux(s,e,t=!0){const n=[],i=[],r=[],o=[];function a(d,h,m,_,g,f=1,v=1,S=0,b=0){const A=n.length/3;for(const P of[d,h,m,_])n.push(P.x,P.y,P.z),r.push(g,g,g);i.push(S,b,S+v,b,S+v,b+f,S,b+f),o.push(A,A+1,A+2,A,A+2,A+3)}function l(d,h){const m=h.clone().sub(d),_=m.length();m.normalize();const g=Il(0,1,0);Ga(m.y)>.85&&g.set(0,0,1),g.cross(m).normalize();const f=m.clone().cross(g);return{axis:m,across:g,up:f,len:_}}function c(d,h,m,_,g=1){const{across:f,up:v,len:S}=l(d,h),b=(M,w,O)=>M.clone().addScaledVector(f,w*m/2).addScaledVector(v,O*_/2),A=M=>[b(M,-1,-1),b(M,1,-1),b(M,1,1),b(M,-1,1)],P=A(d),L=A(h);let C=Ga(d.x*.316+d.z*.429)%1,E=Ga(h.x*.323+h.z*.561)%1;for(let M=0;M<4;M++){let w=(M+1)%4;a(P[M],P[w],L[w],L[M],g*(M===0?.54:1),S*.158,(M%2?_:m)*.83,C,E)}a(P[0],P[3],P[2],P[1],g*.69,_,m,C,E),a(L[0],L[1],L[2],L[3],g*.68,_,m,C,E)}function u(d,h,m,_=1,g=6,f=!1){const{across:v,up:S,len:b}=l(d,h);function A(C,E){return C.clone().addScaledVector(v,m*Tf(E)).addScaledVector(S,m*$c(E))}let P=A(d,0),L=A(h,0);for(let C=1;C<=g;C++){const E=2*Fr*C/g,M=A(d,E),w=A(h,E);a(P,M,w,L,_,b*.4,.12),f&&(a(d,M,P,d,_*.8),a(h,L,w,h,_)),P=M,L=w}}function p(){if(!n.length)return;const d=new wt;d.setAttribute("position",new tt(n,3)),d.setAttribute("uv",new tt(i,2)),d.setAttribute("color",new tt(r,3)),d.setIndex(o),d.computeVertexNormals();const h=new Et(d,e);h.castShadow=t,h.receiveShadow=!0,s.add(h)}return{beam:c,cable:u,quad:a,commit:p}}function Nx(s,e){const t=new Ut({color:9535089,map:s,bumpMap:s,bumpScale:.036,vertexColors:!0,roughness:.47,side:_t});return t.onBeforeCompile=n=>{Object.assign(n.uniforms,e),n.vertexShader=`varying vec3 timberPos, timberLocal;
`+n.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      timberPos=(modelMatrix*vec4(position,1.)).xyz;
      timberLocal=position;
    `),n.fragmentShader=`uniform vec4 vehicle; uniform vec2 heading; uniform vec4 timberWeather; varying vec3 timberPos,timberLocal;
`+n.fragmentShader.replace("#include <roughnessmap_fragment>",`
      float g=texture2D(map,vMapUv).r;
      float crown=1.-smoothstep(1.9,2.61,abs(timberLocal.x));
      float track=exp(-12.*pow(abs(abs(timberLocal.x)-.99),2.));
      vec3 stain=texture2D(map,timberLocal.xz*vec2(.21,.137)+timberLocal.y*vec2(.13,.08)).rgb;
      float patina=smoothstep(.19,.48,stain.r);
      float wet=clamp(1.31-1.91*g-.47*patina+.17*track,0.,1.);
      float roughnessFactor=mix(.63,.209,wet);
      float edge=smoothstep(2.16,2.558,abs(timberLocal.x));
      float weather=clamp(1.-2.17*stain.r+edge*.32+.22*track,0.,1.);
      diffuseColor.rgb*=mix(vec3(.82,.86,.84),vec3(.26,.34,.19),weather)*mix(.57,1.,patina);
      diffuseColor.rgb*=1.-.31*track;
    `).replace("#include <opaque_fragment>",`
      vec2 delta=timberPos.xz-vehicle.xz;
      vec2 rel=vec2(dot(delta,vec2(-heading.y,heading.x)),dot(delta,heading));
      vec2 closest=abs(rel)-vec2(.90,1.35);
      float grounded=1.-smoothstep(.35,1.5,vehicle.y-timberPos.y);
      vec2 footprint=vec2(rel.x*.58,(rel.y+.34)*.35);
      float ao=clamp(.89*exp(-dot(footprint,footprint))+.78*exp(-dot(closest*vec2(3.6,2.1),closest*vec2(3.6,2.1))),0.,.91)*grounded;
      float beam=step(0.,vehicle.w)*smoothstep(1.85,4.2,rel.y)*exp(-length(vec2(max(0.,abs(rel.x)-.83)*3.5,rel.y-5.))*0.142);
      float aim=1.-smoothstep(.24,.62,abs(rel.x)/(abs(rel.y)+.01));
      float rear=step(0.,vehicle.w)*exp(-abs(abs(rel.x)-.78)*4.-abs(rel.y+2.63)*1.18);
      outgoingLight+=beam*aim*(vec3(.095,.087,.074)+diffuseColor.rgb*vec3(3.9,3.6,2.9));
      outgoingLight+=vec3(1.,.024,.002)*rear*(.17+vehicle.w*.53);
      outgoingLight*=(1.-ao)*mix(.46,.79,patina)*(1.-.27*track)*(1.-.32*edge);
      outgoingLight*=mix(vec3(1.),vec3(.74,.92,.61),.74*edge*(1.-patina));
      float lampDist=length(vec2(abs(timberLocal.x)-2.716,min(abs(timberLocal.z+1.177),abs(timberLocal.z+timberWeather.z-2.49))));
      float lamp=exp(-lampDist*1.98)*(.73+.19*patina+.08*sin(timberWeather.x*16.));
      outgoingLight+=vec3(.121,.047,.011)*lamp*(.33+wet);
      gl_FragColor=vec4(outgoingLight,1.-.103*wet*crown*(1.-ao));
    `)},t}async function Fx(s,e,t={}){const n=await new kr().loadAsync("./forest/camphor-diff.webp");n.colorSpace=Mt,n.wrapS=n.wrapT=_n,n.anisotropy=8;const i={value:new Ze},r={timber:Nx(n,{timberWeather:i,vehicle:t.vehicle||{value:new Ze(0,0,0,0)},heading:t.heading||{value:new Pe(0,-1)}}),iron:new Ut({map:n,color:7760224,metalness:.52,roughness:.37,vertexColors:!0,side:_t}),strand:new Ut({color:4868419,metalness:.64,roughness:.57,vertexColors:!0,side:_t}),warning:yh("hazard"),plate:yh("plate"),amber:new Ut({color:16756539,emissive:16739078,emissiveIntensity:4.8,side:_t}),reflect:new Ut({color:16761176,emissive:16742665,emissiveIntensity:1.6,side:_t})},o=[];for(const[c,u]of e.spans){let L=function(R,U,T,D,N,V,k=!1){const Y=N*(k?-.5:.5);R.quad(_(U-Y,T-V/2,D),_(U+Y,T-V/2,D),_(U+Y,T+V/2,D),_(U-Y,T+V/2,D),1)},C=function(R,U,T,D=.116){const N=V=>_(R,U+V,T);f.cable(N(-.115),N(-.074),D*1.3,1.1,9,!0),A.cable(N(-.077),N(.127),D,1,10,!0),f.cable(N(.126),N(.17),D*1.19,1.08,9,!0);for(let V=0;V<4;V++){const k=Tf(V*Fr/2)*D,Y=$c(V*Fr/2)*D;v.cable(xh(N(-.081),k,0,Y),xh(N(.129),k,0,Y),.009,.86,4)}};var a=L,l=C;const p=new Pt,d=e.base(c);p.name="龍瀑橋",p.position.set(d.x,d.y,d.z),p.rotation.y=-d.a;const h=u-c,m=Ks(9412+c),_=(R,U,T)=>Il(R,e.base(c+T).y-d.y+U,-T),{timber:g,iron:f,strand:v,warning:S,plate:b,amber:A,reflect:P}=Object.fromEntries(Object.entries(r).map(([R,U])=>[R,Ux(p,U,["timber","iron"].includes(R))])),E=Math.round((h+.44)/.297),M=(h+.44)/E;for(let R=0;R<E;R++){const U=(R+.5)*M-.22,T=(m()-.5)*.013,D=(m()-.5)*.008,N=2.645+.066*m();g.beam(_(-N,-.076+T,U+D),_(N,-.076-T,U-D),M-.009,.151,.52+.48*m());for(let V of On){const k=V*(2.016+m()*.06),Y=T*-V*.72;v.cable(_(k,Y-.009,U),_(k,Y+.005,U),.022,.76,5,!0)}}const w=Math.ceil(h/3.46),O=1.83,I=h-O*2;for(let R=0;R<w;R++){const U=h*R/w,T=h*(R+1)/w;g.beam(_(0,-.169,U-.03),_(0,-.169,T+.03),5.23,.071,.088);for(let D of On){for(let k of[0,1]){const Y=D*(.81+k*.357),j=.45+.29*m(),q=.012+m()*.004;g.beam(_(Y,q,U),_(Y,q,T-.008),.343,.023,j);for(let ie of[U+.112,T-.112])v.cable(_(Y,.021,ie),_(Y,.031,ie),.016,.99,5,!0)}for(let k of[.91,2.174])g.beam(_(k*D,-.354,U-.026),_(k*D,-.354,T+.026),.29,.41,.71);g.beam(_(D*2.54,.075,U-.054),_(D*2.54,.075,T+.03),.218,.167,.72);const N=R===0?O+.28:U-.041,V=R===w-1?h-O-.713:T+.032;g.beam(_(2.61*D,.877,N),_(2.61*D,.877,V),.137,.159,.79+.15*m());for(let k of[.365,.587])v.cable(_(2.613*D,k,N),_(2.613*D,k,V),.022,.76);R===0&&(g.beam(_(2.617*D,.378,-.095),_(2.617*D,.378,O-.407),.117,.103,.81),g.beam(_(2.617*D,.378,h-O+.437),_(2.617*D,.378,h+.121),.117,.103,.81)),g.beam(_(2.647*D,-.461,U),_(2.647*D,1.061+m()*.112,U),.181,.171,.93),g.beam(_(2.921*D,-.329,U),_(2.649*D,.675,U),.126,.112,.84),f.beam(_(D*2.648,.723,U),_(D*2.648,.824,U),.212,.2,1.18),f.beam(_(D*2.648,1.031,U),_(D*2.648,1.063,U),.205,.215,1.31),v.cable(_(D*2.54,.767,U),_(D*2.521,.767,U),.044,1.24,6,!0),P.beam(_(D*2.642,.947,U-.103),_(D*2.642,1.034,U-.103),.098,.017)}g.beam(_(-3.112,-.377,U),_(3.112,-.377,U),.297,.241,.82)}for(let R of[O,h-O]){const U=R<.5*h?1:-1;for(let T of On){for(let V of On){const k=R+V*.343;g.beam(_(2.737*T,-7.2,k),_(2.843*T,5.911,k),.398,.417,.899),g.beam(_(3.65*T,-9.15,k),_(2.737*T,-.39,k),.246,.268,.72),g.beam(_(T*2.74,-5.42,k),_(-T*2.74,-.564,k),.244,.235,.8),g.beam(_(2.853*T,3.661,k),_(T*1.381,5.238,k),.249,.258,.83)}for(let V of[.19,1.727,3.6,4.271,5.484]){const k=T*(2.785+V*.011);f.beam(_(k,V-.114,R),_(k,V+.094,R),.491,1.183,1.04);for(let Y of On)v.cable(_(k+Y*.164,V,R-.585),_(k+Y*.164,V,R-.611),.039,1.7,6,!0)}for(let V of[1.184,3.073,5.1])g.beam(_(2.785*T,V,R-.499),_(2.785*T,V,R+.499),.379,.23,.81);const D=T*2.723,N=R-.654;f.beam(_(D,.433,N+.055),_(D,1.649,N+.055),.586,.091,.92),L(S,D,1.04,N,.551,1.187,T>0),f.beam(_(D,1.663,R),_(D,1.663,N-.075),.179,.12,.93),C(D,1.822,N),f.cable(_(2.698*T,5.759,R),_(3.021*T,5.759,R),.227,.93,12,!0);for(let V of[-1,1])v.cable(_(T*2.871+.093*V,5.98,R),_(T*3.693+.17*V,.084,R-9.937*U),.046,1.38,8),g.beam(_(T*3.683+.19*V,-.764,R-9.937*U),_(T*3.683+.19*V,.616,R-9.937*U),.221,.219,.88)}for(let T of[-1,1])g.beam(_(-3.201,5.125,R+T*.341),_(3.201,5.125,R+T*.341),.4,.464,.96);g.beam(_(-3.194,5.583,R),_(3.194,5.583,R),.254,.145,.98),f.beam(_(-1.091,5.164,R-.56),_(1.091,5.164,R-.56),.095,.752,.89),L(b,0,5.164,R-.614,2.116,.701);for(let T of On)C(T*2.83,6.045,R),f.beam(_(T*2.83,5.911,R-.406),_(T*2.83,5.911,R+.405),.286,.147,1.1)}for(let R of On){const U=N=>1.343+4.625*(2*N-1)**2,T=(N,V)=>_(R*2.871+V*.093,U(N),O+N*I),D=Math.round(I/2);for(let N=0;N<D;N++){let V=N/D;for(let j of On)v.cable(T(V,j),T(V+.5/D,j),.053,1.51,8),v.cable(T(V+.5/D,j),T(V+1/D,j),.053,1.51,8);if(N===0)continue;const k=O+V*I,Y=U(V);f.beam(_(R*2.871,Y-.092,k),_(R*2.871,Y+.083,k),.331,.118,1.26),v.cable(_(R*2.871,Y,k),_(R*2.816,-.342,k),.021,1.23),f.cable(_(R*2.816,-.377,k),_(R*2.821,-.192,k),.063,1.21,6,!0),g.beam(_(R*2.984,-.343,k),_(R*1.925,-.343,k),.126,.185,.66)}}for(let R of On)for(let U of On){const T=(R>0?O:h-O)-9.937*R,D=U*3.683;for(let N of[.211,.493])f.beam(_(D,N,T),_(D,N+.076,T),.687,.275,1.27);for(let N of On)v.cable(_(D+N*.193,.56,T-.141),_(D+N*.193,.56,T-.177),.026,1.14,6,!0)}for(const R of[g,f,v,S,b,A,P])R.commit();o.push({group:p,start:c,end:u});for(const R of p.children)R.material===r.timber&&(R.onBeforeRender=()=>{i.value.z=h});s.add(p)}return{update(c,u,p=0){for(const{group:d,start:h,end:m}of o)d.visible=c>h-171&&c<m+33;i.value.x=u,r.amber.emissiveIntensity=5.9+.32*$c(u*17)+p*.45}}}const{sin:vt,cos:pn,abs:cr,pow:Jc,min:Ox,max:No,sqrt:Bx,floor:Wo}=Math,Or=s=>No(0,Ox(1,s)),jn=s=>Or(s)**2*(3-2*Or(s)),Fo=(s,e,t)=>s+(e-s)*t,Mh=s=>s-Wo(s);function zx(s){const n=new Uint8Array(262144);for(let r=0;r<65536;r++)n[4*r]=97,n[4*r+1]=114,n[4*r+2]=s()*255,n[4*r+3]=255;for(let r=4;r<=256;r*=2){const o=Float32Array.from({length:r*r},()=>s()-.5),a=(l,c)=>o[c%r*r+l%r];for(let l=0;l<256;l++)for(let c=0;c<256;c++){const u=c*r/256,p=l*r/256,d=Wo(u),h=Wo(p),m=jn(Mh(u)),_=jn(Mh(p)),g=Fo(Fo(a(d,h),a(d+1,h),m),Fo(a(d,h+1),a(d+1,h+1),m),_),f=4*(l*256+c);n[f]=Or((n[f]+125*g*Jc(4/r,.51))/255)*255,r>=16&&(n[f+1]=Or((n[f+1]+117*g*Jc(16/r,.39))/255)*255)}}const i=new Br(n,256,256,cn);return i.wrapS=i.wrapT=_n,i.generateMipmaps=!0,i.minFilter=Pn,i.magFilter=Rt,i.needsUpdate=!0,i}class lr{pos=[];uv=[];tint=[];faces=[];vertex(e,t,n,i,r,o=1,a=1,l=1){this.pos.push(e,t,n),this.uv.push(i,r),this.tint.push(o,a,l)}link(e){const t=this.pos.length/3-1;this.faces.push(t-e-1,t-e,t-1,t-1,t-e,t)}mesh(e,t){const n=new wt;n.setAttribute("position",new tt(this.pos,3)),n.setAttribute("uv",new tt(this.uv,2)),n.setAttribute("color",new tt(this.tint,3)),n.setIndex(this.faces),n.computeVertexNormals();const i=new Et(n,t);return e.add(i),i}}const wf=`
  varying vec2 coords;
  varying vec3 tint;
  varying vec3 local;
  uniform float time;
  uniform float gust;
  uniform float flash;
  uniform sampler2D noiseMap;
`,kx=wf+`
  #include <fog_pars_vertex>
  void main(){
    tint=color;coords=uv;local=position;
    vec3 p=position;
    #ifdef MIST
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
      float f=fract(time*color.y+color.z);
      mvPosition.xy+=(uv-.5)*color.x*(.56+.95*f)+vec2(gust*f*3.,f*3.);
      tint.x=sin(f*3.14159);
    #else
      #ifdef RIVER
        p.y+=.21*sin(p.x*1.7-p.z*.47+time*5.)+.15*sin(p.z*1.8-p.x*.86+time*3.1);
      #else
        float age=tint.x-time;
        p.x+=.082*sin(age*5.+p.z*7.)+.11*gust*tint.x*tint.x;
        p.z+=.075*cos(age*7.-p.x*5.);
      #endif
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
    #endif
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
  }`,Vx=wf+`
  #include <fog_pars_fragment>
  void main(){
    vec3 c;
    float a;
    #ifdef MIST
      vec2 uv=coords-.5;
      float q=texture2D(noiseMap,coords*.65+tint.z+vec2(time*.025,-time*.05)).r;
      a=max(0.,1.-4.*dot(uv,uv))*tint.x*(.032+q*.36);
      c=vec3(.42,.489,.53);
    #else
      #ifdef RIVER
        vec2 st=coords+vec2(time*.62,-time*.38);
        vec3 q=texture2D(noiseMap,st).rgb;
        float wake=texture2D(noiseMap,st*.63+q.rr*.12+vec2(.15,-.45)*time).g;
        float white=smoothstep(.69,1.01,.48*q.r+.47*q.g+.42*wake+.1*q.b+.17*tint.y);
        float plunge=1.-smoothstep(3.,18.,length(local.xz-vec2(0.,15.)));
        c=mix(vec3(.027,.062,.067),vec3(.32,.378,.395),white*.86+plunge*.45)*(1.-.55*tint.x);
        a=1.;
      #else
        // Conserving parcel travel time rather than translating a texture at
        // constant vertical speed stretches the ripples with gravity.
        float travel=tint.x-time;
        float w=coords.x;
        float span=coords.y;
        float x=local.x*.202+tint.y;
        vec2 st=vec2(x,travel*.31);
        vec3 base=texture2D(noiseMap,st*vec2(.36,.63)).rgb;
        vec2 bend=vec2(base.r-.4,base.g-.43);
        vec3 q=texture2D(noiseMap,st*vec2(1.3,.57)+bend*.13).rgb;
        float strands=texture2D(noiseMap,vec2(x*1.93+q.g*.079,travel*.076)).g;
        float surface=texture2D(noiseMap,vec2(local.x*.132+base.r*.11,local.y*.041+travel*.038)).g;
        float turbulence=texture2D(noiseMap,vec2(x*.68+bend.x*.35,travel*.47)).g;
        float white=clamp((.52*q.r+.66*strands+.24*base.g+.12*q.b+.41*turbulence)*1.31-.48,.07,1.18);
        float edge=smoothstep(.0,.27,min(w,1.-w)+.21*(q.r-.31));
        float aeration=smoothstep(.04,.57,span);
        float plume=smoothstep(.71,1.,span);
        c=mix(vec3(.059,.108,.126),vec3(.864,.937,1.02),white*(.58+.32*aeration)+.1*plume);
        c*=mix(.36,1.25,smoothstep(.1,.74,surface))*(.78+.32*tint.z);
        a=edge*(.16+.64*white+.11*plume)*tint.z*(.74+.49*turbulence);
      #endif
    #endif
    if(a<.012)discard;
    gl_FragColor=vec4(c*(1.+1.84*flash),a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;async function Hx(s,e){const t=new Pt;t.name="雲瀑溪谷";const n=e.base(304);t.position.set(n.x+35*pn(n.a),n.y,n.z+35*vt(n.a)),t.rotation.y=-n.a-.485,s.add(t);let i=199112;const r=()=>(i=Math.imul(i,1664525)+1013904223>>>0)/4294967296,o=new kr,[a,l,c]=await Promise.all(["terrain/stone.jpg","terrain/stone-n.jpg","forest/leaf.webp"].map(I=>o.loadAsync("./"+I)));a.colorSpace=c.colorSpace=Mt;for(const I of[a,l])I.wrapS=I.wrapT=_n;const u=new Ut({map:a,normalMap:l,normalScale:new Pe(.43,.43),roughness:.65,metalness:.028,vertexColors:!0,side:_t}),p=new nf({map:c,alphaTest:.31,vertexColors:!0,side:_t}),d={...Yh.clone(Me.fog),time:{value:0},flash:{value:0},gust:{value:.5},noiseMap:{value:zx(r)}};function h(I={}){const R=new ln({vertexShader:kx,fragmentShader:Vx,vertexColors:!0,uniforms:d,defines:I,transparent:!I.RIVER,depthWrite:!!I.RIVER,side:_t,fog:!0});return R.forceSinglePass=!0,R}const m=new lr,_=new lr,g=new lr,f=new lr,v=new lr;function S(I){return 35.2+.67*vt(I*1.1)+.39*pn(I*.52)+jn((cr(I)-4)/7)*(5+4.6*vt(I*.19)+1.3*vt(I*.79))-38*jn((-I-14)/15)+11*jn((I-9)/24)}function b(I,R){const U=cr(I)*.12,T=.69*vt(I*.21+R*.31)+.36*pn(I*.31-R*.2),D=6.4*jn((16-R+T)*.83)+3.9*jn((-2-R+T)*.4),N=1.9*vt(I*.38+.11*R)+1.31*pn(I*.97-.023*R)+.54*vt(I*2.3-.31*R),V=1.75*vt(R*.34+I*.2)+.72*vt(R*1.7-I*.6)+.21*vt(R*4.26+I*1.82);return-3+D+T+(.76+U*.09)*(N+V)+1.6*vt(I*.11-R*.1)+No(0,I-9)*.54}const A=185,P=106;for(let I=0;I<=P;I++)for(let R=0;R<=A;R++){const U=-30+R/A*106+(r()-.5)*.28,T=Fo(-16,S(U),I/P)+.37*(r()-.5),N=b(U,T)+(r()-.5)*.37,V=Or(.4+.52*vt(.22*U+.37*T)+.29*pn(.93*T+.27*U)+r()*.23),k=(.58+.27*pn(U*.47-T*.24)+.23*r())*(.75+.3*jn((T+12)*.08));m.vertex(U,T,N,U*.143+.08*vt(T*.41),T*.117+N*.013,k*(.67-.3*V),k*(.68+.17*V),k*(.72-.25*V)),R&&I&&m.link(A+1)}function L(I,R,U,T,D,N){const V=r()*9,k=7;for(let Y=0;Y<=5;Y++)for(let j=0;j<=k;j++){const q=j/k*2*Math.PI,ie=Jc(vt(Y/5*Math.PI),.63)*(1+.105*pn(q*3+Y*.9+V)+.111*vt(q*4-Y*.5)),fe=I+ie*T*pn(q)+T*.24*pn(Y/5*Math.PI)*vt(V),J=R+D*(-pn(Y/5*Math.PI)*.88+.38*pn(q+V)*ie),W=U+N*ie*vt(q),ee=.37+.09*pn(V)+.31*Y/5;m.vertex(fe,J,W,j/k+V,Y/5*.81,ee*.52,ee*.74,ee*.59),j&&Y&&m.link(k+1)}}for(let I=0;I<153;I++){const R=-24+r()*87,U=-11+r()*(S(R)+10),T=.53+r()*3.1;L(R,U,b(R,U)-.63,T,T*(.48+.84*r()),T*.78)}const C=[];for(let I=0;I<103;I++){const R=-73+r()*139,U=10+r()*56,T=R*.51+U-14,D=cr(T)<8?r()*1.26:.8+r()*2;L(R,-11.63,U,D*1.9,D,D*1.47),C.push([R,U,D])}function E(I,R,U,T,D,N,V,k,Y){const[j,q,ie,fe]=k;for(let J=0;J<2;J++)for(let W=0;W<2;W++){const ee=(W-.5)*T;_.vertex(I+pn(N)*ee+J*V,R+J*D,U+vt(N)*ee+J*cr(V),(j+ie*W)/2048,1-(q+fe*(1-J))/2048,Y*(.55+.25*J),Y*(.66+.33*J),Y*(.56+.18*J)),W&&J&&_.link(2)}}for(let I=0;I<195;I++){const R=-27+r()*98;if(cr(R)<5.6)continue;const U=4.5+11*r(),T=b(R,S(R))-r()*7,D=[r()<.5?7:690,8,662,1009],N=S(R)-2;for(let V=0;V<3;V++)E(R,N,T,U*.78,U,V*1.047+r()*.43,r()-.5,D,.46+r()*.47)}for(let I=0;I<1390;I++){const R=-26+r()*85,U=-8+r()*(S(R)+8),T=b(R,U)+.12,D=.88+r()*4.2,N=.43+r()*.75;if(r()<.4)for(let k=-1;k<=1;k++)E(R,U,T,D*.28,-D*(.6+r()*.5),r()-.5,k*D*.34,[76,1124,177,874],N);else for(let k=-1;k<=1;k++)E(R,U,T,D*.78,D*.84,r()*1.7-.85,k*D*.4,[1032,1544,496,496],N)}m.mesh(t,u),_.mesh(t,p);function M(I,R,U,T,D,N,V,k){const q=r()*12;for(let ie=0;ie<=23;ie++)for(let fe=0;fe<=8;fe++){const J=ie/23,W=fe/8,ee=W-.5,se=Bx(2*T/9.81)*J,oe=.79+.16*vt(q+W*9)+.61*J*J,he=I+V*J+D*ee*oe+.36*vt(q*7.4+J*9)*J,We=R-T*J*J+.19*vt(W*4+q),H=U+N*J+.31*vt(4*W+q)+.38*vt(9*W+q+2*J)+.08*vt(32*W+q);f.vertex(he,We,H,W,J,se,q,k),fe&&ie&&f.link(9)}}function w(I,R,U,T,D,N,V,k){M(I,R,U,T,D,N,V,.66);for(let Y=0;Y<k;Y++){const j=(r()-.5)*D,q=.29+r()*D*.33;M(I+j,R+r()*.43,U+r()*1.73-.27,T+.63*r(),q,N*(.78+r()*.65),V+r()*3.19-1.65,.43+.55*r())}for(let Y=0;Y<44;Y++){const j=I+V+(r()-.5)*D*1.7,q=R-T-1+r()*1.96,ie=U+N+1.4+r()*2.14,fe=r(),J=2.35+6.4*r(),W=.17+.35*r();for(let ee=0;ee<4;ee++)v.vertex(j,q,ie,ee%2,Wo(ee/2),J,W,fe);v.link(2)}}w(.78,35.55,-1.34,20.95,8.68,6.75,-1.71,16),w(-2.74,15.34,5.4,27.76,6.83,7.94,-2.98,14),w(2.38,15.34,4.94,27.76,3.52,6.72,1.72,9),w(-11.47,28.3,-4.8,14.29,2.49,9.21,1.04,6),w(-10.57,14.72,4.48,27.15,3.38,7.24,-.48,7),w(9.32,19.21,-1.5,32,2.17,11.61,.93,5);for(let I=0;I<=55;I++)for(let R=0;R<=88;R++){const U=-184+R*3.19,T=26-U*.51+(I-27.5)*4.35;let D=0,N=0;for(const[V,k,Y]of C){const j=U-V,q=T-k,ie=((j+2.1*Y)**2*.38+(q-Y)**2)/(Y*Y+1),fe=(j*j+q*q*1.62)/(Y*Y+1);D=No(D,1-jn(fe/12)),N=No(N,1-jn(ie/22))}g.vertex(U,-11.65,T,U*.16,T*.18,D,N,0),R&&I&&g.link(89)}g.mesh(t,h({RIVER:1})),f.mesh(t,h()).renderOrder=0,v.mesh(t,h({MIST:1})).renderOrder=1;function O(I,R,U,T){t.visible=I>69&&I<411,d.time.value=R,d.gust.value=U,d.flash.value=T}return{update:O,root:t}}const{sin:Jt,cos:mn,abs:So,max:Wa,exp:Sh}=Math;async function Gx(){const s=document.querySelector("#view"),e=new ev({canvas:s,antialias:!1,powerPreference:"high-performance",preserveDrawingBuffer:location.search.includes("lab")&&!location.search.includes("benchmark")});e.info.autoReset=!1,e.toneMapping=Ah,e.toneMappingExposure=.964;const t=new dp,n=new en(56,16/9,.086,370),i=Sx(),r=new af(16773321,49,26,.52,.78,1.8);r.position.set(0,1.88,-.54),r.target.position.set(0,.2,-11.2),i.root.add(r,r.target),t.add(i.root);const o={vehicle:{value:new Ze},heading:{value:new Pe},storm:{value:new Ze}},[a,l,c]=await Promise.all([Pv(t,e),Rv(t,Se),Hx(t,Se)]),[u,p]=await Promise.all([gx(t,a,o),Fx(t,Se,o)]),d=Lx(t),h=Ix(t,a.clouds,o),m=Ax(t),_=_x(e,n);let g=0,f=0,v=0,S=0,b=!0,A="";const P=new G,L=(M,w,O)=>{(b||O!==A)&&_.reset();const I=w.time,R=M.body?M.body.v.length():So(M.v),U=M.s,T=w.dt,D=M.p,N=O!==A||b?1:1-Sh(-8*T);A=O,b=!1;const V=Se.base(U+13),k=Se.base(U-5),Y=Fe((V.y-k.y)/18,-.195,.195),j=Math.atan2(Jt(M.a-D.a),mn(M.a-D.a)),q=M.body?D.a:D.a+.69*j+.073*M.rate;g+=Math.atan2(Jt(q-g),mn(q-g))*N,v=Lt(v,Y,N),f=Lt(f,M.body?Lt(D.y,M.y,.38):M.y,N),S=Math.max(w.impact,w.land,S*Sh(-T*7));const ie=S*.088+R*37e-5+Math.min(1,So(M.vy-Y*R))*.008,fe=n.aspect;let J=54+R*.31;if(O==="hero"){const W=fe<1,ee=D.a+(W?.34:.592)+.054*Jt(.198*I),se=W?8.4:7.9*Wa(1,1.67/fe);n.position.set(D.x-Jt(ee)*se,M.y+1.58+mn(.32*I)*.13,D.z+mn(ee)*se);const oe=W?-.31:fe>1.17?Math.min(2.48,fe*.92):0;P.set(D.x-oe*mn(ee),M.y+(W?1.85:fe<1.17?3.96:1.26),D.z-oe*Jt(ee)),J=40}else if(O==="hood")J=68+R*.24,n.position.set(0,1.443,-.794).applyMatrix4(i.root.matrixWorld),P.set(D.x+Jt(M.a)*11,M.y+.63+Lt(v,M.pitch,.58)*11+ie*Jt(I*58),D.z-mn(M.a)*11);else{const W=7.15+.036*R,ee=Wa(k.y+1.55,f+2.93-v*6.9+(M.body?.24:.13*So(M.roll)));n.position.set(D.x-Jt(g)*W,ee+ie*mn(I*63),D.z+mn(g)*W);{const oe=(n.position.x-k.x)*mn(k.a)+(n.position.z-k.z)*Jt(k.a),he=k.w-.5,We=Fe(oe,-he,he)-oe;n.position.x+=We*mn(k.a),n.position.z+=We*Jt(k.a)}const se=g+.29*Math.atan2(Jt(V.a-g),mn(V.a-g));P.set(D.x+Jt(se)*5.66+ie*Jt(I*38),f+.99+v*4.75,D.z-mn(se)*5.66)}n.fov=J+(fe<1.16?9:0),O==="hero"&&fe<1&&(n.fov=Wa(49,2*Math.atan(.27/fe)*180/Math.PI)),n.updateProjectionMatrix(),n.lookAt(P),O!=="hero"&&n.rotateZ((M.body?0:M.roll*(w.hood?.68:.105)+Fe(M.rate,-.64,.64)*.037)+ie*.04*Jt(I*42))};function C(M,w,O,I){const{s:R,p:U,a:T}=M,D=w.time,N=i.root;M.body?(N.quaternion.copy(M.body.q),N.position.set(0,-Bi,0).applyQuaternion(M.body.q).add(M.body.center)):(N.rotation.set(M.pitch,-T,M.roll,"YXZ"),N.position.set(U.x,M.y,U.z)),N.updateMatrixWorld(),w.car=N,o.vehicle.value.set(U.x,M.y,U.z,M.body?-1:w.brake),o.heading.value.set(Jt(T),-mn(T)),Object.assign(w,h.update(M,D,w.dt,I)),a.tick(R,D,w.flash,w.rain),l.update(R,D,w.wind,w.flash),c.update(R,D,w.wind,w.flash),p.update(R,D,w.flash),u(R),d(R),i.update({...w,spin:M.spin,steer:M.steer,travel:M.wheels.map(V=>V.travel)}),m.update(w),L(M,w,M.crash?"chase":O),_.render(t,So(M.v),D,N,w)}function E(M,w,O=1){n.aspect=M/w,e.setSize(Math.round(M*O),Math.round(w*O),!1),_.resize(s.width,s.height)}return{renderer:e,scene:t,car:i,camera:n,fx:_,draw:C,resize:E,light:a,vars:o,reset(){b=!0,m.reset()}}}const{sin:hi,cos:Li,atan:Wx,abs:Ii,sign:Xx,min:Xa,max:En,tanh:qx,exp:As}=Math,ur=(s,e,t,n)=>Lt(s,e,1-As(-n*t)),qa=[0,640,445,325,253,206,173];class Yx{constructor(){this.reset(0)}reset(e=0,t=0){const n=Se.at(e,t);Object.assign(this,{s:e,d:t,y:n.y,a:n.a,v:0,lateral:0,rate:0,steer:0,roll:0,pitch:0,vy:0,pr:0,rr:0,side:0,forward:0,slip:0,spin:0,rpm:1100,gear:1,shift:0,skid:0,body:null,rub:null,cooldown:0,slide:0,scrape:0,hitSide:0,settled:0,flip:0,crash:0,impact:0,land:0,contacts:4,wheels:Array.from({length:4},(i,r)=>({r:r%2?.94:-.94,f:r<2?1.39:-1.39,travel:0,contact:!0,slip:0}))}),this.poll(),this.y=this.wheels.reduce((i,r)=>i+r.y*.25,0),this.pitch=(this.wheels[0].y+this.wheels[1].y-this.wheels[2].y-this.wheels[3].y)/5.56,this.roll=(this.wheels[1].y+this.wheels[3].y-this.wheels[0].y-this.wheels[2].y)/3.76,this.poll()}poll(){const e=Se.at(this.s,this.d),t=this.a-e.a;this.p=e,this.e=t;for(const n of this.wheels){const i=this.s+n.f*Li(t)-n.r*hi(t),r=this.d+n.r*Li(t)+n.f*hi(t),o=Se.at(i,r);n.x=e.x+n.f*hi(this.a)+n.r*Li(this.a),n.z=e.z-n.f*Li(this.a)+n.r*hi(this.a),n.depth=o.depth,n.shoulder=nt(Ii(r)-o.w,-.52,.72),n.y=o.y,n.travel=Fe(n.y-(this.y+n.f*this.pitch+n.r*this.roll),-.235,.22),n.contact=n.travel>-.232}}tick(e,t,n){if(this.cooldown=En(0,this.cooldown-e),this.scrape*=As(-e*15),this.body)return gv(this,e);this.poll();const{p:i,e:r,wheels:o}=this,a=Ii(this.v),l=Xx(this.v),c=t.hand?1:0;let u=t.gas,p=t.brake;this.v<-.35?(u=-t.brake,p=t.gas):a<.36&&t.brake&&!t.gas&&(u=-t.brake,p=0);const d=this.gear;this.shift=En(0,this.shift-e),u<0?this.gear=-1:this.gear<0&&this.v>=-.35?this.gear=1:!this.shift&&d>0&&(a*qa[d]>7120&&d<6&&this.gear++,a*qa[d]<3960&&d>1&&this.gear--,d!==this.gear&&(this.shift=.18)),this.rpm=ur(this.rpm,Fe(En(990+Ii(u)*1700,a*(qa[this.gear]||730))+this.slip*u*790,950,7930),14,e);const h=.53/(1+.00295*a*a);this.steer=ur(this.steer,t.turn*h,t.turn===0?13:6.8,e);let m=0,_=0,g=0,f=0,v=0,S=0,b=0,A=0;const P=u*(u<0?4.5:7.55/(1+.00118*a*a))*(this.shift?.38:1),L=Xa(a/e,p*10.1+c*5.8+.59+.00235*a*a),C=P-l*L;for(const I of o){const R=I.f>0,U=R?this.steer:0,T=Fe(I.depth*5.25),D=I.travel,N=Fe((D-(I.last??D))/e,-1.9,1.9);I.last=D;const V=I.contact?Fe(9.81+D*138+N*(N>0?7.9:10.8),0,41)*.25:0;m+=V,v+=I.f*V,S+=I.r*V,I.contact&&A++;const k=T*nt(a,4,23),Y=((i.bridge?1.02:1.16)-.165*n-.41*I.shoulder)*(1-.76*k)*(R?1:1-.7*c-.13*this.skid),j=En(.001,Y*Xa(4.4,V*.62+1.05)),q=Wx((this.lateral+I.f*this.rate)/En(3.4,a))-U*Fe(this.v/3,-1,1),ie=Fe(C*.25,-j,j),fe=-j*qx(q*(R?10.2:12.9))*Math.sqrt(En(.3,1-.76*(ie/j)**2)),J=Xa(9,T*a*a*.015)*(R?1:.61)*l,W=ie-J-I.shoulder*this.v*.069;I.slip=Fe(Ii(q)*2.8+k*.9+c*(R?0:.8)),b=En(b,k),I.contact&&(_+=W-fe*hi(U),g+=fe*Li(U)+ie*hi(U),f+=(fe*Li(U)+ie*hi(U))*I.f-W*I.r)}this.contacts<2&&A>=2&&(this.land=En(this.land,Fe(-this.vy*.24))),this.contacts=A,this.skid=En(b,this.skid*As(-e*2.65)),this.slip=ur(this.slip,Fe(Ii(this.lateral)*.23+Ii(this.rate)*.32+c*.8+b*.38)*nt(a,1,9),11,e),this.forward=ur(this.forward,_,8,e),this.side=ur(this.side,g,8,e),this.pr+=e*((v+this.forward*.58)/1.74-this.pr*3.3),this.rr+=e*((S+this.side*.52)/.92-this.rr*4.8),this.pitch=Fe(this.pitch+e*this.pr,-.49,.49),this.roll=Fe(this.roll+e*this.rr,-.48,.48),this.vy+=e*(m-9.81),this.y+=e*this.vy;const E=Fe(this.pitch,-.2,.2);this.v=Fe(this.v+e*(_+this.rate*this.lateral-9.81*E*nt(a,.3,1.9)),-8.4,43),a<.23&&Ii(u)<.01&&(this.v=0),this.lateral+=e*(g-this.rate*this.v-this.lateral*(.34+1.78*(1-nt(a,1,8)))),A||(this.rr*=As(-e*3.21),this.pr*=As(-e*1.32));const M=En(1.32,Ii(this.rate)*As(-e*3.2));this.rate=Fe(this.rate+e*(f/1.74-this.rate*(1.01-.53*c)-this.rate*En(0,a-9)*.034),-M,M),this.spin+=this.v*e/.435,this.a+=e*this.rate;const w=this.v*Li(r)-this.lateral*hi(r),O=this.v*hi(r)+this.lateral*Li(r);this.s=En(-3,this.s+w*e/Fe(1-this.d*(Se.base(this.s+.5).a-Se.base(this.s-.5).a),.7,1.3)),this.d+=O*e,fv(this,e)}}const hr=s=>Math.max(0,Math.min(1,s)),Af=Math.PI*2;function bh(s,e,t){const n=s.createBuffer(1,s.sampleRate*2,s.sampleRate),i=n.getChannelData(0),r=s.sampleRate,o=[1,.82,1.03,.74,.92],a=[0,6e-4,-4e-4,25e-5,-55e-5],l=e?315:98;for(let c=0;c<240;c++){const u=c%5,p=Math.round((c/120+a[u]+24e-5*(t()-.5))*r)+i.length,d=o[u]*(.65+.6*t()),h=.98+.04*t();let m=0;for(let _=0;_<r*.045;_++){let g=_/r;m=m*.56+.44*(t()-.5);const f=Af*g*h;let v=Math.sin(f*l+1.2*(1-Math.exp(-480*g)))*Math.exp(-135*g);v+=(.56*Math.sin(f*(e?525:238))+.38*Math.sin(f*(e?965:401))+m*(e?3.5:1.7))*Math.exp(-280*g),v+=Math.sin(f*(e?1500:723))*Math.exp(-615*g)*.42;const S=d*v;i[(p+_)%i.length]+=S,i[(p+_+Math.round(.0034*r))%i.length]-=S*.23}}for(let c=0;c<i.length;c++)i[c]=Math.tanh(i[c]*1.7);return n}function Kx(s,e){const t=s.sampleRate,n=37,i=.297*n,r=s.createBuffer(2,Math.round(i/16*t),t);for(let o=0;o<2;o++){const a=r.getChannelData(o);for(let l=0;l<n;l++){const c=(.25+.74*e())*(l%5===0?.94:.63),u=Math.floor(l/n*a.length+e()*.0015*t),p=255+e()*124;for(let d=0;d<t*.055;d++){const h=d/t,m=Math.sin(p*h*Af)*Math.exp(-169*h),_=(e()-.5)*Math.exp(-344*h);a[(u+d)%a.length]+=(m*.68+_)*c}}}return r}function Eh(s=null){let e=null,t,n,i,r,o,a,l,c,u,p,d,h,m,_,g,f,v,S,b,A=0,P=!1,L=null,C=0,E=-1,M=0,w=0,O=0,I=[0,0,0,0],R=880567;const U=()=>(R=Math.imul(R,1664525)+1013904223>>>0)/4294967296,T=()=>s?A:e.currentTime,D=(W,ee,se=.035)=>W.setTargetAtTime(ee,T(),se);function N(W,ee=t){const se=e.createGain();return se.gain.value=W,se.connect(ee),se}function V(W,ee=t){if(!W)return ee;const se=e.createStereoPanner();return se.pan.value=W,se.connect(ee),se}function k(W,ee,se,oe){const he=e.createBiquadFilter();return he.type=W,he.frequency.value=ee,he.Q.value=se,he.connect(oe),he}function Y(W,ee,se,oe,he=0,We=1){const H=N(0,V(he)),He=k(ee,se,oe,H),ve=e.createBufferSource();return ve.buffer=W,ve.loop=!0,ve.playbackRate.value=We,ve.connect(He),ve.start(T(),U()*W.duration),(ye,be,$e,Ae=.055)=>{D(H.gain,ye,Ae),D(He.frequency,be,Ae),$e&&D(ve.playbackRate,$e,.026)}}function j(W,ee,se,oe,he,We=0,H="sine",He=.003){const ve=N(0,V(We));if(ve.gain.setValueAtTime(1e-5,W),ve.gain.linearRampToValueAtTime(oe,W+He),ve.gain.exponentialRampToValueAtTime(1e-5,W+he),H==="noise"){const ye=k("lowpass",ee,0,ve);ye.frequency.setValueAtTime(ee,W),ye.frequency.exponentialRampToValueAtTime(se,W+he);const be=e.createBufferSource();be.buffer=o,be.connect(ye),be.start(W,U()*(o.duration-he),he)}else{const ye=e.createOscillator();ye.type=H,ye.frequency.setValueAtTime(ee,W),ye.frequency.exponentialRampToValueAtTime(se,W+he),ye.connect(ve),ye.start(W),ye.stop(W+he)}}function q(){if(e)return!s&&e.state==="suspended"&&e.resume(),v;const W=globalThis.AudioContext||globalThis.webkitAudioContext;if(!s&&!W)return Promise.resolve();e=s||new W,s||e.resume(),i=e.createDynamicsCompressor(),i.threshold.value=-14,i.knee.value=8,i.ratio.value=6,i.attack.value=.002,i.release.value=.15,n=N(P?0:.81,e.destination),i.connect(n),t=N(1.42,k("highpass",31,0,i)),!s&&e.createMediaStreamDestination&&(r=e.createMediaStreamDestination(),n.connect(r));for(const[ee,se,oe]of[[.077,-.7,.13],[.126,.6,.1],[.225,-.4,.059]]){const he=e.createDelay();he.delayTime.value=ee,t.connect(he),he.connect(k("lowpass",1800,0,N(oe,V(se,i))))}o=e.createBuffer(2,e.sampleRate*5,e.sampleRate);for(let ee=0;ee<2;ee++){const se=o.getChannelData(ee);for(let oe=0;oe<se.length;oe++)se[oe]=U()*2-1}return a=Y(bh(e,!1,U),"lowpass",730,0,-.12),l=Y(bh(e,!0,U),"bandpass",1050,.64,.16),d=Y(o,"lowpass",220,0,-.08,.92),h=Y(o,"bandpass",166,.64,.18,.8),m=Y(o,"bandpass",1e3,.62,0,.85),_=Y(o,"bandpass",880,5,-.2,1.05),g=Y(o,"lowpass",1800,0,.67,.72),c=Y(Kx(e,U),"lowpass",720,0),S=Y(o,"bandpass",270,1.1,0),b=Y(o,"bandpass",1440,1.75,0),u=e.createOscillator(),u.g=N(0),u.connect(u.g),u.start(0),v=Promise.all(["rain","thunder"].map(async ee=>{try{const se="./sfx/"+ee+".wav",oe=await fetch(globalThis.__monsoonAssets?.[se]||se),he=await e.decodeAudioData(await oe.arrayBuffer());ee==="rain"?p=Y(he,"lowpass",7400,0):f=he}catch(se){ee==="rain"&&(p=Y(o,"bandpass",2900,.65)),console.warn("Weather sample unavailable",ee,se)}})),v}function ie(W=700){if(!e)return;const ee=T()+W/343,se=.95/(1+W*69e-5),oe=U()-.5;if(f){const he=e.createBufferSource();he.buffer=f,he.playbackRate.value=.77+.23*U(),he.connect(k("lowpass",800+2700*se,0,N(se*1.65,V(oe)))),he.start(ee)}j(ee,1700*se,125,1.5*se,.53,oe,"noise",.009);for(let he=0;he<9;he++){const We=se*Math.exp(-he*.24);j(ee+he*.23+U()*.12,120+110*U(),58,3.9*We,1.8+U(),oe*(he%2?1:-1),"noise",.04+U()*.19)}}function fe(W=!1){if(!e)return;const ee=W?1318.51:659.26;j(T(),ee,ee,.21,W?1.4:.66),j(T(),ee*1.5,ee*1.5,.058,W?.95:.56)}function J(W){if(!e)return;A=W.time;const ee=T();if(D(n.gain,P?0:W.paused?.11:.81,.05),W.paused)return;const se=Math.abs(W.speed),oe=hr(se/37),he=hr(se*.18),We=Math.max(800,W.rpm),H=We/8e3,He=hr(W.throttle),ve=W.wheels.reduce((y,x)=>y+Number(x.contact),0)/4,ye=(.26+.74*He)*(.65+.35*H),be=We/2880*(1+.006*Math.sin(41*A)+.004*Math.sin(57*A)),$e=hr(W.rain);a((.127+.217*ye)*(W.hood?.76:1),690+1470*ye,be),l((.036+.144*ye)*(W.hood?1.6:1),590+920*H,be),D(u.frequency,320+1180*H,.04),D(u.g.gain,.008*ye*he*(W.hood?1.6:1)),p&&p(.115+.26*$e,4450+4800*$e,.92+.1*W.wind),d(.21+.34*W.wind+.38*oe,146+203*oe+112*W.wind),g(.38*(W.waterfall||0),1700),c(W.bridge?.289*he*ve:0,1500+oe*660,.32+se/20,.024);const Ae=W.wheels.reduce((y,x)=>x.contact?Math.max(y,hr(x.depth*7)):y,0);h(he*ve*(W.bridge?.14:.31+.25*oe+.24*W.slip),95+125*oe,.68+.44*oe),m(he*ve*(.035+.061*oe+.21*Ae+.07*W.slip),960+1440*oe+420*Ae,.69+.35*oe),_(he*ve*W.slip*.39,650+320*oe+90*Math.sin(37*A),1,.03);const Ve=Math.max(W.scrape||0,W.slide||0),dt=1+.14*Math.sin(73*A)+.09*Math.sin(167*A);if(S(Ve*.56*dt,184+220*oe,.66+oe,.028),b(Ve*(W.bridge?.33:.17)*dt,720+1210*oe,1+oe,.027),L!==null&&W.gear!==L&&(j(ee,172,43,.21,.26),j(ee,1400,160,.62,.22,0,"noise"),W.gear>L&&(j(ee+.04,4200,460,.25,.45,.22,"noise",.02),j(ee+.045,110,34,.13,.28,-.32,"triangle"))),L=W.gear,He<.25&&C>.64&&H>.42&&ee-E>.56){j(ee,4100,380,.22*H,.82,.25,"noise",.027);for(let y=0;y<3;y++){const x=ee+.05+y*.047+U()*.028;j(x,495+U()*560,120,.72*H,.17,-.36,"noise"),j(x,91+14*U(),42,.133*H,.2,-.32,"triangle")}E=ee}if(C=He,Math.max(W.impact,W.land)>.025&&ee>M){const y=.24+Math.max(W.impact,W.land),x=(W.hitSide||0)*.58;j(ee,178,31,.36*y,.45),W.impact>.075&&(j(ee,2600,270,W.impact*1.15,.29,x,"noise"),j(ee+.012,95,41,W.impact*.58,.56,x,"triangle"),j(ee+.05,W.bridge?815:410,152,W.impact*.19,.33,x)),j(ee,1040+W.impact*1540,135,1.1*y,.46,0,"noise"),j(ee+.039,311,80,.11*y,.23,-.18,"triangle"),M=ee+.13}W.wheels.forEach((y,x)=>{const F=y.contact?y.depth:0;if(F>.045&&I[x]<=.045&&se>2){const z=x%2?.72:-.72,X=he*(.46+.54*oe);j(ee,3600,410,.65*X,.69,z,"noise",.034),j(ee,330,85,1.45*X,.72,z,"noise",.018)}I[x]=F});const pt=se*W.dt*ve;if(W.bridge){if(w+=pt,w>3.364){w%=3.364;const y=he*(.55+.33*U());j(ee,162+U()*41,72,y*.295,.225),j(ee,2400,250,y*.45,.109,U()-.5,"noise"),j(ee+.012,362,265,y*.084,.128,-.19,"triangle"),j(ee+2.78/Math.max(se,5),158,92,y*.156,.157)}}else w=3.32,O-=pt,O<0&&(O=.88+U()*2.3,j(ee,900+U()*1500,210,.12*he,.13,U()*1.7-.85,"noise"))}return{start:q,update:J,thunder:ie,beep:fe,setMuted(W){P=W,e&&D(n.gain,W?0:.81)},getStream:()=>r?.stream}}const{PI:qn,max:bo,min:Ya,abs:Eo,round:Ka}=Math,kt="#ffbd16",xt="#f7f6ef",Yn="#0f1414",on='"Geist", "PingFang TC","Microsoft JhengHei",sans-serif',fi='"Mono",monospace',Cs='"Anton",Impact,sans-serif',ja=(s,e=2)=>String(s).padStart(e,"0"),vr=s=>Number.isFinite(s)?ja(Math.floor(s/60))+":"+ja(Math.floor(s%60))+"."+ja(Math.floor(s*1e3)%1e3,3):"--:--.---";function jx(){const s=document.createElement("canvas");s.width=1352,s.height=676;const e=s.getContext("2d"),t=Ks(1234);e.setTransform(1,0,-.194,1,115,0),e.fillStyle=xt,e.font="346px "+Cs,e.letterSpacing="-4px",e.fillText("MONSOON",4,317,1225),e.font="363px "+Cs,e.fillStyle=kt,e.fillText("RUN",10,643,538),e.globalCompositeOperation="destination-out";for(let n=0;n<36e3;n++){let i=t()*1300,r=t()*673,o=.015+t()**5*.74;e.fillStyle="rgba(0,0,0,"+o+")",e.fillRect(i,r,t()**4*7+.3,t()*3.3),n%12===0&&(e.fillStyle="rgba(0,0,0,"+o*.64+")",e.fillRect(i,r,2+t()**3*71,.5+t()*2))}return s}const Dl=Se.bends.map(([s,e,t])=>({s,b:e,dir:Math.sign(t),label:Eo(t)>90?"髮夾彎":Eo(t)>43?"急彎":"彎",speed:Eo(t)>90?45:Eo(t)>43?65:80}));Dl.push({s:235,b:259,label:"深水　窄橋"},{s:974,b:996,label:"涉水"},{s:1380,b:1400,label:"涉水"},{s:2268,b:2284,label:"涉水"},{s:Se.length,b:Se.length+10,label:"終點"});Dl.sort((s,e)=>s.s-e.s);async function $x(){await Promise.all(["340px Anton","600 18px Geist","15px Mono"].map(T=>document.fonts.load(T)));const s=jx(),e=document.querySelector("#ui"),t=e.getContext("2d");let n,i,r,o=[],a="",l=[-1,-1],c=()=>{},u=!1;function p(T,D){const N=Ya(2,devicePixelRatio,2560/T);e.width=Ka(T*N),e.height=Ka(D*N),u=T/D<1.14,r=u?e.width/800:Ya(e.width/1480,e.height/900),n=e.width/r,i=e.height/r,t.setTransform(r,0,0,r,0,0)}function d(T,D){return o.find(N=>T>=N.x&&D>=N.y&&T<=N.x+N.w&&D<=N.y+N.h)?.name||""}function h(T){l=[T.clientX*n/innerWidth,T.clientY*i/innerHeight],a=d(...l),e.style.cursor=a?"pointer":"default"}e.addEventListener("pointermove",h),e.addEventListener("pointerdown",T=>{h(T),a&&c(a)}),e.addEventListener("pointerleave",()=>{a="",l=[-1,-1]});const m=(T,D,N,V,k)=>{t.fillStyle=k,t.fillRect(T,D,N,V)},_=(T,D,N=0)=>{t.beginPath();for(const[V,k]of T)t.lineTo(V,k);N?(t.lineWidth=N,t.strokeStyle=D,t.stroke()):(t.closePath(),t.fillStyle=D,t.fill())},g=(T,D,N,V,k,Y=.179)=>_([[T+Y*V,D],[T+N+Y*V,D],[T+N,D+V],[T,D+V]],k),f=(T,D,N,V,k=xt,Y=600,j=on,q="left",ie=0)=>{t.font=Y+" "+V+"px "+j,t.textBaseline="middle",t.textAlign=q,t.fillStyle=k;const fe=window.tleLanguage?.text(String(T))??String(T),J=fe!==String(T);t.letterSpacing=(J?0:ie)+"px",J?t.fillText(fe,D,N,Math.max(V*3,t.measureText(String(T)).width*1.35)):t.fillText(fe,D,N),t.letterSpacing="0px"},v=(T,D,N,V,k,Y=1)=>_([[T,D],[N,V]],k,Y),S=(T,D,N,V,k,Y,j=2)=>{t.beginPath(),t.arc(T,D,N,V,k),t.lineWidth=j,t.strokeStyle=Y,t.stroke()},b=(T,D,N,V,k)=>{const Y=t.createLinearGradient(T,D,N,V);for(let[j,q]of k)Y.addColorStop(j,q);m(0,0,n,i,Y)},A=(T,D,N=25,V=kt)=>{for(let k=0;k<3;k++)g(T+k*N*.41,D,N*.265,N,V,.32)};function P(T,D,N,V,k){t.save(),t.translate(D,N),t.scale(V,V),t.lineJoin="round",t.lineCap="round";const Y=(j,q=2)=>_(j,k,q);if(T==="keys"){Y([[-14,-9],[14,-9],[14,9],[-14,9],[-14,-9]],1.8);for(let j=-1;j<=0;j++)for(let q=-2;q<=2;q++)m(q*5-1,j*5-1,2.3,2.3,k);v(-6,5,6,5,k,1.8)}else if(T==="sound"||T==="mute")if(Y([[-12,-4],[-7,-4],[0,-10],[0,10],[-7,4],[-12,4],[-12,-4]]),T==="sound")for(let j of[7,12])S(0,0,j,-.79,.79,k,2.1);else v(5,-4,13,4,k,2.2),v(5,4,13,-4,k,2.2);else if(T==="pause")m(-7,-9,4.7,18,k),m(2.4,-9,4.7,18,k);else if(T==="expand"||T==="shrink")for(let j=0;j<4;j++)t.rotate(qn/2),Y(T==="expand"?[[4,-11],[11,-11],[11,-4]]:[[4,-11],[4,-4],[11,-4]]);else if(T==="time")S(0,1,10,0,2*qn,k),v(-3,-13,3,-13,k,2),v(0,1,4,-4,k,2),v(8,-7,10,-9,k,2);else if(T==="trophy")Y([[-8,-10],[8,-10],[7,-3],[5,2],[0,5],[-5,2],[-7,-3],[-8,-10]]),Y([[-8,-8],[-13,-8],[-12,-3],[-7,0]]),Y([[8,-8],[13,-8],[12,-3],[7,0]]),v(0,5,0,10,k,2),v(-5,11,5,11,k,2);else if(T==="flag"){for(let j=0;j<3;j++)for(let q=0;q<4;q++)(q+j)%2===0&&m(-9+q*5,-10+j*5,5,5,k);v(-10,-10,-10,11,k,2)}else T==="rain"&&(S(-6,0,6,qn*.52,qn*1.53,k),S(1,-3,7,qn*1.09,qn*2.01,k),S(9,1.5,4.5,-qn*.57,qn*.5,k),v(-6,6,9,6,k,2),v(-4,10,-7,15,k,2),v(3,10,0,15,k,2),v(10,10,7,15,k,2));t.restore()}function L(T,D,N,V){let k=a===T;g(N-24,V-24,47,46,k?"#f9bb21":"rgba(9,15,15,.59)",.09),P(D,N+1,V,.84,k?Yn:xt),o.push({x:N-24,y:V-24,w:50,h:49,name:T})}function C(T,D,N,V,k,Y=!1,j=""){const q=a===T,ie=Y?70:62,fe=Y?Yn:xt;Y?(g(N,V,k,ie,q?"#ffda66":kt),g(N+k+6,V,5,ie,kt),g(N+k+16,V,3,ie,kt),_([[N+33,V+25],[N+33,V+45],[N+49,V+35]],Yn),f(D,N+68,V+36,23,Yn,900,on,"left",3),j&&(t.strokeStyle="#2920089e",t.lineWidth=1.5,t.beginPath(),t.roundRect(N+k-84,V+20,65,29,4),t.stroke(),f(j,N+k-51,V+36,14,Yn,800,fi,"center",.5))):(g(N,V,k,ie,q?"#3b4546ed":"#0a1112c9"),T==="help"&&P("keys",N+34,V+ie*.5,.85,kt),f(D,N+k/2+(T==="help"?20:4),V+ie/2+1,19,fe,700,on,"center",2)),o.push({x:N,y:V,w:k+11,h:ie,name:T})}function E(T){b(0,0,n,0,[[0,"#030a0cf0"],[.26,"#0310159e"],[.64,"#03101400"]]),b(0,0,0,i,[[0,"#0312194e"],[.24,"#04141900"],[.64,"#00000000"],[1,"#020809bd"]]);const D=u?50:n*.061,N=u?i*.098:Math.max(68,i*.49-270),k=(u?579:Ya(632,n*.383))/602;t.save(),t.translate(D,N),t.scale(k,k),A(36,-10,26),f("暴雨林道",90,4,26,xt,850,on,"left",13),t.drawImage(s,-11,34,627,313.5),f("SS 01",10,383,18,kt,800,fi,"left",1),v(94,373,94,393,"#cfe2dd78",1.4),f((Se.length/1e3).toFixed(2)+" KM",115,383,18,xt,600,fi,"left",1),v(223,373,223,393,"#cfe2dd78",1.4),f(Se.checks.length+" 個檢查點",245,383,17,xt,600,on,"left",2),t.restore();const Y=u?i-258:N+k*451;C("start","開始挑戰",D-1,Y,288,!0,T.touch?"":T.pad?"A":"ENTER"),C("help","操作說明",D+333,Y+4,181);const j=i-57;u||(P("rain",D+12,j-3,.81,"#d1dddb"),f("暴雨",D+43,j,16,"#e9efec",600,on,"left",3),f("/",D+112,j,16,"#91a49f",500,fi),f("黃昏",D+143,j,16,"#e9efec",600,on,"left",3));const q=n-(u?52:n*.048);P("trophy",q-264,j,.84,kt),f("最佳紀錄",q-237,j,16,xt,600,on,"left",2),f(vr(T.best),q,j,21,xt,600,fi,"right"),L("sound",T.mute?"mute":"sound",q-61,65),L("full",document.fullscreenElement?"shrink":"expand",q,65)}function M(T){m(0,0,n,i,"#030a0dd9");const D=n/2-310,N=i/2-312;A(D,N+3,29),f("操作說明",D+64,N+18,31,xt,900,on,"left",5);const V=[["加速","W  /  ↑","RT"],["煞車、倒車","S  /  ↓","LT"],["轉向","A  D  /  ←  →","左搖桿"],["手煞車","Space","A"],["切換視角","C","Y"],["車輛復位  +3 秒","R","X"],["暫停、繼續","Esc  /  P","選單"],["重新挑戰","N","檢視"]];if(T.touch){const k=["油門","煞車（停車後長按倒車）","◀  /  ▶","手煞車","視角","復位","暫停 / 繼續駕駛","暫停 → 重新挑戰"];V.forEach((Y,j)=>{Y[1]=k[j],Y[2]=""})}for(const[k,Y]of[T.touch?["操作","觸控",""]:["操作","鍵盤","Xbox"],...V].entries()){const j=N+93+k*53;for(let q=0;q<3;q++)f(Y[q],D+[0,256,540][q],j,k?19:16,k?xt:kt,650);v(D,j+26,D+620,j+26,"#ffffff2e")}C("back","返回",D+158,N+580,271,!0,T.touch?"":T.pad?"B":"ESC")}function w(T){const D=T.car,N=D.gear,V=Fe(D.rpm/8e3);t.save(),t.translate(T.touch?n/2:n-165,i-139),T.touch&&u&&t.scale(.78,.78);const k=t.createRadialGradient(0,0,4,0,0,164);k.addColorStop(0,"#04090bbb"),k.addColorStop(.68,"#03090a80"),k.addColorStop(1,"#04090b00"),m(-169,-169,338,338,k);const Y=qn*.875,j=qn*1.245;for(let q=0;q<42;q++){const ie=q/42;S(0,0,104,Y+j*ie,Y+j*(ie+.0195),ie<V?ie>.8?"#ff6337":kt:ie>.8?"#ff583b91":"#f6faf765",ie<V?7:5)}S(0,0,94,Y,Y+j,"#f6faf742",1.4),t.save(),t.transform(1,0,-.093,1,0,0),f(String(Ka(Math.hypot(D.v,D.lateral)*3.6)),0,1,81,xt,400,Cs,"center"),t.restore(),f("KM/H",-3,64,15,xt,750,fi,"center",2),g(54,39,37,37,kt),f(D.body?"N":N<0?"R":Math.abs(D.v)<.3?"N":String(N),76,59,25,Yn,400,Cs,"center"),t.restore()}function O(T){const D=T.car.s,N=Dl.find(fe=>fe.s>D-6);if(!N||N.s-D>bo(65,T.car.v*4.6))return;const V=bo(0,Math.ceil((N.s-D)/5)*5),{dir:k,label:Y}=N,j=u?.84:1;t.save(),t.translate(n/2-80,T.touch&&innerWidth<390?150:45),t.scale(j,j);const q=Y==="髮夾彎",ie=q?"#ff6037":kt;g(0,0,162,55,"#060c0dc4"),g(0,0,55,55,ie),t.save(),t.translate(32,27),k?(t.scale(k,1),t.strokeStyle=Yn,t.lineWidth=4.6,t.lineJoin="round",t.lineCap="round",t.beginPath(),t.moveTo(-9,15),q?(t.lineTo(-9,-4),t.bezierCurveTo(-9,-18,11,-18,11,-4),t.lineTo(11,10),t.stroke(),_([[3,3],[11,11],[19,3]],Yn,4)):(t.lineTo(-1,-3),t.lineTo(14,-10),t.stroke(),_([[2,-14],[14,-10],[10,2]],Yn,4))):P(Y==="終點"?"flag":"rain",0,-1,1.1,Yn),t.restore(),f((k?k>0?"右":"左":"")+Y,110,17,15,xt,700,on,"center",1),f(V+" m",110,39,17,xt,750,fi,"center"),t.restore()}function I(T){b(0,0,0,i,[[0,"#020b0b86"],[.24,"#020b0b00"],[.77,"#00000000"],[1,"#00060660"]]);const D=49,N=62;t.shadowColor="rgba(0,0,0,.62)",t.shadowBlur=7,P("time",D+11,N,.96,kt),f(vr(T.elapsed),D+38,N+1,29,xt,650,fi),t.shadowBlur=0;const V=Fe(T.car.s/Se.length),k=223;m(D,N+34,k,3,"#ffffff55"),m(D,N+34,k*V,3,kt);for(const j of Se.checks)m(D+k*j/Se.length-1.25,N+30,2.5,11,T.car.s>j?kt:xt);f("檢查點  "+T.cp+" / "+Se.checks.length,D,N+60,15,xt,650,on,"left",1),f((T.car.s<0?0:T.car.s/1e3).toFixed(2)+" KM",D+k,N+60,15,xt,650,fi,"right"),T.touch||L("pause","pause",n-68,64),T.hide||(w(T),T.phase==="race"&&!T.car.body&&O(T));let Y=T.message;if(T.car.crash>.55&&(Y=T.car.settled>.12?"翻覆　即將復位":T.touch?"點按復位":T.pad?"X　車輛復位":"R　車輛復位"),Y&&T.msg>0||T.car.crash>.55){const j=i*.207,q=Fe(Y.length*22+62,198,434);g((n-q)/2,j-8,q,48,"#061012ca"),f(Y,n/2,j+17,18,kt,750,on,"center",1)}if(T.phase==="count"||T.elapsed<.64){t.save();const j=T.phase==="count"?Math.ceil(T.timer):0;t.translate(n*.5,i*.355),t.transform(1,0,-.14,1,0,0);const q=j?j-T.timer:T.elapsed;t.globalAlpha=1-nt(q,j?.74:.25,j?1:.64),t.shadowBlur=28,t.shadowColor="#08151a",f(j?String(j):"GO",0,0,(j?141:110)+bo(0,.19-q)*211,j?xt:kt,400,Cs,"center"),t.restore(),j&&f(T.touch?"按住油門加速":T.pad?"RT  加速":"按住 W 或 ↑ 加速",n/2,i*.355+121,20,xt,700,on,"center",2)}}function R(T){const D=T.phase==="finish";b(0,0,n,0,[[0,"#040c0eed"],[.44,"#061014be"],[1,"#040a0b48"]]);const N=u?56:n*.106,V=i*.5-224;A(N,V,24),f(D?"賽段完成":"已暫停",N+59,V+14,26,xt,850,on,"left",4),f(vr(T.elapsed),N,V+121,88,xt,400,Cs),f(D?T.record?"刷新最佳紀錄":"最佳紀錄   "+vr(T.best):"賽段進度   "+Math.floor(Fe(T.car.s/Se.length)*100)+"%",N+4,V+206,20,kt,800),f("檢查點   "+T.cp+" / "+Se.checks.length+"      復位罰時   +"+T.penalty+" 秒",N+4,V+249,18,xt,600),C(D?"start":"pause",D?"重新挑戰":"繼續駕駛",N,V+311,295,!0,T.touch?"":T.pad?"A":"ENTER"),C("home","回主選單",N+342,V+315,172),D||(C("restart","重新挑戰",N,V+405,168),C("help","操作說明",N+195,V+405,179)),L("sound",T.mute?"mute":"sound",n-130,65),L("full",document.fullscreenElement?"shrink":"expand",n-69,65)}function U(T){if(t.clearRect(0,0,n,i),t.save(),o=[],t.lineCap="butt",T.phase==="help"?M(T):T.phase==="menu"?E(T):T.phase==="pause"||T.phase==="finish"?R(T):(!T.hide||T.phase==="count")&&I(T),T.phase==="race"){const D=bo(nt(T.car.settled,.72,.94),nt(T.fade,0,.255));D>0&&(t.globalAlpha=D,m(0,0,n,i,"#060e10"))}t.restore()}return{draw:U,resize:p,canvas:e,onAction:T=>c=T}}globalThis.__monsoonAssets&&of.setURLModifier(s=>globalThis.__monsoonAssets[s]||s);const{min:Th,max:fr,abs:$a}=Math,Rf=new URLSearchParams(location.search),Ja=Rf.has("lab"),Cf="monsoon.longpu.v1";function Jx(){try{const s=Number(localStorage.getItem(Cf));if(s>0&&Number.isFinite(s))return s}catch{}return 1/0}const Tn=1/120,wh={gas:0,brake:0,turn:0,hand:!1};async function Zx(){const s=await $x(),e=await Gx(),t=new Yx,n=Eh(),i={car:t,phase:"menu",elapsed:0,penalty:0,cp:0,best:Jx(),record:!1,mute:!1,pad:!1,hide:!1,timer:0,fade:0,msg:0,message:""};i.touch=navigator.maxTouchPoints>0||matchMedia("(any-pointer: coarse)").matches;const r=document.querySelector("#author"),o=document.querySelector("#drive"),a=new Map,l=q=>[...a.values()].some(ie=>ie.dataset.hold===q);function c(q){const ie=a.get(q);a.delete(q),ie&&!l(ie.dataset.hold)&&ie.classList.remove("pressed")}function u(){for(const q of a.keys())c(q)}o.addEventListener("pointerdown",q=>{const ie=q.target.closest("[data-hold]");ie&&(q.preventDefault(),ie.setPointerCapture(q.pointerId),a.set(q.pointerId,ie),ie.classList.add("pressed"))});for(const q of["pointerup","pointercancel","lostpointercapture"])o.addEventListener(q,ie=>c(ie.pointerId));o.addEventListener("contextmenu",q=>q.preventDefault()),o.addEventListener("click",q=>{q.target.dataset.action&&D(q.target.dataset.action)});const p=new Set,d=new Set;let h="",m="",_={...wh},g=0,f=0,v=.03,S=.74,b=!1,A=0,P,L=[],C=null,E=null;function M(){const q=innerWidth,ie=innerHeight,fe=Fe(Number(Rf.get("scale"))||Math.min(devicePixelRatio,Math.sqrt(2073600/(q*ie))),.6,2);e.resize(q,ie,fe),s.resize(q,ie)}addEventListener("resize",M),M();function w(q,ie=1.66){i.message=q,i.msg=ie}function O(){i.phase="menu",i.hide=!1,i.msg=0,b=!1,t.reset(236,1.56),e.reset(),v=.105}function I(q){L.push(["beep",q]),n.beep(q)}function R(){u(),i.phase="count",i.elapsed=i.cp=i.penalty=i.fade=i.msg=0,i.timer=3,i.hide=!1,i.record=!1,e.reset(),t.reset(),v=.03,f=0,_={...wh},I(!1)}function U(){const q=i.cp>0?Se.checks[i.cp-1]:0;i.fade=t.body?.28:0,t.reset(fr(q,t.s-4.5)),e.reset(),i.elapsed+=3,i.penalty+=3,w("車輛復位　+3 秒")}function T(){i.phase==="pause"?(i.phase=h,A=0):["race","count"].includes(i.phase)&&(h=i.phase,i.phase="pause",p.clear(),u())}function D(q,ie=!0){if(ie&&q!=="full"&&n.start(),q==="sound"&&(i.mute=!i.mute,n.setMuted(i.mute)),q==="full"&&(document.fullscreenElement?document.exitFullscreen().catch(()=>{}):document.documentElement.requestFullscreen?.().catch(()=>{})),i.phase==="help"){["back","ok","pause","help"].includes(q)&&(i.phase=m);return}if(q==="help"&&(i.phase==="menu"||i.phase==="pause")){m=i.phase,i.phase="help";return}q==="home"||q==="back"&&(i.phase==="finish"||i.phase==="pause")?O():q==="start"||q==="restart"||q==="ok"&&(i.phase==="menu"||i.phase==="finish")?R():q==="ok"&&i.phase==="pause"||q==="pause"?T():q==="cam"&&(i.phase==="race"||i.phase==="count")?b=!b:q==="reset"&&i.phase==="race"?U():q==="hide"&&i.phase==="race"&&(i.hide=!i.hide)}s.onAction(D),addEventListener("keydown",q=>{if(q.target===r&&q.code==="Enter"||q.metaKey||q.ctrlKey||q.altKey)return;const ie={KeyR:"reset",KeyC:"cam",KeyH:"hide",KeyM:"sound",KeyF:"full",KeyP:"pause",Escape:i.phase==="finish"?"home":"pause",Enter:"ok",NumpadEnter:"ok",KeyN:"restart",Slash:"help"}[q.code];(ie||q.code.startsWith("Arrow")||q.code==="Space")&&q.preventDefault(),!q.repeat&&(p.add(q.code),ie?D(ie):q.code==="Space"&&["menu","finish"].includes(i.phase)&&D("start"))}),addEventListener("keyup",q=>p.delete(q.code));function N(){p.clear(),u(),!Ja&&["count","race"].includes(i.phase)&&T()}addEventListener("blur",N),document.addEventListener("visibilitychange",()=>{document.hidden&&N(),A=0});function V(){C=Array.from(navigator.getGamepads?.()||[]).find(se=>se&&se.connected),i.pad=!!C;let q=0,ie=0,fe=0,J=!1;if(C){const se=he=>C.buttons[he]?.pressed||!1;for(const[he,We]of[[0,"ok"],[1,i.phase==="menu"?"help":"back"],[3,"cam"],[2,"reset"],[9,"pause"],[8,"restart"],[4,"sound"]])se(he)?(d.has(he)||D(We),d.add(he)):d.delete(he);const oe=C.axes[0]||0;q=Math.sign(oe)*Fe(($a(oe)-.105)/.895)**1.25,ie=C.buttons[7]?.value||0,fe=C.buttons[6]?.value||0,J=se(0)}else d.clear();const W=(se,oe)=>p.has(se)||p.has(oe),ee=Number(W("ArrowRight","KeyD")||l("right"))-Number(W("ArrowLeft","KeyA")||l("left"));return{gas:W("ArrowUp","KeyW")||l("gas")?1:ie,brake:W("ArrowDown","KeyS")||l("brake")?1:fe,hand:J||l("hand")||p.has("Space"),turn:ee||q}}function k(q){if(i.phase==="count"){const ie=Math.ceil(i.timer);i.timer=fr(0,i.timer-Tn),t.rpm=1080+q.gas*(3300+180*Math.sin(g*26)),i.timer<Tn*.001?(i.phase="race",i.timer=0,I(!0)):Math.ceil(i.timer)!==ie&&I(!1)}else if(i.phase==="race"){i.elapsed+=Tn,i.msg=fr(0,i.msg-Tn),i.fade=fr(0,i.fade-Tn),t.tick(Tn,q,S);const ie=t.wheels.reduce((fe,J)=>fr(fe,J.depth),0);if(t.p.bridge||(v=Fe(v+Tn*$a(t.v)*(41e-5+.0011*ie))),(t.settled>.95||t.crash>12)&&U(),t.s>=Se.checks[i.cp]&&(i.cp++,w("檢查點  "+i.cp+"    "+vr(i.elapsed)),I(!0)),t.s>=Se.length&&i.cp===Se.checks.length){if(i.phase="finish",i.record=i.elapsed<i.best,i.record){i.best=i.elapsed;try{localStorage.setItem(Cf,String(i.best))}catch{}}I(!0)}}}function Y(q,ie=null,fe=!0){_=ie||V();const J=i.phase==="pause"||i.phase==="help"||i.phase==="finish";if(!J)for(f+=Th(q,.1);f+1e-9>=Tn;f-=Tn)g+=Tn,E&&i.phase==="race"&&(_=E(t)),k(_);if(!fe)return;const W={time:g,dt:J?0:q,speed:t.body?Math.hypot(t.v,t.lateral):t.v,rpm:t.rpm,gear:t.gear,throttle:t.body?0:_.gas,brake:_.hand?1:_.brake,rub:t.rub,slip:t.body?0:t.slip,slide:t.slide,scrape:t.scrape,hitSide:t.hitSide,bridge:t.p.bridge,hood:b&&!t.body,paused:J,impact:t.impact,land:t.land,waterfall:Fe(1-$a(t.s-294)/87),wheels:t.wheels,mud:v};if(e.draw(t,W,i.phase==="menu"||i.phase==="help"&&m==="menu"?"hero":b?"hood":"chase",oe=>{L.push(["thunder",oe]),n.thunder(oe)}),S=W.rain,Ja){const{car:oe,wheels:he,...We}=W;P={...We,wheels:he.map(({contact:H,depth:He})=>({contact:H,depth:He})),events:L}}L=[],n.update(W),t.impact=t.land=0;const ee=i.touch&&(i.phase==="count"||i.phase==="race"),se=i.phase!=="menu";r.hidden!==se&&(r.hidden=se),o.hidden===ee&&(o.hidden=!ee,ee||u()),s.draw(i)}function j(q){const ie=A?Th(.1,(q-A)*.001):Tn;A=q,document.hidden||Y(ie),requestAnimationFrame(j)}O(),Y(Tn),document.querySelector("#load").remove(),Ja?window.lab={ctx:e,c:t,g:i,frame:Y,action:q=>D(q,!1),get sound(){return P},setDriver:q=>E=q,createAudio:Eh,course:Se,pose(q,ie="chase",fe=0,J=1.5){i.phase=ie==="hero"?"menu":"race",i.hide=!0,b=ie==="hood",t.reset(q,fe),g=J,e.reset(),Y(0)},step(q,ie=!1){Y(q/120,ie?void 0:V())}}:requestAnimationFrame(j)}Zx().catch(s=>{console.error(s),document.querySelector("#load div").textContent="無法啟動，請確認瀏覽器已開啟 WebGL 2，並透過本機網址載入。"});
