(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var is=`attached`,iu=1e3,au=1001,gu=1002,i=1003,a=1004,o=1005,s=1006,c=1007,l=1008,u=1009,d=1010,f=1011,p=1012,m=1013,h=1014,g=1015,_=1016,v=1017,y=1018,b=1020,x=35902,S=35899,C=1021,w=1022,T=1023,E=1026,D=1027,O=1028,k=1029,A=1030,j=1031,ee=1033,M=33776,N=33777,te=33778,ne=33779,re=35840,P=35841,ie=35842,ae=35843,oe=36196,se=37492,ce=37496,le=37488,ue=37489,de=37490,fe=37491,pe=37808,me=37809,he=37810,ge=37811,_e=37812,ve=37813,ye=37814,be=37815,xe=37816,Se=37817,Ce=37818,we=37819,Te=37820,Ee=37821,et=36492,tt=36494,nt=36495,rt=36283,it=36284,at=36285,ot=36286,st=2300,ct=2301,lt=2302,F=2303,ut=2400,dt=2401,ft=2402,I=2500,pt=3200,L=3201,mt=`srgb`,R=`srgb-linear`,ht=`linear`,gt=`srgb`,_t=7680,vt=35044,yt=35048,bt=2e3;function xt(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}var St={};function Ct(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function wt(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function z(...e){e=wt(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function B(...e){e=wt(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function Tt(...e){let t=e.join(` `);t in St||(St[t]=!0,z(...e))}var Et={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},en=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},tn=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),nn=1234567,rn=Math.PI/180,an=180/Math.PI;function on(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(tn[e&255]+tn[e>>8&255]+tn[e>>16&255]+tn[e>>24&255]+`-`+tn[t&255]+tn[t>>8&255]+`-`+tn[t>>16&15|64]+tn[t>>24&255]+`-`+tn[n&63|128]+tn[n>>8&255]+`-`+tn[n>>16&255]+tn[n>>24&255]+tn[r&255]+tn[r>>8&255]+tn[r>>16&255]+tn[r>>24&255]).toLowerCase()}function V(e,t,n){return Math.max(t,Math.min(n,e))}function sn(e,t){return(e%t+t)%t}function cn(e,t,n){return(1-n)*e+n*t}function ln(e){return 2**Math.floor(Math.log2(e))}function un(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function dn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=un(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function fn(e,t){if(t.constructor===Float32Array||typeof Float16Array<`u`&&t.constructor===Float16Array)return e;let n=un(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var H={DEG2RAD:rn,RAD2DEG:an,generateUUID:on,clamp:V,euclideanModulo:sn,mapLinear:function(e,t,n,r,i){return r+(e-t)*(i-r)/(n-t)},inverseLerp:function(e,t,n){return e===t?0:(n-e)/(t-e)},lerp:cn,damp:function(e,t,n,r){return cn(e,t,1-Math.exp(-n*r))},pingpong:function(e,t=1){return t-Math.abs(sn(e,t*2)-t)},smoothstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*(3-2*e)},smootherstep:function(e,t,n){return e<=t?0:e>=n?1:(e=(e-t)/(n-t))*e*e*(e*(e*6-15)+10)},randInt:function(e,t){return e+Math.floor(Math.random()*(t-e+1))},randFloat:function(e,t){return e+Math.random()*(t-e)},randFloatSpread:function(e){return e*(.5-Math.random())},seededRandom:function(e){e!==void 0&&(nn=e);let t=nn+=0x6d2b79f5;return t=Math.imul(t^t>>>15,t|1),(((t^=t+Math.imul(t^t>>>7,t|61))^t>>>14)>>>0)/4294967296},degToRad:function(e){return e*rn},radToDeg:function(e){return e*an},isPowerOfTwo:function(e){return e>0&&Number.isInteger(e)&&2**Math.round(Math.log2(e))===e},ceilPowerOfTwo:function(e){return 2**Math.ceil(Math.log2(e))},floorPowerOfTwo:ln,setQuaternionFromProperEuler:function(e,t,n,r,i){let a=Math.cos,o=Math.sin,s=a(n/2),c=o(n/2),l=a((t+r)/2),u=o((t+r)/2),d=a((t-r)/2),f=o((t-r)/2),p=a((r-t)/2),m=o((r-t)/2);switch(i){case`XYX`:e.set(s*u,c*d,c*f,s*l);break;case`YZY`:e.set(c*f,s*u,c*d,s*l);break;case`ZXZ`:e.set(c*d,c*f,s*u,s*l);break;case`XZX`:e.set(s*u,c*m,c*p,s*l);break;case`YXY`:e.set(c*p,s*u,c*m,s*l);break;case`ZYZ`:e.set(c*m,c*p,s*u,s*l);break;default:z(`MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: `+i)}},normalize:fn,denormalize:dn},U=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(V(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},pn=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:z(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0):(this._x=0,this._y=-e.z,this._z=e.y)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x),this._w=n,this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(V(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},W=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(hn.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(hn.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this.z=V(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this.z=V(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return mn.copy(this).projectOnVector(e),this.sub(mn)}reflect(e){return this.sub(mn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(V(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},mn=new W,hn=new pn,G=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return Tt(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(gn.makeScale(e,t)),this}rotate(e){return Tt(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(gn.makeRotation(-e)),this}translate(e,t){return Tt(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(gn.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},gn=new G,_n=new G().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),vn=new G().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),yn=function(){let e={enabled:!0,workingColorSpace:R,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=bn(e.r),e.g=bn(e.g),e.b=bn(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=xn(e.r),e.g=xn(e.g),e.b=xn(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?ht:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[R]:{primaries:t,whitePoint:r,transfer:ht,toXYZ:_n,fromXYZ:vn,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:mt},outputColorSpaceConfig:{drawingBufferColorSpace:mt}},[mt]:{primaries:t,whitePoint:r,transfer:gt,toXYZ:_n,fromXYZ:vn,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:mt}}}),e}();function bn(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function xn(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var Sn,Cn=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Sn===void 0&&(Sn=xt(`canvas`)),Sn.width=e.width,Sn.height=e.height;let t=Sn.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=Sn}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=xt(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=bn(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(bn(t[e]/255)*255):t[e]=bn(t[e]);return{data:t,width:e.width,height:e.height}}return z(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},wn=0,Tn=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:wn++}),this.uuid=on(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(En(r[t].image)):e.push(En(r[t]))}else e=En(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function En(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?Cn.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(z(`Texture: Unable to serialize Texture.`),{})}var er=0,tr=new W,nr=class e extends en{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=au,i=au,a=s,o=l,c=T,d=u,f=e.DEFAULT_ANISOTROPY,p=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:er++}),this.uuid=on(),this.name=``,this.source=new Tn(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=f,this.format=c,this.internalFormat=null,this.type=d,this.offset=new U(0,0),this.repeat=new U(1,1),this.center=new U(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new G,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=p,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(tr).x}get height(){return this.source.getSize(tr).y}get depth(){return this.source.getSize(tr).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){z(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case iu:e.x-=Math.floor(e.x);break;case au:e.x=e.x<0?0:1;break;case gu:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case iu:e.y-=Math.floor(e.y);break;case au:e.y=e.y<0?0:1;break;case gu:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};nr.DEFAULT_IMAGE=null,nr.DEFAULT_MAPPING=300,nr.DEFAULT_ANISOTROPY=1;var rr=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){let t=V(e.w,-1,1);this.w=2*Math.acos(t);let n=Math.sqrt(1-t*t);return n<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/n,this.y=e.y/n,this.z=e.z/n),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=e.elements,o=a[0],s=a[4],c=a[8],l=a[1],u=a[5],d=a[9],f=a[2],p=a[6],m=a[10];if(Math.abs(s-l)<.01&&Math.abs(c-f)<.01&&Math.abs(d-p)<.01){if(Math.abs(s+l)<.1&&Math.abs(c+f)<.1&&Math.abs(d+p)<.1&&Math.abs(o+u+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let e=(o+1)/2,a=(u+1)/2,h=(m+1)/2,g=(s+l)/4,_=(c+f)/4,v=(d+p)/4;return e>a&&e>h?e<.01?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=g/n,i=_/n):a>h?a<.01?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(a),n=g/r,i=v/r):h<.01?(r=n=.707106781,i=0):(i=Math.sqrt(h),n=_/i,r=v/i),this.set(n,r,i,t),this}let h=Math.sqrt((p-d)*(p-d)+(c-f)*(c-f)+(l-s)*(l-s));return Math.abs(h)<.001&&(h=1),this.x=(p-d)/h,this.y=(c-f)/h,this.z=(l-s)/h,this.w=Math.acos((o+u+m-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=V(this.x,e.x,t.x),this.y=V(this.y,e.y,t.y),this.z=V(this.z,e.z,t.z),this.w=V(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=V(this.x,e,t),this.y=V(this.y,e,t),this.z=V(this.z,e,t),this.w=V(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(V(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ir=class extends en{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:s,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new rr(0,0,e,t),this.scissorTest=!1,this.viewport=new rr(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new nr({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:s,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++){let i=this.textures[r],a=i.images?i.images[0]:i.image;a.width=e,a.height=t,a.depth=n,i.isData3DTexture!==!0&&(i.isArrayTexture=a.depth>1)}let r=this._depthTexture;this.textures.length===0&&r!==null&&r.renderTarget===this&&(r.image.width=e,r.image.height=t,r.image.depth=n),this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new Tn(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},ar=class extends ir{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},or=class extends nr{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=i,this.minFilter=i,this.wrapR=au,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},sr=class extends nr{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=i,this.minFilter=i,this.wrapR=au,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},K=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1)):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2)),this}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/cr.setFromMatrixColumn(e,0).length(),i=1/cr.setFromMatrixColumn(e,1).length(),a=1/cr.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(ur,e,dr)}lookAt(e,t,n){let r=this.elements;return mr.subVectors(e,t),mr.lengthSq()===0&&(mr.z=1),mr.normalize(),fr.crossVectors(n,mr),fr.lengthSq()===0&&(Math.abs(n.z)===1?mr.x+=1e-4:mr.z+=1e-4,mr.normalize(),fr.crossVectors(n,mr)),fr.normalize(),pr.crossVectors(mr,fr),r[0]=fr.x,r[4]=pr.x,r[8]=mr.x,r[1]=fr.y,r[5]=pr.y,r[9]=mr.y,r[2]=fr.z,r[6]=pr.z,r[10]=mr.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],ee=r[14],M=r[3],N=r[7],te=r[11],ne=r[15];return i[0]=a*x+o*T+s*k+c*M,i[4]=a*S+o*E+s*A+c*N,i[8]=a*C+o*D+s*j+c*te,i[12]=a*w+o*O+s*ee+c*ne,i[1]=l*x+u*T+d*k+f*M,i[5]=l*S+u*E+d*A+f*N,i[9]=l*C+u*D+d*j+f*te,i[13]=l*w+u*O+d*ee+f*ne,i[2]=p*x+m*T+h*k+g*M,i[6]=p*S+m*E+h*A+g*N,i[10]=p*C+m*D+h*j+g*te,i[14]=p*w+m*O+h*ee+g*ne,i[3]=_*x+v*T+y*k+b*M,i[7]=_*S+v*E+y*A+b*N,i[11]=_*C+v*D+y*j+b*te,i[15]=_*w+v*O+y*ee+b*ne,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=cr.set(r[0],r[1],r[2]).length(),o=cr.set(r[4],r[5],r[6]).length(),s=cr.set(r[8],r[9],r[10]).length();i<0&&(a=-a),lr.copy(this);let c=1/a,l=1/o,u=1/s;return lr.elements[0]*=c,lr.elements[1]*=c,lr.elements[2]*=c,lr.elements[4]*=l,lr.elements[5]*=l,lr.elements[6]*=l,lr.elements[8]*=u,lr.elements[9]*=u,lr.elements[10]*=u,t.setFromRotationMatrix(lr),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=bt,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=bt,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},cr=new W,lr=new K,ur=new W(0,0,0),dr=new W(1,1,1),fr=new W,pr=new W,mr=new W,hr=new K,gr=new pn,_r=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(V(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-V(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(V(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-V(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(V(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-V(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:z(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return hr.makeRotationFromQuaternion(e),this.setFromRotationMatrix(hr,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return gr.setFromEuler(this),this.setFromQuaternion(gr,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};_r.DEFAULT_ORDER=`XYZ`;var vr=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},yr=0,br=new W,xr=new pn,Sr=new K,Cr=new W,wr=new W,Tr=new W,Er=new pn,ei=new W(1,0,0),ti=new W(0,1,0),ni=new W(0,0,1),ri={type:`added`},ii={type:`removed`},ai={type:`childadded`,child:null},oi={type:`childremoved`,child:null},si=!0,ci=!0,li=class e extends en{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:yr++}),this.uuid=on(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new W,n=new _r,r=new pn,i=new W(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new K},normalMatrix:{value:new G}}),this.matrix=new K,this.matrixWorld=new K,this.matrixAutoUpdate=si,this.matrixWorldAutoUpdate=ci,this.matrixWorldNeedsUpdate=!1,this.layers=new vr,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return xr.setFromAxisAngle(e,t),this.quaternion.multiply(xr),this}rotateOnWorldAxis(e,t){return xr.setFromAxisAngle(e,t),this.quaternion.premultiply(xr),this}rotateX(e){return this.rotateOnAxis(ei,e)}rotateY(e){return this.rotateOnAxis(ti,e)}rotateZ(e){return this.rotateOnAxis(ni,e)}translateOnAxis(e,t){return br.copy(e).applyQuaternion(this.quaternion),this.position.add(br.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ei,e)}translateY(e){return this.translateOnAxis(ti,e)}translateZ(e){return this.translateOnAxis(ni,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Sr.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?Cr.copy(e):Cr.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),wr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Sr.lookAt(wr,Cr,this.up):Sr.lookAt(Cr,wr,this.up),this.quaternion.setFromRotationMatrix(Sr),r&&(Sr.extractRotation(r.matrixWorld),xr.setFromRotationMatrix(Sr),this.quaternion.premultiply(xr.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?B(`Object3D.add: object can't be added as a child of itself.`,e):e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(ri),ai.child=e,this.dispatchEvent(ai),ai.child=null):B(`Object3D.add: object not an instance of THREE.Object3D.`,e),this}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(ii),oi.child=e,this.dispatchEvent(oi),oi.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Sr.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Sr.multiply(e.parent.matrixWorld)),e.applyMatrix4(Sr),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(ri),ai.child=e,this.dispatchEvent(ai),ai.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(wr,e,Tr),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(wr,Er,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1)===!0&&(n=!0),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}return n}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,r.matrixWorldAutoUpdate=this.matrixWorldAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isMesh&&(r.count=this.count),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON()),this.morphTexture!==null&&(r.morphTexture=this.morphTexture.toJSON(e))),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}static get DEFAULT_MATRIX_AUTO_UPDATE(){return Tt(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),si}static set DEFAULT_MATRIX_AUTO_UPDATE(e){Tt(`Object3D: "DEFAULT_MATRIX_AUTO_UPDATE" has been deprecated. Set "matrixAutoUpdate" per object instead.`),si=e}static get DEFAULT_MATRIX_WORLD_AUTO_UPDATE(){return Tt(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),ci}static set DEFAULT_MATRIX_WORLD_AUTO_UPDATE(e){Tt(`Object3D: "DEFAULT_MATRIX_WORLD_AUTO_UPDATE" has been deprecated. Set "matrixWorldAutoUpdate" per object instead.`),ci=e}};li.DEFAULT_UP=new W(0,1,0);var ui=class extends li{constructor(){super(),this.isGroup=!0,this.type=`Group`}},di={type:`move`},fi=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new ui,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new ui,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new W,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new W),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new ui,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new W,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new W,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(di)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new ui;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},pi={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},mi={h:0,s:0,l:0},hi={h:0,s:0,l:0};function gi(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var q=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){return t===void 0&&n===void 0?e&&e.isColor?this.copy(e):typeof e==`number`?this.setHex(e):typeof e==`string`&&this.setStyle(e):this.setRGB(e,t,n),this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=mt){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,yn.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=yn.workingColorSpace){return this.r=e,this.g=t,this.b=n,yn.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=yn.workingColorSpace){if(e=sn(e,1),t=V(t,0,1),n=V(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=gi(i,r,e+1/3),this.g=gi(i,r,e),this.b=gi(i,r,e-1/3)}return yn.colorSpaceToWorking(this,r),this}setStyle(e,t=mt){function n(t){t!==void 0&&parseFloat(t)<1&&z(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:z(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);z(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=mt){let n=pi[e.toLowerCase()];return n===void 0?z(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=bn(e.r),this.g=bn(e.g),this.b=bn(e.b),this}copyLinearToSRGB(e){return this.r=xn(e.r),this.g=xn(e.g),this.b=xn(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=mt){return yn.workingToColorSpace(_i.copy(this),e),Math.round(V(_i.r*255,0,255))*65536+Math.round(V(_i.g*255,0,255))*256+Math.round(V(_i.b*255,0,255))}getHexString(e=mt){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=yn.workingColorSpace){yn.workingToColorSpace(_i.copy(this),t);let n=_i.r,r=_i.g,i=_i.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=yn.workingColorSpace){return yn.workingToColorSpace(_i.copy(this),t),e.r=_i.r,e.g=_i.g,e.b=_i.b,e}getStyle(e=mt){yn.workingToColorSpace(_i.copy(this),e);let t=_i.r,n=_i.g,r=_i.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(mi),this.setHSL(mi.h+e,mi.s+t,mi.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(mi),e.getHSL(hi),mi.s===0&&(mi.h=hi.h),hi.s===0&&(hi.h=mi.h);let n=cn(mi.h,hi.h,t),r=cn(mi.s,hi.s,t),i=cn(mi.l,hi.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},_i=new q;q.NAMES=pi;var vi=class e{constructor(e,t=25e-5){this.isFogExp2=!0,this.name=``,this.color=new q(e),this.density=t}clone(){return new e(this.color,this.density)}toJSON(){return{type:`FogExp2`,name:this.name,color:this.color.getHex(),density:this.density}}},yi=class extends li{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new _r,this.environmentIntensity=1,this.environmentRotation=new _r,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},bi=new W,xi=new W,Si=new W,Ci=new W,wi=new W,Ti=new W,Ei=new W,ea=new W,ta=new W,na=new W,ra=new rr,ia=new rr,aa=new rr,oa=class e{constructor(e=new W,t=new W,n=new W){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),bi.subVectors(e,t),r.cross(bi);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){bi.subVectors(r,t),xi.subVectors(n,t),Si.subVectors(e,t);let a=bi.dot(bi),o=bi.dot(xi),s=bi.dot(Si),c=xi.dot(xi),l=xi.dot(Si),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,Ci)!==null&&Ci.x>=0&&Ci.y>=0&&Ci.x+Ci.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,Ci)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,Ci.x),s.addScaledVector(a,Ci.y),s.addScaledVector(o,Ci.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return ra.setScalar(0),ia.setScalar(0),aa.setScalar(0),ra.fromBufferAttribute(e,t),ia.fromBufferAttribute(e,n),aa.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(ra,i.x),a.addScaledVector(ia,i.y),a.addScaledVector(aa,i.z),a}static isFrontFacing(e,t,n,r){return bi.subVectors(n,t),xi.subVectors(e,t),bi.cross(xi).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return bi.subVectors(this.c,this.b),xi.subVectors(this.a,this.b),bi.cross(xi).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;wi.subVectors(r,n),Ti.subVectors(i,n),ea.subVectors(e,n);let s=wi.dot(ea),c=Ti.dot(ea);if(s<=0&&c<=0)return t.copy(n);ta.subVectors(e,r);let l=wi.dot(ta),u=Ti.dot(ta);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(wi,a);na.subVectors(e,i);let f=wi.dot(na),p=Ti.dot(na);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(Ti,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return Ei.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(Ei,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(wi,a).addScaledVector(Ti,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},sa=class{constructor(e=new W(1/0,1/0,1/0),t=new W(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(la.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(la.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=la.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,la):la.fromBufferAttribute(r,t),la.applyMatrix4(e.matrixWorld),this.expandByPoint(la);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),ua.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),ua.copy(e.boundingBox)),ua.applyMatrix4(e.matrixWorld),this.union(ua)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return!e.isEmpty()&&(this.clampPoint(e.center,la),la.distanceToSquared(e.center)<=e.radius*e.radius)}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty()||(this.getCenter(_a),va.subVectors(this.max,_a),da.subVectors(e.a,_a),fa.subVectors(e.b,_a),pa.subVectors(e.c,_a),!Sa(xa,da,fa,pa,va)))return!1;ma.subVectors(fa,da),ha.subVectors(pa,fa),ga.subVectors(da,pa);let t=[0,-ma.z,ma.y,0,-ha.z,ha.y,0,-ga.z,ga.y,ma.z,0,-ma.x,ha.z,0,-ha.x,ga.z,0,-ga.x,-ma.y,ma.x,0,-ha.y,ha.x,0,-ga.y,ga.x,0];return Sa(t,da,fa,pa,va)?(ya.crossVectors(ma,ha),t=[ya.x,ya.y,ya.z],Sa(t,da,fa,pa,va)):!1}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,la).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(la).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(ca[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),ca[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),ca[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),ca[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),ca[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),ca[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),ca[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),ca[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(ca)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},ca=[new W,new W,new W,new W,new W,new W,new W,new W],la=new W,ua=new sa,da=new W,fa=new W,pa=new W,ma=new W,ha=new W,ga=new W,_a=new W,va=new W,ya=new W,ba=new W,xa=[1,0,0,0,1,0,0,0,1];function Sa(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){ba.fromArray(e,a);let o=i.x*Math.abs(ba.x)+i.y*Math.abs(ba.y)+i.z*Math.abs(ba.z),s=t.dot(ba),c=n.dot(ba),l=r.dot(ba);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var Ca=new W,wa=new U,Ta=0,Ea=class extends en{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Ta++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=vt,this.updateRanges=[],this.gpuType=g,this.version=0,this._normalizationScale=e===void 0?void 0:un(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)wa.fromBufferAttribute(this,t),wa.applyMatrix3(e),this.setXY(t,wa.x,wa.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Ca.fromBufferAttribute(this,t),Ca.applyMatrix3(e),this.setXYZ(t,Ca.x,Ca.y,Ca.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Ca.fromBufferAttribute(this,t),Ca.applyMatrix4(e),this.setXYZ(t,Ca.x,Ca.y,Ca.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Ca.fromBufferAttribute(this,t),Ca.applyNormalMatrix(e),this.setXYZ(t,Ca.x,Ca.y,Ca.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Ca.fromBufferAttribute(this,t),Ca.transformDirection(e),this.setXYZ(t,Ca.x,Ca.y,Ca.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?dn(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?fn(e,this.array):Math.round(e*t)}},eo=class extends Ea{constructor(e,t,n){super(new Uint16Array(e),t,n)}},to=class extends Ea{constructor(e,t,n){super(new Uint32Array(e),t,n)}},J=class extends Ea{constructor(e,t,n){super(new Float32Array(e),t,n)}},no=new sa,ro=new W,io=new W,ao=class{constructor(e=new W,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?no.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return this.radius>=0&&e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){if(this.isEmpty()||e.isEmpty())return!1;let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?e.makeEmpty():(e.set(this.center,this.center),e.expandByScalar(this.radius)),e}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;ro.subVectors(e,this.center);let t=ro.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(ro,n/e),this.radius+=n}return this}union(e){return e.isEmpty()||(this.isEmpty()?this.copy(e):this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(io.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(ro.copy(e.center).add(io)),this.expandByPoint(ro.copy(e.center).sub(io)))),this}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},oo=0,so=new K,co=new li,lo=new W,uo=new sa,fo=new sa,po=new W,mo=new W,ho=new W,go=class e extends en{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:oo++}),this.uuid=on(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(function(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}(e)?to:eo)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new G().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return so.makeRotationFromQuaternion(e),this.applyMatrix4(so),this}rotateX(e){return so.makeRotationX(e),this.applyMatrix4(so),this}rotateY(e){return so.makeRotationY(e),this.applyMatrix4(so),this}rotateZ(e){return so.makeRotationZ(e),this.applyMatrix4(so),this}translate(e,t,n){return so.makeTranslation(e,t,n),this.applyMatrix4(so),this}scale(e,t,n){return so.makeScale(e,t,n),this.applyMatrix4(so),this}lookAt(e){return co.lookAt(e),co.updateMatrix(),this.applyMatrix4(co.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(lo).negate(),this.translate(lo.x,lo.y,lo.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new J(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&z(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new sa);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new W(-1/0,-1/0,-1/0),new W(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];uo.setFromBufferAttribute(n),this.morphTargetsRelative?(mo.addVectors(this.boundingBox.min,uo.min),ho.addVectors(this.boundingBox.max,uo.max),this.boundingBox.expandByPoint(mo),this.boundingBox.expandByPoint(ho)):(this.boundingBox.expandByPoint(uo.min),this.boundingBox.expandByPoint(uo.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&B(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ao);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)B(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new W,1/0);else if(e){let n=this.boundingSphere.center;if(uo.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];fo.setFromBufferAttribute(n),this.morphTargetsRelative?(mo.addVectors(uo.min,fo.min),ho.addVectors(uo.max,fo.max),uo.expandByPoint(mo),uo.expandByPoint(ho)):(uo.expandByPoint(fo.min),uo.expandByPoint(fo.max))}uo.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)po.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(po));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)po.fromBufferAttribute(a,t),o&&(lo.fromBufferAttribute(e,t),po.add(lo)),r=Math.max(r,n.distanceToSquared(po))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&B(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){B(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new Ea(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new W,s[e]=new W;let l=new W,u=new W,d=new W,f=new U,p=new U,m=new U,h=new W,g=new W;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=Math.min(e.count,r+i);t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new W,b=new W,x=new W,S=new W;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),y.lengthSq()===0&&(Math.abs(S.x)<.9?y.set(1,0,0):y.set(0,1,0),y.crossVectors(S,y).normalize()),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new Ea(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new W,i=new W,a=new W,o=new W,s=new W,c=new W,l=new W,u=new W;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)po.fromBufferAttribute(e,t),po.normalize(),e.setXYZ(t,po.x,po.y,po.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new Ea(a,r,i)}if(this.index===null)return z(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},_o=class{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e===void 0?0:e.length/t,this.usage=vt,this.updateRanges=[],this.version=0,this.uuid=on()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let r=0,i=this.stride;r<i;r++)this.array[e+r]=t.array[n+r];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=vo(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=this.array.slice(0).buffer);let n=new this.array.constructor(e.arrayBuffers[t]),r=new this.constructor(n,this.stride);return r.setUsage(this.usage),r}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){e.arrayBuffers===void 0&&(e.arrayBuffers={});let t=vo(this.array);e.arrayBuffers[t]===void 0&&(e.arrayBuffers[t]=Array.from(new Uint32Array(this.array.slice(0).buffer)));let n={uuid:this.uuid,buffer:t,type:this.array.constructor.name,stride:this.stride};return n.usage=this.usage,n}};function vo(e){return e.buffer._uuid===void 0&&(e.buffer._uuid=on()),e.byteOffset===0&&e.byteLength===e.buffer.byteLength?e.buffer._uuid:e.buffer._uuid+`:`+e.byteOffset+`:`+e.byteLength}var yo=new W,bo=class e{constructor(e,t,n,r=!1){this.isInterleavedBufferAttribute=!0,this.name=``,this.data=e,this.itemSize=t,this.offset=n,this.normalized=r,this._normalizationScale=e===void 0?void 0:un(e.array)}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)yo.fromBufferAttribute(this,t),yo.applyMatrix4(e),this.setXYZ(t,yo.x,yo.y,yo.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)yo.fromBufferAttribute(this,t),yo.applyNormalMatrix(e),this.setXYZ(t,yo.x,yo.y,yo.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)yo.fromBufferAttribute(this,t),yo.transformDirection(e),this.setXYZ(t,yo.x,yo.y,yo.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=this._denormalize(t)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=this._denormalize(t)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=this._denormalize(t)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=this._denormalize(t)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,r){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=r,this.data.array[e+3]=i,this}clone(t){if(t===void 0){Ct(`InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return new Ea(new this.array.constructor(e),this.itemSize,this.normalized)}return t.interleavedBuffers===void 0&&(t.interleavedBuffers={}),t.interleavedBuffers[this.data.uuid]===void 0&&(t.interleavedBuffers[this.data.uuid]=this.data.clone(t)),new e(t.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){Ct(`InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.`);let e=[];for(let t=0;t<this.count;t++){let n=t*this.data.stride+this.offset;for(let t=0;t<this.itemSize;t++)e.push(this.data.array[n+t])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:e,normalized:this.normalized}}return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}_denormalize(e){let t=this._normalizationScale;return t===void 0?dn(e,this.data.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?fn(e,this.data.array):Math.round(e*t)}},xo=new W,So=new W,Co=new G,wo=class{constructor(e=new W(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=xo.subVectors(n,t).cross(So.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(xo),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||Co.getNormalMatrix(e),r=this.coplanarPoint(xo).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},To=0,Eo=class extends en{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:To++}),this.uuid=on(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new q(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=_t,this.stencilZFail=_t,this.stencilZPass=_t,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){z(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?z(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new q().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance===null?1/0:e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new wo().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new U().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new U().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},es=new W,ts=new W,ns=new W,rs=new W,e=class{constructor(e=new W,t=new W(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,es)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=es.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(es.copy(this.origin).addScaledVector(this.direction,t),es.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){ts.copy(e).add(t).multiplyScalar(.5),ns.copy(t).sub(e).normalize(),rs.copy(this.origin).sub(ts);let i=e.distanceTo(t)*.5,a=-this.direction.dot(ns),o=rs.dot(this.direction),s=-rs.dot(ns),c=rs.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(ts).addScaledVector(ns,d),f}intersectSphere(e,t){if(e.radius<0)return null;es.subVectors(e.center,this.origin);let n=es.dot(this.direction),r=es.dot(es)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,es)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,ee,M;if(y>=b&&y>=x?(w=s,D=u,A=p,M=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,ee=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,ee=_)):b>=x?(w=c,D=d,A=m,M=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,ee=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,ee=v)):(w=l,D=f,A=h,M=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,ee=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,ee=g)),w===0)return null;let N=S/w,te=C/w,ne=1/w,re=T-N*D,P=E-te*D,ie=O-N*A,ae=k-te*A,oe=j-N*M,se=ee-te*M,ce=oe*ae-se*ie,le=re*se-P*oe,ue=ie*P-ae*re;if(r){if(ce<0||le<0||ue<0)return null}else if((ce<0||le<0||ue<0)&&(ce>0||le>0||ue>0))return null;let de=ce+le+ue;if(de===0)return null;let fe=ne*(ce*D+le*A+ue*M);return(de>0?fe<0:fe>0)?null:this.at(fe/de,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},as=class extends Eo{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new q(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new _r,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},os=new K,ss=new e,cs=new ao,ls=new W,us=new W,ds=new W,fs=new W,ps=new W,ms=new W,hs=new W,gs=new U,_s=new U,vs=new U,ys=new rr,bs=new rr,xs=new W,Ss=new W,Y=class extends li{constructor(e=new go,t=new as){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this.count=e.count,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){return this.getVertexAttribute(`position`,e,t)}getVertexAttribute(e,t,n){let r=this.geometry,i=r.attributes[e],a=r.morphAttributes[e],o=r.morphTargetsRelative;n.fromBufferAttribute(i,t);let s=this.morphTargetInfluences;if(a&&s){bs.setScalar(0);for(let e=0,r=a.length;e<r;e++){let r=s[e];r!==0&&(ys.fromBufferAttribute(a[e],t),o?bs.addScaledVector(ys,r):bs.addScaledVector(ys.sub(n),r))}n.add(bs)}return n}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),cs.copy(n.boundingSphere),cs.applyMatrix4(i),ss.copy(e.ray).recast(e.near),cs.containsPoint(ss.origin)===!1&&(ss.intersectSphere(cs,ls)===null||ss.origin.distanceToSquared(ls)>(e.far-e.near)**2)||(os.copy(i).invert(),ss.copy(e.ray).applyMatrix4(os),(n.boundingBox===null||ss.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,ss)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=Cs(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=Cs(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=Cs(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=Cs(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function Cs(e,t,n,r,i,a,o,s,c,l){e.getVertexAttribute(`position`,s,us),e.getVertexAttribute(`position`,c,ds),e.getVertexAttribute(`position`,l,fs);let u=function(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;Ss.copy(s),Ss.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(Ss);return c<n.near||c>n.far?null:{distance:c,point:Ss.clone(),object:e}}(e,t,n,r,us,ds,fs,xs);if(u){let t=new W;oa.getBarycoord(xs,us,ds,fs,t),i&&(e.getVertexAttribute(`uv`,s,gs),e.getVertexAttribute(`uv`,c,_s),e.getVertexAttribute(`uv`,l,vs),u.uv=new U().addScaledVector(gs,t.x).addScaledVector(_s,t.y).addScaledVector(vs,t.z)),a&&(e.getVertexAttribute(`uv1`,s,gs),e.getVertexAttribute(`uv1`,c,_s),e.getVertexAttribute(`uv1`,l,vs),u.uv1=new U().addScaledVector(gs,t.x).addScaledVector(_s,t.y).addScaledVector(vs,t.z)),o&&(e.getVertexAttribute(`normal`,s,ps),e.getVertexAttribute(`normal`,c,ms),e.getVertexAttribute(`normal`,l,hs),u.normal=new W().addScaledVector(ps,t.x).addScaledVector(ms,t.y).addScaledVector(hs,t.z),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let n={a:s,b:c,c:l,normal:new W,materialIndex:0};oa.getNormal(us,ds,fs,n.normal),u.face=n,u.barycoord=t}return u}var ws=new rr,Ts=new rr,Es=new rr,ec=new rr,tc=new rr,nc=new W,rc=new ao,ic=new K,ac=new e,oc=class extends Y{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type=`SkinnedMesh`,this.bindMode=is,this.bindMatrix=new K,this.bindMatrixInverse=new K,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){let e=this.geometry;this.boundingBox===null&&(this.boundingBox=new sa),this.boundingBox.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,nc),this.boundingBox.expandByPoint(nc)}computeBoundingSphere(){let e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new ao),this.boundingSphere.makeEmpty();let t=e.getAttribute(`position`);for(let e=0;e<t.count;e++)this.getVertexPosition(e,nc),this.boundingSphere.expandByPoint(nc)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}raycast(e,t){let n=this.material,r=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),rc.copy(this.boundingSphere),rc.applyMatrix4(r),e.ray.intersectsSphere(rc)!==!1&&(ic.copy(r).invert(),ac.copy(e.ray).applyMatrix4(ic),this.boundingBox===null||ac.intersectsBox(this.boundingBox)!==!1)&&this._computeIntersections(e,t,ac))}getVertexAttribute(e,t,n){return super.getVertexAttribute(e,t,n),e===`position`?this.applyBoneTransform(t,n):(e===`normal`||e===`tangent`)&&(tc.set(n.x,n.y,n.z,0),this.applyBoneTransform(t,tc),n.x=tc.x,n.y=tc.y,n.z=tc.z),n}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){let e=new rr,t=this.geometry.attributes.skinWeight;for(let n=0,r=t.count;n<r;n++){e.fromBufferAttribute(t,n);let r=1/e.manhattanLength();r===1/0?e.set(1,0,0,0):e.multiplyScalar(r),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===`attached`?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===`detached`?this.bindMatrixInverse.copy(this.bindMatrix).invert():z(`SkinnedMesh: Unrecognized bindMode: `+this.bindMode)}applyBoneTransform(e,t){let n=this.skeleton,r=this.geometry;Ts.fromBufferAttribute(r.attributes.skinIndex,e),Es.fromBufferAttribute(r.attributes.skinWeight,e),t.isVector4?(ws.copy(t),t.set(0,0,0,0)):(ws.set(t.x,t.y,t.z,1),t.set(0,0,0)),ws.applyMatrix4(this.bindMatrix);for(let e=0;e<4;e++){let r=Es.getComponent(e);if(r!==0){let i=Ts.getComponent(e);ec.copy(ws).applyMatrix4(n.boneInverses[i]).applyMatrix4(n.bones[i].matrixWorld),t.addScaledVector(ec,r)}}return t.isVector4&&(t.w=ws.w),t.applyMatrix4(this.bindMatrixInverse)}},sc=class extends li{constructor(){super(),this.isBone=!0,this.type=`Bone`}},cc=class extends nr{constructor(e=null,t=1,n=1,r,a,o,s,c,l=i,u=i,d,f){super(null,o,s,c,l,u,r,a,d,f),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},lc=new K,uc=new K,dc=class e{constructor(e=[],t=[]){this.uuid=on(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.previousBoneTexture=null,this.init()}init(){let e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){z(`Skeleton: Number of inverse bone matrices does not match amount of bones.`),this.boneInverses=[];for(let e=0,t=this.bones.length;e<t;e++)this.boneInverses.push(new K)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){let t=new K;this.bones[e]&&t.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(t)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&t.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){let t=this.bones[e];t&&(t.parent&&t.parent.isBone?(t.matrix.copy(t.parent.matrixWorld).invert(),t.matrix.multiply(t.matrixWorld)):t.matrix.copy(t.matrixWorld),t.matrix.decompose(t.position,t.quaternion,t.scale))}}update(){let e=this.bones,t=this.boneInverses,n=this.boneMatrices,r=this.boneTexture;for(let r=0,i=e.length;r<i;r++){let i=e[r]?e[r].matrixWorld:uc;lc.multiplyMatrices(i,t[r]),lc.toArray(n,r*16)}r!==null&&(r.needsUpdate=!0)}clone(){return new e(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);let t=new Float32Array(e*e*4);t.set(this.boneMatrices);let n=new cc(t,e,e,T,g);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){let n=this.bones[t];if(n.name===e)return n}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null),this.previousBoneTexture!==null&&(this.previousBoneTexture.dispose(),this.previousBoneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,r=e.bones.length;n<r;n++){let r=e.bones[n],i=t[r];i===void 0&&(z(`Skeleton: No bone found with UUID:`,r),i=new sc),this.bones.push(i),this.boneInverses.push(new K().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){let e={metadata:{version:4.7,type:`Skeleton`,generator:`Skeleton.toJSON`},bones:[],boneInverses:[]};e.uuid=this.uuid;let t=this.bones,n=this.boneInverses;for(let r=0,i=t.length;r<i;r++){let i=t[r];e.bones.push(i.uuid);let a=n[r];e.boneInverses.push(a.toArray())}return e}},fc=class extends Ea{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},pc=new K,mc=new K,hc=[],gc=new sa,_c=new K,vc=new Y,yc=new ao,bc=class extends Y{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new fc(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.previousMorphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,_c)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new sa),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,pc),gc.copy(e.boundingBox).applyMatrix4(pc),this.boundingBox.union(gc)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new ao),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,pc),yc.copy(e.boundingSphere).applyMatrix4(pc),this.boundingSphere.union(yc)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(vc.geometry=this.geometry,vc.material=this.material,vc.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),yc.copy(this.boundingSphere),yc.applyMatrix4(n),e.ray.intersectsSphere(yc)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,pc),mc.multiplyMatrices(n,pc),vc.matrixWorld=mc,vc.raycast(e,hc);for(let e=0,n=hc.length;e<n;e++){let n=hc[e];n.instanceId=i,n.object=this,t.push(n)}hc.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new fc(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new cc(new Float32Array(r*this.count),r,this.count,O,g));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this.previousMorphTexture!==null&&(this.previousMorphTexture.dispose(),this.previousMorphTexture=null)}},xc=new ao,Sc=new U(.5,.5),Cc=new W,wc=class{constructor(e=new wo,t=new wo,n=new wo,r=new wo,i=new wo,a=new wo){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=bt,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),xc.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),xc.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(xc)}intersectsSprite(e){return xc.center.set(0,0,0),xc.radius=.7071067811865476+Sc.distanceTo(e.center),xc.applyMatrix4(e.matrixWorld),this.intersectsSphere(xc)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(Cc.x=r.normal.x>0?e.max.x:e.min.x,Cc.y=r.normal.y>0?e.max.y:e.min.y,Cc.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(Cc)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Tc=new K,Ec=class e{constructor(){this.coordinateSystem=bt,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];Tc.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new wc),n[e].setFromProjectionMatrix(Tc,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new wc),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},el=class extends Eo{constructor(e){super(),this.isLineBasicMaterial=!0,this.type=`LineBasicMaterial`,this.color=new q(0xffffff),this.map=null,this.linewidth=1,this.linecap=`round`,this.linejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}},tl=new W,nl=new W,rl=new K,il=new e,al=new ao,ol=new W,sl=new W,cl=class extends li{constructor(e=new go,t=new el){super(),this.isLine=!0,this.type=`Line`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[0];for(let e=1,r=t.count;e<r;e++)tl.fromBufferAttribute(t,e-1),nl.fromBufferAttribute(t,e),n[e]=n[e-1],n[e]+=tl.distanceTo(nl);e.setAttribute(`lineDistance`,new J(n,1))}else z(`Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),al.copy(n.boundingSphere),al.applyMatrix4(r),al.radius+=i,e.ray.intersectsSphere(al)===!1)return;rl.copy(r).invert(),il.copy(e.ray).applyMatrix4(rl);let o=i/r.getMaxScaleOnAxis(),s=o*o,c=this.isLineSegments?2:1,l=n.index,u=n.attributes.position;if(l!==null){let n=Math.max(0,a.start),r=Math.min(l.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=l.getX(i),r=l.getX(i+1),a=ll(this,e,il,s,n,r,i);a&&t.push(a)}if(this.isLineLoop){let i=l.getX(r-1),a=l.getX(n),o=ll(this,e,il,s,i,a,r-1);o&&t.push(o)}}else{let n=Math.max(0,a.start),r=Math.min(u.count,a.start+a.count);for(let i=n,a=r-1;i<a;i+=c){let n=ll(this,e,il,s,i,i+1,i);n&&t.push(n)}if(this.isLineLoop){let i=ll(this,e,il,s,r-1,n,r-1);i&&t.push(i)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function ll(e,t,n,r,i,a,o){let s=e.geometry.attributes.position;if(tl.fromBufferAttribute(s,i),nl.fromBufferAttribute(s,a),n.distanceSqToSegment(tl,nl,ol,sl)>r)return;ol.applyMatrix4(e.matrixWorld);let c=t.ray.origin.distanceTo(ol);if(!(c<t.near||c>t.far))return{distance:c,point:sl.clone().applyMatrix4(e.matrixWorld),index:o,face:null,faceIndex:null,barycoord:null,object:e}}var ul=new W,dl=new W,fl=class extends cl{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type=`LineSegments`}computeLineDistances(){let e=this.geometry;if(e.index===null){let t=e.attributes.position,n=[];for(let e=0,r=t.count;e<r;e+=2)ul.fromBufferAttribute(t,e),dl.fromBufferAttribute(t,e+1),n[e]=e===0?0:n[e-1],n[e+1]=n[e]+ul.distanceTo(dl);e.setAttribute(`lineDistance`,new J(n,1))}else z(`LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.`);return this}},pl=class extends cl{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type=`LineLoop`}},ml=class extends Eo{constructor(e){super(),this.isPointsMaterial=!0,this.type=`PointsMaterial`,this.color=new q(0xffffff),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},hl=new K,gl=new e,_l=new ao,vl=new W,yl=class extends li{constructor(e=new go,t=new ml){super(),this.isPoints=!0,this.type=`Points`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),_l.copy(n.boundingSphere),_l.applyMatrix4(r),_l.radius+=i,e.ray.intersectsSphere(_l)===!1)return;hl.copy(r).invert(),gl.copy(e.ray).applyMatrix4(hl);let o=i/r.getMaxScaleOnAxis(),s=o*o,c=n.index,l=n.attributes.position;if(c!==null){let n=Math.max(0,a.start),i=Math.min(c.count,a.start+a.count);for(let a=n,o=i;a<o;a++){let n=c.getX(a);vl.fromBufferAttribute(l,n),bl(vl,n,s,r,e,t,this)}}else{let n=Math.max(0,a.start),i=Math.min(l.count,a.start+a.count);for(let a=n,o=i;a<o;a++)vl.fromBufferAttribute(l,a),bl(vl,a,s,r,e,t,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function bl(e,t,n,r,i,a,o){let s=gl.distanceSqToPoint(e);if(s<n){let n=new W;gl.closestPointToPoint(e,n),n.applyMatrix4(r);let c=i.ray.origin.distanceTo(n);if(c<i.near||c>i.far)return;a.push({distance:c,distanceToRay:Math.sqrt(s),point:n,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var xl=class extends nr{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},Sl=class extends nr{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},Cl=class extends nr{constructor(e,t,n=h,r,a,o,s=i,c=i,l,u=E,d=1){if(u!==1026&&u!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:d},r,a,o,s,c,u,n,l),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Tn(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},wl=class extends Cl{constructor(e,t=h,n=301,r,a,o=i,s=i,c,l=E){let u={width:e,height:e,depth:1},d=[u,u,u,u,u,u];super(e,e,t,n,r,a,o,s,c,l),this.image=d,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},Tl=class extends nr{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},X=class e extends go{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new J(c,3)),this.setAttribute(`normal`,new J(l,3)),this.setAttribute(`uv`,new J(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new W;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},El=class e extends go{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new W,_=new W,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new J(u,3)),this.setAttribute(`normal`,new J(d,3)),this.setAttribute(`uv`,new J(f,2));function _(n){let i=p,a=new U,m=new W,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},eu=class e extends El{constructor(e=1,t=1,n=32,r=1,i=!1,a=0,o=Math.PI*2){super(0,e,t,n,r,i,a,o),this.type=`ConeGeometry`,this.parameters={radius:e,height:t,radialSegments:n,heightSegments:r,openEnded:i,thetaStart:a,thetaLength:o}}static fromJSON(t){return new e(t.radius,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},tu=class e extends go{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];(function(e){let n=new W,r=new W,i=new W;for(let a=0;a<t.length;a+=3)c(t[a+0],n),c(t[a+1],r),c(t[a+2],i),o(n,r,i,e)})(r),function(e){let t=new W;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}(n),function(){let e=new W;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=u(e)/2/Math.PI+.5,r=d(e)/Math.PI+.5;a.push(n,1-r)}(function(){let e=new W,t=new W,n=new W,r=new W,o=new U,s=new U,c=new U;for(let d=0,f=0;d<i.length;d+=9,f+=6){e.set(i[d+0],i[d+1],i[d+2]),t.set(i[d+3],i[d+4],i[d+5]),n.set(i[d+6],i[d+7],i[d+8]),o.set(a[f+0],a[f+1]),s.set(a[f+2],a[f+3]),c.set(a[f+4],a[f+5]),r.copy(e).add(t).add(n).divideScalar(3);let p=u(r);l(o,f+0,e,p),l(s,f+2,t,p),l(c,f+4,n,p)}})(),function(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}()}(),this.setAttribute(`position`,new J(i,3)),this.setAttribute(`normal`,new J(i.slice(),3)),this.setAttribute(`uv`,new J(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(s(a[e][n+1]),s(a[e+1][n]),s(a[e][n])):(s(a[e][n+1]),s(a[e+1][n+1]),s(a[e+1][n]))}}function s(e){i.push(e.x,e.y,e.z)}function c(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function l(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function u(e){return Math.atan2(e.z,-e.x)}function d(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},nu=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){z(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),(c=n[r]-a)<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=e-1e-4,r=e+1e-4;n<0&&(n=0),r>1&&(r=1);let i=this.getPoint(n),a=this.getPoint(r),o=t||(i.isVector2?new U:new W);return o.copy(a).sub(i).normalize(),o}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new W,r=[],i=[],a=[],o=new W,s=new K;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new W)}i[0]=new W,a[0]=new W;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(V(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(V(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},ru=class extends nu{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new U){let n=Math.PI*2,r=this.aEndAngle-this.aStartAngle,i=Math.abs(r)<2**-52;for(;r<0;)r+=n;for(;r>n;)r-=n;r<2**-52&&(r=i?0:n),this.aClockwise===!0&&!i&&(r===n?r=-n:r-=n);let a=this.aStartAngle+e*r,o=this.aX+this.xRadius*Math.cos(a),s=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=o-this.aX,r=s-this.aY;o=n*e-r*t+this.aX,s=n*t+r*e+this.aY}return t.set(o,s)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},t=class extends ru{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function n(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var ou=new W,su=new W,cu=new n,lu=new n,uu=new n,du=class extends nu{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new W){let n=this.points,r=n.length,i=(r-+!this.closed)*e,a=Math.floor(i),o=i-a,s,c;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:o===0&&a===r-1&&(a=r-2,o=1),this.closed||a>0?s=n[(a-1)%r]:(su.subVectors(n[0],n[1]).add(n[0]),s=su);let l=n[a%r],u=n[(a+1)%r];if(this.closed||a+2<r?c=n[(a+2)%r]:(ou.subVectors(n[r-1],n[r-2]).add(n[r-1]),c=ou),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=s.distanceToSquared(l)**+e,n=l.distanceToSquared(u)**+e,r=u.distanceToSquared(c)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),cu.initNonuniformCatmullRom(s.x,l.x,u.x,c.x,t,n,r),lu.initNonuniformCatmullRom(s.y,l.y,u.y,c.y,t,n,r),uu.initNonuniformCatmullRom(s.z,l.z,u.z,c.z,t,n,r)}else this.curveType===`catmullrom`&&(cu.initCatmullRom(s.x,l.x,u.x,c.x,this.tension),lu.initCatmullRom(s.y,l.y,u.y,c.y,this.tension),uu.initCatmullRom(s.z,l.z,u.z,c.z,this.tension));return t.set(cu.calc(o),lu.calc(o),uu.calc(o)),t}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new W().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function fu(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function pu(e,t,n,r){return function(e,t){let n=1-e;return n*n*t}(e,t)+2*(1-e)*e*n+e*e*r}function mu(e,t,n,r,i){return function(e,t){let n=1-e;return n*n*n*t}(e,t)+function(e,t){let n=1-e;return 3*n*n*e*t}(e,n)+3*(1-e)*e*e*r+e*e*e*i}var hu=class extends nu{constructor(e=new U,t=new U,n=new U,r=new U){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new U){let n=this.v0,r=this.v1,i=this.v2,a=this.v3;return t.set(mu(e,n.x,r.x,i.x,a.x),mu(e,n.y,r.y,i.y,a.y)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},r=class extends nu{constructor(e=new W,t=new W,n=new W,r=new W){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new W){let n=this.v0,r=this.v1,i=this.v2,a=this.v3;return t.set(mu(e,n.x,r.x,i.x,a.x),mu(e,n.y,r.y,i.y,a.y),mu(e,n.z,r.z,i.z,a.z)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},_u=class extends nu{constructor(e=new U,t=new U){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new U){return e===1?t.copy(this.v2):(t.copy(this.v2).sub(this.v1),t.multiplyScalar(e).add(this.v1)),t}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new U){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},vu=class extends nu{constructor(e=new W,t=new W){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new W){return e===1?t.copy(this.v2):(t.copy(this.v2).sub(this.v1),t.multiplyScalar(e).add(this.v1)),t}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new W){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},yu=class extends nu{constructor(e=new U,t=new U,n=new U){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new U){let n=this.v0,r=this.v1,i=this.v2;return t.set(pu(e,n.x,r.x,i.x),pu(e,n.y,r.y,i.y)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},bu=class extends nu{constructor(e=new W,t=new W,n=new W){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new W){let n=this.v0,r=this.v1,i=this.v2;return t.set(pu(e,n.x,r.x,i.x),pu(e,n.y,r.y,i.y),pu(e,n.z,r.z,i.z)),t}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},xu=class extends nu{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new U){let n=this.points,r=(n.length-1)*e,i=Math.floor(r),a=r-i,o=n[i===0?i:i-1],s=n[i],c=n[i>n.length-2?n.length-1:i+1],l=n[i>n.length-3?n.length-1:i+2];return t.set(fu(a,o.x,s.x,c.x,l.x),fu(a,o.y,s.y,c.y,l.y)),t}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new U().fromArray(n))}return this}},Su=Object.freeze({__proto__:null,ArcCurve:t,CatmullRomCurve3:du,CubicBezierCurve:hu,CubicBezierCurve3:r,EllipseCurve:ru,LineCurve:_u,LineCurve3:vu,QuadraticBezierCurve:yu,QuadraticBezierCurve3:bu,SplineCurve:xu}),Cu=class extends nu{constructor(){super(),this.type=`CurvePath`,this.curves=[],this.autoClose=!1,this.cacheLengths=null}add(e){this.curves.push(e)}closePath(){let e=this.curves[0].getPoint(0),t=this.curves[this.curves.length-1].getPoint(1);if(!e.equals(t)){let n=e.isVector2===!0?`LineCurve`:`LineCurve3`;this.curves.push(new Su[n](t,e))}return this}getPoint(e,t){let n=e*this.getLength(),r=this.getCurveLengths(),i=0;for(;i<r.length;){if(r[i]>=n){let e=r[i]-n,a=this.curves[i],o=a.getLength(),s=o===0?0:1-e/o;return a.getPointAt(s,t)}i++}return null}getLength(){let e=this.getCurveLengths();return e[e.length-1]}updateArcLengths(){this.needsUpdate=!0,this.cacheLengths=null,this.getCurveLengths()}getCurveLengths(){if(this.cacheLengths&&this.cacheLengths.length===this.curves.length)return this.cacheLengths;let e=[],t=0;for(let n=0,r=this.curves.length;n<r;n++)t+=this.curves[n].getLength(),e.push(t);return this.cacheLengths=e,e}getSpacedPoints(e=40){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return this.autoClose&&t.push(t[0]),t}getPoints(e=12){let t=[],n;for(let r=0,i=this.curves;r<i.length;r++){let a=i[r],o=a.isEllipseCurve?e*2:a.isLineCurve||a.isLineCurve3?1:a.isSplineCurve?e*a.points.length:e,s=a.getPoints(o);for(let e=0;e<s.length;e++){let r=s[e];n&&n.equals(r)||(t.push(r),n=r)}}return this.autoClose&&t.length>1&&!t[t.length-1].equals(t[0])&&t.push(t[0]),t}copy(e){super.copy(e),this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(n.clone())}return this.autoClose=e.autoClose,this.cacheLengths=null,this}toJSON(){let e=super.toJSON();e.autoClose=this.autoClose,e.curves=[];for(let t=0,n=this.curves.length;t<n;t++){let n=this.curves[t];e.curves.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.autoClose=e.autoClose,this.curves=[];for(let t=0,n=e.curves.length;t<n;t++){let n=e.curves[t];this.curves.push(new Su[n.type]().fromJSON(n))}return this.cacheLengths=null,this}},wu=class extends Cu{constructor(e){super(),this.type=`Path`,this.currentPoint=new U,e&&this.setFromPoints(e)}setFromPoints(e){this.moveTo(e[0].x,e[0].y);for(let t=1,n=e.length;t<n;t++)this.lineTo(e[t].x,e[t].y);return this}moveTo(e,t){return this.currentPoint.set(e,t),this}lineTo(e,t){let n=new _u(this.currentPoint.clone(),new U(e,t));return this.curves.push(n),this.currentPoint.set(e,t),this}quadraticCurveTo(e,t,n,r){let i=new yu(this.currentPoint.clone(),new U(e,t),new U(n,r));return this.curves.push(i),this.currentPoint.set(n,r),this}bezierCurveTo(e,t,n,r,i,a){let o=new hu(this.currentPoint.clone(),new U(e,t),new U(n,r),new U(i,a));return this.curves.push(o),this.currentPoint.set(i,a),this}splineThru(e){let t=new xu([this.currentPoint.clone()].concat(e));return this.curves.push(t),this.currentPoint.copy(e[e.length-1]),this}arc(e,t,n,r,i,a){let o=this.currentPoint.x,s=this.currentPoint.y;return this.absarc(e+o,t+s,n,r,i,a),this}absarc(e,t,n,r,i,a){return this.absellipse(e,t,n,n,r,i,a),this}ellipse(e,t,n,r,i,a,o,s){let c=this.currentPoint.x,l=this.currentPoint.y;return this.absellipse(e+c,t+l,n,r,i,a,o,s),this}absellipse(e,t,n,r,i,a,o,s){let c=new ru(e,t,n,r,i,a,o,s);if(this.curves.length>0){let e=c.getPoint(0);e.equals(this.currentPoint)||this.lineTo(e.x,e.y)}this.curves.push(c);let l=c.getPoint(1);return this.currentPoint.copy(l),this}copy(e){return super.copy(e),this.currentPoint.copy(e.currentPoint),this}toJSON(){let e=super.toJSON();return e.currentPoint=this.currentPoint.toArray(),e}fromJSON(e){return super.fromJSON(e),this.currentPoint.fromArray(e.currentPoint),this}},Tu=class extends wu{constructor(e){super(e),this.uuid=on(),this.type=`Shape`,this.holes=[]}getPointsHoles(e){let t=[];for(let n=0,r=this.holes.length;n<r;n++)t[n]=this.holes[n].getPoints(e);return t}extractPoints(e){return{shape:this.getPoints(e),holes:this.getPointsHoles(e)}}copy(e){super.copy(e),this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.uuid=this.uuid,e.holes=[];for(let t=0,n=this.holes.length;t<n;t++){let n=this.holes[t];e.holes.push(n.toJSON())}return e}fromJSON(e){super.fromJSON(e),this.uuid=e.uuid,this.holes=[];for(let t=0,n=e.holes.length;t<n;t++){let n=e.holes[t];this.holes.push(new wu().fromJSON(n))}return this}};function Eu(e,t,n=2){let r=t&&t.length,i=r?t[0]*n:e.length,a=ed(e,0,i,n,!0),o=[],s,c,l;if(!a||a.next===a.prev)return o;if(r&&(a=function(e,t,n,r){let i=[];for(let n=0,a=t.length;n<a;n++){let o=ed(e,t[n]*r,n<a-1?t[n+1]*r:e.length,r,!1);o===o.next&&(o.steiner=!0),i.push(dd(o))}i.sort(sd);for(let e=0;e<i.length;e++)n=cd(i[e],n);return n}(e,t,a,n)),e.length>80*n){s=e[0],c=e[1];let t=s,r=c;for(let a=n;a<i;a+=n){let n=e[a],i=e[a+1];n<s&&(s=n),i<c&&(c=i),n>t&&(t=n),i>r&&(r=i)}l=Math.max(t-s,r-c),l=l===0?0:32767/l}return nd(a,o,n,s,c,l,0),o}function ed(e,t,n,r,i){let a;if(i===function(e,t,n,r){let i=0;for(let a=t,o=n-r;a<n;a+=r)i+=(e[o]-e[a])*(e[a+1]+e[o+1]),o=a;return i}(e,t,n,r)>0)for(let i=t;i<n;i+=r)a=Sd(i/r|0,e[i],e[i+1],a);else for(let i=n-r;i>=t;i-=r)a=Sd(i/r|0,e[i],e[i+1],a);return a&&gd(a,a.next)&&(Cd(a),a=a.next),a}function td(e,t){if(!e)return e;t||=e;let n=e,r;do if(r=!1,!n.steiner&&(gd(n,n.next)||hd(n.prev,n,n.next)===0)){if(Cd(n),(n=t=n.prev)===n.next)break;r=!0}else n=n.next;while(r||n!==t);return t}function nd(e,t,n,r,i,a,o){if(!e)return;!o&&a&&function(e,t,n,r){let i=e;do i.z===0&&(i.z=ud(i.x,i.y,t,n,r)),i.prevZ=i.prev,i.nextZ=i.next,i=i.next;while(i!==e);i.prevZ.nextZ=null,i.prevZ=null,function(e){let t,n=1;do{let r=e,i;e=null;let a=null;for(t=0;r;){t++;let o=r,s=0;for(let e=0;e<n&&(s++,o=o.nextZ);e++);let c=n;for(;s>0||c>0&&o;)s!==0&&(c===0||!o||r.z<=o.z)?(i=r,r=r.nextZ,s--):(i=o,o=o.nextZ,c--),a?a.nextZ=i:e=i,i.prevZ=a,a=i;r=o}a.nextZ=null,n*=2}while(t>1);return e}(i)}(e,r,i,a);let s=e;for(;e.prev!==e.next;){let c=e.prev,l=e.next;if(a?id(e,r,i,a):rd(e))t.push(c.i,e.i,l.i),Cd(e),e=l.next,s=l.next;else if((e=l)===s){o?o===1?(e=ad(td(e),t),nd(e,t,n,r,i,a,2)):o===2&&od(e,t,n,r,i,a):nd(td(e),t,n,r,i,a,1);break}}}function rd(e){let t=e.prev,n=e.next;if(hd(t,e,n)>=0)return!1;let r=t.x,i=e.x,a=n.x,o=t.y,s=e.y,c=n.y,l=Math.min(r,i,a),u=Math.min(o,s,c),d=Math.max(r,i,a),f=Math.max(o,s,c),p=n.next;for(;p!==t;){if(p.x>=l&&p.x<=d&&p.y>=u&&p.y<=f&&pd(r,o,i,s,a,c,p.x,p.y)&&hd(p.prev,p,p.next)>=0)return!1;p=p.next}return!0}function id(e,t,n,r){let i=e.prev,a=e.next;if(hd(i,e,a)>=0)return!1;let o=i.x,s=e.x,c=a.x,l=i.y,u=e.y,d=a.y,f=Math.min(o,s,c),p=Math.min(l,u,d),m=Math.max(o,s,c),h=Math.max(l,u,d),g=ud(f,p,t,n,r),_=ud(m,h,t,n,r),v=e.prevZ,y=e.nextZ;for(;v&&v.z>=g&&y&&y.z<=_;){if(v.x>=f&&v.x<=m&&v.y>=p&&v.y<=h&&v!==i&&v!==a&&pd(o,l,s,u,c,d,v.x,v.y)&&hd(v.prev,v,v.next)>=0||(v=v.prevZ,y.x>=f&&y.x<=m&&y.y>=p&&y.y<=h&&y!==i&&y!==a&&pd(o,l,s,u,c,d,y.x,y.y)&&hd(y.prev,y,y.next)>=0))return!1;y=y.nextZ}for(;v&&v.z>=g;){if(v.x>=f&&v.x<=m&&v.y>=p&&v.y<=h&&v!==i&&v!==a&&pd(o,l,s,u,c,d,v.x,v.y)&&hd(v.prev,v,v.next)>=0)return!1;v=v.prevZ}for(;y&&y.z<=_;){if(y.x>=f&&y.x<=m&&y.y>=p&&y.y<=h&&y!==i&&y!==a&&pd(o,l,s,u,c,d,y.x,y.y)&&hd(y.prev,y,y.next)>=0)return!1;y=y.nextZ}return!0}function ad(e,t){let n=e;do{let r=n.prev,i=n.next.next;!gd(r,i)&&_d(r,n,n.next,i)&&bd(r,i)&&bd(i,r)&&(t.push(r.i,n.i,i.i),Cd(n),Cd(n.next),n=e=i),n=n.next}while(n!==e);return td(n)}function od(e,t,n,r,i,a){let o=e;do{let e=o.next.next;for(;e!==o.prev;){if(o.i!==e.i&&md(o,e)){let s=xd(o,e);o=td(o,o.next),s=td(s,s.next),nd(o,t,n,r,i,a,0),nd(s,t,n,r,i,a,0);return}e=e.next}o=o.next}while(o!==e)}function sd(e,t){let n=e.x-t.x;return n===0&&(n=e.y-t.y)===0&&(n=(e.next.y-e.y)/(e.next.x-e.x)-(t.next.y-t.y)/(t.next.x-t.x)),n}function cd(e,t){let n=function(e,t){let n=t,r=e.x,i=e.y,a=-1/0,o;if(gd(e,n))return n;do{if(gd(e,n.next))return n.next;if(i<=n.y&&i>=n.next.y&&n.next.y!==n.y){let e=n.x+(i-n.y)*(n.next.x-n.x)/(n.next.y-n.y);if(e<=r&&e>a&&(a=e,o=n.x<n.next.x?n:n.next,e===r))return o}n=n.next}while(n!==t);if(!o)return null;let s=o,c=o.x,l=o.y,u=1/0;n=o;do{if(r>=n.x&&n.x>=c&&r!==n.x&&fd(i<l?r:a,i,c,l,i<l?a:r,i,n.x,n.y)){let t=Math.abs(i-n.y)/(r-n.x);bd(n,e)&&(t<u||t===u&&(n.x>o.x||n.x===o.x&&ld(o,n)))&&(o=n,u=t)}n=n.next}while(n!==s);return o}(e,t);if(!n)return t;let r=xd(n,e);return td(r,r.next),td(n,n.next)}function ld(e,t){return hd(e.prev,e,t.prev)<0&&hd(t.next,e,e.next)<0}function ud(e,t,n,r,i){return e=(e-n)*i|0,t=(t-r)*i|0,e=(e|e<<8)&0xff00ff,e=(e|e<<4)&0xf0f0f0f,e=(e|e<<2)&858993459,e=(e|e<<1)&0x55555555,t=(t|t<<8)&0xff00ff,t=(t|t<<4)&0xf0f0f0f,t=(t|t<<2)&858993459,t=(t|t<<1)&0x55555555,e|t<<1}function dd(e){let t=e,n=e;do(t.x<n.x||t.x===n.x&&t.y<n.y)&&(n=t),t=t.next;while(t!==e);return n}function fd(e,t,n,r,i,a,o,s){return(i-o)*(t-s)>=(e-o)*(a-s)&&(e-o)*(r-s)>=(n-o)*(t-s)&&(n-o)*(a-s)>=(i-o)*(r-s)}function pd(e,t,n,r,i,a,o,s){return(e!==o||t!==s)&&fd(e,t,n,r,i,a,o,s)}function md(e,t){return e.next.i!==t.i&&e.prev.i!==t.i&&!function(e,t){let n=e;do{if(n.i!==e.i&&n.next.i!==e.i&&n.i!==t.i&&n.next.i!==t.i&&_d(n,n.next,e,t))return!0;n=n.next}while(n!==e);return!1}(e,t)&&(bd(e,t)&&bd(t,e)&&function(e,t){let n=e,r=!1,i=(e.x+t.x)/2,a=(e.y+t.y)/2;do n.y>a!=n.next.y>a&&n.next.y!==n.y&&i<(n.next.x-n.x)*(a-n.y)/(n.next.y-n.y)+n.x&&(r=!r),n=n.next;while(n!==e);return r}(e,t)&&(hd(e.prev,e,t.prev)||hd(e,t.prev,t))||gd(e,t)&&hd(e.prev,e,e.next)>0&&hd(t.prev,t,t.next)>0)}function hd(e,t,n){return(t.y-e.y)*(n.x-t.x)-(t.x-e.x)*(n.y-t.y)}function gd(e,t){return e.x===t.x&&e.y===t.y}function _d(e,t,n,r){let i=yd(hd(e,t,n)),a=yd(hd(e,t,r)),o=yd(hd(n,r,e)),s=yd(hd(n,r,t));return!!(i!==a&&o!==s||i===0&&vd(e,n,t)||a===0&&vd(e,r,t)||o===0&&vd(n,e,r)||s===0&&vd(n,t,r))}function vd(e,t,n){return t.x<=Math.max(e.x,n.x)&&t.x>=Math.min(e.x,n.x)&&t.y<=Math.max(e.y,n.y)&&t.y>=Math.min(e.y,n.y)}function yd(e){return e>0?1:e<0?-1:0}function bd(e,t){return hd(e.prev,e,e.next)<0?hd(e,t,e.next)>=0&&hd(e,e.prev,t)>=0:hd(e,t,e.prev)<0||hd(e,e.next,t)<0}function xd(e,t){let n=wd(e.i,e.x,e.y),r=wd(t.i,t.x,t.y),i=e.next,a=t.prev;return e.next=t,t.prev=e,n.next=i,i.prev=n,r.next=n,n.prev=r,a.next=r,r.prev=a,r}function Sd(e,t,n,r){let i=wd(e,t,n);return r?(i.next=r.next,i.prev=r,r.next.prev=i,r.next=i):(i.prev=i,i.next=i),i}function Cd(e){e.next.prev=e.prev,e.prev.next=e.next,e.prevZ&&(e.prevZ.nextZ=e.nextZ),e.nextZ&&(e.nextZ.prevZ=e.prevZ)}function wd(e,t,n){return{i:e,x:t,y:n,prev:null,next:null,z:0,prevZ:null,nextZ:null,steiner:!1}}var Td=class{static triangulate(e,t,n=2){return Eu(e,t,n)}},Ed=class e{static area(e){let t=e.length,n=0;for(let r=t-1,i=0;i<t;r=i++)n+=e[r].x*e[i].y-e[i].x*e[r].y;return n*.5}static isClockWise(t){return e.area(t)<0}static triangulateShape(e,t){let n=[],r=[],i=[];ef(e),tf(n,e);let a=e.length;t.forEach(ef);for(let e=0;e<t.length;e++)r.push(a),a+=t[e].length,tf(n,t[e]);let o=Td.triangulate(n,r);for(let e=0;e<o.length;e+=3)i.push(o.slice(e,e+3));return i}};function ef(e){let t=e.length;t>2&&e[t-1].equals(e[0])&&e.pop()}function tf(e,t){for(let n=0;n<t.length;n++)e.push(t[n].x),e.push(t[n].y)}var nf=class e extends go{constructor(e=new Tu([new U(.5,.5),new U(-.5,.5),new U(-.5,-.5),new U(.5,-.5)]),t={}){super(),this.type=`ExtrudeGeometry`,this.parameters={shapes:e,options:t},e=Array.isArray(e)?e:[e];let n=this,r=[],i=[];for(let t=0,n=e.length;t<n;t++)a(e[t]);this.setAttribute(`position`,new J(r,3)),this.setAttribute(`uv`,new J(i,2)),this.computeVertexNormals();function a(e){let a=[],o=t.curveSegments===void 0?12:t.curveSegments,s=t.steps===void 0?1:t.steps,c=t.depth===void 0?1:t.depth,l=t.bevelEnabled===void 0||t.bevelEnabled,u=t.bevelThickness===void 0?.2:t.bevelThickness,d=t.bevelSize===void 0?u-.1:t.bevelSize,f=t.bevelOffset===void 0?0:t.bevelOffset,p=t.bevelSegments===void 0?3:t.bevelSegments,m=t.extrudePath,h=t.UVGenerator===void 0?rf:t.UVGenerator,g,_=!1,v,y,b,x;if(m){g=m.getSpacedPoints(s),_=!0,l=!1;let e=m.isCatmullRomCurve3?m.closed:!1;v=m.computeFrenetFrames(s,e),y=new W,b=new W,x=new W}l||(f=d=u=p=0);let S=e.extractPoints(o),C=S.shape,w=S.holes;Ed.isClockWise(C)||(C=C.reverse());for(let e=0,t=w.length;e<t;e++){let t=w[e];Ed.isClockWise(t)&&(w[e]=t.reverse())}function T(e){let t=e[0];for(let n=1;n<=e.length;n++){let r=n%e.length,i=e[r],a=i.x-t.x,o=i.y-t.y,s=a*a+o*o,c=Math.max(Math.abs(i.x),Math.abs(i.y),Math.abs(t.x),Math.abs(t.y));s<=10000000000000001e-36*c*c?(e.splice(r,1),n--):t=i}}T(C),w.forEach(T);let E=w.length,D=C;for(let e=0;e<E;e++){let t=w[e];C=C.concat(t)}function O(e,t,n){return t||B(`ExtrudeGeometry: vec does not exist`),e.clone().addScaledVector(t,n)}let k=C.length;function A(e,t,n){let r,i,a,o=e.x-t.x,s=e.y-t.y,c=n.x-e.x,l=n.y-e.y,u=o*o+s*s,d=o*l-s*c;if(Math.abs(d)>2**-52){let d=Math.sqrt(u),f=Math.sqrt(c*c+l*l),p=t.x-s/d,m=t.y+o/d,h=n.x-l/f,g=n.y+c/f,_=((h-p)*l-(g-m)*c)/(o*l-s*c);r=p+o*_-e.x,i=m+s*_-e.y;let v=r*r+i*i;if(v<=2)return new U(r,i);a=Math.sqrt(v/2)}else{let e=!1;o>2**-52?c>2**-52&&(e=!0):o<-(2**-52)?c<-(2**-52)&&(e=!0):Math.sign(s)===Math.sign(l)&&(e=!0),e?(r=-s,i=o,a=Math.sqrt(u)):(r=o,i=s,a=Math.sqrt(u/2))}return new U(r/a,i/a)}let j=[];for(let e=0,t=D.length,n=t-1,r=e+1;e<t;e++,n++,r++)n===t&&(n=0),r===t&&(r=0),j[e]=A(D[e],D[n],D[r]);let ee=[],M,N=j.concat();for(let e=0,t=E;e<t;e++){let t=w[e];M=[];for(let e=0,n=t.length,r=n-1,i=e+1;e<n;e++,r++,i++)r===n&&(r=0),i===n&&(i=0),M[e]=A(t[e],t[r],t[i]);ee.push(M),N=N.concat(M)}let te;if(p===0)te=Ed.triangulateShape(D,w);else{let e=[],t=[];for(let n=0;n<p;n++){let r=n/p,i=u*Math.cos(r*Math.PI/2),a=d*Math.sin(r*Math.PI/2)+f;for(let t=0,n=D.length;t<n;t++){let n=O(D[t],j[t],a);ie(n.x,n.y,-i),r===0&&e.push(n)}for(let e=0,n=E;e<n;e++){let n=w[e];M=ee[e];let o=[];for(let e=0,t=n.length;e<t;e++){let t=O(n[e],M[e],a);ie(t.x,t.y,-i),r===0&&o.push(t)}r===0&&t.push(o)}}te=Ed.triangulateShape(e,t)}let ne=te.length,re=d+f;for(let e=0;e<k;e++){let t=l?O(C[e],N[e],re):C[e];_?(b.copy(v.normals[0]).multiplyScalar(t.x),y.copy(v.binormals[0]).multiplyScalar(t.y),x.copy(g[0]).add(b).add(y),ie(x.x,x.y,x.z)):ie(t.x,t.y,0)}for(let e=1;e<=s;e++)for(let t=0;t<k;t++){let n=l?O(C[t],N[t],re):C[t];_?(b.copy(v.normals[e]).multiplyScalar(n.x),y.copy(v.binormals[e]).multiplyScalar(n.y),x.copy(g[e]).add(b).add(y),ie(x.x,x.y,x.z)):ie(n.x,n.y,c/s*e)}for(let e=p-1;e>=0;e--){let t=e/p,n=u*Math.cos(t*Math.PI/2),r=d*Math.sin(t*Math.PI/2)+f;for(let e=0,t=D.length;e<t;e++){let t=O(D[e],j[e],r);ie(t.x,t.y,c+n)}for(let e=0,t=w.length;e<t;e++){let t=w[e];M=ee[e];for(let e=0,i=t.length;e<i;e++){let i=O(t[e],M[e],r);_?ie(i.x,i.y+g[s-1].y,g[s-1].x+n):ie(i.x,i.y,c+n)}}}(function(){let e=r.length/3;if(l){let e=0,t=k*e;for(let e=0;e<ne;e++){let n=te[e];ae(n[2]+t,n[1]+t,n[0]+t)}e=s+p*2,t=k*e;for(let e=0;e<ne;e++){let n=te[e];ae(n[0]+t,n[1]+t,n[2]+t)}}else{for(let e=0;e<ne;e++){let t=te[e];ae(t[2],t[1],t[0])}for(let e=0;e<ne;e++){let t=te[e];ae(t[0]+k*s,t[1]+k*s,t[2]+k*s)}}n.addGroup(e,r.length/3-e,0)})(),function(){let e=r.length/3,t=0;P(D,t),t+=D.length;for(let e=0,n=w.length;e<n;e++){let n=w[e];P(n,t),t+=n.length}n.addGroup(e,r.length/3-e,1)}();function P(e,t){let n=e.length;for(;--n>=0;){let r=n,i=n-1;i<0&&(i=e.length-1);for(let e=0,n=s+p*2;e<n;e++){let n=k*e,a=k*(e+1);oe(t+r+n,t+i+n,t+i+a,t+r+a)}}}function ie(e,t,n){a.push(e),a.push(t),a.push(n)}function ae(e,t,i){se(e),se(t),se(i);let a=r.length/3,o=h.generateTopUV(n,r,a-3,a-2,a-1);ce(o[0]),ce(o[1]),ce(o[2])}function oe(e,t,i,a){se(e),se(t),se(a),se(t),se(i),se(a);let o=r.length/3,s=h.generateSideWallUV(n,r,o-6,o-3,o-2,o-1);ce(s[0]),ce(s[1]),ce(s[3]),ce(s[1]),ce(s[2]),ce(s[3])}function se(e){r.push(a[e*3+0]),r.push(a[e*3+1]),r.push(a[e*3+2])}function ce(e){i.push(e.x),i.push(e.y)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return function(e,t,n){if(n.shapes=[],Array.isArray(e))for(let t=0,r=e.length;t<r;t++){let r=e[t];n.shapes.push(r.uuid)}else n.shapes.push(e.uuid);return n.options=Object.assign({},t),t.extrudePath!==void 0&&(n.options.extrudePath=t.extrudePath.toJSON()),n}(this.parameters.shapes,this.parameters.options,e)}static fromJSON(t,n){let r=[];for(let e=0,i=t.shapes.length;e<i;e++){let i=n[t.shapes[e]];r.push(i)}let i=t.options.extrudePath;return i!==void 0&&(t.options.extrudePath=new Su[i.type]().fromJSON(i)),new e(r,t.options)}},rf={generateTopUV:function(e,t,n,r,i){let a=t[n*3],o=t[n*3+1],s=t[r*3],c=t[r*3+1],l=t[i*3],u=t[i*3+1];return[new U(a,o),new U(s,c),new U(l,u)]},generateSideWallUV:function(e,t,n,r,i,a){let o=t[n*3],s=t[n*3+1],c=t[n*3+2],l=t[r*3],u=t[r*3+1],d=t[r*3+2],f=t[i*3],p=t[i*3+1],m=t[i*3+2],h=t[a*3],g=t[a*3+1],_=t[a*3+2];return Math.abs(s-u)<Math.abs(o-l)?[new U(o,1-c),new U(l,1-d),new U(f,1-m),new U(h,1-_)]:[new U(s,1-c),new U(u,1-d),new U(p,1-m),new U(g,1-_)]}},af=class e extends tu{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1];super(r,[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1],e,t),this.type=`IcosahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},of=class e extends go{constructor(e=[new U(0,-.5),new U(.5,0),new U(0,.5)],t=12,n=0,r=Math.PI*2){super(),this.type=`LatheGeometry`,this.parameters={points:e,segments:t,phiStart:n,phiLength:r},t=Math.floor(t),r=V(r,0,Math.PI*2);let i=[],a=[],o=[],s=[],c=[],l=1/t,u=new W,d=new U,f=new W,p=new W,m=new W,h=0,g=0;for(let t=0;t<=e.length-1;t++)switch(t){case 0:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,m.copy(f),f.normalize(),s.push(f.x,f.y,f.z);break;case e.length-1:m.normalize(),s.push(m.x,m.y,m.z);break;default:h=e[t+1].x-e[t].x,g=e[t+1].y-e[t].y,f.x=+g,f.y=-h,f.z=g*0,p.copy(f),f.x+=m.x,f.y+=m.y,f.z+=m.z,f.normalize(),s.push(f.x,f.y,f.z),m.copy(p)}for(let i=0;i<=t;i++){let f=n+i*l*r,p=Math.sin(f),m=Math.cos(f);for(let n=0;n<=e.length-1;n++){u.x=e[n].x*p,u.y=e[n].y,u.z=e[n].x*m,a.push(u.x,u.y,u.z),d.x=i/t,d.y=n/(e.length-1),o.push(d.x,d.y);let r=s[3*n+0]*p,l=s[3*n+1],f=s[3*n+0]*m;c.push(r,l,f)}}for(let n=0;n<t;n++)for(let t=0;t<e.length-1;t++){let r=t+n*e.length,a=r+e.length,o=r+e.length+1,s=r+1;i.push(r,a,s),i.push(o,s,a)}this.setIndex(i),this.setAttribute(`position`,new J(a,3)),this.setAttribute(`uv`,new J(o,2)),this.setAttribute(`normal`,new J(c,3))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.points,t.segments,t.phiStart,t.phiLength)}},sf=class e extends go{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new J(p,3)),this.setAttribute(`normal`,new J(m,3)),this.setAttribute(`uv`,new J(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},cf=class e extends go{constructor(e=.5,t=1,n=32,r=1,i=0,a=Math.PI*2){super(),this.type=`RingGeometry`,this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:r,thetaStart:i,thetaLength:a},n=Math.max(3,n),r=Math.max(1,r);let o=[],s=[],c=[],l=[],u=e,d=(t-e)/r,f=new W,p=new U;for(let e=0;e<=r;e++){for(let e=0;e<=n;e++){let r=i+e/n*a;f.x=u*Math.cos(r),f.y=u*Math.sin(r),s.push(f.x,f.y,f.z),c.push(0,0,1),p.x=(f.x/t+1)/2,p.y=(f.y/t+1)/2,l.push(p.x,p.y)}u+=d}for(let e=0;e<r;e++){let t=e*(n+1);for(let e=0;e<n;e++){let r=e+t,i=r+n+1,a=r+n+2,s=r+1;o.push(r,i,s),o.push(i,a,s)}}this.setIndex(o),this.setAttribute(`position`,new J(s,3)),this.setAttribute(`normal`,new J(c,3)),this.setAttribute(`uv`,new J(l,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.innerRadius,t.outerRadius,t.thetaSegments,t.phiSegments,t.thetaStart,t.thetaLength)}},lf=class e extends go{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new W,d=new W,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new J(p,3)),this.setAttribute(`normal`,new J(m,3)),this.setAttribute(`uv`,new J(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},uf=class e extends go{constructor(e=new bu(new W(-1,-1,0),new W(-1,1,0),new W(1,1,0)),t=64,n=1,r=8,i=!1){super(),this.type=`TubeGeometry`,this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:r,closed:i};let a=e.computeFrenetFrames(t,i);this.tangents=a.tangents,this.normals=a.normals,this.binormals=a.binormals;let o=new W,s=new W,c=new U,l=new W,u=[],d=[],f=[],p=[];(function(){for(let e=0;e<t;e++)m(e);m(i===!1?t:0),function(){for(let e=0;e<=t;e++)for(let n=0;n<=r;n++)c.x=e/t,c.y=n/r,f.push(c.x,c.y)}(),function(){for(let e=1;e<=t;e++)for(let t=1;t<=r;t++){let n=(r+1)*(e-1)+(t-1),i=(r+1)*e+(t-1),a=(r+1)*e+t,o=(r+1)*(e-1)+t;p.push(n,i,o),p.push(i,a,o)}}()})(),this.setIndex(p),this.setAttribute(`position`,new J(u,3)),this.setAttribute(`normal`,new J(d,3)),this.setAttribute(`uv`,new J(f,2));function m(i){l=e.getPointAt(i/t,l);let c=a.normals[i],f=a.binormals[i];for(let e=0;e<=r;e++){let t=e/r*Math.PI*2,i=Math.sin(t),a=-Math.cos(t);s.x=a*c.x+i*f.x,s.y=a*c.y+i*f.y,s.z=a*c.z+i*f.z,s.normalize(),d.push(s.x,s.y,s.z),o.x=l.x+n*s.x,o.y=l.y+n*s.y,o.z=l.z+n*s.z,u.push(o.x,o.y,o.z)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this.tangents=e.tangents,this.normals=e.normals,this.binormals=e.binormals,this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(t){return new e(new Su[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};function df(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(pf(i))i.isRenderTargetTexture?(z(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(pf(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function ff(e){let t={};for(let n=0;n<e.length;n++){let r=df(e[n]);for(let e in r)t[e]=r[e]}return t}function pf(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function mf(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:yn.workingColorSpace}var hf={clone:df,merge:ff},gf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,_f=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,vf=class extends Eo{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=gf,this.fragmentShader=_f,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=df(e.uniforms),this.uniformsGroups=function(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.linewidth=e.linewidth,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new q().setHex(r.value);break;case`v2`:this.uniforms[n].value=new U().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new W().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new rr().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new G().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new K().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},yf=class extends vf{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},Z=class extends Eo{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new q(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new q(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new U(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new _r,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},bf=class extends Z{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:``,PHYSICAL:``},this.type=`MeshPhysicalMaterial`,this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new U(1,1),this.clearcoatNormalMap=null,this.diffuseRoughnessMap=null,this.ior=1.5,this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessMinimum=100,this.iridescenceThicknessMaximum=400,this.iridescenceThicknessMap=null,this.sheenColor=new q(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new q(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new q(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._diffuseRoughness=0,this._dispersion=0,this._iridescence=0,this._retroreflectivity=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get diffuseRoughness(){return this._diffuseRoughness}set diffuseRoughness(e){this._diffuseRoughness>0!=e>0&&this.version++,this._diffuseRoughness=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get reflectivity(){return V(2.5*(this.ior-1)/(this.ior+1),0,1)}set reflectivity(e){this.ior=(1+.4*e)/(1-.4*e)}get retroreflectivity(){return this._retroreflectivity}set retroreflectivity(e){this._retroreflectivity>0!=e>0&&this.version++,this._retroreflectivity=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}get iridescenceThicknessRange(){return Tt(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),[this.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum]}set iridescenceThicknessRange(e){Tt(`MeshPhysicalMaterial: The "iridescenceThicknessRange" property has been replaced by "iridescenceThicknessMinimum" and "iridescenceThicknessMaximum".`),this.iridescenceThicknessMinimum=e[0],this.iridescenceThicknessMaximum=e[1]}copy(e){return super.copy(e),this.defines={STANDARD:``,PHYSICAL:``},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.diffuseRoughness=e.diffuseRoughness,this.diffuseRoughnessMap=e.diffuseRoughnessMap,this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum,this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum,this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.retroreflectivity=e.retroreflectivity,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}},xf=class extends Eo{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=pt,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Sf=class extends Eo{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function Cf(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function wf(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}function Tf(e){let t=e.length,n=Array(t);for(let e=0;e!==t;++e)n[e]=e;return n.sort(function(t,n){return e[t]-e[n]}),n}function Ef(e,t,n){let r=e.length,i=new e.constructor(r);for(let a=0,o=0;o!==r;++a){let r=n[a]*t;for(let n=0;n!==t;++n)i[o++]=e[r+n]}return i}var ep=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},tp=class extends ep{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:ut,endingEnd:ut}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case dt:i=e,o=2*t-n;break;case ft:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case dt:a=e,s=2*n-t;break;case ft:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},np=class extends ep{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},rp=class extends ep{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},ip=class extends ep{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=sp(n,t,g,y,r);i[p]=ap(x,o,_,b,m)}return i}};function ap(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function op(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function sp(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=ap(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=op(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var cp=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=Cf(t,this.TimeBufferType),this.values=Cf(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:Cf(e.times,Array),values:Cf(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),wf(e.settings)&&(n.settings={inTangents:Cf(e.settings.inTangents,Array),outTangents:Cf(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new rp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new np(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new tp(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new ip(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case st:t=this.InterpolantFactoryMethodDiscrete;break;case ct:t=this.InterpolantFactoryMethodLinear;break;case lt:t=this.InterpolantFactoryMethodSmooth;break;case F:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return z(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return st;case this.InterpolantFactoryMethodLinear:return ct;case this.InterpolantFactoryMethodSmooth:return lt;case this.InterpolantFactoryMethodBezier:return F}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;wf(this.settings)&&(lp(this.settings.inTangents,e),lp(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;wf(this.settings)&&(up(this.settings.inTangents,e),up(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(B(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(B(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){B(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){B(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&ArrayBuffer.isView(r)&&!(r instanceof DataView))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){B(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===lt,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,wf(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function lp(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function up(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}cp.prototype.ValueTypeName=``,cp.prototype.TimeBufferType=Float32Array,cp.prototype.ValueBufferType=Float32Array,cp.prototype.DefaultInterpolation=ct;var dp=class extends cp{constructor(e,t,n){super(e,t,n)}};dp.prototype.ValueTypeName=`bool`,dp.prototype.ValueBufferType=Array,dp.prototype.DefaultInterpolation=st,dp.prototype.InterpolantFactoryMethodLinear=void 0,dp.prototype.InterpolantFactoryMethodSmooth=void 0;var fp=class extends cp{constructor(e,t,n,r){super(e,t,n,r)}};fp.prototype.ValueTypeName=`color`;var pp=class extends cp{constructor(e,t,n,r){super(e,t,n,r)}};pp.prototype.ValueTypeName=`number`;var mp=class extends ep{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)pn.slerpFlat(i,0,a,c-o,a,c,s);return i}},hp=class extends cp{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new mp(this.times,this.values,this.getValueSize(),e)}};hp.prototype.ValueTypeName=`quaternion`,hp.prototype.InterpolantFactoryMethodSmooth=void 0;var gp=class extends cp{constructor(e,t,n){super(e,t,n)}};gp.prototype.ValueTypeName=`string`,gp.prototype.ValueBufferType=Array,gp.prototype.DefaultInterpolation=st,gp.prototype.InterpolantFactoryMethodLinear=void 0,gp.prototype.InterpolantFactoryMethodSmooth=void 0;var _p=class extends cp{constructor(e,t,n,r){super(e,t,n,r)}};_p.prototype.ValueTypeName=`vector`;var vp=class{constructor(e=``,t=-1,n=[],r=I){this.name=e,this.tracks=n,this.duration=t,this.blendMode=r,this.uuid=on(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){let t=[],n=e.tracks,r=1/(e.fps||1);for(let e=0,i=n.length;e!==i;++e)t.push(yp(n[e]).scale(r));let i=new this(e.name,e.duration,t,e.blendMode);return i.uuid=e.uuid,i.userData=JSON.parse(e.userData||`{}`),i}static toJSON(e){let t=[],n=e.tracks,r={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let e=0,r=n.length;e!==r;++e)t.push(cp.toJSON(n[e]));return r}static CreateFromMorphTargetSequence(e,t,n,r){let i=t.length,a=[];for(let e=0;e<i;e++){let o=[],s=[];o.push((e+i-1)%i,e,(e+1)%i),s.push(0,1,0);let c=Tf(o);o=Ef(o,1,c),s=Ef(s,1,c),!r&&o[0]===0&&(o.push(i),s.push(s[0])),a.push(new pp(`.morphTargetInfluences[`+t[e].name+`]`,o,s).scale(1/n))}return new this(e,-1,a)}static findByName(e,t){let n=e;Array.isArray(e)||(n=e.geometry&&e.geometry.animations||e.animations);for(let e=0;e<n.length;e++)if(n[e].name===t)return n[e];return null}static CreateClipsFromMorphTargetSequences(e,t,n){let r={},i=/^([\w-]*?)([\d]+)$/;for(let t=0,n=e.length;t<n;t++){let n=e[t],a=n.name.match(i);if(a&&a.length>1){let e=a[1],t=r[e];t||(r[e]=t=[]),t.push(n)}}let a=[];for(let e in r)a.push(this.CreateFromMorphTargetSequence(e,r[e],t,n));return a}resetDuration(){let e=this.tracks,t=0;for(let n=0,r=e.length;n!==r;++n){let e=this.tracks[n];t=Math.max(t,e.times[e.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e&&=this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){let e=[];for(let t=0;t<this.tracks.length;t++)e.push(this.tracks[t].clone());let t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}};function yp(e){if(e.type===void 0)throw Error(`THREE.KeyframeTrack: track type undefined, can not parse`);let t=function(e){switch(e.toLowerCase()){case`scalar`:case`double`:case`float`:case`number`:case`integer`:return pp;case`vector`:case`vector2`:case`vector3`:case`vector4`:return _p;case`color`:return fp;case`quaternion`:return hp;case`bool`:case`boolean`:return dp;case`string`:return gp}throw Error(`THREE.KeyframeTrack: Unsupported typeName: `+e)}(e.type),n;if(e.times===void 0){let t=[],n=[];(function(e,t,n,r){let i=1,a=e[0];for(;a!==void 0&&a[r]===void 0;)a=e[i++];if(a===void 0)return;let o=a[r];if(o!==void 0){if(Array.isArray(o))do(o=a[r])!==void 0&&(t.push(a.time),n.push(...o)),a=e[i++];while(a!==void 0);else if(o.toArray!==void 0)do(o=a[r])!==void 0&&(t.push(a.time),o.toArray(n,n.length)),a=e[i++];while(a!==void 0);else do(o=a[r])!==void 0&&(t.push(a.time),n.push(o)),a=e[i++];while(a!==void 0)}})(e.keys,t,n,`value`),e.times=t,e.values=n}return n=t.parse===void 0?new t(e.name,e.times,e.values,e.interpolation):t.parse(e),wf(e.settings)&&(n.settings={inTangents:Cf(e.settings.inTangents,Float32Array),outTangents:Cf(e.settings.outTangents,Float32Array)}),n}var bp={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(xp(e)||(this.files[e]=t))},get:function(e){if(this.enabled!==!1&&!xp(e))return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};function xp(e){try{let t=e.slice(e.indexOf(`:`)+1);return new URL(t).protocol===`blob:`}catch{return!1}}var Sp=new class{constructor(e,t,n){let r=this,i=!1,a=0,o=0,s,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(e){o++,i===!1&&r.onStart!==void 0&&r.onStart(e,a,o),i=!0},this.itemEnd=function(e){a++,r.onProgress!==void 0&&r.onProgress(e,a,o),a===o&&(i=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(e){r.onError!==void 0&&r.onError(e)},this.resolveURL=function(e){return e=e.normalize(`NFC`),s?s(e):e},this.setURLModifier=function(e){return s=e,this},this.addHandler=function(e,t){return c.push(e,t),this},this.removeHandler=function(e){let t=c.indexOf(e);return t!==-1&&c.splice(t,2),this},this.getHandler=function(e){for(let t=0,n=c.length;t<n;t+=2){let n=c[t],r=c[t+1];if(n.global&&(n.lastIndex=0),n.test(e))return r}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||=new AbortController,this._abortController}},Cp=class{constructor(e){this.manager=e===void 0?Sp:e,this.crossOrigin=`anonymous`,this.withCredentials=!1,this.path=``,this.resourcePath=``,this.requestHeader={},this.priority=`auto`,this.cache=`default`,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(r,i){n.load(e,r,t,i)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Cp.DEFAULT_MATERIAL_NAME=`__DEFAULT`;var wp={},Tp=class extends Error{constructor(e,t){super(e),this.response=t}},Ep=class extends Cp{constructor(e){super(e),this.mimeType=``,this.responseType=``,this._abortController=new AbortController}load(e,t,n,r){e===void 0&&(e=``),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=bp.get(`file:${e}`);if(i!==void 0){this.manager.itemStart(e),setTimeout(()=>{t&&t(i),this.manager.itemEnd(e)},0);return}if(wp[e]!==void 0){wp[e].push({onLoad:t,onProgress:n,onError:r});return}wp[e]=[],wp[e].push({onLoad:t,onProgress:n,onError:r});let a=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?`include`:`same-origin`,priority:this.priority,cache:this.cache,signal:typeof AbortSignal.any==`function`?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),o=this.mimeType,s=this.responseType;fetch(a).then(t=>{if(t.status===200||t.status===0){if(t.status===0&&z(`FileLoader: HTTP Status 0 received.`),typeof ReadableStream>`u`||t.body===void 0||t.body.getReader===void 0)return t;let n=wp[e],r=t.body.getReader(),i=t.headers.get(`X-File-Size`)||t.headers.get(`Content-Length`),a=i?parseInt(i):0,o=a!==0,s=0,c=new ReadableStream({start(e){t();function t(){r.read().then(({done:r,value:i})=>{if(r)e.close();else{s+=i.byteLength;let r=new ProgressEvent(`progress`,{lengthComputable:o,loaded:s,total:a});for(let e=0,t=n.length;e<t;e++){let t=n[e];t.onProgress&&t.onProgress(r)}e.enqueue(i),t()}},t=>{e.error(t)})}}});return new Response(c)}throw new Tp(`fetch for "${t.url}" responded with ${t.status}: ${t.statusText}`,t)}).then(e=>{switch(s){case`arraybuffer`:return e.arrayBuffer();case`blob`:return e.blob();case`document`:return e.text().then(e=>new DOMParser().parseFromString(e,o));case`json`:return e.json();default:if(o===``)return e.text();{let t=/charset="?([^;"\s]*)"?/i.exec(o),n=t&&t[1]?t[1].toLowerCase():void 0,r=new TextDecoder(n);return e.arrayBuffer().then(e=>r.decode(e))}}}).then(t=>{bp.add(`file:${e}`,t);let n=wp[e];delete wp[e];for(let e=0,r=n.length;e<r;e++){let r=n[e];r.onLoad&&r.onLoad(t)}}).catch(t=>{let n=wp[e];if(n===void 0)throw this.manager.itemError(e),t;delete wp[e];for(let e=0,r=n.length;e<r;e++){let r=n[e];r.onError&&r.onError(t)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},em=new WeakMap,tm=class extends Cp{constructor(e){super(e)}load(e,t,n,r){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=this,a=bp.get(`image:${e}`);if(a!==void 0){if(a.complete===!0)i.manager.itemStart(e),setTimeout(function(){t&&t(a),i.manager.itemEnd(e)},0);else{let e=em.get(a);e===void 0&&(e=[],em.set(a,e)),e.push({onLoad:t,onError:r})}return a}let o=xt(`img`);function s(){l(),t&&t(this);let n=em.get(this)||[];for(let e=0;e<n.length;e++){let t=n[e];t.onLoad&&t.onLoad(this)}em.delete(this),i.manager.itemEnd(e)}function c(t){l(),r&&r(t),bp.remove(`image:${e}`);let n=em.get(this)||[];for(let e=0;e<n.length;e++){let r=n[e];r.onError&&r.onError(t)}em.delete(this),i.manager.itemError(e),i.manager.itemEnd(e)}function l(){o.removeEventListener(`load`,s,!1),o.removeEventListener(`error`,c,!1)}return o.addEventListener(`load`,s,!1),o.addEventListener(`error`,c,!1),e.slice(0,5)!==`data:`&&this.crossOrigin!==void 0&&(o.crossOrigin=this.crossOrigin),bp.add(`image:${e}`,o),i.manager.itemStart(e),o.fetchPriority=this.priority,o.src=e,o}},nm=class extends Cp{constructor(e){super(e)}load(e,t,n,r){let i=new nr,a=new tm(this.manager);return a.setPriority(this.priority),a.setCache(this.cache),a.setCrossOrigin(this.crossOrigin),a.setPath(this.path),a.load(e,function(e){i.image=e,i.needsUpdate=!0,t!==void 0&&t(i)},n,r),i}},rm=class extends li{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new q(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},im=class extends rm{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(li.DEFAULT_UP),this.updateMatrix(),this.groundColor=new q(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},am=new K,om=new W,sm=new W,cm=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.filterNode=null,this.shadowNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new U(512,512),this.mapType=u,this.map=null,this.mapPass=null,this.matrix=new K,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new wc,this._frameExtents=new U(1,1),this._viewportCount=1,this._viewports=[new rr(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;om.setFromMatrixPosition(e.matrixWorld),t.position.copy(om),sm.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(sm),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){am.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(am,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(am)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this.filterNode=e.filterNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.autoUpdate=this.autoUpdate,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},lm=new W,um=new pn,dm=new W,fm=class extends li{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new K,this.projectionMatrix=new K,this.projectionMatrixInverse=new K,this.coordinateSystem=bt,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(lm,um,dm),dm.x===1&&dm.y===1&&dm.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(lm,um,dm.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){let r=super.updateWorldMatrix(e,t,n);return this.matrixWorld.decompose(lm,um,dm),dm.x===1&&dm.y===1&&dm.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(lm,um,dm.set(1,1,1)).invert(),r}clone(){return new this.constructor().copy(this)}},pm=new W,mm=new U,hm=new U,gm=class extends fm{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=an*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(rn*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return an*2*Math.atan(Math.tan(rn*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){pm.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(pm.x,pm.y).multiplyScalar(-e/pm.z),pm.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(pm.x,pm.y).multiplyScalar(-e/pm.z)}getViewSize(e,t){return this.getViewBounds(e,mm,hm),t.subVectors(hm,mm)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(rn*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},_m=class extends cm{constructor(){super(new gm(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){let t=this.camera,n=an*2*e.angle*this.focus,r=this.mapSize.width/this.mapSize.height*this.aspect,i=e.distance||t.far;(n!==t.fov||r!==t.aspect||i!==t.far)&&(t.fov=n,t.aspect=r,t.far=i,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this.aspect=e.aspect,this}toJSON(){let e=super.toJSON();return e.focus=this.focus,e.aspect=this.aspect,e}},vm=class extends rm{constructor(e,t,n=0,r=Math.PI/3,i=0,a=2){super(e,t),this.isSpotLight=!0,this.type=`SpotLight`,this.position.copy(li.DEFAULT_UP),this.updateMatrix(),this.target=new li,this.distance=n,this.angle=r,this.penumbra=i,this.decay=a,this.map=null,this.shadow=new _m}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}},ym=class extends cm{constructor(){super(new gm(90,1,.5,500)),this.isPointLightShadow=!0}},bm=class extends rm{constructor(e,t,n=0,r=2){super(e,t),this.isPointLight=!0,this.type=`PointLight`,this.distance=n,this.decay=r,this.shadow=new ym}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}},xm=class extends fm{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},Sm=class extends cm{constructor(){super(new xm(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Cm=class extends rm{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(li.DEFAULT_UP),this.updateMatrix(),this.target=new li,this.shadow=new Sm}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},wm=class{static extractUrlBase(e){let t=e.lastIndexOf(`/`);return t===-1?`./`:e.slice(0,t+1)}static resolveURL(e,t){return typeof e!=`string`||e===``?``:(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,`$1`)),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}},Tm=class extends go{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type=`InstancedBufferGeometry`,this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){let e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}},Em=class extends _o{constructor(e,t,n=1){super(e,t),this.isInstancedInterleavedBuffer=!0,this.meshPerAttribute=n}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}clone(e){let t=super.clone(e);return t.meshPerAttribute=this.meshPerAttribute,t}toJSON(e){let t=super.toJSON(e);return t.isInstancedInterleavedBuffer=!0,t.meshPerAttribute=this.meshPerAttribute,t}},eh=new WeakMap,th=class extends Cp{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>`u`&&z(`ImageBitmapLoader: createImageBitmap() not supported.`),typeof fetch>`u`&&z(`ImageBitmapLoader: fetch() not supported.`),this.options={premultiplyAlpha:`none`},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,r){e===void 0&&(e=``),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=this,a=bp.get(`image-bitmap:${e}`);if(a!==void 0){if(i.manager.itemStart(e),a.then){a.then(n=>{eh.has(a)===!0?(r&&r(eh.get(a)),i.manager.itemError(e)):t&&t(n),i.manager.itemEnd(e)});return}setTimeout(function(){t&&t(a),i.manager.itemEnd(e)},0);return}let o={};o.credentials=this.withCredentials||this.crossOrigin!==`anonymous`?`include`:`same-origin`,o.headers=this.requestHeader,o.priority=this.priority,o.cache=this.cache,o.signal=typeof AbortSignal.any==`function`?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;let s=fetch(e,o).then(function(e){return e.blob()}).then(function(e){return createImageBitmap(e,Object.assign({},i.options,{colorSpaceConversion:`none`}))}).then(function(n){return bp.add(`image-bitmap:${e}`,n),t&&t(n),i.manager.itemEnd(e),n}).catch(function(t){r&&r(t),eh.set(s,t),bp.remove(`image-bitmap:${e}`),i.manager.itemError(e),i.manager.itemEnd(e)});bp.add(`image-bitmap:${e}`,s),i.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}},nh=-90,rh=1,ih=class extends li{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new gm(nh,rh,e,t);r.layers=this.layers,this.add(r);let i=new gm(nh,rh,e,t);i.layers=this.layers,this.add(i);let a=new gm(nh,rh,e,t);a.layers=this.layers,this.add(a);let o=new gm(nh,rh,e,t);o.layers=this.layers,this.add(o);let s=new gm(nh,rh,e,t);s.layers=this.layers,this.add(s);let c=new gm(nh,rh,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},ah=class extends gm{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},oh=class{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=sh.bind(this),e.addEventListener(`visibilitychange`,this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener(`visibilitychange`,this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e===void 0?performance.now():e)-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}};function sh(){this._document.hidden===!1&&this.reset()}var ch=RegExp(`[\\[\\]\\.:\\/]`,`g`),lh=`[^\\[\\]\\.:\\/]`,uh=`((?:WC+[\\/:])*)`.replace(`WC`,lh),dh=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,lh),fh=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,lh),ph=RegExp(`^`+uh+`([^\\[\\]:\\/]+)?`+dh+fh+`$`),mh=[`material`,`materials`,`bones`,`map`],hh=[`__proto__`,`constructor`,`prototype`],gh=class{constructor(e,t,n){let r=n||_h.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},_h=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(ch,``)}static parseTrackName(e){let t=ph.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);mh.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){z(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(hh.includes(r)||hh.includes(n.objectIndex)||hh.includes(i)||hh.includes(a)){B(`PropertyBinding: Can not bind to unsafe property for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){B(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){B(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){B(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){B(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){B(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){B(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){B(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){B(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}if(o[a]===void 0){B(`PropertyBinding: Trying to update property index for track: `+this.path+` but it wasn't found.`,t);return}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};function vh(e,t,n,r){let i=function(e){switch(e){case u:case d:return{byteLength:1,components:1};case p:case f:case _:return{byteLength:2,components:1};case v:case y:return{byteLength:2,components:4};case h:case m:case g:return{byteLength:4,components:1};case x:case S:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}(r);switch(n){case C:return e*t;case O:case k:return e*t/i.components*i.byteLength;case A:case j:return e*t*2/i.components*i.byteLength;case w:return e*t*3/i.components*i.byteLength;case T:case ee:return e*t*4/i.components*i.byteLength;case M:case N:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case te:case ne:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case P:case ae:return Math.max(e,16)*Math.max(t,8)/4;case re:case ie:return Math.max(e,8)*Math.max(t,8)/2;case oe:case se:case le:case ue:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ce:case de:case fe:case pe:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case me:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case he:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case ge:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case _e:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case ve:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case ye:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case be:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case xe:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case Se:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case Ce:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case we:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case Te:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case Ee:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case et:case tt:case nt:return Math.ceil(e/4)*Math.ceil(t/4)*16;case rt:case it:return Math.ceil(e/4)*Math.ceil(t/4)*8;case at:case ot:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}_h.Composite=gh,_h.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},_h.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},_h.prototype.GetterByBindingType=[_h.prototype._getValue_direct,_h.prototype._getValue_array,_h.prototype._getValue_arrayElement,_h.prototype._getValue_toArray],_h.prototype.SetterByBindingTypeAndVersioning=[[_h.prototype._setValue_direct,_h.prototype._setValue_direct_setNeedsUpdate,_h.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[_h.prototype._setValue_array,_h.prototype._setValue_array_setNeedsUpdate,_h.prototype._setValue_array_setMatrixWorldNeedsUpdate],[_h.prototype._setValue_arrayElement,_h.prototype._setValue_arrayElement_setNeedsUpdate,_h.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[_h.prototype._setValue_fromArray,_h.prototype._setValue_fromArray_setNeedsUpdate,_h.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`188`}})),typeof window<`u`&&(window.__THREE__?z(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`188`);function yh(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function bh(e){let t=new WeakMap;function n(e,t){return e.start-t.start}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(r,i){if(r.isInterleavedBufferAttribute&&(r=r.data),r.isGLBufferAttribute){let e=t.get(r);(!e||e.version<r.version)&&t.set(r,{buffer:r.buffer,type:r.type,bytesPerElement:r.elementSize,version:r.version});return}let a=t.get(r);if(a===void 0)t.set(r,function(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}(r,i));else if(a.version<r.version){if(a.size!==r.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);(function(t,r,i){let a=r.array,o=r.updateRanges;if(e.bindBuffer(i,t),o.length===0)e.bufferSubData(i,0,a);else{o.sort(n);let t=0;for(let e=1;e<o.length;e++){let n=o[t],r=o[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,o[t]=r)}o.length=t+1;for(let t=0,n=o.length;t<n;t++){let n=o[t];e.bufferSubData(i,n.start*a.BYTES_PER_ELEMENT,a,n.start,n.count)}r.clearUpdateRanges()}r.onUploadCallback()})(a.buffer,r,i),a.version=r.version}}}}var xh={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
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
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	#if defined( STANDARD )
		reflectedLight.indirectDiffuse *= computeMultiBounceOcclusion( ambientOcclusion, material.diffuseContribution );
	#else
		reflectedLight.indirectDiffuse *= ambientOcclusion;
	#endif
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= computeSpecularOcclusion( saturate( dot( geometryClearcoatNormal, geometryViewDir ) ), ambientOcclusion, material.clearcoatRoughness );
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		float specularOcclusion = computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
		reflectedLight.indirectSpecular *= computeMultiBounceOcclusion( specularOcclusion, material.specularColorBlended );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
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
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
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
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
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
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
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
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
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
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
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
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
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
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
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
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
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
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ANISOTROPY
	vec3 getAnisotropyBentNormal( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
		vec3 bentNormal = cross( bitangent, viewDir );
		bentNormal = normalize( cross( bentNormal, bitangent ) );
		return normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
	}
#endif
#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				return getIBLRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					return getIBLRetroRadiance( viewDir, getAnisotropyBentNormal( viewDir, normal, roughness, bitangent, anisotropy ), roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( textureLod( gradientMap, coord, 0.0 ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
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
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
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
	vec3 getHemisphereLightRadiance( const in HemisphereLight hemiLight, const in vec3 radianceVec, const in float roughness ) {
		float alpha = pow2( roughness );
		float t = 2.0 * alpha / ( 1.0 + alpha );
		float dotRL = dot( radianceVec, hemiLight.direction );
		float pixelHalfWidth = 0.5 * length( vec2( dFdx( dotRL ), dFdy( dotRL ) ) );
		float lobeWidth2 = pow2( t ) * ( 1.0 - pow2( dotRL ) );
		float upper = sqrt( pow2( dotRL + pixelHalfWidth ) + lobeWidth2 );
		float lower = sqrt( pow2( dotRL - pixelHalfWidth ) + lobeWidth2 );
		float hemiSpecularWeight = saturate( dotRL / max( upper + lower, 2e-4 ) + 0.5 );
		return mix( hemiLight.groundColor, hemiLight.skyColor, hemiSpecularWeight ) * RECIPROCAL_PI;
	}
#endif
vec3 getIndirectLightRadiance( const in vec3 lookupVec, const in vec3 lookupNormal, const in float roughness ) {
	vec3 radiance = getAmbientLightIrradiance( ambientLightColor ) * RECIPROCAL_PI;
	#if ( NUM_HEMI_LIGHTS > 0 )
		vec3 radianceVec = normalize( mix( lookupVec, lookupNormal, pow4( roughness ) ) );
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			radiance += getHemisphereLightRadiance( hemisphereLights[ i ], radianceVec, roughness );
		}
		#pragma unroll_loop_end
	#endif
	return radiance;
}
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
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
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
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
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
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
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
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
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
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
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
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
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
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
		return 0.5 / max( gv + gl, EPSILON );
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
		float roughness = max( material.clearcoatRoughness, 0.045 );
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
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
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
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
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
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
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
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = textureLod( dfgLUT, vec2( roughness, dotNV ), 0.0 ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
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
		vec4 t1 = textureLod( ltc_1, uv, 0.0 );
		vec4 t2 = textureLod( ltc_2, uv, 0.0 );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = textureLod( ltc_1, uvClearcoat, 0.0 );
			vec4 t2Clearcoat = textureLod( ltc_2, uvClearcoat, 0.0 );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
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
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 indirectSpecular = radiance * ( singleScattering + multiScattering );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}
vec3 computeMultiBounceOcclusion( const in float visibility, const in vec3 albedo ) {
	vec3 a = 2.0404 * albedo - 0.3324;
	vec3 b = - 4.7951 * albedo + 0.6417;
	vec3 c = 2.7552 * albedo + 0.6903;
	return max( vec3( visibility ), ( ( visibility * a + b ) * visibility + c ) * visibility );
}`,lights_fragment_begin:`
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
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = textureLod( dfgLUT, vec2( material.roughness, dotNVms ), 0.0 ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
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
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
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
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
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
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 radianceNormal = getAnisotropyBentNormal( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 radianceNormal = geometryNormal;
	#endif
	vec3 radiance = getIndirectLightRadiance( reflect( - geometryViewDir, radianceNormal ), radianceNormal, material.roughness );
	#ifdef USE_RETROREFLECTION
		radiance = mix( radiance, getIndirectLightRadiance( geometryViewDir, radianceNormal, material.roughness ), saturate( material.retroreflectivity ) );
	#endif
	vec3 clearcoatRadiance = vec3( 0.0 );
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIndirectLightRadiance( reflect( - geometryViewDir, geometryClearcoatNormal ), geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			irradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
uniform float probesIntensity[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5 * step( 1.5, probesResolution );
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ), 0.0 );
	vec4 s1 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s2 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s3 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s4 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s5 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec4 s6 = textureLod( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ), 0.0 );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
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
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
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
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
	#ifdef DOUBLE_SIDED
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
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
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
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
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
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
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
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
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
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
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
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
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
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = textureLod( shadowMap, shadowCoord.xy, 0.0 ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureLod( shadowMap, bd3D, 0.0 ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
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
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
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
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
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
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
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
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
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
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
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
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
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
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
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
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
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
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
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
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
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
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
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
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
#ifndef ENVMAP_TYPE_PMREM
vec3 cubeDirection( int axis, float side, vec2 uv ) {
	vec3 d = vec3( 2.0 * uv - 1.0, side );
	return axis == 0 ? d.zxy : axis == 1 ? d.yzx : d;
}
vec4 sampleBlurred( vec3 direction ) {
	vec3 a = abs( direction );
	int axis = a.x > a.z && a.x > a.y ? 0 : a.z > a.y ? 2 : 1;
	vec3 d = direction / max( max( a.x, a.y ), a.z );
	float side = d[ axis ];
	vec2 uv = 0.5 * ( axis == 0 ? d.yz : axis == 1 ? d.zx : d.xy ) + 0.5;
	float size = float( textureSize( envMap, 0 ).x );
	vec2 p = uv * size - 0.5;
	vec2 i = floor( p );
	vec2 f = p - i;
	vec2 s1 = ( 1.0 + f * ( 3.0 + f * ( 3.0 - 2.0 * f ) ) ) / 6.0;
	vec2 s0 = 1.0 - s1;
	vec2 q = 1.0 - f;
	vec2 t0 = ( i + 0.5 - q * q * q / ( 6.0 * s0 ) ) / size;
	vec2 t1 = ( i + 1.5 + f * f * f / ( 6.0 * s1 ) ) / size;
	return mix(
		mix( textureCube( envMap, cubeDirection( axis, side, t0 ) ), textureCube( envMap, cubeDirection( axis, side, vec2( t1.x, t0.y ) ) ), s1.x ),
		mix( textureCube( envMap, cubeDirection( axis, side, vec2( t0.x, t1.y ) ) ), textureCube( envMap, cubeDirection( axis, side, t1 ) ), s1.x ),
		s1.y
	);
}
#endif
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec3 direction = backgroundRotation * vWorldDirection;
		vec4 texColor;
		if ( backgroundBlurriness > 0.0 ) {
			texColor = sampleBlurred( direction );
		} else {
			texColor = textureCube( envMap, direction );
		}
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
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
}`,depth_frag:`#if DEPTH_PACKING == 3200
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
}`,distance_vert:`#define DISTANCE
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
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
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
}`,linedashed_frag:`uniform vec3 diffuse;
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
}`,meshbasic_vert:`#include <common>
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
}`,meshbasic_frag:`uniform vec3 diffuse;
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
}`,meshlambert_vert:`#define LAMBERT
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
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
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
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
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
}`,meshmatcap_vert:`#define MATCAP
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
}`,meshmatcap_frag:`#define MATCAP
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
}`,meshnormal_vert:`#define NORMAL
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
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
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
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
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
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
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
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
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
}`,meshphysical_vert:`#define STANDARD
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
}`,meshphysical_frag:`#define STANDARD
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
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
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
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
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
}`,meshtoon_vert:`#define TOON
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
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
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
}`,points_vert:`uniform float size;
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
}`,points_frag:`uniform vec3 diffuse;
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
}`,shadow_vert:`#include <common>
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
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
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
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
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
}`,sprite_frag:`uniform vec3 diffuse;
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
}`},Sh=class extends ar{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new xl(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},r=new X(5,5,5),i=new vf({name:`CubemapFromEquirect`,uniforms:df(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new Y(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=s),new ih(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},Ch=class{constructor(e,t){this._renderer=e,this._name=t,this._cubeCamera=new ih(1,10,null),this._boxMesh=new Y(new X(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null}fromTexture(e,t){let n;return e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=eg(this._name)),n=this._cubemapMaterial,n.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=Eh(this._name)),n=this._equirectMaterial),n.uniforms.envMap.value=e,this.render(t,0,n),t}render(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=eg(this._name),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Eh(this._name),this._compileMaterial(this._equirectMaterial))}dispose(){this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._boxMesh.geometry.dispose()}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}};function wh(e,t,n){return new Sh(e,{minFilter:l,generateMipmaps:t,type:_,colorSpace:R,depthBuffer:n})}function Th(e,t,n){return new vf({name:e,uniforms:t,vertexShader:xh.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function Eh(e){return Th(e+`EquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function eg(e){return Th(e+`CubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureLod( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ), 0.0 ).rgb, 1.0 );

		}
	`)}var tg=256,ng=256,rg=512,ig=class{constructor(e){this._cubeMapGenerator=new Ch(e,`BackgroundBlur`),this._sourceTarget=null,this._blurMaterial=null}fromTexture(e,t,n=null){let r=t*9-1,i=(r<0?Math.max(r+1,0):2**r)/64,a=Math.min(Math.max(ln(6/i),16),tg),o=Math.min(2*a,ng),c=2/o,l=2/a,u=Math.max(Math.sqrt(Math.max(i*i-l*l/3-c*c/6,0)),.25*l);n!==null&&n.width!==a&&(n.dispose(),n=null),n===null&&(n=wh(a,!1,!1),n.texture.minFilter=s);let d=this._getSourceTarget(e);this._blurMaterial===null&&(this._blurMaterial=Th(`BackgroundBlur`,{envMap:{value:null},falloff:{value:0},level:{value:0},sourceSize:{value:0},radius:{value:0}},`

		#include <common>

		uniform samplerCube envMap;
		uniform float falloff;
		uniform float level;
		uniform int sourceSize;
		uniform int radius;

		varying vec3 vWorldDirection;

		// The texels of a cube map get smaller towards the edges of a face.
		// Taps read a coarser level there, so that they do not skip texels.
		vec3 sampleSource( vec3 tap ) {

			vec3 a = abs( tap );

			float m = max( a.x, max( a.y, a.z ) );

			return textureLod( envMap, tap, m < 1.0 ? level - 2.0 * log2( m ) : level ).rgb;

		}

		void main() {

			vec3 direction = normalize( vWorldDirection );
			float spacing = 2.0 / float( sourceSize );
			vec3 color = vec3( 0.0 );
			float weightSum = 0.0;

			if ( radius > 0 ) {

				vec3 up = abs( direction.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
				vec3 tangent = normalize( cross( up, direction ) );
				vec3 bitangent = cross( direction, tangent );

				// Weight tangent-plane taps by angular Gaussian and solid angle.
				// Uniform bounds prevent loop unrolling.
				int radius2 = radius * radius;

				for ( int i = - radius; i <= radius; i ++ ) {

					int jMax = int( sqrt( float( radius2 - i * i ) + 0.5 ) );
					float ox = float( i ) * spacing;
					vec3 row = direction + ox * tangent;

					for ( int j = 0; j <= jMax; j ++ ) {

						float oy = float( j ) * spacing;
						float r2 = ox * ox + oy * oy;
						float theta = atan( sqrt( r2 ) );
						float invR = inversesqrt( 1.0 + r2 );
						float weight = exp( falloff * theta * theta ) * invR * invR * invR;
						vec3 dy = oy * bitangent;

						color += weight * sampleSource( row + dy );
						weightSum += weight;

						// Mirrored taps share Gaussian and solid angle weights.
						if ( j > 0 ) {

							color += weight * sampleSource( row - dy );
							weightSum += weight;

						}

					}

				}

			} else {

				// Wide blurs pair every texel of the source with its antipode.
				for ( int axis = 0; axis < 3; axis ++ ) {

					for ( int y = 0; y < sourceSize; y ++ ) {

						for ( int x = 0; x < sourceSize; x ++ ) {

							vec2 st = ( vec2( float( x ), float( y ) ) + 0.5 ) * spacing - 1.0;

							vec3 d = axis == 0 ? vec3( 1.0, st ) : axis == 1 ? vec3( st.x, 1.0, st.y ) : vec3( st, 1.0 );
							float r2 = dot( d, d );
							float solidAngle = inversesqrt( r2 * r2 * r2 );
							float theta = acos( clamp( dot( direction, d * inversesqrt( r2 ) ), - 1.0, 1.0 ) );
							float weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, d, level ).rgb;
							weightSum += weight;

							theta = PI - theta;
							weight = exp( falloff * theta * theta ) * solidAngle;

							color += weight * textureLod( envMap, - d, level ).rgb;
							weightSum += weight;

						}

					}

				}

			}

			gl_FragColor = vec4( color / weightSum, 1.0 );

		}
	`));let f=this._blurMaterial.uniforms;return f.envMap.value=d.texture,f.falloff.value=-.5/(u*u),f.level.value=Math.log2(d.width/o),f.sourceSize.value=o,f.radius.value=a>16?Math.ceil(4*u/c):0,this._cubeMapGenerator.render(n,0,this._blurMaterial),n}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._cubeMapGenerator.dispose()}_getSourceTarget(e){let t=e.image,n=e.mapping===301||e.mapping===302?t[0].width||t[0].image.width:t.width/8,r=Math.min(Math.max(ln(n),ng),rg);return this._sourceTarget!==null&&this._sourceTarget.width!==r&&(this._sourceTarget.dispose(),this._sourceTarget=null),this._sourceTarget===null&&(this._sourceTarget=wh(r,!0,!1)),this._cubeMapGenerator.fromTexture(e,this._sourceTarget),this._sourceTarget}},Q={common:{diffuse:{value:new q(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new G},alphaMap:{value:null},alphaMapTransform:{value:new G},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new G}},envmap:{envMap:{value:null},envMapRotation:{value:new G},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new G}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new G}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new G},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new G},normalScale:{value:new U(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new G},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new G}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new G}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new G}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new q(0xffffff)}},lights:{ambientLightColor:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]},probesIntensity:{value:[]}},points:{diffuse:{value:new q(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new G},alphaTest:{value:0},uvTransform:{value:new G}},sprite:{diffuse:{value:new q(0xffffff)},opacity:{value:1},center:{value:new U(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new G},alphaMap:{value:null},alphaMapTransform:{value:new G},alphaTest:{value:0}}},ag={basic:{uniforms:ff([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.fog]),vertexShader:xh.meshbasic_vert,fragmentShader:xh.meshbasic_frag},lambert:{uniforms:ff([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new q(0)},envMapIntensity:{value:1}}]),vertexShader:xh.meshlambert_vert,fragmentShader:xh.meshlambert_frag},phong:{uniforms:ff([Q.common,Q.specularmap,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,Q.lights,{emissive:{value:new q(0)},specular:{value:new q(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:xh.meshphong_vert,fragmentShader:xh.meshphong_frag},standard:{uniforms:ff([Q.common,Q.envmap,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.roughnessmap,Q.metalnessmap,Q.fog,Q.lights,{emissive:{value:new q(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:xh.meshphysical_vert,fragmentShader:xh.meshphysical_frag},toon:{uniforms:ff([Q.common,Q.aomap,Q.lightmap,Q.emissivemap,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.gradientmap,Q.fog,Q.lights,{emissive:{value:new q(0)}}]),vertexShader:xh.meshtoon_vert,fragmentShader:xh.meshtoon_frag},matcap:{uniforms:ff([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,Q.fog,{matcap:{value:null}}]),vertexShader:xh.meshmatcap_vert,fragmentShader:xh.meshmatcap_frag},points:{uniforms:ff([Q.points,Q.fog]),vertexShader:xh.points_vert,fragmentShader:xh.points_frag},dashed:{uniforms:ff([Q.common,Q.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:xh.linedashed_vert,fragmentShader:xh.linedashed_frag},depth:{uniforms:ff([Q.common,Q.displacementmap]),vertexShader:xh.depth_vert,fragmentShader:xh.depth_frag},normal:{uniforms:ff([Q.common,Q.bumpmap,Q.normalmap,Q.displacementmap,{opacity:{value:1}}]),vertexShader:xh.meshnormal_vert,fragmentShader:xh.meshnormal_frag},sprite:{uniforms:ff([Q.sprite,Q.fog]),vertexShader:xh.sprite_vert,fragmentShader:xh.sprite_frag},background:{uniforms:{uvTransform:{value:new G},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:xh.background_vert,fragmentShader:xh.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new G}},vertexShader:xh.backgroundCube_vert,fragmentShader:xh.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:xh.cube_vert,fragmentShader:xh.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:xh.equirect_vert,fragmentShader:xh.equirect_frag},distance:{uniforms:ff([Q.common,Q.displacementmap,{referencePosition:{value:new W},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:xh.distance_vert,fragmentShader:xh.distance_frag},shadow:{uniforms:ff([Q.lights,Q.fog,{color:{value:new q(0)},opacity:{value:1}}]),vertexShader:xh.shadow_vert,fragmentShader:xh.shadow_frag}};ag.physical={uniforms:ff([ag.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new G},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new G},clearcoatNormalScale:{value:new U(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new G},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new G},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new G},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new G},sheen:{value:0},sheenColor:{value:new q(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new G},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new G},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new G},transmissionSamplerSize:{value:new U},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new G},attenuationDistance:{value:0},attenuationColor:{value:new q(0)},specularColor:{value:new q(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new G},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new G},anisotropyVector:{value:new U},anisotropyMap:{value:null},anisotropyMapTransform:{value:new G}}]),vertexShader:xh.meshphysical_vert,fragmentShader:xh.meshphysical_frag};var og={r:0,b:0,g:0},sg=new K,cg=new G;cg.set(-1,0,0,0,1,0,0,0,1);function lg(e,t,n,r,i,a){let o=new q(0),s=i===!0?0:1,c,l,u=null,d=0,f=null,p=new WeakMap,m=null;function h(n){let r=n.isScene===!0?n.background:null;if(r&&r.isTexture){let i=r.mapping;r=(i===301||i===302||i===303||i===304)&&n.backgroundBlurriness>0&&r.isPMREMTexture===!1?function(t){let n=t.background,r=p.get(t);r===void 0&&(r={texture:null,version:0,blurriness:0,renderTarget:null,onTextureDispose:function(){r.texture.removeEventListener(`dispose`,r.onTextureDispose),r.texture=null,r.renderTarget.dispose(),r.renderTarget=null}},p.set(t,r));let i=t.backgroundBlurriness;if(r.texture!==n||r.version!==n.pmremVersion||r.blurriness!==i){let t=n.image;if(!(t&&(n.isCubeTexture===!0?t.length===6&&t.includes(void 0)===!1:t.height>0)))return null;m===null&&(m=new ig(e)),r.renderTarget=m.fromTexture(n,i,r.renderTarget),r.texture!==n&&(r.texture!==null&&r.texture.removeEventListener(`dispose`,r.onTextureDispose),n.addEventListener(`dispose`,r.onTextureDispose),r.texture=n),r.version=n.pmremVersion,r.blurriness=i}return r.renderTarget.texture}(n):t.get(r)}return r}function g(t,r){t.getRGB(og,mf(e)),n.buffers.color.setClear(og.r,og.g,og.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,g(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,g(o,s)},render:function(t){let r=!1,i=h(t);i===null?g(o,s):i&&i.isColor&&(g(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=h(n);i&&i.isCubeTexture?(l===void 0&&(l=new Y(new X(1,1,1),new vf({name:`BackgroundCubeMaterial`,uniforms:df(ag.backgroundCube.uniforms),vertexShader:ag.backgroundCube.vertexShader,fragmentShader:ag.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(sg.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(cg),l.material.toneMapped=yn.getTransfer(i.colorSpace)!==gt,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new Y(new sf(2,2),new vf({name:`BackgroundMaterial`,uniforms:df(ag.background.uniforms),vertexShader:ag.background.vertexShader,fragmentShader:ag.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=yn.getTransfer(i.colorSpace)!==gt,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0),p=new WeakMap,m!==null&&(m.dispose(),m=null)}}}function ug(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=l(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function u(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function d(e){f(e,0)}function f(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function p(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function m(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function h(){g(),o=!0,a!==i&&(a=i,s(a.object))}function g(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,i,c,h,g){let _=!1,v=function(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,u=s[c];u===void 0&&(u={},s[c]=u);let d=u[i.id];d===void 0&&(d={},u[i.id]=d);let f=d[o];return f===void 0&&(f=l(e.createVertexArray()),d[o]=f),f}(n,h,c,i);a!==v&&(a=v,s(a.object)),(_=function(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}(n,h,c,g))&&function(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}(n,h,c,g),g!==null&&t.update(g,e.ELEMENT_ARRAY_BUFFER),(_||o)&&(o=!1,function(n,r,i,a){u();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,p=c.bytesPerElement,h=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,g=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)f(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)d(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)m(i.location+e,o/i.locationSize,u,r,c*p,(g+o/i.locationSize*e)*p,h)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)f(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)d(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)m(i.location+e,o/i.locationSize,u,r,o*p,o/i.locationSize*e*p,h)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}p()}(n,i,c,h),g!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(g).buffer))},reset:h,resetDefaultState:g,dispose:function(){h();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:u,enableAttribute:d,disableUnusedAttributes:p}}function dg(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function fg(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(z(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&z(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&z(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function pg(e){let t=this,n=null,r=0,i=!1,a=!1,o=new wo,s=new G,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var mg=256,hg=3,gg=20,_g=256,vg=16,yg=3,bg=new W,xg=new q,Sg=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeMapGenerator=new Ch(e,`PMREM`),this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=bg}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(xg));let h=new ih(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubeMapGenerator.compileCubemapShader()}compileEquirectangularShader(){this._cubeMapGenerator.compileEquirectangularShader()}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._cubeMapGenerator.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(mg,ln(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?mg:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._cubeMapGenerator.fromTexture(e,this._getSourceTarget()),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=wh(e,!1,!1),n=Math.log2(e)-hg;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=wh(t,!0,e)),this._sourceTarget}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=Th(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${_g}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`),this._integrationMaterial=Th(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:vg}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`));let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/vg);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-yg)a.roughness.value=s,this._cubeMapGenerator.render(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(_g*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._cubeMapGenerator.render(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=Th(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${gg}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`));let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._cubeMapGenerator.render(e,0,n),r.envMap.value=e.texture,this._cubeMapGenerator.render(i,0,n)}};function Cg(e){let t=new WeakMap,n=new WeakMap,r=null;function i(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function a(e){let n=e.target;n.removeEventListener(`dispose`,a);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function o(e){let t=e.target;t.removeEventListener(`dispose`,o);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(s,c=!1){return s==null?null:c?function(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,s=i===301||i===302;if(a||s){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new Sg(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||s&&c&&function(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}(c)?(r===null&&(r=new Sg(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,o),i.texture):null}}}return t}(s):function(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return i(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let o=new Sh(r.height);return o.fromEquirectangularTexture(e,n),t.set(n,o),n.addEventListener(`dispose`,a),i(o.texture,n.mapping)}return null}}}return n}(s)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function wg(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Tt(`WebGLRenderer: `+e+` extension not supported.`),t}}}function Tg(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.count-1:n.count,s=new(r.count>=65535?to:eo)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function Eg(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function e_(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:B(`WebGLInfo: Unknown draw mode:`,r)}}}}function t_(e,t,n){let r=new WeakMap,i=new rr;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),_=new or(h,p,m,u);_.type=g,_.needsUpdate=!0;let v=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*v;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}function y(){_.dispose(),r.delete(o),o.removeEventListener(`dispose`,y)}d={count:u,texture:_,size:new U(p,m)},r.set(o,d),o.addEventListener(`dispose`,y)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function n_(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var r_={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function i_(e,t,n,r,i,a){let o=new ar(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new go;u.setAttribute(`position`,new J([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new J([0,2,0,0,2,0],2));let d=new yf({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new Y(u,d),p=new xm(-1,1,1,-1,0,1),m=null,h=null,g=!1,v,y=null,x=[],S=!1,C=performance.now();this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<x.length;n++){let r=x[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){x=e,S=x.length>0&&x[0].isRenderPass===!0;let t=o.width,n=o.height;x.length>0&&s===null&&(s=new ar(t,n,{type:_,depthBuffer:!1,stencilBuffer:!1}),c=new ar(t,n,{type:_,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&x.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new Cl(t,n),a===!0&&(l.format=D,l.type=b)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<x.length;e++){let i=x[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&x.length===0)return!1;if(y=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return S===!1&&e.setRenderTarget(o),v=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return S},this.end=function(e){e.toneMapping=v,g=!0;let t=performance.now(),n=(t-C)/1e3;C=t;let r=o,i=s;for(let t=0;t<x.length;t++){let a=x[t];a.enabled!==!1&&(a.render(e,i,r,n),a.needsSwap!==!1&&(r=i,i=i===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},yn.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=r_[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=r.texture,e.setRenderTarget(y),e.render(f,p),y=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),l!==null&&l.dispose(),u.dispose(),d.dispose()}}var a_=new nr,o_=new Cl(1,1),s_=new wl(1),c_=new or,l_=new sr,u_=new xl,d_=[],f_=[],p_=new Float32Array(16),m_=new Float32Array(9),h_=new Float32Array(4);function g_(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=d_[i];if(a===void 0&&(a=new Float32Array(i),d_[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function __(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function v_(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function y_(e,t){let n=f_[t];n===void 0&&(n=new Int32Array(t),f_[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function b_(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function x_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(__(n,t))return;e.uniform2fv(this.addr,t),v_(n,t)}}function S_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(__(n,t))return;e.uniform3fv(this.addr,t),v_(n,t)}}function C_(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(__(n,t))return;e.uniform4fv(this.addr,t),v_(n,t)}}function w_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(__(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),v_(n,t)}else{if(__(n,r))return;h_.set(r),e.uniformMatrix2fv(this.addr,!1,h_),v_(n,r)}}function T_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(__(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),v_(n,t)}else{if(__(n,r))return;m_.set(r),e.uniformMatrix3fv(this.addr,!1,m_),v_(n,r)}}function E_(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(__(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),v_(n,t)}else{if(__(n,r))return;p_.set(r),e.uniformMatrix4fv(this.addr,!1,p_),v_(n,r)}}function e1(e,t){let n=this.cache;t=Number(t),n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function t1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(__(n,t))return;e.uniform2iv(this.addr,t),v_(n,t)}}function n1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(__(n,t))return;e.uniform3iv(this.addr,t),v_(n,t)}}function r1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(__(n,t))return;e.uniform4iv(this.addr,t),v_(n,t)}}function i1(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function a1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(__(n,t))return;e.uniform2uiv(this.addr,t),v_(n,t)}}function o1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(__(n,t))return;e.uniform3uiv(this.addr,t),v_(n,t)}}function s1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(__(n,t))return;e.uniform4uiv(this.addr,t),v_(n,t)}}function c1(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function l1(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?c1(o_):a_,n.setTexture2D(t||a,i)}function u1(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||l_,i)}function d1(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?c1(s_):u_,n.setTextureCube(t||a,i)}function f1(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||c_,i)}function p1(e,t){e.uniform1fv(this.addr,t)}function m1(e,t){let n=g_(t,this.size,2);e.uniform2fv(this.addr,n)}function h1(e,t){let n=g_(t,this.size,3);e.uniform3fv(this.addr,n)}function g1(e,t){let n=g_(t,this.size,4);e.uniform4fv(this.addr,n)}function _1(e,t){let n=g_(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function v1(e,t){let n=g_(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function y1(e,t){let n=g_(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function b1(e,t){e.uniform1iv(this.addr,t)}function x1(e,t){e.uniform2iv(this.addr,t)}function S1(e,t){e.uniform3iv(this.addr,t)}function C1(e,t){e.uniform4iv(this.addr,t)}function w1(e,t){e.uniform1uiv(this.addr,t)}function T1(e,t){e.uniform2uiv(this.addr,t)}function E1(e,t){e.uniform3uiv(this.addr,t)}function e0(e,t){e.uniform4uiv(this.addr,t)}function t0(e,t,n){let r=this.cache,i=t.length,a=y_(n,i),o;__(r,a)||(e.uniform1iv(this.addr,a),v_(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?c1(o_):a_;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function n0(e,t,n){let r=this.cache,i=t.length,a=y_(n,i);__(r,a)||(e.uniform1iv(this.addr,a),v_(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||l_,a[e])}function r0(e,t,n){let r=this.cache,i=t.length,a=y_(n,i),o;__(r,a)||(e.uniform1iv(this.addr,a),v_(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?c1(s_):u_;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function i0(e,t,n){let r=this.cache,i=t.length,a=y_(n,i);__(r,a)||(e.uniform1iv(this.addr,a),v_(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||c_,a[e])}var a0=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=function(e){switch(e){case 5126:return b_;case 35664:return x_;case 35665:return S_;case 35666:return C_;case 35674:return w_;case 35675:return T_;case 35676:return E_;case 5124:case 35670:return e1;case 35667:case 35671:return t1;case 35668:case 35672:return n1;case 35669:case 35673:return r1;case 5125:return i1;case 36294:return a1;case 36295:return o1;case 36296:return s1;case 35678:case 36198:case 36298:case 36306:case 35682:return l1;case 35679:case 36299:case 36307:return u1;case 35680:case 36300:case 36308:case 36293:return d1;case 36289:case 36303:case 36311:case 36292:return f1}}(t.type)}},o0=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=function(e){switch(e){case 5126:return p1;case 35664:return m1;case 35665:return h1;case 35666:return g1;case 35674:return _1;case 35675:return v1;case 35676:return y1;case 5124:case 35670:return b1;case 35667:case 35671:return x1;case 35668:case 35672:return S1;case 35669:case 35673:return C1;case 5125:return w1;case 36294:return T1;case 36295:return E1;case 36296:return e0;case 35678:case 36198:case 36298:case 36306:case 35682:return t0;case 35679:case 36299:case 36307:return n0;case 35680:case 36300:case 36308:case 36293:return r0;case 36289:case 36303:case 36311:case 36292:return i0}}(t.type)}},s0=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},c0=/(\w+)(\])?(\[|\.)?/g;function l0(e,t){e.seq.push(t),e.map[t.id]=t}function u0(e,t,n){let r=e.name,i=r.length;for(c0.lastIndex=0;;){let a=c0.exec(r),o=c0.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){l0(n,l===void 0?new a0(s,e,t):new o0(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new s0(s),l0(n,e)),n=e}}}var d0=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);u0(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function f0(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var p0=37297,m0=0,h0=new G;function g0(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+function(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}(e.getShaderSource(t),r)}return i}var _0={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},v0=new W;function y0(e){return e!==``}function b0(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function x0(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var S0=/^[ \t]*#include +<([\w\d./]+)>/gm;function C0(e){return e.replace(S0,w0)}function w0(e,t){let n=xh[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return C0(n)}var T0=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function E0(e){return e.replace(T0,ev)}function ev(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function tv(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var nv={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},rv={302:`ENVMAP_MODE_REFRACTION`},iv={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function av(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return nv[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:rv[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:iv[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(y0).join(`
`),p=function(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(y0).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(y0).join(`
`)).length>0&&(g+=`
`)):(h=[tv(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(y0).join(`
`),g=[tv(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:xh.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=_0[t];return n===void 0?(z(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,xh.colorspace_pars_fragment,function(e,t){let n=function(e){yn._getMatrix(h0,yn.workingColorSpace,e);let t=`mat3( ${h0.elements.map(e=>e.toFixed(4))} )`;switch(yn.getTransfer(e)){case ht:return[t,`LinearTransferOETF`];case gt:return[t,`sRGBTransferOETF`];default:return z(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(yn.getLuminanceCoefficients(v0),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${v0.x.toFixed(4)}, ${v0.y.toFixed(4)}, ${v0.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(y0).join(`
`)),o=C0(o),o=b0(o,n),o=x0(o,n),s=C0(s),s=b0(s,n),s=x0(s,n),o=E0(o),s=E0(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=f0(i,i.VERTEX_SHADER,v),x=f0(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=g0(i,b,`vertex`),n=g0(i,x,`fragment`);B(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):z(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new d0(i,m),w=function(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,p0)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=m0++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var ov=0,sv=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new cv(e),t.set(e,n)),n}},cv=class{constructor(e){this.id=ov++,this.code=e,this.usedTimes=0}};function lv(e,t,n,r,i,a){let o=new vr,s=new sv,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&z(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=ag[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),ee=e.state.buffers.depth.getReversed(),M=m.isInstancedMesh===!0,N=m.isBatchedMesh===!0,te=!!i.map,ne=!!i.matcap,re=!!x,P=re&&x.isPMREMTexture===!0,ie=!!i.aoMap,ae=!!i.lightMap,oe=!!i.bumpMap&&i.wireframe===!1,se=!!i.normalMap,ce=!!i.displacementMap,le=!!i.emissiveMap,ue=!!i.metalnessMap,de=!!i.roughnessMap,fe=i.anisotropy>0,pe=i.clearcoat>0,me=i.diffuseRoughness>0,he=i.dispersion>0,ge=i.retroreflectivity>0,_e=i.iridescence>0,ve=i.sheen>0,ye=i.transmission>0,be=fe&&!!i.anisotropyMap,xe=pe&&!!i.clearcoatMap,Se=pe&&!!i.clearcoatNormalMap,Ce=pe&&!!i.clearcoatRoughnessMap,we=me&&!!i.diffuseRoughnessMap,Te=_e&&!!i.iridescenceMap,Ee=_e&&!!i.iridescenceThicknessMap,et=ve&&!!i.sheenColorMap,tt=ve&&!!i.sheenRoughnessMap,nt=!!i.specularMap,rt=!!i.specularColorMap,it=!!i.specularIntensityMap,at=ye&&!!i.transmissionMap,ot=ye&&!!i.thicknessMap,st=!!i.gradientMap,ct=!!i.alphaMap,lt=i.alphaTest>0,F=!!i.alphaHash,ut=!!i.extensions,dt=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(dt=e.toneMapping);let ft=P?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,I={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:N,batchingColor:N&&m._colorsTexture!==null,instancing:M,instancingColor:M&&m.instanceColor!==null,instancingMorph:M&&m.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:yn.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:te,matcap:ne,envMap:re,envMapMode:re&&x.mapping,envMapPMREM:P,envMapMaxLod:P?ft.length-1:null,envMapSize:P?ft[0].width:null,aoMap:ie,lightMap:ae,bumpMap:oe,normalMap:se,displacementMap:ce,emissiveMap:le,normalMapObjectSpace:se&&i.normalMapType===1,normalMapTangentSpace:se&&i.normalMapType===0,packedNormalMap:se&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:ue,roughnessMap:de,anisotropy:fe,anisotropyMap:be,clearcoat:pe,clearcoatMap:xe,clearcoatNormalMap:Se,clearcoatRoughnessMap:Ce,diffuseRoughness:me,diffuseRoughnessMap:we,dispersion:he,retroreflection:ge,iridescence:_e,iridescenceMap:Te,iridescenceThicknessMap:Ee,sheen:ve,sheenColorMap:et,sheenRoughnessMap:tt,specularMap:nt,specularColorMap:rt,specularIntensityMap:it,transmission:ye,transmissionMap:at,thicknessMap:ot,gradientMap:st,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:ct,alphaTest:lt,alphaHash:F,combine:i.combine,mapUv:te&&p(i.map.channel),aoMapUv:ie&&p(i.aoMap.channel),lightMapUv:ae&&p(i.lightMap.channel),bumpMapUv:oe&&p(i.bumpMap.channel),normalMapUv:se&&p(i.normalMap.channel),displacementMapUv:ce&&p(i.displacementMap.channel),emissiveMapUv:le&&p(i.emissiveMap.channel),metalnessMapUv:ue&&p(i.metalnessMap.channel),roughnessMapUv:de&&p(i.roughnessMap.channel),anisotropyMapUv:be&&p(i.anisotropyMap.channel),clearcoatMapUv:xe&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:Se&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ce&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:we&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:Te&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:Ee&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:et&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:tt&&p(i.sheenRoughnessMap.channel),specularMapUv:nt&&p(i.specularMap.channel),specularColorMapUv:rt&&p(i.specularColorMap.channel),specularIntensityMapUv:it&&p(i.specularIntensityMap.channel),transmissionMapUv:at&&p(i.transmissionMap.channel),thicknessMapUv:ot&&p(i.thicknessMap.channel),alphaMapUv:ct&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(se||fe),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(te||ct),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&se===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:ee,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:dt,decodeVideoTexture:te&&i.map.isVideoTexture===!0&&yn.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:le&&i.emissiveMap.isVideoTexture===!0&&yn.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:ut&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(ut&&i.extensions.multiDraw===!0||N)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return I.vertexUv1s=c.has(1),I.vertexUv2s=c.has(2),I.vertexUv3s=c.has(3),c.clear(),I},getProgramCacheKey:function(e){let t=[];if(e.shaderID?t.push(e.shaderID):(t.push(e.customVertexShaderID),t.push(e.customFragmentShaderID)),e.defines!==void 0)for(let n in e.defines)t.push(n),t.push(e.defines[n]);return e.isRawShaderMaterial===!1&&(t.push(e.precision),t.push(e.outputColorSpace),t.push(e.envMapMode),t.push(e.envMapPMREM),t.push(e.envMapMaxLod),t.push(e.envMapSize),t.push(e.mapUv),t.push(e.alphaMapUv),t.push(e.lightMapUv),t.push(e.aoMapUv),t.push(e.bumpMapUv),t.push(e.normalMapUv),t.push(e.displacementMapUv),t.push(e.emissiveMapUv),t.push(e.metalnessMapUv),t.push(e.roughnessMapUv),t.push(e.anisotropyMapUv),t.push(e.clearcoatMapUv),t.push(e.clearcoatNormalMapUv),t.push(e.clearcoatRoughnessMapUv),t.push(e.diffuseRoughnessMapUv),t.push(e.iridescenceMapUv),t.push(e.iridescenceThicknessMapUv),t.push(e.sheenColorMapUv),t.push(e.sheenRoughnessMapUv),t.push(e.specularMapUv),t.push(e.specularColorMapUv),t.push(e.specularIntensityMapUv),t.push(e.transmissionMapUv),t.push(e.thicknessMapUv),t.push(e.combine),t.push(e.fogExp2),t.push(e.sizeAttenuation),t.push(e.morphTargetsCount),t.push(e.numSunLights),t.push(e.numDirLights),t.push(e.numPointLights),t.push(e.numSpotLights),t.push(e.numSpotLightMaps),t.push(e.numHemiLights),t.push(e.numRectAreaLights),t.push(e.numSunLightShadows),t.push(e.numDirLightShadows),t.push(e.numPointLightShadows),t.push(e.numSpotLightShadows),t.push(e.numSpotLightShadowsWithMaps),t.push(e.numLightProbeGrids),t.push(e.shadowMapType),t.push(e.toneMapping),t.push(e.numClippingPlanes),t.push(e.numClipIntersection),t.push(e.depthPacking),o.disableAll(),e.instancing&&o.enable(0),e.instancingColor&&o.enable(1),e.instancingMorph&&o.enable(2),e.matcap&&o.enable(3),e.envMap&&o.enable(4),e.normalMapObjectSpace&&o.enable(5),e.normalMapTangentSpace&&o.enable(6),e.clearcoat&&o.enable(7),e.iridescence&&o.enable(8),e.alphaTest&&o.enable(9),e.vertexColors&&o.enable(10),e.vertexAlphas&&o.enable(11),e.vertexUv1s&&o.enable(12),e.vertexUv2s&&o.enable(13),e.vertexUv3s&&o.enable(14),e.vertexTangents&&o.enable(15),e.anisotropy&&o.enable(16),e.alphaHash&&o.enable(17),e.batching&&o.enable(18),e.dispersion&&o.enable(19),e.retroreflection&&o.enable(24),e.diffuseRoughness&&o.enable(25),e.batchingColor&&o.enable(20),e.gradientMap&&o.enable(21),e.packedNormalMap&&o.enable(22),e.vertexNormals&&o.enable(23),t.push(o.mask),o.disableAll(),e.fog&&o.enable(0),e.useFog&&o.enable(1),e.flatShading&&o.enable(2),e.logarithmicDepthBuffer&&o.enable(3),e.reversedDepthBuffer&&o.enable(4),e.skinning&&o.enable(5),e.morphTargets&&o.enable(6),e.morphNormals&&o.enable(7),e.morphColors&&o.enable(8),e.premultipliedAlpha&&o.enable(9),e.shadowMapEnabled&&o.enable(10),e.doubleSided&&o.enable(11),e.flipSided&&o.enable(12),e.useDepthPacking&&o.enable(13),e.dithering&&o.enable(14),e.transmission&&o.enable(15),e.sheen&&o.enable(16),e.opaque&&o.enable(17),e.pointsUvs&&o.enable(18),e.decodeVideoTexture&&o.enable(19),e.decodeVideoTextureEmissive&&o.enable(20),e.alphaToCoverage&&o.enable(21),e.numLightProbeGrids>0&&o.enable(22),e.hasPositionAttribute&&o.enable(23),t.push(o.mask)),t.push(e.customProgramCacheKey),t.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=ag[t];n=hf.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new av(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function uv(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function dv(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function fv(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function pv(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||dv),r.length>1&&r.sort(t||fv),i.length>1&&i.sort(t||fv)}}}function mv(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new pv,e.set(t,[i])):n>=r.length?(i=new pv,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function hv(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new W,color:new q};break;case`SpotLight`:n={position:new W,direction:new W,color:new q,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new W,color:new q,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new W,skyColor:new q,groundColor:new q};break;case`RectAreaLight`:n={color:new q,position:new W,halfWidth:new W,halfHeight:new W}}return e[t.id]=n,n}}}var gv=0;function _v(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function vv(e){let t=new hv,n=function(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new U};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new U,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1},ambient:[0,0,0],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0},i=new W,a=new K,o=new K;return{setup:function(i){let a=0,o=0,s=0,c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0;i.sort(_v);for(let e=0,x=i.length;e<x;e++){let x=i[e],S=x.color,C=x.intensity,w=x.distance,T=null;if(x.shadow&&x.shadow.map&&(T=x.shadow.map.texture.format===1030?x.shadow.map.texture:x.shadow.map.depthTexture||x.shadow.map.texture),x.isAmbientLight)a+=S.r*C,o+=S.g*C,s+=S.b*C;else if(x.isSunLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=T;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(x.isDirectionalLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=T,r.directionalShadowMatrix[d]=x.shadow.matrix,g++}r.directional[d]=e,d++}else if(x.isSpotLight){let e=t.get(x);e.position.setFromMatrixPosition(x.matrixWorld),e.color.copy(S).multiplyScalar(C),e.distance=w,e.coneCos=Math.cos(x.angle),e.penumbraCos=Math.cos(x.angle*(1-x.penumbra)),e.decay=x.decay,r.spot[p]=e;let i=x.shadow;if(x.map&&(r.spotLightMap[y]=x.map,y++,i.updateMatrices(x),x.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,x.castShadow){let e=n.get(x);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=T,v++}p++}else if(x.isRectAreaLight){let e=t.get(x);e.color.copy(S).multiplyScalar(C),e.halfWidth.set(x.width*.5,0,0),e.halfHeight.set(0,x.height*.5,0),r.rectArea[m]=e,m++}else if(x.isPointLight){let e=t.get(x);if(e.color.copy(x.color).multiplyScalar(x.intensity),e.distance=x.distance,e.decay=x.decay,x.castShadow){let e=x.shadow,t=n.get(x);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=T,r.pointShadowMatrix[f]=x.shadow.matrix,_++}r.point[f]=e,f++}else if(x.isHemisphereLight){let e=t.get(x);e.skyColor.copy(x.color).multiplyScalar(C),e.groundColor.copy(x.groundColor).multiplyScalar(C),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Q.LTC_FLOAT_1,r.rectAreaLTC2=Q.LTC_FLOAT_2):(r.rectAreaLTC1=Q.LTC_HALF_1,r.rectAreaLTC2=Q.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let x=r.hash;(x.sunLength!==c||x.directionalLength!==d||x.pointLength!==f||x.spotLength!==p||x.rectAreaLength!==m||x.hemiLength!==h||x.numSunShadows!==l||x.numDirectionalShadows!==g||x.numPointShadows!==_||x.numSpotShadows!==v||x.numSpotMaps!==y)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,x.sunLength=c,x.directionalLength=d,x.pointLength=f,x.spotLength=p,x.rectAreaLength=m,x.hemiLength=h,x.numSunShadows=l,x.numDirectionalShadows=g,x.numPointShadows=_,x.numSpotShadows=v,x.numSpotMaps=y,r.version=gv++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function yv(e){let t=new vv(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function bv(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new yv(e),t.set(n,[a])):r>=i.length?(a=new yv(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var xv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Sv=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution, 0.0 ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = textureLod( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution, 0.0 ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,Cv=[new W(1,0,0),new W(-1,0,0),new W(0,1,0),new W(0,-1,0),new W(0,0,1),new W(0,0,-1)],wv=[new W(0,-1,0),new W(0,-1,0),new W(0,0,1),new W(0,0,-1),new W(0,-1,0),new W(0,-1,0)],Tv=new K,Ev=new W,ey=new W;function ty(e,t,n){let r=new wc,a=new U,o=new U,c=new rr,l=new xf,u=new Sf,d={},f=n.maxTextureSize,p={0:1,1:0,2:2},m=new vf({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new U},radius:{value:4}},vertexShader:xv,fragmentShader:Sv}),v=m.clone();v.defines.HORIZONTAL_PASS=1;let y=new go;y.setAttribute(`position`,new Ea(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let b=new Y(y,m),x=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let S=this.type;this.render=function(t,n,l){if(x.enabled===!1||x.autoUpdate===!1&&x.needsUpdate===!1||t.length===0)return;this.type===2&&(z(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let u=e.getRenderTarget(),d=e.getActiveCubeFace(),p=e.getActiveMipmapLevel(),m=e.state;m.setBlending(0),m.buffers.depth.getReversed()===!0?m.buffers.color.setClear(0,0,0,0):m.buffers.color.setClear(1,1,1,1),m.buffers.depth.setTest(!0),m.setScissorTest(!1);let v=S!==this.type;v&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let u=0,d=t.length;u<d;u++){let d=t[u],p=d.shadow;if(p===void 0){z(`WebGLShadowMap:`,d,`has no shadow.`);continue}if(p.autoUpdate===!1&&p.needsUpdate===!1)continue;a.copy(p.mapSize);let y=p.getFrameExtents();a.multiply(y),o.copy(p.mapSize),(a.x>f||a.y>f)&&(a.x>f&&(o.x=Math.floor(f/y.x),a.x=o.x*y.x,p.mapSize.x=o.x),a.y>f&&(o.y=Math.floor(f/y.y),a.y=o.y*y.y,p.mapSize.y=o.y));let b=e.state.buffers.depth.getReversed();if(p.camera._reversedDepth=b,p.map===null||v===!0){if(p.map!==null&&(p.map.depthTexture!==null&&(p.map.depthTexture.dispose(),p.map.depthTexture=null),p.map.dispose()),this.type===3){if(d.isPointLight){z(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}p.map=new ar(a.x,a.y,{format:A,type:_,minFilter:s,magFilter:s,generateMipmaps:!1}),p.map.texture.name=d.name+`.shadowMap`,p.map.depthTexture=new Cl(a.x,a.y,g),p.map.depthTexture.name=d.name+`.shadowMapDepth`,p.map.depthTexture.format=E,p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=i,p.map.depthTexture.magFilter=i}else d.isPointLight?(p.map=new Sh(a.x),p.map.depthTexture=new wl(a.x,h)):(p.map=new ar(a.x,a.y),p.map.depthTexture=new Cl(a.x,a.y,h)),p.map.depthTexture.name=d.name+`.shadowMap`,p.map.depthTexture.format=E,this.type===1?(p.map.depthTexture.compareFunction=b?518:515,p.map.depthTexture.minFilter=s,p.map.depthTexture.magFilter=s):(p.map.depthTexture.compareFunction=null,p.map.depthTexture.minFilter=i,p.map.depthTexture.magFilter=i);p.camera.updateProjectionMatrix()}p.map.isWebGLCubeRenderTarget!==!0&&(p.map.width!==a.x||p.map.height!==a.y)&&p.map.setSize(a.x,a.y);let x=p.map.isWebGLCubeRenderTarget?6:p.getViewportCount();d.isPointLight!==!0&&p.updateMatrices(d,l);let S=p.camera.layers.mask&0xfffffffe?p.camera.layers:l.layers;for(let t=0;t<x;t++){let i=p.getCamera(t);if(d.isPointLight){let e=p.camera,n=p.matrix,r=d.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Ev.setFromMatrixPosition(d.matrixWorld),e.position.copy(Ev),ey.copy(e.position),ey.add(Cv[t]),e.up.copy(wv[t]),e.lookAt(ey),e.updateMatrixWorld(),n.makeTranslation(-Ev.x,-Ev.y,-Ev.z),Tv.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),p._frustum.setFromProjectionMatrix(Tv,e.coordinateSystem,e.reversedDepth)}if(p.map.isWebGLCubeRenderTarget)e.setRenderTarget(p.map,t),e.clear();else{t===0&&(e.setRenderTarget(p.map),e.clear());let n=p.getViewport(t);c.set(o.x*n.x,o.y*n.y,o.x*n.z,o.y*n.w),m.viewport(c)}r=p.getFrustum(t),T(n,l,i,d,S,this.type)}p.isPointLightShadow!==!0&&this.type===3&&C(p,l),p.needsUpdate=!1}S=this.type,x.needsUpdate=!1,e.setRenderTarget(u,d,p)};function C(n,r){let i=t.update(b);m.defines.VSM_SAMPLES!==n.blurSamples&&(m.defines.VSM_SAMPLES=n.blurSamples,v.defines.VSM_SAMPLES=n.blurSamples,m.needsUpdate=!0,v.needsUpdate=!0),n.mapPass===null?n.mapPass=new ar(a.x,a.y,{format:A,type:_}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),m.uniforms.shadow_pass.value=n.map.depthTexture,m.uniforms.resolution.value.set(n.map.width,n.map.height),m.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,i,m,b,null),v.uniforms.shadow_pass.value=n.mapPass.texture,v.uniforms.resolution.value.set(n.map.width,n.map.height),v.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,i,v,b,null)}function w(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?u:l,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=d[e];r===void 0&&(r={},d[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,D)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?p[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function T(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=w(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=w(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)T(l[e],i,a,o,s,c)}function D(e){e.target.removeEventListener(`dispose`,D);for(let t in d){let n=d[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function ny(e,t){let n=new function(){let t=!1,n=new rr,r=null,i=new rr(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?oe(e.DEPTH_TEST):se(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=Et[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?oe(e.STENCIL_TEST):se(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new q(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,j=0,ee=e.getParameter(e.VERSION);ee.indexOf(`WebGL`)===-1?ee.indexOf(`OpenGL ES`)!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(ee)[1]),A=j>=2):(j=parseFloat(/^WebGL (\d)/.exec(ee)[1]),A=j>=1);let M=null,N={},te=e.getParameter(e.SCISSOR_BOX),ne=e.getParameter(e.VIEWPORT),re=new rr().fromArray(te),P=new rr().fromArray(ne);function ie(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ae={};ae[e.TEXTURE_2D]=ie(e.TEXTURE_2D,e.TEXTURE_2D,1),ae[e.TEXTURE_CUBE_MAP]=ie(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ae[e.TEXTURE_2D_ARRAY]=ie(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ae[e.TEXTURE_3D]=ie(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),oe(e.DEPTH_TEST),r.setFunc(3),de(!1),fe(1),oe(e.CULL_FACE),ue(0);function oe(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function se(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let ce={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ce[103]=e.MIN,ce[104]=e.MAX;let le={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function ue(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(se(e.BLEND),p=!1);else if(p===!1&&(oe(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:B(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:B(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:B(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:B(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(ce[n],ce[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(le[r],le[i],le[o],le[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function de(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function fe(t){t===0?se(e.CULL_FACE):(oe(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function pe(t,n,i){t?(oe(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):se(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:oe,disable:se,bindFramebuffer:function(t,n){return t===e.FRAMEBUFFER?l[e.DRAW_FRAMEBUFFER]===n&&l[e.READ_FRAMEBUFFER]===n?!1:(e.bindFramebuffer(e.FRAMEBUFFER,n),l[e.DRAW_FRAMEBUFFER]=n,l[e.READ_FRAMEBUFFER]=n,!0):l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,!0)},getBoundFramebuffer:function(t){return t===e.FRAMEBUFFER&&(t=e.DRAW_FRAMEBUFFER),l[t]||null},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:ue,setMaterial:function(t,a){t.side===2?se(e.CULL_FACE):oe(e.CULL_FACE);let o=t.side===1;a&&(o=!o),de(o),t.blending===1&&t.transparent===!1?ue(0):ue(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),pe(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?oe(e.SAMPLE_ALPHA_TO_COVERAGE):se(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:de,setCullFace:fe,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:pe,setScissorTest:function(t){t?oe(e.SCISSOR_TEST):se(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),M!==t&&(e.activeTexture(t),M=t)},bindTexture:function(t,n,r){r===void 0&&(r=M===null?e.TEXTURE0+k-1:M);let i=N[r];i===void 0&&(i={type:void 0,texture:void 0},N[r]=i),(i.type!==t||i.texture!==n)&&(M!==r&&(e.activeTexture(r),M=r),e.bindTexture(t,n||ae[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=N[M];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){B(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){B(`WebGLState:`,e)}},scissor:function(t){re.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),re.copy(t))},viewport:function(t){P.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),P.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},M=null,N={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new q(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,re.set(0,0,e.canvas.width,e.canvas.height),P.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function ry(e,t,n,r,u,d,f){let p=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,m=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),h=new U,g=new WeakMap,_=new Set,v,y=new WeakMap,b=new Set,x=new FinalizationRegistry(e=>b.delete(e)),S=!1;try{S=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function C(e,t){return S?new OffscreenCanvas(e,t):xt(`canvas`)}function w(e,t,n){let r=1,i=Se(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);v===void 0&&(v=C(n,a));let o=t?C(n,a):v;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),z(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&z(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function T(e){return e.type===1015&&(t.has(`OES_texture_float_linear`)===!1||t.has(`EXT_color_buffer_float`)===!1)?!1:e.generateMipmaps}function E(t){e.generateMipmap(t)}function O(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function k(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];z(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||z(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?ht:yn.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function A(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,z(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function j(e,t){return T(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function ee(e){let t=new WeakRef(e);r.get(e).__ref=t,b.add(t),x.register(e,t,t)}function M(e){let t=r.get(e).__ref;t!==void 0&&(b.delete(t),x.unregister(t))}function N(e){ne(e.target)}function te(e){re(e.target)}function ne(e){e.removeEventListener(`dispose`,N),M(e),function(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=y.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&P(e),Object.keys(i).length===0&&y.delete(n)}r.remove(e)}(e),e.isVideoTexture&&g.delete(e),e.isHTMLTexture&&_.delete(e)}function re(t){t.removeEventListener(`dispose`,te),M(t),function(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&ne(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),f.memory.textures--),r.remove(a[t])}r.remove(t)}(t)}function P(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=y.get(i);delete a[n.__cacheKey],f.memory.textures--}let ie=0;function ae(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=f.render.frame;g.get(e)!==t&&(g.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)z(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)z(`WebGLRenderer: Texture marked for update but image is incomplete`);else{pe(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function oe(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?function(t,i,a){if(i.image.length!==6)return;let o=de(t,i),s=i.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+a);let c=r.get(s);if(s.version!==c.__version||o===!0){n.activeTexture(e.TEXTURE0+a);let t=yn.getPrimaries(yn.workingColorSpace),r=i.colorSpace===``?null:yn.getPrimaries(i.colorSpace),l=i.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,i.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,i.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,l);let f=i.isCompressedTexture||i.image[0].isCompressedTexture,p=i.image[0]&&i.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=w(i.image[e],!0,u.maxCubemapSize):m[e]=p?i.image[e].image:i.image[e],m[e]=xe(i,m[e]);let h=m[0],g=d.convert(i.format,i.colorSpace),_=d.convert(i.type),v=k(i.internalFormat,g,_,i.normalized,i.colorSpace),y=i.isVideoTexture!==!0,b=c.__version===void 0||o===!0,x=s.dataReady,S=j(i,h),C;if(ue(e.TEXTURE_CUBE_MAP,i),i.isDepthTexture){if(v=A(i.format===D,i.type),b){if(y)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,v,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,h.width,h.height,0,g,_,null)}}else if(f){y&&b&&n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,h.width,h.height);for(let t=0;t<6;t++){C=m[t].mipmaps;for(let r=0;r<C.length;r++){let a=C[r];i.format===1023?y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,a.width,a.height,g,_,a.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,a.width,a.height,0,g,_,a.data):g===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):y?x&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,a.width,a.height,g,a.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,v,a.width,a.height,0,a.data)}}}else{if(C=i.mipmaps,y&&b){C.length>0&&S++;let t=Se(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,S,v,t.width,t.height)}for(let t=0;t<6;t++)if(p){y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<C.length;r++){let i=C[r].image[t].image;y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,i.width,i.height,0,g,_,i.data)}}else{y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,v,g,_,m[t]);for(let r=0;r<C.length;r++){let i=C[r];y?x&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,v,g,_,i.image[t])}}}T(i)&&i.mipmapsAutoUpdate===!0&&E(e.TEXTURE_CUBE_MAP),c.__version=s.version,i.onUpdate&&i.onUpdate(i)}t.__version=i.version}(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let se={[iu]:e.REPEAT,[au]:e.CLAMP_TO_EDGE,[gu]:e.MIRRORED_REPEAT},ce={[i]:e.NEAREST,[a]:e.NEAREST_MIPMAP_NEAREST,[o]:e.NEAREST_MIPMAP_LINEAR,[s]:e.LINEAR,[c]:e.LINEAR_MIPMAP_NEAREST,[l]:e.LINEAR_MIPMAP_LINEAR},le={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function ue(n,o){let s=o.magFilter,c=o.minFilter;if(o.type===1015&&o.format!==1026&&o.format!==1027&&t.has(`OES_texture_float_linear`)===!1&&((s!==1003||c!==1003&&c!==1004)&&Tt(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device. Falling back to nearest filtering.`),s=i,c=c!==1003&&c!==1006&&o.mipmaps.length>0?a:i),e.texParameteri(n,e.TEXTURE_WRAP_S,se[o.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,se[o.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,se[o.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,ce[s]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,ce[c]),o.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,le[o.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(o.magFilter===1003||o.minFilter!==1005&&o.minFilter!==1008||o.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(o.anisotropy>1||r.get(o).__currentAnisotropy){let i=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,i.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(o.anisotropy,u.getMaxAnisotropy())),r.get(o).__currentAnisotropy=o.anisotropy}}}function de(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,N),ee(n));let i=n.source,a=y.get(i);a===void 0&&(a={},y.set(i,a));let o=function(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}(n);if(o!==t.__cacheKey){a[o]===void 0&&(a[o]={texture:e.createTexture(),usedTimes:0},f.memory.textures++,r=!0),a[o].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&P(n)),t.__cacheKey=o,t.__webglTexture=a[o].texture}return r}function fe(e,t,n){return Math.floor(Math.floor(e/n)/t)}function pe(t,i,a){let o=e.TEXTURE_2D;(i.isDataArrayTexture||i.isCompressedArrayTexture)&&(o=e.TEXTURE_2D_ARRAY),i.isData3DTexture&&(o=e.TEXTURE_3D);let s=de(t,i),c=i.source;n.bindTexture(o,t.__webglTexture,e.TEXTURE0+a);let l=r.get(c);if(c.version!==l.__version||s===!0){if(n.activeTexture(e.TEXTURE0+a),!(typeof ImageBitmap<`u`&&i.image instanceof ImageBitmap)){let t=yn.getPrimaries(yn.workingColorSpace),r=i.colorSpace===``?null:yn.getPrimaries(i.colorSpace),a=i.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,i.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,a)}n.pixelStorei(e.UNPACK_ALIGNMENT,i.unpackAlignment);let r=w(i.image,!1,u.maxTextureSize);r=xe(i,r);let f=d.convert(i.format,i.colorSpace),p=d.convert(i.type),m=k(i.internalFormat,f,p,i.normalized,i.colorSpace,i.isVideoTexture);ue(o,i);let h,g=i.mipmaps,v=i.isVideoTexture!==!0,y=l.__version===void 0||s===!0,b=c.dataReady,x=j(i,r);if(i.isDepthTexture)m=A(i.format===D,i.type),y&&(v?n.texStorage2D(e.TEXTURE_2D,1,m,r.width,r.height):n.texImage2D(e.TEXTURE_2D,0,m,r.width,r.height,0,f,p,null));else if(i.isDataTexture){if(g.length>0){v&&y&&n.texStorage2D(e.TEXTURE_2D,x,m,g[0].width,g[0].height);for(let t=0,r=g.length;t<r;t++)h=g[t],v?b&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,f,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,f,p,h.data);i.generateMipmaps=!1}else v?(y&&n.texStorage2D(e.TEXTURE_2D,x,m,r.width,r.height),b&&function(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=fe(n.start,r.width,4),c=fe(t.start,r.width,4);n.start<=i+1&&a===c&&fe(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width);n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,l,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}(i,r,f,p)):n.texImage2D(e.TEXTURE_2D,0,m,r.width,r.height,0,f,p,r.data)}else if(i.isCompressedTexture){if(i.isCompressedArrayTexture){v&&y&&n.texStorage3D(e.TEXTURE_2D_ARRAY,x,m,g[0].width,g[0].height,r.depth);for(let t=0,a=g.length;t<a;t++)if(h=g[t],i.format!==1023){if(f!==null){if(v){if(b){if(i.layerUpdates.size>0){let r=vh(h.width,h.height,i.format,i.type);for(let a of i.layerUpdates){let i=h.data.subarray(a*r/h.data.BYTES_PER_ELEMENT,(a+1)*r/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,a,h.width,h.height,1,f,i)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,r.depth,f,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,t,m,h.width,h.height,r.depth,0,h.data,0,0)}else z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else v?b&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,t,0,0,0,h.width,h.height,r.depth,f,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,t,m,h.width,h.height,r.depth,0,f,p,h.data);i.layerUpdates.size>0&&i.clearLayerUpdates()}else{v&&y&&n.texStorage2D(e.TEXTURE_2D,x,m,g[0].width,g[0].height);for(let t=0,r=g.length;t<r;t++)h=g[t],i.format===1023?v?b&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,f,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,f,p,h.data):f===null?z(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):v?b&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,f,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(i.isDataArrayTexture){if(v){if(y&&n.texStorage3D(e.TEXTURE_2D_ARRAY,x,m,r.width,r.height,r.depth),b){if(i.layerUpdates.size>0){let t=vh(r.width,r.height,i.format,i.type);for(let a of i.layerUpdates){let i=r.data.subarray(a*t/r.data.BYTES_PER_ELEMENT,(a+1)*t/r.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,r.width,r.height,1,f,p,i)}i.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,r.width,r.height,r.depth,f,p,r.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,r.width,r.height,r.depth,0,f,p,r.data)}else if(i.isData3DTexture)v?(y&&n.texStorage3D(e.TEXTURE_3D,x,m,r.width,r.height,r.depth),b&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,r.width,r.height,r.depth,f,p,r.data)):n.texImage3D(e.TEXTURE_3D,0,m,r.width,r.height,r.depth,0,f,p,r.data);else if(i.isFramebufferTexture){if(y){if(v)n.texStorage2D(e.TEXTURE_2D,x,m,r.width,r.height);else{let t=r.width,i=r.height;for(let r=0;r<x;r++)n.texImage2D(e.TEXTURE_2D,r,m,t,i,0,f,p,null),t>>=1,i>>=1}}}else if(i.isHTMLTexture){if(typeof e.texElementSubImage2D==`function`){let a=e.canvas,o;if(a.getAttribute(`content`)!==`drawable`&&a.setAttribute(`content`,`drawable`),r.hasAttribute(`drawable`)||r.setAttribute(`drawable`,``),r.parentNode!==a){a.appendChild(r),_.add(i),a.onpaint=e=>{let t=e.changedElements;for(let e of _)t.includes(e.image)&&(e.needsUpdate=!0)},a.requestPaint();return}try{o=a.getElementImageDefaultSize(r)}catch(e){if(e.name!==`InvalidStateError`)throw e;a.requestPaint();return}let s=Math.ceil(o.width),c=Math.ceil(o.height);if(s===0||c===0)return;(y||t.__width!==s||t.__height!==c)&&(n.texImage2D(e.TEXTURE_2D,0,e.RGBA8,s,c,0,e.RGBA,e.UNSIGNED_BYTE,null),t.__width=s,t.__height=c),e.texElementSubImage2D(e.TEXTURE_2D,0,0,0,r,{width:s,height:c}),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(v&&y){let t=Se(g[0]);n.texStorage2D(e.TEXTURE_2D,x,m,t.width,t.height)}for(let t=0,r=g.length;t<r;t++)h=g[t],v?b&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,f,p,h):n.texImage2D(e.TEXTURE_2D,t,m,f,p,h);i.generateMipmaps=!1}else if(v){if(y){let t=Se(r);n.texStorage2D(e.TEXTURE_2D,x,m,t.width,t.height)}b&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,f,p,r)}else n.texImage2D(e.TEXTURE_2D,0,m,f,p,r);T(i)&&i.mipmapsAutoUpdate===!0&&E(o),l.__version=c.version,i.onUpdate&&i.onUpdate(i)}t.__version=i.version}function me(t,i,a,o,s,c){let l=d.convert(a.format,a.colorSpace),u=d.convert(a.type),f=k(a.internalFormat,l,u,a.normalized,a.colorSpace),m=r.get(i),h=r.get(a);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>c),r=Math.max(1,i.height>>c);s===e.TEXTURE_3D||s===e.TEXTURE_2D_ARRAY?n.texImage3D(s,c,f,t,r,i.depth,0,l,u,null):n.texImage2D(s,c,f,t,r,0,l,u,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),be(i)?p.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,o,s,h.__webglTexture,0,ye(i)):(s===e.TEXTURE_2D||s>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&s<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,o,s,h.__webglTexture,c),n.bindFramebuffer(e.FRAMEBUFFER,null)}function he(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=A(n.stencilBuffer,a),s=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;be(n)?p.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ye(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ye(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,s,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let a=t[i],o=d.convert(a.format,a.colorSpace),s=d.convert(a.type),c=k(a.internalFormat,o,s,a.normalized,a.colorSpace);be(n)?p.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,ye(n),c,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,ye(n),c,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,c,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ge(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let s=r.get(i.depthTexture);s.__renderTarget=i;let c=o?i.depthTexture.image[0]:i.depthTexture.image;s.__webglTexture&&c.width===i.width&&c.height===i.height||(c.width=i.width,c.height=i.height,i.depthTexture.needsUpdate=!0),o?oe(i.depthTexture,0):ae(i.depthTexture,0);let l=s.__webglTexture,u=ye(i),d=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,f=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)be(i)?p.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,f,d,l,0,u):e.framebufferTexture2D(e.FRAMEBUFFER,f,d,l,0);else if(i.depthTexture.format===1027)be(i)?p.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,f,d,l,0,u):e.framebufferTexture2D(e.FRAMEBUFFER,f,d,l,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function _e(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ge(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?ge(i.__webglFramebuffer[0],t,0):ge(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),he(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),he(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let ve=[];function ye(e){return Math.min(u.maxSamples,e.samples)}function be(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function xe(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(yn.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&z(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):B(`WebGLTextures: Unsupported texture color space:`,n)),t}function Se(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(h.width=e.naturalWidth||e.width,h.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(h.width=e.displayWidth,h.height=e.displayHeight):(h.width=e.width,h.height=e.height),h}this.allocateTextureUnit=function(){let e=ie;return e>=u.maxTextures&&z(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+u.maxTextures),ie+=1,e},this.resetTextureUnits=function(){ie=0},this.getTextureUnits=function(){return ie},this.setTextureUnits=function(e){ie=e},this.setTexture2D=ae,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?pe(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?pe(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=oe,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&me(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&_e(t)},this.setupRenderTarget=function(t){let i=t.texture,a=r.get(t),o=r.get(i);t.addEventListener(`dispose`,te),ee(t);let s=t.textures,c=t.isWebGLCubeRenderTarget===!0,l=s.length>1;if(l||(o.__webglTexture===void 0&&(o.__webglTexture=e.createTexture()),o.__version=i.version,f.memory.textures++),c){a.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){a.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)a.__webglFramebuffer[t][n]=e.createFramebuffer()}else a.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){a.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)a.__webglFramebuffer[t]=e.createFramebuffer()}else a.__webglFramebuffer=e.createFramebuffer();if(l)for(let t=0,n=s.length;t<n;t++){let n=r.get(s[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),f.memory.textures++)}if(t.samples>0&&be(t)===!1){a.__webglMultisampledFramebuffer=e.createFramebuffer(),a.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,a.__webglMultisampledFramebuffer);for(let n=0;n<s.length;n++){let r=s[n];a.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,a.__webglColorRenderbuffer[n]);let i=d.convert(r.format,r.colorSpace),o=d.convert(r.type),c=k(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),l=ye(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,l,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,a.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(a.__webglDepthRenderbuffer=e.createRenderbuffer(),he(a.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(c){n.bindTexture(e.TEXTURE_CUBE_MAP,o.__webglTexture),ue(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)me(a.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else me(a.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);T(i)?E(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(l){for(let i=0,o=s.length;i<o;i++){let o=s[i],c=r.get(o),l=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(l=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(l,c.__webglTexture),ue(l,o),me(a.__webglFramebuffer,t,o,e.COLOR_ATTACHMENT0+i,l,0),T(o)&&E(l)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,o.__webglTexture),ue(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)me(a.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else me(a.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);T(i)?E(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&_e(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(T(a)&&a.mipmapsAutoUpdate===!0){let t=O(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),E(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(be(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,c=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,l=r.get(t),u=i.length>1;if(u)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,l.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),u){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,l.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),m===!0&&(ve.length=0,ve.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&ve.push(c),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,ve))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),u)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,l.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,l.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,l.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,l.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&m){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=_e,this.setupFrameBufferTexture=me,this.useMultisampledRTT=be,this.dispose=function(){for(let e of b){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?re(t):ne(t))}b.clear(),_.clear()}}function iy(e,t){return{convert:function(n,r=``){let i,a=yn.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var ay=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,oy=`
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

}`,sy=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new Tl(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new vf({vertexShader:ay,fragmentShader:oy,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new Y(new sf(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},cy=class extends en{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,d=null,f=null,p=null,m=null,g=typeof XRWebGLBinding<`u`,_=new sy,v={},y=t.getContextAttributes(),x=null,S=null,C=[],w=[],O=new U,k=null,A=null,j=new gm;j.viewport=new rr;let ee=new gm;ee.viewport=new rr;let M=[j,ee],N=new ah,te=null,ne=null;function re(e){let t=w.indexOf(e.inputSource);if(t===-1)return;let n=C[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function P(){r.removeEventListener(`select`,re),r.removeEventListener(`selectstart`,re),r.removeEventListener(`selectend`,re),r.removeEventListener(`squeeze`,re),r.removeEventListener(`squeezestart`,re),r.removeEventListener(`squeezeend`,re),r.removeEventListener(`end`,P),r.removeEventListener(`inputsourceschange`,ie);for(let e=0;e<C.length;e++){let t=w[e];t!==null&&(w[e]=null,C[e].disconnect(t))}te=null,ne=null,_.reset();for(let e in v)delete v[e];if(e.setRenderTarget(x),p=null,f=null,d=null,r=null,S=null,se.stop(),n.isPresenting=!1,e.setPixelRatio(k),e.setSize(O.width,O.height,!1),A!==null){let e=A.camera;e.fov=A.fov,e.zoom=A.zoom,e.updateProjectionMatrix(),A=null}n.dispatchEvent({type:`sessionend`})}function ie(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=w.indexOf(n);r>=0&&(w[r]=null,C[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=w.indexOf(n);if(r===-1){for(let e=0;e<C.length;e++)if(e>=w.length){w.push(n),r=e;break}else if(w[e]===null){w[e]=n,r=e;break}if(r===-1)break}let i=C[r];i&&i.connect(n)}}function ae(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=C[e];return t===void 0&&(t=new fi,C[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=C[e];return t===void 0&&(t=new fi,C[e]=t),t.getGripSpace()},this.getHand=function(e){let t=C[e];return t===void 0&&(t=new fi,C[e]=t),t.getHandSpace()},this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&z(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return f===null?p:f},this.getBinding=function(){return d===null&&g&&(d=new XRWebGLBinding(r,t)),d},this.getFrame=function(){return m},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(x=e.getRenderTarget(),r.addEventListener(`select`,re),r.addEventListener(`selectstart`,re),r.addEventListener(`selectend`,re),r.addEventListener(`squeeze`,re),r.addEventListener(`squeezestart`,re),r.addEventListener(`squeezeend`,re),r.addEventListener(`end`,P),r.addEventListener(`inputsourceschange`,ie),y.xrCompatible!==!0&&await t.makeXRCompatible(),k=e.getPixelRatio(),e.getSize(O),g&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;y.depth&&(o=y.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=y.stencil?D:E,a=y.stencil?b:h);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};d=this.getBinding(),f=d.createProjectionLayer(s),r.updateRenderState({layers:[f]}),e.setPixelRatio(1),e.setSize(f.textureWidth,f.textureHeight,!1),S=new ar(f.textureWidth,f.textureHeight,{format:T,type:u,depthTexture:new Cl(f.textureWidth,f.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:y.stencil,colorSpace:e.outputColorSpace,samples:y.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}else{let n={antialias:y.antialias,alpha:!0,depth:y.depth,stencil:y.stencil,framebufferScaleFactor:i};p=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:p}),e.setPixelRatio(1),e.setSize(p.framebufferWidth,p.framebufferHeight,!1),S=new ar(p.framebufferWidth,p.framebufferHeight,{format:T,type:u,colorSpace:e.outputColorSpace,stencilBuffer:y.stencil,resolveDepthBuffer:p.ignoreDepthValues===!1,resolveStencilBuffer:p.ignoreDepthValues===!1,storeMultisampledDepthBuffer:p.ignoreDepthValues===!1,storeMultisampledStencilBuffer:p.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),se.setContext(r),se.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return _.getDepthTexture()},this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;_.texture!==null&&(_.depthNear>0&&(t=_.depthNear),_.depthFar>0&&(n=_.depthFar)),N.near=ee.near=j.near=t,N.far=ee.far=j.far=n,(te!==N.near||ne!==N.far)&&(r.updateRenderState({depthNear:N.near,depthFar:N.far}),te=N.near,ne=N.far),N.layers.mask=e.layers.mask|6,j.layers.mask=N.layers.mask&-5,ee.layers.mask=N.layers.mask&-3;let i=e.parent,a=N.cameras;ae(N,i);for(let e=0;e<a.length;e++)ae(a[e],i);N.projectionMatrix.copy(j.projectionMatrix),N.projectionMatrixInverse.copy(j.projectionMatrixInverse),A===null&&e.isPerspectiveCamera&&(A={camera:e,fov:e.fov,zoom:e.zoom}),function(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=an*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}(e,N,i)},this.getCamera=function(){return N},this.getFoveation=function(){if(f!==null||p!==null)return s},this.setFoveation=function(e){s=e,f!==null&&(f.fixedFoveation=e),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=e)},this.hasDepthSensing=function(){return _.texture!==null},this.getDepthSensingMesh=function(){return _.getMesh(N)},this.getCameraTexture=function(e){return v[e]};let oe=null,se=new yh;se.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),m=i,l!==null){let t=l.views;p!==null&&(e.setRenderTargetFramebuffer(S,p.framebuffer),e.setRenderTarget(S));let i=!1;t.length!==N.cameras.length&&(N.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(p!==null)a=p.getViewport(r);else{let t=d.getViewSubImage(f,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(S,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(S))}let o=M[n];o===void 0&&(o=new gm,o.layers.enable(n),o.viewport=new rr,M[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(N.matrix.copy(o.matrix),N.matrix.decompose(N.position,N.quaternion,N.scale)),i===!0&&N.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&g){d=n.getBinding();let e=d.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&_.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&g){e.state.unbindTexture(),d=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=v[n];e||(e=new Tl,v[n]=e);let t=d.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<C.length;e++){let t=w[e],n=C[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}oe&&oe(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),m=null}),this.setAnimationLoop=function(e){oe=e},this.dispose=function(){}}},ly=new K,uy=new G;uy.set(-1,0,0,0,1,0,0,0,1);function dy(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(ly.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(uy),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,mf(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,i,a,o,s){i.isNodeMaterial?i.uniformsNeedUpdate=!1:i.isMeshBasicMaterial?r(e,i):i.isMeshLambertMaterial?(r(e,i),i.envMap&&(e.envMapIntensity.value=i.envMapIntensity)):i.isMeshToonMaterial?(r(e,i),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,i)):i.isMeshPhongMaterial?(r(e,i),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,i),i.envMap&&(e.envMapIntensity.value=i.envMapIntensity)):i.isMeshStandardMaterial?(r(e,i),function(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}(e,i),i.isMeshPhysicalMaterial&&function(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}(e,i,s)):i.isMeshMatcapMaterial?(r(e,i),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,i)):i.isMeshDepthMaterial?r(e,i):i.isMeshDistanceMaterial?(r(e,i),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,i)):i.isMeshNormalMaterial?r(e,i):i.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,i),i.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,i)):i.isPointsMaterial?function(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}(e,i,a,o):i.isSpriteMaterial?function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}(e,i):i.isShadowMaterial?(e.color.value.copy(i.color),e.opacity.value=i.opacity):i.isShaderMaterial&&(i.uniformsNeedUpdate=!1)}}}function fy(e,t,n,r){let i={},a={};function o(t,n,r,i){if(function(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)c(i[n],e,n)===!0&&(t=!0);return t}return c(i,r,a)}(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=l(i,!0);s(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else s(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function s(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function c(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function l(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?z(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):z(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function u(t){let n=t.target;n.removeEventListener(`dispose`,u),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(function(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=l(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,u));let d=s.program;r.updateUBOMapping(n,d);let f=t.render.frame;a[n.id]!==f&&(function(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)o(t[n],e,n,a);else o(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}(n),a[n.id]=f)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var py=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),my=null,hy=class{constructor(e={}){let{canvas:t=function(){let e=xt(`canvas`);return e.style.display=`block`,e}(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:d=!1,powerPreference:f=`default`,failIfMajorPerformanceCaveat:m=!1,reversedDepthBuffer:g=!1,outputBufferType:x=u}=e;this.isWebGLRenderer=!0;let S;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);S=n.getContextAttributes().alpha}else S=a;let C=x,w=new Set([ee,j,k]),T=new Set([u,h,p,b,v,y]),E=new Uint32Array(4),D=new Int32Array(4),O={textures:[],min:[],max:[],resolution:[],intensity:[]},M=null,N=null,te=[],ne=[],re=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let P=this,ie=!1,ae=null,oe=null,se=null,ce=null;this._outputColorSpace=mt;let le=0,ue=0,de=null,fe=-1,pe=null,me=new rr,he=new rr,ge=null,_e=new q(0),ve=0,ye=t.width,be=t.height,xe=1,Se=null,Ce=null,we=new rr(0,0,ye,be),Te=new rr(0,0,ye,be),Ee=!1,et=new wc,tt=new Ec,nt=!1,rt=!1,it=new K,at=new W,ot=new rr,st={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ct=!1;function lt(){return de===null?xe:1}let F=n;function ut(e,n){return t.getContext(e,n)}let dt,ft,I,pt,L,R,ht,gt,_t,vt,yt,St,wt,Tt,Et,en,tn,nn,rn,an,on,V,sn;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:c,preserveDrawingBuffer:d,powerPreference:f,failIfMajorPerformanceCaveat:m};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r188`),t.addEventListener(`webglcontextlost`,un,!1),t.addEventListener(`webglcontextrestored`,dn,!1),t.addEventListener(`webglcontextcreationerror`,fn,!1),F===null){let t=`webgl2`;if((F=ut(t,e))===null)throw ut(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}cn()}catch(e){throw t.removeEventListener(`webglcontextlost`,un,!1),t.removeEventListener(`webglcontextrestored`,dn,!1),t.removeEventListener(`webglcontextcreationerror`,fn,!1),B(`WebGLRenderer: `+e.message),e}function cn(){dt=new wg(F),dt.init(),on=new iy(F,dt),ft=new fg(F,dt,e,on),I=new ny(F,dt),ft.reversedDepthBuffer&&g&&I.buffers.depth.setReversed(!0),oe=F.createFramebuffer(),se=F.createFramebuffer(),ce=F.createFramebuffer(),pt=new e_(F),L=new uv,R=new ry(F,dt,I,L,ft,on,pt),ht=new Cg(P),gt=new bh(F),V=new ug(F,gt),_t=new Tg(F,gt,pt,V),vt=new n_(F,_t,gt,V,pt),nn=new t_(F,ft,R),Et=new pg(L),yt=new lv(P,ht,dt,ft,V,Et),St=new dy(P,L),wt=new mv,Tt=new bv(dt),tn=new lg(P,ht,I,vt,S,c),en=new ty(P,vt,ft),sn=new fy(F,pt,ft,I),rn=new dg(F,dt,pt),an=new Eg(F,dt,pt),pt.programs=yt.programs,P.capabilities=ft,P.extensions=dt,P.properties=L,P.renderLists=wt,P.shadowMap=en,P.state=I,P.info=pt}C!==1009&&(re=new i_(C,t.width,t.height,o,r,i));let ln=new cy(P,F);function un(e){e.preventDefault(),Ct(`WebGLRenderer: Context Lost.`),ie=!0}function dn(){Ct(`WebGLRenderer: Context Restored.`),ie=!1;let e=pt.autoReset,t=en.enabled,n=en.autoUpdate,r=en.needsUpdate,i=en.type;cn(),pt.autoReset=e,en.enabled=t,en.autoUpdate=n,en.needsUpdate=r,en.type=i}function fn(e){B(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function H(e){let t=e.target;t.removeEventListener(`dispose`,H),function(e){(function(e){let t=L.get(e).programs;t!==void 0&&(t.forEach(function(e){yt.releaseProgram(e)}),e.isShaderMaterial||e.isNodeMaterial)&&yt.releaseShaderCache(e)})(e),L.remove(e)}(t)}function U(e,t,n,r){ae!==null&&e.isNodeMaterial&&ae.setObject(r,e),nt===!0&&Et.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,Cn(e,t,r),e.side=0,e.needsUpdate=!0,Cn(e,t,r),e.side=2):Cn(e,t,r)}this.xr=ln,this.getContext=function(){return F},this.getContextAttributes=function(){return F.getContextAttributes()},this.forceContextLoss=function(){let e=dt.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=dt.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return xe},this.setPixelRatio=function(e){e!==void 0&&e!==xe&&(xe=e,this.setSize(ye,be,!1))},this.getSize=function(e){return e.set(ye,be)},this.setSize=function(e,n,r=!0){ln.isPresenting?z(`WebGLRenderer: Can't change size while VR device is presenting.`):(ye=e,be=n,t.width=Math.floor(e*xe),t.height=Math.floor(n*xe),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),re!==null&&re.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(ye*xe,be*xe).floor()},this.setDrawingBufferSize=function(e,n,r){ye=e,be=n,xe=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),re!==null&&re.setSize(t.width,t.height),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(C===1009)B(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){z(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}re.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(me)},this.getViewport=function(e){return e.copy(we)},this.setViewport=function(e,t,n,r){e.isVector4?we.set(e.x,e.y,e.z,e.w):we.set(e,t,n,r),I.viewport(me.copy(we).multiplyScalar(lt()).round())},this.getScissor=function(e){return e.copy(Te)},this.setScissor=function(e,t,n,r){e.isVector4?Te.set(e.x,e.y,e.z,e.w):Te.set(e,t,n,r),I.scissor(he.copy(Te).multiplyScalar(lt()).round())},this.getScissorTest=function(){return Ee},this.setScissorTest=function(e){I.setScissorTest(Ee=e)},this.setOpaqueSort=function(e){Se=e},this.setTransparentSort=function(e){Ce=e},this.getClearColor=function(e){return e.copy(tn.getClearColor())},this.setClearColor=function(){tn.setClearColor(...arguments)},this.getClearAlpha=function(){return tn.getClearAlpha()},this.setClearAlpha=function(){tn.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(de!==null){let t=de.texture.format;e=w.has(t)}if(e){let e=de.texture.type,t=T.has(e),n=tn.getClearColor(),r=tn.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(E[0]=i,E[1]=a,E[2]=o,E[3]=r,F.clearBufferuiv(F.COLOR,0,E)):(D[0]=i,D[1]=a,D[2]=o,D[3]=r,F.clearBufferiv(F.COLOR,0,D))}else r|=F.COLOR_BUFFER_BIT}t&&(r|=F.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=F.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&F.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),ae=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,un,!1),t.removeEventListener(`webglcontextrestored`,dn,!1),t.removeEventListener(`webglcontextcreationerror`,fn,!1),re!==null&&re.dispose(),tn.dispose(),wt.dispose(),Tt.dispose(),R.dispose(),L.dispose(),ht.dispose(),vt.dispose(),_t.dispose(),V.dispose(),sn.dispose(),yt.dispose(),ln.dispose(),ln.removeEventListener(`sessionstart`,mn),ln.removeEventListener(`sessionend`,hn),G.stop()},this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=st);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,c=function(e,t,n,r,i){t.isScene!==!0&&(t=st),R.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,c=de===null?P.outputColorSpace:de.isXRRenderTarget===!0?de.texture.colorSpace:yn.workingColorSpace,l=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,u=ht.get(r.envMap||o,l),d=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,f=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),p=!!n.morphAttributes.position,m=!!n.morphAttributes.normal,h=!!n.morphAttributes.color,g=0;r.toneMapped&&(de===null||de.isXRRenderTarget===!0)&&(g=P.toneMapping);let v=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,y=v===void 0?0:v.length,b=L.get(r),x=N.state.lights;if(nt===!0&&(rt===!0||e!==pe)){let t=e===pe&&r.id===fe;Et.setState(r,e,t)}let S=!1,C=!1;r.version===b.__version?b.needsLights&&b.lightsStateVersion!==x.state.version||i.isBatchedMesh&&b.batching===!1||!i.isBatchedMesh&&b.batching===!0||i.isBatchedMesh&&b.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&b.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&b.instancing===!1||!i.isInstancedMesh&&b.instancing===!0||i.isSkinnedMesh&&b.skinning===!1||!i.isSkinnedMesh&&b.skinning===!0||i.isInstancedMesh&&b.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&b.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&b.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&b.instancingMorph===!1&&i.morphTexture!==null?S=!0:b.envMap===u?r.fog===!0&&b.fog!==a||b.numClippingPlanes!==void 0&&(b.numClippingPlanes!==Et.numPlanes||b.numIntersection!==Et.numIntersection)?S=!0:b.vertexAlphas===d&&b.vertexTangents===f&&b.morphTargets===p&&b.morphNormals===m&&b.morphColors===h&&b.morphTargetsCount===y&&b.numLightProbeGrids===Sn(N.state.lightProbeGridArray)?(b.outputColorSpace!==c||b.toneMapping!==g)&&(C=!0):S=!0:S=!0:(S=!0,b.__version=r.version);let w=b.currentProgram;(S===!0||C===!0)&&(w=C===!0?function(e,t,n,r,i){let a=L.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=Cn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}(r,t,i,c,g):Cn(r,t,i),ae&&r.isNodeMaterial&&ae.onUpdateProgram(r,w,b));let T=!1,E=!1,D=!1,k=w.getUniforms(),j=b.uniforms;if(I.useProgram(w.program)&&(D=E=T=!0),r.id!==fe&&(fe=r.id,E=!0),T||pe!==e){I.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),k.setValue(F,`projectionMatrix`,e.projectionMatrix),k.setValue(F,`viewMatrix`,e.matrixWorldInverse);let t=k.map.cameraPosition;t!==void 0&&t.setValue(F,at.setFromMatrixPosition(e.matrixWorld)),ft.logarithmicDepthBuffer&&k.setValue(F,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&k.setValue(F,`isOrthographic`,e.isOrthographicCamera===!0),pe!==e&&(pe=e,D=E=!0)}if(b.needsLights&&(x.state.sunShadowMap.length>0&&k.setValue(F,`sunShadowMap`,x.state.sunShadowMap,R),x.state.directionalShadowMap.length>0&&k.setValue(F,`directionalShadowMap`,x.state.directionalShadowMap,R),x.state.spotShadowMap.length>0&&k.setValue(F,`spotShadowMap`,x.state.spotShadowMap,R),x.state.pointShadowMap.length>0&&k.setValue(F,`pointShadowMap`,x.state.pointShadowMap,R)),i.isSkinnedMesh){k.setOptional(F,i,`bindMatrix`),k.setOptional(F,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),k.setValue(F,`boneTexture`,e.boneTexture,R))}i.isBatchedMesh&&(k.setOptional(F,i,`batchingTexture`),k.setValue(F,`batchingTexture`,i._matricesTexture,R),k.setOptional(F,i,`batchingIdTexture`),k.setValue(F,`batchingIdTexture`,i._indirectTexture,R),k.setOptional(F,i,`batchingColorTexture`),i._colorsTexture!==null&&k.setValue(F,`batchingColorTexture`,i._colorsTexture,R));let ee=n.morphAttributes;if((ee.position!==void 0||ee.normal!==void 0||ee.color!==void 0)&&nn.update(i,n,w),(E||b.receiveShadow!==i.receiveShadow)&&(b.receiveShadow=i.receiveShadow,k.setValue(F,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=(my===null&&(my=new cc(py,16,16,A,_),my.name=`DFG_LUT`,my.minFilter=s,my.magFilter=s,my.wrapS=au,my.wrapT=au,my.generateMipmaps=!1,my.needsUpdate=!0),my)),E){if(k.setValue(F,`toneMappingExposure`,P.toneMappingExposure),b.needsLights&&function(e,t){e.ambientLightColor.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}(j,D),a&&r.fog===!0&&St.refreshFogUniforms(j,a),St.refreshMaterialUniforms(j,r,xe,be,N.state.transmissionRenderTarget[e.id]),b.needsLights&&b.numLightProbeGrids>0){let e=O,t=0;for(let n of N.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,e.intensity[t]=n.intensity,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution,j.probesIntensity.value=e.intensity}d0.upload(F,wn(b),j,R)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(d0.upload(F,wn(b),j,R),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&k.setValue(F,`center`,i.center),k.setValue(F,`modelViewMatrix`,i.modelViewMatrix),k.setValue(F,`normalMatrix`,i.normalMatrix),k.setValue(F,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];sn.update(n,w),sn.bind(n,w)}}return w}(e,t,n,r,i);I.setMaterial(r,o);let l=n.index,u=1;if(r.wireframe===!0){if((l=_t.getWireframeAttribute(n))===void 0)return;u=2}let d=n.drawRange,f=n.attributes.position,p=d.start*u,m=(d.start+d.count)*u;a!==null&&(p=Math.max(p,a.start*u),m=Math.min(m,(a.start+a.count)*u)),l===null?f!=null&&(p=Math.max(p,0),m=Math.min(m,f.count)):(p=Math.max(p,0),m=Math.min(m,l.count));let h=m-p;if(h<0||h===1/0)return;V.setup(i,r,c,n,l);let g,v=rn;if(l!==null&&(g=gt.get(l),(v=an).setIndex(g)),i.isMesh)r.wireframe===!0?(I.setLineWidth(r.wireframeLinewidth*lt()),v.setMode(F.LINES)):v.setMode(F.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),I.setLineWidth(e*lt()),i.isLineSegments?v.setMode(F.LINES):i.isLineLoop?v.setMode(F.LINE_LOOP):v.setMode(F.LINE_STRIP)}else i.isPoints?v.setMode(F.POINTS):i.isSprite&&v.setMode(F.TRIANGLES);if(i.isBatchedMesh){if(dt.get(`WEBGL_multi_draw`))v.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=l?gt.get(l).bytesPerElement:1,o=L.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(F,`_gl_DrawID`,r),v.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)v.renderInstances(p,h,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);v.renderInstances(p,h,t)}else v.render(p,h)},this.compile=function(e,t,n=null){n===null&&(n=e),ae!==null&&ae.renderStart(e,t,n),N=Tt.get(n),N.init(t),ne.push(N),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(N.pushLight(e),e.castShadow&&N.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(N.pushLight(e),e.castShadow&&N.pushShadow(e))}),N.setupLights(),ae!==null&&ae.updateLights(N.state.lightsArray),rt=this.localClippingEnabled,(nt=Et.init(this.clippingPlanes,rt))===!0&&Et.setGlobalState(this.clippingPlanes,t),ae!==null&&en.render(N.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];U(o,n,t,e),r.add(o)}else U(i,n,t,e),r.add(i)}}),N=ne.pop(),ae!==null&&ae.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=L.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}dt.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let pn=null;function mn(){G.stop()}function hn(){G.start()}let G=new yh;function gn(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)N.pushLight(e),e.castShadow&&N.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?tt:et;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&ot.setFromMatrixPosition(e.matrixWorld).applyMatrix4(it);let i=vt.update(e),a=e.material;a.visible&&M.push(e,i,a,n,ot.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?tt:et;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=vt.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),ot.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ot.copy(e.boundingSphere.center)),ot.applyMatrix4(e.matrixWorld).applyMatrix4(it)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&M.push(e,i,c,n,ot.z,s,t)}}else a.visible&&M.push(e,i,a,n,ot.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)gn(i[e],t,n,r)}function _n(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;N.setupLightsView(n),nt===!0&&Et.setGlobalState(P.clippingPlanes,n),r&&I.viewport(me.copy(r)),i.length>0&&bn(i,t,n),a.length>0&&bn(a,t,n),o.length>0&&bn(o,t,n),I.buffers.depth.setTest(!0),I.buffers.depth.setMask(!0),I.buffers.color.setMask(!0),I.setPolygonOffset(!1)}function vn(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(N.state.transmissionRenderTarget[r.id]===void 0){let e=dt.has(`EXT_color_buffer_half_float`)||dt.has(`EXT_color_buffer_float`);N.state.transmissionRenderTarget[r.id]=new ar(1,1,{generateMipmaps:!0,type:e?_:u,minFilter:l,samples:Math.max(4,ft.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:yn.workingColorSpace})}let a=N.state.transmissionRenderTarget[r.id],o=r.viewport||me;a.setSize(o.z*P.transmissionResolutionScale,o.w*P.transmissionResolutionScale);let s=P.getRenderTarget(),c=P.getActiveCubeFace(),d=P.getActiveMipmapLevel();P.setRenderTarget(a),P.getClearColor(_e),(ve=P.getClearAlpha())<1&&P.setClearColor(0xffffff,.5),P.clear(),ct&&tn.render(n);let f=P.toneMapping;P.toneMapping=0;let p=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),N.setupLightsView(r),nt===!0&&Et.setGlobalState(P.clippingPlanes,r),bn(e,n,r),R.updateMultisampleRenderTarget(a),R.updateRenderTargetMipmap(a),dt.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,xn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(R.updateMultisampleRenderTarget(a),R.updateRenderTargetMipmap(a))}P.setRenderTarget(s,c,d),P.setClearColor(_e,ve),p!==void 0&&(r.viewport=p),P.toneMapping=f}function bn(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&xn(o,t,n,s,l,c)}}function xn(e,t,n,r,i,a){ae!==null&&i.isNodeMaterial&&ae.setObject(e,i),e.onBeforeRender(P,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(P,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,P.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,P.renderBufferDirect(n,t,r,i,e,a),i.side=2):P.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(P,t,n,r,i,a)}function Sn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function Cn(e,t,n){t.isScene!==!0&&(t=st);let r=L.get(e),i=N.state.lights,a=N.state.shadowsArray,o=i.state.version,s=yt.getParameters(e,i.state,a,t,n,N.state.lightProbeGridArray),c=yt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=ht.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,H),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return Tn(e,s),d}else s.uniforms=yt.getUniforms(e),ae!==null&&e.isNodeMaterial&&ae.build(e,n,s),e.onBeforeCompile(s,P),d=yt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=Et.uniform),Tn(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=Sn(N.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function wn(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=d0.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function Tn(e,t){let n=L.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function En(e){let t=L.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=ft.textureFormatReadable(e.format),t.__typeReadable=ft.textureTypeReadable(e.type)),t}G.setAnimationLoop(function(e){pn&&pn(e)}),typeof self<`u`&&G.setContext(self),this.setAnimationLoop=function(e){pn=e,ln.setAnimationLoop(e),e===null?G.stop():G.start()},ln.addEventListener(`sessionstart`,mn),ln.addEventListener(`sessionend`,hn),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){B(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(ie===!0)return;ae!==null&&ae.renderStart(e,t);let n=ln.enabled===!0&&ln.isPresenting===!0,r=re!==null&&(de===null||n)&&re.begin(P,de);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),ln.enabled===!0&&ln.isPresenting===!0&&(re===null||re.isCompositing()===!1)&&(ln.cameraAutoUpdate===!0&&ln.updateCamera(t),t=ln.getCamera()),e.isScene===!0&&e.onBeforeRender(P,e,t,de),N=Tt.get(e,ne.length),N.init(t),N.state.textureUnits=R.getTextureUnits(),ne.push(N),it.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?tt.setFromArrayCamera(t):et.setFromProjectionMatrix(it,bt,t.reversedDepth),rt=this.localClippingEnabled,nt=Et.init(this.clippingPlanes,rt),M=wt.get(e,te.length),M.init(),te.push(M),this.info.render.frame++,ln.enabled===!0&&ln.isPresenting===!0){let e=P.xr.getDepthSensingMesh();e!==null&&gn(e,t,-1/0,P.sortObjects)}gn(e,t,0,P.sortObjects),M.finish(),ae!==null&&ae.updateLights(N.state.lightsArray),P.sortObjects===!0&&M.sort(Se,Ce),(ct=ln.enabled===!1||ln.isPresenting===!1||ln.hasDepthSensing()===!1)&&tn.addToRenderList(M,e),this.info.autoReset===!0&&this.info.reset(),nt===!0&&Et.beginShadows();let i=N.state.shadowsArray;if(en.render(i,e,t),nt===!0&&Et.endShadows(),(r&&re.hasRenderPass())===!1){let n=M.opaque,r=M.transmissive;if(N.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)vn(n,r,e,i[t]);ct&&tn.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];_n(M,e,n,n.viewport)}}else r.length>0&&vn(n,r,e,t),ct&&tn.render(e),_n(M,e,t)}de!==null&&ue===0&&(R.updateMultisampleRenderTarget(de),R.updateRenderTargetMipmap(de)),r&&re.end(P),e.isScene===!0&&e.onAfterRender(P,e,t),V.resetDefaultState(),fe=-1,pe=null,ne.pop(),ne.length>0?(N=ne[ne.length-1],R.setTextureUnits(N.state.textureUnits),nt===!0&&Et.setGlobalState(P.clippingPlanes,N.state.camera)):N=null,te.pop(),M=te.length>0?te[te.length-1]:null,ae!==null&&ae.renderEnd()},this.getActiveCubeFace=function(){return le},this.getActiveMipmapLevel=function(){return ue},this.getRenderTarget=function(){return de},this.setRenderTargetTextures=function(e,t,n){let r=L.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),L.get(e.texture).__webglTexture=t,L.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=L.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){de=e,le=t,ue=n;let r=null,i=!1,a=!1;if(e){let o=L.get(e);if(o.__useDefaultFramebuffer!==void 0){I.bindFramebuffer(F.FRAMEBUFFER,o.__webglFramebuffer),me.copy(e.viewport),he.copy(e.scissor),ge=e.scissorTest,I.viewport(me),I.scissor(he),I.setScissorTest(ge),fe=-1;return}if(o.__webglFramebuffer===void 0)R.setupRenderTarget(e);else if(o.__hasExternalTextures)R.rebindTextures(e,L.get(e.texture).__webglTexture,L.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&L.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);R.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=L.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&R.useMultisampledRTT(e)===!1?L.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,me.copy(e.viewport),he.copy(e.scissor),ge=e.scissorTest}else me.copy(we).multiplyScalar(xe).round(),he.copy(Te).multiplyScalar(xe).round(),ge=Ee;if(n!==0&&(r=oe),I.bindFramebuffer(F.FRAMEBUFFER,r)&&I.drawBuffers(e,r),I.viewport(me),I.scissor(he),I.setScissorTest(ge),i){let r=L.get(e.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a)for(let r=0;r<e.textures.length;r++){let i=L.get(e.textures[r]);F.framebufferTextureLayer(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0+r,i.__webglTexture,n,t)}else if(e!==null&&n!==0){let t=L.get(e.texture);F.framebufferTexture2D(F.FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,t.__webglTexture,n)}fe=-1},this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){let o=I.getBoundFramebuffer(F.READ_FRAMEBUFFER);I.bindFramebuffer(F.READ_FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+s);let u=En(o);if(u.__formatReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){B(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&F.readPixels(t,n,r,i,on.convert(c),on.convert(l),a)}finally{I.bindFramebuffer(F.READ_FRAMEBUFFER,o)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=L.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o]),Array.isArray(c)&&(c=c[0]),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){let o=I.getBoundFramebuffer(F.READ_FRAMEBUFFER);I.bindFramebuffer(F.READ_FRAMEBUFFER,c);let l=e.textures[s],u=l.format,d=l.type;e.textures.length>1&&F.readBuffer(F.COLOR_ATTACHMENT0+s);let f=En(l);if(f.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(f.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let p=F.createBuffer();F.bindBuffer(F.PIXEL_PACK_BUFFER,p),F.bufferData(F.PIXEL_PACK_BUFFER,a.byteLength,F.STREAM_READ),F.readPixels(t,n,r,i,on.convert(u),on.convert(d),0),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),I.bindFramebuffer(F.READ_FRAMEBUFFER,o);let m=F.fenceSync(F.SYNC_GPU_COMMANDS_COMPLETE,0);return F.flush(),await function(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}(F,m,4),F.bindBuffer(F.PIXEL_PACK_BUFFER,p),F.getBufferSubData(F.PIXEL_PACK_BUFFER,0,a),F.bindBuffer(F.PIXEL_PACK_BUFFER,null),F.deleteBuffer(p),F.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;R.setTexture2D(e,0),I.activeTexture(F.TEXTURE0),F.copyTexSubImage2D(F.TEXTURE_2D,n,0,0,o,s,i,a),I.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(e.width*t),s=Math.floor(e.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=on.convert(t.format),_=on.convert(t.type),v;t.isData3DTexture?(R.setTexture3D(t,0),v=F.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(R.setTexture2DArray(t,0),v=F.TEXTURE_2D_ARRAY):(R.setTexture2D(t,0),v=F.TEXTURE_2D),I.activeTexture(F.TEXTURE0),I.pixelStorei(F.UNPACK_FLIP_Y_WEBGL,t.flipY),I.pixelStorei(F.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),I.pixelStorei(F.UNPACK_ALIGNMENT,t.unpackAlignment);let y=I.getParameter(F.UNPACK_ROW_LENGTH),b=I.getParameter(F.UNPACK_IMAGE_HEIGHT),x=I.getParameter(F.UNPACK_SKIP_PIXELS),S=I.getParameter(F.UNPACK_SKIP_ROWS),C=I.getParameter(F.UNPACK_SKIP_IMAGES);I.pixelStorei(F.UNPACK_ROW_LENGTH,h.width),I.pixelStorei(F.UNPACK_IMAGE_HEIGHT,h.height),I.pixelStorei(F.UNPACK_SKIP_PIXELS,l),I.pixelStorei(F.UNPACK_SKIP_ROWS,u),I.pixelStorei(F.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=L.get(e),r=L.get(t),h=L.get(n.__renderTarget),g=L.get(r.__renderTarget);I.bindFramebuffer(F.READ_FRAMEBUFFER,h.__webglFramebuffer),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,L.get(e).__webglTexture,i,d+n),F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,L.get(t).__webglTexture,a,m+n)),F.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,F.DEPTH_BUFFER_BIT,F.NEAREST);I.bindFramebuffer(F.READ_FRAMEBUFFER,null),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||L.has(e)){let n=L.get(e),r=L.get(t);I.bindFramebuffer(F.READ_FRAMEBUFFER,se),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,ce);for(let e=0;e<c;e++)w?F.framebufferTextureLayer(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):F.framebufferTexture2D(F.READ_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,n.__webglTexture,i),T?F.framebufferTextureLayer(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):F.framebufferTexture2D(F.DRAW_FRAMEBUFFER,F.COLOR_ATTACHMENT0,F.TEXTURE_2D,r.__webglTexture,a),i===0?T?F.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):F.copyTexSubImage2D(v,a,f,p,l,u,o,s):F.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,F.COLOR_BUFFER_BIT,F.NEAREST);I.bindFramebuffer(F.READ_FRAMEBUFFER,null),I.bindFramebuffer(F.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?F.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?F.compressedTexSubImage3D(v,a,f,p,m,h.width,h.height,c,g,h.data):F.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?F.texSubImage2D(F.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?F.compressedTexSubImage2D(F.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):F.texSubImage2D(F.TEXTURE_2D,a,f,p,o,s,g,_,h);I.pixelStorei(F.UNPACK_ROW_LENGTH,y),I.pixelStorei(F.UNPACK_IMAGE_HEIGHT,b),I.pixelStorei(F.UNPACK_SKIP_PIXELS,x),I.pixelStorei(F.UNPACK_SKIP_ROWS,S),I.pixelStorei(F.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&F.generateMipmap(v),I.unbindTexture()},this.initRenderTarget=function(e){L.get(e).__webglFramebuffer===void 0&&R.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?R.setTextureCube(e,0):e.isData3DTexture?R.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?R.setTexture2DArray(e,0):R.setTexture2D(e,0),I.unbindTexture()},this.resetState=function(){le=0,ue=0,de=null,I.reset(),V.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return bt}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=yn._getDrawingBufferColorSpace(e),t.unpackColorSpace=yn._getUnpackColorSpace()}},gy=.16,_y=.1,vy=.17,yy=.68,by={soft:{label:`Soft`,band:0xe0342b,dry:1.045,wet:.7,optimum:90,window:58,start:86,heating:1.12,wear:1.9,dryWear:1},medium:{label:`Medium`,band:0xe8c420,dry:1,wet:.74,optimum:92,window:60,start:78,heating:1,wear:1,dryWear:1},wet:{label:`Wet`,band:2060256,dry:.87,wet:1.02,optimum:52,window:60,start:54,heating:1,wear:.75,dryWear:3.4}},xy=[`soft`,`medium`,`wet`];function Sy(e,t){let n=by[e];return H.lerp(n.dry,n.wet,H.smoothstep(t,.05,.6))}function Cy(e,t){let n=by[e],r=Math.min(1,Math.abs(t-n.optimum)/n.window);return 1-gy*r*r*(3-2*r)}function wy(e){return 1-_y*e-vy*H.smoothstep(e,yy,1)}function Ty(e,t){return e*(1-.8*t)}function Ey(e,t,n=1/0){return Ty(e,t)>.27?`wet`:n<=11/by.soft.wear?`soft`:`medium`}var e2=9;function t2(e){let t=Math.abs(e);return t<=e2?e:Math.sign(e)*(e2+6*(1-Math.exp(-(t-e2)/60)))}function n2(e){let t=Math.min(1,Math.max(0,(Math.abs(e)-12)/130));return t*(2-t)}var r2=`
  float treadHash(vec2 c) { return fract(sin(dot(c, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 treadWear(vec3 p, float blur) {
    float turn = atan(p.y, p.z) / 6.2831853 + 0.5;
    float radius = length(p.yz);
    float tread = smoothstep(0.345, 0.356, radius);
    float pixel = fwidth(p.x) + fwidth(radius) + 1e-5;
    // Metres along the tread to the nearest line; speed smears the line out and makes it fainter.
    float away = abs(fract(turn * 6.0) - 0.5) * 0.377;
    float width = mix(0.005, 0.024, blur) + pixel;
    float line = (1.0 - smoothstep(0.3 * width, width, away)) * mix(0.75, 0.42, blur) * (1.0 - smoothstep(0.012, 0.05, pixel));
    // Grain finer than a millimetre or two, gone as soon as it would shimmer.
    float grain = (treadHash(floor(vec2(turn * 900.0, p.x * 400.0))) - 0.5) * (1.0 - blur) * (1.0 - smoothstep(0.0008, 0.003, pixel));
    // Moulded marks on the sidewall: plain blocks, no lettering.
    float ring = smoothstep(0.318, 0.321, radius) * (1.0 - smoothstep(0.330, 0.333, radius));
    float blocks = step(0.5, fract(turn * 36.0)) * step(0.62, fract(turn * 3.0));
    float side = ring * mix(blocks, 0.2, blur) * 0.8;
    return vec2(mix(side, 0.12 + line + 0.25 * grain, tread), tread * (0.35 + 0.5 * line));
  }
  vec3 treadColour(vec3 base, float light) { return base + vec3(0.056, 0.055, 0.053) * max(light, 0.0); }`,i2={y:.33,z:-2.325};function a2(e){return e<.5?1:.05*Math.exp(-(e-.5)*30)}var o2=`
  vec3 lampColour(vec2 p, float level, float pixel) {
    // p runs from -1 to 1 over the lens; four columns and six rows of LEDs.
    vec2 cell = fract((p * 0.5 + 0.5) * vec2(4.0, 6.0)) - 0.5;
    float led = 1.0 - smoothstep(0.1, 0.42, length(cell));
    // Too far away to tell the LEDs apart: the same light, evenly spread.
    float shown = mix(led, 0.3, smoothstep(0.05, 0.3, pixel));
    float core = shown * shown;
    vec3 off = vec3(0.075, 0.003, 0.003) * (0.45 + 0.75 * shown);
    return off + level * (vec3(1.5, 0.018, 0.012) + vec3(7.0, 0.1, 0.05) * shown + vec3(4.0, 1.9, 1.3) * core * core);
  }`,s2=class{mesh;place;aim;capacity;count=0;constructor(e){this.capacity=e;let t=new Tm;t.setAttribute(`position`,new J([-1,-1,0,1,-1,0,-1,1,0,1,1,0,-1,-1,1,1,-1,1,-1,1,1,1,1,1],3)),t.setIndex([0,1,2,1,3,2,4,5,6,5,7,6]),this.place=new fc(new Float32Array(e*4),4).setUsage(yt),this.aim=new fc(new Float32Array(e*3),3).setUsage(yt),t.setAttribute(`iPlace`,this.place),t.setAttribute(`iAim`,this.aim),t.instanceCount=0,this.mesh=new Y(t,new vf({uniforms:{uHaze:{value:0},uWet:{value:0}},transparent:!0,depthWrite:!1,blending:2,side:2,toneMapped:!0,vertexShader:`
        attribute vec4 iPlace;   // position of the lamp, w level
        attribute vec3 iAim;     // the way the car faces
        uniform float uHaze, uWet;
        varying vec3 vQuad;
        varying float vLevel;
        void main() {
          vQuad = position;
          vec3 toCam = cameraPosition - iPlace.xyz;
          float d = length(toCam);
          toCam /= d;
          // The lens throws its light backwards.
          float facing = smoothstep(0.02, 0.75, dot(toCam, -iAim));
          vec4 at;
          if (position.z < 0.5) {
            vLevel = iPlace.w * facing;
            float size = 0.2 + 0.24 * uHaze + d * 0.0045;
            vec4 view = viewMatrix * vec4(iPlace.xyz + toCam * 0.06, 1.0);
            view.xy += position.xy * size;
            at = view;
          } else {
            vLevel = iPlace.w * mix(0.03, 0.12, uWet);
            vec3 side = normalize(cross(vec3(0.0, 1.0, 0.0), iAim));
            vec3 p = iPlace.xyz - vec3(0.0, 0.3, 0.0) - iAim * mix(0.55 + position.y * 0.7, 1.7 + position.y * 2.2, uWet) + side * position.x * mix(0.65, 0.42, uWet);
            at = viewMatrix * vec4(p, 1.0);
          }
          gl_Position = projectionMatrix * at;
        }`,fragmentShader:`
        uniform float uHaze;
        varying vec3 vQuad;
        varying float vLevel;
        void main() {
          float r = length(vQuad.xy);
          float fade = 1.0 - smoothstep(0.55, 1.0, r);
          vec3 c;
          if (vQuad.z < 0.5) {
            float halo = exp(-r * r * 18.0) * 0.9 + exp(-r * 4.2) * (0.3 + 0.35 * uHaze);
            c = vec3(1.0, 0.035, 0.02) * halo * 1.5 + vec3(0.9, 0.35, 0.22) * exp(-r * r * 90.0);
          } else {
            c = vec3(1.0, 0.03, 0.015) * exp(-r * r * 4.0);
          }
          gl_FragColor = vec4(c * vLevel * fade, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`})),this.mesh.name=`TailLights`,this.mesh.frustumCulled=!1,this.mesh.renderOrder=45}begin(){this.count=0}add(e,t){if(t<.02||this.count>=this.capacity)return;let n=e.elements,{y:r,z:i}=i2;this.place.setXYZW(this.count,n[12]+n[4]*r+n[8]*i,n[13]+n[5]*r+n[9]*i,n[14]+n[6]*r+n[10]*i,t),this.aim.setXYZ(this.count,n[8],n[9],n[10]),this.count++}end(e,t){this.mesh.visible=this.count>0,this.mesh.geometry.instanceCount=this.count,this.place.needsUpdate=this.aim.needsUpdate=!0,this.mesh.material.uniforms.uHaze.value=e,this.mesh.material.uniforms.uWet.value=t}};function c2(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new go;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=l2(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=l2(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function l2(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;let c=s.isInterleavedBufferAttribute?g:s.gpuType;if(i===-1&&(i=c),i!==c)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new Ea(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}new Int32Array(new Float64Array(1).buffer);function u2(e,t){if(t===0)return console.warn(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles.`),e;if(t===2||t===1){let n=e.getIndex();if(n===null){let t=[],r=e.getAttribute(`position`);if(r!==void 0){for(let e=0;e<r.count;e++)t.push(e);e.setIndex(t),n=e.getIndex()}else return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible.`),e}let r=n.count-2,i=[];if(t===2)for(let e=1;e<=r;e++)i.push(n.getX(0)),i.push(n.getX(e)),i.push(n.getX(e+1));else for(let e=0;e<r;e++)e%2==0?(i.push(n.getX(e)),i.push(n.getX(e+1)),i.push(n.getX(e+2))):(i.push(n.getX(e+2)),i.push(n.getX(e+1)),i.push(n.getX(e)));return i.length/3!==r&&console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.`),e.setIndex(i),e.clearGroups(),e}return console.error(`THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:`,t),e}var d2=20260,f2=.5*(Math.sqrt(3)-1),p2=(3-Math.sqrt(3))/6,m2=1/3,h2=1/6,g2=new Int8Array([1,1,0,-1,1,0,1,-1,0,-1,-1,0,1,0,1,-1,0,1,1,0,-1,-1,0,-1,0,1,1,0,-1,1,0,1,-1,0,-1,-1]),_2=e=>e*e*(3-2*e),v2=(e,t,n)=>e+(t-e)*n,y2=class{perm=new Uint8Array(512);values=new Float32Array(256);constructor(e){let t=e>>>0,n=()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296};for(let e=0;e<256;e++)this.perm[e]=e,this.values[e]=n();for(let e=255;e>0;e--){let t=Math.floor(n()*(e+1)),r=this.perm[e];this.perm[e]=this.perm[t],this.perm[t]=r}this.perm.copyWithin(256,0,256)}hash(e){return this.values[this.perm[(e&255)+this.perm[e>>8&255]]]}corner2(e,t){return this.values[this.perm[(e&255)+this.perm[t&255]]]}value2(e,t){let n=Math.floor(e),r=Math.floor(t),i=_2(e-n),a=_2(t-r);return v2(v2(this.corner2(n,r),this.corner2(n+1,r),i),v2(this.corner2(n,r+1),this.corner2(n+1,r+1),i),a)}tile2(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=_2(e-r),o=_2(t-i),s=(r%n+n)%n,c=(i%n+n)%n,l=(s+1)%n,u=(c+1)%n;return v2(v2(this.corner2(s,c),this.corner2(l,c),a),v2(this.corner2(s,u),this.corner2(l,u),a),o)}corner3(e,t,n){return this.values[this.perm[(e&255)+this.perm[(t&255)+this.perm[n&255]]]]}value3(e,t,n){let r=Math.floor(e),i=Math.floor(t),a=Math.floor(n),o=_2(e-r),s=_2(t-i);return v2(v2(v2(this.corner3(r,i,a),this.corner3(r+1,i,a),o),v2(this.corner3(r,i+1,a),this.corner3(r+1,i+1,a),o),s),v2(v2(this.corner3(r,i,a+1),this.corner3(r+1,i,a+1),o),v2(this.corner3(r,i+1,a+1),this.corner3(r+1,i+1,a+1),o),s),_2(n-a))}kernel2(e,t,n){let r=.5-t*t-n*n;if(r<=0)return 0;let i=e%12*3;return r*r*r*r*(g2[i]*t+g2[i+1]*n)}simplex2(e,t){let n=(e+t)*f2,r=Math.floor(e+n),i=Math.floor(t+n),a=(r+i)*p2,o=e-r+a,s=t-i+a,c=+(o>s),l=1-c,u=r&255,d=i&255,f=this.perm;return 70*(this.kernel2(f[u+f[d]],o,s)+this.kernel2(f[u+c+f[d+l]],o-c+p2,s-l+p2)+this.kernel2(f[u+1+f[d+1]],o-1+2*p2,s-1+2*p2))}kernel3(e,t,n,r){let i=.6-t*t-n*n-r*r;if(i<=0)return 0;let a=e%12*3;return i*i*i*i*(g2[a]*t+g2[a+1]*n+g2[a+2]*r)}simplex3(e,t,n){let r=(e+t+n)*m2,i=Math.floor(e+r),a=Math.floor(t+r),o=Math.floor(n+r),s=(i+a+o)*h2,c=e-i+s,l=t-a+s,u=n-o+s,d=+(c>=l),f=+(c>=u),p=+(l>=u),m=d&f,h=1-d&p,g=1-f&1-p,_=d|f,v=1-d|p,y=1-f|1-p,b=i&255,x=a&255,S=o&255,C=this.perm;return 32*(this.kernel3(C[b+C[x+C[S]]],c,l,u)+this.kernel3(C[b+m+C[x+h+C[S+g]]],c-m+h2,l-h+h2,u-g+h2)+this.kernel3(C[b+_+C[x+v+C[S+y]]],c-_+2*h2,l-v+2*h2,u-y+2*h2)+this.kernel3(C[b+1+C[x+1+C[S+1]]],c-1+3*h2,l-1+3*h2,u-1+3*h2))}fbm2(e,t,n){let r=0,i=.5,a=0;for(let o=0;o<n;o++)r+=i*this.simplex2(e,t),a+=i,i*=.5,e=e*2+17.3,t=t*2-9.1;return r/a}fbm3(e,t,n,r){let i=0,a=.5,o=0;for(let s=0;s<r;s++)i+=a*this.simplex3(e,t,n),o+=a,a*=.5,e=e*2+17.3,t=t*2-9.1,n=n*2+4.7;return i/o}},b2=new y2(d2),x2=[4,1],S2=[2,2];function C2(e,t,n){let{width:r,height:i}=e,a=t.getImageData(0,0,r,i).data,o=0,c=0,u=0,d=0;for(let e=0;e<a.length;e+=4)a[e+3]<200||(o+=a[e],c+=a[e+1],u+=a[e+2],d++);for(let e=0;e<a.length;e+=4)a[e+3]>40||(a[e]=o/d,a[e+1]=c/d,a[e+2]=u/d);let f=new cc(new Uint8Array(a.buffer),r,i,T);return f.colorSpace=mt,f.flipY=!0,f.generateMipmaps=!0,f.minFilter=l,f.magFilter=s,f.anisotropy=n,f.needsUpdate=!0,f}function w2(e,t,n,r,i,a,o,s){let c=i*(.1+.14*t()),l=i*(.16+.24*t()),u=Math.max(4,Math.round(i/9));for(let d=1;d<=u;d++){let f=d/u,p=n+a*i*f,m=r-c*Math.sin(f*Math.PI*.7)+l*f*f,h=(10+15*t())*(1.1-.55*f),g=s*(.42+.75*f)*(.75+.5*t());e.strokeStyle=`hsl(${o+16*(t()-.5)} ${24+12*t()}% ${g}%)`,e.lineWidth=1.3+2*t(),e.beginPath();for(let n=0;n<3;n++){let n=a*(.15+.75*t());e.moveTo(p+5*(t()-.5),m-2),e.lineTo(p+n*h,m+h*(.35+.65*t()))}e.moveTo(p-a*6,m+1),e.lineTo(p+a*7,m-4-4*t()),e.stroke()}}function T2(e,t,n,r,i,a,o,s,c){let l=Math.round(i*i/(c*c)*1.25);for(let u=0;u<l;u++){let d=t()*Math.PI*2,f=Math.sqrt(t()),p=Math.cos(d)*f,m=H.lerp(Math.sin(d)*f,.7-u/l*1.7,.35),h=s*(.5+.62*H.clamp(.5-m*.55,0,1))*(.72+.56*t());e.fillStyle=`hsl(${a+18*(t()-.5)} ${o+10*(t()-.5)}% ${h}%)`,e.beginPath(),e.ellipse(n+p*i,r+m*i*.72,c*(.5+.7*t()),c*(.32+.4*t()),t()*3.14,0,6.3),e.fill()}}function E2(e){let[t,n]=r6.canvas(512*x2[0],1024);return n.lineCap=`round`,[{width:.42,step:17,hue:128,light:25,bare:.05,ragged:.08},{width:.29,step:15,hue:140,light:23,bare:.04,ragged:.12},{width:.38,step:25,hue:112,light:27,bare:.15,ragged:.35},{width:.34,step:20,hue:102,light:28,bare:.24,ragged:.18}].forEach((e,t)=>{n.save(),n.beginPath(),n.rect(t*512+6,0,500,1024),n.clip(),function(e,t,n,r,i,a){let o=e.createLinearGradient(n-9,0,n+9,0);o.addColorStop(0,`#2a211a`),o.addColorStop(.7,`#57483a`),o.addColorStop(1,`#3a2e24`),e.fillStyle=o,e.beginPath(),e.moveTo(n-9,i),e.lineTo(n-1.5,26),e.lineTo(n+1.5,26),e.lineTo(n+9,i),e.fill();let s=i*(1-a.bare);for(let o=s;o>26;o-=a.step*(.55+o/i*.45)){let i=(o-20)/(s-20),c=r*a.width*i**.82+5,l=t()<a.ragged?.55:1,u=5+Math.round(5*i);for(let r=0;r<u;r++){let s=r/u,d=c*l*(.35+.65*t())*(1-.35*s*t());w2(e,t,n,o+10*(t()-.5),d,r%2==0?1:-1,a.hue,a.light*(.62+.5*s)*(1.12-.22*i))}}e.strokeStyle=`hsl(${a.hue} 26% ${a.light}%)`,e.lineWidth=3,e.beginPath(),e.moveTo(n,40),e.lineTo(n,10),e.stroke()}(n,a6(5+t*13),(t+.5)*512,512,1024,e),n.restore()}),C2(t,n,e)}function e4(e){let[t,n]=r6.canvas(1024,1024);return[{hue:98,sat:30,light:31,bark:`#5a5048`,rx:.33,ry:.27,tufts:74,leaf:6},{hue:86,sat:30,light:36,bark:`#8a857a`,rx:.24,ry:.29,tufts:46,leaf:5},{hue:104,sat:26,light:28,bark:`#4b4036`,rx:.36,ry:.25,tufts:80,leaf:6},{hue:92,sat:32,light:33,bark:`#6b6357`,rx:.28,ry:.28,tufts:56,leaf:5.5}].forEach((e,t)=>{let r=t%2*512,i=Math.floor(t/2)*512;n.save(),n.beginPath(),n.rect(r+5,i+5,502,507),n.clip(),function(e,t,n,r,i,a){let o=r-i*.63;e.strokeStyle=a.bark,e.lineCap=`round`;let s=(n,r,i,a,o)=>{let c=n+Math.sin(i)*a,l=r-Math.cos(i)*a;if(e.lineWidth=o,e.beginPath(),e.moveTo(n,r),e.quadraticCurveTo(n+Math.sin(i)*a*.3,r-a*.6,c,l),e.stroke(),!(o<2.4))for(let e=0;e<3;e++)s(c,l,i+(e-1)*.55+(t()-.5)*.4,a*.7,o*.6)};s(n,r,(t()-.5)*.1,i*.28,i*.034);let c=Array.from({length:a.tufts},()=>{let e=t()*Math.PI*2,n=(.2+.8*Math.sqrt(t()))*(1+.16*Math.sin(e*3+a.hue)+.12*Math.sin(e*7+a.light));return{x:Math.cos(e)*n,y:Math.sin(e)*n,s:.09+.09*t()}}).sort((e,t)=>t.y-e.y);for(let r of c){let s=.62+.42*H.clamp(.5-r.y*.6,0,1);T2(e,t,n+r.x*i*a.rx,o+r.y*i*a.ry,i*r.s,a.hue,a.sat,a.light*s,a.leaf)}}(n,a6(9+t*7),r+256,i+512,512,e),n.restore()}),C2(t,n,e)}function t4(e){let t=new Map,n=new Map,r=e.clone();return n4(e,r,function(e,r){t.set(r,e),n.set(e,r)}),r.traverse(function(e){if(!e.isSkinnedMesh)return;let r=t.get(e),i=r.skeleton.bones;e.skeleton=r.skeleton.clone(),e.bindMatrix.copy(r.bindMatrix),e.skeleton.bones=i.map(function(e){return n.get(e)}),e.bind(e.skeleton,e.bindMatrix)}),r}function n4(e,t,n){n(e,t);for(let r=0;r<e.children.length;r++)n4(e.children[r],t.children[r],n)}var r4=class extends Cp{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(e){return new u4(e)}),this.register(function(e){return new d4(e)}),this.register(function(e){return new f4(e)}),this.register(function(e){return new x4(e)}),this.register(function(e){return new S4(e)}),this.register(function(e){return new C4(e)}),this.register(function(e){return new m4(e)}),this.register(function(e){return new h4(e)}),this.register(function(e){return new g4(e)}),this.register(function(e){return new _4(e)}),this.register(function(e){return new l4(e)}),this.register(function(e){return new v4(e)}),this.register(function(e){return new p4(e)}),this.register(function(e){return new b4(e)}),this.register(function(e){return new y4(e)}),this.register(function(e){return new s4(e)}),this.register(function(e){return new w4(e,o4.EXT_MESHOPT_COMPRESSION)}),this.register(function(e){return new w4(e,o4.KHR_MESHOPT_COMPRESSION)}),this.register(function(e){return new T4(e)})}load(e,t,n,r){let i=this,a;if(this.resourcePath!==``)a=this.resourcePath;else if(this.path!==``){let t=wm.extractUrlBase(e);a=wm.resolveURL(t,this.path)}else a=wm.extractUrlBase(e);this.manager.itemStart(e);let o=function(t){r?r(t):console.error(t),i.manager.itemError(e),i.manager.itemEnd(e)},s=new Ep(this.manager);s.setPriority(this.priority),s.setCache(this.cache),s.setPath(this.path),s.setResponseType(`arraybuffer`),s.setRequestHeader(this.requestHeader),s.setWithCredentials(this.withCredentials),s.load(e,function(n){try{i.parse(n,a,function(n){t(n),i.manager.itemEnd(e)},o)}catch(e){o(e)}},n,o)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,r){let i,a={},o={},s=new TextDecoder;if(typeof e==`string`)i=JSON.parse(e);else if(e instanceof ArrayBuffer){if(s.decode(new Uint8Array(e,0,4))===E4){try{a[o4.KHR_BINARY_GLTF]=new n3(e)}catch(e){r&&r(e);return}i=JSON.parse(a[o4.KHR_BINARY_GLTF].content)}else i=JSON.parse(s.decode(e))}else i=e;if(i.asset===void 0||i.asset.version[0]<2){r&&r(Error(`THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported.`));return}let c=new E3(i,{path:t||this.resourcePath||``,crossOrigin:this.crossOrigin,priority:this.priority,cache:this.cache,withCredentials:this.withCredentials,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});c.fileLoader.setRequestHeader(this.requestHeader);for(let e=0;e<this.pluginCallbacks.length;e++){let t=this.pluginCallbacks[e](c);t.name||console.error(`THREE.GLTFLoader: Invalid plugin found: missing name`),o[t.name]=t,a[t.name]=!0}if(i.extensionsUsed)for(let e=0;e<i.extensionsUsed.length;++e){let t=i.extensionsUsed[e],n=i.extensionsRequired||[];switch(t){case o4.KHR_MATERIALS_UNLIT:a[t]=new c4;break;case o4.KHR_DRACO_MESH_COMPRESSION:a[t]=new r3(i,this.dracoLoader);break;case o4.KHR_TEXTURE_TRANSFORM:a[t]=new i3;break;case o4.KHR_MESH_QUANTIZATION:a[t]=new a3;break;default:n.indexOf(t)>=0&&o[t]===void 0&&console.warn(`THREE.GLTFLoader: Unknown extension "`+t+`".`)}}c.setExtensions(a),c.setPlugins(o),c.parse(n,r)}parseAsync(e,t){let n=this;return new Promise(function(r,i){n.parse(e,t,r,i)})}};function i4(){let e={};return{get:function(t){return e[t]},add:function(t,n){e[t]=n},remove:function(t){delete e[t]},removeAll:function(){e={}}}}function a4(e,t,n){let r=e.json.materials[t];return r.extensions&&r.extensions[n]?r.extensions[n]:null}var o4={KHR_BINARY_GLTF:`KHR_binary_glTF`,KHR_DRACO_MESH_COMPRESSION:`KHR_draco_mesh_compression`,KHR_LIGHTS_PUNCTUAL:`KHR_lights_punctual`,KHR_MATERIALS_CLEARCOAT:`KHR_materials_clearcoat`,KHR_MATERIALS_DIFFUSE_ROUGHNESS:`KHR_materials_diffuse_roughness`,KHR_MATERIALS_DISPERSION:`KHR_materials_dispersion`,KHR_MATERIALS_IOR:`KHR_materials_ior`,KHR_MATERIALS_SHEEN:`KHR_materials_sheen`,KHR_MATERIALS_SPECULAR:`KHR_materials_specular`,KHR_MATERIALS_TRANSMISSION:`KHR_materials_transmission`,KHR_MATERIALS_IRIDESCENCE:`KHR_materials_iridescence`,KHR_MATERIALS_ANISOTROPY:`KHR_materials_anisotropy`,KHR_MATERIALS_UNLIT:`KHR_materials_unlit`,KHR_MATERIALS_VOLUME:`KHR_materials_volume`,KHR_TEXTURE_BASISU:`KHR_texture_basisu`,KHR_TEXTURE_TRANSFORM:`KHR_texture_transform`,KHR_MESH_QUANTIZATION:`KHR_mesh_quantization`,KHR_MATERIALS_EMISSIVE_STRENGTH:`KHR_materials_emissive_strength`,EXT_MATERIALS_BUMP:`EXT_materials_bump`,EXT_TEXTURE_WEBP:`EXT_texture_webp`,EXT_TEXTURE_AVIF:`EXT_texture_avif`,EXT_MESHOPT_COMPRESSION:`EXT_meshopt_compression`,KHR_MESHOPT_COMPRESSION:`KHR_meshopt_compression`,EXT_MESH_GPU_INSTANCING:`EXT_mesh_gpu_instancing`},s4=class{constructor(e){this.parser=e,this.name=o4.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){let e=this.parser,t=this.parser.json.nodes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n];r.extensions&&r.extensions[this.name]&&r.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,r.extensions[this.name].light)}}_loadLight(e){let t=this.parser,n=`light:`+e,r=t.cache.get(n);if(r)return r;let i=t.json,a=((i.extensions&&i.extensions[this.name]||{}).lights||[])[e],o,s=new q(0xffffff);a.color!==void 0&&s.setRGB(a.color[0],a.color[1],a.color[2],R);let c=a.range===void 0?0:a.range;switch(a.type){case`directional`:(o=new Cm(s)).target.position.set(0,0,-1),o.add(o.target);break;case`point`:o=new bm(s),o.distance=c;break;case`spot`:o=new vm(s),o.distance=c,a.spot=a.spot||{},a.spot.innerConeAngle=a.spot.innerConeAngle===void 0?0:a.spot.innerConeAngle,a.spot.outerConeAngle=a.spot.outerConeAngle===void 0?Math.PI/4:a.spot.outerConeAngle,o.angle=a.spot.outerConeAngle,o.penumbra=1-a.spot.innerConeAngle/a.spot.outerConeAngle,o.target.position.set(0,0,-1),o.add(o.target);break;default:throw Error(`THREE.GLTFLoader: Unexpected light type: `+a.type)}return o.position.set(0,0,0),b3(o,a),a.intensity!==void 0&&(o.intensity=a.intensity),o.name=t.createUniqueName(a.name||`light_`+e),r=Promise.resolve(o),t.cache.add(n,r),r}getDependency(e,t){if(e===`light`)return this._loadLight(t)}createNodeAttachment(e){let t=this,n=this.parser,r=n.json.nodes[e],i=(r.extensions&&r.extensions[this.name]||{}).light;return i===void 0?null:this._loadLight(i).then(function(e){return n._getNodeRef(t.cache,i,e)})}},c4=class{constructor(){this.name=o4.KHR_MATERIALS_UNLIT}getMaterialType(){return as}extendParams(e,t,n){let r=[];e.color=new q(1,1,1),e.opacity=1;let i=t.pbrMetallicRoughness;if(i){if(Array.isArray(i.baseColorFactor)){let t=i.baseColorFactor;e.color.setRGB(t[0],t[1],t[2],R),e.opacity=t[3]}i.baseColorTexture!==void 0&&r.push(n.assignTexture(e,`map`,i.baseColorTexture,mt))}return Promise.all(r)}},l4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}},u4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatMap`,n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`clearcoatRoughnessMap`,n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(r.push(this.parser.assignTexture(t,`clearcoatNormalMap`,n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){let e=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new U(e,e)}return Promise.all(r)}},d4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_DIFFUSE_ROUGHNESS}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.diffuseRoughness=n.diffuseRoughnessFactor===void 0?0:n.diffuseRoughnessFactor,n.diffuseRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`diffuseRoughnessMap`,n.diffuseRoughnessTexture)),Promise.all(r)}},f4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_DISPERSION}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion===void 0?0:n.dispersion),Promise.resolve()}},p4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceMap`,n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessMinimum=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessMaximum=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`iridescenceThicknessMap`,n.iridescenceThicknessTexture)),Promise.all(r)}},m4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_SHEEN}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];if(t.sheenColor=new q(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){let e=n.sheenColorFactor;t.sheenColor.setRGB(e[0],e[1],e[2],R)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenColorMap`,n.sheenColorTexture,mt)),n.sheenRoughnessTexture!==void 0&&r.push(this.parser.assignTexture(t,`sheenRoughnessMap`,n.sheenRoughnessTexture)),Promise.all(r)}},h4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&r.push(this.parser.assignTexture(t,`transmissionMap`,n.transmissionTexture)),Promise.all(r)}},g4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_VOLUME}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.thickness=n.thicknessFactor===void 0?0:n.thicknessFactor,n.thicknessTexture!==void 0&&r.push(this.parser.assignTexture(t,`thicknessMap`,n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;let i=n.attenuationColor||[1,1,1];return t.attenuationColor=new q().setRGB(i[0],i[1],i[2],R),Promise.all(r)}},_4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_IOR}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);return n===null||(t.ior=n.ior===void 0?1.5:n.ior,t.ior===0&&(t.ior=1e3)),Promise.resolve()}},v4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_SPECULAR}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];t.specularIntensity=n.specularFactor===void 0?1:n.specularFactor,n.specularTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularIntensityMap`,n.specularTexture));let i=n.specularColorFactor||[1,1,1];return t.specularColor=new q().setRGB(i[0],i[1],i[2],R),n.specularColorTexture!==void 0&&r.push(this.parser.assignTexture(t,`specularColorMap`,n.specularColorTexture,mt)),Promise.all(r)}},y4=class{constructor(e){this.parser=e,this.name=o4.EXT_MATERIALS_BUMP}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return t.bumpScale=n.bumpFactor===void 0?1:n.bumpFactor,n.bumpTexture!==void 0&&r.push(this.parser.assignTexture(t,`bumpMap`,n.bumpTexture)),Promise.all(r)}},b4=class{constructor(e){this.parser=e,this.name=o4.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return a4(this.parser,e,this.name)===null?null:bf}extendMaterialParams(e,t){let n=a4(this.parser,e,this.name);if(n===null)return Promise.resolve();let r=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&r.push(this.parser.assignTexture(t,`anisotropyMap`,n.anisotropyTexture)),Promise.all(r)}},x4=class{constructor(e){this.parser=e,this.name=o4.KHR_TEXTURE_BASISU}loadTexture(e){let t=this.parser,n=t.json,r=n.textures[e];if(!r.extensions||!r.extensions[this.name])return null;let i=r.extensions[this.name],a=t.options.ktx2Loader;if(!a){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures`);return null}return t.loadTextureImage(e,i.source,a)}},S4=class{constructor(e){this.parser=e,this.name=o4.EXT_TEXTURE_WEBP}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},C4=class{constructor(e){this.parser=e,this.name=o4.EXT_TEXTURE_AVIF}loadTexture(e){let t=this.name,n=this.parser,r=n.json,i=r.textures[e];if(!i.extensions||!i.extensions[t])return null;let a=i.extensions[t],o=r.images[a.source],s=n.textureLoader;if(o.uri){let e=n.options.manager.getHandler(o.uri);e!==null&&(s=e)}return n.loadTextureImage(e,a.source,s)}},w4=class{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){let t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){let e=n.extensions[this.name],r=this.parser.getDependency(`buffer`,e.buffer),i=this.parser.options.meshoptDecoder;if(!i||!i.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw Error(`THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files`);return null}return r.then(function(t){let n=e.byteOffset||0,r=e.byteLength||0,a=e.count,o=e.byteStride,s=new Uint8Array(t,n,r);return i.decodeGltfBufferAsync?i.decodeGltfBufferAsync(a,o,s,e.mode,e.filter).then(function(e){return e.buffer}):i.ready.then(function(){let t=new ArrayBuffer(a*o);return i.decodeGltfBuffer(new Uint8Array(t),a,o,s,e.mode,e.filter),t})})}return null}},T4=class{constructor(e){this.name=o4.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){let t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;let r=t.meshes[n.mesh];for(let e of r.primitives)if(e.mode!==l3.TRIANGLES&&e.mode!==l3.TRIANGLE_STRIP&&e.mode!==l3.TRIANGLE_FAN&&e.mode!==void 0)return null;let i=n.extensions[this.name].attributes,a=[],o={};for(let e in i)a.push(this.parser.getDependency(`accessor`,i[e]).then(t=>(o[e]=t,o[e])));return a.length<1?null:(a.push(this.parser.createNodeMesh(e)),Promise.all(a).then(e=>{let t=e.pop(),n=t.isGroup?t.children:[t],r=e[0].count,i=[];for(let e of n){let t=new K,n=new W,a=new pn,s=new W(1,1,1),c=new bc(e.geometry,e.material,r);for(let e=0;e<r;e++)o.TRANSLATION&&n.fromBufferAttribute(o.TRANSLATION,e),o.ROTATION&&a.fromBufferAttribute(o.ROTATION,e),o.SCALE&&s.fromBufferAttribute(o.SCALE,e),c.setMatrixAt(e,t.compose(n,a,s));let l=null;for(let e in o)if(e===`_COLOR_0`){let t=o[e];c.instanceColor=new fc(t.array,t.itemSize,t.normalized)}else if(e!==`TRANSLATION`&&e!==`ROTATION`&&e!==`SCALE`){if(l===null){let e=c.geometry;l=new go,l.name=e.name;for(let t in e.attributes)l.setAttribute(t,e.attributes[t]);for(let t in e.morphAttributes)l.morphAttributes[t]=e.morphAttributes[t];e.index!==null&&l.setIndex(e.index),l.morphTargetsRelative=e.morphTargetsRelative;for(let t of e.groups)l.addGroup(t.start,t.count,t.materialIndex);e.boundingBox!==null&&(l.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(l.boundingSphere=e.boundingSphere.clone()),l.drawRange.start=e.drawRange.start,l.drawRange.count=e.drawRange.count,l.userData=Object.assign({},e.userData),c.geometry=l}let t=o[e];l.setAttribute(e,new fc(t.array,t.itemSize,t.normalized))}li.prototype.copy.call(c,e),this.parser.assignFinalMaterial(c),i.push(c)}return t.isGroup?(t.clear(),t.add(...i),t):i[0]}))}},E4=`glTF`,e3=12,t3={JSON:0x4e4f534a,BIN:5130562},n3=class{constructor(e){this.name=o4.KHR_BINARY_GLTF,this.content=null,this.body=null;let t=new DataView(e,0,e3),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==E4)throw Error(`THREE.GLTFLoader: Unsupported glTF-Binary header.`);if(this.header.version<2)throw Error(`THREE.GLTFLoader: Legacy binary file detected.`);let r=this.header.length-e3,i=new DataView(e,e3),a=0;for(;a<r;){let t=i.getUint32(a,!0);a+=4;let r=i.getUint32(a,!0);if(a+=4,r===t3.JSON){let r=new Uint8Array(e,e3+a,t);this.content=n.decode(r)}else if(r===t3.BIN){let n=e3+a;this.body=e.slice(n,n+t)}a+=t}if(this.content===null)throw Error(`THREE.GLTFLoader: JSON content not found.`)}},r3=class{constructor(e,t){if(!t)throw Error(`THREE.GLTFLoader: No DRACOLoader instance provided.`);this.name=o4.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){let n=this.json,r=this.dracoLoader,i=e.extensions[this.name].bufferView,a=e.extensions[this.name].attributes,o={},s={},c={};for(let e in a){let t=m3[e]||e.toLowerCase();o[t]=a[e]}for(let t in e.attributes){let r=m3[t]||t.toLowerCase();if(a[t]!==void 0){let i=n.accessors[e.attributes[t]];c[r]=u3[i.componentType].name,s[r]=i.normalized===!0}}return t.getDependency(`bufferView`,i).then(function(e){return new Promise(function(t,n){r.decodeDracoFile(e,function(e){for(let t in e.attributes){let n=e.attributes[t],r=s[t];r!==void 0&&(n.normalized=r)}t(e)},o,c,R,n)})})}},i3=class{constructor(){this.name=o4.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){if((t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0)return e;if(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),t.rotation!==void 0){let t=Math.cos(e.rotation),n=Math.sin(e.rotation);e.matrix.set(e.repeat.x*t,e.repeat.y*n,e.offset.x,-e.repeat.x*n,e.repeat.y*t,e.offset.y,0,0,1),e.matrixAutoUpdate=!1}return e.needsUpdate=!0,e}},a3=class{constructor(){this.name=o4.KHR_MESH_QUANTIZATION}},o3=class extends ep{constructor(e,t,n,r){super(e,t,n,r)}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r*3+r;for(let e=0;e!==r;e++)t[e]=n[i+e];return t}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=o*2,c=o*3,l=r-t,u=(n-t)/l,d=u*u,f=d*u,p=e*c,m=p-c,h=-2*f+3*d,g=f-d,_=1-h,v=g-d+u;for(let e=0;e!==o;e++){let t=a[m+e+o],n=a[m+e+s]*l,r=a[p+e+o],c=a[p+e]*l;i[e]=_*t+v*n+h*r+g*c}return i}},s3=new pn,c3=class extends o3{interpolate_(e,t,n,r){let i=super.interpolate_(e,t,n,r);return s3.fromArray(i).normalize().toArray(i),i}},l3={FLOAT:5126,FLOAT_MAT3:35675,FLOAT_MAT4:35676,FLOAT_VEC2:35664,FLOAT_VEC3:35665,FLOAT_VEC4:35666,LINEAR:9729,REPEAT:10497,SAMPLER_2D:35678,POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6,UNSIGNED_BYTE:5121,UNSIGNED_SHORT:5123},u3={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},d3={9728:i,9729:s,9984:a,9985:c,9986:o,9987:l},f3={33071:au,33648:gu,10497:iu},p3={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},m3={POSITION:`position`,NORMAL:`normal`,TANGENT:`tangent`,TEXCOORD_0:`uv`,TEXCOORD_1:`uv1`,TEXCOORD_2:`uv2`,TEXCOORD_3:`uv3`,COLOR_0:`color`,WEIGHTS_0:`skinWeight`,JOINTS_0:`skinIndex`},h3={scale:`scale`,translation:`position`,rotation:`quaternion`,weights:`morphTargetInfluences`},g3={CUBICSPLINE:void 0,LINEAR:ct,STEP:st},_3={OPAQUE:`OPAQUE`,MASK:`MASK`,BLEND:`BLEND`};function v3(e){return e.DefaultMaterial===void 0&&(e.DefaultMaterial=new Z({color:0xffffff,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:0})),e.DefaultMaterial}function y3(e,t,n){for(let r in n.extensions)e[r]===void 0&&(t.userData.gltfExtensions=t.userData.gltfExtensions||{},t.userData.gltfExtensions[r]=n.extensions[r])}function b3(e,t){t.extras!==void 0&&(typeof t.extras==`object`?Object.assign(e.userData,t.extras):console.warn(`THREE.GLTFLoader: Ignoring primitive type .extras, `+t.extras))}function x3(e,t){if(e.updateMorphTargets(),t.weights!==void 0)for(let n=0,r=t.weights.length;n<r;n++)e.morphTargetInfluences[n]=t.weights[n];if(t.extras&&Array.isArray(t.extras.targetNames)){let n=t.extras.targetNames;if(e.morphTargetInfluences.length===n.length){e.morphTargetDictionary={};for(let t=0,r=n.length;t<r;t++)e.morphTargetDictionary[n[t]]=t}else console.warn(`THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.`)}}function S3(e){let t,n=e.extensions&&e.extensions[o4.KHR_DRACO_MESH_COMPRESSION];if(t=n?`draco:`+n.bufferView+`:`+n.indices+`:`+C3(n.attributes):e.indices+`:`+C3(e.attributes)+`:`+e.mode,e.targets!==void 0)for(let n=0,r=e.targets.length;n<r;n++)t+=`:`+C3(e.targets[n]);return t}function C3(e){let t=``,n=Object.keys(e).sort();for(let r=0,i=n.length;r<i;r++)t+=n[r]+`:`+e[n[r]]+`;`;return t}function w3(e){switch(e){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw Error(`THREE.GLTFLoader: Unsupported normalized accessor component type.`)}}var T3=new K,E3=class{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new i4,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed=new Map;let n=!1,r=-1,i=!1,a=-1;if(typeof navigator<`u`&&navigator.userAgent!==void 0){let e=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(e)===!0;let t=e.match(/Version\/(\d+)/);r=n&&t?parseInt(t[1],10):-1,i=e.indexOf(`Firefox`)>-1,a=i?e.match(/Firefox\/([0-9]+)\./)[1]:-1}this.textureLoader=typeof createImageBitmap>`u`||n&&r<17||i&&a<98?new nm(this.options.manager):new th(this.options.manager),this.textureLoader.setPriority(this.options.priority),this.textureLoader.setCache(this.options.cache),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setWithCredentials(this.options.withCredentials),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Ep(this.options.manager),this.fileLoader.setPriority(this.options.priority),this.fileLoader.setCache(this.options.cache),this.fileLoader.setResponseType(`arraybuffer`),(this.options.withCredentials||this.options.crossOrigin===`use-credentials`)&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){let n=this,r=this.json,i=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(e){return e._markDefs&&e._markDefs()}),Promise.all(this._invokeAll(function(e){return e.beforeRoot&&e.beforeRoot()})).then(function(){return Promise.all([n.getDependencies(`scene`),n.getDependencies(`animation`),n.getDependencies(`camera`)])}).then(function(t){let a={scene:t[0][r.scene||0],scenes:t[0],animations:t[1],cameras:t[2],asset:r.asset,parser:n,userData:{}};return y3(i,a,r),b3(a,r),Promise.all(n._invokeAll(function(e){return e.afterRoot&&e.afterRoot(a)})).then(function(){for(let e of a.scenes)e.updateMatrixWorld();e(a)})}).catch(t)}_markDefs(){let e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let n=0,r=t.length;n<r;n++){let r=t[n].joints;for(let t=0,n=r.length;t<n;t++)e[r[t]].isBone=!0}for(let t=0,r=e.length;t<r;t++){let r=e[t];r.mesh!==void 0&&(this._addNodeRef(this.meshCache,r.mesh),r.skin!==void 0&&(n[r.mesh].isSkinnedMesh=!0)),r.camera!==void 0&&this._addNodeRef(this.cameraCache,r.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;let r=n.clone(),i=(e,t)=>{let n=this.associations.get(e);n!=null&&this.associations.set(t,n);for(let[n,r]of e.children.entries())i(r,t.children[n])};return i(n,r),r.name+=`_instance_`+e.uses[t]++,r}_invokeOne(e){let t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){let r=e(t[n]);if(r)return r}return null}_invokeAll(e){let t=Object.values(this.plugins);t.unshift(this);let n=[];for(let r=0;r<t.length;r++){let i=e(t[r]);i&&n.push(i)}return n}getDependency(e,t){let n=e+`:`+t,r=this.cache.get(n);if(!r){switch(e){case`scene`:r=this.loadScene(t);break;case`node`:r=this._invokeOne(function(e){return e.loadNode&&e.loadNode(t)});break;case`mesh`:r=this._invokeOne(function(e){return e.loadMesh&&e.loadMesh(t)});break;case`accessor`:r=this.loadAccessor(t);break;case`bufferView`:r=this._invokeOne(function(e){return e.loadBufferView&&e.loadBufferView(t)});break;case`buffer`:r=this.loadBuffer(t);break;case`material`:r=this._invokeOne(function(e){return e.loadMaterial&&e.loadMaterial(t)});break;case`texture`:r=this._invokeOne(function(e){return e.loadTexture&&e.loadTexture(t)});break;case`skin`:r=this.loadSkin(t);break;case`animation`:r=this._invokeOne(function(e){return e.loadAnimation&&e.loadAnimation(t)});break;case`camera`:r=this.loadCamera(t);break;default:if(!(r=this._invokeOne(function(n){return n!=this&&n.getDependency&&n.getDependency(e,t)})))throw Error(`Unknown type: `+e)}this.cache.add(n,r)}return r}getDependencies(e){let t=this.cache.get(e);if(!t){let n=this,r=this.json[e+(e===`mesh`?`es`:`s`)]||[];t=Promise.all(r.map(function(t,r){return n.getDependency(e,r)})),this.cache.add(e,t)}return t}loadBuffer(e){let t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!==`arraybuffer`)throw Error(`THREE.GLTFLoader: `+t.type+` buffer type is not supported.`);if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[o4.KHR_BINARY_GLTF].body);let r=this.options;return new Promise(function(e,i){n.load(wm.resolveURL(t.uri,r.path),e,void 0,function(){i(Error(`THREE.GLTFLoader: Failed to load buffer "`+t.uri+`".`))})})}loadBufferView(e){let t=this.json.bufferViews[e];return this.getDependency(`buffer`,t.buffer).then(function(e){let n=t.byteLength||0,r=t.byteOffset||0;return e.slice(r,r+n)})}loadAccessor(e){let t=this,n=this.json,r=this.json.accessors[e];if(r.bufferView===void 0&&r.sparse===void 0){let e=p3[r.type],t=u3[r.componentType],n=r.normalized===!0,i=new t(r.count*e);return Promise.resolve(new Ea(i,e,n))}let i=[];return r.bufferView===void 0?i.push(null):i.push(this.getDependency(`bufferView`,r.bufferView)),r.sparse!==void 0&&(i.push(this.getDependency(`bufferView`,r.sparse.indices.bufferView)),i.push(this.getDependency(`bufferView`,r.sparse.values.bufferView))),Promise.all(i).then(function(e){let i=e[0],a=p3[r.type],o=u3[r.componentType],s=o.BYTES_PER_ELEMENT,c=s*a,l=r.byteOffset||0,u=r.bufferView===void 0?void 0:n.bufferViews[r.bufferView].byteStride,d=r.normalized===!0,f,p;if(u&&u!==c){let e=Math.floor(l/u),n=`InterleavedBuffer:`+r.bufferView+`:`+r.componentType+`:`+e+`:`+r.count,c=t.cache.get(n);c||(f=new o(i,e*u,r.count*u/s),c=new _o(f,u/s),t.cache.add(n,c)),p=new bo(c,a,l%u/s,d)}else f=i===null?new o(r.count*a):new o(i,l,r.count*a),p=new Ea(f,a,d);if(r.sparse!==void 0){let t=p3.SCALAR,n=u3[r.sparse.indices.componentType],s=r.sparse.indices.byteOffset||0,c=r.sparse.values.byteOffset||0,l=new n(e[1],s,r.sparse.count*t),u=new o(e[2],c,r.sparse.count*a);i!==null&&(p=new Ea(p.array.slice(),p.itemSize,p.normalized)),p.normalized=!1;for(let e=0,t=l.length;e<t;e++){let t=l[e];if(p.setX(t,u[e*a]),a>=2&&p.setY(t,u[e*a+1]),a>=3&&p.setZ(t,u[e*a+2]),a>=4&&p.setW(t,u[e*a+3]),a>=5)throw Error(`THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.`)}p.normalized=d}return p})}loadTexture(e){let t=this.json,n=this.options,r=t.textures[e].source,i=t.images[r],a=this.textureLoader;if(i.uri){let e=n.manager.getHandler(i.uri);e!==null&&(a=e)}return this.loadTextureImage(e,r,a)}loadTextureImage(e,t,n){let r=this,i=this.json,a=i.textures[e],o=i.images[t],s=(o.uri||o.bufferView)+`:`+a.sampler;if(this.textureCache[s])return this.textureCache[s];let c=this.loadImageSource(t,n).then(function(t){t.flipY=!1,t.name=a.name||o.name||``,t.name===``&&typeof o.uri==`string`&&o.uri.startsWith(`data:image/`)===!1&&(t.name=o.uri);let n=(i.samplers||{})[a.sampler]||{};return t.magFilter=d3[n.magFilter]||1006,t.minFilter=d3[n.minFilter]||1008,t.wrapS=f3[n.wrapS]||1e3,t.wrapT=f3[n.wrapT]||1e3,t.generateMipmaps=!t.isCompressedTexture&&t.minFilter!==1003&&t.minFilter!==1006,r.associations.set(t,{textures:e}),t}).catch(function(){return null});return this.textureCache[s]=c,c}loadImageSource(e,t){let n=this,r=this.json,i=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(e=>e.clone());let a=r.images[e],o=self.URL||self.webkitURL,s=a.uri||``,c=!1,l;if(t.isKTX2Loader===!0&&a.bufferView!==void 0)l=n.getDependency(`bufferView`,a.bufferView).then(function(e){return new Promise(function(n,r){t.parse(e,n,r)})});else{if(a.bufferView!==void 0)s=n.getDependency(`bufferView`,a.bufferView).then(function(e){c=!0;let t=new Blob([e],{type:a.mimeType});return s=o.createObjectURL(t)});else if(a.uri===void 0)throw Error(`THREE.GLTFLoader: Image `+e+` is missing URI and bufferView`);l=Promise.resolve(s).then(function(e){return new Promise(function(n,r){let a=n;t.isImageBitmapLoader===!0&&(a=function(e){let t=new nr(e);t.needsUpdate=!0,n(t)}),t.load(wm.resolveURL(e,i.path),a,void 0,r)})})}let u=l.then(function(e){var t;return c===!0&&o.revokeObjectURL(s),b3(e,a),e.userData.mimeType=a.mimeType||((t=a.uri).search(/\.jpe?g($|\?)/i)>0||t.search(/^data\:image\/jpeg/)===0?`image/jpeg`:t.search(/\.webp($|\?)/i)>0||t.search(/^data\:image\/webp/)===0?`image/webp`:t.search(/\.ktx2($|\?)/i)>0||t.search(/^data\:image\/ktx2/)===0?`image/ktx2`:`image/png`),e}).catch(function(e){throw console.error(`THREE.GLTFLoader: Couldn't load texture`,s),e});return this.sourceCache[e]=u,u}assignTexture(e,t,n,r){let i=this;return this.getDependency(`texture`,n.index).then(function(a){if(!a)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(a=a.clone(),a.channel=n.texCoord),i.extensions[o4.KHR_TEXTURE_TRANSFORM]){let e=n.extensions===void 0?void 0:n.extensions[o4.KHR_TEXTURE_TRANSFORM];if(e){let t=i.associations.get(a);a=i.extensions[o4.KHR_TEXTURE_TRANSFORM].extendTexture(a,e),i.associations.set(a,t)}}return r!==void 0&&(a.colorSpace=r),e[t]=a,a})}assignFinalMaterial(e){let t=e.geometry,n=e.material,r=t.attributes.tangent===void 0,i=t.attributes.color!==void 0,a=t.attributes.normal===void 0;if(e.isPoints){let e=`PointsMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new ml,Eo.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,t.sizeAttenuation=!1,this.cache.add(e,t)),n=t}else if(e.isLine){let e=`LineBasicMaterial:`+n.uuid,t=this.cache.get(e);t||(t=new el,Eo.prototype.copy.call(t,n),t.color.copy(n.color),t.map=n.map,this.cache.add(e,t)),n=t}if(r||i||a){let e=`ClonedMaterial:`+n.uuid+`:`;r&&(e+=`derivative-tangents:`),i&&(e+=`vertex-colors:`),a&&(e+=`flat-shading:`);let t=this.cache.get(e);t||(t=n.clone(),i&&(t.vertexColors=!0),a&&(t.flatShading=!0),r&&(t.normalScale&&(t.normalScale.y*=-1),t.clearcoatNormalScale&&(t.clearcoatNormalScale.y*=-1)),this.cache.add(e,t),this.associations.set(t,this.associations.get(n))),n=t}e.material=n}getMaterialType(){return Z}loadMaterial(e){let t=this,n=this.json,r=this.extensions,i=n.materials[e],a,o={},s=i.extensions||{},c=[];if(s[o4.KHR_MATERIALS_UNLIT]){let e=r[o4.KHR_MATERIALS_UNLIT];a=e.getMaterialType(),c.push(e.extendParams(o,i,t))}else{let n=i.pbrMetallicRoughness||{};if(o.color=new q(1,1,1),o.opacity=1,Array.isArray(n.baseColorFactor)){let e=n.baseColorFactor;o.color.setRGB(e[0],e[1],e[2],R),o.opacity=e[3]}n.baseColorTexture!==void 0&&c.push(t.assignTexture(o,`map`,n.baseColorTexture,mt)),o.metalness=n.metallicFactor===void 0?1:n.metallicFactor,o.roughness=n.roughnessFactor===void 0?1:n.roughnessFactor,n.metallicRoughnessTexture!==void 0&&(c.push(t.assignTexture(o,`metalnessMap`,n.metallicRoughnessTexture)),c.push(t.assignTexture(o,`roughnessMap`,n.metallicRoughnessTexture))),a=this._invokeOne(function(t){return t.getMaterialType&&t.getMaterialType(e)}),c.push(Promise.all(this._invokeAll(function(t){return t.extendMaterialParams&&t.extendMaterialParams(e,o)})))}i.doubleSided===!0&&(o.side=2);let l=i.alphaMode||_3.OPAQUE;if(l===_3.BLEND?(o.transparent=!0,o.depthWrite=!1):(o.transparent=!1,l===_3.MASK&&(o.alphaTest=i.alphaCutoff===void 0?.5:i.alphaCutoff)),i.normalTexture!==void 0&&a!==as&&(c.push(t.assignTexture(o,`normalMap`,i.normalTexture)),o.normalScale=new U(1,1),i.normalTexture.scale!==void 0)){let e=i.normalTexture.scale;o.normalScale.set(e,e)}if(i.occlusionTexture!==void 0&&a!==as&&(c.push(t.assignTexture(o,`aoMap`,i.occlusionTexture)),i.occlusionTexture.strength!==void 0&&(o.aoMapIntensity=i.occlusionTexture.strength)),i.emissiveFactor!==void 0&&a!==as){let e=i.emissiveFactor;o.emissive=new q().setRGB(e[0],e[1],e[2],R)}return i.emissiveTexture!==void 0&&a!==as&&c.push(t.assignTexture(o,`emissiveMap`,i.emissiveTexture,mt)),Promise.all(c).then(function(){let n=new a(o);return i.name&&(n.name=i.name),b3(n,i),t.associations.set(n,{materials:e}),i.extensions&&y3(r,n,i),n})}createUniqueName(e){let t=_h.sanitizeNodeName(e||``);if(this.nodeNamesUsed.has(t)){let e=this.nodeNamesUsed.get(t)+1;return this.nodeNamesUsed.set(t,e),t+`_`+e}return this.nodeNamesUsed.set(t,0),t}loadGeometries(e){let t=this,n=this.extensions,r=this.primitiveCache;function i(e){return n[o4.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(e,t).then(function(n){return e6(n,e,t)})}let a=[];for(let n=0,o=e.length;n<o;n++){let o=e[n],s=S3(o),c=r[s];if(c)a.push(c.promise);else{let e;e=o.extensions&&o.extensions[o4.KHR_DRACO_MESH_COMPRESSION]?i(o):e6(new go,o,t),o.mode===l3.TRIANGLE_STRIP?e=e.then(e=>u2(e,1)):o.mode===l3.TRIANGLE_FAN&&(e=e.then(e=>u2(e,2))),r[s]={primitive:o,promise:e},a.push(e)}}return Promise.all(a)}loadMesh(e){let t=this,n=this.json,r=this.extensions,i=n.meshes[e],a=i.primitives,o=[];for(let e=0,t=a.length;e<t;e++){let t=a[e].material===void 0?v3(this.cache):this.getDependency(`material`,a[e].material);o.push(t)}return o.push(t.loadGeometries(a)),Promise.all(o).then(async function(n){let o=n.slice(0,n.length-1),s=n[n.length-1],c=[];for(let n=0,l=s.length;n<l;n++){let l=s[n],u=a[n],d,f=o[n];if(u.mode===l3.TRIANGLES||u.mode===l3.TRIANGLE_STRIP||u.mode===l3.TRIANGLE_FAN||u.mode===void 0){let e=i.isSkinnedMesh===!0,t=l.hasAttribute(`skinIndex`)&&l.hasAttribute(`skinWeight`);e&&t===!1&&console.warn(`THREE.GLTFLoader: Missing skinIndex or skinWeight attributes. Skinning disabled.`),d=e&&t?new oc(l,f):new Y(l,f),d.isSkinnedMesh===!0&&d.normalizeSkinWeights()}else if(u.mode===l3.LINES)d=new fl(l,f);else if(u.mode===l3.LINE_STRIP)d=new cl(l,f);else if(u.mode===l3.LINE_LOOP)d=new pl(l,f);else if(u.mode===l3.POINTS)d=new yl(l,f);else throw Error(`THREE.GLTFLoader: Primitive mode unsupported: `+u.mode);Object.keys(d.geometry.morphAttributes).length>0&&x3(d,i),d.name=t.createUniqueName(i.name||`mesh_`+e),b3(d,i),u.extensions&&y3(r,d,u),t.assignFinalMaterial(d),c.push(d)}for(let n=0,r=c.length;n<r;n++)t.associations.set(c[n],{meshes:e,primitives:n});if(c.length===1)return i.extensions&&y3(r,c[0],i),c[0];let l=new ui;i.extensions&&y3(r,l,i),t.associations.set(l,{meshes:e});for(let e=0,t=c.length;e<t;e++)l.add(c[e]);return l})}loadCamera(e){let t,n=this.json.cameras[e],r=n[n.type];if(!r)console.warn(`THREE.GLTFLoader: Missing camera parameters.`);else return n.type===`perspective`?t=new gm(H.radToDeg(r.yfov),r.aspectRatio||1,r.znear||1,r.zfar||2e6):n.type===`orthographic`&&(t=new xm(-r.xmag,r.xmag,r.ymag,-r.ymag,r.znear,r.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),b3(t,n),Promise.resolve(t)}loadSkin(e){let t=this.json.skins[e],n=[];for(let e=0,r=t.joints.length;e<r;e++)n.push(this._loadNodeShallow(t.joints[e]));return t.inverseBindMatrices===void 0?n.push(null):n.push(this.getDependency(`accessor`,t.inverseBindMatrices)),Promise.all(n).then(function(e){let n=e.pop(),r=[],i=[];for(let a=0,o=e.length;a<o;a++){let o=e[a];if(o){r.push(o);let e=new K;n!==null&&e.fromArray(n.array,a*16),i.push(e)}else console.warn(`THREE.GLTFLoader: Joint "%s" could not be found.`,t.joints[a])}return new dc(r,i)})}loadAnimation(e){let t=this.json,n=this,r=t.animations[e],i=r.name?r.name:`animation_`+e,a=[],o=[],s=[],c=[],l=[];for(let e=0,t=r.channels.length;e<t;e++){let t=r.channels[e],n=r.samplers[t.sampler],i=t.target,u=i.node,d=r.parameters===void 0?n.input:r.parameters[n.input],f=r.parameters===void 0?n.output:r.parameters[n.output];i.node!==void 0&&(a.push(this.getDependency(`node`,u)),o.push(this.getDependency(`accessor`,d)),s.push(this.getDependency(`accessor`,f)),c.push(n),l.push(i))}return Promise.all([Promise.all(a),Promise.all(o),Promise.all(s),Promise.all(c),Promise.all(l)]).then(function(e){let t=e[0],a=e[1],o=e[2],s=e[3],c=e[4],l=[];for(let e=0,r=t.length;e<r;e++){let r=t[e],i=a[e],u=o[e],d=s[e],f=c[e];if(r===void 0)continue;r.updateMatrix&&r.updateMatrix();let p=n._createAnimationTracks(r,i,u,d,f);if(p)for(let e=0;e<p.length;e++)l.push(p[e])}let u=new vp(i,void 0,l);return b3(u,r),u})}createNodeMesh(e){let t=this.json,n=this,r=t.nodes[e];return r.mesh===void 0?null:n.getDependency(`mesh`,r.mesh).then(function(e){let t=n._getNodeRef(n.meshCache,r.mesh,e);return r.weights!==void 0&&t.traverse(function(e){if(e.isMesh)for(let t=0,n=r.weights.length;t<n;t++)e.morphTargetInfluences[t]=r.weights[t]}),t})}loadNode(e){let t=this.json,n=this,r=t.nodes[e],i=n._loadNodeShallow(e),a=[],o=r.children||[];for(let e=0,t=o.length;e<t;e++)a.push(n.getDependency(`node`,o[e]));let s=r.skin===void 0?Promise.resolve(null):n.getDependency(`skin`,r.skin);return Promise.all([i,Promise.all(a),s]).then(function(e){let t=e[0],n=e[1],r=e[2];r!==null&&t.traverse(function(e){e.isSkinnedMesh&&e.bind(r,T3)});for(let e=0,r=n.length;e<r;e++)t.add(n[e]);if(t.userData.pivot!==void 0&&n.length>0){let e=t.userData.pivot,r=n[0];t.pivot=new W().fromArray(e),t.position.x-=e[0],t.position.y-=e[1],t.position.z-=e[2],r.position.set(0,0,0),delete t.userData.pivot}return t})}_loadNodeShallow(e){let t=this.json,n=this.extensions,r=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];let i=t.nodes[e],a=i.name?r.createUniqueName(i.name):``,o=[],s=r._invokeOne(function(t){return t.createNodeMesh&&t.createNodeMesh(e)});return s&&o.push(s),i.camera!==void 0&&o.push(r.getDependency(`camera`,i.camera).then(function(e){return r._getNodeRef(r.cameraCache,i.camera,e)})),r._invokeAll(function(t){return t.createNodeAttachment&&t.createNodeAttachment(e)}).forEach(function(e){o.push(e)}),this.nodeCache[e]=Promise.all(o).then(function(t){let o;if((o=i.isBone===!0?new sc:t.length>1?new ui:t.length===1?t[0]:new li)!==t[0])for(let e=0,n=t.length;e<n;e++)o.add(t[e]);if(i.name&&(o.userData.name=i.name,o.name=a),b3(o,i),i.extensions&&y3(n,o,i),i.matrix!==void 0){let e=new K;e.fromArray(i.matrix),o.applyMatrix4(e)}else i.translation!==void 0&&o.position.fromArray(i.translation),i.rotation!==void 0&&o.quaternion.fromArray(i.rotation),i.scale!==void 0&&o.scale.fromArray(i.scale);if(!r.associations.has(o))r.associations.set(o,{});else if(i.mesh!==void 0&&r.meshCache.refs[i.mesh]>1){let e=r.associations.get(o);r.associations.set(o,{...e})}return r.associations.get(o).nodes=e,o}),this.nodeCache[e]}loadScene(e){let t=this.extensions,n=this.json.scenes[e],r=this,i=new ui;n.name&&(i.name=r.createUniqueName(n.name)),b3(i,n),n.extensions&&y3(t,i,n);let a=n.nodes||[],o=[];for(let e=0,t=a.length;e<t;e++)o.push(r.getDependency(`node`,a[e]));return Promise.all(o).then(function(e){for(let t=0,n=e.length;t<n;t++){let n=e[t];n.parent===null?i.add(n):i.add(t4(n))}return r.associations=(e=>{let t=new Map;for(let[e,n]of r.associations)(e instanceof Eo||e instanceof nr)&&t.set(e,n);return e.traverse(e=>{let n=r.associations.get(e);n!=null&&t.set(e,n)}),t})(i),i})}_createAnimationTracks(e,t,n,r,i){let a=[],o=e.name?e.name:e.uuid,s=[],c;function l(e){e.morphTargetInfluences&&s.push(e.name?e.name:e.uuid)}switch(h3[i.path]===h3.weights?(l(e),e.isGroup&&e.children.forEach(l)):s.push(o),h3[i.path]){case h3.weights:c=pp;break;case h3.rotation:c=hp;break;case h3.translation:case h3.scale:c=_p;break;default:c=n.itemSize===1?pp:_p}let u=r.interpolation===void 0?ct:g3[r.interpolation],d=this._getArrayFromAccessor(n);for(let e=0,n=s.length;e<n;e++){let n=new c(s[e]+`.`+h3[i.path],t.array,d,u);r.interpolation===`CUBICSPLINE`&&this._createCubicSplineTrackInterpolant(n),a.push(n)}return a}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){let e=w3(t.constructor),n=new Float32Array(t.length);for(let r=0,i=t.length;r<i;r++)n[r]=t[r]*e;t=n}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(e){return new(this instanceof hp?c3:o3)(this.times,this.values,this.getValueSize()/3,e)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}};function e6(e,t,n){let r=t.attributes,i=[];function a(t,r){return n.getDependency(`accessor`,t).then(function(t){e.setAttribute(r,t)})}for(let t in r){let n=m3[t]||t.toLowerCase();n in e.attributes||i.push(a(r[t],n))}if(t.indices!==void 0&&!e.index){let r=n.getDependency(`accessor`,t.indices).then(function(t){e.setIndex(t)});i.push(r)}return yn.workingColorSpace!==`srgb-linear`&&`COLOR_0`in r&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${yn.workingColorSpace}" not supported.`),b3(e,t),function(e,t,n){let r=t.attributes,i=new sa;if(r.POSITION!==void 0){let e=n.json.accessors[r.POSITION],t=e.min,a=e.max;if(t!==void 0&&a!==void 0){if(i.set(new W(t[0],t[1],t[2]),new W(a[0],a[1],a[2])),e.normalized){let t=w3(u3[e.componentType]);i.min.multiplyScalar(t),i.max.multiplyScalar(t)}}else{console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`);return}}else return;let a=t.targets;if(a!==void 0){let e=new W,t=new W;for(let r=0,i=a.length;r<i;r++){let i=a[r];if(i.POSITION!==void 0){let r=n.json.accessors[i.POSITION],a=r.min,o=r.max;if(a!==void 0&&o!==void 0){if(t.setX(Math.max(Math.abs(a[0]),Math.abs(o[0]))),t.setY(Math.max(Math.abs(a[1]),Math.abs(o[1]))),t.setZ(Math.max(Math.abs(a[2]),Math.abs(o[2]))),r.normalized){let e=w3(u3[r.componentType]);t.multiplyScalar(e)}e.max(t)}else console.warn(`THREE.GLTFLoader: Missing min/max properties for accessor POSITION.`)}}i.expandByVector(e)}e.boundingBox=i;let o=new ao;i.getCenter(o.center),o.radius=i.min.distanceTo(i.max)/2,e.boundingSphere=o}(e,t,n),Promise.all(i).then(function(){return t.targets===void 0?e:function(e,t,n){let r=!1,i=!1,a=!1;for(let e=0,n=t.length;e<n;e++){let n=t[e];if(n.POSITION!==void 0&&(r=!0),n.NORMAL!==void 0&&(i=!0),n.COLOR_0!==void 0&&(a=!0),r&&i&&a)break}if(!r&&!i&&!a)return Promise.resolve(e);let o=[],s=[],c=[];for(let l=0,u=t.length;l<u;l++){let u=t[l];if(r){let t=u.POSITION===void 0?e.attributes.position:n.getDependency(`accessor`,u.POSITION);o.push(t)}if(i){let t=u.NORMAL===void 0?e.attributes.normal:n.getDependency(`accessor`,u.NORMAL);s.push(t)}if(a){let t=u.COLOR_0===void 0?e.attributes.color:n.getDependency(`accessor`,u.COLOR_0);c.push(t)}}return Promise.all([Promise.all(o),Promise.all(s),Promise.all(c)]).then(function(t){let n=t[0],o=t[1],s=t[2];return r&&(e.morphAttributes.position=n),i&&(e.morphAttributes.normal=o),a&&(e.morphAttributes.color=s),e.morphTargetsRelative=!0,e})}(e,t.targets,n)})}function t6(e,t){let n=t,r=Float32Array.from({length:e*e},()=>(n=n*16807%0x7fffffff)/0x7fffffff),i=(t,n)=>r[(n%e+e)%e*e+(t%e+e)%e];return(t,n)=>{let r=t*e,a=n*e,o=Math.floor(r),s=Math.floor(a),c=H.smoothstep(r-o,0,1),l=H.smoothstep(a-s,0,1);return H.lerp(H.lerp(i(o,s),i(o+1,s),c),H.lerp(i(o,s+1),i(o+1,s+1),c),l)}}function n6(e,t){let n=t,r=()=>(n=n*16807%0x7fffffff)/0x7fffffff,i=Array.from({length:e*e},()=>[r(),r(),r()]);return(t,n)=>{let r=t*e,a=n*e,o=Math.floor(r),s=Math.floor(a),c=9,l=0;for(let t=-1;t<=1;t++)for(let n=-1;n<=1;n++){let u=o+n,d=s+t,f=i[(d%e+e)%e*e+(u%e+e)%e],p=Math.hypot(u+f[0]-r,d+f[1]-a);p<c&&(c=p,l=f[2])}return[c,l]}}var r6=class e{textures;loadedModels=[];loader=new r4;anisotropy;constructor(e){this.anisotropy=Math.min(8,e.capabilities.getMaxAnisotropy());let t=t6(96,11),n=t6(24,12),r=t6(6,13),i=new y2(d2+1),a=n6(46,21),o=n6(104,23),s=t6(256,24),c=n6(26,22),l=(e,t)=>(1-H.smoothstep(e,.3,.62))*(.45+.55*t),u=(e,t)=>Math.max(l(...a(e,t)),.72*l(...o(e,t)))*.85+s(e,t)*.15,d=this.turf(),f=(e,t)=>1-Math.min(1,c(e,t)[0]*1.15)**2,p=(e,t)=>H.clamp((1-H.smoothstep(Math.min(e,1-e),.02,.2))*(.55+.6*r(e,t)),0,1);this.textures={asphaltNormal:this.normalMap(512,u,1.15),asphaltDetail:this.colourMap(512,(e,t)=>{let[i,c]=a(e,t),[u,d]=o(e,t),f=l(i,c),p=l(u,d),m=Math.max(f,.72*p),h=f>.72*p?c:d,g=h>.93?1.5:.62+.55*h;return[H.lerp(.5,g,m)+.14*r(e,t)+.1*(s(e,t)-.5),.8+.18*n(e,t)-.14*m*h,m]},!1),asphaltWear:this.colourMap(256,(e,a)=>{let o=r(e,a)*.62+n(e,a)*.3+t(e,a)*.08;return[H.smoothstep(o,.6,.72),n(a,e)*.6+r(a,e)*.4,H.clamp((i.tile2(e*16,a*16,16)*.45+i.tile2(e*48,a*48,48)*.35+i.tile2(e*128,a*128,128)*.2-.5)*1.7+.5,0,1)]},!1),grassMap:d.map,grassNormal:d.normal,gravelMap:this.colourMap(256,(e,t)=>{let[n,r]=c(e,t),i=(.72+r*.35)*(1-.45*Math.min(1,n*1.1)**2);return[.68*i,.6*i,.49*i]}),gravelNormal:this.normalMap(256,f,3),kerbMap:this.colourMap(512,(e,r)=>{let i=(.78+.22*n(e,r))*(1-.45*p(e,r)),a=e>.8?[.86,.66,.06]:r<.5?[.72,.045,.04]:[.86,.86,.84],o=.75*H.smoothstep(t(e,r)*.6+n(e,r)*.4+.12*(1-e),.72,.84),s=H.smoothstep(i6(e*.5,r*.05)*.7+i6(e*.23+.4,r*.02)*.3,.5,.86)*H.smoothstep(.86-e,0,.3),c=(e,t)=>H.lerp(H.lerp(e,t,o)*i,.05,.62*s);return[c(a[0],.42),c(a[1],.41),c(a[2],.39)]}),kerbOrm:this.colourMap(256,(e,t)=>{let r=1-H.smoothstep(Math.abs(t*8%1-.5),.1,.36);return[1-.5*p(e,t)-.3*r,.72+.16*n(e,t)+.12*p(e,t),0]},!1),kerbNormal:this.normalMap(256,(e,t)=>H.smoothstep(Math.abs(t*8%1-.5),.14,.34),5),brushedNormal:this.normalMap(256,(e,n)=>i6(e*.06,n)*.7+t(e*.12,n)*.3,1.1),pineCard:E2(this.anisotropy),beechCard:e4(this.anisotropy),fenceCard:this.fenceCard()}}async loadModel(e){try{let t=await fetch(`./models/${e}`);if(!t.ok)return null;let n=await t.arrayBuffer();if(n.byteLength<20||new DataView(n).getUint32(0,!0)!==0x46546c67)return null;let r=await this.loader.parseAsync(n,``);return this.loadedModels.push(e),r.scene}catch(t){return console.warn(`[AssetManager] ${e} could not be used, falling back to procedural geometry.`,t),null}}finish(e){return e.wrapS=e.wrapT=iu,e.minFilter=l,e.magFilter=s,e.generateMipmaps=!0,e.anisotropy=this.anisotropy,e.needsUpdate=!0,e}normalMap(t,n,r){let i=new Float32Array(t*t);for(let e=0;e<t;e++)for(let r=0;r<t;r++)i[e*t+r]=n((r+.5)/t,(e+.5)/t);let[a,o]=e.canvas(t,t),s=o.createImageData(t,t),c=s.data,l=(e,n)=>i[(n+t)%t*t+(e+t)%t];for(let e=0;e<t;e++)for(let n=0;n<t;n++){let i=(l(n-1,e)-l(n+1,e))*r,a=(l(n,e-1)-l(n,e+1))*r,o=1/Math.hypot(i,a,1),s=(e*t+n)*4;c[s]=(i*o*.5+.5)*255,c[s+1]=(a*o*.5+.5)*255,c[s+2]=(o*.5+.5)*255,c[s+3]=255}o.putImageData(s,0,0);let u=new Sl(a);return u.flipY=!1,u.colorSpace=``,this.finish(u)}colourMap(t,n,r=!0){let[i,a]=e.canvas(t,t),o=a.createImageData(t,t),s=o.data;for(let e=0;e<t;e++)for(let r=0;r<t;r++){let i=n((r+.5)/t,(e+.5)/t),a=(e*t+r)*4;for(let e=0;e<3;e++)s[a+e]=H.clamp(i[e],0,1)*255;s[a+3]=255}a.putImageData(o,0,0);let c=new Sl(i);return c.flipY=!1,c.colorSpace=r?mt:``,this.finish(c)}static canvas(e,t){let n=document.createElement(`canvas`);n.width=e,n.height=t;let r=n.getContext(`2d`);if(!r)throw Error(`2D canvas is unavailable`);return[n,r]}turf(){let[t,n]=e.canvas(512,512),r=a6(31),i=t6(5,32),a=t6(22,33);n.fillStyle=`#38452a`,n.fillRect(0,0,512,512),n.lineCap=`round`;for(let e=0;e<15e3;e++){let t=r()*512,o=r()*512,s=H.smoothstep(i(t/512,o/512)*.55+a(t/512,o/512)*.45,.52,.8),c=e/15e3,l=a(o/512,t/512)*5+(r()-.5)*2.4,u=4+6*r();n.strokeStyle=r()<.03+.09*s?`hsl(${54+10*r()} ${24+8*r()}% ${30+12*r()}%)`:`hsl(${88-16*s+14*(r()-.5)} ${38+10*r()-6*s}% ${18+19*c*(.55+.6*r())+3*s}%)`,n.lineWidth=.9+1.1*r();let d=Math.cos(l)*u,f=Math.sin(l)*u;n.beginPath();for(let e of t<16?[0,512]:t>496?[0,-512]:[0])for(let r of o<16?[0,512]:o>496?[0,-512]:[0])n.moveTo(t+e,o+r),n.quadraticCurveTo(t+e+d*.6-f*.2,o+r+f*.6+d*.2,t+e+d,o+r+f);n.stroke()}let o=n.getImageData(0,0,512,512).data,s=new Sl(t);return s.flipY=!1,s.colorSpace=mt,{map:this.finish(s),normal:this.normalMap(512,(e,t)=>o[(Math.floor(t*512)*512+Math.floor(e*512))*4+1]/255,1.9)}}card(e){let t=new Sl(e);return t.colorSpace=mt,t.anisotropy=this.anisotropy,t}fenceCard(){let[t,n]=e.canvas(256,256);n.clearRect(0,0,256,256),n.strokeStyle=`rgba(150,156,160,0.62)`,n.lineWidth=2.6;for(let e=-256;e<=256;e+=32)n.beginPath(),n.moveTo(e,0),n.lineTo(e+256,256),n.moveTo(e+256,0),n.lineTo(e,256),n.stroke();n.strokeStyle=`rgba(165,170,174,0.95)`,n.lineWidth=4;for(let e of[4,128,252])n.beginPath(),n.moveTo(0,e),n.lineTo(256,e),n.stroke();let r=this.card(t);return r.wrapS=r.wrapT=iu,r}},i6=t6(128,31);function a6(e){let t=e>>>0;return()=>{t=t+0x6d2b79f5>>>0;let e=Math.imul(t^t>>>15,1|t);return(((e=e+Math.imul(e^e>>>7,61|e)^e)^e>>>14)>>>0)/4294967296}}function o6(e={}){let{gloss:t=.3,weave:n=340}=e,r=new bf({color:1381914,roughness:.58,metalness:0,clearcoat:t,clearcoatRoughness:.22});return r.name=`Carbon`,r.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
        varying vec3 vCarbonP;
        varying vec3 vCarbonN;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        vCarbonP = position;
        vCarbonN = normal;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
        varying vec3 vCarbonP;
        varying vec3 vCarbonN;
        // xy = tow slope, z = tow tone, w = visibility (fades before it can alias).
        vec4 carbonWeave(vec2 p) {
          vec2 q = p * ${n.toFixed(1)};
          float px = max(fwidth(q.x), fwidth(q.y));
          vec2 cell = floor(q);
          vec2 f = fract(q) - 0.5;
          float warp = step(mod(cell.x + cell.y, 4.0), 1.5);
          vec2 s = warp > 0.5 ? vec2(f.x * 1.5, 0.0) : vec2(0.0, f.y * 1.5);
          return vec4(s, warp, 1.0 - smoothstep(0.35, 1.1, px));
        }`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec3 carbonAxis = abs(normalize(vCarbonN));
        vec4 weaveTow = carbonAxis.y > max(carbonAxis.x, carbonAxis.z) ? carbonWeave(vCarbonP.xz)
          : carbonAxis.x > carbonAxis.z ? carbonWeave(vCarbonP.zy) : carbonWeave(vCarbonP.xy);
        diffuseColor.rgb *= mix(1.0, 0.72 + 0.62 * weaveTow.z, weaveTow.w);`).replace(`#include <roughnessmap_fragment>`,`
        float roughnessFactor = roughness + (weaveTow.z - 0.5) * 0.22 * weaveTow.w;`).replace(`#include <normal_fragment_maps>`,`
        vec3 towView = carbonAxis.y > max(carbonAxis.x, carbonAxis.z) ? vec3(weaveTow.x, 0.0, weaveTow.y)
          : carbonAxis.x > carbonAxis.z ? vec3(0.0, weaveTow.y, weaveTow.x) : vec3(weaveTow.x, weaveTow.y, 0.0);
        normal = normalize(normal + (viewMatrix * vec4(towView, 0.0)).xyz * 0.45 * weaveTow.w);`)},r}function s6(e,t,n,r,i,a,o,s,c=!1){let l=e=>({color:e,metalness:.35+.25*o,roughness:.44-.16*o,clearcoat:1,clearcoatRoughness:.05});return{name:e,number:i,helmet:s,pattern:a,numberInk:c?{fill:`#0d0e10`,outline:`#f6f6f4`}:{fill:`#f6f6f4`,outline:`#0d0e10`},coats:{body:l(t),secondary:l(n),accent:l(r),detail:l(r)},panels:{chassis:`body`,engineCover:`body`,sidepods:`body`,wings:`body`,endplates:`body`,mirrors:`body`,halo:`carbon`},carbon:{color:`#15161a`,roughness:.58},rims:{color:`#1b1c1f`,spokes:`#b9bcc0`},art:[]}}var c6=2.6,l6={nordicSlate:{name:`Nordic Slate`,number:7,numberInk:{fill:`#E8E5DC`,outline:`#2B333C`},helmet:`#E8E5DC`,coats:{body:{color:`#2B333C`,metalness:.35,roughness:.42,clearcoat:.3,clearcoatRoughness:.3},secondary:{color:`#E8E5DC`,metalness:0,roughness:.35,clearcoat:1,clearcoatRoughness:.04},accent:{color:`#B8734E`,metalness:.8,roughness:.25,clearcoat:.4,clearcoatRoughness:.1},detail:{color:`#B8734E`,metalness:.8,roughness:.25,clearcoat:.4,clearcoatRoughness:.1}},panels:{chassis:`body`,engineCover:`body`,sidepods:`secondary`,wings:`secondary`,endplates:`accent`,mirrors:`secondary`,halo:`accent`},carbon:{color:`#17191C`,roughness:.65},rims:{color:`#22252A`,spokes:`#22252A`},art:[{panel:`sidepods`,view:`side`,coat:`body`,fill:`below`,points:[[.75,.42],[.2,.3],[-.6,.235],[-1.8,.2]]},{panel:`sidepods`,view:`side`,coat:`accent`,width:.014,points:[[.75,.42],[.2,.3],[-.6,.235],[-1.8,.2]]},{panel:`chassis`,view:`top`,coat:`accent`,width:.011,points:[[2.95,.05],[2.4,.105],[1.7,.145],[.6,.24]]},{panel:`engineCover`,view:`side`,coat:`accent`,width:.012,points:[[-.2,.78],[-.8,.665],[-1.4,.5],[-2.2,.38]]}]},britishRacingHeritage:{name:`British Racing Heritage`,number:5,numberInk:{fill:`#143326`,outline:`#DFD8C8`},helmet:`#DFD8C8`,coats:{body:{color:`#143326`,metalness:.6,roughness:.22,clearcoat:1,clearcoatRoughness:.04},secondary:{color:`#DFD8C8`,metalness:0,roughness:.35,clearcoat:1,clearcoatRoughness:.04},accent:{color:`#C4A974`,metalness:.85,roughness:.28,clearcoat:.4,clearcoatRoughness:.1},detail:{color:`#C4A974`,metalness:.85,roughness:.28,clearcoat:.4,clearcoatRoughness:.1}},panels:{chassis:`body`,engineCover:`secondary`,sidepods:`body`,wings:`body`,endplates:`body`,mirrors:`secondary`,halo:`carbon`},carbon:{color:`#151718`,roughness:.6},rims:{color:`#8A7552`,spokes:`#8A7552`},art:[{panel:`chassis`,view:`side`,coat:`secondary`,fill:`ahead`,points:[[2.3,.7],[2.3,.02]]},{panel:`chassis`,view:`top`,coat:`secondary`,fill:`ahead`,points:[[2.3,0],[2.3,.4]]},{panel:`chassis`,view:`side`,coat:`accent`,width:.018,points:[[2.28,.7],[2.28,.02]]},{panel:`chassis`,view:`top`,coat:`accent`,width:.018,points:[[2.28,0],[2.28,.4]]},{panel:`chassis`,view:`side`,coat:`accent`,width:.008,points:[[2.28,.36],[1.5,.43],[.6,.47]]},{panel:`sidepods`,view:`side`,coat:`accent`,width:.009,points:[[.75,.42],[.2,.38],[-.6,.31],[-1.8,.22]]},{panel:`sidepods`,view:`side`,coat:`accent`,width:.005,points:[[.75,.4],[.2,.36],[-.6,.29],[-1.8,.2]]},{panel:`engineCover`,view:`side`,coat:`body`,fill:`below`,points:[[-.2,.75],[-.8,.64],[-1.4,.49],[-2.2,.38]]},{panel:`engineCover`,view:`side`,coat:`accent`,width:.01,points:[[-.2,.75],[-.8,.64],[-1.4,.49],[-2.2,.38]]}]},monzaEspresso:{name:`Monza Espresso`,number:28,numberInk:{fill:`#C8B598`,outline:`#1A1B1E`},helmet:`#C8B598`,coats:{body:{color:`#4A1C21`,metalness:.55,roughness:.2,clearcoat:1,clearcoatRoughness:.05},secondary:{color:`#1A1B1E`,metalness:.1,roughness:.55,clearcoat:.2,clearcoatRoughness:.3},accent:{color:`#BFC4CA`,metalness:.9,roughness:.2,clearcoat:.4,clearcoatRoughness:.08},detail:{color:`#C8B598`,metalness:.1,roughness:.35,clearcoat:1,clearcoatRoughness:.05}},panels:{chassis:`body`,engineCover:`body`,sidepods:`body`,wings:`secondary`,endplates:`secondary`,mirrors:`secondary`,halo:`carbon`},carbon:{color:`#1A1B1E`,roughness:.55},rims:{color:`#8E949C`,spokes:`#8E949C`},art:[{panel:`chassis`,view:`top`,coat:`detail`,width:.05,points:[[2.95,0],[.5,0]]},{panel:`chassis`,view:`top`,coat:`accent`,width:.006,points:[[2.95,.036],[.5,.036]]},{panel:`sidepods`,view:`side`,coat:`secondary`,fill:`below`,points:[[.75,.2],[-1.8,.2]]},{panel:`sidepods`,view:`side`,coat:`accent`,width:.01,points:[[.75,.2],[-1.8,.2]]},{panel:`sidepods`,view:`side`,coat:`accent`,width:.007,points:[[.75,.5],[-1.8,.23]]},{panel:`engineCover`,view:`side`,coat:`accent`,width:.008,points:[[-.2,.76],[-2.2,.4]]},{panel:`engineCover`,view:`side`,coat:`detail`,width:.018,points:[[-.2,.735],[-2.2,.375]]}]},scarlet:s6(`Scarlet`,`#c4060f`,`#16161a`,`#f5f1e6`,16,2,.35,`#f5f1e6`),papaya:s6(`Papaya`,`#ff6a00`,`#17191c`,`#36b5e8`,4,1,.9,`#d7f205`),midnight:s6(`Midnight Bull`,`#101c46`,`#d4142a`,`#f7b718`,1,4,.12,`#f7b718`),arrow:s6(`Silver Teal`,`#a9b0b4`,`#0b0d0f`,`#00c9b1`,63,4,1,`#00c9b1`),racingGreen:s6(`Racing Green`,`#01493d`,`#0a1f1a`,`#c7e84a`,14,0,.85,`#2b6fd6`),azure:s6(`Azure Rose`,`#0872d3`,`#f472b8`,`#f4f6f8`,10,1,.8,`#f472b8`),grove:s6(`Grove Blue`,`#0a2fae`,`#071338`,`#62cbff`,23,3,.9,`#ffffff`),polar:s6(`Polar`,`#eceef0`,`#1a3fbf`,`#e02331`,22,0,.95,`#e02331`,!0),volt:s6(`Volt`,`#3fdc1c`,`#0e0f10`,`#f2f4f2`,27,2,.7,`#0e0f10`),monochrome:s6(`Monochrome`,`#e9eaea`,`#121314`,`#d3121f`,31,3,.25,`#d3121f`,!0)},u6=Object.keys(l6),d6=[`nordicSlate`,`britishRacingHeritage`,`monzaEspresso`];function f6(e){return typeof e==`string`&&Object.hasOwn(l6,e)}var p6=[`body`,`secondary`,`accent`,`detail`],m6={body:`#000`,secondary:`#f00`,accent:`#0f0`,detail:`#00f`},h6=[`chassis`,`engineCover`,`sidepods`,`wings`,`endplates`,`mirrors`,`halo`],g6={chassis:[-2.2,2.95,.02,.72,-.02,.4],engineCover:[-2.2,-.2,.25,1.02,-.01,.2],sidepods:[-1.8,.75,.02,.68,.05,.83]},_6=[`chassis`,`engineCover`,`sidepods`],v6=1024,y6=`
  uniform float uFlake[4];
  vec4 flakeTile(vec3 p, float size) {
    vec3 q = fract(floor(p / size) * vec3(0.1031, 0.1030, 0.0973));
    q += dot(q, q.yxz + 33.33);
    vec4 r = fract((q.xxyz + q.yzzx) * q.zyxy);
    return vec4(r.xyz * 2.0 - 1.0, r.w);
  }
  /** xyz tilt of the flake, w its random rank. */
  vec4 flakes(vec3 p, float pixel) {
    float level = log2(max(pixel * 0.75 / 0.0008, 1.0));
    float size = 0.0008 * exp2(floor(level));
    return mix(flakeTile(p, size), flakeTile(p, size * 2.0), smoothstep(0.3, 0.7, fract(level)));
  }`,b6=256,x6=class e{paint=new bf({clearcoat:1,clearcoatRoughness:.05});helmet=new bf({roughness:.25,clearcoat:1,clearcoatRoughness:.05});numberMaterial;carbon=o6();rim;spokes;halo=[];tints=p6.map(()=>new q);finishes=p6.map(()=>new rr);flakes=new Float32Array(p6.length);panelCoats=new Float32Array(h6.length);pattern={value:-1};art;artPen;artTexture;pen;numberTexture;constructor(e){let t;[t,this.pen]=r6.canvas(256,256),this.numberTexture=new Sl(t),this.numberTexture.colorSpace=mt,this.numberTexture.anisotropy=8,this.numberMaterial=new bf({map:this.numberTexture,transparent:!0,roughness:.35,clearcoat:.6,polygonOffset:!0,polygonOffsetFactor:-4,polygonOffsetUnits:-4}),this.rim=new bf({roughness:.34,metalness:.85,normalMap:e,clearcoat:.4,side:2}),this.spokes=new Z({roughness:.3,metalness:.95,normalMap:e}),[this.art,this.artPen]=r6.canvas(v6,b6*_6.length*2),this.artTexture=new Sl(this.art),this.artTexture.colorSpace=``,this.artTexture.flipY=!1,this.artTexture.anisotropy=8;let n={uTint:{value:this.tints},uFinish:{value:this.finishes},uFlake:{value:this.flakes},uPanelCoat:{value:this.panelCoats},uPattern:this.pattern,uArt:{value:this.artTexture},uBounds:{value:_6.map(e=>new rr(...g6[e].slice(0,4)))},uAcross:{value:_6.map(e=>new rr(g6[e][4],g6[e][5],0,0))}};this.paint.name=`Paint`,this.paint.onBeforeCompile=e=>{Object.assign(e.uniforms,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec3 aCar;
attribute float aPanel;
varying vec3 vCar;
varying float vUp;
flat varying float vPanel;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vCar = aCar;
vUp = normal.y;
vPanel = aPanel;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
          varying vec3 vCar;
          varying float vUp;
          flat varying float vPanel;
          uniform vec3 uTint[4];
          /** roughness, metalness, clearcoat, clearcoat roughness */
          uniform vec4 uFinish[4];
          uniform float uPanelCoat[${h6.length}];
          uniform vec4 uBounds[3], uAcross[3];
          uniform sampler2D uArt;
          uniform float uPattern;
          ${y6}
          // Anti-aliased "d < 0" mask.
          float inside(float d) { return 1.0 - smoothstep(-0.5, 0.5, d / max(fwidth(d), 1e-5)); }
          float band(float d, float halfWidth) { return inside(abs(d) - halfWidth); }`).replace(`#include <color_fragment>`,`#include <color_fragment>
          // Share of secondary, accent and detail; the rest is body colour.
          vec3 share = vec3(0.0);
          {
            // Car space: x left, y up, z forward, metres.
            float ax = abs(vCar.x);
            int panel = int(vPanel + 0.5);
            // Sampled for every panel, so that the texture derivatives stay defined.
            int row = min(panel, 2);
            vec4 bounds = uBounds[row];
            float along = (vCar.z - bounds.x) / (bounds.y - bounds.x);
            vec2 height = clamp(vec2(vCar.y - bounds.z, ax - uAcross[row].x) / vec2(bounds.w - bounds.z, uAcross[row].y - uAcross[row].x), 0.01, 0.99);
            vec3 side = texture2D(uArt, vec2(along, (float(row * 2) + height.x) / 6.0)).rgb;
            vec3 top = texture2D(uArt, vec2(along, (float(row * 2 + 1) + height.y) / 6.0)).rgb;
            if (uPattern < -0.5) {
              if (panel < 3) share = mix(side, top, smoothstep(0.6, 0.78, vUp));
              else {
                float coat = uPanelCoat[panel];
                share = vec3(coat > 0.5 && coat < 1.5, coat > 1.5 && coat < 2.5, coat > 2.5);
              }
            } else {
              float second = 0.0, accent = 0.0;
              if (uPattern < 0.5) {
                float w = 0.075 + 0.02 * vCar.z;
                second = band(vCar.x, w);
                accent = band(ax - w - 0.022, 0.011);
              } else if (uPattern < 1.5) {
                float d = vCar.z + 0.3 + (vCar.y - 0.4) * 1.5 - ax * 0.35;
                second = inside(d);
                accent = band(d - 0.07, 0.03) + band(vCar.z - 2.42 + ax * 0.8, 0.05);
              } else if (uPattern < 2.5) {
                float d = vCar.y - 0.3 - 0.05 * sin(vCar.z * 1.6 + 0.6);
                second = inside(d);
                accent = band(d - 0.022, 0.01) + inside(2.7 - vCar.z);
              } else if (uPattern < 3.5) {
                float d = vCar.z + ax * 1.35;
                second = inside(d + 0.55) + band(d - 2.62, 0.06);
                accent = band(d + 0.42, 0.05) + band(d + 0.24, 0.025) + band(d - 2.45, 0.045);
              } else {
                float d = vCar.z + 0.85 + vCar.y * 0.6;
                second = inside(d);
                accent = band(d - 0.05, 0.02) + band(d - 0.13, 0.012) + band(ax - 0.05, 0.012) * inside(1.0 - vCar.z);
              }
              accent = saturate(accent);
              share = vec3(saturate(second) * (1.0 - accent), accent, 0.0);
            }
          }
          float bodyShare = saturate(1.0 - share.r - share.g - share.b);
          diffuseColor.rgb = uTint[0] * bodyShare + uTint[1] * share.r + uTint[2] * share.g + uTint[3] * share.b;
          vec4 finish = uFinish[0] * bodyShare + uFinish[1] * share.r + uFinish[2] * share.g + uFinish[3] * share.b;
          float pixel = length(fwidth(vCar));
          float flakeAmount = (uFlake[0] * bodyShare + uFlake[1] * share.r + uFlake[2] * share.g + uFlake[3] * share.b) * (1.0 - smoothstep(0.0015, 0.009, pixel));
          vec4 flake = flakes(vCar, pixel);`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
          vec3 smoothNormal = normal;
          vec3 flakeTilt = mat3(viewMatrix) * flake.xyz;
          normal = normalize(normal + flakeTilt * 0.1 * flakeAmount);
          // Flip-flop: flakes lie flat, so the colour is light seen straight on and deep at a glancing angle.
          float facing = saturate(dot(smoothNormal, normalize(vViewPosition)));
          diffuseColor.rgb *= mix(1.0, mix(0.6, 1.15, facing * facing) * (0.94 + 0.12 * flake.w), flakeAmount);`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
            // The few flakes that happen to mirror the sun flash up.
            vec3 halfway = normalize(directionalLights[0].direction + normalize(vViewPosition));
            float glint = pow(saturate(dot(normalize(smoothNormal + flakeTilt * 0.42), halfway)), 420.0) * step(0.35, flake.w);
            reflectedLight.directSpecular += directLight.color * saturate(dot(smoothNormal, directionalLights[0].direction)) * mix(vec3(1.0), diffuseColor.rgb, 0.5) * glint * flakeAmount * 2.2;
          #endif`).replace(`#include <roughnessmap_fragment>`,`float roughnessFactor = finish.x;`).replace(`#include <metalnessmap_fragment>`,`float metalnessFactor = finish.y;`).replace(`#include <lights_physical_fragment>`,`#include <lights_physical_fragment>
          material.clearcoat = saturate(finish.z);
          material.clearcoatRoughness = min(max(finish.w, 0.0525) + geometryRoughness, 1.0);`).replace(`#include <aomap_fragment>`,`
          float bodyOcclusion = mix(0.45, 1.0, smoothstep(0.02, 0.42, vCar.y));
          reflectedLight.indirectDiffuse *= bodyOcclusion;
          reflectedLight.indirectSpecular *= mix(bodyOcclusion, 1.0, 0.4);`)},this.apply(l6.nordicSlate)}apply(e){p6.forEach((t,n)=>{let r=e.coats[t],i=this.tints[n].set(r.color);e.pattern===void 0&&i.multiplyScalar(c6/(1+(c6-1)*Math.max(i.r,i.g,i.b))),this.flakes[n]=r.flake??r.metalness,this.finishes[n].set(r.roughness,r.metalness,r.clearcoat,r.clearcoatRoughness)}),h6.forEach((t,n)=>{let r=e.panels[t];this.panelCoats[n]=r===`carbon`?0:p6.indexOf(r)}),this.pattern.value=e.pattern??-1,e.pattern===void 0&&this.drawArt(e);for(let t of this.halo)t.material=e.panels.halo===`carbon`?this.carbon:this.paint;this.carbon.color.set(e.carbon.color),this.carbon.roughness=e.carbon.roughness,this.rim.color.set(e.rims.color),this.spokes.color.set(e.rims.spokes),this.helmet.color.set(e.helmet);let t=this.pen;t.clearRect(0,0,256,256),t.font=`italic 800 190px "Helvetica Neue", Arial, sans-serif`,t.textAlign=`center`,t.textBaseline=`middle`,t.lineJoin=`round`,t.lineWidth=20,t.strokeStyle=e.numberInk.outline,t.fillStyle=e.numberInk.fill,t.strokeText(String(e.number),124,138,230),t.fillText(String(e.number),124,138,230),this.numberTexture.needsUpdate=!0}drawArt(t){let n=this.artPen;_6.forEach((r,i)=>{let[a,o,s,c,l,u]=g6[r];for(let[d,f]of[`side`,`top`].entries()){let p=f===`side`?s:l,m=f===`side`?c:u,h=(i*2+d)*b6;n.save(),n.beginPath(),n.rect(0,h,v6,b6),n.clip(),n.fillStyle=m6[t.panels[r]],n.fillRect(0,h,v6,b6);let g=v6/(o-a),_=b6/(m-p);n.transform(g,0,0,_,-a*g,h-p*_);for(let i of t.art)i.panel===r&&i.view===f&&e.drawShape(n,i,a,o,p,m);n.restore()}}),this.artTexture.needsUpdate=!0}static drawShape(e,t,n,r,i,a){let o=t.points;e.beginPath(),e.moveTo(o[0][0],o[0][1]);for(let t=0;t<o.length-1;t++){let n=o[Math.max(0,t-1)],r=o[t],i=o[t+1],a=o[Math.min(o.length-1,t+2)];e.bezierCurveTo(r[0]+(i[0]-n[0])/6,r[1]+(i[1]-n[1])/6,i[0]-(a[0]-r[0])/6,i[1]-(a[1]-r[1])/6,i[0],i[1])}if(t.width&&(e.strokeStyle=m6[t.coat],e.lineWidth=t.width,e.stroke()),t.fill){let s=o[0],c=o[o.length-1];if(t.fill===`above`||t.fill===`below`){let n=t.fill===`above`?a:i;e.lineTo(c[0],n),e.lineTo(s[0],n)}else{let i=t.fill===`ahead`?r:n;e.lineTo(i,c[1]),e.lineTo(i,s[1])}e.closePath(),e.fillStyle=m6[t.coat],e.fill()}}static bake(e,t,n){let r=e.attributes.position,i=new Float32Array(r.count*3),a=new W;for(let e=0;e<r.count;e++)a.fromBufferAttribute(r,e).applyMatrix4(t).toArray(i,e*3);e.setAttribute(`aCar`,new Ea(i,3));let o=h6.indexOf({EngineCover:`engineCover`,Sidepods:`sidepods`,FrontWing:`wings`,RearWing:`endplates`,RearWing_DRS_Flap:`wings`,Mirrors:`mirrors`,Halo:`halo`}[n]??`chassis`),s=new Float32Array(r.count).fill(o);if(n===`FrontWing`&&e.index){let t=e.index,n=new Uint8Array(r.count);for(let e=0;e<t.count;e+=3){let r=[t.getX(e),t.getX(e+1),t.getX(e+2)];if(r.some(e=>Math.abs(i[e*3])<.94))for(let e of r)n[e]=1}for(let e=0;e<r.count;e++)n[e]||(s[e]=h6.indexOf(`endplates`))}e.setAttribute(`aPanel`,new Ea(s,1))}},S6=JSON.parse(`
{
  "lofts": [
    {"node": "Chassis", "mat": "MAT_Paint", "rows": [
      [2.86, 0, 0.235, 0.075, 0.035, 2.4, 0.0], [2.74, 0, 0.25, 0.115, 0.062, 2.6, 0.05], [2.45, 0, 0.30, 0.145, 0.088, 2.8, 0.1],
      [2.0, 0, 0.385, 0.175, 0.125, 3.2, 0.12], [1.55, 0, 0.42, 0.215, 0.18, 3.6, 0.14], [1.1, 0, 0.39, 0.27, 0.26, 3.8, 0.16],
      [0.72, 0, 0.365, 0.325, 0.295, 3.8, 0.18], [0.45, 0, 0.335, 0.35, 0.265, 3.8, 0.1], [0.1, 0, 0.33, 0.36, 0.26, 3.6, 0.08],
      [-0.25, 0, 0.36, 0.35, 0.295, 3.4, 0.2], [-0.6, 0, 0.36, 0.31, 0.29, 3.0, 0.3], [-1.2, 0, 0.315, 0.2, 0.25, 2.8, 0.3],
      [-1.75, 0, 0.3, 0.115, 0.185, 2.8, 0.2], [-2.12, 0, 0.32, 0.07, 0.1, 2.8, 0.1]]},
    {"node": "EngineCover", "mat": "MAT_Paint", "rows": [
      [-0.28, 0, 0.83, 0.115, 0.125, 2.6, 0.12], [-0.42, 0, 0.8, 0.135, 0.16, 2.5, 0.25], [-0.7, 0, 0.72, 0.165, 0.215, 2.3, 0.4],
      [-1.1, 0, 0.61, 0.17, 0.225, 2.2, 0.5], [-1.5, 0, 0.51, 0.13, 0.19, 2.2, 0.5], [-1.85, 0, 0.44, 0.085, 0.13, 2.2, 0.4],
      [-2.1, 0, 0.4, 0.05, 0.07, 2.2, 0.2]]},
    {"node": "Sidepods", "mat": "MAT_Paint", "mirror": true, "rows": [
      [0.62, 0.545, 0.5, 0.21, 0.1, 4.5, 0.02], [0.52, 0.545, 0.47, 0.235, 0.14, 4.2, 0.03], [0.25, 0.535, 0.405, 0.25, 0.2, 3.8, 0.08],
      [-0.2, 0.505, 0.33, 0.25, 0.245, 3.4, 0.16], [-0.7, 0.43, 0.28, 0.23, 0.21, 3.0, 0.26], [-1.15, 0.32, 0.23, 0.18, 0.155, 2.7, 0.3],
      [-1.5, 0.225, 0.2, 0.115, 0.1, 2.5, 0.2], [-1.7, 0.17, 0.195, 0.06, 0.05, 2.4, 0.0]]},
    {"node": "Cockpit", "mat": "MAT_Dark", "rows": [
      [0.66, 0, 0.625, 0.08, 0.012, 2.4, 0], [0.52, 0, 0.595, 0.2, 0.02, 3.0, 0], [0.3, 0, 0.58, 0.25, 0.024, 3.2, 0],
      [-0.05, 0, 0.6, 0.255, 0.03, 3.2, 0], [-0.26, 0, 0.64, 0.2, 0.03, 3.0, 0]]},
    {"node": "Cockpit", "mat": "MAT_Dark", "mirror": true, "rows": [
      [0.42, 0.262, 0.64, 0.03, 0.02, 2.4, 0], [0.25, 0.268, 0.665, 0.052, 0.05, 2.6, 0], [-0.05, 0.255, 0.69, 0.07, 0.075, 2.8, 0],
      [-0.3, 0.19, 0.7, 0.085, 0.085, 2.6, 0]]}
  ],
  "wings": [
    {"node": "FrontWing", "mat": "MAT_Carbon", "thickness": 0.1, "stations": [[-0.95, 2.6, 0.095, 0.3, 4], [-0.5, 2.78, 0.075, 0.26, 3], [0, 2.9, 0.09, 0.24, 0], [0.5, 2.78, 0.075, 0.26, 3], [0.95, 2.6, 0.095, 0.3, 4]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "thickness": 0.09, "stations": [[-0.95, 2.34, 0.13, 0.16, 16], [-0.5, 2.54, 0.12, 0.16, 18], [-0.16, 2.66, 0.13, 0.13, 10], [0.16, 2.66, 0.13, 0.13, 10], [0.5, 2.54, 0.12, 0.16, 18], [0.95, 2.34, 0.13, 0.16, 16]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "thickness": 0.08, "stations": [[-0.95, 2.21, 0.185, 0.13, 26], [-0.5, 2.4, 0.182, 0.15, 28], [-0.2, 2.53, 0.17, 0.11, 18]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "thickness": 0.08, "stations": [[0.2, 2.53, 0.17, 0.11, 18], [0.5, 2.4, 0.182, 0.15, 28], [0.95, 2.21, 0.185, 0.13, 26]]},
    {"node": "FrontWing", "mat": "MAT_Carbon", "thickness": 0.07, "stations": [[-0.95, 2.11, 0.245, 0.1, 38], [-0.55, 2.28, 0.258, 0.13, 40], [-0.24, 2.42, 0.215, 0.08, 26]]},
    {"node": "FrontWing", "mat": "MAT_Carbon", "thickness": 0.07, "stations": [[0.24, 2.42, 0.215, 0.08, 26], [0.55, 2.28, 0.258, 0.13, 40], [0.95, 2.11, 0.245, 0.1, 38]]},
    {"node": "RearWing", "mat": "MAT_Carbon", "thickness": 0.11, "stations": [[-0.49, -1.92, 0.835, 0.3, 14], [-0.25, -1.9, 0.79, 0.31, 13], [0, -1.89, 0.78, 0.31, 12], [0.25, -1.9, 0.79, 0.31, 13], [0.49, -1.92, 0.835, 0.3, 14]]},
    {"node": "RearWing_DRS_Flap", "mat": "MAT_Paint", "thickness": 0.08, "stations": [[-0.485, -2.215, 0.875, 0.19, 38], [0, -2.215, 0.87, 0.19, 38], [0.485, -2.215, 0.875, 0.19, 38]]},
    {"node": "RearWing", "mat": "MAT_Carbon", "thickness": 0.1, "stations": [[-0.4, -2.0, 0.42, 0.16, 18], [0, -1.98, 0.4, 0.17, 22], [0.4, -2.0, 0.42, 0.16, 18]]}
  ],
  "plates": [
    {"node": "Floor", "mat": "MAT_Carbon", "axis": "y", "at": 0.062, "thickness": 0.022, "outline": [[0.2, 1.32], [0.33, 1.1], [0.62, 0.95], [0.78, 0.72], [0.79, -0.7], [0.72, -0.95], [0.5, -1.28], [0.5, -1.72], [-0.5, -1.72], [-0.5, -1.28], [-0.72, -0.95], [-0.79, -0.7], [-0.78, 0.72], [-0.62, 0.95], [-0.33, 1.1], [-0.2, 1.32]]},
    {"node": "Floor", "mat": "MAT_Plank", "axis": "y", "at": 0.043, "thickness": 0.016, "outline": [[0.15, 1.3], [0.15, -1.6], [-0.15, -1.6], [-0.15, 1.3]]},
    {"node": "Floor", "mat": "MAT_Carbon", "axis": "x", "at": 0.775, "thickness": 0.012, "mirror": true, "outline": [[0.7, 0.07], [0.55, 0.13], [-0.3, 0.135], [-0.72, 0.11], [-0.78, 0.07]]},
    {"node": "FrontWing", "mat": "MAT_Paint", "axis": "x", "at": 0.955, "thickness": 0.014, "mirror": true, "outline": [[2.62, 0.06], [2.6, 0.17], [2.42, 0.27], [2.05, 0.315], [1.99, 0.29], [2.03, 0.06]]},
    {"node": "RearWing", "mat": "MAT_Paint", "axis": "x", "at": 0.495, "thickness": 0.016, "mirror": true, "outline": [[-1.84, 0.62], [-1.83, 0.9], [-1.9, 0.985], [-2.4, 1.015], [-2.43, 0.96], [-2.4, 0.66], [-2.22, 0.42], [-2.2, 0.26], [-2.02, 0.26], [-1.98, 0.46]]},
    {"node": "EngineCover", "mat": "MAT_Paint", "axis": "x", "at": 0, "thickness": 0.01, "outline": [[-0.75, 0.88], [-1.0, 0.9], [-1.78, 0.83], [-1.84, 0.76], [-1.8, 0.5], [-1.2, 0.7]]},
    {"node": "RearWing", "mat": "MAT_Carbon", "axis": "x", "at": 0.07, "thickness": 0.014, "mirror": true, "outline": [[-1.72, 0.44], [-1.86, 0.74], [-1.96, 0.8], [-2.06, 0.8], [-1.96, 0.7], [-1.9, 0.44]]},
    {"node": "Diffuser", "mat": "MAT_Carbon", "axis": "x", "at": 0.5, "thickness": 0.014, "mirror": true, "outline": [[-1.45, 0.06], [-1.7, 0.18], [-2.2, 0.33], [-2.24, 0.2], [-1.8, 0.055]]},
    {"node": "Diffuser", "mat": "MAT_Carbon", "axis": "x", "at": 0.3, "thickness": 0.01, "mirror": true, "outline": [[-1.6, 0.06], [-2.18, 0.29], [-2.2, 0.21], [-1.8, 0.055]]},
    {"node": "Diffuser", "mat": "MAT_Carbon", "axis": "x", "at": 0.12, "thickness": 0.01, "mirror": true, "outline": [[-1.6, 0.06], [-2.18, 0.29], [-2.2, 0.21], [-1.8, 0.055]]}
  ],
  "tubes": [
    {"node": "Halo", "mat": "MAT_Carbon", "radius": 0.027, "points": [[0.29, 0.69, -0.3], [0.335, 0.8, -0.12], [0.325, 0.855, 0.15], [0.23, 0.865, 0.45], [0, 0.862, 0.62], [-0.23, 0.865, 0.45], [-0.325, 0.855, 0.15], [-0.335, 0.8, -0.12], [-0.29, 0.69, -0.3]]},
    {"node": "Halo", "mat": "MAT_Carbon", "radius": 0.021, "points": [[0, 0.86, 0.62], [0, 0.78, 0.74], [0, 0.65, 0.9]]},
    {"node": "Mirrors", "mat": "MAT_Carbon", "radius": 0.008, "mirror": true, "points": [[0.3, 0.6, 0.62], [0.42, 0.69, 0.66], [0.5, 0.71, 0.66]]}
  ]
}`),C6=[{tag:`FL`,x:.8,z:1.962,radius:.36,width:.3,front:!0},{tag:`FR`,x:-.8,z:1.962,radius:.36,width:.3,front:!0},{tag:`RL`,x:.77,z:-1.638,radius:.36,width:.385,front:!1},{tag:`RR`,x:-.77,z:-1.638,radius:.36,width:.385,front:!1}],w6=new W(0,.99,-2.365),T6=new W(0,.675,.47),E6=[`Body`,`Chassis`,`Halo`,`FrontWing`,`RearWing`,`RearWing_DRS_Flap`,`SteeringWheel`,`Driver`,`RainLight`,...C6.flatMap(({tag:e})=>[`Hub_${e}`,`Wheel_${e}`,`BrakeDisc_${e}`,`Suspension_${e}`])],eb=class e{static build(t,n){if(t){let r=E6.filter(e=>!t.getObjectByName(e));if(r.length===0)return e.finalise(t,n,`glb`);console.warn(`[CarBuilder] f1_car_base.glb lacks ${r.join(`, `)}; using the procedural car.`)}return e.finalise(e.procedural(),n,`procedural`)}static finalise(e,t,n){let r=new ui;r.name=`F1Car`,r.add(e),r.updateMatrixWorld(!0);let i=new x6(t),a=C6.map(()=>new Z({color:3881530,roughness:.55,metalness:.4,normalMap:t,emissive:new q(1,.16,.015),emissiveIntensity:0})),o=new as,s=function(e){let t={value:0};return e.name=`MAT_RainLight`,e.onBeforeCompile=e=>{e.uniforms.uLevel=t,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec2 vLens;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vLens = vec2(position.x / 0.035, (position.y - ${i2.y.toFixed(3)}) / 0.055);`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uLevel;
varying vec2 vLens;
${o2}`).replace(`#include <color_fragment>`,`diffuseColor.rgb = lampColour(vLens, uLevel, fwidth(vLens.x) * 2.0);`)},t}(o),c=new Z({color:1315862,roughness:.86}),l=function(e){let t={value:0};return e.name=`MAT_Tyre`,e.onBeforeCompile=e=>{e.uniforms.uBlur=t,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec3 vWheel;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
vWheel = position;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uBlur;
varying vec3 vWheel;
${r2}`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec2 wear = treadWear(vWheel, uBlur);
        diffuseColor.rgb = treadColour(diffuseColor.rgb, wear.x);`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor - 0.3 * wear.y, 0.4, 1.0);`)},t}(c),u=new Z({color:0xe8c420,roughness:.8}),d={MAT_Paint:i.paint,MAT_Carbon:i.carbon,MAT_Dark:new Z({color:723725,roughness:.85}),MAT_Plank:new Z({color:5917240,roughness:.8}),MAT_Tyre:c,MAT_TyreBand:u,MAT_Rim:i.rim,MAT_Metal:new Z({color:0xb9bcc0,roughness:.3,metalness:.95,normalMap:t}),MAT_Helmet:i.helmet,MAT_Visor:new bf({color:526604,roughness:.08,metalness:.6,clearcoat:1}),MAT_Mirror:new Z({color:0xcfd4d8,roughness:.06,metalness:1}),MAT_Display:new as({color:new q(.15,.75,.55)}),MAT_RainLight:o,MAT_Number:i.numberMaterial},f=new Z({color:8947848,roughness:.6}),p=new Set;r.traverse(e=>{if(!(e instanceof Y))return;let t=e.geometry.attributes.uv;if(n===`glb`&&t&&!p.has(e.geometry)){for(let e=0;e<t.count;e++)t.setY(e,1-t.getY(e));p.add(e.geometry)}let r=Array.isArray(e.material)?``:e.material.name;if(e.userData.slot=r,r===`MAT_Disc`){let t=-1;for(let n=e;n&&t<0;n=n.parent){let e=n.name;t=C6.findIndex(t=>e===`BrakeDisc_${t.tag}`)}e.material=a[t]??f}else e.material=d[r]??f;let o=e;for(;o.parent&&(o.name===``||o.name.includes(`_MAT_`));)o=o.parent;r===`MAT_Metal`&&o.name.startsWith(`Wheel_`)&&(e.material=i.spokes);let s=o.name===`Halo`;s&&i.halo.push(e),(s||e.material===i.paint)&&!e.geometry.attributes.aCar&&x6.bake(e.geometry,e.matrixWorld,o.name),e.castShadow=r!==`MAT_Number`,e.receiveShadow=!0});let m=e=>{let t=r.getObjectByName(e);if(!t)throw Error(`Car node "${e}" is missing`);return t};return{root:r,body:m(`Body`),hubs:C6.map(e=>m(`Hub_${e.tag}`)),wheels:C6.map(e=>m(`Wheel_${e.tag}`)),suspension:C6.map(e=>m(`Suspension_${e.tag}`)),drsFlap:m(`RearWing_DRS_Flap`),steeringWheel:m(`SteeringWheel`),driver:m(`Driver`),halo:m(`Halo`),discMaterials:a,rainLight:s,tyreBlur:l,tyreBand:u,livery:i,source:n}}static procedural(){let e=new ui,t=new li;t.name=`Body`,e.add(t);let n=new Map,r=new Map,i=e=>{let t=r.get(e);return t||(t=new Z({name:e,side:2}),r.set(e,t)),t},a=(e,r=new W)=>{let i=n.get(e);return i||(i=new li,i.name=e,i.position.copy(r),n.set(e,i),t.add(i)),i};a(`RearWing_DRS_Flap`,w6),a(`SteeringWheel`,T6);let o=(e,t,n)=>{let r=a(e);n.translate(-r.position.x,-r.position.y,-r.position.z),r.add(new Y(n,i(t)))},s=e=>{let t=e.clone().applyMatrix4(new K().makeScale(-1,1,1)),n=t.index;for(let e=0;e<n.count;e+=3){let t=n.getX(e);n.setX(e,n.getX(e+1)),n.setX(e+1,t)}return t};for(let e of S6.lofts){let t=tb(e.rows);e.mirror&&o(e.node,e.mat,s(t)),o(e.node,e.mat,t)}for(let e of S6.wings)o(e.node,e.mat,nb(e));for(let e of S6.plates)o(e.node,e.mat,ab(e,1)),e.mirror&&o(e.node,e.mat,ab(e,-1));for(let e of S6.tubes){let t=ob(e);e.mirror&&o(e.node,e.mat,s(t)),o(e.node,e.mat,t)}let c=new go;c.setAttribute(`position`,new J([-.5,.058,-1.55,.5,.058,-1.55,-.5,.31,-2.2,.5,.31,-2.2,-.5,.07,-1.55,.5,.07,-1.55,-.5,.322,-2.2,.5,.322,-2.2],3)),c.setAttribute(`uv`,new J([0,0,1,0,0,1,1,1,0,0,1,0,0,1,1,1],2)),c.setIndex([0,2,1,1,2,3,4,5,6,5,7,6]),c.computeVertexNormals(),o(`Diffuser`,`MAT_Carbon`,c),o(`EngineCover`,`MAT_Dark`,new lf(1,20,12).scale(.088,.095,.02).translate(0,.835,-.275));for(let e of[-1,1])o(`Sidepods`,`MAT_Dark`,new X(.34,.135,.04).translate(e*.545,.5,.612)),o(`Mirrors`,`MAT_Paint`,new X(.17,.075,.07).translate(e*.55,.715,.665)),o(`Mirrors`,`MAT_Mirror`,new sf(.15,.055).rotateY(Math.PI).translate(e*.55,.715,.629));o(`EngineCover`,`MAT_Dark`,new X(.2,.035,.07).translate(0,.985,-.42)),o(`Driver`,`MAT_Helmet`,new lf(.135,28,20).scale(.94,1.02,1.12).translate(0,.755,.02)),o(`Driver`,`MAT_Visor`,new lf(.139,24,8,Math.PI*.08,Math.PI*.84,Math.PI*.36,Math.PI*.2).scale(.94,1.02,1.12).translate(0,.755,.02));let l=new K().makeRotationX(-.35).setPosition(T6);o(`SteeringWheel`,`MAT_Carbon`,new X(.26,.11,.022).applyMatrix4(l)),o(`SteeringWheel`,`MAT_Display`,new sf(.1,.055).rotateY(Math.PI).translate(0,.008,-.0125).applyMatrix4(l));for(let e of[-1,1])o(`SteeringWheel`,`MAT_Dark`,new El(.017,.017,.13,10).translate(e*.132,0,0).applyMatrix4(l));o(`RainLight`,`MAT_Dark`,new X(.12,.15,.22).translate(0,.33,-2.2)),o(`RainLight`,`MAT_RainLight`,new X(.07,.11,.012).translate(0,.33,-2.316)),o(`Chassis`,`MAT_Number`,new sf(.2,.2).rotateX(-Math.PI/2).rotateY(Math.PI).applyMatrix4(new K().makeRotationX(.13)).translate(0,.51,1.98));for(let e of[-1,1])o(`EngineCover`,`MAT_Number`,new sf(.2,.2).rotateY(e*Math.PI/2).translate(e*.0065,.79,-1.52));for(let t of C6)cb(e,t,i);return function(e){let t=[];e.traverse(e=>t.push(e));for(let e of t){let t=new Map;for(let n of[...e.children]){if(!(n instanceof Y))continue;let r=n,i=r.geometry;i.clearGroups(),i.index||i.setIndex(Array.from({length:i.attributes.position.count},(e,t)=>t)),t.set(r.material,[...t.get(r.material)??[],i]),e.remove(n)}for(let[n,r]of t)e.add(new Y(c2(r),n))}}(e),e}};function tb(e){let t=(e.length-1)*4,n=[],r=[],i=[],a=Array(7).fill(0),o=t=>{let n=Math.min(e.length-2,Math.floor(t)),r=t-n,i=e[Math.max(0,n-1)],o=e[n],s=e[n+1],c=e[Math.min(e.length-1,n+2)];for(let e=0;e<7;e++){let t=(s[e]-i[e])/2,n=(c[e]-o[e])/2,l=r*r,u=l*r;a[e]=(2*u-3*l+1)*o[e]+(u-2*l+r)*t+(-2*u+3*l)*s[e]+(u-l)*n}return a};for(let e=0;e<=t;e++){let[a,s,c,l,u,d,f]=o(e/4);for(let o=0;o<36;o++){let p=o/36*Math.PI*2,m=Math.cos(p),h=Math.sin(p),g=Math.sign(h)*Math.abs(h)**(2/d),_=Math.sign(m)*Math.abs(m)**(2/d)*(1-f*(g*.5+.5));if(n.push(s+_*l,c+g*u,a),r.push(o/36,e/t),e<t){let t=e*36+o,n=e*36+(o+1)%36;i.push(t,t+36,n,n,t+36,n+36)}}}for(let[e,a]of[[0,!1],[t,!0]]){let o=n.length/3,s=0,c=0;for(let i=0;i<36;i++){let a=(e*36+i)*3;n.push(n[a],n[a+1],n[a+2]),r.push(.5,e/t),s+=n[a]/36,c+=n[a+1]/36}n.push(s,c,n[e*36*3+2]),r.push(.5,e/t);for(let e=0;e<36;e++){let t=o+e,n=o+(e+1)%36;a?i.push(o+36,n,t):i.push(o+36,t,n)}}return sb(n,r,i)}function nb(e){let t=[];for(let n=0;n<=9;n++){let r=n/9,i=r*r*(3-2*r);t.push(new U(i,rb(i)*e.thickness-ib(i)))}for(let n=8;n>0;n--){let r=n/9,i=r*r*(3-2*r);t.push(new U(i,-rb(i)*e.thickness-ib(i)))}let n=t.length,r=e.stations,i=(r.length-1)*4,a=new du(r.map(e=>new W(e[0],e[1],e[2])),!1,`catmullrom`,.5),o=[],s=[],c=[],l=new W;for(let e=0;e<=i;e++){let u=e/4,d=Math.min(r.length-2,Math.floor(u)),f=H.smoothstep(u-d,0,1),p=H.lerp(r[d][3],r[d+1][3],f),m=H.lerp(r[d][4],r[d+1][4],f)*H.DEG2RAD;a.getPoint(e/i,l);for(let r=0;r<n;r++){let a=t[r],u=(a.x*Math.cos(m)+a.y*Math.sin(m))*p,d=(a.x*Math.sin(m)+a.y*Math.cos(m))*p;if(o.push(l.x,l.z+d,l.y-u),s.push(e/i,r/n),e<i){let t=e*n+r,i=e*n+(r+1)%n;c.push(t,i,t+n,i,i+n,t+n)}}}for(let[e,t]of[[0,!0],[i,!1]]){let r=e*n;for(let e=1;e<n-1;e++)c.push(r,r+(t?e+1:e),r+(t?e:e+1))}return sb(o,s,c)}function rb(e){return 2.6*(.2969*Math.sqrt(e)-.126*e-.3516*e*e+.2843*e**3-.1036*e**4)+.02}function ib(e){return .32*e*(1-e)}function ab(e,t){let n=new nf(new Tu(e.outline.map(e=>new U(e[0],e[1]))),{depth:e.thickness,bevelEnabled:!1}).translate(0,0,-e.thickness/2),r=e.axis===`x`?new K().set(0,0,-1,t*e.at,0,1,0,0,1,0,0,0,0,0,0,1):new K().set(1,0,0,0,0,0,-1,e.at,0,1,0,0,0,0,0,1);return n.applyMatrix4(r)}function ob(e){return new uf(new du(e.points.map(e=>new W(e[0],e[1],e[2]))),e.points.length*7,e.radius,10,!1)}function sb(e,t,n){let r=new go;return r.setAttribute(`position`,new J(e,3)),r.setAttribute(`uv`,new J(t,2)),r.setIndex(n),r.computeVertexNormals(),r}function cb(e,t,n){let r=Math.sign(t.x),i=new li;i.name=`Hub_${t.tag}`,i.position.set(t.x,t.radius,t.z);let a=new li;a.name=`Wheel_${t.tag}`,i.add(a),e.add(i);let o=t.width/2,s=t.radius,c=new K().makeRotationZ(-r*Math.PI/2),l=(e,t=48)=>new of(e.map(([e,t])=>new U(e,t)),t).applyMatrix4(c),u=l([[.236,-o*.86],[.262,-o*.98],[.3,-o],[.334,-o*.965],[s-.006,-o*.84],[s,-o*.66],[s,0],[s,o*.66],[s-.006,o*.84],[.334,o*.965],[.3,o],[.262,o*.98],[.236,o*.86]]);a.add(new Y(u,n(`MAT_Tyre`)));for(let[e,t]of[[.13,1.15],[1.7,2.72],[3.27,4.29],[4.84,5.86]]){let i=new cf(.287,.309,20,1,e,t-e).rotateY(r*Math.PI/2).translate(r*(o+.0015),0,0);a.add(new Y(i,n(`MAT_TyreBand`)))}a.add(new Y(l([[.2,-o*.9],[.236,-o*.88],[.226,-o*.5],[.222,o*.5],[.24,o*.88]]),n(`MAT_Rim`))),a.add(new Y(l([[.24,o*.88],[.215,o*.8],[.208,o*.68]]),n(`MAT_Rim`))),a.add(new Y(l([[.088,o*.54],[.084,o*.72],[.05,o*.66],[0,o*.66]]),n(`MAT_Rim`)));for(let e=0;e<10;e++){let t=new X(.012,.14,.026).translate(r*o*.72,.15,0).applyMatrix4(new K().makeRotationX(e/10*Math.PI*2));a.add(new Y(t,n(`MAT_Metal`)))}a.add(new Y(new El(.03,.036,.05,6).applyMatrix4(c).translate(r*o*.68,0,0),n(`MAT_Metal`)));let d=new li;d.name=`BrakeDisc_${t.tag}`;let f=r*o*.1;d.add(new Y(l([[.075,-.016],[.165,-.016],[.165,.016],[.075,.016],[.075,-.016]],40).translate(f,0,0),n(`MAT_Disc`)));let p=new X(.07,.15,.07).translate(f,.02,t.front?-.15:.15);d.add(new Y(p,n(`MAT_Metal`))),i.add(d);let m=t.front?.19:.13,h=new li;h.name=`Suspension_${t.tag}`,h.position.set(r*m,.38,t.z);let g=Math.abs(t.x)-m-o*.8,_=(e,t,r)=>{let i=t.clone().sub(e),a=new El(r,r,i.length(),8).scale(1,1,2.3),o=new K().lookAt(new W,i,new W(0,1,0)).multiply(new K().makeRotationX(Math.PI/2));h.add(new Y(a.applyMatrix4(o).translate((e.x+t.x)/2,(e.y+t.y)/2,(e.z+t.z)/2),n(`MAT_Carbon`)))},v=r*g;_(new W(0,.08,.26),new W(v,.12,0),.0095),_(new W(0,.08,-.26),new W(v,.12,0),.0095),_(new W(0,-.13,.28),new W(v,-.16,0),.0095),_(new W(0,-.13,-.28),new W(v,-.16,0),.0095),_(new W(0,t.front?.09:-.12,.06),new W(v,t.front?-.14:.1,.02),.011),_(new W(0,0,t.front?.17:-.17),new W(v,0,t.front?.09:-.09),.008),e.add(h)}var lb=-.56,ub=class{rig;drs=0;flash=0;spin=[0,0,0,0];constructor(e){this.rig=e}update(e,t,n,r){let{rig:i}=this,a=t.prevPose,o=t.pose,s=H.lerp(a.heave,o.heave,n);i.body.position.y=-s*1.15,i.body.rotation.set(H.lerp(a.pitch,o.pitch,n)*1.6,0,H.lerp(a.roll,o.roll,n)*2.2);for(let r=0;r<4;r++){let c=t.wheels[r],l=C6[r],u=i.hubs[r];u.position.y=l.radius+H.clamp(c.surface.bump,-.02,.03),l.front&&(u.rotation.y=-t.steerAngle),this.spin[r]=(this.spin[r]+t2(t.u/c.radius*(1+H.clamp(c.slipRatio,-.98,1)))*e)%(Math.PI*2),i.wheels[r].rotation.x=this.spin[r];let d=i.suspension[r],f=-s-H.lerp(a.pitch,o.pitch,n)*l.z;d.position.y=.38+f;let p=Math.abs(l.x)-Math.abs(d.position.x);d.rotation.z=Math.sign(l.x)*Math.atan2(u.position.y-l.radius-f,p);let m=H.clamp((c.brakeTemp-430)/520,0,1.2),h=i.discMaterials[r];h.emissiveIntensity=m*m*7,h.emissive.setRGB(1,.06+.24*m,.006+.07*m*m)}i.tyreBlur.value=n2(t.u/C6[0].radius),this.drs+=(+!!t.drsOpen-this.drs)*(1-Math.exp(-e*16)),i.drsFlap.rotation.x=lb*this.drs,i.steeringWheel.rotation.z=H.clamp(t.steerAngle*7,-2,2),i.driver.rotation.z=H.clamp(t.gLat*.012,-.06,.06);let c=t.u>25&&(t.brake>.1||t.throttle<.05),l=r||c;this.flash=l?(this.flash+e*4)%1:0,i.rainLight.value=t.inPitLane?1:l?a2(this.flash):0,i.tyreBand.color.set(by[t.compound].band)}},db=650,fb=new URL(`engineWorklet-CuJLegug.js`,import.meta.url).href,pb={master:.6,engine:1.1,shiftCrack:.35,shiftPlop:.5,crackle:.5,tyres:.34,roll:.16,wind:.19,rain:.15,kerbNoise:1.5,kerbSub:.55,impact:.95,rival:.55},mb={lowpass:[900,9900],body:420,bodyQ:.9,bodyBoost:5,coast:.3,low:.45},hb={cut:.042,cutLevel:.22,kick:1.35,kickDecay:.03,crack:1900,crackDecay:.014,plop:170,plopDecay:.022,blipRevs:.045,blipLoad:.9,blipDecay:.085},gb={rpm:11900,rate:21,depth:.92},_b={rpm:6e3,load:.15,rate:17,pitch:[420,1500],decay:[.006,.022]},vb={wind:[170,1050],buffet:.35,roll:[140,900],squeal:[720,1250],squealQ:4,rain:2600},yb={tooth:2,beat:[13,34],noise:230,sub:52},bb={threshold:-16,knee:12,ratio:3,attack:.005,release:.16,push:.68,ceiling:-7},xb=12e3,Sb=30,Cb=5;function wb(e,t){return H.lerp(e[0],e[1],t)}function Tb(e,t,n,r=.035){e.setTargetAtTime(t,n,r)}function Eb(e,t,n,r,i=1,a=0){let o=new OscillatorNode(e,{type:t,frequency:n,detune:a}),s=new GainNode(e,{gain:i});return o.connect(s).connect(r),o.start(),o}var e8=class{level;input;note=null;cut;lowpass;stutter;stutterDepth;limited=!1;resting=!0;constructor(e,t){this.input=new BiquadFilterNode(e,{type:`peaking`,frequency:mb.body,Q:mb.bodyQ,gain:mb.bodyBoost}),this.lowpass=new BiquadFilterNode(e,{type:`lowpass`,frequency:mb.lowpass[0],Q:0}),this.stutter=new GainNode(e,{gain:1}),this.stutterDepth=new GainNode(e,{gain:0});let n=new BiquadFilterNode(e,{type:`lowpass`,frequency:260,Q:.5});Eb(e,`square`,gb.rate,n),n.connect(this.stutterDepth).connect(this.stutter.gain),this.cut=new GainNode(e,{gain:1}),this.level=new GainNode(e,{gain:0}),this.input.connect(this.lowpass).connect(this.stutter).connect(this.cut).connect(this.level).connect(t)}attach(e,t,n){this.note=e.parameters.get(n)??null,e.connect(this.input,t)}set(e,t,n,r,i=1){let a=function(e,t){let n=Math.max(0,e)/12e3;return db*(n<.35?.34*n/.35:.34+.66*((n-.35)/.65)**1.9)*(.8+.2*Math.min(1,Math.abs(t)/100))}(t,n)*i;this.resting?this.note?.setValueAtTime(a,e):this.note&&Tb(this.note,a,e,.008),this.resting=this.note===null,Tb(this.lowpass.frequency,wb(mb.lowpass,r)*(.6+.4*Math.min(1,t/xb)),e,.02)}rest(e){this.resting||(this.resting=!0,this.note?.cancelScheduledValues(e),this.note?.setValueAtTime(0,e))}limit(e,t){if(t===this.limited)return;this.limited=t;let n=t?gb.depth/2:0;Tb(this.stutter.gain,1-n,e,.006),Tb(this.stutterDepth.gain,n,e,.006)}interrupt(e,t){let{gain:n}=this.cut;n.cancelScheduledValues(e),n.setTargetAtTime(hb.cutLevel,e,.0025),n.setTargetAtTime(1+(hb.kick-1)*t,e+hb.cut,.002),n.setTargetAtTime(1,e+hb.cut+.01,hb.kickDecay)}},t8=class{scene={rpm:4200,gear:1,load:0,limiter:!1,speed:0,slip:0,loose:0,kerb:0,wet:0,rain:0,gust:0,rivalDistance:1/0,rivalSpeed:0,rivalClosing:0,rivalSide:0};volume=pb.master;muted=!1;wanted=!1;graph=null;noise=new y2(d2+11);gear=1;blip=0;timer=0;quiet=0;time=0;nextBurst=0;dice=0;get output(){return this.graph?{context:this.graph.context,node:this.graph.master}:null}get supported(){return typeof AudioContext<`u`}start(){if(this.wanted=!0,this.supported){if(!this.graph){try{this.graph=this.build(new AudioContext({latencyHint:`interactive`}))}catch(e){console.warn(`[Audio] Sound is not available.`,e);return}this.gear=this.scene.gear,this.applyVolume(),this.loadEngine(this.graph)}this.graph.context.resume()}}async loadEngine({context:e,motor:t,rival:n}){try{let[r]=await Promise.all([fetch(`./audio/engine.mp3`),e.audioWorklet.addModule(fb)]);if(!r.ok)throw Error(`engine.mp3: ${r.status}`);let i=(await e.decodeAudioData(await r.arrayBuffer())).getChannelData(0).slice(),a=new AudioWorkletNode(e,`engine`,{numberOfInputs:0,numberOfOutputs:2,outputChannelCount:[1,1]});a.port.postMessage(i,[i.buffer]),t.attach(a,0,`player`),n.attach(a,1,`rival`)}catch(e){this.graph&&console.warn(`[Audio] The engine recording could not be used.`,e)}}setRunning(e){let t=this.graph?.context;t&&t.state!==`closed`&&(e&&this.wanted?t.resume():t.suspend())}setMuted(e){this.muted=e,this.applyVolume()}setVolume(e){this.volume=H.clamp(e,0,1),this.applyVolume()}applyVolume(){this.graph&&Tb(this.graph.master.gain,this.muted?0:this.volume**1.6,this.graph.context.currentTime,.04)}dispose(){let e=this.graph?.context;this.wanted=!1,this.graph=null,e&&e.state!==`closed`&&e.close()}build(e){let t=function(e){let t=e.sampleRate*3,n=e.createBuffer(2,t,e.sampleRate),r=e.createBuffer(2,t,e.sampleRate);for(let e=0;e<2;e++){let i=new y2(d2+7+e),a=n.getChannelData(e),o=r.getChannelData(e),s=0,c=0,l=0;for(let e=0;e<t;e++){let t=i.hash(Math.imul(e,40503)>>>7)*2-1;a[e]=t,s=.99765*s+t*.099046,c=.963*c+t*.2965164,l=.57*l+t*1.0526913,o[e]=(s+c+l+t*.1848)*.22}}return{white:n,pink:r}}(e),n=new DynamicsCompressorNode(e,{threshold:bb.threshold,knee:bb.knee,ratio:bb.ratio,attack:bb.attack,release:bb.release}),r=new GainNode(e,{gain:bb.push}),i=new DynamicsCompressorNode(e,{threshold:bb.ceiling,knee:0,ratio:20,attack:.001,release:.06}),a=new GainNode(e,{gain:0});n.connect(r).connect(i).connect(a).connect(e.destination);let o=0,s=(t,r,i,a,s=1,c=n)=>{let l=new AudioBufferSourceNode(e,{buffer:t,loop:!0,playbackRate:s}),u=new BiquadFilterNode(e,{type:r,frequency:i,Q:a}),d=new GainNode(e,{gain:0});return l.connect(u).connect(d).connect(c),l.start(0,(o+=.37)%3),{gain:d,filter:u}},c=(t=n)=>{let r=new GainNode(e,{gain:0});return r.connect(t),r},l=c(),u=c(),d=new GainNode(e,{gain:.5});d.connect(u);let f=new BiquadFilterNode(e,{type:`lowpass`,frequency:150,Q:.5}),p=Eb(e,`square`,yb.beat[0],f,.5);f.connect(d.gain),s(t.pink,`lowpass`,yb.noise,1.4,.8,d).gain.gain.value=pb.kerbNoise,Eb(e,`triangle`,yb.sub,d,pb.kerbSub);let m=new StereoPannerNode(e,{pan:0}),h=new BiquadFilterNode(e,{type:`lowpass`,frequency:900,Q:.4});return h.connect(m).connect(n),{context:e,master:a,thudGain:l,kerbGain:u,kerbBeat:p,rivalPan:m,rivalAir:h,motor:new e8(e,n),rival:new e8(e,h),bursts:Array.from({length:Cb},()=>s(t.white,`bandpass`,1e3,.9)),squeal:s(t.white,`bandpass`,vb.squeal[0],vb.squealQ),roll:s(t.pink,`lowpass`,vb.roll[0],.5,.7),wind:s(t.pink,`lowpass`,vb.wind[0],.6,1),rain:s(t.white,`highpass`,vb.rain,.3,1.2),crunch:s(t.white,`lowpass`,850,.6,.7),thud:Eb(e,`sine`,62,l)}}update(e){let t=this.graph,n=this.scene,r=n.gear-this.gear;if(this.gear=n.gear,!t||t.context.state!==`running`||e<=0)return;let i=t.context.currentTime;this.time+=e,this.quiet=Math.max(0,this.quiet-e),r===1||r===2?this.upshift(t,i):(r===-1||r===-2)&&(this.blip=1),this.blip*=Math.exp(-e/hb.blipDecay);let a=H.clamp(n.load+this.blip*hb.blipLoad,0,1),o=n.rpm*(1+this.blip*hb.blipRevs),s=H.clamp(o/xb,0,1.05);t.motor.set(i,o,n.speed,a),t.motor.limit(i,n.limiter||n.rpm>gb.rpm&&n.load>.5);let c=H.lerp(mb.coast,1,a)*H.lerp(mb.low,1,s);Tb(t.motor.level.gain,pb.engine*c,i,.02),this.overrun(t,i,e),this.timer-=e,this.timer>0||(this.timer=1/Sb,this.updateRoad(t,i),this.updateRival(t,i))}upshift(e,t){e.motor.interrupt(t,this.scene.load);let n=.35+.65*this.scene.load;this.burst(e,t+.006,hb.plop,pb.shiftPlop*n,hb.plopDecay),this.burst(e,t+hb.cut*.55,hb.crack,pb.shiftCrack*n,hb.crackDecay)}overrun(e,t,n){let r=this.scene;if(r.load>_b.load||r.rpm<_b.rpm)return;let i=H.clamp((r.rpm-_b.rpm)/(xb-_b.rpm),0,1),a=H.smoothstep(this.noise.value2(this.time*5,3),.25,.75)*1.7+.3;if(this.random()>_b.rate*(.3+.7*i)*a*Math.min(n,.05))return;let o=this.random();this.burst(e,t+this.random()*.02,wb(_b.pitch,1-o),pb.crackle*(.25+.75*o*o)*(.4+.6*i),wb(_b.decay,o))}updateRoad(e,t){let n=this.scene,r=Math.abs(n.speed),i=H.clamp(r/95,0,1),a=1+vb.buffet*(this.noise.value2(this.time*3.1,9)*2-1+.4*n.gust);Tb(e.wind.gain.gain,pb.wind*(i*i+n.rain*.12)*a,t,.09),Tb(e.wind.filter.frequency,wb(vb.wind,i)*a,t,.12);let o=H.smoothstep(n.slip,.18,.9)*H.smoothstep(r,4,14),s=.7+.6*this.noise.value2(this.time*17,21);Tb(e.squeal.gain.gain,pb.tyres*o*s*(1-.85*n.wet)*(1-n.loose),t),Tb(e.squeal.filter.frequency,wb(vb.squeal,.6*o+.4*i)*(.94+.08*s),t),Tb(e.roll.gain.gain,pb.roll*(i*(.6+.5*o+.7*n.wet)+n.loose*H.smoothstep(r,2,22)*1.8),t),Tb(e.roll.filter.frequency,wb(vb.roll,i)+1800*n.wet*i+500*n.loose,t),Tb(e.rain.gain.gain,pb.rain*n.rain*(.82+.18*n.gust),t,.25),Tb(e.kerbBeat.frequency,H.clamp(r/yb.tooth,yb.beat[0],yb.beat[1]),t),Tb(e.kerbGain.gain,n.kerb>0?(.5+.5*n.kerb)*H.smoothstep(r,3,25):0,t,.012)}updateRival(e,t){let n=this.scene,r=n.rivalDistance<140?1/(1+(n.rivalDistance/11)**2):0;if(Tb(e.rival.level.gain,pb.rival*r*H.smoothstep(n.rivalSpeed,1,12),t,.06),r===0){e.rival.rest(t);return}let i=343/(343-H.clamp(n.rivalClosing,-120,120));e.rival.set(t,8200+3400*(n.rivalSpeed/11%1),n.rivalSpeed,.85,i),Tb(e.rivalAir.frequency,900+6e3*r,t),Tb(e.rivalPan.pan,H.clamp(n.rivalSide,-.8,.8),t,.06)}burst(e,t,n,r,i){let{gain:a,filter:o}=e.bursts[this.nextBurst];this.nextBurst=(this.nextBurst+1)%Cb,o.frequency.cancelScheduledValues(t),o.frequency.setValueAtTime(n,t),a.gain.cancelScheduledValues(t),a.gain.setTargetAtTime(r*Math.sqrt(1500/n),t,7e-4),a.gain.setTargetAtTime(0,t+.004,i)}random(){return this.noise.hash(this.dice++)}impact(e){let t=this.graph;if(!t||t.context.state!==`running`||this.quiet>0||e<.8)return;this.quiet=.12;let n=t.context.currentTime,r=pb.impact*H.clamp(.12+e/14,0,1),i=(e,t,r)=>{e.cancelScheduledValues(n),e.setTargetAtTime(t,n,.004),e.setTargetAtTime(0,n+.025,r)};i(t.thudGain.gain,r,.09),i(t.crunch.gain.gain,r*.6,.06+Math.min(.12,e*.008));let a=t.thud.frequency;a.cancelScheduledValues(n),a.setTargetAtTime(92,n,.003),a.setTargetAtTime(44,n+.02,.07)}},n8=[0,57,0,-19.7,57.43,-25.2,-39.3,57.86,-50.5,-59,58.28,-75.7,-78.7,58.71,-101,-98.4,59.18,-126.2,-118,59.71,-151.5,-137.7,60.24,-176.7,-157.4,60.66,-202,-161.5,60.73,-207.6,-165.1,60.78,-213.6,-167.2,60.82,-220.3,-167.2,60.84,-227.2,-164.7,60.85,-233.8,-160.1,60.83,-239,-153.9,60.8,-242.1,-146.9,60.75,-242.9,-138.2,60.66,-241,-125.5,60.45,-235,-97.1,59.73,-220.4,-68.6,58.76,-205.7,-40.2,57.65,-191,-11.7,56.39,-176.4,16.7,54.89,-161.7,45.2,53.1,-147,73.6,51.09,-132.3,102.1,48.95,-117.7,130.5,46.79,-103,158.9,44.71,-88.1,186.4,42.78,-71.8,212.7,40.99,-53.5,238,39.27,-33.9,263.2,37.6,-14.2,288.4,36.06,5.5,313.7,34.71,25.2,338.9,33.59,44.9,364.1,32.67,64.6,389.3,32.03,84.2,415.3,32.05,102.9,444.9,33.31,114.7,476.6,35.91,119.3,508.4,39.48,122.9,539.5,43.86,130.5,567.6,48.72,145.5,591.1,53.61,167.1,609.3,58.25,193.4,626.1,62.38,220.6,643.9,65.87,247.2,664.9,68.65,271.2,689.1,70.64,292.2,715,72.04,310.9,741.2,73.17,329.4,767.3,74.29,347.8,793.5,75.5,366.3,819.6,76.77,384.7,845.8,78.08,403.2,871.9,79.4,421.6,898.1,80.73,440.1,924.2,82.06,458.5,950.4,83.37,477,976.3,84.67,495.7,1001.6,85.92,515.3,1026.2,87.14,535.8,1050.1,88.31,557.2,1073.1,89.46,579.3,1095.4,90.6,602.3,1116.8,91.72,626.1,1137.7,92.83,650.3,1158.6,93.93,674.6,1179.4,95,698.9,1200.2,96.05,723.1,1221.1,97.08,747.4,1241.9,98.08,771.7,1262.7,99.05,796,1283.6,99.98,820.3,1304.4,100.89,844.5,1325.3,101.76,868.8,1346.1,102.65,893.1,1366.9,103.58,917.4,1387.8,104.51,941.7,1408.6,105.38,965.9,1429.4,106.11,990.2,1450.2,106.63,1014.6,1459.5,106.81,1028.8,1464,106.9,1043,1463.7,106.96,1057.9,1458.1,106.99,1072.8,1446.9,107,1088.1,1425.4,107,1111.8,1414.7,107,1126.2,1409,107,1141,1408.5,107,1156.9,1412.9,106.99,1172.2,1426.6,106.93,1198.9,1441.7,106.66,1227.1,1454.5,106.05,1256.3,1456.4,105.48,1277.1,1451.7,104.84,1296.4,1441,104.11,1314.4,1421,102.91,1339.4,1401,101.55,1364.3,1380.9,99.95,1389.1,1360.8,98.14,1414,1340.7,96.2,1438.8,1320.6,94.23,1463.7,1299.8,92.31,1487.9,1288.6,91.51,1496.2,1275.4,90.74,1500.6,1261.4,90.01,1500.5,1248.3,89.32,1495.8,1238.1,88.71,1487.8,1230.4,88.08,1476.2,1226.9,87.48,1462.7,1228.1,86.9,1448.8,1234,86.26,1434,1251,85.04,1406.8,1268.2,83.86,1379.8,1285.5,82.7,1352.8,1302.7,81.54,1325.8,1319.9,80.35,1298.8,1331.1,79.33,1275.3,1334,78.4,1252.6,1329.6,77.47,1231.1,1317.9,76.47,1211.4,1300.2,75.4,1195.3,1274.5,73.94,1176.3,1248.8,72.43,1157.3,1223,70.86,1138.3,1197.2,69.23,1119.3,1171.5,67.52,1100.3,1145.7,65.68,1081.4,1120,63.71,1062.4,1094.2,61.66,1043.4,1068.5,59.58,1024.4,1042.6,57.55,1005.5,1015.1,55.6,989.4,984.4,53.8,980.7,952.5,52.16,980.5,921.7,50.64,988.6,893.8,49.2,1004,867.2,47.83,1021.8,841.2,46.51,1040.4,819.2,45.21,1063.4,803.1,43.93,1091,794,42.65,1121.5,792.3,41.39,1153.4,796.1,40.14,1185.1,800.6,38.91,1216.8,805.1,37.69,1248.4,809.6,36.49,1280.1,814.1,35.31,1311.7,818.6,34.15,1343.4,823.2,33.02,1375,827.7,31.91,1406.7,831.8,30.82,1438.4,830.7,29.99,1463.2,821.5,29.15,1487.4,804.9,28.35,1507.3,782.8,27.58,1520.6,752.2,26.67,1529.7,721.3,25.76,1537.8,691,24.82,1547.9,669.1,23.96,1563.4,653.4,23.05,1585.1,644,22.02,1611.5,635.7,20.79,1642.3,627.4,19.51,1673.2,619.1,18.24,1704,610.8,16.99,1734.9,602.2,15.82,1765.7,592.2,15,1787.4,576,14.24,1804.9,554.9,13.53,1816.1,532.3,12.88,1819.8,504.6,12.1,1816.6,473.2,11.24,1810.7,441.8,10.43,1804.7,410.4,9.69,1798.7,379.5,9.04,1790.4,350.7,8.49,1776.6,325,8.05,1757.7,303.2,7.7,1734.3,286.2,7.39,1707.2,274.4,7.17,1677.5,265.5,7.06,1646.7,256.7,7.09,1616,247.9,7.26,1585.2,239.2,7.54,1554.4,230.4,7.93,1523.6,221.6,8.41,1492.8,213,8.96,1461.9,205.7,9.56,1430.8,200.3,10.2,1399.2,196.9,10.85,1367.4,195.4,11.52,1335.4,196,12.21,1303.4,198.4,12.97,1271.4,202.9,13.82,1239.7,209.2,14.76,1208.3,217.5,15.8,1177.4,227.5,16.91,1147,238.1,18.09,1116.7,248.7,19.33,1086.5,259.2,20.61,1056.2,269.8,21.94,1026,280.4,23.29,995.7,291,24.66,965.5,301.5,26.04,935.3,312.1,27.42,905,322.7,28.78,874.8,333.2,30.12,844.5,343.8,31.43,814.3,353.1,32.7,783.7,359.6,33.92,752.3,363.1,35.08,720.5,363.4,36.18,688.5,360.7,37.23,656.6,354.8,38.26,625.1,346,39.26,594.3,334.8,40.24,564.3,323.1,41.22,534.5,311.4,42.17,504.7,299.7,43.12,474.9,286.7,44.06,445.7,270.7,45,417.9,252,45.95,392,230.6,46.92,368.2,208.2,47.91,345.3,185.8,48.89,322.5,163.4,49.85,299.7,141,50.78,276.9,118.5,51.66,254.1,96.1,52.48,231.2,73.7,53.22,208.4,61.8,53.57,196.3,57.3,53.71,190.9,53.9,53.87,183.7,53.1,54,176.7,54.5,54.13,169.9,58.4,54.27,162.9,69.6,54.57,148.8,74.6,54.7,142.6,79.1,54.82,135.9,81.8,54.94,128.4,81.9,55.06,120.4,79.4,55.18,112.9,73,55.35,102.8,54.4,55.78,76.7,35.9,56.19,50.6,17.4,56.61,24.5],r8=[{name:`La Source`,s:294},{name:`Eau Rouge`,s:990},{name:`Raidillon`,s:1128},{name:`Kemmel`,s:1766},{name:`Les Combes`,s:2422},{name:`Malmedy`,s:2679},{name:`Bruxelles`,s:3004},{name:`No Name`,s:3289},{name:`Pouhon`,s:3850},{name:`Campus`,s:4440},{name:`Stavelot`,s:4804},{name:`Paul Frère`,s:5535},{name:`Blanchimont`,s:6178},{name:`Bus Stop`,s:6830}],i8=[[1440,2290],[6900,170]],a8=[2330,5250],o8={start:6880,end:215,taper:55,inner:12.5,width:9,wall:10.4},s8=2,c8=34;function l8(e,t,n){let r=e.length,i=Float32Array.from(e),a=new Float32Array(r);for(let e=0;e<n;e++){let e=0;for(let n=-t;n<=t;n++)e+=i[(n+r)%r];for(let n=0;n<r;n++)a[n]=e/(2*t+1),e+=i[(n+t+1)%r]-i[(n-t+r)%r];[i,a]=[a,i]}return i}var u8=class{curve;length;count;spacing;px;py;pz;tx;tz;curvature;slope;vertCurvature;bank;halfWidth;extentL;extentR;racingLine;constructor(){let e=[];for(let t=0;t<n8.length;t+=3)e.push(new W(n8[t],n8[t+1],n8[t+2]));this.curve=new du(e,!0,`centripetal`);let t=e.length*24,n=new Float64Array(t+1),r=[];for(let e=0;e<=t;e++)r.push(this.curve.getPoint(e%t/t));for(let e=1;e<=t;e++)n[e]=n[e-1]+Math.hypot(r[e].x-r[e-1].x,r[e].z-r[e-1].z);this.length=n[t];let i=Math.round(this.length/s8);this.count=i,this.spacing=this.length/i;let a=new Float32Array(i),o=new Float32Array(i),s=new Float32Array(i),c=0;for(let e=0;e<i;e++){let t=e*this.spacing;for(;n[c+1]<t;)c++;let i=(t-n[c])/Math.max(1e-9,n[c+1]-n[c]);a[e]=H.lerp(r[c].x,r[c+1].x,i),o[e]=H.lerp(r[c].y,r[c+1].y,i),s[e]=H.lerp(r[c].z,r[c+1].z,i)}this.px=a,this.pz=s,this.py=l8(o,4,2),this.tx=new Float32Array(i),this.tz=new Float32Array(i),this.slope=new Float32Array(i);for(let e=0;e<i;e++){let t=(e+i-1)%i,n=(e+1)%i,r=a[n]-a[t],o=s[n]-s[t],c=Math.hypot(r,o);this.tx[e]=r/c,this.tz[e]=o/c,this.slope[e]=(this.py[n]-this.py[t])/(2*this.spacing)}let l=new Float32Array(i),u=new Float32Array(i);for(let e=0;e<i;e++){let t=(e+i-1)%i,n=(e+1)%i,r=this.tx[t]*this.tz[n]-this.tz[t]*this.tx[n];l[e]=Math.asin(H.clamp(r,-1,1))/(2*this.spacing),u[e]=(this.slope[n]-this.slope[t])/(2*this.spacing)}this.curvature=l8(l,3,2),this.vertCurvature=l8(u,5,2);let d=new Float32Array(i),f=new Float32Array(i);for(let e=0;e<i;e++)d[e]=H.clamp(-this.curvature[e]*3.2,-.05,.05),f[e]=6.6+Math.min(2.4,Math.abs(this.curvature[e])*45);this.bank=l8(d,10,2),this.halfWidth=l8(f,8,2),this.extentL=new Float32Array(i),this.extentR=new Float32Array(i),this.computeExtents(),this.racingLine=this.solveRacingLine()}computeExtents(){let e=this.count,t=new Float32Array(e).fill(c8),n=new Float32Array(e).fill(c8);for(let r=0;r<e;r++)for(let i=0;i<e;i+=4){let a=Math.abs(r-i);if((a=Math.min(a,e-a))<8)continue;let o=this.px[i]-this.px[r],s=this.pz[i]-this.pz[r],c=o*o+s*s;if(c>6400)continue;let l=o*-this.tz[r]+s*this.tx[r];if(a<60&&Math.abs(l)<6)continue;let u=c/(2*Math.max(.001,Math.abs(l)))-1.5;l>0?n[r]=Math.min(n[r],u):t[r]=Math.min(t[r],u)}let r=(t,n)=>{let r=new Float32Array(e);for(let i=0;i<e;i++){let a=1/0;for(let n=-6;n<=6;n++)a=Math.min(a,t[(i+n+e)%e]);r[i]=Math.max(a,this.halfWidth[i]+2.2),n===this.extentR&&this.pitBlend(i*this.spacing)>0&&(r[i]=o8.inner+o8.width+1)}n.set(l8(r,3,2))};r(t,this.extentL),r(n,this.extentR)}solveRacingLine(){let e=this.count,t=Math.floor(e/5),n=new Float64Array(t),r=n=>Math.round((n+t)%t*e/t)%e,i=e=>this.px[r(e)]-this.tz[r(e)]*n[(e+t)%t],a=e=>this.pz[r(e)]+this.tx[r(e)]*n[(e+t)%t];for(let e=0;e<900;e++)for(let e=0;e<t;e++){let t=r(e),o=(4*(i(e-1)+i(e+1))-i(e-2)-i(e+2))/6,s=(4*(a(e-1)+a(e+1))-a(e-2)-a(e+2))/6,c=(i(e-1)+i(e+1))/2,l=(a(e-1)+a(e+1))/2,u=o*.85+c*.15-this.px[t],d=s*.85+l*.15-this.pz[t],f=this.halfWidth[t]-1.35,p=u*-this.tz[t]+d*this.tx[t];n[e]=H.clamp(p,-f,f)}let o=new Float32Array(e);for(let r=0;r<e;r++){let i=r*t/e,a=Math.floor(i)%t;o[r]=H.lerp(n[a],n[(a+1)%t],i-Math.floor(i))}return l8(o,4,2)}static createFrame(){return{x:0,y:0,z:0,tx:0,tz:1,heading:0,curvature:0,slope:0,vertCurvature:0,bank:0,halfWidth:7,extentL:30,extentR:30,racingLine:0}}wrap(e){let t=e%this.length;return t<0?t+this.length:t}delta(e,t){let n=(t-e)%this.length;return n>this.length/2&&(n-=this.length),n<-this.length/2&&(n+=this.length),n}inRange(e,t,n){return t<=n?e>=t&&e<=n:e>=t||e<=n}sample(e,t){let n=this.wrap(e)/this.spacing,r=Math.floor(n)%this.count,i=(r+1)%this.count,a=n-Math.floor(n),o=e=>e[r]+(e[i]-e[r])*a;t.x=o(this.px),t.y=o(this.py),t.z=o(this.pz);let s=o(this.tx),c=o(this.tz),l=Math.hypot(s,c);return t.tx=s/l,t.tz=c/l,t.heading=Math.atan2(t.tx,t.tz),t.curvature=o(this.curvature),t.slope=o(this.slope),t.vertCurvature=o(this.vertCurvature),t.bank=o(this.bank),t.halfWidth=o(this.halfWidth),t.extentL=o(this.extentL),t.extentR=o(this.extentR),t.racingLine=o(this.racingLine),t}project(e,t,n,r){let i=this.count,a=0,o=1/0,s=n=>{let r=this.px[n]-e,i=this.pz[n]-t,s=r*r+i*i;s<o&&(o=s,a=n)};if(n>=0)for(let e=-8;e<=8;e++)s((n+e+i)%i);else for(let e=0;e<i;e++)s(e);let c=e-this.px[a],l=t-this.pz[a],u=c*this.tx[a]+l*this.tz[a],d=c*-this.tz[a]+l*this.tx[a],f=Math.max(.25,1-this.curvature[a]*d);return r.s=this.wrap(a*this.spacing+H.clamp(u/f,-this.spacing,this.spacing)),r.lat=d,r.index=a,r}heightAt(e,t){let n=e.halfWidth+1.4,r=H.clamp(t,-n,n),i=Math.abs(t)-n;return e.y+r*e.bank-(i>0?i*.018:0)}pitBlend(e){let t=this.delta(o8.start,e),n=this.delta(e,o8.end);return t<0||n<0?0:H.clamp(Math.min(t,n)/o8.taper,0,1)}},d8=.05,f8=.14,p8=14,m8=1600,h8=.36,g8={carbon:7,dark:8,tyre:9,rim:10,spokes:11,helmet:12,light:13,band:14,second:15,accent:16},_8=17,v8={MAT_Carbon:g8.carbon,MAT_Plank:g8.carbon,MAT_Dark:g8.dark,MAT_Visor:g8.dark,MAT_Tyre:g8.tyre,MAT_TyreBand:g8.band,MAT_Rim:g8.rim,MAT_Metal:g8.spokes,MAT_Mirror:g8.spokes,MAT_Helmet:g8.helmet,MAT_RainLight:g8.light},y8=class e{group=new ui;detail=28;spline;near;far;time=0;spin=new Float32Array(u6.length);frame=u8.createFrame();position=new W;forward=new W;left=new W;normal=new W;matrix=new K;constructor(t,n){this.spline=t,this.group.name=`Opponents`,this.group.visible=!1;let r=e.collect(n),i=this.createMaterial(),a=(e,t)=>{let n=function(e,t,n){let r=e.attributes.position,i=e.attributes.normal,a=e.attributes.aPart,o=e.index,s=new Map,c=new Uint32Array(r.count),l=new Map,u=[];for(let e=0;e<r.count;e++){let o=a.getW(e)>.5;if(o&&n){let t=r.getX(e),n=`${t>0}|${a.getZ(e)>0}`,i=l.get(n)??[t,t,a.getY(e),a.getZ(e)];l.set(n,[Math.min(i[0],t),Math.max(i[1],t),i[2],i[3]]);continue}let d=o?t*.75:t,f=(i.getX(e)>.5?1:i.getX(e)<-.5?2:0)+(i.getY(e)>.5?3:i.getY(e)<-.5?6:0),p=`${a.getX(e)}|${f}|${Math.round(r.getX(e)/d)}|${Math.round(r.getY(e)/d)}|${Math.round(r.getZ(e)/d)}`,m=s.get(p);m===void 0&&(m=u.length,s.set(p,m),u.push([0,0,0,0,0,0,0,a.getX(e),a.getY(e),a.getZ(e),a.getW(e)]));let h=u[m];h[0]+=r.getX(e),h[1]+=r.getY(e),h[2]+=r.getZ(e),h[3]+=i.getX(e),h[4]+=i.getY(e),h[5]+=i.getZ(e),h[6]++,c[e]=m}let d=u.length,f=new Float32Array(d*3),p=new Float32Array(d*3),m=new Float32Array(d*4),h=new W;u.forEach((e,t)=>{f.set([e[0]/e[6],e[1]/e[6],e[2]/e[6]],t*3),h.set(e[3],e[4],e[5]),h.length()<.05*e[6]&&h.set(0,1,0),h.normalize().toArray(p,t*3),m.set(e.slice(7),t*4)});let g=[],_=new Set;for(let e=0;e<o.count;e+=3){if(n&&a.getW(o.getX(e))>.5)continue;let t=c[o.getX(e)],r=c[o.getX(e+1)],i=c[o.getX(e+2)];if(t===r||r===i||t===i)continue;let s=[t,r,i].sort((e,t)=>e-t).join();_.has(s)||(_.add(s),g.push(t,r,i))}let v=new go;return v.setAttribute(`position`,new Ea(f,3)),v.setAttribute(`normal`,new Ea(p,3)),v.setAttribute(`aPart`,new Ea(m,4)),v.setIndex(g),l.size?c2([v,...[...l.values()].flatMap(e=>b8(...e))]):v}(r,e,t);n.setAttribute(`iCar`,new fc(new Float32Array(u6.length*4),4).setUsage(yt));let a=new bc(n,i,u6.length);return a.instanceMatrix.setUsage(yt),a.count=0,a.castShadow=a.receiveShadow=!0,a.frustumCulled=!1,this.group.add(a),a};this.near=a(d8,!1),this.far=a(f8,!0),this.near.name=`OpponentsNear`,this.far.name=`OpponentsFar`,r.dispose()}get triangles(){return[this.near.geometry.index.count/3,this.far.geometry.index.count/3]}static collect(e){e.updateMatrixWorld(!0);let t=[],n=new W,r=new W;return e.traverse(e=>{if(!(e instanceof Y))return;let i=String(e.userData.slot??``);if(i===`MAT_Number`||i===`MAT_Display`||i===`MAT_Disc`)return;let a=null;for(let t=e;t;t=t.parent){if(t.name.startsWith(`BrakeDisc_`)||t.name===`SteeringWheel`)return;/^Wheel_[FR][LR]$/.test(t.name)&&(a=t)}a?.getWorldPosition(r);let o=e.geometry,s=o.attributes.position,c=o.attributes.normal,l=o.attributes.aPanel,u=s.count,d=new Float32Array(u*3),f=new Float32Array(u*3),p=new Float32Array(u*4);for(let t=0;t<u;t++){n.fromBufferAttribute(s,t).applyMatrix4(e.matrixWorld).toArray(d,t*3),n.fromBufferAttribute(c,t).transformDirection(e.matrixWorld).toArray(f,t*3);let o=i===`MAT_Paint`||l&&h6[l.getX(t)]===`halo`;p.set([o&&l?l.getX(t):v8[i]??g8.carbon,a?r.y:0,a?r.z:0,+!!a],t*4)}let m=new go;m.setAttribute(`position`,new Ea(d,3)),m.setAttribute(`normal`,new Ea(f,3)),m.setAttribute(`aPart`,new Ea(p,4));let h=o.index;m.setIndex(Array.from({length:h?h.count:u},(e,t)=>h?h.getX(t):t)),t.push(m)}),c2(t)}static palette(){let e=new Float32Array(_8*u6.length*4),t=new q;u6.forEach((n,r)=>{let i=l6[n],a=(n,i,a,o=!1)=>{t.set(i),o&&t.multiplyScalar(c6/(1+(c6-1)*Math.max(t.r,t.g,t.b))),e.set([t.r,t.g,t.b,a],(r*_8+n)*4)},o=!(`pattern`in i)||i.pattern===void 0,s=(e,t)=>a(e,i.coats[t].color,i.coats[t].roughness,o);h6.forEach((e,t)=>{let n=i.panels[e];n===`carbon`?a(t,i.carbon.color,i.carbon.roughness):s(t,n)}),a(g8.carbon,i.carbon.color,i.carbon.roughness),a(g8.dark,723725,.7),a(g8.tyre,1315862,.86),a(g8.rim,i.rims.color,.4),a(g8.spokes,i.rims.spokes,.35),a(g8.helmet,i.helmet,.25),a(g8.light,1704450,.5),a(g8.band,0xffffff,.8),s(g8.second,`secondary`),s(g8.accent,`accent`)});let n=new cc(e,_8,u6.length,T,g);return n.minFilter=n.magFilter=i,n.needsUpdate=!0,n}createMaterial(){let t=new Z({roughness:.5,metalness:.25}),n={uPalette:{value:e.palette()},uBands:{value:xy.map(e=>new q(by[e].band))}};return t.name=`Opponents`,t.onBeforeCompile=e=>{Object.assign(e.uniforms,n),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
          attribute vec4 aPart;
          // livery row, wheel angle, compound plus half the tread blur, level of the rear light
          attribute vec4 iCar;
          uniform sampler2D uPalette;
          uniform vec3 uBands[${xy.length}];
          varying vec4 vPaint;
          varying vec3 vSecond, vAccent, vCar;
          flat varying float vSlot;
          varying float vGlow, vUp, vBlur;
          varying vec3 vWheel;
          vec2 turnWheel(vec2 p) { float c = cos(iCar.y), s = sin(iCar.y); return vec2(c * p.x - s * p.y, s * p.x + c * p.y); }`).replace(`#include <beginnormal_vertex>`,`#include <beginnormal_vertex>
          if (aPart.w > 0.5) objectNormal.yz = turnWheel(objectNormal.yz);`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
          if (aPart.w > 0.5) transformed.yz = aPart.yz + turnWheel(transformed.yz - aPart.yz);
          int row = int(iCar.x + 0.5);
          int slot = int(aPart.x + 0.5);
          vPaint = texelFetch(uPalette, ivec2(slot, row), 0);
          if (slot == ${g8.band}) vPaint.rgb = uBands[int(iCar.z)];
          vSecond = texelFetch(uPalette, ivec2(${g8.second}, row), 0).rgb;
          vAccent = texelFetch(uPalette, ivec2(${g8.accent}, row), 0).rgb;
          vCar = position;
          vUp = normal.y;
          // The simplified car merges the wheels, so only the axle is known, not the side.
          vWheel = vec3(abs(position.x) - 0.785, position.yz - aPart.yz);
          vBlur = fract(iCar.z) * 2.0;
          vSlot = aPart.x;
          vGlow = iCar.w;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
          varying vec4 vPaint;
          varying vec3 vSecond, vAccent, vCar;
          flat varying float vSlot;
          varying float vGlow, vUp, vBlur;
          varying vec3 vWheel;
          ${r2}
          ${o2}`).replace(`#include <color_fragment>`,`#include <color_fragment>
          vec3 paint = vPaint.rgb;
          float across = abs(vCar.x);
          if (vSlot < 1.5) {
            // Spine stripe over the nose and the engine cover.
            float edge = fwidth(across) + 1e-4;
            paint = mix(paint, vSecond, (1.0 - smoothstep(0.07 - edge, 0.07 + edge, across)) * step(0.3, vUp));
          } else if (vSlot < 2.5) {
            // Lower part of the sidepods, with a fine line above it.
            float d = vCar.y - 0.3 - 0.06 * vCar.z;
            float edge = fwidth(d) + 1e-4;
            paint = mix(paint, vSecond, 1.0 - smoothstep(-edge, edge, d));
            paint = mix(paint, vAccent, 1.0 - smoothstep(0.012, 0.012 + edge, abs(d)));
          }
          if (abs(vSlot - ${g8.tyre.toFixed(1)}) < 0.5) paint = treadColour(paint, treadWear(vWheel, vBlur).x);
          diffuseColor.rgb = paint;`).replace(`#include <roughnessmap_fragment>`,`float roughnessFactor = vPaint.a;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
          if (abs(vSlot - ${g8.light.toFixed(1)}) < 0.5) {
            vec2 lens = vec2(vCar.x / 0.035, (vCar.y - ${i2.y.toFixed(3)}) / 0.055);
            totalEmissiveRadiance += lampColour(lens, vGlow, fwidth(lens.x) * 2.0);
          }`).replace(`#include <aomap_fragment>`,`
          float shade = mix(0.4, 1.0, smoothstep(0.02, 0.42, vCar.y));
          reflectedLight.indirectDiffuse *= shade;
          reflectedLight.indirectSpecular *= shade;`).replace(`#include <opaque_fragment>`,`if (!(dot(outgoingLight, vec3(1.0)) < 1.0e4)) outgoingLight = diffuseColor.rgb * 0.2;
#include <opaque_fragment>`)},t}locate(e,t,n){let r=this.spline.sample(e.prevS+this.spline.delta(e.prevS,e.s)*t,this.frame),i=H.lerp(e.prevLat,e.lat,t);return n.set(r.x-r.tz*i,this.spline.heightAt(r,i),r.z+r.tx*i)}update(e,t,n,r,i,a){if(this.group.visible=n.cars.length>0,!this.group.visible)return;this.time=(this.time+e)%1e3;let o=0,s=0;for(let c of n.cars){let n=(this.spin[c.index]+t2(c.v/h8)*e)%(Math.PI*2);this.spin[c.index]=n,this.locate(c,t,this.position);let l=this.position.distanceTo(r);if(l>m8)continue;let u=this.frame;this.normal.set(-(u.slope*u.tx-u.bank*u.tz),1,-(u.slope*u.tz+u.bank*u.tx)).normalize();let d=u.heading+H.lerp(c.prevYaw,c.yaw,t);this.forward.set(Math.sin(d),0,Math.cos(d)),this.left.crossVectors(this.normal,this.forward).normalize(),this.forward.crossVectors(this.left,this.normal),this.matrix.makeBasis(this.left,this.normal,this.forward).setPosition(this.position);let f=c.pitting?1:i||c.braking&&c.v>25?a2((this.time*4+c.index*.37)%1):0,p=l<this.detail,m=p?this.near:this.far,h=p?o++:s++;m.setMatrixAt(h,this.matrix),m.geometry.attributes.iCar.setXYZW(h,u6.indexOf(c.livery),n,xy.indexOf(c.compound)+n2(c.v/h8)*.49,f),a.add(this.matrix,f)}this.near.count=o,this.far.count=s;for(let e of[this.near,this.far])e.visible=e.count>0,e.instanceMatrix.needsUpdate=!0,e.geometry.attributes.iCar.needsUpdate=!0}};function b8(e,t,n,r){let i=t-e,a=(i,a)=>{i.deleteAttribute(`uv`),i.translate((e+t)/2,n,r);let o=i.attributes.position.count,s=new Float32Array(o*4);for(let e=0;e<o;e++)s.set([a,n,r,1],e*4);return i.setAttribute(`aPart`,new Ea(s,4)),i};return[a(new El(h8,h8,i,p8,1).rotateZ(Math.PI/2),g8.tyre),a(new El(.29,.29,i+.012,p8,1).rotateZ(Math.PI/2),g8.band),a(new El(.24,.24,i+.024,p8,1).rotateZ(Math.PI/2),g8.rim)]}var x8=2.4,S8=class{choice=`auto`;remaining=0;served=!1;update(e,t,n,r){return t.inPitLane?this.remaining>0?(this.remaining-=e,this.remaining>0?!1:(this.remaining=0,t.freshTyres(this.pick(n,r)),!0)):(!this.served&&t.speed<.5&&(this.served=!0,this.remaining=x8),!1):(this.served=!1,this.remaining=0,!1)}pick(e,t){return this.choice===`auto`?Ey(e.wetness,e.dryLine,t):this.choice}static advice(e,t,n){if(e.inPitLane||n<1)return``;let r=Ty(t.wetness,t.dryLine);return r>.32&&e.compound!==`wet`?`Wet road: pit for wet tyres`:r<.18&&e.compound===`wet`?`Dry line: pit for slicks`:e.tyreWear>.62&&n>1?`${by[e.compound].label} tyres are worn: pit this lap`:``}},C8={Tarmac:0,Kerb:1,Runoff:2,Grass:3,Gravel:4,Pit:5},w8={0:1,1:.93,2:.97,3:.46,4:.5,5:.98},T8={0:.7,1:.48,2:.66,3:.27,4:.44,5:.7},E8={0:.012,1:.016,2:.013,3:.09,4:.34,5:.012},ex=1.4,tx=class{size=128;tile=46;data;constructor(){let e=this.size;this.data=new Uint8Array(e*e);let t=new Float32Array(e*e),n=1337,r=()=>(n=n*16807%0x7fffffff)/0x7fffffff,i=1;for(let n of[4,8,16,32]){let a=Float32Array.from({length:n*n},r);for(let r=0;r<e;r++)for(let o=0;o<e;o++){let s=o/e*n,c=r/e*n,l=Math.floor(s),u=Math.floor(c),d=H.smoothstep(s-l,0,1),f=H.smoothstep(c-u,0,1),p=(e,t)=>a[t%n*n+e%n],m=H.lerp(p(l,u),p(l+1,u),d),h=H.lerp(p(l,u+1),p(l+1,u+1),d);t[r*e+o]+=i*H.lerp(m,h,f)}i*=.5}let a=1/0,o=-1/0;for(let e of t)a=Math.min(a,e),o=Math.max(o,e);for(let e=0;e<t.length;e++)this.data[e]=Math.round((t[e]-a)/(o-a)*255)}bilinear(e,t){let n=this.size,r=(e-Math.floor(e))*n-.5,i=(t-Math.floor(t))*n-.5,a=Math.floor(r),o=Math.floor(i),s=r-a,c=i-o,l=(e,t)=>this.data[(t+n)%n*n+(e+n)%n]/255;return H.lerp(H.lerp(l(a,o),l(a+1,o),s),H.lerp(l(a,o+1),l(a+1,o+1),s),c)}depth(e,t,n){if(n<=.001)return 0;let r=e/this.tile,i=t/this.tile,a=this.bilinear(r,i)*.7+this.bilinear(r*.37+.31,i*.37+.77)*.3,o=.86-n*.36;return H.smoothstep(a,o-.035,o+.06)}},nx=class{spline;puddles=new tx;kerbL;kerbR;runoffL;runoffR;gravelL;gravelR;stackL;stackR;condition={wetness:0,puddles:0,dryLine:0};constructor(e){this.spline=e;let t=e.count,n=()=>new Float32Array(t);this.kerbL=n(),this.kerbR=n(),this.runoffL=n(),this.runoffR=n(),this.gravelL=n(),this.gravelR=n();let r=n(),i=n();for(let n=0;n<t;n++){let a=e.curvature[n],o=H.smoothstep(Math.abs(a),1/420,1/110);if(o<=0)continue;let s=a>0?r:i;for(let e=-30;e<=45;e++){let r=(n+e+t)%t,i=1-H.smoothstep(e<0?-e/30:e/45,.45,1);s[r]=Math.max(s[r],o*i)}}for(let n=0;n<t;n++){let a=e.halfWidth[n],o=e.racingLine[n],s=Math.max(Math.abs(e.curvature[n]),Math.abs(e.curvature[(n+12)%t]),Math.abs(e.curvature[(n-12+t)%t])),c=e=>(1-H.smoothstep(e,2.1,3))*H.smoothstep(s,1/650,.0025);this.kerbR[n]=c(a-o),this.kerbL[n]=c(a+o);let l=e.extentL[n]-a-2,u=e.extentR[n]-a-2;this.runoffL[n]=Math.max(ex,Math.min(r[n]*9,l*.5)),this.runoffR[n]=Math.max(ex,Math.min(i[n]*9,u*.5)),this.gravelL[n]=Math.min(r[n]*14,Math.max(0,l-this.runoffL[n]-2)),this.gravelR[n]=Math.min(i[n]*14,Math.max(0,u-this.runoffR[n]-2));let d=e.pitBlend(n*e.spacing);d>0&&(this.kerbR[n]=0,this.runoffR[n]=Math.max(ex,d*(o8.inner+o8.width-a)),this.gravelR[n]=0)}let a=e=>{let r=n();for(let n=0;n<t;n++)for(let i=-7;i<=7;i++)e[(n+i+t)%t]>5&&(r[n]=1);return l8(r,3,2)};this.stackL=a(this.gravelL),this.stackR=a(this.gravelR)}static createSample(){return{id:C8.Tarmac,grip:1,rolling:.012,water:0,wet:0,bump:0}}sample(e,t,n,r,i,a){let o=Math.floor(this.spline.wrap(t)/this.spline.spacing)%this.spline.count,s=n>0,c=Math.abs(n)-e.halfWidth,l=C8.Tarmac;if(c>0){let e=s?this.kerbR[o]:this.kerbL[o],r=s?this.runoffR[o]:this.runoffL[o],i=s?this.gravelR[o]:this.gravelL[o];l=s&&n>o8.wall&&this.spline.pitBlend(t)>=1&&c<r?C8.Pit:e>.5&&c<1.4?C8.Kerb:c<r?C8.Runoff:c<r+i?C8.Gravel:C8.Grass}a.id=l;let u=this.condition,d=(n-e.racingLine)/1.7,f=u.dryLine*Math.exp(-d*d),p=u.wetness*(1-f),m=l!==C8.Grass&&l!==C8.Gravel?this.puddles.depth(r,i,u.puddles)*(1-f):0;a.wet=p,a.water=m;let h=1-(1-p)*(1-p);a.grip=H.lerp(w8[l],T8[l],h)*(1-.32*m),a.rolling=E8[l]+m*.03;let g=.0011*Math.sin(t*1.93+n)+.0014*Math.sin(t*.71);return l===C8.Kerb?g+=.014+.008*Math.sin(t*7.1):l===C8.Grass?g+=.009*Math.sin(t*1.3+n*2.1)+.006*Math.sin(t*3.7):l===C8.Gravel&&(g+=-.02+.011*Math.sin(t*2.9+n*3.3)),a.bump=g,a}},rx=[`FL`,`FR`,`RL`,`RR`],ix=9.81,ax={mass:800,power:838e3,maxDrive:29e3,liftArea:5,dragArea:1.42,drsDrag:.79,drsLift:.86,towDrag:.68,towLift:.93,gears:[104,146,188,230,272,312,350,388]},ox=ax.mass,sx=3.6,cx=.455,lx=sx*.5449999999999999,ux=sx*cx,dx=.29,fx=.8,px=.77,mx=1050,hx=980,gx=150,_x=2*Math.PI*4.6,vx=.55,yx=ix/(_x*_x),bx=.03,xx=.6125,Sx=.435,Cx=56e3,wx=.57,Tx=1.72,Ex=1.82,e5=12.5,t5=1.55,n5=12e3,r5=4200,i5=ax.gears.map(e=>e/3.6),a5=4600,o5=1.25,s5=1595e4,c5=2.75,l5=.98,u5=18;function d5(e,t,n){return{x:e,y:t,front:n,radius:.36,load:ox*ix/4,slipAngle:0,slipRatio:0,compression:yx,spin:0,tyreTemp:78,wear:0,brakeTemp:220,surface:nx.createSample()}}function f5(){return{x:0,y:0,z:0,yaw:0,pitch:0,roll:0,heave:0,gradX:0,gradZ:0}}var p5=class{wheels;pose=f5();prevPose=f5();frame=u8.createFrame();projection={s:0,lat:0,index:-1};u=0;w=0;yawRate=0;steerAngle=0;steerLock=.36;gear=1;rpm=r5;throttle=0;brake=0;drsOpen=!1;drsAvailable=!1;assists=!0;compound=`medium`;slipstream=0;plankContact=0;gLong=0;gLat=0;inPitLane=!1;impact={strength:0,x:0,y:0};spline;surface;steer=0;heave=yx;heaveVel=0;pitch=0;pitchVel=0;roll=0;rollVel=0;shiftTimer=0;drsHeld=!1;sumFx=0;sumFy=0;constructor(e,t){this.spline=e,this.surface=t,this.wheels=[d5(lx,-.8,!0),d5(lx,fx,!0),d5(-1.6380000000000001,-.77,!1),d5(-1.6380000000000001,px,!1)],this.reset(-60,2.5)}get speed(){return Math.hypot(this.u,this.w)}reset(e,t,n=0){let r=this.spline.sample(e,this.frame);this.pose.x=r.x-r.tz*t,this.pose.z=r.z+r.tx*t,this.pose.yaw=r.heading,this.u=n,this.w=0,this.yawRate=0,this.steer=0,this.heave=yx,this.heaveVel=this.pitch=this.pitchVel=this.roll=this.rollVel=0,this.gear=1,this.drsOpen=!1,this.projection.index=-1,this.updateGround(),this.savePose(),Object.assign(this.prevPose,this.pose)}freshTyres(e=this.compound){this.compound=e;for(let t of this.wheels)t.wear=0,t.tyreTemp=by[e].start}get tyreWear(){let[e,t,n,r]=this.wheels;return Math.max(e.wear,t.wear,n.wear,r.wear)}get tyreGrip(){let e=0;for(let t of this.wheels)e+=Cy(this.compound,t.tyreTemp)*wy(t.wear)*Sy(this.compound,t.surface.wet);return e/4}bump(e,t,n,r,i,a){let o=this.frame;this.pose.x+=o.tx*e-o.tz*t,this.pose.z+=o.tz*e+o.tx*t;let s=Math.sin(this.pose.yaw),c=Math.cos(this.pose.yaw),l=s*o.tx+c*o.tz,u=-s*o.tz+c*o.tx,d=n*l+r*u,f=r*l-n*u;this.u+=d,this.w+=f,this.yawRate+=H.clamp((i*f-a*d)*ox*.1/mx,-.2,.2);let p=Math.hypot(n,r);p>this.impact.strength&&(this.impact.strength=p,this.impact.x=i,this.impact.y=a),this.updateGround()}step(e,t){Object.assign(this.prevPose,this.pose),this.impact.strength=0,this.throttle=H.clamp(t.throttle,0,1),this.brake=H.clamp(t.brake,0,1),this.updateDrs(t),this.updateGearbox(e);let n=1-Math.exp(-e*(Math.abs(t.steer)<Math.abs(this.steer)?14:9));this.steer+=(H.clamp(t.steer,-1,1)-this.steer)*n;for(let t=0;t<2;t++)this.integrate(e/2);this.updateThermals(e),this.updateGround(),this.collideBarriers(),this.savePose()}updateDrs(e){let t=this.projection.s,n=function(e,t){return i8.some(([n,r])=>e.inRange(t,n,r))}(this.spline,t);this.drsAvailable=n&&this.surface.condition.wetness<.25,e.drs&&!this.drsHeld&&this.drsAvailable&&(this.drsOpen=!this.drsOpen),this.drsHeld=e.drs,(!this.drsAvailable||this.brake>.05)&&(this.drsOpen=!1)}updateGearbox(e){this.shiftTimer=Math.max(0,this.shiftTimer-e);let t=Math.abs(this.u),n=i5[this.gear-1];this.shiftTimer===0&&(t>n*.975&&this.gear<8?(this.gear++,this.shiftTimer=.045):this.gear>1&&t<i5[this.gear-2]*.86&&(this.gear--,this.shiftTimer=.045));let r=Math.max(r5+this.throttle*2500*(t<5),t/i5[this.gear-1]*n5);this.rpm+=(Math.min(r,n5*1.02)-this.rpm)*(1-Math.exp(-e*28))}integrate(e){let t=this.frame,n=Math.sin(this.pose.yaw),r=Math.cos(this.pose.yaw),i=this.u*this.u+this.w*this.w,a=Math.abs(this.u),o=xx*ax.liftArea*i*(this.drsOpen?ax.drsLift:1)*(1-(1-ax.towLift)*this.slipstream),s=xx*ax.dragArea*i*(this.drsOpen?ax.drsDrag:1)*(1-(1-ax.towDrag)*this.slipstream),c=this.drsOpen?Sx/ax.drsLift:Sx,l=(this.wheels[0].surface.grip+this.wheels[1].surface.grip)*.5*Tx*Sy(this.compound,this.wheels[0].surface.wet)*(ix+o/ox),u=Math.min(.36,Math.atan(sx*l/Math.max(i,30))+.075);this.steerLock=u;let d=this.steer*u;this.assists&&this.u>8&&(d+=H.clamp(Math.atan2(this.w,this.u)*.5,-.12,.12)),this.steerAngle=d;let f=0,p=0,m=0,h=ix/Math.sqrt(1+t.slope*t.slope)+this.u*this.u*t.vertCurvature;for(let e of this.wheels){let t=(e.front?cx:.5449999999999999)*.5*ox,n=this.heave+this.pitch*e.x+this.roll*e.y+e.surface.bump,r=this.heaveVel+this.pitchVel*e.x+this.rollVel*e.y;e.compression=n,e.load=Math.max(0,t*(_x*_x*n+2*vx*_x*r)),f+=e.load,p-=e.load*e.x,m-=e.load*e.y}p+=o*(c*lx-(1-c)*ux)-this.sumFx*dx,m-=this.sumFy*dx,this.heaveVel+=(h+(o-f)/ox)*e,this.pitchVel+=p/hx*e,this.rollVel+=m/gx*e,this.heave+=this.heaveVel*e,this.pitch+=this.pitchVel*e,this.roll+=this.rollVel*e;let g=this.heave-yx-bx;g>0?(this.plankContact=g*60+Math.max(0,this.heaveVel)*2,this.heave=yx+bx+g*.5,this.heaveVel*=.6):this.plankContact*=Math.exp(-e*30);let _=0;if(this.u<-.3&&this.throttle>0)_=9e3*this.throttle;else if(this.shiftTimer===0){let e=H.clamp(this.rpm/n5,0,1),t=.5+.5*H.smoothstep(e,.3,.86),n=this.gear===8&&a>i5[7]?0:1;_=Math.min(ax.power*t*this.throttle*n/Math.max(a,12),ax.maxDrive)}this.inPitLane&&this.u>80/3.6&&(_=0);let v=this.brake*Cx;this.inPitLane&&this.u>84/3.6&&(v=Math.max(v,14e3)),this.throttle<.05&&a>6&&(v+=2200);let y=0;this.brake>.1&&this.throttle<.05&&this.u<.6&&(v=0,y=this.u>-8?-7e3*this.brake:0),v=Math.min(v,ox*a/e);let b=this.u>=0?-1:1,x=this.wheels[2].load+this.wheels[3].load+1,S=0,C=0,w=0;for(let t of this.wheels){let n=t.front?d:0,r=this.u-this.yawRate*t.y,i=this.w+this.yawRate*t.x,o=Math.atan2(i,Math.max(Math.abs(r),3))-n*(this.u<0?-1:1);t.slipAngle=o;let s=t.load/(ox*ix/4),c=(t.front?Tx:Ex)*t.surface.grip*Sy(this.compound,t.surface.wet)*Cy(this.compound,t.tyreTemp)*wy(t.wear)*H.clamp(1.07-.055*s,.72,1.05)*(1-.25*t.surface.water*H.smoothstep(a,30,80)),l=Math.max(1,c*t.load),u=-l*Math.sin(t5*Math.atan(e5*o)),f=b*v*(t.front?wx:.43000000000000005)*.5;t.front||(f+=(_+y)*t.load/x);let p=Math.abs(f)/l,m;if(this.assists){let e=Math.sqrt(Math.max(.03,1-(u/l)**2*(f>0?.92:.7)));m=Math.sign(f)*Math.min(Math.abs(f),l*.96*e),t.slipRatio=Math.sign(f)*H.clamp(p-.9,0,.12)}else m=Math.sign(f)*Math.min(Math.abs(f),l*(p>1?.9:1)),t.slipRatio=Math.sign(f)*H.clamp((p-1)*1.4,0,1);u*=Math.sqrt(Math.max(.12,1-(m/l)**2));let h=Math.cos(n),g=Math.sin(n),T=m*h-u*g-Math.sign(r)*t.surface.rolling*t.load*Math.min(1,a),E=u*h+m*g;S+=T,C+=E,w+=t.x*E-t.y*T,t.spin+=r*(1+H.clamp(t.slipRatio,-1,1))/t.radius*e}this.sumFx=S,this.sumFy=C;let T=this.pose.gradX*n+this.pose.gradZ*r,E=-this.pose.gradX*r+this.pose.gradZ*n;S+=-s*Math.sign(this.u)-ox*ix*T,C+=-ox*ix*E*H.smoothstep(a,.5,4),a<.4&&this.throttle<.05&&y===0&&(S=-this.u*ox/e),this.assists&&(w-=this.yawRate*900);let D=S/ox+this.yawRate*this.w,O=C/ox-this.yawRate*this.u;this.gLong+=(S/ox/ix-this.gLong)*(1-Math.exp(-e*12)),this.gLat+=(C/ox/ix-this.gLat)*(1-Math.exp(-e*12)),this.u+=D*e,this.w+=O*e,this.yawRate+=w/mx*e;let k=1-H.smoothstep(a,1.5,6);if(k>0){let t=k*(1-Math.exp(-e*14));this.w-=this.w*t,this.yawRate+=(this.u*Math.tan(d)/sx-this.yawRate)*t}this.pose.yaw-=this.yawRate*e;let A=Math.sin(this.pose.yaw),j=Math.cos(this.pose.yaw);this.pose.x+=(this.u*A-this.w*j)*e,this.pose.z+=(this.u*j+this.w*A)*e}updateThermals(e){let t=this.speed,n=by[this.compound];for(let r of this.wheels){let i=Math.abs(Math.sin(r.slipAngle))+Math.abs(r.slipRatio)*.6,a=r.load*t*(i*1.05+.007),o=o5*(.011+22e-5*t)*(1+1.6*r.surface.wet)*(r.tyreTemp-u5);r.tyreTemp+=(a*n.heating/a5-o)*e,r.wear=Math.min(1,r.wear+r.load*t*i*n.wear*(1+(n.dryWear-1)*(1-Math.min(1,r.surface.wet*2.5)))*e/s5);let s=(r.front?wx:.43000000000000005)*.5,c=Math.min(this.brake*Cx*s,r.load*Tx)*Math.max(0,this.u)*.62;r.brakeTemp+=(c/620-(.02+.0016*t)*(r.brakeTemp-u5))*e,r.brakeTemp=Math.min(r.brakeTemp,1150)}}updateGround(){let e=this.pose;this.spline.project(e.x,e.z,this.projection.index,this.projection);let{s:t,lat:n}=this.projection,r=this.spline.sample(t,this.frame);e.y=this.spline.heightAt(r,n);let i=Math.abs(n)<r.halfWidth+1.4?r.bank:-.018*Math.sign(n);e.gradX=r.slope*r.tx-i*r.tz,e.gradZ=r.slope*r.tz+i*r.tx;let a=Math.sin(e.yaw),o=Math.cos(e.yaw),s=a*r.tx+o*r.tz,c=-a*r.tz+o*r.tx;for(let i of this.wheels){let l=e.x+a*i.x-o*i.y,u=e.z+o*i.x+a*i.y,d=n+c*i.x+s*i.y,f=t+s*i.x-c*i.y;this.surface.sample(r,f,d,l,u,i.surface)}this.inPitLane=this.wheels[2].surface.id===C8.Pit&&this.wheels[3].surface.id===C8.Pit}collideBarriers(){let e=this.frame,{s:t,lat:n}=this.projection,r=this.projection.index,i=e.extentR-Math.max(.25,this.surface.stackR[r]),a=-e.extentL+Math.max(.25,this.surface.stackL[r]);this.spline.pitBlend(t)>=1&&(n<o8.wall?i=o8.wall-.25:a=o8.wall+.25);let o=Math.sin(this.pose.yaw),s=Math.cos(this.pose.yaw),c=o*e.tx+s*e.tz,l=-o*e.tz+s*e.tx,u=0,d=0,f=0,p=0;for(let e=0;e<4;e++){let t=e<2?c5:-2.45,r=e%2==0?-.98:l5,o=n+l*t+c*r,s=Math.max(o-i,a-o);s>u&&(u=s,d=o>i?1:-1,f=t,p=r)}if(u<=0)return;this.pose.x+=e.tz*d*u,this.pose.z-=e.tx*d*u;let m=-d*l,h=-d*c,g=(this.u-this.yawRate*p)*m+(this.w+this.yawRate*f)*h;if(g>=0)return;let _=f*h-p*m,v=-1.22*g/(1/ox+_*_/mx),y=-h,b=(this.u-this.yawRate*p)*y+(this.w+this.yawRate*f)*m,x=f*m-p*y,S=H.clamp(-b/(1/ox+x*x/mx),-.18*v,.18*v);this.u+=(v*m+S*y)/ox,this.w+=(v*h+S*m)/ox,this.yawRate+=(_*v+x*S)/mx*.7,this.impact.strength=-g,this.impact.x=f,this.impact.y=p}savePose(){this.pose.pitch=this.pitch,this.pose.roll=this.roll,this.pose.heave=this.heave-yx}},m5=[{id:`off`,label:`Off`},{id:`low`,label:`Low`},{id:`high`,label:`High`}];function h5(e){return m5.some(t=>t.id===e)}var g5={low:{share:.5,hold:.93},high:{share:.72,hold:.85}},_5={low:{speed:1.03,ahead:.05},high:{speed:.93,ahead:.12}},v5=class{steering=`off`;braking=`off`;keepLane=!1;added=0;pilot;constructor(e){this.pilot=e}get active(){return this.steering!==`off`||this.braking!==`off`}apply(e,t){if(this.added=0,!this.active||e.inPitLane)return;let n=e.frame,r=Math.sin(e.pose.yaw)*n.tx+Math.cos(e.pose.yaw)*n.tz,i=Math.abs(e.projection.lat)-n.halfWidth;if(e.u<6||r<.5||i>6)return;let a=H.smoothstep(e.u,6,14);if(this.steering!==`off`){let{share:r,hold:i}=g5[this.steering],o=this.pilot.steerFor(e,(e.projection.lat-n.racingLine)*(this.keepLane?1:i)),s=Math.max(0,(t.steer-o)*Math.sign(t.steer));t.steer+=(o-t.steer)*r*a*(1-.6*H.smoothstep(s,.25,.9))}if(this.braking!==`off`){let{speed:n,ahead:r}=_5[this.braking],i=e.u-this.pilot.profile.at(e.projection.s+e.u*r)*n,o=H.clamp((i-.6)*.28,0,1)*a;o>t.brake&&(this.added=o,t.brake=o),t.throttle=Math.min(t.throttle,H.clamp(.5-i*.35,0,1))}}},y5=class e{value=0;status;fullLockDegrees=25;sensitivity=1;deadzoneDegrees=1;smoothing={still:.085,quick:.03};settling=!1;zero=0;raw=0;pendingCalibration=!0;lastTime=0;rate=0;constructor(){this.status=typeof window<`u`&&`DeviceOrientationEvent`in window?`idle`:`unsupported`}async enable(){if(this.status===`unsupported`||this.status===`active`)return this.status;let e=window.DeviceOrientationEvent;if(typeof e.requestPermission==`function`)try{if(await e.requestPermission()!==`granted`)return this.status=`denied`,this.status}catch{return this.status=`denied`,this.status}return window.removeEventListener(`deviceorientation`,this.onOrientation),window.addEventListener(`deviceorientation`,this.onOrientation),this.pendingCalibration=!0,this.status=`waiting`,this.status}disable(){this.status!==`unsupported`&&(window.removeEventListener(`deviceorientation`,this.onOrientation),this.status=`idle`,this.value=0)}calibrate(){this.pendingCalibration=!0}onOrientation=t=>{if(t.beta===null||t.gamma===null)return;this.status=`active`,this.raw=e.screenTilt(t.beta,t.gamma,e.screenAngle()),this.pendingCalibration&&=(this.zero=this.raw,!1);let n=this.lastTime>0?H.clamp((t.timeStamp-this.lastTime)/1e3,.001,.1):.016;this.lastTime=t.timeStamp,this.settling&&Math.abs(this.raw-this.zero)<20&&(this.zero+=(this.raw-this.zero)*(1-Math.exp(-n/.5))),this.follow(this.raw-this.zero,n)};follow(e,t){let n=Math.max(0,Math.abs(e)-this.deadzoneDegrees)/(this.fullLockDegrees-this.deadzoneDegrees),r=H.clamp(Math.sign(e)*n*this.sensitivity,-1,1);this.rate+=((r-this.value)/.1-this.rate)*(1-Math.exp(-t/.03));let i=H.smoothstep(Math.abs(this.rate),.6,2.6),a=H.lerp(this.smoothing.still,this.smoothing.quick,i);this.value+=(r-this.value)*(1-Math.exp(-t/a))}static shape(e,t){let n=.3+.48*H.smoothstep(t,15,80);return e*(1-n+n*e*e)}static screenAngle(){let e=window.orientation;return screen.orientation?.angle??e??0}static screenTilt(e,t,n){let r=e*H.DEG2RAD,i=t*H.DEG2RAD,a=n*H.DEG2RAD,o=Math.cos(r)*Math.sin(i),s=-Math.sin(r),c=o*Math.cos(a)-s*Math.sin(a),l=Math.abs(o*Math.sin(a)+s*Math.cos(a));return Math.atan2(c,Math.max(.64,l))*H.RAD2DEG}},b5=new Set([`ArrowUp`,`ArrowDown`,`ArrowLeft`,`ArrowRight`,`Space`]),x5=112,S5=class{spline;target;curvature;constructor(e){this.spline=e;let t=e.count;this.target=new Float32Array(t),this.curvature=new Float32Array(t);let n=n=>e.px[n%t]-e.tz[n%t]*e.racingLine[n%t],r=n=>e.pz[n%t]+e.tx[n%t]*e.racingLine[n%t];for(let e=0;e<t;e++){let i=n(e)-n(e+t-6),a=r(e)-r(e+t-6),o=n(e+6)-n(e),s=r(e+6)-r(e),c=Math.hypot(i,a),l=Math.hypot(o,s);this.curvature[e]=Math.asin(H.clamp((i*s-a*o)/(c*l),-1,1))/((c+l)/2)}this.solve(1)}solve(e){let t=this.spline.count,n=this.spline.spacing,r=1.42*e,i=.6125*ax.liftArea/ax.mass;for(let e=0;e<t;e++){let t=Math.abs(this.curvature[e])-r*(i+this.spline.vertCurvature[e]);this.target[e]=t<=1e-5?x5:Math.min(x5,Math.sqrt(r*9.81/t))}for(let e=0;e<2;e++)for(let e=t-1;e>=0;e--){let a=this.target[(e+1)%t],o=Math.min(46,r*(9.81+i*a*a)*.78+.001*a*a);this.target[e]=Math.min(this.target[e],Math.sqrt(a*a+2*o*n))}}at(e){let t=this.spline.wrap(e)/this.spline.spacing,n=Math.floor(t)%this.target.length,r=this.target[n];return r+(this.target[(n+1)%this.target.length]-r)*(t-Math.floor(t))}},C5=class{profile;guide={offset:0,limit:1/0};spline;frame=u8.createFrame();constructor(e){this.spline=e,this.profile=new S5(e)}solve(e){this.profile.solve(e)}steerFor(e,t){let n=Math.max(0,e.u),r=this.spline.sample(e.projection.s+7+n*.32,this.frame),i=r.halfWidth-1.1,a=Math.abs(r.racingLine+t)>i&&t!==0?H.clamp(r.racingLine+t,Math.min(-i,r.racingLine),Math.max(i,r.racingLine)):r.racingLine+t,o=r.x-r.tz*a-e.pose.x,s=r.z+r.tx*a-e.pose.z,c=Math.sin(e.pose.yaw),l=Math.cos(e.pose.yaw),u=o*c+s*l,d=-o*l+s*c,f=Math.max(9,u*u+d*d),p=Math.atan(7.2*d/f)*(1+9e-4*n*n*.25);return H.clamp(p/Math.max(.02,e.steerLock),-1,1)}drive(e,t){let{s:n,lat:r}=e.projection,i=Math.max(0,e.u);t.steer=this.steerFor(e,this.guide.offset);let{halfWidth:a}=this.frame,o=Math.min(this.guide.limit,this.profile.at(n+i*.06)*(1-.012*Math.abs(this.guide.offset)))-i;t.throttle=o>0?H.clamp(.25+o*.35,0,1):0,t.brake=o<-.6?H.clamp(-o*.28,0,1):0,Math.abs(r)>a+1&&(t.throttle=Math.min(t.throttle,.5)),t.drs=e.drsAvailable&&!e.drsOpen&&t.throttle>.9&&Math.abs(t.steer)<.3}},w5=class{state={steer:0,throttle:0,brake:0,drs:!1};gyro=new y5;autopilot;aids;autopilotOn=!1;steerMode=`touch`;touch={steer:0,throttle:0,brake:0,drs:!1};keys=new Set;listeners=[];keySteer=0;keyThrottle=0;keyBrake=0;constructor(e){this.autopilot=new C5(e),this.aids=new v5(this.autopilot),window.addEventListener(`keydown`,this.onKeyDown),window.addEventListener(`keyup`,e=>this.keys.delete(e.code)),window.addEventListener(`blur`,()=>this.keys.clear())}onAction(e){this.listeners.push(e)}emit(e){for(let t of this.listeners)t(e)}onKeyDown=e=>{e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||(b5.has(e.code)&&e.preventDefault(),e.repeat||(e.code===`KeyC`?this.emit(`camera`):e.code===`KeyM`?this.emit(`map`):e.code===`KeyR`?this.emit(`reset`):e.code===`Tab`||e.code===`KeyH`?(e.preventDefault(),this.emit(`panel`)):(e.code===`KeyP`||e.code===`Escape`)&&this.emit(`pause`)),this.keys.add(e.code))};down(...e){return e.some(e=>this.keys.has(e))}update(e,t){let n=this.state;if(this.autopilotOn)return this.autopilot.drive(t,n),n;let r=+!!this.down(`ArrowRight`,`KeyD`)-!!this.down(`ArrowLeft`,`KeyA`),i=r===0?7:Math.sign(r)===Math.sign(this.keySteer)?3.6:9;this.keySteer=T5(this.keySteer,r,i*e),this.keyThrottle=T5(this.keyThrottle,+!!this.down(`ArrowUp`,`KeyW`),6*e),this.keyBrake=T5(this.keyBrake,+!!this.down(`ArrowDown`,`KeyS`),8*e);let a=this.touch.steer;return this.steerMode===`tilt`&&this.gyro.status===`active`&&(a=y5.shape(this.gyro.value,t.u)),n.steer=H.clamp(this.keySteer+a,-1,1),n.throttle=Math.max(this.keyThrottle,this.touch.throttle),n.brake=Math.max(this.keyBrake,this.touch.brake),n.drs=this.down(`Space`,`KeyF`)||this.touch.drs,this.aids.apply(t,n),n}};function T5(e,t,n){return e<t?Math.min(t,e+n):Math.max(t,e-n)}var E5={relaxed:{label:`Relaxed`,pace:.86},fast:{label:`Fast`,pace:.93},pro:{label:`Pro`,pace:.99}},e7={spread:.035,drift:.012,mistake:.09,mistakeDry:.6,mistakeWet:.42,pitWear:.7,sidestep:3.4,berth:2.45},t7=5.3,n7=1.95,r7=.16,i7=79/3.6,a7=o8.inner+1.9,o7=o8.inner+o8.width-2.4,s7=9.81,c7=.6125,l7=class{livery;index;pace;s=0;lat=0;v=0;total=0;pitting=!1;prevS=0;prevLat=0;yaw=0;prevYaw=0;compound=`medium`;wear=0;stops=0;tow=0;braking=!1;offset=0;passing=0;boxTime=0;boxed=!1;reaction=0;constructor(e,t,n){this.livery=e,this.index=t,this.pace=n}},u7=class e{cars=[];profile;laps=5;spline;frame=u8.createFrame();solved=1;clock=0;running=!1;started=0;constructor(e){this.spline=e,this.profile=new S5(e)}build(e,t){this.cars.length=0,e.forEach((n,r)=>{let i=e.length>1?r/(e.length-1):0;this.cars.push(new l7(n,r,E5[t].pace+e7.spread*(.5-i)))})}place(e,t,n,r=0){e.s=e.prevS=this.spline.wrap(t),e.lat=e.prevLat=n,e.v=r,e.total=t,e.yaw=e.prevYaw=e.offset=e.passing=e.tow=e.wear=e.stops=e.boxTime=0,e.pitting=e.boxed=e.braking=!1,e.offset=n-this.spline.sample(t,this.frame).racingLine,e.reaction=.16+.3*b2.hash(e.index*7+3)}release(){this.running=!0,this.started=this.clock}stop(){this.running=!1}prepare(e){let t=Ty(e.wetness,e.dryLine),n=(1-.36*t)*Math.max(Sy(`wet`,t),Sy(`medium`,t));return Math.abs(n-this.solved)>.02&&(this.solved=n,this.profile.solve(n)),t}step(e,t,n){this.clock+=e;let r=this.prepare(t);for(let i of this.cars)i.prevS=i.s,i.prevLat=i.lat,i.prevYaw=i.yaw,this.running&&this.clock-this.started>i.reaction&&this.drive(i,e,r,t,n);this.separate();for(let t of this.cars){let n=this.spline.delta(t.prevS,t.s);t.total+=n;let r=t.v>4?-Math.atan2((t.lat-t.prevLat)/e,t.v):0;t.yaw+=(H.clamp(r,-.35,.35)-t.yaw)*(1-Math.exp(-e*9))}}drive(e,t,n,r,i){let a=this.spline.sample(e.s,this.frame),o=e.pitting?this.spline.pitBlend(e.s):0,s=a.halfWidth-1.15,c=(1-.36*n)*Sy(e.compound,n)*wy(e.wear),l=e7.drift*b2.fbm2(this.clock*.021,e.index*13.7,2),u=b2.simplex2(this.clock*.09,e.index*29.3+50),d=H.lerp(e7.mistakeDry,e7.mistakeWet,n),f=H.smoothstep(u,d,d+.25),p=Math.max(0,Math.abs(e.offset)-.6),m=(e.pace+l)*Math.sqrt(c/this.solved)*(1-e7.mistake*f)*(1-.007*p),h=this.profile.at(e.s+e.v*.02)*m,g=1/0,_=null,v=0;for(let t=-1;t<this.cars.length;t++){let n=t<0?i:this.cars[t];if(!n||n===e||n.pitting!==e.pitting)continue;let r=this.spline.delta(e.s,n.s);if(r<=0||r>60)continue;let a=Math.abs(n.lat-e.lat);v=Math.max(v,d7(r,a,e.v)),a<2.2&&r<g&&(g=r,_=n)}e.tow+=(v-e.tow)*(1-Math.exp(-t*4));let y=.3*b2.simplex2(this.clock*.05,e.index*5.1+9)+Math.sign(a.racingLine)*-1.3*f;if(_){let t=e.v-_.v;g<12.3+Math.max(0,t)*1.7&&!e.pitting&&(e.passing!==0&&this.free(e,_.lat+e.passing*e7.berth,i)||(e.passing=this.chooseSide(e,_,s,i)),e.passing!==0&&(y=_.lat+e.passing*e7.berth-a.racingLine)),g<19.3+Math.max(0,t)*1.3&&(h=Math.min(h,Math.max(0,_.v+(g-t7-1.6)*.9)))}else if(e.passing!==0){let t=this.beside(e,i);t?y=t.lat+e.passing*e7.berth-a.racingLine:e.passing=0}let b=H.clamp(a.racingLine+y,-s,s)-a.racingLine,x=H.clamp((b-e.offset)*1.8,-e7.sidestep,e7.sidestep)*H.smoothstep(e.v,2,22);if(e.offset+=x*t,this.pit(e,t,n,r))return;e.pitting&&(h=Math.min(h,this.pitSpeed(e)));let S=c7*ax.liftArea*e.v*e.v,C=n<.25&&this.inDrs(e.s),w=c7*ax.dragArea*e.v*e.v*(C?ax.drsDrag:1)*(1-(1-ax.towDrag)*e.tow);if(e.v<h){let n=.961*c*(ax.mass*s7+S),r=(Math.min(n,ax.maxDrive,ax.power*.97/Math.max(e.v,12))-w)/ax.mass-s7*a.slope;e.v=Math.min(h,e.v+r*t),e.braking=!1}else{let n=Math.min(e.v-h,(8+.0105*e.v*e.v)*c*1.25*t);e.braking=n>3*t,e.v-=n}e.v=H.clamp(e.v,0,ax.gears[7]/3.6),this.advance(e,t,o);let T=by[e.compound],E=T.wear*(1+(T.dryWear-1)*(1-Math.min(1,n*2.5)));e.wear=Math.min(1,e.wear+e.v*t*E*.8*(1+.25*b2.hash(e.index+90))/(this.spline.length*11))}advance(e,t,n){e.s=this.spline.wrap(e.s+e.v*t);let r=this.spline.sample(e.s,this.frame),i=r.halfWidth-1.05,a=H.clamp(r.racingLine+e.offset,-i,i),o=e.boxed||this.toBox(e)<24?o7:a7;if(n>0){let r=n*n*(3-2*n),i=H.lerp(a,o,r);e.lat+=H.clamp(i-e.lat,-9*t,9*t)}else e.lat+=H.clamp(a-e.lat,-12*t,12*t)}inDrs(e){for(let t of i8)if(this.spline.inRange(e,t[0],t[1]))return!0;return!1}toBox(e){if(e.stops>0&&e.boxed)return 1/0;let t=o8.start+o8.taper+26+e.index*14,n=this.spline.delta(e.s,t);return n<-1?1/0:n}pitSpeed(e){let t=this.spline.delta(e.s,o8.start+8);if(t>0)return Math.sqrt(i7*i7+48*t);let n=this.toBox(e);return n===1/0?i7:Math.min(i7,Math.sqrt(18*Math.max(0,n))+.4)}pit(e,t,n,r){if(!e.pitting){let t=this.laps-Math.floor(e.total/this.spline.length)-1;return this.spline.inRange(e.s,6300,6500)&&t>0&&e.total>0&&(Ey(r.wetness,r.dryLine)===`wet`!=(e.compound===`wet`)||e.wear>e7.pitWear&&t>1)&&(e.pitting=!0,e.boxed=!1,e.passing=0),!1}if(e.boxTime>0){if(e.boxTime-=t,e.boxTime<=0){let t=this.laps-Math.floor(e.total/this.spline.length);e.compound=n>.27?`wet`:Ey(r.wetness,r.dryLine,t),e.wear=0,e.stops++,e.boxed=!0}return e.boxTime>0}return!e.boxed&&this.toBox(e)<.8?(e.v=0,e.boxTime=2.3+1.1*b2.hash(e.index*31+e.stops),!0):(e.boxed&&this.spline.inRange(e.s,o8.end,o8.end+200)&&(e.pitting=e.boxed=!1,e.offset=e.lat-this.spline.sample(e.s,this.frame).racingLine),!1)}free(e,t,n){let r=this.frame;if(Math.abs(t)>r.halfWidth-1.05)return!1;for(let r=-1;r<this.cars.length;r++){let i=r<0?n:this.cars[r];if(!i||i===e||i.pitting)continue;let a=this.spline.delta(e.s,i.s);if(a>-6.8&&a<10.3&&Math.abs(i.lat-t)<n7)return!1}return!0}chooseSide(e,t,n,r){let i=t.lat-e7.berth,a=t.lat+e7.berth,o=this.spline.sample(e.s+60+e.v,this.frame).curvature;this.spline.sample(e.s,this.frame);let s=i>-n&&this.free(e,i,r),c=a<n&&this.free(e,a,r);return s&&c?Math.abs(a-e.lat)-Math.abs(i-e.lat)-o*400<0?1:-1:s?-1:+!!c}beside(e,t){for(let n=-1;n<this.cars.length;n++){let r=n<0?t:this.cars[n];if(!r||r===e||r.pitting)continue;let i=this.spline.delta(e.s,r.s);if(Math.abs(i)<7.8&&Math.abs(r.lat-e.lat)<e7.berth+1.4)return r}return null}separate(){let e=this.cars.length;for(let t=0;t<e;t++){let n=this.cars[t];for(let r=t+1;r<e;r++){let e=this.cars[r],t=this.spline.delta(n.s,e.s);if(Math.abs(t)>=t7)continue;let i=e.lat-n.lat,a=n7-Math.abs(i);if(a<=0)continue;let o=t7-Math.abs(t);if(o<1.2||n.pitting||e.pitting){let r=t>0?n:e,i=t>0?e:n;r.v=Math.min(r.v,i.v*.985),r.s=this.spline.wrap(r.s-Math.min(o,r7))}else{let r=i>=0?1:-1;this.shift(n,-r*a*.5),this.shift(e,r*a*.5);let s=n7-Math.abs(e.lat-n.lat);if(s>.02){let i=t>0?n:e,a=t>0?e:n;i.v=Math.min(i.v,a.v*.97),o<2.6?i.s=this.spline.wrap(i.s-Math.min(o,r7)):this.shift(i,(i===n?-r:r)*s,!0)}}}}}shift(e,t,n=!1){let r=this.spline.sample(e.s,this.frame).halfWidth+(n?1.4:-.95),i=H.clamp(e.lat+t,-r,r);e.offset+=i-e.lat,e.lat=i}collide(e){let t=0,n=e.projection,r=e.frame,i=Math.sin(e.pose.yaw),a=Math.cos(e.pose.yaw),o=i*r.tx+a*r.tz,s=-i*r.tz+a*r.tx,c=(Math.abs(o)*t7+Math.abs(s)*n7)/2,l=(Math.abs(o)*n7+Math.abs(s)*t7)/2;for(let r of this.cars){let i=this.spline.delta(n.s,r.s),a=r.lat-n.lat,u=c+t7/2-Math.abs(i),d=l+n7/2-Math.abs(a);if(u<=0||d<=0)continue;let f=e.u*o-e.w*s,p=e.u*s+e.w*o,m=d<u*.8,h=m?a>=0?1:-1:i>=0?1:-1,g=r.v*-Math.sin(r.yaw),_=m?(p-g)*h:(f-r.v)*h,v=_>0?.6*_:0;t=Math.max(t,_);let y=m?H.clamp(i/2,-2,2):t7/2*h,b=m?n7/2*h:H.clamp(a/2,-.8,.8),x=y*o+b*s,S=b*o-y*s;m?(e.bump(0,-h*d*.5,0,-h*v,x,S),this.shift(r,h*d*.5,!0),r.v*=1-Math.min(.03,v*.004)):(e.bump(-h*u*.5,0,-h*v,0,x,S),r.s=this.spline.wrap(r.s+h*u*.5),r.v=Math.max(0,r.v+h*v))}return t}guide(e,t){let n=this.spline.sample(e.s,this.frame),r=n.halfWidth-1.3,i=1/0,a=null;for(let t of this.cars){let r=this.spline.delta(e.s,t.s),o=Math.abs(t.lat-e.lat);t.pitting||r<-6.3||r>=i||(r>t7?o>2.3&&Math.abs(t.lat-n.racingLine)>2.3:o>4.5)||(i=r,a=t)}t.limit=1/0;let o=0;if(a&&i<19.3+Math.max(0,e.v-a.v)*2.2){let s=a.lat+e7.berth+.4,c=a.lat-e7.berth-.4,l=s>r?-1:c<-r||e.lat>=a.lat?1:-1;o=H.clamp(l>0?s:c,-r,r)-n.racingLine,!(Math.abs(a.lat-e.lat)>2.2)&&i>0&&(t.limit=Math.max(0,a.v+(i-t7-2)*.7))}t.offset+=H.clamp(o-t.offset,-.025,.025)}playerTow(e){let t=0;for(let n of this.cars){if(n.pitting)continue;let r=this.spline.delta(e.s,n.s);r>0&&r<60&&(t=Math.max(t,d7(r,Math.abs(n.lat-e.lat),e.v)))}return t}qualify(t){let n=this.prepare(t),r=new e(this.spline);return r.solved=this.solved,r.profile.solve(this.solved),r.laps=1,this.cars.map(e=>{let i=new l7(e.livery,e.index,e.pace);r.cars.length=0,r.cars.push(i),r.place(i,-700,r.spline.sample(-700,r.frame).racingLine,60),i.compound=n>.27?`wet`:`soft`,i.reaction=-1,r.clock=400+e.index*37,r.release();let a=.025,o=0;for(let e=0;e<16e3;e++){let e=i.total;if(r.step(a,t,null),i.total>=this.spline.length)return o+a*((this.spline.length-e)/(i.total-e));i.total>0&&(o+=e<0?a*(i.total/(i.total-e)):a)}return 1/0})}};function d7(e,t,n){return e<3||e>55?0:H.smoothstep(n,28,62)*(1-H.smoothstep(e,10,55))*(1-H.smoothstep(t,.7,2))}var f7=[3,5,10,20],p7=50,m7=.85,h7=class{livery;car;racer;grid=0;position=0;qualifying=1/0;bestLap=0;finish=0;laps=0;lapStart=0;marks=new Float32Array;lastMark=-1;constructor(e,t,n){this.livery=e,this.racer=t,this.car=n}reset(e){this.bestLap=this.finish=this.laps=this.lapStart=0,this.marks=new Float32Array(Math.ceil(e/p7)+4),this.lastMark=-1}track(e,t,n,r){let i=this.racer.total;if(i<=e)return!1;let a=r=>t-n*((i-r)/(i-e));for(let e=this.lastMark+1;e*p7<=i&&e<this.marks.length;e++)this.marks[e]=a(e*p7),this.lastMark=e;let o=(this.laps+1)*r;if(i<o)return!1;this.laps++;let s=a(o),c=s-this.lapStart;return(this.bestLap===0||c<this.bestLap)&&(this.bestLap=c),this.lapStart=s,!0}get crossed(){return this.lapStart}timeAt(e){if(e<0)return-1;let t=e/p7,n=Math.floor(t);return n+1>this.lastMark?-1:this.marks[n]+(this.marks[n+1]-this.marks[n])*(t-n)}},g7=class{phase=`idle`;settings={laps:5,qualifying:!0,weather:`dry`,level:`relaxed`};field;order=[];time=0;lights=0;stops=0;player=null;assisted=!1;spline;events;racer={s:0,lat:0,v:0,total:0,pitting:!1};before=[];gridTime=0;hold=0;races=0;flag=!1;sortTimer=0;contactTimer=0;constructor(e,t){this.spline=e,this.events=t,this.field=new u7(e)}get active(){return this.phase!==`idle`}get raceOn(){return this.phase===`grid`||this.phase===`racing`||this.phase===`finished`}get locked(){return this.phase===`grid`}get lapsLeft(){return this.phase===`racing`&&this.player?this.settings.laps-this.player.laps-1:1/0}start(e,t,n,r){this.settings=e,this.assisted=!1,this.races++;let i=n.filter(e=>e!==t),a=e=>b2.hash(n.indexOf(e)*17+this.races*101);i.sort((e,t)=>a(e)-a(t)),this.field.build(i,e.level),this.player=new h7(t,this.racer,null),this.order.length=0,this.order.push(this.player,...this.field.cars.map(e=>new h7(e.livery,e,e)));let o=this.field.qualify(r);for(let e of this.order)e.car&&(e.qualifying=o[e.car.index]);if(!e.qualifying){this.toGrid(r);return}this.time=300,this.setPhase(`qualifying`),this.rank((e,t)=>e.qualifying-t.qualifying);let s=this.spline.length-700;this.events.place(s,NaN,62),this.events.message(`Qualifying: set a flying lap`,`info`,6)}quit(){this.field.stop(),this.field.cars.length=0,this.order.length=0,this.player=null,this.lights=0,this.setPhase(`idle`)}qualified(e,t,n){this.phase===`qualifying`&&this.player&&(t&&e<this.player.qualifying&&(this.player.qualifying=e),this.rank((e,t)=>e.qualifying-t.qualifying),this.time<=0?this.toGrid(n):t?this.events.message(`P${this.player.position} on the grid`,this.player.position<=3?`good`:`info`,6):this.events.message(`Lap deleted: track limits`,`warn`,5))}toGrid(e){let t=this.player;if(!t)return;this.rank((e,t)=>e.qualifying-t.qualifying),this.field.laps=this.settings.laps,this.field.stop();let n=this.settings.laps*this.spline.length;this.order.forEach((t,r)=>{t.grid=r+1,t.reset(n);let i=-14-r*8,a=r%2==0?2.5:-2.5;t.car?(this.field.place(t.car,i,a),t.car.compound=Ey(e.wetness,e.dryLine,this.settings.laps)):(this.events.place(this.spline.wrap(i),a,0),this.racer.s=this.spline.wrap(i),this.racer.lat=a,this.racer.v=0,this.racer.total=i)}),this.flag=!1,this.stops=0,this.time=0,this.lights=0,this.gridTime=0,this.hold=.7+1.5*b2.hash(this.races*53+11),this.setPhase(`grid`),this.events.message(`You start P${t.grid}`,`info`,4)}update(e,t,n){if(this.phase===`idle`||!this.player)return;if(this.phase===`qualifying`){let t=this.time;this.time=Math.max(0,this.time-e),t>0&&this.time===0&&this.events.message(`Time is up: finish this lap`,`info`,6);return}if(this.phase===`grid`){this.gridTime+=e;let t=this.gridTime-1.4;if(this.lights=Math.max(0,Math.min(5,Math.ceil(t/m7))),this.field.step(e,n,this.racer),t<4*m7+this.hold+.3)return;this.lights=0,this.field.release(),this.setPhase(`racing`),this.events.message(`Go`,`good`,1.6);return}let r=this.racer,i=t.frame,a=Math.sin(t.pose.yaw),o=Math.cos(t.pose.yaw);this.before.length=this.order.length;for(let e=0;e<this.order.length;e++)this.before[e]=this.order[e].racer.total;r.total+=this.spline.delta(r.s,t.projection.s),r.s=t.projection.s,r.lat=t.projection.lat,r.v=t.u*(a*i.tx+o*i.tz)-t.w*(-a*i.tz+o*i.tx),r.pitting=t.inPitLane,this.field.step(e,n,r),this.contactTimer=Math.max(0,this.contactTimer-e),this.field.collide(t)>5&&this.contactTimer===0&&(this.contactTimer=4,this.events.message(`Contact`,`warn`,1.5));let s=this.field.playerTow(r);t.slipstream+=(s-t.slipstream)*(1-Math.exp(-e*4)),this.time+=e;let c=this.spline.length,l=null;for(let t=0;t<this.order.length;t++){let n=this.order[t];n.finish>0||!n.track(this.before[t],this.time,e,c)||(n.laps>=this.settings.laps||this.flag?(n.finish=n.crossed,this.flag=!0,n===this.player&&(l=n)):n===this.player&&n.laps===this.settings.laps-1&&this.events.message(`Last lap`,`info`,5))}this.sortTimer-=e,(this.sortTimer<=0||l)&&(this.sortTimer=.1,this.rank(this.byRace)),l&&this.phase===`racing`&&(this.setPhase(`finished`),this.events.message(l.position===1?`You win!`:`You finish P${l.position}`,l.position<=3?`good`:`info`,8))}rank(e){let t=this.order;for(let n=1;n<t.length;n++){let r=t[n],i=n-1;for(;i>=0&&e(t[i],r)>0;)t[i+1]=t[i],i--;t[i+1]=r}for(let e=0;e<t.length;e++)t[e].position=e+1}lapsAtFlag(e){return e.finish>0?e.laps:this.flag?Math.min(this.settings.laps,e.laps+1):this.settings.laps}byRace=(e,t)=>{if(e.finish===0&&t.finish===0)return t.racer.total-e.racer.total;let n=this.lapsAtFlag(t)-this.lapsAtFlag(e);return n===0?e.finish>0&&t.finish>0?e.finish-t.finish:e.finish>0?-1:1:n};gap(e,t){let n=e.racer.total>=t.racer.total?t:e,r=n===t?e:t,i=r.timeAt(n.racer.total),a=i<0?(r.racer.total-n.racer.total)/Math.max(20,n.racer.v):Math.max(0,this.time-i);return r===e?a:-a}results(){let e=this.order[0];if(!e)return[];let t=this.settings.laps*this.spline.length,n=e=>e.finish||this.time+(t-e.racer.total)/Math.max(35,e.racer.total/Math.max(1,this.time)),r=n(e);return this.order.map(t=>{let i=this.lapsAtFlag(e)-this.lapsAtFlag(t),a=Math.max(0,n(t)-r);return{position:t.position,livery:t.livery,player:t.car===null,bestLap:t.bestLap,grid:t.grid,stops:t.car?t.car.stops:this.stops,time:t===e?function(e){let t=Math.floor(e),n=Math.floor(t/3600),r=Math.floor(t/60)%60;return`${n>0?`${n}:${String(r).padStart(2,`0`)}`:r}:${String(t%60).padStart(2,`0`)}.${String(Math.floor((e-t)*10))}`}(r):i>0?`+${i} lap${i>1?`s`:``}`:`+${a.toFixed(1)}`}})}setPhase(e){this.phase=e,this.events.phase(e)}},_7=`spa-racer.records.v1`,v7=class{races={};constructor(){try{let e=JSON.parse(localStorage.getItem(_7)??`{}`);for(let[t,n]of Object.entries(e))n.starts>0&&n.best>0&&(this.races[t]=n)}catch{}}get(e,t){return this.races[`${e}-${t}`]??null}add(e,t,n){let r=this.races[`${e}-${t}`]??={starts:0,wins:0,podiums:0,best:n};r.starts++,n===1&&r.wins++,n<=3&&r.podiums++,r.best=Math.min(r.best,n);try{localStorage.setItem(_7,JSON.stringify(this.races))}catch{}return r}},y7=10,b7=`spa-racer.best-laps.v2`,x7=[0,0,0],S7=class{lap=0;time=0;lastLap=0;bestLap=0;sectors=[0,0,0];sectorColour=[`none`,`none`,`none`];sector=0;delta=0;hasDelta=!1;lapValid=!0;offTrack=!1;running=!1;onLapStart=()=>void 0;onLapFinish=()=>void 0;spline;trace;bestTrace;bestSectors=[0,0,0];records={};category=`solo-dry`;uniform=!0;prevS=0;progress=0;sectorStart=0;lastBin=-1;constructor(e){this.spline=e;let t=Math.ceil(e.length/y7)+1;this.trace=new Float32Array(t),this.bestTrace=new Float32Array(t),this.load()}setCategory(e){e!==this.category&&(this.category=e,this.uniform=!1,this.show())}show(){let e=this.records[this.category];this.bestLap=e?.time??0,this.bestSectors.splice(0,3,...e?.sectors??x7),this.bestTrace.fill(0),e&&this.bestTrace.set(e.trace)}restart(e){this.prevS=e,this.running=!1,this.time=0,this.progress=0,this.hasDelta=!1,this.clearLap()}clearLap(){this.sectors.fill(0),this.sectorColour.fill(`none`),this.sector=0,this.sectorStart=0,this.lapValid=!0,this.uniform=!0,this.lastBin=-1}update(e,t){let n=t.projection.s,r=this.spline.delta(this.prevS,n);if(this.offTrack=!t.inPitLane&&t.wheels.every(e=>e.surface.id!==C8.Tarmac&&e.surface.id!==C8.Kerb),this.offTrack&&this.running&&t.speed>8&&(this.lapValid=!1),this.running&&(this.time+=e,this.progress+=r),r>0&&this.prevS>this.spline.length*.75&&n<this.spline.length*.25){let t=r>1e-6?n/r*e:0;this.running&&this.progress>this.spline.length*.9&&this.sector===2&&this.finishLap(this.time-t),this.clearLap(),this.running=!0,this.lap++,this.time=t,this.progress=n,this.onLapStart(t)}else this.running&&this.updateSplits(n);this.prevS=n}updateSplits(e){this.sector<2&&e>a8[this.sector]&&this.progress>a8[this.sector]*.9&&(this.closeSector(this.sector,this.time),this.sector++);let t=Math.floor(e/y7);if(t>this.lastBin&&t-this.lastBin<12){for(let e=this.lastBin+1;e<=t;e++)this.trace[e]=this.time;this.lastBin=t}let n=e/y7,r=this.bestTrace[t]??0,i=this.bestTrace[t+1]??0;this.hasDelta=this.bestLap>0&&i>0,this.hasDelta&&(this.delta=this.time-(r+(i-r)*(n-t)))}closeSector(e,t){let n=t-this.sectorStart;this.sectors[e]=n,this.sectorStart=t;let r=this.bestSectors[e];this.sectorColour[e]=r===0||n<r?`best`:`slower`}finishLap(e){if(this.closeSector(2,e),this.lastLap=e,this.onLapFinish(e,this.lapValid),this.lapValid&&this.uniform){for(let e of[0,1,2])(this.bestSectors[e]===0||this.sectors[e]<this.bestSectors[e])&&(this.bestSectors[e]=this.sectors[e]);if(this.bestLap===0||e<this.bestLap){this.bestLap=e,this.bestTrace.set(this.trace);for(let t=this.lastBin+1;t<this.bestTrace.length;t++)this.bestTrace[t]=e;this.save()}}}save(){this.records[this.category]={time:this.bestLap,sectors:[...this.bestSectors],trace:Array.from(this.bestTrace,e=>Math.round(e*1e3)/1e3)};try{localStorage.setItem(b7,JSON.stringify(this.records))}catch{}}load(){try{let e=localStorage.getItem(b7);if(!e)return;for(let[t,n]of Object.entries(JSON.parse(e)))n.trace.length===this.bestTrace.length&&n.time>0&&(this.records[t]=n);this.show()}catch{}}};function C7(e){if(!(e>0))return`--:--.---`;let t=Math.round(e*1e3);return`${Math.floor(t/6e4)}:${String(Math.floor(t/1e3)%60).padStart(2,`0`)}.${String(t%1e3).padStart(3,`0`)}`}var w7=5,T7=class{onGrid=()=>void 0;board=document.createElement(`div`);rows=[];lights=document.createElement(`div`);gridButton=document.createElement(`button`);timer=0;shown=-1;constructor(e){this.board.className=`board`,this.board.hidden=!0;for(let e=0;e<w7;e++){let e=document.createElement(`div`),[t,n,r,i]=[`b`,`i`,`span`,`span`].map(t=>e.appendChild(document.createElement(t)));i.className=`gap`,this.board.appendChild(e),this.rows.push({root:e,position:t,chip:n,name:r,gap:i})}this.lights.className=`lights`,this.lights.setAttribute(`role`,`img`),this.lights.setAttribute(`aria-label`,`Start lights`),this.lights.hidden=!0;for(let e=0;e<5;e++)this.lights.appendChild(document.createElement(`i`));this.gridButton.className=`to-grid`,this.gridButton.textContent=`To the grid`,this.gridButton.hidden=!0,this.gridButton.addEventListener(`click`,()=>this.onGrid()),e.append(this.board,this.lights,this.gridButton)}refresh(){this.timer=0}update(e,t){let n=t.phase===`grid`;if(this.lights.hidden=!n,n&&this.shown!==t.lights&&(this.shown=t.lights,[...this.lights.children].forEach((e,n)=>e.classList.toggle(`on`,n<t.lights))),this.timer-=e,this.timer>0)return;this.timer=.25,this.board.hidden=!t.active,this.gridButton.hidden=t.phase!==`qualifying`;let r=t.player;if(!r)return;let i=t.order.length,a=Math.min(Math.max(1,r.position-3),i-w7+1);this.rows.forEach((e,n)=>{let i=t.order[n===0?0:a+n-1];e.root.classList.toggle(`me`,i===r),e.root.classList.toggle(`cut`,n===0&&a>1),E7(e.position,String(i.position)),E7(e.name,i.car===null?`YOU`:l6[i.livery].name.replace(/\s/g,``).slice(0,3).toUpperCase()),e.chip.style.background=l6[i.livery].coats.body.color,E7(e.gap,this.gap(t,i,r))})}gap(e,t,n){if(e.phase===`qualifying`)return Number.isFinite(t.qualifying)?C7(t.qualifying):`no time`;if(e.phase===`grid`)return``;if(t.racer.pitting)return`pit`;if(t===n)return t.finish>0?`finished`:``;let r=e.gap(t,n);return`${r>=0?`−`:`+`}${Math.abs(r).toFixed(1)}`}};function E7(e,t){e.textContent!==t&&(e.textContent=t)}var e9={dry:{label:`Dry`,rain:0,cover:.15,storm:0,fog:32e-5,hold:150,next:`drizzle`},drizzle:{label:`Drizzle`,rain:.35,cover:.85,storm:.45,fog:85e-5,hold:60,next:`heavy`},heavy:{label:`Heavy rain`,rain:1,cover:1,storm:1,fog:.0019,hold:100,next:`drying`},drying:{label:`Drying line`,rain:0,cover:.62,storm:.2,fog:7e-4,hold:140,next:`dry`}},t9=class{state=`dry`;auto=!1;rain=0;cover=e9.dry.cover;storm=0;fogDensity=e9.dry.fog;gust=0;clock=0;timer=0;condition;constructor(e){this.condition=e}get label(){return e9[this.state].label}get wetTyres(){return this.condition.wetness>.3}set(e){this.state=e,this.timer=0}snap(e){this.set(e);let t=e9[e];this.rain=t.rain,this.cover=t.cover,this.storm=t.storm,this.fogDensity=t.fog;let n=this.condition;[n.wetness,n.puddles,n.dryLine]={dry:[0,0,0],drizzle:[.6,.3,0],heavy:[1,1,0],drying:[.75,.5,.85]}[e]}get shower(){return H.clamp(this.rain*(.86+.42*this.gust),0,1)}fogAt(e,t){let n=b2.fbm3(e/520,t/520,this.clock*.014,2);return this.fogDensity*(1+.75*n*Math.max(this.storm,this.cover*.4))}update(e){this.timer+=e,this.clock+=e,this.gust=b2.fbm2(this.clock*.16,3.7,3),this.auto&&this.timer>e9[this.state].hold&&this.set(e9[this.state].next);let t=e9[this.state],n=1-Math.exp(-e/5);this.rain+=(t.rain-this.rain)*(1-Math.exp(-e/3.5)),this.rain<.002&&t.rain===0&&(this.rain=0),this.cover+=(t.cover-this.cover)*n,this.storm+=(t.storm-this.storm)*n,this.fogDensity+=(t.fog-this.fogDensity)*n;let r=this.condition,i=1-this.storm,a=H.clamp(this.rain*1.8,0,1);r.wetness=r.wetness<a?Math.min(a,r.wetness+this.rain*.075*e):Math.max(a,r.wetness-(.004+.0055*i)*e);let o=H.smoothstep(this.rain,.08,.95);r.puddles=r.puddles<o?Math.min(o,r.puddles+this.rain*.03*e):Math.max(o,r.puddles-(.003+.004*i)*e),r.dryLine=this.rain<.05&&r.wetness>.01?Math.min(1,r.dryLine+.017*e):Math.max(0,r.dryLine-(.02+this.rain*.2)*e),r.wetness<=.01&&(r.dryLine=0)}},n9=class{root=document.createElement(`div`);form=document.createElement(`form`);onDismiss=null;constructor(e,t){this.root.className=`sheet`,this.root.setAttribute(`role`,`dialog`),this.root.setAttribute(`aria-modal`,`true`),this.root.setAttribute(`aria-label`,t),this.text(`h2`,t),this.root.appendChild(this.form),this.form.addEventListener(`submit`,e=>e.preventDefault()),this.root.addEventListener(`keyup`,e=>e.stopPropagation()),this.root.addEventListener(`keydown`,e=>{e.stopPropagation(),(e.code===`Escape`||e.code===`KeyP`)&&(e.preventDefault(),this.onDismiss?.())}),e.appendChild(this.root)}close(){this.root.remove()}text(e,t){let n=document.createElement(e);return n.textContent=t,this.form.appendChild(n),n}choice(e,t,n,r){let i=document.createElement(`fieldset`),a=document.createElement(`legend`);a.textContent=e,i.appendChild(a);let o=`choice-${e.toLowerCase().replace(/\W+/g,`-`)}`;for(let e of t){let t=document.createElement(`label`),a=document.createElement(`input`);a.type=`radio`,a.name=o,a.checked=e.id===n,a.addEventListener(`change`,()=>r(e.id));let s=document.createElement(`span`);s.textContent=e.label,t.append(a,s),i.appendChild(t)}this.form.appendChild(i)}checkbox(e,t,n){let r=document.createElement(`label`);r.className=`inline`;let i=document.createElement(`input`);i.type=`checkbox`,i.checked=t,i.addEventListener(`change`,()=>n(i.checked));let a=document.createElement(`span`);a.textContent=e,r.append(i,a),this.form.appendChild(r)}range(e,t,n){let r=document.createElement(`label`),i=document.createElement(`span`);i.textContent=e;let a=document.createElement(`input`);a.type=`range`,a.min=`0`,a.max=`1`,a.step=`0.05`,a.value=String(t),a.addEventListener(`input`,()=>n(Number(a.value))),r.append(i,a),this.form.appendChild(r)}buttons(...e){let t=document.createElement(`div`);t.className=`row`;for(let n of e){let e=document.createElement(`button`);e.type=`button`,e.textContent=n.label,n.primary&&(e.className=`primary`),e.addEventListener(`click`,n.run),t.appendChild(e),n.primary&&queueMicrotask(()=>e.focus({preventScroll:!0}))}this.form.appendChild(t)}},r9=[...Object.keys(e9).map(e=>({id:e,label:e9[e].label})),{id:`changeable`,label:`Changeable`}],i9=[{id:`auto`,label:`Automatic`},...xy.map(e=>({id:e,label:by[e].label}))];function a9(e){return`${e.starts} race${e.starts===1?``:`s`}, ${e.wins} won, ${e.podiums} on the podium, best P${e.best}`}function o9(e){return e.speed<=100?`M7 21V9a5 5 0 0 1 10 0v8M12.5 13L17 17.8 21.5 13`:e.speed<=180?`M7 21v-8a4 4 0 0 1 4-4h8M14.6 4.4L19.4 9 14.6 13.6`:`M9 21v-7L18 5M11 4.6h7.4V12`}function s9(e){return e.brakeAt===null?`Flat out`:`Gear ${e.gear}, ${e.speed} km/h`}var c9=`http://www.w3.org/2000/svg`;function l9(e,t,n,r=``){let i=document.createElementNS(c9,t);for(let[e,t]of Object.entries(n))i.setAttribute(e,String(t));return r&&(i.textContent=r),e.appendChild(i),i}var u9=.55,d9=class e{root=new ui;spline;material=new Z({roughness:.35,metalness:.2,transparent:!0,opacity:u9,depthWrite:!1});frame=u8.createFrame();forward=new W;left=new W;normal=new W;basis=new K;constructor(t,n){this.spline=t;let r=e.shell(n),i=new Y(r,new as({colorWrite:!1})),a=new Y(r,this.material);i.renderOrder=1,a.renderOrder=2,i.material.transparent=!0,this.root.add(i,a),this.root.name=`Ghost`,this.root.visible=!1}static shell(e){e.updateMatrixWorld(!0);let t=[],n=new W;return e.traverse(e=>{if(!(e instanceof Y))return;for(let t=e;t;t=t.parent)if(t.name.startsWith(`BrakeDisc_`)||t.name===`SteeringWheel`)return;let r=e.geometry,i=r.attributes.position,a=r.attributes.normal,o=new Float32Array(i.count*3),s=new Float32Array(i.count*3);for(let t=0;t<i.count;t++)n.fromBufferAttribute(i,t).applyMatrix4(e.matrixWorld).toArray(o,t*3),n.fromBufferAttribute(a,t).transformDirection(e.matrixWorld).toArray(s,t*3);let c=new go;c.setAttribute(`position`,new Ea(o,3)),c.setAttribute(`normal`,new Ea(s,3));let l=r.index;c.setIndex(Array.from({length:l?l.count:i.count},(e,t)=>l?l.getX(t):t)),t.push(c)}),c2(t)}setLivery(e){let t=new q(l6[e].coats.accent.color).lerp(new q(0xffffff),.25);this.material.color.copy(t),this.material.emissive.copy(t).multiplyScalar(.45)}place(e,t){let n=this.spline.sample(e.s,this.frame),r=this.root.position.set(n.x-n.tz*e.lat,this.spline.heightAt(n,e.lat),n.z+n.tx*e.lat);this.normal.set(-(n.slope*n.tx-n.bank*n.tz),1,-(n.slope*n.tz+n.bank*n.tx)).normalize();let i=n.heading+e.yaw;this.forward.set(Math.sin(i),0,Math.cos(i)),this.left.crossVectors(this.normal,this.forward).normalize(),this.forward.crossVectors(this.left,this.normal),this.root.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.left,this.normal,this.forward));let a=r.distanceTo(t);this.material.opacity=H.lerp(.08,u9,H.smoothstep(a,4,13))+.3999999999999999*H.smoothstep(a,20,60)}},f9=.2,p9={s:.1,lat:.05,yaw:.02},m9=1,h9=60,g9=900,_9=65536,v9=[`dry`,`drizzle`,`heavy`,`drying`],y9=(e,t)=>t>=e.s.length-1?e.time:t*f9,b9=class{spline;s=[];lat=[];yaw=[];active=!1;t=0;wrapped=0;now={s:0,lat:0,yaw:0};constructor(e){this.spline=e}cancel(){this.active=!1}begin(e,t,n,r){this.active=!0,this.t=e,this.wrapped=t,this.now={s:t,lat:n,yaw:r},this.s=[0],this.lat=[n],this.yaw=[r]}record(e,t,n,r){if(!this.active)return;let i={s:this.now.s+this.spline.delta(this.wrapped,t),lat:n,yaw:this.now.yaw+Math.atan2(Math.sin(r-this.now.yaw),Math.cos(r-this.now.yaw))};this.wrapped=t,this.advance(e,i),this.s.length>g9/f9&&this.cancel()}advance(e,t){for(let n=this.s.length*f9;n<=e;n=this.s.length*f9){let r=e>this.t?(n-this.t)/(e-this.t):1;this.s.push(this.now.s+(t.s-this.now.s)*r),this.lat.push(this.now.lat+(t.lat-this.now.lat)*r),this.yaw.push(this.now.yaw+(t.yaw-this.now.yaw)*r)}this.t=e,this.now=t}finish(e,t){return!this.active||(this.active=!1,e<h9||e>g9)?null:(this.advance(e,{...this.now,s:this.spline.length}),(this.s.length-1)*f9<e-1e-9&&(this.s.push(this.now.s),this.lat.push(this.now.lat),this.yaw.push(this.now.yaw)),{...t,time:e,s:Float32Array.from(this.s),lat:Float32Array.from(this.lat),yaw:Float32Array.from(this.yaw)})}};async function x9(e,t){let n=[],r=e=>{let t=e;for(;t>127;)n.push(t%128+128),t=Math.floor(t/128);n.push(t)},i=e=>r(e<0?-2*e-1:2*e),a=e=>{let t=new TextEncoder().encode(e);r(t.length),n.push(...t)};n.push(m9,v9.indexOf(e.weather)),r(Math.round(t)),r(Math.round(e.time*1e3)),a(e.livery),a(C9(e.name)),r(e.s.length);for(let t of[`s`,`lat`,`yaw`]){let n=0,r=0;for(let a of e[t]){let e=Math.round(a/p9[t]),o=e-n;i(o-r),r=o,n=e}}let o=Uint8Array.from(n);return typeof CompressionStream>`u`?`r${T9(o)}`:`z${T9(await w9(o,new CompressionStream(`deflate-raw`)))}`}async function S9(e,t){let n=e[0];if(n!==`z`&&n!==`r`||e.length>_9)throw Error(`not a ghost code`);let r=function(e){return Uint8Array.from(atob(e.replaceAll(`-`,`+`).replaceAll(`_`,`/`)),e=>e.charCodeAt(0))}(e.slice(1)),i=n===`z`?await w9(r,new DecompressionStream(`deflate-raw`)):r,a=0,o=()=>{let e=i[a++];if(e===void 0)throw Error(`truncated`);return e},s=()=>{let e=0;for(let t=1,n=0;n<6;n++,t*=128){let n=o();if(e+=(n&127)*t,n<128)return e}throw Error(`number too long`)},c=()=>{let e=s();return e%2==1?-(e+1)/2:e/2},l=()=>{let e=s();if(e>80||a+e>i.length)throw Error(`bad text`);return a+=e,new TextDecoder().decode(i.subarray(a-e,a))};if(o()!==m9)throw Error(`unknown version`);let u=v9[o()];if(!u)throw Error(`unknown weather`);if(s()!==Math.round(t))throw Error(`different track`);let d=s()/1e3,f=l(),p=C9(l()),m=s();if(!(d>=h9&&d<=g9)||Math.abs(m-1-d/f9)>1.01)throw Error(`bad lap time`);let h=(e,t)=>{let n=new Float32Array(m),r=0,i=0;for(let a=0;a<m;a++){i+=c(),r+=i;let o=r*p9[e];if(Math.abs(o)>t)throw Error(`out of range`);n[a]=o}return n},g=h(`s`,t*1.02),_=h(`lat`,80),v=h(`yaw`,200);if(Math.abs(g[m-1]-t)>5)throw Error(`incomplete lap`);for(let e=1;e<m;e++)if(Math.abs(g[e]-g[e-1])>130*f9)throw Error(`impossible speed`);return{time:d,weather:u,livery:f6(f)?f:`nordicSlate`,name:p,s:g,lat:_,yaw:v}}function C9(e){return[...e.replace(/[\p{C}\p{Zl}\p{Zp}]/gu,``).trim()].slice(0,16).join(``)}async function w9(e,t){let n=new Blob([e]).stream().pipeThrough(t).getReader(),r=[],i=0;for(;;){let{done:e,value:t}=await n.read();if(e)break;if((i+=t.length)>_9)throw await n.cancel(),Error(`too large`);r.push(t)}let a=new Uint8Array(i),o=0;for(let e of r)a.set(e,o),o+=e.length;return a}function T9(e){let t=``;for(let n of e)t+=String.fromCharCode(n);return btoa(t).replaceAll(`+`,`-`).replaceAll(`/`,`_`).replaceAll(`=`,``)}var E9=`spa-racer.ghosts.v1`,eS=`ghost`,tS=class{rival=`off`;linked=null;spline;timing;recorder;own=new Map;codes={};conditions={weather:`dry`,livery:`nordicSlate`,autopilot:!1};clean=!1;pose={s:0,lat:0,yaw:0};constructor(e,t,n,r){this.spline=e,this.timing=t,this.recorder=new b9(e),t.onLapStart=e=>{this.clean=!0,this.recorder.begin(e,n.projection.s,n.projection.lat,n.pose.yaw-n.frame.heading)},t.onLapFinish=(e,t)=>{let n=this.finish(e,t);n&&r(n)}}update(e,t){this.timing.running?((t.autopilot||t.weather!==this.conditions.weather)&&(this.clean=!1),this.conditions=t,this.recorder.record(this.timing.time,e.projection.s,e.projection.lat,e.pose.yaw-e.frame.heading)):(this.recorder.cancel(),this.conditions=t)}best(e){return this.own.get(e)??null}opponent(){return this.rival===`link`?this.linked:this.rival===`own`?this.best(this.conditions.weather):null}position(){let e=this.opponent();return!e||!this.timing.running||this.timing.time>e.time?null:function(e,t,n){let r=e.s.length-1,i=Math.min(Math.max(t,0),e.time),a=Math.min(Math.floor(i/f9),r-1),o=y9(e,a),s=y9(e,a+1)-o,c=s>0?(i-o)/s:0,l=Math.max(0,a-1),u=Math.min(r,a+2),d=y9(e,a+1)-y9(e,l),f=y9(e,u)-o,p=e=>{let t=e[a],n=e[a+1],r=(n-e[l])/d*s,i=(e[u]-t)/f*s,o=c*c,p=o*c;return(2*p-3*o+1)*t+(p-2*o+c)*r+(3*o-2*p)*n+(p-o)*i};return n.s=p(e.s),n.lat=p(e.lat),n.yaw=p(e.yaw),n}(e,this.timing.time,this.pose)}gap(e){let t=this.opponent();return t&&this.timing.running?this.timing.time-function(e,t){for(let n=1;n<e.s.length;n++){let r=e.s[n];if(r<t)continue;let i=e.s[n-1],a=r>i?Math.max(0,(t-i)/(r-i)):1;return y9(e,n-1)+a*(y9(e,n)-y9(e,n-1))}return e.time}(t,e):null}finish(e,t){let{weather:n,livery:r}=this.conditions,i=this.recorder.finish(e,{weather:n,livery:r,name:``}),a=this.opponent();if(!t||!this.clean)return null;let o=this.own.get(n),s=i!==null&&(!o||e<o.time);if(s&&(this.own.set(n,i),this.save(n,i)),a){let t=e-a.time,n=t<0,r=this.rival===`link`?nS(a):`your best lap`;return{message:n?`You beat ${r} by ${(-t).toFixed(3)} s`:`${(r[0]??``).toUpperCase()}${r.slice(1)} was ${t.toFixed(3)} s faster`,good:n,share:n||s?i:null}}return s?{message:`Best lap: ${C7(e)}`,good:!0,share:i}:null}async link(e,t){let n=await x9({...e,name:t},this.spline.length);return`${location.origin}${location.pathname}#${eS}=${n}`}async readLink(e){let t=new URLSearchParams(e.replace(/^#/,``)).get(eS);return t?(this.linked=await S9(t,this.spline.length),this.rival=`link`,!0):!1}async load(){let e;try{e=JSON.parse(localStorage.getItem(E9)??`{}`)}catch{return}for(let t of Object.keys(e9)){let n=e[t];if(typeof n==`string`)try{this.own.set(t,await S9(n,this.spline.length)),this.codes[t]=n}catch(e){console.warn(`[GhostRace] The saved ${t} lap could not be read and is ignored.`,e)}}}async save(e,t){this.codes[e]=await x9(t,this.spline.length);try{localStorage.setItem(E9,JSON.stringify(this.codes))}catch{}}};function nS(e){return e.name||`your friend`}var rS=1/120,iS=12,aS=class{renderer;scene=new yi;camera=new gm(62,1,.12,6500);fps=60;cpuMs=0;dprScale=1;dynamicResolution=!0;hooks;container;holds=new Set;preset;started=!1;looping=!1;stillFrame=0;accumulator=0;last=0;windowTime=0;windowFrames=0;goodWindows=0;constructor(e,t,n){this.container=e,this.preset=t,this.hooks=n,this.renderer=new hy({antialias:!t.postProcessing,powerPreference:`high-performance`,stencil:!1}),this.renderer.outputColorSpace=mt,this.renderer.toneMapping=4,this.renderer.toneMappingExposure=1,this.renderer.shadowMap.enabled=!0,this.renderer.shadowMap.type=1,this.renderer.info.autoReset=!1;let r=this.renderer.domElement;e.appendChild(r),r.addEventListener(`webglcontextlost`,this.onContextLost),r.addEventListener(`webglcontextrestored`,this.onContextRestored),window.addEventListener(`resize`,this.resize),window.addEventListener(`orientationchange`,this.resize),document.addEventListener(`visibilitychange`,this.sync)}get paused(){return this.holds.size>0}held(e){return this.holds.has(e)}hold(e,t){t?this.holds.add(e):this.holds.delete(e),this.sync()}setPreset(e){this.preset=e,this.dprScale=1,this.resize()}resize=()=>{let e=Math.max(1,this.container.clientWidth),t=Math.max(1,this.container.clientHeight),n=Math.min(window.devicePixelRatio||1,this.preset.maxDpr)*this.dprScale;this.renderer.setPixelRatio(n),this.renderer.setSize(e,t),this.camera.aspect=e/t,this.camera.updateProjectionMatrix(),this.hooks.resize(e,t,n),this.invalidate()};start(){this.started=!0,this.resize(),this.sync()}invalidate(){!this.started||this.looping||this.stillFrame!==0||this.holds.has(`context`)||document.hidden||(this.stillFrame=requestAnimationFrame(()=>{this.stillFrame=0,this.looping||this.holds.has(`context`)||this.draw(0)}))}sync=()=>{if(!this.started)return;let e=this.holds.size===0&&!document.hidden;e!==this.looping&&(this.looping=e,this.last=0,this.windowTime=0,this.windowFrames=0,e&&this.stillFrame!==0&&(cancelAnimationFrame(this.stillFrame),this.stillFrame=0),this.renderer.setAnimationLoop(e?this.tick:null),this.hooks.running(e),e||this.invalidate())};onContextLost=e=>{e.preventDefault(),this.hold(`context`,!0),this.hooks.contextLost()};onContextRestored=()=>{this.hooks.contextRestored(),this.resize(),this.hold(`context`,!1),this.invalidate()};tick=e=>{if(this.last===0){this.last=e;return}let t=(e-this.last)/1e3;this.last=e;let n=Math.min(t,.1),r=performance.now();this.measure(t),this.accumulator+=n;let i=0;for(;this.accumulator>=.008333333333333333&&i<iS&&this.looping;)this.hooks.fixedUpdate(rS),this.accumulator-=rS,i++;i===iS&&(this.accumulator=0),this.draw(n),this.cpuMs+=(performance.now()-r-this.cpuMs)*.05};draw(e){this.hooks.frameUpdate(e,Math.min(1,this.accumulator/rS)),this.renderer.info.reset(),this.hooks.render(e)}measure(e){if(this.windowTime+=e,this.windowFrames++,this.windowTime<.5||(this.fps=this.windowFrames/this.windowTime,this.windowTime=0,this.windowFrames=0,!this.dynamicResolution))return;let t=this.dprScale;this.fps<54?(this.goodWindows=0,this.dprScale=Math.max(this.preset.minDprScale,this.dprScale-.1)):this.fps>58.5&&this.dprScale<1&&++this.goodWindows>=12&&(this.goodWindows=0,this.dprScale=Math.min(1,this.dprScale+.05)),t!==this.dprScale&&this.resize()}},oS={mobile:{label:`Mobile`,maxDpr:1.5,minDprScale:.6,shadowMapSize:1024,shadowRadius:26,treeDensity:.35,treeShadows:!1,crowdDensity:.6,rivalDetail:14,particleScale:.45,rainDrops:700,smokeSteps:5,postProcessing:!1,bloom:!1,msaaSamples:0,planarReflections:!1,dynamicReflections:!1,probeSize:64,probeInterval:4,viewDistance:.65,parallaxSteps:4,envMapSize:64,cloudOctaves:3},balanced:{label:`Balanced`,maxDpr:1.75,minDprScale:.65,shadowMapSize:2048,shadowRadius:34,treeDensity:.7,treeShadows:!1,crowdDensity:.85,rivalDetail:28,particleScale:.8,rainDrops:1600,smokeSteps:9,postProcessing:!0,bloom:!0,msaaSamples:2,planarReflections:!1,dynamicReflections:!0,probeSize:128,probeInterval:2,viewDistance:1,parallaxSteps:8,envMapSize:128,cloudOctaves:4},ultra:{label:`Ultra`,maxDpr:2,minDprScale:.75,shadowMapSize:4096,shadowRadius:48,treeDensity:1,treeShadows:!0,crowdDensity:1,rivalDetail:60,particleScale:1,rainDrops:3200,smokeSteps:14,postProcessing:!0,bloom:!0,msaaSamples:4,planarReflections:!0,dynamicReflections:!0,probeSize:256,probeInterval:2,viewDistance:1.6,parallaxSteps:14,envMapSize:256,cloudOctaves:5}},sS=.66,cS=220,lS=class{interval=1;size=0;enabled=!1;cube=null;camera=null;filtered=null;pmrem;materials=[];face=0;wait=0;ready=!1;constructor(e){this.pmrem=new Sg(e)}attach(e,t){let n=new Set(t);e.traverse(e=>{let t=e.material;t instanceof Z&&t.roughness<=sS&&n.add(t)}),this.materials.push(...n)}configure(e,t){this.interval=t,e!==this.size&&(this.release(),this.size=e),this.setEnabled(e>0)}setEnabled(e){if(this.enabled=e&&this.size>0,!this.enabled){for(let e of this.materials)e.envMap=null;this.ready=!1}}rebuild(e){for(let e of this.materials)e.envMap=null;this.pmrem=new Sg(e),this.cube=this.camera=this.filtered=null,this.ready=!1,this.face=0}release(){for(let e of this.materials)e.envMap=null;this.cube?.dispose(),this.filtered?.dispose(),this.cube=this.camera=this.filtered=null,this.ready=!1,this.face=0}update(e,t,n,r,i){if(!this.enabled||this.materials.length===0)return;this.cube&&this.camera||(this.cube=new Sh(this.size,{type:_,generateMipmaps:!1}),this.camera=new ih(.4,cS,this.cube),this.camera.coordinateSystem=e.coordinateSystem,this.camera.updateCoordinateSystem());for(let e of this.materials)e.envMapIntensity=r;if(this.ready&&this.wait-->0)return;this.wait=this.interval-1;let a=i.map(e=>e.visible);for(let e of i)e.visible=!1;let o=e.shadowMap.autoUpdate,s=e.getRenderTarget();e.shadowMap.autoUpdate=!1;let c=this.ready?1:6;for(let r=0;r<c;r++)this.face===0&&(this.camera.position.set(n.x,n.y+.75,n.z),this.camera.updateMatrixWorld(!0)),e.setRenderTarget(this.cube,this.face),e.clear(),e.render(t,this.camera.children[this.face]),this.face=(this.face+1)%6;if(e.setRenderTarget(s),e.shadowMap.autoUpdate=o,i.forEach((e,t)=>e.visible=a[t]),this.face===0){if(this.filtered=this.pmrem.fromCubemap(this.cube.texture,this.filtered),!this.ready)for(let e of this.materials)e.envMap=this.filtered.texture;this.ready=!0}}},uS={uParallaxSteps:{value:0}},dS=`
  uniform float uParallaxSteps;
  vec2 groundParallax(vec2 uv, float depth, vec3 toEye, vec3 n) {
    vec3 dp1 = dFdx(toEye);
    vec3 dp2 = dFdy(toEye);
    vec4 slope = vec4(dFdx(uv), dFdy(uv));
    float range = length(toEye);
    float fade = 1.0 - smoothstep(${(13*.45).toFixed(1)}, ${13 .toFixed(1)}, range);
    if (uParallaxSteps < 0.5 || depth * fade < 0.0005) return uv;
    vec3 perp2 = cross(dp2, n);
    vec3 perp1 = cross(n, dp1);
    float area = dot(dp1, perp2);
    if (abs(area) < 1e-12) return uv;
    // toEye runs against the position, hence the sign.
    vec3 gradU = -(perp2 * slope.x + perp1 * slope.z) / area;
    vec3 gradV = -(perp2 * slope.y + perp1 * slope.w) / area;
    vec3 v = toEye / range;
    float facing = dot(v, n);
    // A flat view would smear the texture over metres, so the ray is kept from grazing.
    vec3 into = (n * facing - v) / max(facing, 0.28) * depth * fade;
    vec2 total = vec2(dot(gradU, into), dot(gradV, into));
    float part = 1.0 / uParallaxSteps;
    float ray = 1.0;
    float before = 0.0;
    vec2 at = uv;
    for (int i = 0; i < 16; i++) {
      float gap = groundHeight(at, slope) - ray;
      if (gap >= 0.0 || float(i) >= uParallaxSteps) {
        // Between the last two samples the surface is taken as straight.
        float back = i == 0 ? 0.0 : clamp(gap / max(gap - before, 1e-4), 0.0, 1.0);
        return at - total * part * back;
      }
      before = gap;
      at += total * part;
      ray -= part;
    }
    return at;
  }`;function fS(e,t,n,r){let i=e.onBeforeCompile.bind(e),a=e.customProgramCacheKey.bind(e);return e.onBeforeCompile=(e,t)=>{i(e,t),Object.assign(e.uniforms,uS),e.fragmentShader=e.fragmentShader.replace(`#include <clipping_planes_pars_fragment>`,`#include <clipping_planes_pars_fragment>
        float groundHeight(vec2 uv, vec4 slope) { return ${r}; }
        ${dS}`).replace(`#include <clipping_planes_fragment>`,`#include <clipping_planes_fragment>
        vec2 groundUv = groundParallax(vMapUv, ${n.toFixed(4)}, vViewPosition, normalize(vNormal));`).replace(`#include <map_fragment>`,`#define vMapUv groundUv
#include <map_fragment>`).replace(`#include <roughnessmap_fragment>`,`#define vRoughnessMapUv groundUv
#include <roughnessmap_fragment>`).replace(`#include <normal_fragment_maps>`,`#define vNormalMapUv groundUv
#include <normal_fragment_maps>`)},e.customProgramCacheKey=()=>`${a()}-parallax-${t}`,e}var pS=e=>`clamp(textureGrad(map, uv, slope.xy, slope.zw).g * ${e.toFixed(1)}, 0.0, 1.0)`,mS={roughness:1,racingLine:.5,damp:.3,dampAmount:.55},hS=`
  uniform sampler2D uPuddleMap;
  // Mirrors PuddleField.depth() so that grip and visuals agree.
  float puddleMask(vec2 xz, float level) {
    vec2 uv = xz / PUDDLE_TILE;
    float n = texture2D(uPuddleMap, uv).r * 0.7 + texture2D(uPuddleMap, uv * 0.37 + vec2(0.31, 0.77)).r * 0.3;
    float threshold = 0.86 - level * 0.36;
    return smoothstep(threshold - 0.035, threshold + 0.06, n) * step(0.001, level);
  }
`,gS=new K().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),_S=class{enabled=!1;target=new ar(512,288,{type:_,generateMipmaps:!0,minFilter:l});mirror=new gm;uniforms;normal=new W;view=new W;camPos=new W;lookAt=new W;plane=new wo;clip=new rr;q=new rr;rotation=new K;constructor(e){this.uniforms=e,e.uReflection.value=this.target.texture}setSize(e,t){this.target.setSize(Math.max(16,Math.round(e*.5)),Math.max(16,Math.round(t*.5)))}render(e,t,n,r,i,a){let o=this.uniforms,s=this.enabled&&o.uWetness.value>.05;if(o.uReflectionStrength.value=+!!s,!s)return;let c=this.normal.copy(i).normalize();if(this.camPos.setFromMatrixPosition(n.matrixWorld),this.view.subVectors(r,this.camPos),this.view.dot(c)>-.05){o.uReflectionStrength.value=0;return}this.view.reflect(c).negate().add(r),this.rotation.extractRotation(n.matrixWorld),this.lookAt.set(0,0,-1).applyMatrix4(this.rotation).add(this.camPos),this.lookAt.subVectors(r,this.lookAt).reflect(c).negate().add(r);let l=this.mirror;l.position.copy(this.view),l.up.set(0,1,0).applyMatrix4(this.rotation).reflect(c),l.lookAt(this.lookAt),l.near=n.near,l.far=n.far,l.updateMatrixWorld(),l.projectionMatrix.copy(n.projectionMatrix),o.uReflectionMatrix.value.copy(gS).multiply(l.projectionMatrix).multiply(l.matrixWorldInverse),o.uReflectionCentre.value.copy(r),this.plane.setFromNormalAndCoplanarPoint(c,r).applyMatrix4(l.matrixWorldInverse),this.clip.set(this.plane.normal.x,this.plane.normal.y,this.plane.normal.z,this.plane.constant);let u=l.projectionMatrix.elements;this.q.set((Math.sign(this.clip.x)+u[8])/u[0],(Math.sign(this.clip.y)+u[9])/u[5],-1,(1+u[10])/u[14]),this.clip.multiplyScalar(2/this.clip.dot(this.q)),u[2]=this.clip.x,u[6]=this.clip.y,u[10]=this.clip.z+1-.003,u[14]=this.clip.w,l.projectionMatrixInverse.copy(l.projectionMatrix).invert();for(let e of a)e.visible=!1;let d=e.shadowMap.autoUpdate;e.shadowMap.autoUpdate=!1,o.uReflection.value=null,e.setRenderTarget(this.target),e.clear(),e.render(t,l),e.setRenderTarget(null),o.uReflection.value=this.target.texture,e.shadowMap.autoUpdate=d;for(let e of a)e.visible=!0}},vS=`
  varying vec3 vDir;
  void main() {
    vDir = position;
    vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0);
    // Pin to the far plane.
    gl_Position = p.xyww;
  }
`,yS=`
  varying vec3 vDir;
  uniform vec3 uSunDir, uSunColour, uHorizon, uGround;
  uniform float uTime, uCover, uStorm, uSunDisk;

  // Relative Rayleigh scattering at 680/550/440 nm and wavelength-neutral Mie haze.
  const vec3 BETA_R = vec3(0.0058, 0.0135, 0.0331);
  const float BETA_M = 0.0039;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float a = 0.5, s = 0.0;
    for (int i = 0; i < OCTAVES; i++) {
      s += a * noise(p);
      p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.1;
      a *= 0.5;
    }
    return s;
  }
  // Density of one cloud deck seen along dir; height sets the parallax between decks.
  float deck(vec3 dir, float height, float scale, float speed, float cover) {
    vec2 p = dir.xz / (dir.y + 0.09) * height;
    vec2 wind = vec2(0.8, 0.45) * uTime * speed;
    float n = fbm(p * scale + wind);
    n += 0.35 * (fbm(p * scale * 2.7 - wind * 1.6) - 0.5);
    return smoothstep(1.02 - cover, 1.42 - cover, n + 0.32);
  }

  void main() {
    vec3 dir = normalize(vDir);
    float mu = dot(dir, uSunDir);
    float up = max(dir.y, 0.0);

    // Single scattering with an exponential atmosphere: optical depth grows towards the horizon.
    float airmass = 1.0 / (up + 0.15 * pow(max(93.885 - degrees(acos(up)), 1.0), -1.253) + 0.045);
    float sunAir = 1.0 / (max(uSunDir.y, 0.02) + 0.05);
    vec3 extinction = exp(-(BETA_R + BETA_M) * airmass * 2.1);
    vec3 sunlight = exp(-(BETA_R * 1.4 + BETA_M) * sunAir);
    float rayleigh = 0.0596831 * (1.0 + mu * mu);
    const float g = 0.78;
    float mie = 0.0795775 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5);
    vec3 beta = BETA_R * rayleigh + BETA_M * mie;
    vec3 sky = 16.0 * sunlight * beta / (BETA_R + BETA_M) * (1.0 - extinction);
    // Light scattered more than once, which single scattering misses, keeps the zenith azure instead of navy.
    sky = sky * 1.3 + vec3(0.012, 0.045, 0.095);

    // Two parallax cloud decks, lit by a density step towards the sun.
    float fade = smoothstep(0.0, 0.16, dir.y);
    float low = deck(dir, 1.0, 1.15, 0.0065, uCover);
    float lit = deck(normalize(dir + uSunDir * 0.09), 1.0, 1.15, 0.0065, uCover);
    float high = deck(dir, 2.3, 0.62, 0.0032, uCover * 0.82);
    float shade = clamp(0.72 + (low - lit) * 0.85, 0.32, 1.0);
    vec3 bright = mix(vec3(0.86, 0.87, 0.9), vec3(0.33, 0.35, 0.385), uStorm);
    vec3 dark = mix(vec3(0.44, 0.48, 0.55), vec3(0.125, 0.14, 0.165), uStorm);
    vec3 cloud = mix(dark, bright, shade) + uSunColour * 0.09 * pow(max(mu, 0.0), 8.0) * (1.0 - uStorm);
    sky = mix(sky, mix(bright, dark, 0.35), high * 0.55 * fade);
    sky = mix(sky, cloud, low * fade);

    // Haze meets the scene fog exactly at the horizon.
    float haze = exp(-max(dir.y, 0.0) * mix(9.0, 4.0, uStorm));
    sky = mix(sky, uHorizon, haze);
    sky = min(sky, vec3(0.98));
    float clear = (1.0 - low * fade) * (1.0 - high * 0.6) * (1.0 - uStorm);
    sky += uSunColour * uSunDisk * clear * (smoothstep(0.99985, 0.99996, mu) * 28.0 + pow(max(mu, 0.0), 900.0) * 0.5);
    sky = mix(sky, uGround, smoothstep(0.0, -0.12, dir.y));

    gl_FragColor = vec4(sky, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`,bS=class e{mesh;sunDirection=new W;horizon=new q;environment=null;uniforms;envScene=new yi;envMesh;pmrem;envTarget=null;envSize=128;bakedCover=-1;bakedStorm=-1;sinceBake=99;static FAIR=new q(.56,.67,.8);static GREY=new q(.27,.295,.325);constructor(e,t){this.pmrem=new Sg(e),this.setSun(38,232),this.uniforms={uSunDir:{value:this.sunDirection},uSunColour:{value:new q(1,.93,.82)},uHorizon:{value:this.horizon},uGround:{value:new q(.055,.07,.045)},uTime:{value:0},uCover:{value:.4},uStorm:{value:0}};let n=(e,t)=>new vf({vertexShader:vS,fragmentShader:yS,side:1,depthWrite:!1,fog:!1,defines:{OCTAVES:t},uniforms:{...this.uniforms,uSunDisk:{value:e}}}),r=new lf(10,32,24);this.mesh=new Y(r,n(1,t)),this.mesh.frustumCulled=!1,this.mesh.renderOrder=10,this.envMesh=new Y(r,n(0,3)),this.envMesh.material.toneMapped=!1,this.envScene.add(this.envMesh)}rebuild(e){this.pmrem=new Sg(e),this.envTarget=null,this.bakedCover=-1}setSun(e,t){let n=e*Math.PI/180,r=t*Math.PI/180;this.sunDirection.set(Math.sin(r)*Math.cos(n),Math.sin(n),-Math.cos(r)*Math.cos(n))}setQuality(e,t){let n=this.mesh.material;n.defines.OCTAVES!==e&&(n.defines.OCTAVES=e,n.needsUpdate=!0),t!==this.envSize&&(this.envSize=t,this.bakedCover=-1)}update(t,n){this.uniforms.uTime.value+=t,this.uniforms.uCover.value=.06+n.cover*1.12,this.uniforms.uStorm.value=n.storm,this.horizon.lerpColors(e.FAIR,e.GREY,Math.min(1,n.cover*.35+n.storm*.75)),this.sinceBake+=t;let r=Math.abs(n.cover-this.bakedCover)+Math.abs(n.storm-this.bakedStorm);if(this.bakedCover>=0&&(r<.05||this.sinceBake<.8))return!1;this.bakedCover=n.cover,this.bakedStorm=n.storm,this.sinceBake=0;let i=this.envTarget;return this.envTarget=this.pmrem.fromScene(this.envScene,0,.1,100,{size:this.envSize}),this.environment=this.envTarget.texture,i?.dispose(),!0}};function xS(e){return e.onBeforeCompile=e=>{e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
      vec2 turned = mat2(0.8, 0.6, -0.6, 0.8) * vMapUv;
      vec3 broad = texture2D(map, turned * 0.17 + 0.31).rgb;
      vec3 field = texture2D(map, turned.yx * 0.031 + 0.77).rgb;
      float tuft = dot(broad, vec3(4.0)) * 0.5 + dot(field, vec3(4.0)) * 0.5;
      diffuseColor.rgb *= 0.66 + 0.5 * clamp(tuft, 0.2, 1.6);
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.25, 1.05, 0.82), smoothstep(0.7, 1.4, dot(field, vec3(4.0))) * 0.6);`)},e.customProgramCacheKey=()=>`meadow`,e}var SS={uTreeTime:{value:0},uTreeGust:{value:.3}};function CS(e,t){return e.replace(`#include <common>`,`#include <common>
uniform float uTreeTime, uTreeGust;
varying vec3 vTree;`).replace(`#include <uv_vertex>`,`#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec2 treeRoot = instanceMatrix[3].xz;
      #else
        vec2 treeRoot = vec2(0.0);
      #endif
      float treePick = fract(sin(dot(floor(treeRoot * 4.0), vec2(12.9898, 78.233))) * 43758.5453);
      const vec2 treeCells = vec2(${t[0]}.0, ${t[1]}.0);
      float treeCell = floor(treePick * treeCells.x * treeCells.y * 0.9999);
      vTree = vec3(uv, treePick);
      vMapUv = (uv + vec2(mod(treeCell, treeCells.x), floor(treeCell / treeCells.x + 0.001))) / treeCells;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
      transformed.xz += uv.y * uv.y * (0.05 + 0.16 * uTreeGust) * vec2(sin(uTreeTime * 1.1 + treePick * 40.0 + treeRoot.x * 0.05), cos(uTreeTime * 0.9 + treePick * 31.0 + treeRoot.y * 0.05));`)}var wS=`
  vec2 cardTexel = vMapUv * vec2(textureSize(map, 0));
  float cardLevel = max(0.0, 0.5 * log2(max(dot(dFdx(cardTexel), dFdx(cardTexel)), dot(dFdy(cardTexel), dFdy(cardTexel)))));
  diffuseColor.a *= 1.0 + 0.16 * cardLevel;`;function TS(e,t){let n=new Z({map:e,alphaTest:.42,side:2,roughness:.95});n.onBeforeCompile=e=>{Object.assign(e.uniforms,SS),e.vertexShader=CS(e.vertexShader,t),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vTree;`).replace(`#include <map_fragment>`,`#include <map_fragment>
        ${wS}
        // The foot of a tree stands in the shade of its neighbours; the crown catches the sky.
        diffuseColor.rgb *= mix(0.5, 1.18, smoothstep(0.02, 0.85, vTree.y));
        // No two trees have quite the same green.
        diffuseColor.rgb *= mix(vec3(0.84, 0.97, 1.05), vec3(1.2, 1.04, 0.8), fract(vTree.z * 17.3));`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          vec3 sunward = directionalLights[0].direction;
          float through = pow(saturate(dot(-normalize(vViewPosition), normalize(sunward + 0.25 * normal))), 5.0);
          // Light that is spread inside the crown shows from every side with the sun beyond it.
          float around = 0.22 * saturate(-dot(normal, sunward) * 0.6 + 0.4);
          vec2 fromCore = vec2((vTree.x - 0.5) * 2.0, (vTree.y - 0.55) * 1.6);
          float thin = 0.35 + 0.65 * smoothstep(0.1, 0.9, length(fromCore));
          // Bark is not green, so it stays opaque.
          float leaf = smoothstep(0.0, 0.25, (diffuseColor.g - diffuseColor.r) / max(diffuseColor.g, 1e-3));
          reflectedLight.directDiffuse += directionalLights[0].color * RECIPROCAL_PI * diffuseColor.rgb * vec3(1.35, 1.25, 0.4) * leaf * thin * (2.6 * through + around);
        #endif`).replace(`#include <normal_fragment_begin>`,`float faceDirection = 1.0;
vec3 normal = normalize(vNormal);
vec3 nonPerturbedNormal = normal;`)},n.customProgramCacheKey=()=>`tree${t.join(`x`)}`;let r=new xf({map:e,alphaTest:.42,side:2,depthPacking:L});return r.onBeforeCompile=e=>{Object.assign(e.uniforms,SS),e.vertexShader=CS(e.vertexShader,t),e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`#include <map_fragment>
${wS}`)},r.customProgramCacheKey=()=>`treeDepth${t.join(`x`)}`,{material:n,depth:r}}var ES=9.81,eC=1.35,tC=class e{mesh;cones=[];matrix=new K;rotation=new pn;size=new W;random=a6(909);constructor(t,n){let r=u8.createFrame();for(let e of r8){let i=Math.floor(t.wrap(e.s+20)/t.spacing)%t.count,a=n.runoffR[i]>n.runoffL[i]?1:-1,o=a>0?n.runoffR:n.runoffL;if(!(o[i]<3.5))for(let n=0;n<9;n++){let i=e.s+n*6;t.sample(i,r);let s=o[Math.floor(t.wrap(i)/t.spacing)%t.count];if(s<3)continue;let c=a*(r.halfWidth+s*.82+(this.random()-.5)*.3),l=new W(r.x-r.tz*c,t.heightAt(r,c),r.z+r.tx*c);this.cones.push({home:l,yaw:this.random()*6.28,scale:.92+this.random()*.18,position:l.clone(),velocity:new W,spin:new W,tilt:new _r,moving:!1,displaced:!1})}}this.mesh=new bc(e.geometry(),new Z({roughness:.7,vertexColors:!0}),this.cones.length),this.mesh.instanceMatrix.setUsage(yt),this.mesh.castShadow=this.mesh.receiveShadow=!0,this.mesh.name=`Cones`,this.mesh.frustumCulled=!1;let i=new q;this.cones.forEach((e,t)=>{this.mesh.setColorAt(t,i.setScalar(.78+this.random()*.3)),this.write(e,t)})}static geometry(){let e=(e,t)=>{let n=new q(t),r=e.attributes.position.count,i=new Float32Array(r*3);for(let e=0;e<r;e++)i.set([n.r,n.g,n.b],e*3);return e.setAttribute(`color`,new Ea(i,3)),e},t=(t,n,r,i,a)=>e(new of([new U(t,n),new U(r,i)],10),a);return c2([e(new X(.42,.04,.42).translate(0,.02,0),1776413),t(.16,.04,.115,.28,0xf0500e),t(.115,.28,.08,.47,0xeeeeea),t(.08,.47,.035,.72,0xf0500e)])}write(e,t){this.rotation.setFromEuler(e.tilt),this.matrix.compose(e.position,this.rotation,this.size.setScalar(e.scale)),this.mesh.setMatrixAt(t,this.matrix),this.mesh.instanceMatrix.needsUpdate=!0}update(e,t,n,r,i,a){if(e<=0)return;let o=Math.sin(a),s=Math.cos(a);this.cones.forEach((a,c)=>{let l=a.position.x-t,u=a.position.z-n;if(a.displaced&&l*l+u*u>67600){a.position.copy(a.home),a.velocity.set(0,0,0),a.tilt.set(0,a.yaw,0),a.moving=a.displaced=!1,this.write(a,c);return}let d=Math.max(-2.3,Math.min(2.6,l*o+u*s)),f=l-o*d,p=u-s*d,m=Math.hypot(f,p),h=Math.hypot(r,i);if(m<eC&&h>1.5&&a.position.y-a.home.y<.8&&a.velocity.lengthSq()<h*h*.25){let e=(2+h*.12)/Math.max(m,.2);a.velocity.set(r*.75+f*e,1.6+Math.min(7,h*.09),i*.75+p*e),a.spin.set((this.random()-.5)*22,(this.random()-.5)*14,(this.random()-.5)*22),a.moving=a.displaced=!0}if(!a.moving)return;a.velocity.y-=ES*e,a.position.addScaledVector(a.velocity,e),a.tilt.x+=a.spin.x*e,a.tilt.y+=a.spin.y*e,a.tilt.z+=a.spin.z*e;let g=a.home.y+.14;a.position.y<g&&(a.position.y=g,a.velocity.set(a.velocity.x*.6,Math.abs(a.velocity.y)*.35,a.velocity.z*.6),a.spin.multiplyScalar(.55),a.velocity.lengthSq()<.6&&(a.tilt.set(Math.PI*.47,a.tilt.y,0),a.moving=!1)),this.write(a,c)})}},nC={daddy:0,seoul:1,popcorn:2,kimchi:3,carter:4,stance:5},rC=2048,iC=1024,aC=rC/2,oC=iC/4,sC=128,cC=oC*3,lC=896,uC=[1-lC/iC,1-cC/iC],dC={navy:`#1c2838`,slate:`#56616c`,orange:`#b2552c`,red:`#8c2f27`,cream:`#d2c8ae`,deep:`#6b2024`,green:`#1d4032`,gold:`#bd9f57`,black:`#17191c`,white:`#dcd9cf`,soft:`#a8322e`,medium:`#c09a34`,wet:`#2f5f92`,leaf:`#4d6b3c`},fC=`"Helvetica Neue", Arial, sans-serif`,pC=`"Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", "WenQuanYi Zen Hei", sans-serif`;function mC(e,t){let n=document.createElement(`canvas`);n.width=e,n.height=t;let r=n.getContext(`2d`);if(!r)throw Error(`2D canvas is unavailable`);return[n,r]}function hC(e,t,n,r,i){e.font=`${i.italic?`italic `:``}${i.weight??900} ${i.size}px ${i.font??fC}`,e.textAlign=i.align??`left`,e.textBaseline=`middle`,e.fillStyle=i.colour,e.fillText(t,n,r,i.room)}function gC(e,t,n,r,i,a,o=0){e.fillStyle=t,e.beginPath(),e.ellipse(n,r,i,a,o,0,Math.PI*2),e.fill()}function _C(e,t,n){e.fillStyle=t,e.fill(new Path2D(n))}function vC(e,t,n,r){e.save(),e.translate(t,n),e.scale(r/100,r/100);for(let[t,n,r]of[[-26,12,-.5],[26,14,.6],[0,-16,.1]])e.save(),e.translate(t,n),e.rotate(r),gC(e,`#8d5a22`,0,4,40,27),gC(e,`#d3a24c`,0,0,40,26),e.strokeStyle=`#a8732f`,e.lineWidth=4,e.stroke(new Path2D(`M-30 -4C-12 12 12 12 30 -4M-22 -14C-8 -4 8 -4 22 -14`)),e.restore();e.restore()}function yC(e,t,n,r){e.save(),e.translate(t,n),e.scale(r/100,r/100);for(let[t,n,r]of[[-26,-18,14],[-10,-30,15],[10,-32,15],[27,-18,14],[0,-16,16],[-17,-12,12],[16,-12,12]])gC(e,`#a98d4c`,t,n+2,r,r),gC(e,`#ece0b4`,t-1,n-1,r-2,r-2),gC(e,`#c9aa58`,t+3,n+3,3.5,3);_C(e,dC.white,`M-36 -8L36 -8L26 50L-26 50Z`);for(let t of[-2,0,2])_C(e,dC.red,`M${t*14.4-7} -8L${t*14.4+7} -8L${t*10.4+5} 50L${t*10.4-5} 50Z`);e.restore()}function bC(e,t,n,r){e.save(),e.translate(t,n),e.scale(r/100,r/100),_C(e,dC.leaf,`M-40 34C-58 -6 -32 -46 4 -44C34 -42 44 -10 26 24C10 44 -22 48 -40 34Z`),_C(e,`#c4c79c`,`M-30 34C-22 4 -10 -18 6 -34C6 -12 2 14 -8 40Z`),_C(e,`#d0482f`,`M34 -30C48 -6 38 34 -14 46C-26 48 -30 42 -20 38C6 28 14 6 12 -20C14 -34 28 -38 34 -30Z`),_C(e,`#e79a78`,`M28 -20C34 0 24 22 4 32C18 16 24 0 22 -18Z`),_C(e,dC.leaf,`M10 -24C14 -38 32 -40 37 -28C30 -30 20 -28 10 -24ZM22 -34C22 -44 30 -50 38 -50L39 -45C32 -44 29 -40 28 -33Z`),e.restore()}function xC(e,t,n,r){e.save(),e.translate(t,n),e.scale(r/100,r/100),_C(e,dC.gold,`M0 -50C16 -22 34 -4 34 16A34 34 0 0 1 -34 16C-34 -4 -16 -22 0 -50Z`),_C(e,dC.green,`M-20 14A20 20 0 0 0 0 36L0 28A12 12 0 0 1 -12 14Z`),e.restore()}function SC(e,t,n,r){if(e.fillStyle=dC.green,e.fillRect(0,0,t,n),e.fillStyle=dC.gold,e.fillRect(0,n*.045,t,n*.03),e.fillRect(0,n*.925,t,n*.03),r){hC(e,`CARTER & LUB`,t/2,n*.52,{size:n*.76,colour:dC.gold,room:660,align:`center`}),hC(e,`SYNTHETIC 0W-20`,330,n*.52,{size:n*.4,colour:dC.white,room:420,align:`center`,weight:700}),hC(e,`HIGH PERFORMANCE OIL`,t-350,n*.52,{size:n*.4,colour:dC.white,room:450,align:`center`,weight:700});for(let r of[60,t-60])xC(e,r,n*.5,n*.62)}else xC(e,120,n*.5,168),hC(e,`CARTER & LUB`,230,n*.4,{size:118,colour:dC.gold,room:760}),hC(e,`SYNTHETIC 0W-20  /  HIGH PERFORMANCE OIL`,232,n*.75,{size:40,colour:dC.white,room:756,weight:700})}function CC(e,t){let n={seoul:{ground:dC.orange,band:dC.red,name:`SEOUL CRUNCH`,hangul:`서울 크런치`,name1:dC.cream,name2:`#e6c078`,icon:vC,size:132},popcorn:{ground:dC.cream,band:`#bcae8c`,name:`K-POPCORN`,hangul:`케이팝콘`,name1:dC.red,name2:dC.navy,icon:yC,size:168},kimchi:{ground:dC.deep,band:`#4e1519`,name:`KIMCHI FLAVIE`,hangul:`김치 플래비`,name1:dC.cream,name2:`#d98a5a`,icon:bC,size:164}}[t];e.fillStyle=n.ground,e.fillRect(0,0,aC,oC),_C(e,n.band,`M0 0H230L170 ${oC}H0ZM${aC} 0H854L794 ${oC}H${aC}Z`),n.icon(e,98,130,n.size),n.icon(e,926,130,n.size),hC(e,n.name,aC/2,92,{size:106,colour:n.name1,room:590,align:`center`}),hC(e,n.hangul,aC/2,192,{size:72,colour:n.name2,room:540,align:`center`,weight:700,font:pC})}var wC=class{texture;daddyPortraitCanvas;portrait;pen;constructor(){let[e,t]=mC(rC,iC);this.pen=t,[this.daddyPortraitCanvas,this.portrait]=mC(oC,oC),function(e){let[t,n]=[`#0b0c0d`,`#f1efe8`];_C(e,t,`M18 256C22 214 62 198 96 192L160 192C194 198 234 214 238 256Z`),gC(e,n,128,116,66,84),gC(e,n,62,124,11,19),gC(e,n,194,124,11,19),_C(e,t,`M60 104C50 50 84 18 134 18C184 18 208 54 196 106C190 84 178 70 160 64C132 74 92 68 78 74C68 82 64 92 60 104Z`),_C(e,t,`M60 120C64 136 70 148 82 150C98 142 114 142 128 150C142 142 158 142 174 150C186 148 192 136 196 120C202 170 176 216 128 218C80 216 54 170 60 120Z`),_C(e,n,`M102 168C118 162 138 162 154 168C146 180 110 180 102 168Z`),_C(e,t,`M126 112L134 112L142 138C136 144 124 144 118 140Z`),_C(e,t,`M74 88C88 78 106 78 118 86L116 92C104 86 90 86 76 94Z`),_C(e,t,`M182 88C168 78 150 78 138 86L140 92C152 86 166 86 180 94Z`),e.strokeStyle=t,e.lineWidth=8,e.lineJoin=`round`,e.strokeRect(76,96,44,32),e.strokeRect(136,96,44,32),e.stroke(new Path2D(`M120 106C126 101 130 101 136 106M76 104L58 110M180 104L198 110`));for(let r of[98,158])gC(e,t,r,112,7,7),gC(e,n,r+3,109,2.4,2.4)}(this.portrait),this.cell(nC.daddy,()=>this.drawDaddy()),this.cell(nC.seoul,()=>CC(t,`seoul`)),this.cell(nC.popcorn,()=>CC(t,`popcorn`)),this.cell(nC.kimchi,()=>CC(t,`kimchi`)),this.cell(nC.carter,()=>SC(t,aC,oC,!1)),this.cell(nC.stance,()=>function(e){e.fillStyle=dC.black,e.fillRect(0,0,aC,oC),e.fillStyle=dC.medium;for(let t of[0,240])e.fillRect(0,t,aC,16);hC(e,`STANCE`,40,134,{size:176,colour:dC.white,room:640,italic:!0}),hC(e,`RACING`,716,96,{size:74,colour:dC.medium,room:280}),hC(e,`TYRES`,716,168,{size:74,colour:dC.white,room:280})}(t)),t.save(),t.translate(0,cC),SC(t,rC,sC,!0),t.restore(),this.drawLabels(),this.texture=new Sl(e),this.texture.colorSpace=mt,this.texture.anisotropy=8}cell(e,t){let n=this.pen;n.save(),n.translate(e%2*aC,Math.floor(e/2)*oC),n.beginPath(),n.rect(0,0,aC,oC),n.clip(),t(),n.restore()}drawDaddy(){let e=this.pen;e.fillStyle=dC.navy,e.fillRect(0,0,aC,oC),_C(e,dC.slate,`M0 0H300L240 ${oC}H0Z`),_C(e,dC.white,`M312 0H324L264 ${oC}H252Z`),e.drawImage(this.daddyPortraitCanvas,14,8,248,248),hC(e,`DADDY CONTROL`,340,104,{size:118,colour:dC.white,room:650}),hC(e,`CHIEF DADDY - NO EXCUSES, ONLY APEXES`,322,192,{size:40,colour:`#a9b4bd`,room:670,weight:700})}drawLabels(){let e=this.pen,t=rC/4;[[`RACING`,dC.white],[`SOFT`,dC.soft],[`MED`,dC.medium],[`WET`,dC.wet]].forEach(([n,r],i)=>{e.fillStyle=dC.black,e.fillRect(i*t,lC,t,sC),hC(e,`STANCE`,i*t+20,964,{size:96,colour:dC.white,room:300,italic:!0}),e.fillStyle=r,e.fillRect(i*t+336,920,156,80),hC(e,n,i*t+414,963,{size:58,colour:n===`RACING`||n===`MED`?dC.black:dC.white,room:140,align:`center`})})}setPortrait(e,t,n){let r=this.portrait,i=oC,a=i/Math.max(t,n);r.clearRect(0,0,i,i),r.drawImage(e,(i-t*a)/2,i-n*a,t*a,n*a);let o=r.getImageData(0,0,i,i),s=o.data,c=0,l=0,u=e=>.3*s[e]+.59*s[e+1]+.11*s[e+2];for(let e=0;e<s.length;e+=4)c+=u(e)*s[e+3],l+=s[e+3];let d=l>0?c/l:128;for(let e=0;e<s.length;e+=4)s[e]=s[e+1]=s[e+2]=Math.min(240,Math.max(12,126+(u(e)-d)*6));r.putImageData(o,0,0),this.cell(nC.daddy,()=>this.drawDaddy()),this.texture.needsUpdate=!0}},TC=null;function EC(){return TC??=new wC}var ew=`
  uniform sampler2D uBoards;
  vec3 boardColour(float cell, vec2 p, vec4 slope) {
    const vec2 size = vec2(0.5, 0.25);
    vec2 corner = vec2(mod(cell, 2.0) * 0.5, 0.75 - floor(cell * 0.5 + 0.01) * 0.25);
    return textureGrad(uBoards, corner + clamp(p, 0.006, 0.994) * size, slope.xy * size, slope.zw * size).rgb;
  }`;function tw(e,t){return new q(e,t??-1,0)}function nw(e,t=0){let n=e.onBeforeCompile.bind(e),r=e.customProgramCacheKey();return e.onBeforeCompile=(e,r)=>{n(e,r),e.uniforms.uBoards={value:EC().texture},e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute float aBoard;
flat varying float vBoard;
varying vec2 vBoardUv;`).replace(`#include <color_vertex>`,`#include <color_vertex>
        vBoard = -1.0;
        vBoardUv = uv;
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = vec3(instanceColor.r);
          if (aBoard > 0.5) vBoard = instanceColor.g;
        #endif`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        if (aBoard > 1.5 && vBoard > -0.5) transformed.y += uv.y * ${t.toFixed(3)};`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
flat varying float vBoard;
varying vec2 vBoardUv;
${ew}`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec4 boardSlope = vec4(dFdx(vBoardUv), dFdy(vBoardUv));
        bool onBoard = vBoard > -0.5;
        // Bare aluminium on the back.
        if (onBoard) diffuseColor.rgb = gl_FrontFacing ? boardColour(floor(vBoard + 0.5), vBoardUv, boardSlope) * vColor.r : vec3(0.3);`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
if (onBoard) roughnessFactor = 0.55;`).replace(`#include <metalnessmap_fragment>`,`#include <metalnessmap_fragment>
if (onBoard) metalnessFactor = 0.0;`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
if (onBoard) normal = nonPerturbedNormal;`)},e.customProgramCacheKey=()=>`${r}|boards${t}`,e}var rw=.95,iw=.55,aw=1.9,ow=.68,sw=-5.75,cw=-4.1,lw=[0xc4060f,0xff7a12,2052020,0xf6b4d,0xe8c420,1222048,0xe9e6dc,8003405],uw={fascia:0,banner:1,flag:2,pole:3,parasol:4,lamp:5,wall:6,seat:7},dw=`
  vec3 belgianFlag(float x) {
    return x < 0.3333 ? vec3(0.012, 0.012, 0.014) : x < 0.6667 ? vec3(0.95, 0.66, 0.04) : vec3(0.8, 0.02, 0.04);
  }`,fw=`
  uniform float uTime, uGust, uGloom;
  uniform vec4 uPasser;
  float hash21(vec2 p) { return fract(sin(dot(floor(p * 8.0), vec2(12.9898, 78.233))) * 43758.5453); }`,pw=class{crowd=new Z({roughness:.9,side:2});structure=new Z({color:9278875,roughness:.75,metalness:.15});dressing=new Z({roughness:.82,side:2});uniforms={uTime:{value:0},uGust:{value:0},uGloom:{value:0},uPasser:{value:new rr}};constructor(){this.crowd.onBeforeCompile=e=>{Object.assign(e.uniforms,this.uniforms),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${fw}
attribute float aBody;
varying vec3 vBody;
flat varying float vWho;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
          vBody = vec3(aBody, position.y, normal.y + 0.35 * normal.x);
          vWho = 0.0;
          #ifdef USE_INSTANCING
            vec2 seat = instanceMatrix[3].xz;
            float phase = hash21(seat);
            float mood = hash21(seat.yx + 17.0);
            vWho = mood;
            float near = uPasser.z * (1.0 - smoothstep(25.0, 110.0, distance(seat, uPasser.xy)));
            float top = max(transformed.y, 0.0) * transformed.y;
            // Everyone shifts in the seat; some lean with the wind.
            transformed.x += top * 0.05 * sin(uTime * (0.7 + mood * 0.8) + phase * 6.283);
            transformed.z += top * 0.05 * cos(uTime * (0.5 + mood * 0.6) + phase * 9.1);
            // A car going by gets the livelier half on its feet.
            float up = near * step(0.45, mood);
            // Raised arms for the loudest fans, down for everyone else.
            bool flagBearer = fract(mood * 131.0) < 0.09;
            if (aBody > 3.5) {
              // One in eleven waves a small flag.
              vBody.z = position.z;
              float loose = max(0.0, position.z - 0.36);
              transformed.x += sin(uTime * (6.0 + 3.0 * phase) - loose * 9.0 + phase * 6.283) * 0.22 * loose;
              transformed.xz += (transformed.y - 0.9) * 0.3 * sin(uTime * 2.6 + phase * 20.0);
              if (!flagBearer) transformed = vec3(0.0, 0.3, 0.0);
            } else if (aBody > 2.5) transformed = mix(vec3(-0.02, 0.4, position.z * 0.5), transformed, max(near * step(0.62, mood), flagBearer ? step(0.0, position.z) : 0.0));
            transformed.y += up * (0.16 + 0.14 * abs(sin(uTime * (5.0 + 2.0 * phase) + phase * 6.283)));
          #endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uGloom;
varying vec3 vBody;
flat varying float vWho;
${dw}`).replace(`#include <color_fragment>`,`#include <color_fragment>
          vec3 shirt = diffuseColor.rgb;
          float who = fract(vWho * 23.7);
          vec3 skin = mix(vec3(0.62, 0.4, 0.29), vec3(0.2, 0.11, 0.07), who * who);
          // Hair, or a cap in the colour of the shirt.
          vec3 hair = who < 0.35 ? shirt : mix(vec3(0.03, 0.02, 0.015), vec3(0.3, 0.2, 0.1), fract(vWho * 91.0));
          vec3 trousers = mix(vec3(0.03, 0.045, 0.09), vec3(0.14, 0.12, 0.1), fract(vWho * 57.0));
          diffuseColor.rgb = vBody.x < 0.5 ? shirt : vBody.x < 1.5 ? mix(skin, hair, step(0.25, vBody.z)) : vBody.x < 2.5 ? trousers : vBody.x < 3.5 ? skin : vBody.z < 0.36 ? vec3(0.5) : belgianFlag((vBody.z - 0.36) / 0.72);
          // Bodies shade each other towards the seats.
          diffuseColor.rgb *= 0.45 + 0.55 * smoothstep(-0.25, 0.5, vBody.y);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.8, 0.56) * uGloom * 0.55;`)},this.structure.onBeforeCompile=e=>{Object.assign(e.uniforms,this.uniforms),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute float aSteel;
varying vec3 vBay;
varying vec3 vFace;
flat varying float vSteel, vBayHash;
${fw}`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
          vBay = position;
          vFace = normal;
          vSteel = aSteel;
          vBayHash = 0.0;
          #ifdef USE_INSTANCING
            vBayHash = hash21(instanceMatrix[3].xz);
          #endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
          uniform float uGloom;
          varying vec3 vBay;
          varying vec3 vFace;
          flat varying float vSteel, vBayHash;
          float grit(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            vec4 h = fract(sin(vec4(0.0, 1.0, 57.0, 58.0) + dot(i, vec2(1.0, 57.0))) * 43758.5453);
            return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
          }`).replace(`#include <color_fragment>`,`#include <color_fragment>
          float place = vBayHash * 37.0;
          float upright = 1.0 - abs(vFace.y);
          if (vSteel < 0.5) {
            // Poured concrete: blotches, streaks running down from every edge, and joints between the slabs.
            float blotch = grit(vec2(vBay.z * 0.7 + place, vBay.x * 0.9 + vBay.y * 0.8)) * 0.6 + grit(vec2(vBay.z * 2.9, vBay.x * 3.0 + vBay.y * 2.3 + place)) * 0.4;
            float streak = grit(vec2(vBay.z * 6.0 + place, vBay.y * 0.35)) * upright;
            diffuseColor.rgb = vec3(0.43, 0.42, 0.4) * (0.74 + 0.4 * blotch) * (1.0 - 0.34 * streak);
            float seam = abs(fract(vBay.z / 3.1 + 0.5) - 0.5) * 3.1;
            diffuseColor.rgb *= 0.72 + 0.28 * smoothstep(0.01, 0.05, seam);
          } else if (vSteel < 1.5) {
            diffuseColor.rgb = vec3(0.56, 0.58, 0.6) * (vBay.y > 9.9 ? 0.45 : 1.0) * (0.9 + 0.1 * grit(vBay.zy * 3.0));
          } else if (vSteel < 2.5) {
            // Corrugated sheet on the roof and the back wall.
            float rib = 0.5 + 0.5 * sin(vBay.z * 26.0);
            float dirt = grit(vec2(vBay.z * 1.7 + place, (vBay.x + vBay.y) * 0.4));
            diffuseColor.rgb = vec3(0.42, 0.45, 0.47) * (0.72 + 0.28 * rib) * (0.75 + 0.35 * dirt);
          } else {
            // Stairs with a yellow nosing.
            diffuseColor.rgb = mix(vec3(0.34, 0.33, 0.32), vec3(0.72, 0.52, 0.08), step(0.0, vFace.y - 0.5) * step(fract((vBay.x + 4.59) / 0.475), 0.16));
          }`).replace(`#include <aomap_fragment>`,`
          // Under the roof it gets darker towards the back; the ceiling only sees the seats.
          float deep = smoothstep(-5.0, 4.6, vBay.x) * step(vBay.y, 10.6) * step(vBay.x, 4.79);
          float shade = 1.0 - 0.55 * deep;
          if (vSteel > 1.5 && vFace.y < -0.5) shade = 1.5;
          reflectedLight.indirectDiffuse *= shade;`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
          // Light from the lamps under the roof: on the seats, the inside of the back wall and the ceiling.
          float inside = vBay.y > 10.0 ? step(vFace.y, -0.5) * 0.8 : max(step(0.5, vFace.y), step(vFace.x, -0.5) * smoothstep(1.0, 7.0, vBay.y));
          totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.82, 0.58) * uGloom * inside * 0.75;`)},this.dressing.onBeforeCompile=e=>{Object.assign(e.uniforms,this.uniforms,{uBoards:{value:EC().texture}}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
${fw}
attribute float aPart;
flat varying float vPart;
varying vec3 vBay;
varying float vBlock, vFold;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
          vPart = aPart;
          vBay = position;
          vBlock = 0.0;
          vFold = 0.0;
          #ifdef USE_INSTANCING
            vec2 bay = instanceMatrix[3].xz;
            vBlock = hash21(bay);
            // One geometry for every bay: flags and parasols are folded away where the hash says so.
            float side = step(0.0, position.z);
            float keep = hash21(bay + 31.0 + side * 7.0);
            bool flag = aPart > ${uw.flag-.5} && aPart < ${uw.pole+.5};
            bool parasol = aPart > ${uw.parasol-.5} && aPart < ${uw.parasol+.5};
            if ((flag && keep > 0.62) || (parasol && keep < 0.45)) transformed = vec3(0.0, 5.0, 0.0);
            else if (aPart > ${uw.flag-.5} && aPart < ${uw.flag+.5}) {
              float out1 = clamp(side > 0.5 ? position.z - 5.8 : position.z + 5.8, 0.0, 1.8);
              float wind = 0.65 + 0.35 * uGust;
              float wave = sin(out1 * 4.2 - uTime * (5.0 + 3.0 * wind) + vBlock * 6.283 + side * 2.0);
              transformed.x += wave * 0.2 * out1 * wind;
              transformed.y -= out1 * out1 * 0.16 * (1.2 - wind);
              vFold = wave * out1;
            } else if (parasol) transformed.x += 0.02 * sin(uTime * 1.7 + vBlock * 6.283) * position.y;
          #endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform float uGloom;
flat varying float vPart;
varying vec3 vBay;
varying float vBlock, vFold;
${dw}
${ew}`).replace(`#include <color_fragment>`,`#include <color_fragment>
          vec3 block = diffuseColor.rgb;
          vec2 bannerAt = vec2(vBay.z / 6.05 + 1.0, vPart > 5.5 ? (vBay.y - 8.15) / 1.5 : (vBay.y - 0.375) / 1.35);
          vec4 bannerSlope = vec4(dFdx(bannerAt), dFdy(bannerAt));
          // Partner colour: pale on dark blocks, dark on pale ones.
          vec3 partner = dot(block, vec3(0.3, 0.6, 0.1)) > 0.32 ? vec3(0.03, 0.035, 0.05) : vec3(0.82, 0.81, 0.76);
          float mask = 0.0;
          if (vPart < 0.5) mask = step(vBay.y, 10.58);
          else if (vPart < 1.5) {
            // Two boards side by side on the banner, and two under the roof; the brand differs per bay.
            block = boardColour(floor(vBlock * 5.999), vec2(fract(bannerAt.x), bannerAt.y), bannerSlope);
          } else if (vPart < 2.5) {
            block = belgianFlag((abs(vBay.z) - 5.8) / 1.7) * (1.0 + 0.22 * vFold);
          } else if (vPart < 3.5) { block = vec3(0.6); }
          else if (vPart < 4.5) mask = step(0.5, fract(atan(vBay.x + 5.9, abs(vBay.z) - 3.1) * 1.2732));
          else if (vPart < 5.5) block = vec3(0.75);
          else if (vPart > 6.5) {
            // One moulded seat per place, with dark gaps between them.
            float place = (vBay.z - ${sw.toFixed(2)}) / ${ow.toFixed(2)} + 0.5;
            float gap = smoothstep(0.36, 0.44, abs(fract(place) - 0.5));
            block = mix(block * (0.62 + 0.2 * fract(sin(floor(place) * 12.9898 + floor(vBay.y * 1.8) * 78.233 + vBlock * 40.0) * 43758.5453)), vec3(0.03), gap);
          } else block = boardColour(floor(fract(vBlock * 7.31) * 5.999), vec2(fract(bannerAt.x), bannerAt.y), bannerSlope);
          diffuseColor.rgb = mix(block, partner, clamp(mask, 0.0, 1.0));`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
          bool lamp = vPart > 4.5 && vPart < 5.5;
          totalEmissiveRadiance += lamp ? vec3(6.0, 4.9, 3.4) * uGloom : diffuseColor.rgb * vec3(1.0, 0.85, 0.65) * uGloom * (vPart < 1.5 || vPart > 5.5 ? 0.45 : 0.12);`)}}static blockColour(e){let t=Math.floor(e/2+b2.hash(Math.floor(e/5))*2);return new q(lw[Math.floor(b2.hash(t+211)*lw.length)])}static dressing(){let e=[],t=(t,n)=>{t.deleteAttribute(`uv`),t.setAttribute(`aPart`,new Ea(new Float32Array(t.attributes.position.count).fill(n),1)),e.push(t)};t(new X(.12,.62,12.4).translate(-4.45,10.62,0),uw.fascia),t(new X(.06,1.35,12.1).translate(-4.68,1.05,0),uw.banner),t(new X(.05,1.5,12.1).translate(4.74,8.9,0),uw.wall);for(let e=0;e<9;e++){let n=cw+e*rw,r=aw+e*iw,i=16*ow,a=-.6499999999999995;t(new sf(.42,i).rotateX(-Math.PI/2).translate(n+.08,r+.43,a),uw.seat),t(new sf(i,.42).rotateY(-Math.PI/2).rotateZ(-.16).translate(n+.33,r+.64,a),uw.seat)}for(let e of[-3,1.4])t(new X(.22,.09,11.2).translate(e,10.42-.07*(e-.4),0),uw.lamp);for(let e of[-1,1]){t(new El(.03,.045,2.6,5,1,!0).translate(-4.3,11.95,e*5.8),uw.pole),t(new sf(1.7,1.05,7,1).rotateY(Math.PI/2).translate(-4.3,12.65,e*6.65),uw.flag);let n=new eu(1.35,.5,8,1,!0).toNonIndexed();n.computeVertexNormals(),t(n.setIndex(Array.from({length:n.attributes.position.count},(e,t)=>t)).translate(-5.9,3.5,e*3.1),uw.parasol),t(new El(.03,.03,2.6,5,1,!0).translate(-5.9,2.2,e*3.1),uw.parasol)}return c2(e)}static building(){let e=[],t=(t,n)=>{t.deleteAttribute(`uv`),t.setAttribute(`aSteel`,new Ea(new Float32Array(t.attributes.position.count).fill(n),1)),e.push(t)},[n,r,i,a]=[0,1,2,3];for(let e=0;e<9;e++){let r=cw+e*rw,i=aw+e*iw;t(new X(.98,i,12.4).translate(r,i/2,0),n),t(new X(rw/2,iw/2,.95).translate(r+rw/4,i+iw/4,5.300000000000001),a)}t(new X(.16,2.35,12.4).translate(-4.9,1.17,0),n);for(let e of[2.62,2.92])t(new X(.05,.05,12.4).translate(-4.9,e,0),r);for(let e of[-4.1,0,4.1])t(new X(.05,.6,.05).translate(-4.9,2.62,e),r);for(let e of[-6.1])t(new X(.34,10.3,.3).translate(4.6,5.15,e),r),t(new X(.2,7,.2).translate(1.2,6.9,e),r),t(new X(9.3,.34,.2).rotateZ(-.07).translate(.4,10.12,e),r),t(new X(4.6,.14,.14).rotateZ(-.62).translate(-.62,8.75,e),r);for(let e of[-3.9,-1.6,.8,3.1])t(new X(.12,.16,12.4).translate(e,10.26-.07*(e-.4),0),r);return t(new X(9.6,.1,12.4).rotateZ(-.07).translate(.4,10.42,0),i),t(new X(.12,9.6,12.4).translate(4.86,5.2,0),i),c2(e)}static spectator(e){let t=(e,t)=>{let n=e.index?e.toNonIndexed():e;return n.deleteAttribute(`uv`),n.setAttribute(`aBody`,new Ea(new Float32Array(n.attributes.position.count).fill(t),1))};return c2(e?[t(new El(.21,.17,.5,6,1,!0).scale(.68,1,1).translate(0,.27,0),0),t(new El(.07,.21,.1,6,1,!0).scale(.8,1,1).translate(0,.57,0),0),t(new af(.125,0).scale(1,1.15,.92).translate(-.02,.73,0),1),t(new X(.42,.15,.34).translate(-.24,.07,0),2),t(new X(.13,.42,.3).translate(-.4,-.2,0),2),...[-1,1].map(e=>t(new El(.035,.05,.62,3,1,!0).rotateX(e*.35).translate(-.02,.76,e*.3),3)),t(new sf(.025,.95).rotateY(-Math.PI/2).translate(-.02,1.37,.34),4),t(new sf(.72,.48,3,1).rotateY(-Math.PI/2).translate(-.02,1.6,.72),4)]:[t(new El(.19,.24,.62,4,1,!0).translate(0,.27,0),0),t(new El(.1,.12,.26,4,1,!0).translate(-.02,.72,0),1)])}setGloom(e){this.uniforms.uGloom.value=e}animate(e,t,n,r,i){let a=this.uniforms;a.uTime.value=(a.uTime.value+e)%3600,a.uGust.value=i;let o=a.uPasser.value;o.x=t,o.y=n;let s=Math.min(1,r/25);o.z+=(s-o.z)*(1-Math.exp(-e*(s>o.z?4:.6)))}},mw={knee:[.03,.5,.13],foot:[-.01,.09,.15]},hw={knee:[.12,.5,.11],foot:[.14,.09,.13]},gw={waiting:{hip:.94,lean:.02,look:.35,left:{elbow:[-.1,-.24,.17],hand:[.09,-.42,0],...mw},right:{elbow:[-.1,-.24,.17],hand:[.09,-.42,0],...hw}},crossed:{hip:.94,lean:-.04,look:-.3,left:{elbow:[.05,-.27,.06],hand:[.24,-.2,-.22],...hw},right:{elbow:[.05,-.27,.06],hand:[.27,-.14,-.22],...mw}},working:{hip:.87,lean:.62,look:0,left:{elbow:[.16,-.25,.05],hand:[.4,-.38,0],knee:[.14,.47,.13],foot:[-.02,.09,.15]},right:{elbow:[.12,-.27,.06],hand:[.34,-.44,0],knee:[.02,.46,.13],foot:[-.2,.09,.14]}},rail:{hip:.93,lean:.24,look:.4,left:{elbow:[.14,-.24,.07],hand:[.36,-.22,-.06],...mw},right:{elbow:[.14,-.24,.07],hand:[.36,-.22,-.06],...hw}},seated:{hip:.56,lean:.1,look:.15,left:{elbow:[.08,-.27,.06],hand:[.34,-.26,-.03],knee:[.42,.56,.12],foot:[.4,.1,.12]},right:{elbow:[.08,-.27,.06],hand:[.34,-.3,-.03],knee:[.42,.56,.12],foot:[.36,.1,.13]}}},_w=new W(0,1,0);function vw(e,t,n,r){let i=t.clone().sub(e),a=i.length();return new El(r,n,a+(n+r)*.5,7,1,!0).applyQuaternion(new pn().setFromUnitVectors(_w,i.divideScalar(a))).translate((e.x+t.x)/2,(e.y+t.y)/2,(e.z+t.z)/2)}var yw=(e,t,n=1,r=1,i=1)=>new lf(e,7,5).scale(n,r,i).translate(t.x,t.y,t.z),bw=[0x9c1f24,1916782,0xc26a24,1858634,599e4,8072279,0xb8973a,2303532,3963040,7175996];function xw(e,t){let n=e.index?e.toNonIndexed():e;n.deleteAttribute(`uv`);let r=n.attributes.position.count,i=new q(t.colour),a=new Float32Array(r*3),o=new Float32Array(r*4);for(let e=0;e<r;e++)a.set([i.r,i.g,i.b],e*3),o.set([t.team??0,t.glow??0,t.day??1,t.gloss??0],e*4);return n.setAttribute(`color`,new Ea(a,3)),n.setAttribute(`aPaint`,new Ea(o,4)),n}var $=(e,t,n,r,i,a,o)=>xw(new X(e,t,n).translate(r,i,a),o);function Sw(e,t,n,r,i,a,o=!0){let s={suit:{colour:0xffffff,team:1,day:a},trim:{colour:0xffffff,team:1,day:a},dark:{colour:1513756,day:a},skin:{colour:0xb98468,day:a},helmet:{colour:0xd9d8d2,gloss:.45,day:a},visor:{colour:1053720,gloss:.9,day:a}};return function(e,t){let n=[],r=(e,...t)=>{for(let r of t)n.push({geometry:r,part:e})},i=t=>t.rotateZ(-e.lean).translate(0,e.hip,0),a=(t,n,r)=>new W(t,n,r).applyAxisAngle(new W(0,0,1),-e.lean).add(new W(0,e.hip,0));r(`suit`,i(new of([[.03,-.12],[.15,-.07],[.168,.02],[.148,.15],[.172,.3],[.19,.41],[.15,.485],[.062,.53],[.055,.6]].map(([e,t])=>new U(e,t)),10).scale(.68,1,1))),r(`dark`,i(new El(.156,.166,.045,10,1,!0).scale(.72,1,1.02).translate(0,.1,0)));let o=t=>{let n=a(.02,.68,0);return t.rotateY(e.look).translate(n.x,n.y,n.z)};t?(r(`helmet`,o(new lf(.138,10,7).scale(1.08,1.06,.95))),r(`visor`,o(new lf(.143,8,2,Math.PI*.6,Math.PI*.8,Math.PI*.36,Math.PI*.2).scale(1.08,1.06,.95)))):(r(`skin`,o(new lf(.105,8,6).scale(1.02,1.22,.86))),r(`trim`,o(new lf(.115,8,3,0,Math.PI*2,0,Math.PI*.42).scale(1.04,1.18,.92).translate(0,.012,0))),r(`trim`,o(new El(.085,.085,.012,8).scale(1.1,1,.95).translate(.105,.055,0))),r(`dark`,o(yw(.04,new W(0,0,.095),.9,1.2,.6)),o(yw(.04,new W(0,0,-.095),.9,1.2,.6))));for(let t of[-1,1]){let n=t<0?e.left:e.right,i=[0,.435,.185],o=e=>a(i[0]+e[0],i[1]+e[1],t*(i[2]+e[2])),s=o([0,0,0]),c=o(n.elbow),l=o(n.hand);r(`suit`,yw(.068,s),vw(s,c,.062,.048),yw(.048,c),vw(c,l,.047,.036)),r(`dark`,yw(.046,l,1.15,1,.8));let u=new W(0,e.hip-.03,t*.085),d=new W(n.knee[0],n.knee[1],t*n.knee[2]),f=new W(n.foot[0],n.foot[1],t*n.foot[2]);r(`suit`,vw(u,d,.088,.062),yw(.062,d),vw(d,f,.06,.045)),r(`dark`,yw(.075,new W(f.x+.055,f.y-.035,f.z),1.75,.72,.66))}return n}(gw[i],o).map(({geometry:i,part:a})=>xw(i.rotateY(r).translate(e,t,n),s[a]))}function Cw(e,t,n,r){return[xw(new El(.34,.34,n,10).translate(e,n/2,t),{colour:1250326,day:r}),xw(new El(.22,.22,.02,10).translate(e,n+.01,t),{colour:0xc09a34,day:r})]}function ww(e){let t=8.02,n=[$(9.6,.34,t,-.1,4.35,0,{colour:0xcfd2d2}),$(10,4.2,.3,-.4,2.1,4,{colour:0xc6c9ca,day:.8}),$(9.6,4.2,.12,-.5,2.1,-3.95,{colour:0xc6c9ca,day:.8}),$(7.9,2.7,.1,-1.05,5.85,3.95,{colour:0xd2d5d5}),$(7.9,2.7,.1,-1.05,5.85,-3.95,{colour:0xd2d5d5}),$(.3,8.6,t,-5,4.3,0,{colour:0xb9bdbf}),$(.1,4.2,t,-2,2.1,0,{colour:0xffffff,team:1,day:.42}),$(.12,1.1,t,-1.98,3.3,0,{colour:0xd9dcdc,day:.42}),$(.22,.98,t,4.72,4.36,0,{colour:0xffffff,team:1}),$(.06,.82,3.28,4.87,4.36,0,{colour:0xffffff,team:2}),$(.5,4,.62,4.45,2,4,{colour:0xe6e7e5}),$(.52,.5,.64,4.45,.25,4,{colour:2764081}),$(.14,.62,t,4.3,3.62,0,{colour:9409945,day:.8}),$(.1,2.5,t,2.9,5.85,0,{colour:1779504,gloss:1}),$(5.2,.05,t,.2,7,0,{colour:0xfff0d8,glow:.22}),$(9.9,.3,t,.2,7.3,0,{colour:0xe4e6e5}),$(.16,.46,t,5.15,7.3,0,{colour:3817543}),$(.05,.62,t,4.72,5.35,0,{colour:9413806,gloss:.9}),$(.08,.06,t,4.72,5.72,0,{colour:0xb9bfc3,gloss:.4}),$(6.4,.05,t,1.3,.03,0,{colour:9146516,day:.62,gloss:.55})];if(!e)return c2(n);for(let e=0;e<6;e++)n.push($(.16,2.5,.07,2.96,5.85,-4+e*8/6+.02,{colour:0xc3c8ca}));for(let e=0;e<9;e++)n.push($(.12,.03,t,4.31,3.36+e*.065,0,{colour:e%2==0?6120295:0xa5abae,day:.85}));for(let e of[0,2.6])for(let t of[-2.2,1.6])n.push($(.22,.05,2.6,e,4.13,t,{colour:0xf2f7ff,glow:1}));return n.push($(2.6,1,.6,-.4,.5,3.45,{colour:0xffffff,team:1,day:.6}),$(2.7,.06,.66,-.4,1.03,3.45,{colour:2829874,day:.6}),$(.6,1.5,2.2,-1.6,.75,-2.4,{colour:3159097,day:.6}),$(.05,.55,.95,-1.9,2.35,-.7,{colour:4165572,glow:.55}),$(.05,.55,.95,-1.9,2.35,.4,{colour:4825979,glow:.4}),$(1,.5,.05,-.3,1.55,3.6,{colour:4165572,glow:.5}),...function(e){let t=(t,n)=>xw(new El(.34,.34,.34,10).rotateX(Math.PI/2).translate(t,.42,n),{colour:1052947,day:e});return[xw(new El(.14,.42,2.3,6).rotateZ(-Math.PI/2).scale(1,.62,1).translate(2.5,.52,0),{colour:0xffffff,team:1,gloss:.6,day:e}),$(2.4,.5,1.25,.2,.48,0,{colour:0xffffff,team:1,gloss:.6,day:e}),$(1.5,.42,.42,-.1,.92,0,{colour:1513756,gloss:.5,day:e}),$(.4,.06,1.75,3.7,.26,0,{colour:1513756,gloss:.5,day:e}),$(.35,.34,.95,-1.4,.98,0,{colour:1513756,gloss:.5,day:e}),t(2.4,.78),t(2.4,-.78),t(-.95,.76),t(-.95,-.76)]}(.6),...Cw(3.5,3.15,1.3,.85),...Cw(2.75,3.25,.98,.75),...Cw(3.6,-3.35,.98,.85),...Sw(.9,.05,1.55,1.6,`working`,.6),...Sw(4.15,.05,-2.35,-.3,`waiting`,.95),...Sw(1.5,.05,-1.75,-1.5,`crossed`,.6,!1),...Sw(4.4,4.52,1.3,.2,`rail`,.9,!1),...Sw(4.36,4.52,-.9,-.4,`rail`,.9,!1),$(1.7,.9,2.2,-2.2,7.9,1.2,{colour:0xaab0b3}),$(1.2,.5,1.2,-2,7.7,-2.1,{colour:9409945})),c2(n)}function Tw(e){return new q(bw[e%bw.length])}var Ew=`
  vec3 roomBehind(vec3 spot, vec3 ray, float shop) {
    const vec3 size = vec3(4.2, 2.45, 4.0);
    const float ground = 4.55;
    vec3 d = normalize(ray);
    d += vec3(lessThan(abs(d), vec3(1e-4))) * 1e-4;
    // Place inside the room: x runs inwards from the glass, y up from the floor, z along the pit lane.
    float number = floor(spot.z / size.z);
    vec3 p = vec3(0.0, spot.y - ground, spot.z - number * size.z);
    d.x = max(-d.x, 1e-3);
    vec3 t = (mix(vec3(0.0), size, step(0.0, d)) - p) / d;
    float hit = min(t.x, min(t.y, t.z));
    vec3 at = p + d * hit;
    float tone = fract(sin((shop * 17.0 + number) * 12.9898) * 43758.5453);
    vec3 wall = mix(vec3(0.62, 0.56, 0.47), vec3(0.4, 0.47, 0.52), tone);
    vec3 c;
    if (hit == t.y) {
      vec2 lamp = abs(fract(at.xz * vec2(0.48, 0.5)) - 0.5);
      c = d.y > 0.0 ? mix(vec3(0.6, 0.57, 0.52), vec3(2.6, 2.2, 1.6), step(max(lamp.x, lamp.y), 0.13)) : vec3(0.2, 0.15, 0.11);
    } else if (hit == t.x) {
      // A framed picture on the back wall and a bar in front of it.
      vec2 frame = abs(vec2(at.z - 2.0, at.y - 1.55)) - vec2(0.8, 0.42);
      c = max(frame.x, frame.y) < 0.0 ? mix(vec3(0.5, 0.1, 0.08), vec3(0.1, 0.25, 0.42), fract(tone * 7.0)) : wall;
      if (at.y < 0.95 && abs(at.z - 2.0) < 1.6) c = vec3(0.16, 0.1, 0.07);
    } else c = wall * 0.8;
    // Darker away from the window, and in the corners.
    vec3 corner = min(at, size - at);
    return c * (1.0 - 0.1 * at.x) * (0.65 + 0.35 * smoothstep(0.0, 0.5, corner.y + step(0.0, -abs(hit - t.y))));
  }`,eT=4.5,tT=128,nT=4.4,rT=class{pos=[];uv=[];colour=[];track=[];index=[];quad(e,t,n,r){this.index.push(e,t,n,t,r,n)}geometry(e){let t=new go;return t.setAttribute(`position`,new J(this.pos,3)),t.setAttribute(`uv`,new J(this.uv,2)),this.colour.length>0&&t.setAttribute(`color`,new J(this.colour,3)),e&&t.setAttribute(`aTrack`,new J(this.track,4)),t.setIndex(new Ea(new Uint32Array(this.index),1)),t.computeVertexNormals(),t}},iT=class{group=new ui;road=[];instanced=[];asphaltUniforms;spline;surface;guide;wetMaterials=[];constructor(e,t,n,r){this.guide=r,this.spline=e,this.surface=t,this.group.name=`Track`;let i=function(e,t){let n=new cc(t.data,t.size,t.size,O);n.wrapS=n.wrapT=iu,n.magFilter=s,n.minFilter=l,n.generateMipmaps=!0,n.unpackAlignment=1,n.colorSpace=``,n.needsUpdate=!0;let r={uWetness:{value:0},uPuddles:{value:0},uDryLine:{value:0},uRain:{value:0},uTime:{value:0},uPuddleMap:{value:n},uDetailMap:{value:e.asphaltDetail},uAggregateMap:{value:e.asphaltNormal},uWearMap:{value:e.asphaltWear},uLook:{value:new rr(mS.roughness,mS.racingLine,mS.damp,mS.dampAmount)},uReflection:{value:null},uReflectionMatrix:{value:new K},uReflectionCentre:{value:new W},uReflectionStrength:{value:0},uRush:{value:0},uCar:{value:new rr(0,0,0,1)}},i=new Z({color:0xffffff,roughness:.9,metalness:0,vertexColors:!0});return i.name=`Asphalt`,i.onBeforeCompile=e=>{Object.assign(e.uniforms,r,uS),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
        attribute vec4 aTrack;
        varying vec4 vTrack;
        varying vec3 vWorld;`).replace(`#include <project_vertex>`,`#include <project_vertex>
        vTrack = aTrack;
        vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
        #define PUDDLE_TILE ${t.tile.toFixed(1)}
        varying vec4 vTrack;
        varying vec3 vWorld;
        uniform float uWetness, uPuddles, uDryLine, uRain, uTime, uReflectionStrength, uRush;
        uniform sampler2D uDetailMap, uAggregateMap, uWearMap, uReflection;
        uniform vec4 uLook;
        uniform mat4 uReflectionMatrix;
        uniform vec3 uReflectionCentre;
        uniform vec4 uCar;
        ${hS}
        float groundHeight(vec2 uv, vec4 slope) { return textureGrad(uDetailMap, uv, slope.xy, slope.zw).b; }
        ${dS}
        // Expanding drop rings, one per cell and period; returns a surface slope.
        vec2 rainRipples(vec2 p, float t) {
          vec2 slope = vec2(0.0);
          for (int layer = 0; layer < 2; layer++) {
            vec2 q = p * (layer == 0 ? 3.1 : 4.7) + float(layer) * 7.3;
            vec2 cell = floor(q);
            vec3 h = fract(sin(vec3(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)), dot(cell, vec2(419.2, 371.9)))) * 43758.5453);
            float phase = fract(t * (1.1 + h.z) + h.x);
            vec2 d = fract(q) - 0.25 - 0.5 * h.xy;
            float r = length(d);
            float ring = r - phase * 0.42;
            slope += (d / max(r, 1e-3)) * sin(ring * 46.0) * exp(-ring * ring * 260.0) * (1.0 - phase);
          }
          return slope;
        }`).replace(`#include <color_fragment>`,`#include <color_fragment>
        // At speed the stones close by smear into streaks along the road.
        float smear = uRush * (1.0 - smoothstep(10.0, 48.0, length(vViewPosition)));
        // Slow enough to see single stones, they stand out of the bitumen; a film of water levels them.
        vec2 stoneUv = groundParallax(vWorld.xz * 0.55, 0.011 * (1.0 - smoothstep(0.1, 0.5, smear)) * (1.0 - 0.8 * uWetness), vViewPosition, normalize(vNormal));
        vec3 detailA = texture2D(uDetailMap, stoneUv).rgb;
        detailA = mix(detailA, texture2D(uDetailMap, vec2(vTrack.x * 0.8, vTrack.w * 0.02)).rgb, smear);
        vec3 detailB = texture2D(uDetailMap, vWorld.xz * 0.071 + 0.37).rgb;
        float lineOffset = vTrack.x - vTrack.y;
        float onTrack = 1.0 - smoothstep(vTrack.z - 0.05, vTrack.z + 0.05, abs(vTrack.x));
        // Rubber: a dark, smoother band on the racing line with twin tyre tracks.
        float rubber = exp(-pow(lineOffset / 2.1, 2.0)) * onTrack;
        rubber *= 0.72 + 0.28 * (exp(-pow((abs(lineOffset) - 0.8) / 0.32, 2.0)));
        float dried = uDryLine * exp(-pow(lineOffset / 1.7, 2.0));
        float wet = uWetness * (1.0 - dried);
        float puddle = puddleMask(vWorld.xz, uPuddles) * (1.0 - dried);
        float film = 1.0 - (1.0 - wet) * (1.0 - wet);

        vec2 wear = texture2D(uWearMap, vWorld.xz * 0.017).rg;
        // Micro-variation at two scales that never line up: metres and decimetres.
        float micro = texture2D(uWearMap, vWorld.xz * 0.043 + 0.21).b * 0.6 + texture2D(uWearMap, vWorld.zx * 0.19 + 0.63).b * 0.4;
        // Tyres dry the racing line first, and real rain takes over from the patches.
        float damp = wear.r * uLook.w * (1.0 - 0.8 * rubber) * (1.0 - film);

        vec3 tarmac = vec3(0.098, 0.099, 0.103) * detailA.r * (0.72 + 0.4 * detailB.r);
        tarmac *= 0.86 + 0.28 * micro;
        tarmac *= 1.0 - 0.42 * rubber;
        // Repairs: now and then a rectangle of newer, darker tarmac with a sealed joint around it.
        vec2 lot = vec2(vTrack.w / 31.0, vTrack.x / 3.7 + 0.5);
        vec2 lotAt = fract(lot);
        vec3 lotHash = fract(sin(vec3(dot(floor(lot), vec2(127.1, 311.7)), dot(floor(lot), vec2(269.5, 183.3)), dot(floor(lot), vec2(419.2, 371.9)))) * 43758.5453);
        vec2 lotEdge = min(lotAt - lotHash.xy * vec2(0.4, 0.06), 1.0 - lotAt - lotHash.yx * vec2(0.4, 0.06)) * vec2(31.0, 3.7);
        float lotIn = min(lotEdge.x, lotEdge.y) + 0.05 * (wear.g - 0.5);
        float soft = max(fwidth(lotIn), 0.012);
        float patched = step(0.88, lotHash.z) * onTrack;
        tarmac *= 1.0 - 0.24 * patched * smoothstep(-soft, soft, lotIn);
        // Joints between the lanes the paver laid, sealed with bitumen that wanders a little.
        float wander = 0.12 * (wear.g - 0.5) + 0.05 * (micro - 0.5);
        float lane = abs(abs(vTrack.x + wander) - 1.85);
        float across = abs(fract(vTrack.w / 87.0) - 0.5) * 87.0 + wander;
        float jointSoft = max(fwidth(vTrack.x), 0.01);
        float joint = 1.0 - smoothstep(0.018, 0.018 + jointSoft, lane);
        joint = max(joint, 1.0 - smoothstep(0.03, 0.03 + max(fwidth(vTrack.w), 0.012), across));
        joint = max(joint, patched * (1.0 - smoothstep(0.03, 0.03 + soft, abs(lotIn))));
        float seal = joint * onTrack * min(1.0, 0.03 / jointSoft) * (1.0 - smear);
        tarmac *= 1.0 - 0.55 * seal;
        // Skid marks: pairs of dark stripes that begin hard and fade out.
        float skidCell = floor(vTrack.w / 46.0);
        vec3 skidHash = fract(sin(skidCell * vec3(12.9898, 78.233, 37.719)) * 43758.5453);
        float skidAt = fract(vTrack.w / 46.0);
        float skidLat = abs(abs(lineOffset - (skidHash.x - 0.5) * 3.4 - (skidAt - 0.5) * (skidHash.z - 0.5) * 1.6) - 0.79);
        float skid = step(0.45, skidHash.y) * smoothstep(0.02, 0.05, skidAt) * (1.0 - smoothstep(0.25, 0.4 + 0.55 * skidHash.z, skidAt));
        skid *= (1.0 - smoothstep(0.11, 0.17, skidLat)) * onTrack;
        tarmac *= 1.0 - 0.4 * skid * (0.65 + 0.35 * detailA.b);
        tarmac *= 1.0 - 0.38 * damp;
        // Painted white line, worn by the aggregate underneath.
        float aa = max(fwidth(vTrack.x), 1e-4);
        float edge = abs(abs(vTrack.x) - (vTrack.z - 0.16));
        float paint = (1.0 - smoothstep(0.075 - aa, 0.075 + aa, edge)) * (0.86 + 0.14 * detailA.b);
        diffuseColor.rgb = mix(diffuseColor.rgb * tarmac, vec3(0.62), paint);
        // Water fills the pores: darker, more saturated base.
        diffuseColor.rgb *= mix(1.0, 0.5, film);
        diffuseColor.rgb *= mix(1.0, 0.55, puddle);`).replace(`#include <roughnessmap_fragment>`,`
        float dryRoughness = min(1.0, detailA.g * uLook.x * (0.82 + 0.2 * wear.g + 0.16 * micro));
        dryRoughness = mix(dryRoughness, uLook.y, rubber * 0.7);
        dryRoughness = mix(dryRoughness, 0.42, 0.7 * seal);
        dryRoughness = mix(dryRoughness, uLook.z, damp);
        dryRoughness = mix(dryRoughness, 0.55, paint);
        float roughnessFactor = mix(dryRoughness, 0.27 + 0.1 * detailB.g, film);
        roughnessFactor = mix(roughnessFactor, 0.04, puddle);`).replace(`#include <normal_fragment_maps>`,`
        vec3 roadNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);
        vec2 grain = texture2D(uAggregateMap, stoneUv).xy * 2.0 - 1.0;
        vec2 slope = grain * mix(0.6, 0.16, film) * (1.0 - puddle) * (1.0 - 0.8 * smear);
        slope += (texture2D(uAggregateMap, vWorld.xz * 0.031).xy * 2.0 - 1.0) * 0.05 * (1.0 - puddle);
        if (uRain > 0.01) {
          float near = 1.0 - smoothstep(12.0, 45.0, length(vViewPosition));
          if (near > 0.0) slope += rainRipples(vWorld.xz, uTime) * (0.05 + 0.3 * puddle) * film * uRain * near;
        }
        roadNormal = normalize(roadNormal + vec3(slope.x, 0.0, slope.y));
        normal = normalize((viewMatrix * vec4(roadNormal, 0.0)).xyz);`).replace(`#include <aomap_fragment>`,`
        // Ambient occlusion: pores between the stones, and the car body shading the road beneath it.
        vec2 fromCar = vWorld.xz - uCar.xy;
        vec2 local = abs(vec2(fromCar.x * uCar.w - fromCar.y * uCar.z, fromCar.x * uCar.z + fromCar.y * uCar.w)) - vec2(0.62, 2.1);
        float underCar = exp(-2.6 * length(max(local, 0.0)));
        float ambientOcclusion = mix(0.68, 1.0, max(detailA.b, film)) * (1.0 - 0.82 * underCar);
        reflectedLight.indirectDiffuse *= ambientOcclusion;
        reflectedLight.indirectSpecular *= ambientOcclusion;`).replace(`#include <opaque_fragment>`,`
        #ifdef USE_ENVMAP
          // Water film: extra dielectric layer over the tarmac, driven by the live environment map.
          vec3 waterView = normalize(vViewPosition);
          float fresnel = 0.02 + 0.98 * pow(1.0 - saturate(dot(normal, waterView)), 5.0);
          float layer = film * (0.35 + 0.65 * puddle);
          vec3 mirror = getIBLRadiance(waterView, normal, mix(0.3, 0.05, puddle));
          if (uReflectionStrength > 0.0) {
            vec4 rc = uReflectionMatrix * vec4(vWorld, 1.0);
            vec2 ruv = rc.xy / rc.w + slope * 0.06;
            // The mirror plane is fitted to the road around the car, so trust it only nearby.
            float trust = uReflectionStrength * (1.0 - smoothstep(35.0, 130.0, distance(vWorld, uReflectionCentre)));
            trust *= step(0.0, rc.w) * smoothstep(0.0, 0.03, ruv.x) * smoothstep(0.0, 0.03, ruv.y);
            trust *= smoothstep(0.0, 0.03, 1.0 - ruv.x) * smoothstep(0.0, 0.03, 1.0 - ruv.y);
            vec3 blurred = texture2D(uReflection, ruv, mix(3.5, 0.0, puddle)).rgb;
            mirror = mix(mirror, blurred, trust);
          }
          outgoingLight = mix(outgoingLight, mirror, saturate(fresnel * layer * 1.35));
        #endif
        #include <opaque_fragment>`)},{material:i,uniforms:r}}(n,t.puddles);this.asphaltUniforms=i.uniforms;let a=new Z({map:n.kerbMap,normalMap:n.kerbNormal,aoMap:n.kerbOrm,roughnessMap:n.kerbOrm,roughness:1,metalness:0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-2});fS(a,`kerb`,.03,`smoothstep(0.14, 0.34, abs(fract(uv.y * 8.0) - 0.5))`);let o=fS(new Z({map:n.gravelMap,normalMap:n.gravelNormal,roughness:.95,vertexColors:!0}),`gravel`,.035,pS(2.4)),c=fS(xS(new Z({map:n.grassMap,normalMap:n.grassNormal,roughness:.95,vertexColors:!0})),`grass`,.05,pS(6.5));for(let[e,t]of[[a,.16],[o,.6],[c,.62]])this.wetMaterials.push({material:e,dry:e.roughness,wet:t,colour:e.color.clone()});this.buildRibbon(i.material,a,o,c),this.buildPaint(),this.buildBoards()}setWetness(e){for(let t of this.wetMaterials)t.material.roughness=H.lerp(t.dry,t.wet,e),t.material.color.copy(t.colour).multiplyScalar(1-.38*e)}buildRibbon(e,t,n,r){let{spline:i}=this,a=i.count,o=u8.createFrame();for(let i=0;i<a;i+=tT){let s=Math.min(a,i+tT),c={asphalt:new rT,kerb:new rT,gravel:new rT,grass:new rT},l=null;for(let e=i;e<=s;e++){let t=this.crossSection(e%a,e,o,c);if(l){let n=(e-1+a)%a;this.link(c,l,t,n,e%a)}l=t}let u=(e,t,n)=>{if(e.index.length===0)return;let r=new Y(e.geometry(n),t);r.receiveShadow=!0,r.matrixAutoUpdate=!1,this.group.add(r),this.road.push(r)};u(c.asphalt,e,!0),u(c.kerb,t,!1),u(c.gravel,n,!1),u(c.grass,r,!1)}}stationsScratch=Array.from({length:17},()=>({lat:0,y:0}));crossSection(e,t,n,r){let{spline:i,surface:a}=this,o=e*i.spacing;i.sample(o,n);let s=n.halfWidth,c=this.stationsScratch,l=(e,t,r,a,o,l)=>{let u=s+ex,d=Math.max(u,s+t),f=Math.max(d,s+t+r),p=Math.max(f+.3,a+.8),m=[s,u,d,f,p,p+13];for(let t=0;t<6;t++){let r=c[o+l*t];r.lat=e*m[t],r.y=i.heightAt(n,r.lat)-(t===5?eT:0)}};l(-1,a.runoffL[e],a.gravelL[e],n.extentL,5,-1),l(1,a.runoffR[e],a.gravelR[e],n.extentR,11,1);for(let e=1;e<6;e++){let t=c[5+e];t.lat=H.lerp(-s,s,e/6),t.y=i.heightAt(n,t.lat)}let u=[],d=t*i.spacing,f=(e,t,r,i,a,o)=>{let s=n.x-n.tz*t.lat,c=n.z+n.tx*t.lat;return e.pos.push(s,t.y+r,c),e.uv.push(i,a),e.colour.push(o,o,o),e.track.push(t.lat,n.racingLine,n.halfWidth,d),e.pos.length/3-1};for(let e=3;e<=13;e++){let t=c[e],n=1+.1*b2.fbm2(d*.011,t.lat*.09+40,3);u.push(f(r.asphalt,t,0,0,0,(Math.abs(t.lat)>s+.01?1.28:1)*n))}let p=(e,t,i)=>{let a=c[t],o=n.x-n.tz*a.lat,s=n.z+n.tx*a.lat,l=e===r.grass?.075*H.clamp(6*Math.sin(d*Math.PI/12),-1,1):0,u=.98+.2*b2.fbm2(o*.008,s*.008,4)+l;return f(e,a,0,o/i,s/i,u)};for(let e of[2,3,13,14])u.push(p(r.gravel,e,1.5));for(let e of[0,1,2,14,15,16])u.push(p(r.grass,e,3.4));let m=(e,t,n)=>{let i=c[e],a=c[t],o=[.006,.045,.07,.006],s=[0,.3,.86,1];for(let e=0;e<4;e++){let t=s[e],c={lat:H.lerp(i.lat,a.lat,t),y:H.lerp(i.y,a.y,t)};u.push(f(r.kerb,c,o[e]*n,t,d/3,1))}};return m(5,4,a.kerbL[e]),m(11,12,a.kerbR[e]),u}link(e,t,n,r,i){let a=this.surface,o=(e,r,i)=>e.quad(t[r],t[i],n[r],n[i]);for(let t=0;t<10;t++)o(e.asphalt,t,t+1);if(Math.max(a.gravelL[r],a.gravelL[i])>.05&&o(e.gravel,11,12),Math.max(a.gravelR[r],a.gravelR[i])>.05&&o(e.gravel,13,14),o(e.grass,15,16),o(e.grass,16,17),o(e.grass,18,19),o(e.grass,19,20),Math.min(a.kerbL[r],a.kerbL[i])>.2)for(let t=0;t<3;t++)o(e.kerb,21+t+1,21+t);if(Math.min(a.kerbR[r],a.kerbR[i])>.2)for(let t=0;t<3;t++)o(e.kerb,25+t,25+t+1)}place(e,t,n,r,i=new W(1,1,1),a=0){let o=this.spline.sample(e,u8.createFrame()),s=new W(o.x-o.tz*t,this.spline.heightAt(o,t)+n,o.z+o.tx*t),c=new pn().setFromAxisAngle(new W(0,1,0),o.heading+Math.PI+a);return r.compose(s,c,i)}buildPaint(){let e=new Z({color:0xd8d8d6,roughness:.6,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4});this.wetMaterials.push({material:e,dry:.6,wet:.2,colour:e.color.clone()});let t=new rT,n=u8.createFrame(),r=(e,r,i,a)=>{let o=t.pos.length/3;for(let[o,s]of[[e,i],[e,a],[r,i],[r,a]])this.spline.sample(o,n),t.pos.push(n.x-n.tz*s,this.spline.heightAt(n,s)+.006,n.z+n.tx*s),t.uv.push(s,o);t.quad(o,o+1,o+2,o+3)},i=this.spline.sample(0,n).halfWidth-.4;for(let e=0;e<2;e++)for(let t=0;t<24;t++)(t+e)%2==0&&r(e*.55,(e+1)*.55,-i+t*i/12,-i+(t+1)*i/12);for(let e=0;e<20;e++){let t=-10-e*8,n=e%2==0?2.5:-2.5;r(t,t+.16,n-1.25,n+1.25),r(t-1.1,t,n-1.25,n-1.1),r(t-1.1,t,n+1.1,n+1.25)}let a=o8.start+o8.taper,o=this.spline.length-a+o8.end-o8.taper,s=o8.inner-.8,c=o8.inner+o8.width-4.2;for(let e=0;e<o-4;e+=4)r(a+e,a+e+4,s,s+.14),r(a+e,a+e+2.4,c,c+.12);for(let e=20;e<o-20;e+=16)r(a+e,a+e+.14,c,c+3.9),r(a+e+7,a+e+7.14,c,c+3.9);let l=new Y(t.geometry(!1),e);l.receiveShadow=!0,this.group.add(l),this.road.push(l)}instance(e,t,n,r,i=this.group){let a=new bc(e,t,n.length),o=a6(n.length*31+7),s=new q;return n.forEach((e,t)=>{a.setMatrixAt(t,e),r>0&&a.setColorAt(t,s.setScalar(1-o()*r))}),a.computeBoundingSphere(),i.add(a),this.instanced.push(a),a}buildTips(e){let t=Math.ceil(this.guide.length/4),[n,r]=r6.canvas(2048,256*t),i=[],a=[];this.guide.forEach((n,o)=>{let s=this.guide[(o+this.guide.length-1)%this.guide.length],c=this.spline.wrap(n.turnIn-s.apex)-40,l=[300,250,200,150,100,50].find(e=>e<=c);if(l===void 0)return;let u=o%4*512,d=Math.floor(o/4)*256;r.save(),r.translate(u,d),r.fillStyle=`#10141a`,r.fillRect(0,0,512,256),r.strokeStyle=`#f4c327`,r.lineWidth=8,r.strokeRect(9,9,494,238),r.save(),r.translate(n.side>0?18:192,28),r.scale(n.side*7.25,7.25),r.lineWidth=3.4,r.lineCap=r.lineJoin=`round`,r.stroke(new Path2D(o9(n))),r.restore(),r.textBaseline=`middle`;let f=(e,t,n,i)=>{r.fillStyle=i,r.font=`800 ${t}px "Helvetica Neue", Arial, sans-serif`,r.fillText(e,206,n,284)};f(`${l} m`,96,80,`#ffffff`),f(n.name,48,152,`#ffffff`),f(s9(n),40,206,`#f4c327`),r.restore();let p=n.turnIn-l,m=this.spline.sample(p,u8.createFrame()),h=-n.side,g=h*Math.min((h>0?m.extentR:m.extentL)-nT/2-.2,m.halfWidth+5.5),_=new sf(nT,nT/2),v=_.attributes.uv;for(let e=0;e<v.count;e++)v.setXY(e,(u+v.getX(e)*512)/2048,1-(d+(1-v.getY(e))*256)/(256*t));let y=this.place(p,g,2.3,new K);a.push(new sf(nT,nT/2).rotateY(Math.PI).applyMatrix4(y)),i.push(_.applyMatrix4(y));for(let t of[-.36,.36])for(let n of[.7,2.1])e.push(this.place(p+.06,g+t*nT,n,new K))});let o=new Sl(n);o.colorSpace=mt,o.anisotropy=8;for(let e of[new Y(c2(i),new Z({map:o,roughness:.5})),new Y(c2(a),new Z({color:0x9a9ea0,roughness:.6,metalness:.3}))])e.castShadow=!0,this.group.add(e)}buildBoards(){let e=new sf(1.3,.95),t=new X(.07,1.5,.07),n=[],r=[],i=new Map,a=new Map,o=(e,t,n)=>{let r=`${e}|${t}`,a=i.get(r);if(!a){let[o,s]=r6.canvas(256,188);s.fillStyle=t,s.fillRect(0,0,256,188),s.strokeStyle=n,s.lineWidth=8,s.strokeRect(8,8,240,172),s.fillStyle=n,s.font=`800 ${e.length<=3?118:e.length<=6?66:40}px "Helvetica Neue", Arial, sans-serif`,s.textAlign=`center`,s.textBaseline=`middle`,s.fillText(e,128,100,220);let c=new Sl(o);c.colorSpace=mt,c.anisotropy=8,a=new Z({map:c,roughness:.5}),i.set(r,a)}return a},s=(e,t,i,s,c,l=1.75,u=1)=>{let d=this.spline.sample(e,u8.createFrame()),f=t>0?d.extentR:d.extentL,p=t*Math.min(f-.5,d.halfWidth+5.5),m=o(i,s,c),h=this.place(e,p,l,new K,new W(u,u,1)),g=a.get(m);g?g.push(h):a.set(m,[h]),r.push(h),n.push(this.place(e+.06,p,.7,new K))};for(let e of this.guide)if(!(e.brakeAt===null||e.speed>150||this.spline.wrap(e.turnIn-e.brakeAt)>200)){if(e.turnIn-e.brakeAt>=40)for(let t of[150,100,50])s(e.turnIn-t,-e.side,String(t),`#f2f2ee`,`#121212`);s(e.brakeAt,e.side,`BRAKE`,`#c8201c`,`#ffffff`,2.1,1.7)}this.buildTips(n);for(let e of r8)s(e.s-34,1,e.name,`#174a2c`,`#f4f4f0`,1.8);let c=u8.createFrame();for(let e=500;e<this.spline.length;e+=500)s(e,-1,`${Math.round(this.spline.sample(e,c).y+360)} m`,`#24476e`,`#f4f4f0`);for(let[t,n]of a)this.instance(e,t,n,.14).castShadow=!0;this.instance(t,new Z({color:9146516,roughness:.5,metalness:.6}),n,.3),this.instance(e.clone().rotateY(Math.PI),new Z({color:0x9a9ea0,roughness:.6,metalness:.3}),r,.2);let l=new ui,u=new Z({color:2764597,roughness:.45,metalness:.7}),d=new X(19,1.1875,.5),f=d.attributes.uv;for(let e=0;e<f.count;e++){let t=Math.abs(d.attributes.normal.getZ(e))>.5;f.setXY(e,t?f.getX(e):.004,H.lerp(uC[0],uC[1],t?.01+.98*f.getY(e):.5))}let p=new Y(d,new Z({map:EC().texture,roughness:.55}));p.position.y=6.84375,l.add(p);for(let e of[-9.4,9.4]){let t=new Y(new X(.45,6.6,.45),u);t.position.set(e,3.3,0),l.add(t)}let m=new as({color:new q(.12,1.9,.35)}),h=e=>Array.from({length:5},(t,n)=>new K().makeTranslation((n-2)*1.5,5.85,e));this.instance(new X(.8,.9,.3),new Z({color:789775,roughness:.6}),h(.1),0,l),this.instance(new X(.42,.42,.05),m,h(.27),0,l),this.place(1,0,0,l.matrix),l.matrixAutoUpdate=!1,l.traverse(e=>{e.castShadow=!0}),this.group.add(l)}},aT=.96,oT=9,sT=12,cT=620,lT={tree:{sector:420,hide:1/0,lod:260},bush:{sector:280,hide:380,lod:90},barrier:{sector:420,hide:1500,lod:260},fence:{sector:280,hide:520,lod:1/0},tyre:{sector:280,hide:800,lod:110},crowd:{sector:280,hide:700,lod:130},dressing:{sector:420,hide:1400,lod:1/0},building:{sector:420,hide:1/0,lod:1/0},pit:{sector:140,hide:1/0,lod:75},pitStand:{sector:420,hide:900,lod:1/0},mast:{sector:560,hide:1800,lod:1/0}};function uT(e,t){return e.onBeforeCompile=e=>{e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying float vRough;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        vRough = 0.0;
        #ifdef USE_INSTANCING
          vRough = (fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * ${t.toFixed(3)};
        #endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying float vRough;`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + vRough, 0.04, 1.0);`)},e.customProgramCacheKey=()=>`rough${t}`,e}function dT(e,t){let n=e.attributes.position.count;return e.setAttribute(`aBoard`,new Ea(Float32Array.from({length:n},(e,n)=>t(n)),1))}var fT=class{mesh;cols;rows;minX;minZ;heights;clearance;constructor(e,t){let n=1/0,r=-1/0,i=1/0,a=-1/0;for(let t=0;t<e.count;t++)n=Math.min(n,e.px[t]),r=Math.max(r,e.px[t]),i=Math.min(i,e.pz[t]),a=Math.max(a,e.pz[t]);this.minX=n-cT,this.minZ=i-cT,this.cols=Math.ceil((r-n+2*cT)/sT)+1,this.rows=Math.ceil((a-i+2*cT)/sT)+1;let o=this.cols*this.rows;this.heights=new Float32Array(o),this.clearance=new Float32Array(o);let s=new Float32Array(o*3),c=new Float32Array(o*2),l=new Float32Array(o*3);for(let t=0;t<this.rows;t++)for(let n=0;n<this.cols;n++){let r=this.minX+n*sT,i=this.minZ+t*sT,a=1/0,o=0,u=0,d=0;for(let t=0;t<e.count;t+=8){let n=(e.px[t]-r)**2+(e.pz[t]-i)**2,s=1/(n*n+2e5);u+=s*e.py[t],d+=s,n<a&&(a=n,o=t)}let f=Math.sqrt(a)-((r-e.px[o])*-e.tz[o]+(i-e.pz[o])*e.tx[o]>0?e.extentR[o]:e.extentL[o]),p=Math.sin(r*.0046+1.3)*Math.cos(i*.0039)*17+Math.sin(r*.011+i*.008)*5+b2.fbm2(r*.0065,i*.0065,3)*7,m=H.smoothstep(f,160,620)*46,h=u/d+p*H.smoothstep(f,25,240)+m,g=e.py[o]-eT-.6,_=H.lerp(g,h,H.smoothstep(f,17,83)),v=t*this.cols+n;this.heights[v]=_,this.clearance[v]=f,s.set([r,_,i],v*3),c.set([r/5,i/5],v*2);let y=.72+.24*b2.fbm2(r*.007,i*.007,4),b=.5+.5*b2.simplex2(r*.0031+90,i*.0031);l.set([y*(.86+.14*b),y,y*(.92-.14*b)],v*3)}let u=new Uint32Array((this.cols-1)*(this.rows-1)*6),d=0;for(let e=0;e<this.rows-1;e++)for(let t=0;t<this.cols-1;t++){let n=e*this.cols+t;u.set([n,n+this.cols,n+1,n+1,n+this.cols,n+this.cols+1],d),d+=6}let f=new go;f.setAttribute(`position`,new Ea(s,3)),f.setAttribute(`uv`,new Ea(c,2)),f.setAttribute(`color`,new Ea(l,3)),f.setIndex(new Ea(u,1)),f.computeVertexNormals(),this.mesh=new Y(f,t),this.mesh.matrixAutoUpdate=!1,this.mesh.name=`Terrain`}lookup(e,t,n){let r=H.clamp((t-this.minX)/sT,0,this.cols-1.001),i=H.clamp((n-this.minZ)/sT,0,this.rows-1.001),a=Math.floor(r),o=Math.floor(i),s=(t,n)=>e[n*this.cols+t],c=r-a,l=i-o;return H.lerp(H.lerp(s(a,o),s(a+1,o),c),H.lerp(s(a,o+1),s(a+1,o+1),c),l)}height(e,t){return this.lookup(this.heights,e,t)}gap(e,t){return this.lookup(this.clearance,e,t)}get bounds(){return[this.minX,this.minZ,this.minX+(this.cols-1)*sT,this.minZ+(this.rows-1)*sT]}},pT=class{sectors=new Map;range;constructor(e){this.range=e}add(e,t){let n=e.elements,r=`${Math.floor(n[12]/this.range.sector)}:${Math.floor(n[14]/this.range.sector)}`,i=this.sectors.get(r);i||(i={matrices:[],colours:[]},this.sectors.set(r,i)),i.matrices.push(e),t&&i.colours.push(t)}shuffle(e){for(let{matrices:t,colours:n}of this.sectors.values())for(let r=t.length-1;r>0;r--){let i=Math.floor(e()*(r+1));[t[r],t[i]]=[t[i],t[r]],n.length&&([n[r],n[i]]=[n[i],n[r]])}}build(e,t,n,r,i,a=null){let o=[];for(let i of this.sectors.values()){let s=new bc(e,t,i.matrices.length);i.matrices.forEach((e,t)=>s.setMatrixAt(t,e)),i.colours.forEach((e,t)=>s.setColorAt(t,e)),s.computeBoundingSphere(),s.matrixAutoUpdate=!1,s.castShadow=r,s.receiveShadow=r,n.add(s),o.push({mesh:s,range:this.range,near:e,far:a,full:i.matrices.length})}return i.push(...o),o}},mT=new W(0,1,0),hT=[[-150,9,-1],[120,6,-1],[330,4,-1],[860,7,-1],[1190,4,1],[2290,6,-1],[3900,6,-1],[6700,5,-1]],gT=12.4,_T=class e{group=new ui;counts={};spline;surface;terrain;cones;flares=[];sectors=[];trees=new Set;crowds=new Set;stands=new pw;lampMaterial=new Z({color:0xd8dde0,roughness:.25,metalness:.1,emissive:0xfff1d6,emissiveIntensity:0});treeDensity=1;crowdDensity=1;viewDistance=1;eye=new W;frustum=new wc;projection=new K;groundMaterial;constructor(e,t,n){this.spline=e,this.surface=t,this.group.name=`Environment`,this.groundMaterial=xS(new Z({map:n.grassMap,normalMap:n.grassNormal,roughness:.96,vertexColors:!0})),this.terrain=new fT(e,this.groundMaterial),this.group.add(this.terrain.mesh),this.buildTrees(n),this.buildBarriers(n.fenceCard,n.brushedNormal),this.buildMarshalPosts(),this.buildGrandstands(),this.buildPitComplex(),this.buildLightMasts(),this.cones=new tC(e,t),this.counts.cones=this.cones.mesh.count,this.group.add(this.cones.mesh)}setWetness(e){this.groundMaterial.color.setScalar(1-.35*e),this.groundMaterial.roughness=H.lerp(.96,.7,e)}applyQuality(e){this.treeDensity=e.treeDensity,this.crowdDensity=e.crowdDensity,this.viewDistance=e.viewDistance,uS.uParallaxSteps.value=e.parallaxSteps;for(let t of this.trees)t.mesh.castShadow=e.treeShadows}animate(e,t,n,r,i){this.stands.animate(e,t,n,r,i),SS.uTreeTime.value=(SS.uTreeTime.value+e)%3600,SS.uTreeGust.value=i}setGloom(e){let t=H.smoothstep(e,.3,.8);this.lampMaterial.emissiveIntensity=7*t,this.stands.setGloom(t)}update(e){this.eye.setFromMatrixPosition(e.matrixWorld);let t=Math.max(1,50/e.fov),n=this.viewDistance*t;for(let e of this.sectors){let t=e.mesh.boundingSphere,r=Math.max(0,t.center.distanceTo(this.eye)-t.radius);if(e.mesh.visible=r<e.range.hide*n,e.mesh.visible){if(e.far){let t=r>e.range.lod*n?e.far:e.near;e.mesh.geometry!==t&&(e.mesh.geometry=t)}if(this.trees.has(e)){let t=1-.5*H.smoothstep(r,350*n,1500*n);e.mesh.count=Math.max(1,Math.round(e.full*this.treeDensity*t))}else if(this.crowds.has(e)){let t=1-.55*H.smoothstep(r,160*n,650*n);e.mesh.count=Math.max(1,Math.round(e.full*this.crowdDensity*t))}}}}visibleInstances(e,t){this.frustum.setFromProjectionMatrix(this.projection.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse));let n=this.cones.mesh.count,r=n,i=1;for(let e of t)r+=e.count,this.frustum.intersectsObject(e)&&(n+=e.count,i++);for(let e of this.sectors)r+=e.full,e.mesh.visible&&this.frustum.intersectsSphere(e.mesh.boundingSphere)&&(n+=e.mesh.count,i++);return{drawn:n,total:r,batches:i}}frameMatrix(e,t,n,r,i=0){let a=this.spline.sample(e,u8.createFrame()),o=new W(a.x-a.tz*t,this.spline.heightAt(a,t)+n,a.z+a.tx*t);return new K().compose(o,new pn().setFromAxisAngle(mT,a.heading+i),r)}static treeGeometry(e,t,n){let r=[],i=[],a=[],o=[];for(let s=0;s<n;s++){let c=s*Math.PI/n,l=Math.cos(c)*e*.5,u=Math.sin(c)*e*.5,d=r.length/3;for(let[e,n]of[[-1,0],[1,0],[-1,1],[1,1]]){r.push(l*e,n*t-.4,u*e);let o=new W(Math.cos(c)*e*.7,.55+n*.6,Math.sin(c)*e*.7).normalize();i.push(o.x,o.y,o.z),a.push((e+1)/2,n)}o.push(d,d+1,d+2,d+1,d+3,d+2)}let s=new go;return s.setAttribute(`position`,new J(r,3)),s.setAttribute(`normal`,new J(i,3)),s.setAttribute(`uv`,new J(a,2)),s.setIndex(o),s}besideStand(e,t){return hT.some(([n,r,i])=>{let a=this.spline.delta(n,e);return i===t&&a>-14&&a<r*gT+8})}buildTrees(t){let n=a6(2024),r=new pT(lT.tree),i=new pT(lT.tree),[a,o,s,c]=this.terrain.bounds,l=0,u=0,d=(e,t)=>{let a=Math.sin(e*.006)*Math.cos(t*.007)+n()*1.3>.42,o=.72+n()*.62,s=new K().compose(new W(e,this.terrain.height(e,t)-.3,t),new pn().setFromAxisAngle(mT,n()*Math.PI),new W(o*(.88+n()*.24),o*(.86+n()*.34),o*(.88+n()*.24))),c=.6+n()*.5,d=n()*.22;a?(r.add(s,new q(c*(.95+d),c,c*.92)),l++):(i.add(s,new q(c*(.98+d*.7),c,c*.9)),u++)},f=u8.createFrame();for(let e=0;e<9e3;e++){let e=n()*this.spline.length;this.spline.sample(e,f);let t=n()<.5?-1:1,r=t>0&&this.spline.pitBlend(e)>0?26:this.besideStand(e,t)?23:12,i=t*((t>0?f.extentR:f.extentL)+r+n()**1.5*74),a=f.x-f.tz*i,o=f.z+f.tx*i;this.terrain.gap(a,o)>11&&d(a,o)}for(let e=0;e<9e3;e++){let e=H.lerp(a,s,n()),t=H.lerp(o,c,n());this.terrain.gap(e,t)>60&&Math.sin(e*.009+2)+Math.sin(t*.008)>-1.1&&d(e,t)}let p=new pT(lT.bush),m=0;for(let e=0;e<4200;e++){let e=n()*this.spline.length;this.spline.sample(e,f);let t=n()<.5?-1:1,r=t>0&&this.spline.pitBlend(e)>0?24:this.besideStand(e,t)?18:5,i=t*((t>0?f.extentR:f.extentL)+r+n()**2*16),a=f.x-f.tz*i,o=f.z+f.tx*i;if(this.terrain.gap(a,o)<4.5)continue;let s=.6+n()*.9,c=.5+n()*.5;p.add(new K().compose(new W(a,this.terrain.height(a,o)-1.25*s,o),new pn().setFromAxisAngle(mT,n()*Math.PI),new W(s*(.9+n()*.5),s,s*(.9+n()*.5))),new q(c*(.85+n()*.3),c,c*.75)),m++}let h=TS(t.pineCard,x2),g=TS(t.beechCard,S2),_=e.treeGeometry,v=p.build(_(3.4,3.3,3),g.material,this.group,!1,this.sectors,_(3.4,3.3,2));this.counts.bushes=m;let y=r.build(_(8.6,17.2,3),h.material,this.group,!1,this.sectors,_(8.6,17.2,2)),b=i.build(_(13,13,3),g.material,this.group,!1,this.sectors,_(13,13,2));for(let e of y)e.mesh.customDepthMaterial=h.depth;for(let e of[...b,...v])e.mesh.customDepthMaterial=g.depth;for(let e of[...v,...y,...b])this.trees.add(e);this.counts.pines=l,this.counts.beeches=u}buildBarriers(e,t){let n=this.spline.length,r=Math.floor(n/4),i=n/r,a=[[0,.32],[.07,.38],[.07,.46],[0,.53],[.07,.6],[.07,.68],[0,.74],[.07,.8],[.07,.88],[0,.94]],o=[],s=[],c=[];a.forEach(([e,t],n)=>{o.push(e,t,-.5,e,t,.5),s.push(0,t*3,1,t*3),n>0&&c.push(n*2-2,n*2,n*2-1,n*2-1,n*2,n*2+1)});let l=new go;l.setAttribute(`position`,new J(o,3)),l.setAttribute(`uv`,new J(s,2)),l.setIndex(c),l.computeVertexNormals();let u=new X(.12,1,.028).translate(-.09,.5,0),d=dT(new sf(1,0).rotateY(Math.PI/2).translate(-.02,aT,0),()=>2),f=c2([dT(l,()=>0),dT(u,()=>0),d]),p=new pT(lT.barrier),m=new pT(lT.fence),h=new pT(lT.tyre),g=new pT(lT.barrier),_=u8.createFrame(),v=u8.createFrame(),y=(e,t)=>new W(e.x-e.tz*t,this.spline.heightAt(e,t),e.z+e.tx*t),b=a6(77),x=[nC.daddy,nC.seoul,nC.popcorn,nC.kimchi,nC.carter],S=(e,t,n)=>{let r=Math.floor(e/oT)*2+ +(t>0);if(e%oT===8)return null;let i=b2.hash(r+907);return n&&i<.6?nC.stance:i>.45?x[Math.floor(b2.hash(r+1511)*x.length)]:null},C=0,w=0,T=(e,t,n,r)=>{let i=t.clone().sub(e),a=i.length();i.normalize();let o=n>0?i:i.clone().negate(),s=new W().crossVectors(mT,o).normalize(),c=new W().crossVectors(o,s);return new K().makeBasis(s,c.multiplyScalar(r),o.clone().multiplyScalar(a)).setPosition(e.clone().add(t).multiplyScalar(.5))};for(let e=0;e<r;e++){let t=e*i;this.spline.sample(t,_),this.spline.sample(t+i,v);let n=Math.floor(t/this.spline.spacing)%this.spline.count;for(let r of[-1,1]){let i=r*(r>0?_.extentR:_.extentL),a=r*(r>0?v.extentR:v.extentL),o=r>0&&this.spline.pitBlend(t)>.2,s=r>0?this.surface.gravelR[n]:this.surface.gravelL[n];if(!o){let t=.82+b()*.25;p.add(T(y(_,i),y(v,a),r,1),tw(t,S(e,r,s>5))),C++,m.add(T(y(_,i+r*.5),y(v,a+r*.5),r,1))}if(s>5&&!o)for(let e=0;e<4;e++){let t=(e+.5)/4,n=y(_,i-r*.55).lerp(y(v,a-r*.55),t),o=new pn().setFromAxisAngle(mT,b()*6),s=b()<.16?new q(.62,.05,.04):b()<.12?new q(.72,.72,.7):new q(.06,.06,.065);h.add(new K().compose(n,o,new W(1,.94+b()*.1,1)),s),w++}}this.spline.pitBlend(t)>=1&&this.spline.pitBlend(t+i)>=1&&g.add(T(y(_,o8.wall),y(v,o8.wall),1,1),tw(1,e%2==0?nC.stance:null))}let E=uT(new Z({color:0xa9afb4,metalness:.8,roughness:.5,normalMap:t,side:2}),.3),D=new sf(1,.62).rotateY(Math.PI/2).translate(.04,.63,0);p.build(f,nw(E,1),this.group,!0,this.sectors,c2([dT(D,()=>0),d]));let O=new sf(1,2.7);O.rotateY(Math.PI/2),O.translate(0,2.3,0);let k=O.attributes.uv;for(let e=0;e<k.count;e++)k.setXY(e,k.getX(e)*4,k.getY(e)*2.7);m.build(O,new Z({map:e,transparent:!0,depthWrite:!1,side:2,roughness:.6,metalness:.4}),this.group,!1,this.sectors);let A=[new U(.4,0)];for(let e=0;e<4;e++)A.push(new U(.44,e*.265+.13),new U(.36,(e+1)*.265));A.push(new U(.16,1.05));let j=new El(.42,.42,1.05,6).translate(0,.525,0),ee=function(e,t,n){let r=e.onBeforeCompile.bind(e),i=e.customProgramCacheKey();return e.onBeforeCompile=(e,n)=>{r(e,n),e.uniforms.uBoards={value:EC().texture},e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
varying vec2 vWrap;
flat varying float vTag;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        // Three labels around the tyre.
        vWrap = vec2(uv.x * 3.0, (position.y - ${t.toFixed(3)}) / ${.20999999999999996.toFixed(3)});
        vTag = 0.0;
        #ifdef USE_INSTANCING
          vTag = floor(fract(sin(dot(floor(instanceMatrix[3].xz * 4.0), vec2(39.346, 11.135))) * 24634.6345) * 4.0);
        #endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
uniform sampler2D uBoards;
varying vec2 vWrap;
flat varying float vTag;`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec2 labelSize = vec2(0.25, 0.125);
        vec2 labelAt = vec2(fract(vWrap.x), clamp(vWrap.y, 0.03, 0.97));
        vec3 label = textureGrad(uBoards, (vec2(vTag, 0.0) + labelAt) * labelSize, dFdx(vWrap) * labelSize, dFdy(vWrap) * labelSize).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, label, step(0.0, vWrap.y) * step(vWrap.y, 1.0));`)},e.customProgramCacheKey=()=>`${i}|labels`,e}(uT(new Z({color:0xffffff,roughness:.84}),.28),.56,.77);h.build(new of(A,8),ee,this.group,!0,this.sectors,j);let M=new X(.35,1.05,1.01).translate(0,.52,0);dT(M,e=>+(Math.abs(M.attributes.normal.getX(e))>.5)),g.build(M,nw(uT(new Z({color:0xc9cbca,roughness:.8}),.2)),this.group,!0,this.sectors),this.counts.armco=C,this.counts.fencePanels=C,this.counts.tyreStacks=w}buildMarshalPosts(){let e=new pT(lT.building),t=new pT(lT.building),n=[new q(.95,.42,.06),new q(.9,.9,.9),new q(.98,.76,.1)],r=0;for(let i=180;i<this.spline.length;i+=330){if(this.spline.pitBlend(i)>0)continue;let a=-(this.spline.sample(i,u8.createFrame()).extentL+2.6),o=n[r%3],s=this.frameMatrix(i,a,0,new W(1,1,1));e.add(s,o),t.add(s,new q(.1,1,.25)),r++}let i=c2([new X(2.2,2.1,2.6).translate(0,2,0),new X(2.6,.14,3).translate(0,3.12,0),new El(.06,.06,1.6,6).translate(.9,.4,1.1),new El(.06,.06,1.6,6).translate(.9,.4,-1.1)]);e.build(i,uT(new Z({roughness:.7}),.2),this.group,!0,this.sectors);let a=new X(.08,.8,1.1).translate(-1.15,2.2,0);t.build(a,new Z({color:659210,emissive:1222714,emissiveIntensity:.8}),this.group,!1,this.sectors),this.counts.marshalPosts=r}buildGrandstands(){let e=new pT(lT.building),t=new pT(lT.crowd),n=new pT(lT.dressing),r=a6(404),i=[0xd8342c,0xf08a1c,0xe9e6dc,2446479,2062922,2895155,0xe9c22e,8369368].map(e=>new q(e)),a=0,o=0,[s,c]=[new q(.95,.62,.05),new q(.78,.04,.04)];for(let[l,u,d]of hT){for(let[e,t]of[[.4,s],[u-1.4,c]]){let n=this.spline.sample(l+e*gT,u8.createFrame()),r=d*((d>0?n.extentR:n.extentL)+2.6);this.flares.push({at:new W().setFromMatrixPosition(this.frameMatrix(l+e*gT,r,.4,new W(1,1,1))),colour:t})}for(let s=0;s<u;s++){let c=l+s*gT,u=this.spline.sample(c,u8.createFrame()),f=d*((d>0?u.extentR:u.extentL)+9.5),p=this.frameMatrix(c,f,-1.2,new W(1,1,1),d<0?0:Math.PI);e.add(p),n.add(p,pw.blockColour(a)),a++;for(let e=0;e<9;e++)for(let n=0;n<16;n++){if(r()<.16)continue;let s=new K().makeTranslation(-4+e*rw+(r()-.5)*.08,aw+.44+e*iw,sw+n*ow+(r()-.5)*.1),c=.86+r()*.26;s.scale(new W(1,c,1)).premultiply(p);let l=r()<.38;t.add(s,(l?pw.blockColour(a-1):i[Math.floor(r()*i.length)].clone()).multiplyScalar(.7+r()*.4)),o++}}}e.build(pw.building(),this.stands.structure,this.group,!0,this.sectors),n.build(pw.dressing(),this.stands.dressing,this.group,!1,this.sectors),t.shuffle(r);let l=t.build(pw.spectator(!0),this.stands.crowd,this.group,!1,this.sectors,pw.spectator(!1));for(let e of l)this.crowds.add(e);this.counts.grandstandBays=a,this.counts.spectators=o}buildPitComplex(){let e=new pT(lT.pit),t=new pT(lT.pitStand),n=o8.start+o8.taper+6,r=this.spline.length-n+o8.end-o8.taper-12,i=o8.inner+o8.width+6.4,a=0;for(let o=0;o<r;o+=8){let r=Tw(Math.floor(a/2));e.add(this.frameMatrix(n+o,i,0,new W(1,1,1)),r),a%2==0&&t.add(this.frameMatrix(n+o+4,o8.wall+.95,0,new W(1,1,1)),r),a++}let o=function(){let e=new Z({roughness:.72,metalness:.02,vertexColors:!0});return e.onBeforeCompile=e=>{Object.assign(e.uniforms,{uBoards:{value:EC().texture}}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec4 aPaint;
flat varying vec4 vPaint;
varying vec3 vSpot, vRay;
flat varying float vShop;`).replace(`#include <color_vertex>`,`
        vColor = vec4(color.rgb, 1.0);
        #ifdef USE_INSTANCING_COLOR
          if (aPaint.x > 0.5 && aPaint.x < 1.5) vColor.rgb *= instanceColor.rgb;
        #endif
        vPaint = aPaint;
        vSpot = position;
        vShop = 0.0;
        vRay = vec3(-1.0, 0.0, 0.0);
        #ifdef USE_INSTANCING
          // View ray in the frame of the building, for the rooms behind the windows.
          vRay = ((modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz - cameraPosition) * mat3(instanceMatrix);
          vShop = fract(sin(dot(floor(instanceMatrix[3].xz), vec2(12.9898, 78.233))) * 43758.5453);
        #endif`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
flat varying vec4 vPaint;
varying vec3 vSpot, vRay;
flat varying float vShop;
${Ew}
${ew}`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec2 signAt = vec2(0.5 - vSpot.z / 3.28, (vSpot.y - 3.95) / 0.82);
        vec4 signSlope = vec4(dFdx(signAt), dFdy(signAt));
        if (vPaint.x > 1.5) diffuseColor.rgb = boardColour(floor(vShop * 5.999), signAt, signSlope);
        // The hospitality windows look into furnished rooms.
        float window = step(0.95, vPaint.w) * step(4.6, vSpot.y) * step(vSpot.x, 3.2);
        vec3 room = window > 0.5 ? roomBehind(vSpot, vRay, vShop) : vec3(0.0);
        diffuseColor.rgb = mix(diffuseColor.rgb, room * 0.4, window);
        // Rain and exhaust leave the light walls a little uneven.
        diffuseColor.rgb *= 0.93 + 0.07 * sin(vSpot.z * 2.1 + sin(vSpot.y * 1.3 + vShop * 20.0) * 1.5) * sin(vSpot.x * 1.7 + 1.0);`).replace(`#include <roughnessmap_fragment>`,`#include <roughnessmap_fragment>
roughnessFactor = mix(roughnessFactor, 0.07, vPaint.w);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
totalEmissiveRadiance += diffuseColor.rgb * vPaint.y * 1.7 + room * window * 0.5;`).replace(`#include <aomap_fragment>`,`
        // Little of the sky reaches the back of a garage.
        reflectedLight.indirectDiffuse *= vPaint.z * vPaint.z;
        reflectedLight.indirectSpecular *= vPaint.z;`)},e.customProgramCacheKey=()=>`pit`,e}();e.build(ww(!0),o,this.group,!0,this.sectors,ww(!1)),t.build(function(){let e=[$(1.25,.35,4.6,0,.17,0,{colour:3817285}),$(.5,.08,4.4,.36,1.2,0,{colour:2764081}),$(.05,.85,4.4,.56,.78,0,{colour:0xffffff,team:1}),$(1.6,.12,4.9,-.05,2.75,0,{colour:0xffffff,team:1}),$(.05,.34,4.9,.76,2.62,0,{colour:0xffffff,team:1})];for(let t of[-2.3,2.3])e.push($(.08,2.4,.08,.5,1.55,t,{colour:0xb4babd}),$(.08,2.4,.08,-.6,1.55,t,{colour:0xb4babd}));for(let t of[-1.5,0,1.5])e.push($(.05,.44,.76,.42,1.52,t,{colour:2369323}),$(.02,.38,.7,.385,1.52,t,{colour:4887229,glow:.6}),$(.34,.06,.36,-.3,.77,t,{colour:2237738}),...Sw(-.28,.34,t,0,`seated`,.85,!1));return c2(e)}(),o,this.group,!0,this.sectors),this.counts.pitGarages=a;let s=[],c=[],l=u8.createFrame(),u=Math.ceil(a*8/4);for(let e=0;e<=u;e++){this.spline.sample(n-4+e*4,l);for(let e of[o8.inner+o8.width-.3,i-3.9])s.push(l.x-l.tz*e,this.spline.heightAt(l,e)+.03,l.z+l.tx*e);let t=e*2;e>0&&c.push(t-2,t-1,t,t-1,t+1,t)}let d=new go;d.setAttribute(`position`,new J(s,3)),d.setIndex(c),d.computeVertexNormals();let f=new Y(d,new Z({color:7829882,roughness:.85,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));f.receiveShadow=!0,f.matrixAutoUpdate=!1,this.group.add(f)}buildLightMasts(){let e=new pT(lT.mast),t=new pT(lT.mast),n=a6(1212),r=u8.createFrame(),i=0;for(let a=40;a<this.spline.length-20;a+=this.spline.pitBlend(a)>0||a<700?62:150){this.spline.sample(a,r);let o=this.spline.pitBlend(a)>0||i%2==0?-1:1,s=o*((o>0?r.extentR:r.extentL)+3.1),c=.92+n()*.16,l=this.frameMatrix(a,s,-.8,new W(1,c,1),(o>0?0:Math.PI)+(n()-.5)*.12),u=.85+n()*.25;e.add(l,new q(u,u,u)),t.add(l),i++}let a=c2([new El(.09,.2,14,8).translate(0,7,0),new X(.12,.12,3).translate(.1,13.6,0),new X(.1,.1,2.4).translate(.1,12.9,0)]),o=c2([[13.6,-1.2],[13.6,0],[13.6,1.2],[12.9,-.75],[12.9,.75]].map(([e,t])=>new X(.16,.42,.7).rotateZ(-.6).translate(.28,e,t)));e.build(a,uT(new Z({color:0x9da3a7,roughness:.5,metalness:.75}),.25),this.group,!0,this.sectors),t.build(o,this.lampMaterial,this.group,!1,this.sectors),this.counts.lightMasts=i}},vT={camera:`<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.4"/>`,reset:`<path d="M5 12a7 7 0 1 0 2.2-5.1"/><path d="M7.5 2.8v4.4h4.4"/>`,sliders:`<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>`,pause:`<path d="M8 5v14M16 5v14"/>`,close:`<path d="M6 6l12 12M18 6L6 18"/>`},yT={throttle:`<svg class="pedal-face" viewBox="0 0 48 96" aria-hidden="true"><path d="M10 2h28l8 10v72l-8 10H10L2 84V12z"/><path class="tread" d="M13 18h22M13 33h22M13 48h22M13 63h22M13 78h22"/></svg>`,brake:`<svg class="pedal-face" viewBox="0 0 76 60" aria-hidden="true"><path d="M10 2h56l8 9v38l-8 9H10l-8-9V11z"/><path class="tread" d="M16 17h44M16 30h44M16 43h44"/></svg>`};function bT(e){return`<svg class="icon ${e}" viewBox="0 0 24 24" aria-hidden="true">${vT[e]}</svg>`}var xT=class{panel;toggleButton;stats;lap;weatherSelect;rivalSelect;cameraSelect;tyreSelect;autopilotBox;soundBox;volumeRange;liverySelect;reflectionBox;probeSelect;distance;gyroNote;constructor(e,t,n){this.toggleButton=document.createElement(`button`),this.toggleButton.className=`drawer-toggle`,this.toggleButton.innerHTML=`${bT(`sliders`)}${bT(`close`)}<span>Settings</span>`,this.toggleButton.setAttribute(`aria-expanded`,`false`),this.toggleButton.setAttribute(`aria-controls`,`drawer`),this.toggleButton.addEventListener(`click`,()=>this.toggle()),this.panel=document.createElement(`section`),this.panel.className=`drawer`,this.panel.id=`drawer`,this.panel.setAttribute(`aria-label`,`Settings`),this.panel.inert=!0,e.append(this.toggleButton,this.panel),this.heading(`Lap`),this.lap=this.note(``),this.heading(`Race`),this.button(`Race weekend`,n.weekend),this.heading(`Ghost race`),this.rivalSelect=this.select(`Race against`,[{id:`off`,label:`Nobody`},{id:`own`,label:`My best lap`}],`off`,e=>n.rival(e)),this.button(`Share my best lap`,n.shareLap),this.heading(`Conditions`);let r=!0;this.weatherSelect=this.select(`Weather`,[...Object.entries(e9).map(([e,t])=>({id:e,label:t.label})),{id:`auto`,label:`Automatic cycle`}],`dry`,e=>n.weather(e,r)),this.checkbox(`Change instantly`,!0,e=>r=e),this.heading(`Car`),this.liverySelect=this.select(`Livery`,u6.map(e=>({id:e,label:`${l6[e].name} #${l6[e].number}`})),t.livery,e=>n.livery(e)),this.tyreSelect=this.select(`Tyres (in a race: at the next stop)`,i9,`auto`,e=>n.tyres(e)),this.heading(`Driving help`),this.select(`Steering help`,m5,t.steeringHelp,e=>n.steeringHelp(e)),this.select(`Brake help`,m5,t.brakeHelp,e=>n.brakeHelp(e)),this.checkbox(`Traction control, ABS and stability`,t.assists,n.assists),this.autopilotBox=this.checkbox(`Autopilot demo`,!1,n.autopilot),this.heading(`Sound`),this.soundBox=this.checkbox(`Sound`,t.sound,n.sound),this.volumeRange=this.range(`Volume`,0,1,.05,t.volume,n.volume),this.heading(`View`),this.cameraSelect=this.select(`Camera`,t.cameras,t.cameras[0].id,n.camera),this.heading(`Steering`),this.select(`Touch device steering`,[{id:`touch`,label:`On-screen slider`},{id:`tilt`,label:`Tilt the device`}],t.steer,e=>n.steer(e)),this.range(`Tilt sensitivity`,.4,2.2,.05,t.sensitivity,n.sensitivity),this.button(`Set current angle as centre`,n.calibrate),this.gyroNote=this.note(``),this.heading(`Graphics`),this.select(`Preset`,Object.entries(oS).map(([e,t])=>({id:e,label:t.label})),t.quality,e=>{n.quality(e);let t=oS[e];this.reflectionBox.checked=t.planarReflections,this.distance.value=String(t.viewDistance)}),this.distance=this.range(`View distance`,.4,2,.05,oS[t.quality].viewDistance,n.viewDistance),this.probeSelect=this.select(`Reflections on the car`,[{id:`static`,label:`Static Reflections`},{id:`dynamic`,label:`Dynamic Reflections`}],t.dynamicReflections?`dynamic`:`static`,e=>n.dynamicReflections(e===`dynamic`)),this.reflectionBox=this.checkbox(`Planar reflections when wet`,oS[t.quality].planarReflections,n.reflections),this.checkbox(`Dynamic resolution`,!0,n.dynamicResolution),this.checkbox(`Performance counter on screen`,t.counter,n.counter),this.stats=this.note(``),this.stats.classList.add(`stats`)}get open(){return this.panel.classList.contains(`open`)}toggle(){let e=this.panel.classList.toggle(`open`);this.panel.inert=!e,this.toggleButton.setAttribute(`aria-expanded`,String(e)),this.toggleButton.querySelector(`span`).textContent=e?`Close`:`Settings`}setRival(e,t){if(t!==null){let e=[...this.rivalSelect.options].find(e=>e.value===`link`);e||this.rivalSelect.add(e=new Option(``,`link`)),e.textContent=t}this.rivalSelect.value=e}setTyres(e){this.tyreSelect.value=e}setAutopilot(e){this.autopilotBox.checked=e}setSound(e,t){this.soundBox.checked=e,this.volumeRange.value=String(t)}setWeather(e){this.weatherSelect.value=e}setLivery(e){this.liverySelect.value=e}setCamera(e){this.cameraSelect.value=e}setDynamicReflections(e){this.probeSelect.value=e?`dynamic`:`static`}setLap(e){this.lap.textContent=e}setStats(e){this.stats.textContent=e}setGyroNote(e){this.gyroNote.textContent=e}heading(e){let t=document.createElement(`h2`);t.textContent=e,this.panel.appendChild(t)}note(e){let t=document.createElement(`p`);return t.textContent=e,this.panel.appendChild(t),t}field(e,t,n=!1){let r=document.createElement(`label`);n&&(r.className=`inline`);let i=document.createElement(`span`);i.textContent=e,n?r.append(t,i):r.append(i,t),this.panel.appendChild(r)}select(e,t,n,r){let i=document.createElement(`select`);for(let e of t)i.add(new Option(e.label,e.id));return i.value=n,i.addEventListener(`change`,()=>{r(i.value),i.blur()}),this.field(e,i),i}checkbox(e,t,n){let r=document.createElement(`input`);return r.type=`checkbox`,r.checked=t,r.addEventListener(`change`,()=>{n(r.checked),r.blur()}),this.field(e,r,!0),r}range(e,t,n,r,i,a){let o=document.createElement(`input`);return o.type=`range`,o.min=String(t),o.max=String(n),o.step=String(r),o.value=String(i),o.addEventListener(`input`,()=>a(Number(o.value))),o.addEventListener(`change`,()=>o.blur()),this.field(e,o),o}button(e,t){let n=document.createElement(`button`);n.textContent=e,n.addEventListener(`click`,()=>{t(),n.blur()}),this.panel.appendChild(n)}},ST=54,CT={1:`st`,2:`nd`,3:`rd`};function wT(e,t,n,r=``){let i=document.createElement(e);return i.className=t,r&&(i.textContent=r),n.appendChild(i),i}var TT=class{last=``;node;constructor(e){this.node=e}set(e){e!==this.last&&(this.last=e,this.node.textContent=e)}attr(e,t){this.node.dataset[e]!==t&&(this.node.dataset[e]=t)}},ET=class{root;speed;gear;gearSuffix;drsPad;lap;time;delta;notice;counter;reflectionLabel;liveryButtons=[];onLivery=()=>void 0;onReflections=()=>void 0;mapCar;slowTimer=0;message=``;tone=`warn`;mapGhost;shareButton;shareTime=0;onShare=()=>void 0;lapText=``;advice=``;mapField=[];map;messageTime=0;constructor(e,t,n){this.root=wT(`div`,`hud`,e);let r=wT(`div`,`timing`,this.root),i=wT(`div`,`timing-head`,r);this.lap=new TT(wT(`span`,`lap`,i)),this.delta=new TT(wT(`span`,`delta`,i)),this.time=new TT(wT(`div`,`time`,r));let a=document.createElementNS(`http://www.w3.org/2000/svg`,`svg`);a.setAttribute(`class`,`map`);let o=``,s=1/0,c=1/0,l=-1/0,u=-1/0;for(let e=0;e<t.count;e+=10){let n=t.px[e],r=t.pz[e];o+=`${e===0?`M`:`L`}${n.toFixed(0)} ${r.toFixed(0)}`,s=Math.min(s,n),l=Math.max(l,n),c=Math.min(c,r),u=Math.max(u,r)}a.setAttribute(`viewBox`,`${s-70} ${c-70} ${l-s+140} ${u-c+140}`);let d=document.createElementNS(a.namespaceURI,`path`);d.setAttribute(`d`,`${o}Z`),this.mapCar=document.createElementNS(a.namespaceURI,`circle`),this.mapCar.setAttribute(`r`,`46`),this.mapGhost=document.createElementNS(a.namespaceURI,`circle`),this.mapGhost.setAttribute(`r`,`40`),this.mapGhost.setAttribute(`class`,`rival`),this.mapGhost.style.display=`none`,a.append(d,this.mapGhost,this.mapCar),this.map=a;let f=wT(`button`,`map-button`,this.root);f.setAttribute(`aria-label`,`Circuit map`),f.addEventListener(`click`,()=>{f.blur(),n.emit(`map`)}),f.appendChild(a);let p=wT(`div`,`perf`,this.root);this.counter=new TT(wT(`div`,``,p));let m=wT(`button`,``,p);m.addEventListener(`click`,()=>{this.onReflections(),m.blur()}),this.reflectionLabel=new TT(m);let h=wT(`div`,`liveries`,this.root);h.setAttribute(`role`,`group`),h.setAttribute(`aria-label`,`Livery`),d6.forEach((e,t)=>{let n=l6[e],r=wT(`button`,``,h),i=wT(`span`,``,r,String(t+1));i.style.background=n.coats.body.color,i.style.borderColor=n.coats.accent.color,r.setAttribute(`aria-label`,n.name),r.title=n.name,r.addEventListener(`click`,()=>{this.onLivery(e),r.blur()}),this.liveryButtons.push(r)}),window.addEventListener(`keydown`,e=>{let t=d6[[`Digit1`,`Digit2`,`Digit3`].indexOf(e.code)];t&&!e.repeat&&!this.root.hidden&&!(e.target instanceof HTMLSelectElement)&&this.onLivery(t)}),this.notice=new TT(wT(`div`,`notice`,this.root)),this.shareButton=wT(`button`,`share-lap`,this.root,`Share this lap`),this.shareButton.hidden=!0,this.shareButton.addEventListener(`click`,()=>{this.shareTime=0,this.shareButton.hidden=!0,this.onShare()});let g=wT(`div`,`dash`,this.root),_=wT(`div`,`gear`,g);this.gear=new TT(wT(`span`,``,_)),this.gearSuffix=new TT(wT(`i`,`ordinal`,_));let v=wT(`div`,`speed`,g);this.speed=new TT(wT(`span`,`num`,v)),wT(`span`,`unit`,v,`km/h`),this.drsPad=this.buildTouch(n)}buildTouch(e){let t=wT(`div`,`touch`,this.root),n=(e,t)=>{let n=n=>{n.preventDefault(),e.setPointerCapture(n.pointerId),e.classList.add(`on`,`used`),t(!0)},r=()=>{e.classList.remove(`on`),t(!1)};e.addEventListener(`pointerdown`,n),e.addEventListener(`pointerup`,r),e.addEventListener(`pointercancel`,r)},r=wT(`div`,`steer`,t),i=wT(`i`,``,wT(`span`,`rail`,r)),a=t=>{let n=r.getBoundingClientRect(),a=Math.max(-1,Math.min(1,(t.clientX-n.left-n.width/2)/ST));e.touch.steer=Math.sign(a)*Math.abs(a)**1.35,i.style.transform=`translateX(${a*ST}px)`};r.addEventListener(`pointerdown`,e=>{e.preventDefault(),r.setPointerCapture(e.pointerId),a(e)}),r.addEventListener(`pointermove`,e=>{r.hasPointerCapture(e.pointerId)&&a(e)});let o=()=>{e.touch.steer=0,i.style.transform=``};r.addEventListener(`pointerup`,o),r.addEventListener(`pointercancel`,o);let s=wT(`button`,`pad drs-pad`,t,`DRS`);n(s,t=>e.touch.drs=t);for(let[r,i]of[[`brake`,`Brake`],[`throttle`,`Accelerator`]]){let a=wT(`button`,`pedal-zone ${r}-pad`,t);a.innerHTML=yT[r],a.setAttribute(`aria-label`,i),n(a,t=>e.touch[r]=+!!t)}let c=wT(`div`,`tools`,t);for(let[t,n,r]of[[`reset`,`reset`,`Back to track`],[`camera`,`camera`,`Change camera`],[`pause`,`pause`,`Pause`]]){let i=wT(`button`,``,c);i.innerHTML=bT(t),i.setAttribute(`aria-label`,r),i.addEventListener(`click`,()=>e.emit(n))}return new TT(s)}announce(e,t=6,n=`warn`){this.message=e,this.tone=n,this.messageTime=t,this.slowTimer=0}offerShare(e=20){this.shareTime=e,this.shareButton.hidden=!1}setRival(e,t,n){this.mapGhost.style.display=n?``:`none`,n&&(this.mapGhost.setAttribute(`cx`,e.toFixed(0)),this.mapGhost.setAttribute(`cy`,t.toFixed(0)))}setField(e,t,n,r,i){for(;this.mapField.length<t;){let e=document.createElementNS(`http://www.w3.org/2000/svg`,`circle`);e.setAttribute(`r`,`34`),this.map.insertBefore(e,this.mapGhost),this.mapField.push(e)}let a=this.mapField[e];a&&(a.style.fill=i,a.setAttribute(`cx`,n.toFixed(0)),a.setAttribute(`cy`,r.toFixed(0)))}clearField(){for(let e of this.mapField.splice(0))e.remove()}setCounter(e,t,n){this.counter.set(`${e.toFixed(0)} fps
${t} draw calls
${n.toLocaleString(`en`)} instances`)}setLivery(e){this.liveryButtons.forEach((t,n)=>t.setAttribute(`aria-pressed`,String(d6[n]===e)))}setDynamicReflections(e){this.reflectionLabel.set(e?`Dynamic Reflections`:`Static Reflections`)}update(e,t,n,r){this.speed.set(String(Math.round(Math.abs(t.u)*3.6)));let i=t.u<-.5?`R`:t.speed<.3&&t.throttle<.05?`N`:String(t.gear);this.gear.set(i),this.gearSuffix.set(CT[i]??(i===`R`||i===`N`?``:`th`));let a=t.drsOpen?`open`:t.drsAvailable?`ready`:`off`;this.drsPad.attr(`state`,a),this.time.set(n.running?C7(n.time):`0:00.000`),this.time.attr(`valid`,n.lapValid?`yes`:`no`);let o=r??n.delta;this.delta.set(r!==null||n.hasDelta?`${o>=0?`+`:`−`}${Math.abs(o).toFixed(2)}`:``),this.delta.attr(`sign`,o>=0?`plus`:`minus`),this.mapCar.setAttribute(`cx`,t.pose.x.toFixed(0)),this.mapCar.setAttribute(`cy`,t.pose.z.toFixed(0)),this.messageTime=Math.max(0,this.messageTime-e),this.shareTime>0&&(this.shareTime-=e,this.shareTime<=0&&(this.shareButton.hidden=!0)),this.slowTimer-=e,this.slowTimer>0||(this.slowTimer=.2,this.lap.set(this.lapText?this.lapText:n.running?`Lap ${n.lap}`:`Out lap`),this.notice.attr(`tone`,this.messageTime>0?this.tone:`warn`),this.notice.set(this.messageTime>0?this.message:t.inPitLane?`Pit limiter`:this.advice?this.advice:n.running&&!n.lapValid?`Lap deleted: track limits`:``))}},eE=16,tE=`
  attribute vec4 iSpawn;    // xyz position, w birth time
  attribute vec4 iMotion;   // xyz velocity, w lifetime
  attribute vec4 iShape;    // size, growth, ground height at spawn, road slope along the motion
  attribute vec4 iLook;     // rgb colour, a opacity
  uniform float uTime;
`,nE=class{mesh;data;buffer;capacity;head=0;dirtyFrom=-1;dirtyCount=0;rangeA={start:0,count:0};rangeB={start:0,count:0};constructor(e,t,n){this.capacity=e,this.data=new Float32Array(e*eE);for(let t=0;t<e;t++)this.data[t*eE+3]=-1e3;this.buffer=new Em(this.data,eE,1),this.buffer.setUsage(yt);let r=new Tm;r.setAttribute(`position`,new J([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3)),r.setIndex([0,1,2,1,3,2]),[`iSpawn`,`iMotion`,`iShape`,`iLook`].forEach((e,t)=>r.setAttribute(e,new bo(this.buffer,4,t*4))),r.instanceCount=e,this.mesh=new Y(r,t),this.mesh.frustumCulled=!1,this.mesh.renderOrder=n}spawn(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.head*eE,_=this.data;_[g]=t,_[g+1]=n,_[g+2]=r,_[g+3]=e,_[g+4]=i,_[g+5]=a,_[g+6]=o,_[g+7]=s,_[g+8]=c,_[g+9]=l,_[g+10]=u,_[g+11]=d,_[g+12]=f,_[g+13]=p,_[g+14]=m,_[g+15]=h,this.dirtyFrom<0&&(this.dirtyFrom=this.head),this.dirtyCount=Math.min(this.capacity,this.dirtyCount+1),this.head=(this.head+1)%this.capacity}flush(){if(this.dirtyFrom<0)return;let e=Math.min(this.dirtyCount,this.capacity-this.dirtyFrom),t=this.buffer.updateRanges;t.length=0,this.rangeA.start=this.dirtyFrom*eE,this.rangeA.count=e*eE,t.push(this.rangeA),this.dirtyCount>e&&(this.rangeB.start=0,this.rangeB.count=(this.dirtyCount-e)*eE,t.push(this.rangeB)),this.buffer.needsUpdate=!0,this.dirtyFrom=-1,this.dirtyCount=0}},rE=class{mesh;wind=new W;offset=new W;uniforms;constructor(e,t){let n=new Float32Array(e*4);for(let t=0;t<e;t++){let e=t*4,r=n[e]=Math.random(),i=n[e+1]=Math.random(),a=n[e+2]=Math.random();n[e+3]=Math.min(.999,Math.max(0,.6*Math.random()+.4*(.5-.6*b2.fbm3(r*2.4,i*1.2,a*2.4,2))))}let r=new Tm;r.setAttribute(`position`,new J([-1,0,0,1,0,0,-1,1,0,1,1,0],3)),r.setIndex([0,1,2,1,3,2]),r.setAttribute(`iSeed`,new fc(n,4)),this.uniforms={uOffset:{value:this.offset},uFall:{value:this.wind},uRain:{value:0},uLight:t};let i=new vf({uniforms:this.uniforms,transparent:!0,depthWrite:!1,vertexShader:`
        attribute vec4 iSeed;
        uniform vec3 uOffset, uFall;
        uniform float uRain;
        varying float vFade;
        const vec3 BOX = vec3(26.0, 15.0, 26.0);
        void main() {
          vec3 local = (fract(iSeed.xyz + (uOffset - cameraPosition) / BOX) - 0.5) * BOX;
          vec3 p = cameraPosition + local;
          vec3 streak = uFall * 0.017;
          streak *= min(1.0, 1.6 / max(length(streak), 1e-3));
          vec3 side = normalize(cross(uFall, local) + 1e-5) * (0.0035 + length(local) * 0.0005);
          p += side * position.x - streak * position.y;
          vFade = smoothstep(0.5, 2.5, length(local)) * (1.0 - smoothstep(8.0, 13.0, length(local))) * step(iSeed.w, uRain);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,fragmentShader:`
        uniform vec3 uLight;
        varying float vFade;
        void main() {
          gl_FragColor = vec4(uLight * 1.15, 0.34 * vFade);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});this.mesh=new Y(r,i),this.mesh.frustumCulled=!1,this.mesh.renderOrder=60}update(e,t,n,r,i){let a=1.6+2.6*n,o=.8+1.4*n;this.mesh.visible=t>.01,this.uniforms.uRain.value=t,this.offset.x=(this.offset.x+a*e)%2600,this.offset.y=(this.offset.y-10.5*e)%1500,this.offset.z=(this.offset.z+o*e)%2600,this.wind.set(a-r,-10.5,o-i)}},iE=class{group=new ui;time={value:0};light={value:new q(.7,.75,.8)};eye={value:new W};sparks;puffs;smoke;smokeUniforms={uTime:this.time,uLight:{value:new q},uSun:{value:new q},uSunward:{value:new W(0,1,0)},uSteps:{value:6}};rain;carry={spark:0,spray:0,dust:0,smoke:0,rival:0,launch:0};scale=1;seed=12345;constructor(){this.sparks=new nE(1800,function(e,t){return new vf({uniforms:{uTime:e,uEye:t},transparent:!0,depthWrite:!1,blending:2,toneMapped:!0,vertexShader:`
      ${tE}
      uniform vec3 uEye;
      varying vec3 vCore, vGlow;
      varying vec3 vQuad;
      const float G = 9.81;
      const float EXPOSURE = 0.011;
      float rand(float n) { return fract(sin(n * 91.345) * 47453.55); }
      // Height above the road after t seconds, in closed form per bounce.
      float fall(float h, float v, float t, float bounce) {
        for (int i = 0; i < 4; i++) {
          float hit = (v + sqrt(max(v * v + 2.0 * G * h, 0.0))) / G;
          if (t < hit) return h + v * t - 0.5 * G * t * t;
          t -= hit;
          v = abs(v - G * hit) * bounce;
          h = 0.0;
        }
        return 0.0;
      }
      vec3 place(float age, float seed) {
        float drag = 0.7 + 1.8 * seed;
        float travel = (1.0 - exp(-drag * age)) / drag;
        float run = length(iMotion.xz) * travel;
        float h = fall(max(iSpawn.y - iShape.z, 0.0), iMotion.y, age, 0.28 + 0.3 * rand(seed + 2.0));
        // Hot grit wanders a little: it is light, and the air behind the car is not still.
        float wander = age * age * (seed - 0.5) * 3.0;
        vec2 dir = normalize(iMotion.xz + 1e-4);
        return vec3(iSpawn.x + iMotion.x * travel - dir.y * wander, iShape.z + iShape.w * run + h + 0.01, iSpawn.z + iMotion.z * travel + dir.x * wander);
      }
      void main() {
        float age = uTime - iSpawn.w;
        float k = age / iMotion.w;
        vQuad = vec3(position.xy, 0.0);
        vCore = vGlow = vec3(0.0);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float seed = rand(iMotion.w * 13.1 + iMotion.x + iSpawn.x * 7.0);
        if (iShape.y > 0.5) {
          vec4 at = viewMatrix * vec4(iSpawn.xyz + iMotion.xyz * age, 1.0);
          at.xy += position.xy * iShape.x * (1.0 + k);
          vQuad.z = 1.0;
          vGlow = iLook.rgb * iLook.a * (1.0 - k) * (1.0 - k);
          gl_Position = projectionMatrix * at;
          return;
        }
        vec3 head = place(age, seed);
        vec3 tail = place(max(0.0, age - EXPOSURE), seed) + uEye * min(age, EXPOSURE);
        vec3 toCam = cameraPosition - head;
        float dist = length(toCam);
        toCam /= dist;
        vec3 path = head - tail;
        float reach = length(path);
        path = reach > 1e-4 ? path / reach : vec3(0.0, 1.0, 0.0);
        vec3 side = cross(path, toCam);
        float across = length(side);
        side = across > 1e-3 ? side / across : vec3(1.0, 0.0, 0.0);
        // A grain bursts now and then, just before it burns out.
        float burst = seed > 0.8 ? smoothstep(0.72, 0.76, k) * (1.0 - smoothstep(0.76, 0.98, k)) : 0.0;
        float grain = iShape.x * (1.0 - 0.45 * k) * (1.0 + 1.6 * burst);
        float width = max(grain, dist * 0.0014);
        // Thinner than a pixel: dimmer, not wider.
        float cover = grain / width;
        float halo = width * 3.2;
        float along = 0.5 + 0.5 * position.y;
        vec3 p = mix(tail - path * halo, head + path * halo, along) + normalize(side) * position.x * halo;
        vQuad.z = -reach / (reach + 2.0 * halo);

        // Black-body cooling: white-yellow, orange, dull red. Small grains cool first.
        float heat = exp(-k * (1.7 + 1.6 * rand(seed + 5.0))) + 0.5 * burst;
        vec3 colour = vec3(1.0, smoothstep(0.02, 1.0, heat) * 0.78, smoothstep(0.35, 1.25, heat) * 0.5);
        float flicker = 0.62 + 0.38 * sin(age * (90.0 + 160.0 * seed) + seed * 40.0);
        float power = iLook.a * heat * mix(1.0, flicker, smoothstep(0.08, 0.35, k)) * (1.0 - smoothstep(0.85, 1.0, k));
        // The same light over a longer trail is a fainter trail.
        float spread = 1.0 / (1.0 + 0.07 * reach / halo);
        vCore = colour * iLook.r * power * cover * spread;
        vGlow = vec3(1.0, 0.36 * heat + 0.06, 0.03) * 1.5 * power * cover * spread;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,fragmentShader:`
      varying vec3 vCore, vGlow;
      varying vec3 vQuad;
      void main() {
        vec3 c;
        if (vQuad.z > 0.5) {
          float r = length(vQuad.xy);
          c = vGlow * exp(-r * r * 5.0) * (1.0 - smoothstep(0.7, 1.0, r));
        } else {
          // Rounded trail: the head is hottest, the light fades towards the tail.
          float straight = -vQuad.z;
          float past = max(0.0, abs(vQuad.y) - straight) / max(1.0 - straight, 1e-3);
          float r2 = vQuad.x * vQuad.x + past * past;
          float lead = mix(1.0, smoothstep(-1.0, 0.9, vQuad.y), smoothstep(0.15, 0.6, straight));
          float edge = 1.0 - smoothstep(0.6, 1.0, r2);
          c = (vCore * exp(-r2 * 16.0) + vGlow * exp(-r2 * 4.0)) * lead * edge;
        }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})}(this.time,this.eye),50),this.puffs=new nE(1100,function(e,t){return new vf({uniforms:{uTime:e,uLight:t},transparent:!0,depthWrite:!1,blending:1,vertexShader:`
      ${tE}
      uniform vec3 uLight;
      varying vec4 vColour;
      varying vec3 vQuad;
      void main() {
        float age = uTime - iSpawn.w;
        float k = age / iMotion.w;
        vQuad = vec3(position.xy, 0.0);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vColour = vec4(0.0); return; }
        const float DRAG = 1.9;
        float travel = (1.0 - exp(-DRAG * age)) / DRAG;
        vec3 p = iSpawn.xyz + iMotion.xyz * travel;
        p.y += iShape.w * length(iMotion.xz) * travel - 0.35 * age * age;
        p.y = max(p.y, iShape.z + iShape.w * length(iMotion.xz) * travel + 0.05);
        float size = iShape.x + iShape.y * sqrt(age);
        float seed = fract(iSpawn.w * 43.7 + iSpawn.x * 3.1);
        float a = seed * 6.28 + age * (seed - 0.5) * 2.0;
        vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy;
        vec4 view = viewMatrix * vec4(p, 1.0);
        view.xy += q * size;
        // Fade in fast, out slowly, and vanish before the camera flies through.
        float fade = smoothstep(0.0, 0.08, k) * (1.0 - k) * (1.0 - k);
        fade *= smoothstep(0.6, 2.6, -view.z);
        vColour = vec4(iLook.rgb * uLight, iLook.a * fade);
        vQuad.z = seed;
        gl_Position = projectionMatrix * view;
      }`,fragmentShader:`
      varying vec4 vColour;
      varying vec3 vQuad;
      void main() {
        float r = length(vQuad.xy);
        float ang = atan(vQuad.y, vQuad.x);
        // Break up the disc outline so overlapping puffs do not read as circles.
        float edge = 0.86 + 0.09 * sin(ang * 3.0 + vQuad.z * 20.0) + 0.05 * sin(ang * 7.0 - vQuad.z * 31.0);
        float a = smoothstep(edge, 0.0, r);
        gl_FragColor = vec4(vColour.rgb, vColour.a * a * a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})}(this.time,this.light),40),this.smoke=new nE(260,function(e,t){return new vf({uniforms:{...e,uBillows:{value:function(){let e=new Uint8Array(32**3),t=4711,n=()=>(t=t*16807%0x7fffffff)/0x7fffffff,r=e=>{let t=Float32Array.from({length:e**3*3},n),r=t=>(t+e)%e;return(n,i,a)=>{let[o,s,c]=[Math.floor(n*e),Math.floor(i*e),Math.floor(a*e)],l=2;for(let u=-1;u<=1;u++)for(let d=-1;d<=1;d++)for(let f=-1;f<=1;f++){let p=(r(c+f)*e*e+r(s+d)*e+r(o+u))*3,m=o+u+t[p]-n*e,h=s+d+t[p+1]-i*e,g=c+f+t[p+2]-a*e;l=Math.min(l,m*m+h*h+g*g)}return 1-Math.min(1,Math.sqrt(l))}},i=r(4),a=r(9);for(let t=0,n=0;t<32;t++)for(let r=0;r<32;r++)for(let o=0;o<32;o++,n++){let[s,c,l]=[(o+.5)/32,(r+.5)/32,(t+.5)/32];e[n]=255*H.clamp(i(s,c,l)*.72+a(s,c,l)*.42,0,1)}let o=new sr(e,32,32,32);return o.format=O,o.unpackAlignment=1,o.minFilter=o.magFilter=s,o.wrapS=o.wrapT=o.wrapR=iu,o.needsUpdate=!0,o}()}},transparent:!0,depthWrite:!1,blending:1,vertexShader:`
      ${t}
      varying vec3 vWorld;
      flat varying vec4 vBall;   // centre and radius
      flat varying vec4 vTint;   // colour and density
      flat varying vec4 vFlow;   // offset in the noise, height of the ground
      void main() {
        float age = uTime - iSpawn.w;
        float k = age / iMotion.w;
        vWorld = vec3(0.0);
        vBall = vTint = vFlow = vec4(0.0);
        if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float seed = fract(iSpawn.w * 43.7 + iSpawn.x * 3.1);
        const float DRAG = 1.7;
        float travel = (1.0 - exp(-DRAG * age)) / DRAG;
        float run = length(iMotion.xz) * travel;
        float radius = iShape.x + iShape.y * sqrt(age);
        vec3 c = iSpawn.xyz + iMotion.xyz * travel;
        // Warm smoke rises slowly and drifts with the wind.
        c.y += iShape.w * run + 0.22 * age;
        c.xz += vec2(1.9, 1.1) * age * age / (1.8 + age);
        float ground = iShape.z + iShape.w * run;
        c.y = max(c.y, ground + radius * 0.45);
        vec4 view = viewMatrix * vec4(c, 1.0);
        float near = smoothstep(radius * 0.9 + 0.3, radius * 2.0 + 1.6, -view.z);
        // The same smoke in a bigger ball is thinner.
        float thin = min(1.0, 1.6 * iShape.x / radius + 0.34);
        vTint = vec4(iLook.rgb, iLook.a * near * smoothstep(0.0, 0.06, k) * (1.0 - k) * (1.0 - k * 0.5) * thin);
        if (vTint.a < 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        vBall = vec4(c, radius);
        vFlow = vec4(seed * 7.0, seed * 3.0 - age * 0.09, seed * 11.0, ground);
        // Seen in perspective a ball is a little wider than its radius.
        float reach = length(view.xyz);
        // Square to the line of sight, also at the edge of the screen, where a flat card would cut the ball.
        vec3 sight = view.xyz / reach;
        vec3 across = normalize(cross(sight, vec3(0.0, 1.0, 0.0)));
        view.xyz += (across * position.x + cross(across, sight) * position.y) * radius * min(1.6, reach / sqrt(max(reach * reach - radius * radius, 0.01)));
        // Drawn on the near side of the ball, or the road would cut the front half off in a straight line.
        view.xyz *= max(reach - radius, reach * 0.3) / reach;
        vWorld = (inverse(viewMatrix) * view).xyz;
        gl_Position = projectionMatrix * view;
      }`,fragmentShader:`
      precision highp sampler3D;
      uniform sampler3D uBillows;
      uniform vec3 uLight, uSun, uSunward;
      uniform float uSteps;
      varying vec3 vWorld;
      flat varying vec4 vBall, vTint, vFlow;
      void main() {
        vec3 dir = normalize(vWorld - cameraPosition);
        vec3 from = cameraPosition - vBall.xyz;
        float b = dot(from, dir);
        float h = b * b - dot(from, from) + vBall.w * vBall.w;
        if (h <= 0.0) discard;
        h = sqrt(h);
        float enter = max(0.0, -b - h);
        float len = (-b + h - enter) / uSteps;
        // A different start per pixel turns bands into fine grain.
        float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        float unit = len / vBall.w;
        float clear = 1.0;
        vec3 sum = vec3(0.0);
        // Smoke in front of the sun glows at its thin edges.
        float glow = 0.75 + 1.6 * pow(max(dot(dir, uSunward), 0.0), 6.0);
        for (int i = 0; i < 16; i++) {
          if (float(i) >= uSteps || clear < 0.03) break;
          vec3 p = from + dir * (enter + (float(i) + dither) * len);
          vec3 q = p / vBall.w;
          float body = 1.0 - dot(q, q);
          float n = texture(uBillows, q * 0.36 + vFlow.xyz).r;
          float density = smoothstep(0.12, 0.72, body * 1.1 + n * 1.25 - 0.74);
          // Soft where it meets the road.
          density *= smoothstep(-0.03, 0.35, p.y + vBall.y - vFlow.w);
          if (density < 0.01) continue;
          float take = 1.0 - exp(-density * vTint.a * unit * 8.0);
          // Depth of smoke between this point and the sun, from its place in the ball.
          float side = dot(q, uSunward);
          float toSun = sqrt(max(0.0, side * side + body)) - side;
          float lit = exp(-toSun * (0.5 + 2.2 * vTint.a) * (0.45 + 0.9 * density));
          vec3 light = uLight * (0.62 + 0.38 * smoothstep(-0.9, 0.7, q.y)) + uSun * lit * glow;
          sum += clear * take * light;
          clear *= 1.0 - take;
        }
        float a = 1.0 - clear;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vTint.rgb * sum / a, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})}(this.smokeUniforms,tE),41),this.rain=new rE(3200,this.light),this.group.add(this.puffs.mesh,this.smoke.mesh,this.sparks.mesh,this.rain.mesh)}setQuality(e,t,n){this.smokeUniforms.uSteps.value=n,this.scale=e,this.rain.mesh.geometry.instanceCount=t}rnd(){return this.seed=this.seed*16807%0x7fffffff,this.seed/0x7fffffff}take(e,t,n){this.carry[e]=Math.min(24,this.carry[e]+t*this.scale*n);let r=Math.floor(this.carry[e]);return this.carry[e]-=r,r}grit(e,t,n,r,i,a,o,s,c,l,u,d,f){let p=this.rnd()**5,m=(this.rnd()+this.rnd()-1)*l;this.sparks.spawn(e,t,n,r,i*c-s*m,u,a*c+o*m,.14+.5*this.rnd()**1.6+.7*p,.0028+.0045*this.rnd()+.009*p,0,d,f,16,0,0,.45+.4*this.rnd()+.5*p)}emit(e,t){let n=t.pose,r=this.time.value,i=Math.sin(n.yaw),a=Math.cos(n.yaw),o=t.u*i-t.w*a,s=t.u*a+t.w*i,c=t.speed,l=n.y,u=c>1?(n.gradX*o+n.gradZ*s)/c:0,d=(e,t)=>n.x+i*e-a*t,f=(e,t)=>n.z+a*e+i*t;if(t.plankContact>.05&&c>25){let n=Math.min(1,t.plankContact),p=this.take(`spark`,n*c*8,e);for(let e=0;e<p;e++){let e=this.rnd()<.25?.9:-1.5-this.rnd()*.3,t=(this.rnd()-.5)*.34;this.grit(r,d(e,t),l+.02,f(e,t),o,s,i,a,.35+this.rnd()*.5,5,.3+3.2*this.rnd()**2*(.5+n),l,u)}if(p>0&&this.rnd()<.3){let e=(this.rnd()-.5)*.3;this.sparks.spawn(r,d(-1.7,e),l+.05,f(-1.7,e),o,0,s,.05+this.rnd()*.05,.22+this.rnd()*.3,1,l,u,1.5,.62,.16,.5+.5*n)}}if(t.impact.strength>1.5){let e=t.impact.x,n=t.impact.y,c=Math.min(90,Math.round(t.impact.strength*11*this.scale));for(let t=0;t<c;t++)this.grit(r,d(e,n),l+.08+this.rnd()*.4,f(e,n),o,s,i,a,.3+this.rnd()*.5,13,.6+this.rnd()*5,l,u);this.sparks.spawn(r,d(e,n),l+.25,f(e,n),o*.7,0,s*.7,.12,.9,1,l,u,2.4,1,.28,1)}for(let n=0;n<rx.length;n++){let p=t.wheels[n];if(p.load<50)continue;let m=d(p.x-.25,p.y),h=f(p.x-.25,p.y),g=p.surface.id,_=g===C8.Grass||g===C8.Gravel,v=Math.min(1,p.surface.wet*.75+p.surface.water*.6);if(!_&&v>.04&&c>9){let t=Math.min(1,c*c/4200),n=this.take(`spray`,v*t*(p.front?34:105),e);for(let e=0;e<n;e++){let e=1.5+this.rnd()*3.6*(.4+t),n=(this.rnd()-.5)*4;this.puffs.spawn(r,m+(this.rnd()-.5)*.3,l+.15,h+(this.rnd()-.5)*.3,o*.5-a*n,e,s*.5+i*n,.55+this.rnd()*.85,.22,1.5+t*1.5,l,u,.95,.98,1,.09+.2*t*v)}}if(_&&c>5&&p.surface.wet<.45){let t=g===C8.Gravel,n=this.take(`dust`,Math.min(1,c/35)*(t?70:26),e);for(let e=0;e<n;e++)t?this.rnd()<.3&&this.smoke.spawn(r,m,l+.2,h,o*.35+(this.rnd()-.5)*3,.8+this.rnd()*1.8,s*.35+(this.rnd()-.5)*3,1.1+this.rnd()*1.1,.35,.75,l,u,.74,.62,.45,.38):this.puffs.spawn(r,m,l+.12,h,o*.35+(this.rnd()-.5)*3,.8+this.rnd()*2.6,s*.35+(this.rnd()-.5)*3,.7+this.rnd()*1.1,.2,1.5,l,u,.4,.35,.27,.2)}if(_||c<1.5||p.surface.wet>.3)continue;let y=Math.max(0,Math.abs(p.slipRatio)-.02)*2+Math.max(0,Math.abs(p.slipAngle)-.115)*5,b=!p.front&&t.throttle>.7?.4*(1-Math.min(1,c/18)):0,x=p.front&&t.brake>.9&&c>45?.1:0,S=Math.min(1,(c>6?y:0)+b+x);if(S<.06)continue;let C=this.take(`smoke`,S*75/this.scale,e);for(let e=0;e<C;e++)this.rubber(r,m,h,o,s,l,u,S)}}rubber(e,t,n,r,i,a,o,s){let c=.86+.1*this.rnd();this.smoke.spawn(e,t,a+.18,n,r*.3+(this.rnd()-.5)*1.6,.35+this.rnd()*.8,i*.3+(this.rnd()-.5)*1.6,.8+this.rnd()*.7+.5*s,.24,.42+.22*s,a,o,c,c,c*1.02,.025+.06*s)}launch(e,t,n,r,i,a,o){let s=Math.hypot(i,a),c=(1-Math.min(1,s/24))*(1-Math.min(1,o*3));if(s<1||c<.1)return;let l=this.take(`launch`,c*18/this.scale,e);for(let e=0;e<l;e++){let e=this.rnd()<.5?-.78:.78;this.rubber(this.time.value,t+e*a/s,r-e*i/s,i,a,n,0,c)}}flare(e,t,n,r,i,a,o){this.rnd()>4*this.scale*e||this.smoke.spawn(this.time.value,t+(this.rnd()-.5)*.4,n,r+(this.rnd()-.5)*.4,.4+(this.rnd()-.4)*2,3.2+this.rnd()*2,(this.rnd()-.4)*1.8,4+this.rnd()*2,.35,.65,n-.5,0,i,a,o,.42)}spray(e,t,n,r,i,a,o){let s=Math.hypot(i,a);if(o<.05||s<12)return;let c=Math.min(1,s*s/4200),l=this.take(`rival`,o*c*90,e);for(let e=0;e<l;e++){let e=(this.rnd()-.5)*4.5;this.puffs.spawn(this.time.value,t+(this.rnd()-.5)*1.6*a/s,n+.2,r-(this.rnd()-.5)*1.6*i/s,i*.45+e*a/s,1.6+this.rnd()*3.6*(.4+c),a*.45-e*i/s,.7+this.rnd()*.9,.3,1.8+c*1.6,n,0,.95,.98,1,.1+.2*c*o)}}advance(e){this.time.value+=e}update(e,t,n,r,i,a,o){let s=this.smokeUniforms;s.uLight.value.copy(r).multiplyScalar(.62),s.uSun.value.copy(i.color).multiplyScalar(i.intensity*.2),s.uSunward.value.subVectors(i.position,i.target.position).normalize(),this.light.value.copy(r),this.eye.value.set(a,0,o),this.sparks.flush(),this.puffs.flush(),this.smoke.flush(),this.rain.update(e,t,n,a,o)}prewarm(e){let t=this.rain.mesh.visible;this.rain.mesh.visible=!0,e(),this.rain.mesh.visible=t}},aE={name:`CopyShader`,uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`},oE=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error(`THREE.Pass: .render() must be implemented in derived pass.`)}dispose(){}},sE=new xm(-1,1,1,-1,0,1),cE=new class extends go{constructor(){super(),this.setAttribute(`position`,new J([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute(`uv`,new J([0,2,0,0,2,0],2))}},lE=class{constructor(e){this._mesh=new Y(cE,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,sE)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}},uE=class extends oE{constructor(e,t=`tDiffuse`){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof vf?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=hf.clone(e.uniforms),this.material=new vf({name:e.name===void 0?`unspecified`:e.name,defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new lE(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?e.setRenderTarget(null):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil)),this._fsQuad.render(e)}dispose(){this.material.dispose(),this._fsQuad.dispose()}},dE=class extends oE{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let r=e.getContext(),i=e.state,a,o;i.buffers.color.setMask(!1),i.buffers.depth.setMask(!1),i.buffers.color.setLocked(!0),i.buffers.depth.setLocked(!0),this.inverse?(a=0,o=1):(a=1,o=0),i.buffers.stencil.setTest(!0),i.buffers.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),i.buffers.stencil.setFunc(r.ALWAYS,a,0xffffffff),i.buffers.stencil.setClear(o),i.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),i.buffers.color.setLocked(!1),i.buffers.depth.setLocked(!1),i.buffers.color.setMask(!0),i.buffers.depth.setMask(!0),i.buffers.stencil.setLocked(!1),i.buffers.stencil.setFunc(r.EQUAL,1,0xffffffff),i.buffers.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),i.buffers.stencil.setLocked(!0)}},fE=class extends oE{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}},pE=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new U);this._width=n.width,this._height=n.height,t=new ar(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:_}),t.texture.name=`EffectComposer.rt1`}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name=`EffectComposer.rt2`,this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new uE(aE),this.copyPass.material.blending=0,this.timer=new oh}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let t=0,r=this.passes.length;t<r;t++){let r=this.passes[t];if(r.enabled!==!1){if(r.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(t),r.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),r.needsSwap){if(n){let t=this.renderer.getContext(),n=this.renderer.state.buffers.stencil;n.setFunc(t.NOTEQUAL,1,0xffffffff),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),n.setFunc(t.EQUAL,1,0xffffffff)}this.swapBuffers()}dE!==void 0&&(r instanceof dE?n=!0:r instanceof fE&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new U);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,(e=this.renderTarget1.clone()).setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,r=this._height*this._pixelRatio;this.renderTarget1.setSize(n,r),this.renderTarget2.setSize(n,r);for(let e=0;e<this.passes.length;e++)this.passes[e].setSize(n,r)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}},mE={name:`OutputShader`,uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`},hE=class extends oE{constructor(){super(),this.isOutputPass=!0,this.uniforms=hf.clone(mE.uniforms),this.material=new yf({name:mE.name,uniforms:this.uniforms,vertexShader:mE.vertexShader,fragmentShader:mE.fragmentShader}),this._fsQuad=new lE(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},yn.getTransfer(this._outputColorSpace)===`srgb`&&(this.material.defines.SRGB_TRANSFER=``),this._toneMapping===1?this.material.defines.LINEAR_TONE_MAPPING=``:this._toneMapping===2?this.material.defines.REINHARD_TONE_MAPPING=``:this._toneMapping===3?this.material.defines.CINEON_TONE_MAPPING=``:this._toneMapping===4?this.material.defines.ACES_FILMIC_TONE_MAPPING=``:this._toneMapping===6?this.material.defines.AGX_TONE_MAPPING=``:this._toneMapping===7?this.material.defines.NEUTRAL_TONE_MAPPING=``:this._toneMapping===5&&(this.material.defines.CUSTOM_TONE_MAPPING=``),this.material.needsUpdate=!0),this.renderToScreen===!0?e.setRenderTarget(null):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil)),this._fsQuad.render(e)}dispose(){this.material.dispose(),this._fsQuad.dispose()}},gE=class extends oE{constructor(e,t,n=null,r=null,i=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=r,this.clearAlpha=i,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new q}render(e,t,n){let r=e.autoClear,i,a;e.autoClear=!1,this.overrideMaterial!==null&&(a=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(i=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==1&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(i),this.overrideMaterial!==null&&(this.scene.overrideMaterial=a),e.autoClear=r}},_E={name:`LuminosityHighPassShader`,uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new q(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = clamp( texture2D( tDiffuse, vUv ), 0.0, 65504.0 ); // clamp to the half float range to prevent NaN, negative and infinite values from propagating

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`},vE=class e extends oE{constructor(e,t=1,n,r){super(),this.strength=t,this.radius=n,this.threshold=r,this.resolution=e===void 0?new U(256,256):new U(e.x,e.y),this.clearColor=new q(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let i=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);this.renderTargetBright=new ar(i,a,{type:_,depthBuffer:!1}),this.renderTargetBright.texture.name=`UnrealBloomPass.bright`,this.renderTargetBright.texture.generateMipmaps=!1;for(let e=0;e<this.nMips;e++){let t=new ar(i,a,{type:_,depthBuffer:!1});t.texture.name=`UnrealBloomPass.h`+e,t.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(t);let n=new ar(i,a,{type:_,depthBuffer:!1});n.texture.name=`UnrealBloomPass.v`+e,n.texture.generateMipmaps=!1,this.renderTargetsVertical.push(n),i=Math.round(i/2),a=Math.round(a/2)}let o=_E;this.highPassUniforms=hf.clone(o.uniforms),this.highPassUniforms.luminosityThreshold.value=r,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new vf({uniforms:this.highPassUniforms,vertexShader:o.vertexShader,fragmentShader:o.fragmentShader}),this.separableBlurMaterials=[];let s=[6,10,14,18,22];i=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);for(let e=0;e<this.nMips;e++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(s[e])),this.separableBlurMaterials[e].uniforms.invSize.value=new U(1/i,1/a),i=Math.round(i/2),a=Math.round(a/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let c=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=c,this.bloomTintColors=[new W(1,1,1),new W(1,1,1),new W(1,1,1),new W(1,1,1),new W(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=hf.clone(aE.uniforms),this.blendMaterial=new vf({uniforms:this.copyUniforms,vertexShader:aE.vertexShader,fragmentShader:aE.fragmentShader,premultipliedAlpha:!0,blending:2,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new q,this._oldClearAlpha=1,this._basic=new as,this._fsQuad=new lE(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.materialHighPassFilter.dispose(),this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),r=Math.round(t/2);this.renderTargetBright.setSize(n,r);for(let e=0;e<this.nMips;e++)this.renderTargetsHorizontal[e].setSize(n,r),this.renderTargetsVertical[e].setSize(n,r),this.separableBlurMaterials[e].uniforms.invSize.value=new U(1/n,1/r),n=Math.round(n/2),r=Math.round(r/2)}render(t,n,r,i,a){t.getClearColor(this._oldClearColor),this._oldClearAlpha=t.getClearAlpha();let o=t.autoClear;t.autoClear=!1,t.setClearColor(this.clearColor,0),a&&t.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=r.texture,t.setRenderTarget(null),t.clear(),this._fsQuad.render(t)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,t.setRenderTarget(this.renderTargetBright),t.clear(),this._fsQuad.render(t);let s=this.renderTargetBright;for(let n=0;n<this.nMips;n++)this._fsQuad.material=this.separableBlurMaterials[n],this.separableBlurMaterials[n].uniforms.colorTexture.value=s.texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionX,t.setRenderTarget(this.renderTargetsHorizontal[n]),t.clear(),this._fsQuad.render(t),this.separableBlurMaterials[n].uniforms.colorTexture.value=this.renderTargetsHorizontal[n].texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionY,t.setRenderTarget(this.renderTargetsVertical[n]),t.clear(),this._fsQuad.render(t),s=this.renderTargetsVertical[n];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,t.setRenderTarget(this.renderTargetsHorizontal[0]),t.clear(),this._fsQuad.render(t),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,a&&t.state.buffers.stencil.setTest(!0),this.renderToScreen?t.setRenderTarget(null):t.setRenderTarget(r),this._fsQuad.render(t),t.setClearColor(this._oldClearColor,this._oldClearAlpha),t.autoClear=o}_getSeparableBlurMaterial(e){let t=[],n=e/3;for(let r=0;r<e;r++)t.push(.39894*Math.exp(-.5*r*r/(n*n))/n);let r=[],i=[];for(let n=1;n<e;n+=2){let a=t[n],o=n+1<e?t[n+1]:0,s=a+o;r.push((n*a+(n+1)*o)/s),i.push(s)}return new vf({defines:{KERNEL_PAIRS:r.length},uniforms:{colorTexture:{value:null},invSize:{value:new U(.5,.5)},direction:{value:new U(.5,.5)},centerWeight:{value:t[0]},gaussianOffsets:{value:r},gaussianWeights:{value:i}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float centerWeight;
				uniform float gaussianOffsets[KERNEL_PAIRS];
				uniform float gaussianWeights[KERNEL_PAIRS];

				void main() {

					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * centerWeight;

					for ( int i = 0; i < KERNEL_PAIRS; i ++ ) {

						vec2 uvOffset = direction * invSize * gaussianOffsets[ i ];
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * gaussianWeights[ i ];

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(e){return new vf({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}};vE.BlurDirectionX=new U(1,0),vE.BlurDirectionY=new U(0,1);var yE={name:`VisorRain`,uniforms:{tDiffuse:{value:null},uTime:{value:0},uAmount:{value:0},uSpeed:{value:0},uAspect:{value:1.78},uWipe:{value:2},uRush:{value:0}},vertexShader:`
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,fragmentShader:`
    varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float uTime, uAmount, uSpeed, uAspect, uWipe, uRush;

    vec3 hash3(vec2 p) {
      return fract(sin(vec3(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)))) * 43758.5453);
    }
    // Lens-shaped drops that appear, hold and evaporate. xy = refraction, z = coverage.
    vec3 drops(vec2 p, float scale, float seed) {
      vec2 q = p * scale;
      vec2 cell = floor(q);
      float t = uTime * 0.45;
      vec3 h = hash3(cell + seed);
      float epoch = floor(t + h.z);
      float life = fract(t + h.z);
      vec3 k = hash3(cell + seed + epoch * 17.0);
      if (k.z > uAmount * 0.75) return vec3(0.0);
      vec2 d = fract(q) - (0.25 + 0.5 * k.xy);
      float radius = (0.1 + 0.16 * k.x) * (1.0 - life * 0.6);
      float r = length(d * vec2(1.0, 0.85)) / radius;
      float body = 1.0 - smoothstep(0.75, 1.0, r);
      return vec3(d / radius * body, body);
    }
    void main() {
      vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
      vec2 offset = vec2(0.0);
      float cover = 0.0;
      if (uAmount > 0.002) {
        float calm = 1.0 - 0.7 * uSpeed;
        vec3 a = drops(p, 7.0, 1.0);
        vec3 b = drops(p, 15.0, 9.0);
        offset += (a.xy * 0.05 + b.xy * 0.026) * calm;
        cover = max(a.z, b.z) * calm;

        // At speed the water runs outwards from the vanishing point in thin rivulets.
        vec2 c = p - vec2(0.0, 0.04);
        float radius = length(c);
        float angle = atan(c.y, c.x) * 26.0;
        float lane = floor(angle);
        vec3 h = hash3(vec2(lane, 3.0));
        float run = fract(radius * (1.1 + h.x) - uTime * (0.8 + 2.4 * uSpeed) * (0.6 + h.y) + h.z);
        float across = fract(angle) - 0.5;
        float streak = smoothstep(0.32, 0.0, abs(across)) * smoothstep(0.55, 0.95, run) * smoothstep(1.0, 0.97, run);
        streak *= step(h.z, uAmount * 0.8) * smoothstep(0.18, 0.5, radius) * uSpeed;
        offset += vec2(-c.y, c.x) / max(radius, 0.01) * across * streak * 0.05;
        cover = max(cover, streak * 0.7);

        // Tear-off style wipe: everything just behind the blade is clean.
        float wiped = smoothstep(0.0, 0.03, uWipe - vUv.x) * (1.0 - smoothstep(0.25, 0.75, uWipe - vUv.x));
        offset *= 1.0 - wiped;
        cover *= 1.0 - wiped;
      }
      vec3 colour = texture2D(tDiffuse, vUv - offset).rgb;
      // The middle, with the car and the next corner, stays sharp.
      float edge = uRush * smoothstep(0.42, 0.95, length(p * vec2(1.0, 1.25)));
      if (edge > 0.01) {
        vec2 step1 = (vUv - vec2(0.5, 0.53)) * edge * 0.011;
        float start = hash3(gl_FragCoord.xy).x;
        for (int i = 0; i < 6; i++) colour += texture2D(tDiffuse, vUv - offset - step1 * (float(i) + start)).rgb;
        colour /= 7.0;
      }
      colour *= 1.0 + cover * 0.12;
      gl_FragColor = vec4(colour, 1.0);
    }
  `},bE=1.35,xE=class{bloom;renderer;scene;camera;visor;composer=null;samples=-1;enabled=!1;wipe=0;constructor(e,t,n){this.renderer=e,this.scene=t,this.camera=n,this.bloom=new vE(new U(256,256),.32,.45,bE),this.visor=new uE(yE),this.visor.enabled=!1}apply(e){if(this.enabled=e.postProcessing,this.bloom.enabled=e.bloom,!this.enabled||this.composer&&this.samples===e.msaaSamples)return;this.composer?.dispose(),this.samples=e.msaaSamples;let t=this.renderer.getDrawingBufferSize(new U),n=new ar(t.x,t.y,{type:_,samples:e.msaaSamples});this.composer=new pE(this.renderer,n),this.composer.addPass(new gE(this.scene,this.camera)),this.composer.addPass(this.bloom),this.composer.addPass(this.visor),this.composer.addPass(new hE)}resize(e,t,n){this.composer&&(this.composer.setPixelRatio(n),this.composer.setSize(e,t),this.visor.uniforms.uAspect.value=e/t)}updateVisor(e,t,n,r){let i=this.visor.uniforms;i.uTime.value+=e,i.uAmount.value+=(t-i.uAmount.value)*(1-Math.exp(-e*1.5)),i.uSpeed.value=n,i.uRush.value=r,this.visor.enabled=i.uAmount.value>.01||r>.02,this.wipe=(this.wipe+e)%7,i.uWipe.value=this.wipe<1.6?this.wipe*1.2:2}render(e){this.enabled&&this.composer?this.composer.render(e):this.renderer.render(this.scene,this.camera)}},SE=[{id:`chase`,label:`Chase`},{id:`tcam`,label:`Over the airbox`},{id:`cockpit`,label:`Cockpit`},{id:`trackside`,label:`Trackside TV`},{id:`orbit`,label:`Orbit`}],CE=`spa-racer.prefs.v1`,wE=-14,TE=2.5,EE=class e{app;engine;spline=new u8;surface=new nx(this.spline);car=new p5(this.spline,this.surface);timing=new S7(this.spline);weather=new t9(this.surface.condition);input=new w5(this.spline);guide=function(e,t){let n=u8.createFrame(),r=Math.floor(e.length/2),i=function(e,t){let n=new Float32Array(t),r=60;for(let i=0;i<t*2;i++){let a=Math.min(ax.power/r,ax.maxDrive)-.6125*ax.dragArea*r*r;r=Math.min(e.at(i%t*2),Math.sqrt(r*r+2*a*2/ax.mass)),n[i%t]=r}return n}(t,r),a=t=>i[Math.floor(e.wrap(t)/2)%r];return r8.map((t,r)=>{let i=t.s,o=0;for(let r=-60;r<=60;r+=2){let a=e.sample(t.s+r,n).curvature;Math.abs(a)>Math.abs(o)&&(o=a,i=t.s+r)}let s=i;for(;i-s<120&&e.sample(s-2,n).curvature*Math.sign(o)>Math.abs(o)*.3;)s-=2;let c=i;for(let e=-50;e<=50;e+=2)a(i+e)<a(c)&&(c=i+e);let l=a(c),u=c;for(let e=c;e>=s-220;e-=2)a(e)>a(u)+.3&&(u=e);let d=Math.round(l*3.6/5)*5,f=ax.gears.findIndex(e=>d<=e*.96);return{number:r+1,name:t.name,apex:e.wrap(i),turnIn:e.wrap(s),brakeAt:(a(u)-l)*3.6>18?e.wrap(u):null,side:o>0?1:-1,speed:d,gear:f<0?ax.gears.length:f+1}})}(this.spline,this.input.autopilot.profile);tailLights=new s2(u6.length+1);assets;sky;track;scenery;reflection;particles=new iE;post;sun=new Cm(0xfff0da,3);hemi=new im(0xa9c4e6,4868659,.5);fog=new vi(9415625,3e-4);hud;drawer;probe;race;weekend;records=new v7;board;pit=new S8;audio=new t8;opponents=null;finished={time:0,valid:!1};pauseSheet=null;resultsSheet=null;resultsDelay=0;interrupted=null;cooldown=!1;slowTimer=0;lastRecord=null;solvedWear=1;ghostCar=null;lapToShare=null;rig=null;articulation=null;prefs;cameraId=`chase`;carPosition=new W;roadNormal=new W(0,1,0);cameraVelocity=new W;lastCamera=new W;chasePosition=new W;chaseReady=!1;chaseYaw=0;rush=0;surge=0;lean=0;shakeTime=0;calm=window.matchMedia(`(prefers-reduced-motion: reduce)`).matches?.25:1;orbitAngle=.7;renderYaw=0;attract=!0;statsTimer=0;linkFailed=!1;solvedGrip=1;v1=new W;v2=new W;v3=new W;basis=new K;quat=new pn;particleLight=new q;sprayFrame=u8.createFrame();constructor(t){this.app=t;let n=new URLSearchParams(location.search);this.prefs=e.loadPrefs(n);let r=oS[this.prefs.quality];this.engine=new aS(t,r,{fixedUpdate:e=>this.fixedUpdate(e),frameUpdate:(e,t)=>this.frameUpdate(e,t),render:e=>this.render(e),resize:(e,t,n)=>{this.post.resize(e,t,n),this.reflection.setSize(e*n,t*n)},running:e=>this.audio.setRunning(e),contextLost:()=>this.showInterrupted(),contextRestored:()=>this.rebuildGraphics()});let{renderer:i,scene:a,camera:o}=this.engine;this.assets=new r6(i),this.sky=new bS(i,r.cloudOctaves),this.track=new iT(this.spline,this.surface,this.assets.textures,this.guide),this.scenery=new _T(this.spline,this.surface,this.assets.textures),this.reflection=new _S(this.track.asphaltUniforms),this.probe=new lS(i),this.post=new xE(i,a,o),a.fog=this.fog,a.add(this.sky.mesh,this.track.group,this.scenery.group,this.particles.group,this.tailLights.mesh,this.hemi,this.sun,this.sun.target),this.sun.castShadow=!0,this.sun.shadow.bias=-25e-5,this.sun.shadow.normalBias=.025,this.hud=new ET(t,this.spline,this.input),this.hud.root.hidden=!0,this.hud.root.classList.toggle(`no-perf`,!this.prefs.counter),this.race=new tS(this.spline,this.timing,this.car,e=>this.showResult(e));let s=this.timing.onLapFinish;this.timing.onLapFinish=(e,t)=>{s(e,t),this.finished.time=e,this.finished.valid=t&&!this.input.autopilotOn},this.weekend=new g7(this.spline,{message:(e,t,n)=>this.hud.announce(e,n,t),place:(e,t,n)=>this.place(e,t,n),phase:e=>this.enterPhase(e)}),this.board=new T7(this.hud.root),this.board.onGrid=()=>this.weekend.toGrid(this.surface.condition),this.audio.setMuted(!this.prefs.sound),this.audio.setVolume(this.prefs.volume),this.hud.onShare=()=>this.share(this.lapToShare),this.hud.onLivery=e=>this.setLivery(e),this.hud.onReflections=()=>this.setDynamicReflections(!this.dynamicReflections),t.classList.add(`attract`),this.input.steerMode=`touch`,this.input.gyro.sensitivity=this.prefs.sensitivity,this.input.aids.steering=this.prefs.steeringHelp,this.input.aids.braking=this.prefs.brakeHelp,this.car.assists=this.prefs.assists,(window.matchMedia(`(pointer: coarse)`).matches||n.has(`touch`))&&document.body.classList.add(`is-touch`),this.drawer=new xT(t,{livery:this.prefs.livery,quality:this.prefs.quality,cameras:SE,steer:`touch`,sensitivity:this.prefs.sensitivity,steeringHelp:this.prefs.steeringHelp,brakeHelp:this.prefs.brakeHelp,assists:this.prefs.assists,dynamicReflections:this.dynamicReflections,counter:this.prefs.counter,sound:this.prefs.sound,volume:this.prefs.volume},{weather:(e,t)=>{this.weekend.active?(this.drawer.setWeather(this.weather.auto?`auto`:this.weather.state),this.hud.announce(`The weather is fixed for this race weekend`,4,`info`)):(this.weather.auto=e===`auto`,e!==`auto`&&(t?this.weather.snap(e):this.weather.set(e)))},livery:e=>this.setLivery(e),camera:e=>this.setCamera(e),quality:e=>{this.prefs.quality=e,this.applyQuality(),this.savePrefs()},reflections:e=>this.reflection.enabled=e,dynamicReflections:e=>this.setDynamicReflections(e),rival:e=>{this.race.rival=e,e===`own`&&!this.race.best(this.weather.state)&&this.hud.announce(`Drive a clean lap first: it becomes your ghost`,6,`info`),e===`link`&&this.race.linked&&this.matchWeather(this.race.linked)},shareLap:()=>{let e=this.race.best(this.weather.state);this.drawer.toggle(),e?this.share(e):this.hud.announce(`Drive a clean lap in this weather first`,6,`info`)},counter:e=>{this.prefs.counter=e,this.hud.root.classList.toggle(`no-perf`,!e),this.savePrefs()},viewDistance:e=>this.scenery.viewDistance=e,steer:e=>void this.setSteer(e),sensitivity:e=>{this.prefs.sensitivity=this.input.gyro.sensitivity=e,this.savePrefs()},calibrate:()=>this.input.gyro.calibrate(),assists:e=>{this.prefs.assists=this.car.assists=e,this.savePrefs()},steeringHelp:e=>{this.prefs.steeringHelp=this.input.aids.steering=e,this.savePrefs()},brakeHelp:e=>{this.prefs.brakeHelp=this.input.aids.braking=e,this.savePrefs()},autopilot:e=>{this.input.autopilotOn=e,this.cooldown=!1},tyres:e=>this.setTyres(e),weekend:()=>{this.drawer.toggle(),this.openSetup()},sound:e=>this.setSound(e,this.prefs.volume),volume:e=>this.setSound(this.prefs.sound,e),dynamicResolution:e=>{this.engine.dynamicResolution=e,this.engine.setPreset(oS[this.prefs.quality])}}),this.input.onAction(e=>{this.attract||(e===`camera`?this.setCamera(SE[(SE.findIndex(e=>e.id===this.cameraId)+1)%SE.length].id):e===`reset`?this.resetToTrack():e===`panel`?this.drawer.toggle():e===`map`?this.openMap():this.engine.paused||this.openPause())});for(let e of[`input`,`change`,`click`,`keydown`])window.addEventListener(e,()=>this.engine.invalidate());window.addEventListener(`pointerdown`,()=>{!this.attract&&!this.engine.paused&&this.audio.output?.context.state!==`running`&&this.audio.start()});let c=n.get(`weather`);c&&c in e9&&this.weather.snap(c),this.applyQuality()}async start(){let[e,t]=await Promise.all([this.assets.loadModel(`f1_car_base.glb`),this.assets.loadModel(`spa_track.glb`)]);if(this.rig=eb.build(e,this.assets.textures.brushedNormal),this.rig.livery.apply(l6[this.prefs.livery]),this.hud.setLivery(this.prefs.livery),this.ghostCar=new d9(this.spline,this.rig.root),this.articulation=new ub(this.rig),this.opponents=new y8(this.spline,this.rig.root),this.opponents.detail=oS[this.prefs.quality].rivalDetail,this.engine.scene.add(this.rig.root,this.ghostCar.root,this.opponents.group),await this.race.load(),await this.openLink(),window.addEventListener(`hashchange`,()=>void this.openLink()),this.probe.attach(this.rig.root,[this.rig.livery.carbon,this.rig.livery.paint]),t){t.updateMatrixWorld(!0);for(let e of[...t.children])e.name.startsWith(`SCENERY_`)&&this.engine.scene.add(e)}let n=new URLSearchParams(location.search);if(this.placeOnGrid(),this.engine.resize(),this.frameUpdate(1/60,1),await this.engine.renderer.compileAsync(this.engine.scene,this.engine.camera),this.particles.prewarm(()=>this.render(0)),n.has(`autostart`)){this.begin();let e=Number(n.get(`s`)??NaN);Number.isFinite(e)&&(this.car.reset(e,this.spline.sample(e,u8.createFrame()).racingLine,Number(n.get(`v`)??0)/3.6),this.timing.restart(e),this.chaseReady=!1),this.input.autopilotOn=n.has(`autopilot`);let t=n.get(`camera`);SE.some(e=>e.id===t)&&this.setCamera(t)}else this.showStart(),this.input.autopilotOn=!0,this.cameraId=`trackside`;this.engine.start()}async openLink(){try{if(!await this.race.readLink(location.hash))return}catch(e){console.warn(`[Ghost] The link could not be read.`,e),this.linkFailed=!0,this.hud.announce(`This ghost link is damaged or incomplete`,10);return}let e=this.race.linked;this.drawer.setRival(`link`,`${nS(e)}, ${C7(e.time)}`),this.matchWeather(e),this.attract||(this.weekend.active&&this.leaveRace(),this.placeOnGrid(),this.hud.announce(`Beat ${nS(e)}: ${C7(e.time)}`,8,`info`))}matchWeather(e){this.weather.auto=!1,this.weather.state!==e.weather&&this.weather.snap(e.weather),this.drawer.setWeather(e.weather)}showResult(e){this.weekend.active||this.hud.announce(e.message,8,e.good?`good`:`info`),e.share&&!this.weekend.active&&(this.lapToShare=e.share,this.hud.offerShare())}share(e){e&&!document.querySelector(`.sheet`)&&(this.engine.hold(`sheet`,!0),function(e,t){let{lap:n}=t,r=document.createElement(`div`);r.className=`sheet`,r.setAttribute(`role`,`dialog`),r.setAttribute(`aria-modal`,`true`),r.setAttribute(`aria-label`,`Share your lap`),r.innerHTML=`
    <form>
      <h2></h2>
      <p>${e9[n.weather].label}. Whoever opens the link races your ghost.</p>
      <label><span>Your name, shown to them (optional)</span><input name="driver" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false"></label>
      <div class="row"><button type="submit" class="primary"></button><button type="button" class="copy">Copy link</button><button type="button" class="done">Close</button></div>
      <p class="status" role="status"></p>
      <input class="link" readonly aria-label="Link" hidden>
    </form>`;let i=e=>r.querySelector(e),a=i(`form`),o=i(`[name=driver]`),s=i(`.status`),c=i(`.primary`),l=i(`.copy`),u=i(`.link`);i(`h2`).textContent=C7(n.time),o.value=t.name;let d=typeof navigator.share==`function`;c.textContent=d?`Share link`:`Copy link`,l.hidden=!d;let f=``,p=0,m=async()=>{let e=++p;c.disabled=l.disabled=!0;let n=await t.link(C9(o.value));e===p&&(f=n,u.value=f,c.disabled=l.disabled=!1)},h=()=>{u.hidden=!1,u.select(),s.textContent=`Copy the link below.`},g=async()=>{try{await navigator.clipboard.writeText(f),s.textContent=`Link copied. Paste it in a message.`}catch{h()}},_=()=>{r.remove(),t.closed(C9(o.value))};o.addEventListener(`input`,()=>void m()),l.addEventListener(`click`,()=>void g()),i(`.done`).addEventListener(`click`,_),a.addEventListener(`submit`,e=>{e.preventDefault(),f&&!c.disabled&&(d?navigator.share({title:`Spa Racer`,text:`Beat my ${C7(n.time)} in Spa Racer`,url:f}).then(()=>s.textContent=`Shared.`,e=>{e instanceof DOMException&&e.name===`AbortError`||g()}):g())});for(let e of[`keydown`,`keyup`])r.addEventListener(e,t=>{t.stopPropagation(),e===`keydown`&&t.key===`Escape`&&_()});e.appendChild(r),m(),c.focus()}(this.app,{lap:e,name:this.prefs.driver,link:t=>this.race.link(e,t),closed:e=>{this.prefs.driver=e,this.savePrefs(),this.engine.hold(`sheet`,!1)}}))}updateGhost(){if(!this.ghostCar)return;let e=this.attract||this.weekend.active?null:this.race.position();this.ghostCar.root.visible=e!==null,e&&(this.ghostCar.setLivery(this.race.opponent().livery),this.ghostCar.place(e,this.engine.camera.position)),this.hud.setRival(this.ghostCar.root.position.x,this.ghostCar.root.position.z,e!==null)}showStart(){let e=document.body.classList.contains(`is-touch`),t=document.createElement(`div`);t.className=`start`,t.innerHTML=`
      <h1>Spa Racer</h1>
      <p>Seven kilometres of the Ardennes, 100 metres of climb, and weather that changes the grip under you.</p>
      <div class="actions"></div>
      ${e?`<p class="keys">Hold the phone in landscape. DRS works on the two long straights when it is dry.</p>`:`<p class="keys"><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrows to drive, <kbd>Space</kbd> DRS, <kbd>C</kbd> camera, <kbd>R</kbd> back to track, <kbd>P</kbd> pause, <kbd>H</kbd> settings</p>`}`;let n=this.race.linked,r=t.querySelector(`p`);n?r.textContent=`${n.name||`A friend`} drove ${C7(n.time)} here (${e9[n.weather].label.toLowerCase()}). Race the ghost: it starts when you cross the line, and every lap is a new attempt.`:this.linkFailed&&(r.textContent=`This ghost link is damaged or incomplete. Ask your friend to send it again, or just drive.`);let i=t.querySelector(`.actions`),a=(e,n,r)=>{let a=document.createElement(`button`);a.textContent=e,n&&(a.className=`primary`),a.addEventListener(`click`,()=>{t.remove(),this.begin(),r()}),i.appendChild(a),n&&a.focus()},o=e&&this.input.gyro.status!==`unsupported`?this.prefs.steer:`touch`,s=()=>void this.setSteer(o),c=()=>{s(),this.openSetup()};if(n?(a(`Race the ghost`,!0,s),a(`Race weekend`,!1,c)):(a(`Race weekend`,!0,c),a(`Free drive`,!1,s)),e&&this.input.gyro.status!==`unsupported`){let e=document.createElement(`div`);e.className=`steering`,e.setAttribute(`role`,`group`),e.setAttribute(`aria-label`,`Steering`),e.append(`Steer with`);let t=[[`tilt`,`Tilt`],[`touch`,`Slider`]].map(([t,r])=>{let i=document.createElement(`button`);return i.type=`button`,i.textContent=r,i.addEventListener(`click`,()=>{o=t,n()}),e.appendChild(i),{b:i,mode:t}}),n=()=>t.forEach(e=>e.b.setAttribute(`aria-pressed`,String(e.mode===o)));n(),i.after(e)}this.app.appendChild(t)}begin(){this.attract=!1,this.app.classList.remove(`attract`),this.input.autopilotOn=!1,this.hud.root.hidden=!1,this.setCamera(`chase`),this.placeOnGrid(),navigator.userActivation.hasBeenActive&&this.audio.start()}placeOnGrid(){this.place(this.spline.wrap(wE),TE,0)}place(e,t,n){this.car.reset(e,Number.isNaN(t)?this.spline.sample(e,u8.createFrame()).racingLine:t,n),this.car.slipstream=0,this.pit.remaining=0,this.car.freshTyres(this.pit.choice===`auto`?this.weekend.active?this.pit.pick(this.surface.condition,this.weekend.phase===`qualifying`?1:this.weekend.settings.laps):this.freeTyres():this.pit.choice),this.cooldown&&(this.cooldown=this.input.autopilotOn=!1,this.drawer.setAutopilot(!1)),this.timing.restart(this.car.projection.s),this.chaseReady=!1,this.input.gyro.settling=n===0}freeTyres(){return Ey(this.surface.condition.wetness,this.surface.condition.dryLine)===`wet`?`wet`:`medium`}setTyres(e){this.pit.choice=e,this.drawer.setTyres(e),this.weekend.raceOn||this.car.freshTyres(e===`auto`?this.freeTyres():e)}setSound(e,t){this.prefs.sound=e,this.prefs.volume=t,this.audio.setMuted(!e),this.audio.setVolume(t),this.drawer.setSound(e,t),this.savePrefs()}openSetup(){document.querySelector(`.sheet`)||(this.engine.hold(`sheet`,!0),function(e,t,n,r,i){let a=new n9(e,`Race weekend`),o=t;a.choice(`Laps`,f7.map(e=>({id:String(e),label:String(e)})),String(t.laps),e=>l({laps:Number(e)})),a.choice(`Opponents`,Object.keys(E5).map(e=>({id:e,label:E5[e].label})),t.level,e=>l({level:e})),a.choice(`Weather`,r9,t.weather,e=>l({weather:e})),a.checkbox(`Qualifying (5 minutes) decides the grid`,t.qualifying,e=>l({qualifying:e}));let s=a.text(`p`,``),c=()=>{a.close(),i()};a.onDismiss=c,a.buttons({label:`Start`,primary:!0,run:()=>{a.close(),r(o)}},{label:`Back`,run:c}),l({});function l(e){o={...o,...e};let t=n.get(o.weather,o.laps);s.textContent=o.qualifying?``:`Without qualifying you start last. `,s.textContent+=t?`Your record: ${a9(t)}.`:`You have not raced this distance in this weather yet.`}}(this.app,this.prefs.race,this.records,e=>{this.prefs.race=e,this.savePrefs(),this.engine.hold(`sheet`,!1),this.startWeekend()},()=>this.engine.hold(`sheet`,!1)))}startWeekend(){let e=this.prefs.race;this.closeResults();let t=e.weather===`changeable`?`dry`:e.weather;this.weather.auto=!1,this.weather.snap(t),this.drawer.setWeather(t),this.hud.clearField(),this.weekend.start(e,this.prefs.livery,u6,this.surface.condition)}enterPhase(e){if(this.board.refresh(),e===`grid`&&this.weekend.settings.weather===`changeable`&&(this.weather.auto=!0,this.drawer.setWeather(`auto`)),e===`finished`){let{player:e,settings:t,assisted:n}=this.weekend,r=n||!e?null:this.records.add(t.weather,t.laps,e.position);this.resultsDelay=5,this.lastRecord=r,this.input.autopilotOn||(this.input.autopilotOn=this.cooldown=!0,this.drawer.setAutopilot(!0))}}showResults(){this.resultsSheet||document.querySelector(`.sheet`)||(this.resultsSheet=function(e,t){let n=t.results().find(e=>e.player),r=new n9(e,n?n.position===1?`You won`:`You finished P${n.position}`:`Result`);r.text(`p`,t.record?`${a9(t.record)}.`:`Driven with the autopilot, so it does not count for your records.`);let i=document.createElement(`table`);i.innerHTML=`<thead><tr><th scope="col">Pos</th><th scope="col">Car</th><th scope="col">Time</th><th scope="col">Best lap</th><th scope="col">Stops</th></tr></thead><tbody></tbody>`;let a=i.querySelector(`tbody`),o=()=>{a.replaceChildren(...t.results().map(e=>{let t=document.createElement(`tr`);e.player&&(t.className=`me`);let n=e.grid-e.position,r=[`${e.position}`,`${l6[e.livery].name}${e.player?` (you)`:``}`,e.time,C7(e.bestLap),`${e.stops}`];return t.append(...r.map(e=>{let t=document.createElement(`td`);return t.textContent=e,t})),t.title=`Started P${e.grid}${n===0?``:n>0?`, gained ${n}`:`, lost ${-n}`}`,t}))};o();let s=setInterval(()=>{r.root.isConnected?o():clearInterval(s)},1e3);return r.form.appendChild(i),r.form.classList.add(`wide`),r.buttons({label:`Race again`,primary:!0,run:()=>{r.close(),t.again()}},{label:`Free drive`,run:()=>{r.close(),t.leave()}}),r}(this.app,{record:this.lastRecord,results:()=>this.weekend.results(),again:()=>{this.resultsSheet=null,this.openSetup()},leave:()=>{this.resultsSheet=null,this.leaveRace(),this.placeOnGrid()}}))}closeResults(){this.resultsDelay=0,this.resultsSheet?.close(),this.resultsSheet=null}leaveRace(){this.closeResults(),this.weekend.quit(),this.car.slipstream=0,this.weather.auto=!1,this.drawer.setWeather(this.weather.state),this.hud.clearField(),this.hud.lapText=this.hud.advice=``}openMap(){document.querySelector(`.sheet .track`)||(this.pauseSheet||!document.querySelector(`.sheet`))&&(this.engine.hold(`sheet`,!0),function(e,t,n,r,i){let a=new n9(e,`Circuit`);a.form.className=`plan`;let o=u8.createFrame(),s=(e,n=0)=>(t.sample(e,o),[o.x-o.tz*n,o.z+o.tx*n]),c=(e,t)=>{let n=``;for(let r=0;r<=t;r+=Math.min(10,Math.max(1,t-r)))n+=`${r===0?`M`:`L`}${s(e+r).map(e=>e.toFixed(0)).join(` `)}`;return n},l=document.createElementNS(c9,`svg`);l.setAttribute(`role`,`img`),l.setAttribute(`aria-label`,`Plan of the circuit`);let u=l9(l,`path`,{class:`track`,d:`${c(0,t.length)}Z`});for(let[e,n]of i8)l9(l,`path`,{class:`drs`,d:c(e,t.wrap(n-e))});for(let e of n)e.brakeAt!==null&&l9(l,`path`,{class:`brake`,d:c(e.brakeAt,Math.max(20,t.wrap(e.apex-e.brakeAt)))});for(let[e,t]of[[0,`start`],[a8[0],`sector`],[a8[1],`sector`]]){let[n,r]=s(e,-46),[i,a]=s(e,46);l9(l,`line`,{class:`line-${t}`,x1:n,y1:r,x2:i,y2:a})}for(let e of n){let n=n=>{let[r,i]=s(e.apex,n*96),a=1/0;for(let e=0;e<t.count;e+=5)a=Math.min(a,Math.hypot(t.px[e]-r,t.pz[e]-i));return a},[r,i]=s(e.apex,n(e.side)>n(-e.side)+5?e.side*96:-e.side*96);l9(l,`text`,{x:r,y:i},String(e.number))}let[d,f]=s(r);l9(l,`circle`,{cx:d,cy:f,r:30});let p=document.createElement(`ol`);for(let e of n){let t=document.createElement(`li`);t.innerHTML=`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"${e.side<0?` style="transform:scaleX(-1)"`:``}><path d="${o9(e)}"/></svg>`;let n=document.createElement(`b`);n.textContent=`${e.number}  ${e.name}`;let r=document.createElement(`span`);r.textContent=`${e.side<0?`Left`:`Right`}. ${s9(e)}`,t.append(n,r),p.appendChild(t)}let m=document.createElement(`p`);m.className=`legend`;for(let[e,t]of[[`brake`,`Braking`],[`drs`,`DRS`],[`start`,`Start`],[`sector`,`Sector`],[`you`,`You`]]){let n=document.createElement(`span`);n.className=`key-${e}`,n.textContent=t,m.appendChild(n)}let h=document.createElement(`div`);h.append(l,m);let g=document.createElement(`div`);g.className=`corners`,g.appendChild(p),a.form.append(h,g);let _=()=>{a.close(),i()};a.onDismiss=_,a.buttons({label:`Close`,primary:!0,run:_});let v=u.getBBox();l.setAttribute(`viewBox`,`${v.x-150} ${v.y-130} ${v.width+300} ${v.height+260}`)}(this.app,this.spline,this.guide,this.car.projection.s,()=>{this.engine.hold(`sheet`,!1),this.pauseSheet?.form.querySelector(`.primary`)?.focus({preventScroll:!0})}))}openPause(){if(this.pauseSheet||document.querySelector(`.sheet`))return;this.engine.hold(`user`,!0);let e=()=>{this.pauseSheet=null,this.engine.hold(`user`,!1)};this.pauseSheet=function(e,t){let n=new n9(e,`Paused`),r=e=>()=>{n.close(),e()};return n.onDismiss=r(t.resume),n.buttons({label:`Resume`,primary:!0,run:r(t.resume)},{label:t.racing?`Restart weekend`:`Back to the grid`,run:r(t.restart)},t.racing?{label:`Leave the race`,run:r(t.quit)}:{label:`Race weekend`,run:r(t.weekend)},{label:`Circuit map`,run:t.map}),n.choice(t.racing?`Tyres at the next stop`:`Tyres`,i9,t.tyres,t.setTyres),n.checkbox(`Sound`,t.sound,t.setSound),n.range(`Volume`,t.volume,t.setVolume),n}(this.app,{racing:this.weekend.active,tyres:this.pit.choice,sound:this.prefs.sound,volume:this.prefs.volume,resume:e,restart:()=>{this.weekend.active?this.startWeekend():this.placeOnGrid(),e()},weekend:()=>{this.openSetup(),e()},quit:()=>{this.leaveRace(),this.placeOnGrid(),e()},map:()=>this.openMap(),setTyres:e=>this.setTyres(e),setSound:e=>this.setSound(e,this.prefs.volume),setVolume:e=>this.setSound(this.prefs.sound,e)})}showInterrupted(){if(this.interrupted)return;let e=document.createElement(`div`);e.className=`interrupted`,e.setAttribute(`role`,`alert`);let t=document.createElement(`p`);t.textContent=`The graphics were interrupted. Your race is on hold.`,e.appendChild(t),this.app.appendChild(e),this.interrupted=e,setTimeout(()=>{if(this.interrupted!==e)return;let t=document.createElement(`button`);t.textContent=`Reload the game`,t.addEventListener(`click`,()=>location.reload()),e.appendChild(t)},4e3)}rebuildGraphics(){let{renderer:e,scene:t}=this.engine;this.sky.rebuild(e),this.probe.rebuild(e),this.sun.shadow.map=null,t.environment=null,this.interrupted?.remove(),this.interrupted=null}resetToTrack(){if(this.weekend.locked)return;let e=this.car.projection.s;this.car.reset(e,this.car.inPitLane?0:this.car.frame.racingLine),this.timing.lapValid=!1,this.chaseReady=!1}setCamera(e){this.cameraId=e,this.chaseReady=!1,this.drawer.setCamera(e)}async setSteer(e){if(this.prefs.steer=this.input.steerMode=e,this.savePrefs(),e===`touch`){this.input.gyro.disable(),this.drawer.setGyroNote(``);return}let t=await this.input.gyro.enable();t===`denied`||t===`unsupported`?(this.input.steerMode=`touch`,this.drawer.setGyroNote(t===`denied`?`Motion access was refused, so the on-screen slider stays active. Allow motion access for this site to use tilt.`:`This device has no motion sensor. Use the on-screen slider.`),this.hud.announce(t===`denied`?`Tilt blocked: allow motion access`:`No motion sensor: use the slider`)):this.drawer.setGyroNote(`Hold the device as you want to drive, then set the centre.`)}setLivery(e){this.weekend.active?(this.drawer.setLivery(this.prefs.livery),this.hud.announce(`Change the livery after the race`,3,`info`)):(this.prefs.livery=e,this.rig?.livery.apply(l6[e]),this.hud.setLivery(e),this.drawer.setLivery(e),this.savePrefs())}get dynamicReflections(){return this.prefs.dynamicReflections??oS[this.prefs.quality].dynamicReflections}setDynamicReflections(e){this.prefs.dynamicReflections=e,this.applyReflections(),this.savePrefs()}applyReflections(){let e=oS[this.prefs.quality],t=this.dynamicReflections;this.probe.configure(t?e.probeSize:0,e.probeInterval),this.hud.setDynamicReflections(t),this.drawer.setDynamicReflections(t)}applyQuality(){let e=oS[this.prefs.quality];this.post.apply(e),this.sky.setQuality(e.cloudOctaves,e.envMapSize),this.scenery.applyQuality(e),this.opponents&&(this.opponents.detail=e.rivalDetail),this.particles.setQuality(e.particleScale,e.rainDrops,e.smokeSteps),this.reflection.enabled=e.planarReflections,this.applyReflections();let t=this.sun.shadow;t.mapSize.x!==e.shadowMapSize&&(t.mapSize.set(e.shadowMapSize,e.shadowMapSize),t.map?.dispose(),t.map=null);let n=t.camera;n.left=n.bottom=-e.shadowRadius,n.right=n.top=e.shadowRadius,n.near=1,n.far=260,n.updateProjectionMatrix(),this.engine.setPreset(e)}fixedUpdate(e){this.weather.update(e);let t=1-.36*this.surface.condition.wetness*(1-.8*this.surface.condition.dryLine),{car:n,weekend:r}=this;if(this.input.autopilotOn||this.input.aids.active){let e=Math.min(1,n.tyreGrip+.03);(Math.abs(t-this.solvedGrip)>.03||Math.abs(e-this.solvedWear)>.02)&&(this.solvedGrip=t,this.solvedWear=e,this.input.autopilot.solve(t*e))}if(this.input.aids.keepLane=r.raceOn,this.input.autopilotOn){let e=this.input.autopilot.guide;r.raceOn&&r.player?r.field.guide(r.player.racer,e):(e.offset=0,e.limit=1/0)}n.speed>2&&(this.input.gyro.settling=!1);let i=this.input.update(e,n);if(r.locked||this.pit.remaining>0?this.standStill(e,i.throttle):n.step(e,i),!this.attract){if(this.timing.setCategory(`${this.input.autopilotOn?`auto`:r.raceOn?`race`:`solo`}-${this.weather.state}`),this.timing.update(e,n),this.race.update(n,{weather:this.weather.state,livery:this.prefs.livery,autopilot:this.input.autopilotOn||r.raceOn}),this.finished.time>0){let{time:e,valid:t}=this.finished;this.finished.time=0,r.qualified(e,t,this.surface.condition)}this.input.autopilotOn&&r.phase===`racing`&&(r.assisted=!0),r.update(e,n,this.surface.condition),this.updatePit(e)}n.impact.strength>.8&&this.audio.impact(n.impact.strength),this.particles.advance(e),this.particles.emit(e,n),this.emitSpray(e),this.emitSmoke(e)}standStill(e,t){let{car:n}=this;Object.assign(n.prevPose,n.pose),n.u=n.w=n.yawRate=n.impact.strength=0,n.throttle=t,n.rpm+=(4200+t*6200-n.rpm)*(1-Math.exp(-e*7))}updatePit(e){let{car:t,weekend:n}=this,r=this.pit.remaining>0;this.pit.update(e,t,this.surface.condition,n.lapsLeft+1)?(n.phase===`racing`&&n.stops++,this.hud.announce(`${by[t.compound].label} tyres fitted: go`,2.5,`good`)):!r&&this.pit.remaining>0&&this.hud.announce(`Changing tyres`,this.pit.remaining,`info`),this.pit.choice===`auto`&&!n.active&&t.compound!==this.freeTyres()&&t.freshTyres(this.freeTyres())}emitSpray(e){let{wetness:t,dryLine:n}=this.surface.condition,r=t*(1-.8*n);if(!(r<.05||!this.weekend.raceOn))for(let t of this.weekend.field.cars){let n=this.spline.delta(this.car.projection.s,t.s);if(n<-25||n>130||t.v<12)continue;this.opponents?.locate(t,1,this.v1);let i=this.spline.sample(t.s,this.sprayFrame);this.particles.spray(e,this.v1.x-i.tx*1.9,this.v1.y,this.v1.z-i.tz*1.9,i.tx*t.v,i.tz*t.v,r)}}emitSmoke(e){if(this.weekend.raceOn)for(let t of this.weekend.field.cars){if(t.v<1||t.v>24||Math.abs(this.spline.delta(this.car.projection.s,t.s))>90)continue;this.opponents?.locate(t,1,this.v1);let n=this.spline.sample(t.s,this.sprayFrame);this.particles.launch(e,this.v1.x-n.tx*1.8,this.v1.y,this.v1.z-n.tz*1.8,n.tx*t.v,n.tz*t.v,this.surface.condition.wetness)}let{x:t,z:n}=this.car.pose,r=0;for(let i of this.scenery.flares)r===1||(i.at.x-t)**2+(i.at.z-n)**2>240**2||(r++,this.particles.flare(e,i.at.x,i.at.y,i.at.z,i.colour.r,i.colour.g,i.colour.b))}frameUpdate(e,t){let{car:n,weather:r,engine:i}=this;if(!this.rig||!this.articulation)return;let a=n.prevPose,o=n.pose;this.carPosition.set(H.lerp(a.x,o.x,t),H.lerp(a.y,o.y,t),H.lerp(a.z,o.z,t)),this.renderYaw=H.lerp(a.yaw,o.yaw,t),this.roadNormal.set(-H.lerp(a.gradX,o.gradX,t),1,-H.lerp(a.gradZ,o.gradZ,t)).normalize();let s=this.v1.set(Math.sin(this.renderYaw),0,Math.cos(this.renderYaw)),c=this.v2.crossVectors(this.roadNormal,s).normalize();s.crossVectors(c,this.roadNormal),this.basis.makeBasis(c,this.roadNormal,s),this.rig.root.quaternion.setFromRotationMatrix(this.basis),this.rig.root.position.copy(this.carPosition),this.articulation.update(e,n,t,r.wetTyres),this.rig.driver.visible=this.cameraId!==`cockpit`,document.body.classList.toggle(`tilt`,this.input.steerMode===`tilt`&&this.input.gyro.status===`active`),this.updateCamera(e),this.updateGhost(),this.tailLights.begin(),this.rig.root.updateMatrix(),this.tailLights.add(this.rig.root.matrix,this.rig.rainLight.value),this.opponents?.update(e,t,this.weekend.field,i.camera.position,r.wetTyres,this.tailLights),this.tailLights.end(r.rain,this.surface.condition.wetness),this.updateLighting(e);let l=this.surface.condition,u=this.track.asphaltUniforms;u.uWetness.value=l.wetness,u.uPuddles.value=l.puddles,u.uDryLine.value=l.dryLine,u.uRain.value=r.rain,u.uTime.value=(u.uTime.value+e)%1e3,u.uRush.value=this.rush*.85,this.track.setWetness(l.wetness),this.scenery.setWetness(l.wetness),this.scenery.setGloom(r.storm),this.scenery.animate(e,this.carPosition.x,this.carPosition.z,n.speed,r.gust),i.camera.updateMatrixWorld(),this.scenery.update(i.camera);let d=Math.sin(this.renderYaw),f=Math.cos(this.renderYaw);u.uCar.value.set(this.carPosition.x,this.carPosition.z,d,f),this.scenery.cones.update(e,this.carPosition.x,this.carPosition.z,d*n.u-f*n.w,f*n.u+d*n.w,this.renderYaw),e>0&&this.cameraVelocity.copy(i.camera.position).sub(this.lastCamera).divideScalar(e),this.lastCamera.copy(i.camera.position),this.cameraVelocity.lengthSq()>25600&&this.cameraVelocity.set(0,0,0),this.particleLight.copy(this.sky.horizon).multiplyScalar(1.08),this.particles.update(e,r.shower,r.gust,this.particleLight,this.sun,this.cameraVelocity.x,this.cameraVelocity.z);let p=this.cameraId===`cockpit`||this.cameraId===`tcam`,m=H.clamp(n.speed/85,0,1);if(this.post.updateVisor(e,r.rain*(p?1:.22),p?m:0,this.rush),this.attract||this.updateRaceInfo(e),this.updateSound(e),this.statsTimer-=e,(this.drawer.open||this.prefs.counter)&&this.statsTimer<=0){this.statsTimer=.5;let e=i.renderer.info.render,t=this.scenery.counts,r=this.scenery.visibleInstances(i.camera,this.track.instanced);if(this.hud.setCounter(i.fps,e.calls,r.drawn),!this.drawer.open)return;this.drawer.setLap(`Last ${C7(this.timing.lastLap)}, best ${C7(this.timing.bestLap)}
Sectors ${this.timing.sectors.map(e=>e>0?e.toFixed(3):`none`).join(`, `)}
Tyres ${n.wheels.map(e=>`${Math.round(e.tyreTemp)}°`).join(`, `)} (FL, FR, RL, RR)`),this.drawer.setStats(`${i.fps.toFixed(0)} fps, ${i.cpuMs.toFixed(1)} ms CPU, ${i.renderer.getPixelRatio().toFixed(2)}x resolution
${e.calls} draw calls, ${(e.triangles/1e3).toFixed(0)}k triangles, all passes
${r.drawn.toLocaleString(`en`)} of ${r.total.toLocaleString(`en`)} instances in ${r.batches} batches
Car mesh: ${this.rig.source}
${(t.pines??0)+(t.beeches??0)} trees, ${t.bushes} bushes, ${t.armco} barrier panels, ${t.tyreStacks} tyre stacks, ${t.spectators} spectators, ${t.lightMasts} light masts, ${t.cones} cones`)}}updateRaceInfo(e){let{weekend:t,hud:n,car:r}=this;if(this.board.update(e,t),n.update(e,r,this.timing,t.active?null:this.race.gap(r.projection.s)),this.resultsDelay>0&&(this.resultsDelay-=e)<=0&&this.showResults(),this.slowTimer-=e,this.slowTimer>0)return;this.slowTimer=.2;let i=t.player;if(!i){n.lapText=n.advice=``;return}if(t.phase===`qualifying`){let e=Math.ceil(t.time);n.lapText=e>0?`Qualifying ${Math.floor(e/60)}:${String(e%60).padStart(2,`0`)}`:`Last lap`,n.advice=``;return}n.lapText=`P${i.position}, lap ${Math.min(t.settings.laps,i.laps+1)}/${t.settings.laps}`,n.advice=t.phase===`racing`?S8.advice(r,this.surface.condition,t.lapsLeft):``;let{cars:a}=t.field;a.forEach((e,t)=>{this.opponents?.locate(e,1,this.v1),n.setField(t,a.length,this.v1.x,this.v1.z,l6[e.livery].coats.body.color)})}updateSound(e){if(this.attract||e===0)return;let{car:t,weather:n,weekend:r}=this,i=this.audio.scene;i.rpm=t.rpm,i.gear=t.gear,i.load=t.throttle;let a=r.locked||this.pit.remaining>0;i.limiter=t.throttle>.5&&(a?t.rpm>9800:t.inPitLane&&t.speed>79/3.6),i.speed=t.speed,i.slip=i.kerb=i.loose=0;for(let e of t.wheels)i.slip=Math.max(i.slip,Math.abs(e.slipAngle)/.3,Math.abs(e.slipRatio)*2),e.surface.id===C8.Kerb?i.kerb+=.25:(e.surface.id===C8.Grass||e.surface.id===C8.Gravel)&&(i.loose+=.25);if(i.wet=this.surface.condition.wetness,i.rain=n.shower,i.gust=n.gust,i.rivalDistance=1/0,r.raceOn)for(let e of r.field.cars){let n=this.spline.delta(t.projection.s,e.s),r=e.lat-t.projection.lat,a=Math.hypot(n,r);a>=i.rivalDistance||(i.rivalDistance=a,i.rivalSpeed=e.v,i.rivalClosing=(n>0?1:-1)*(t.speed-e.v),i.rivalSide=r/Math.max(3,a))}this.audio.update(e)}updateLighting(e){let{weather:t,sky:n,engine:r}=this;n.update(e,t)&&(r.scene.environment=n.environment);let i=H.clamp(t.storm*.8+Math.max(0,t.cover-.4)*.6,0,1);this.sun.intensity=H.lerp(3.5,.22,i),this.hemi.intensity=H.lerp(.42,.3,i),this.hemi.color.copy(n.horizon),r.renderer.toneMappingExposure=H.lerp(1.24,1,i),r.scene.environmentIntensity=H.lerp(.8,1,i),this.fog.color.copy(n.horizon),this.fog.density=t.fogAt(this.carPosition.x,this.carPosition.z);let a=this.sun.shadow,o=a.camera.right*2/a.mapSize.x,s=n.sunDirection,c=this.v1.set(Math.sin(this.renderYaw),0,Math.cos(this.renderYaw)).multiplyScalar(a.camera.right*.35).add(this.carPosition),l=this.v2.set(0,1,0).cross(s).normalize(),u=this.v3.crossVectors(s,l),d=c.dot(l),f=c.dot(u);c.addScaledVector(l,Math.round(d/o)*o-d).addScaledVector(u,Math.round(f/o)*o-f),this.sun.target.position.copy(c),this.sun.position.copy(c).addScaledVector(s,130),this.sun.target.updateMatrixWorld()}updateCamera(e){let t=this.engine.camera,{car:n,carPosition:r,renderYaw:i}=this,a=n.speed,o,s=this.cameraId===`chase`||this.cameraId===`tcam`||this.cameraId===`cockpit`;this.rush=s?H.smoothstep(a,14,96):0;let c=1-Math.exp(-e*5);if(this.surge+=(H.clamp(n.gLong,-4,2)-this.surge)*c,this.lean+=(H.clamp(n.gLat,-4,4)-this.lean)*c,t.up.set(0,1,0),this.cameraId===`chase`){this.chaseReady||(this.chaseYaw=i);let s=i-(a>6?Math.atan2(n.w,Math.max(n.u,1)):0)*.5-this.chaseYaw;s=Math.atan2(Math.sin(s),Math.cos(s)),this.chaseYaw+=s*(1-Math.exp(-e*7.5));let c=5.6-.3*this.rush+.2*this.surge*this.calm,l=Math.sin(this.chaseYaw),u=Math.cos(this.chaseYaw),d=n.frame;this.v1.set(r.x-l*c,0,r.z-u*c);let f=(this.v1.x-d.x)*-d.tz+(this.v1.z-d.z)*d.tx,p=Math.max(f-d.extentR+.9,0)-Math.max(-d.extentL+.9-f,0);this.v1.x+=d.tz*p,this.v1.z-=d.tx*p;let m=r.y-(n.pose.gradX*l+n.pose.gradZ*u)*c;this.v1.y=m+1.78-.4*this.rush,this.chaseReady||this.chasePosition.copy(this.v1),this.chasePosition.x=this.v1.x,this.chasePosition.z=this.v1.z,this.chasePosition.y+=(this.v1.y-this.chasePosition.y)*(1-Math.exp(-e*16)),this.chaseReady=!0,t.position.copy(this.chasePosition),this.v2.set(r.x+l*4.5,r.y+1.02+(n.pose.gradX*l+n.pose.gradZ*u)*4.5,r.z+u*4.5),t.lookAt(this.v2),o=52+26*this.rush+1.3*this.surge*this.calm}else if(this.cameraId===`tcam`||this.cameraId===`cockpit`){let e=this.cameraId===`cockpit`,n=this.rig.body;n.updateWorldMatrix(!0,!1),t.position.set(0,e?.79:1.16,e?.03:-.5).applyMatrix4(n.matrixWorld),this.v1.set(0,e?.66:.72,e?6:7).applyMatrix4(n.matrixWorld),t.up.set(0,1,0).applyQuaternion(n.getWorldQuaternion(this.quat)),t.lookAt(this.v1),o=(e?65:59)+15*this.rush+this.surge*this.calm}else if(this.cameraId===`trackside`){let e=u8.createFrame(),i=(Math.floor(n.projection.s/210)+.62)*210;this.spline.sample(i,e);let a=e.curvature>0?-1:1,s=a*((a>0?e.extentR:e.extentL)-1.4);t.position.set(e.x-e.tz*s,this.spline.heightAt(e,s)+3.1,e.z+e.tx*s),this.v1.copy(r),this.v1.y+=.5,t.lookAt(this.v1),o=H.clamp(2*Math.atan(5.2/t.position.distanceTo(r))*180/Math.PI,9,58)}else{this.orbitAngle+=e*.22;let a=n.frame;t.position.set(r.x+Math.sin(i+this.orbitAngle)*5.4,r.y+1.7,r.z+Math.cos(i+this.orbitAngle)*5.4);let s=this.spline.heightAt(a,(t.position.x-a.x)*-a.tz+(t.position.z-a.z)*a.tx);t.position.y=Math.max(t.position.y,s+.6),this.v1.copy(r),this.v1.y+=.45,t.lookAt(this.v1),o=46}s&&this.shakeCamera(e,t,a),Math.abs(t.fov-o)>.01&&(t.fov=o,t.updateProjectionMatrix()),t.updateMatrixWorld()}shakeCamera(e,t,n){this.shakeTime=(this.shakeTime+e)%1e3;let r=this.shakeTime,{kerb:i,loose:a}=this.audio.scene,o=(.0018*this.rush*this.rush+.005*Math.min(1,i+a)*Math.min(1,n/40))*this.calm;t.rotateX(o*(Math.sin(r*61)+.7*Math.sin(r*97.3+1.3))),t.rotateY(o*.6*(Math.sin(r*53.7+.4)+.6*Math.sin(r*83.1))),t.rotateZ(o*.8*Math.sin(r*47.9+2.1)-.0075*this.lean*this.calm)}render(e){let{renderer:t,scene:n,camera:r}=this.engine;this.rig&&this.probe.update(t,n,this.carPosition,n.environmentIntensity,[this.rig.root,this.particles.group,...this.ghostCar?[this.ghostCar.root]:[]]),this.reflection.render(t,n,r,this.carPosition,this.roadNormal,this.track.road),this.post.render(e)}static loadPrefs(e){let t=window.matchMedia(`(pointer: coarse)`).matches,n={quality:window.matchMedia(`(pointer: coarse)`).matches||navigator.hardwareConcurrency<=4?`mobile`:`balanced`,livery:`nordicSlate`,steer:`tilt`,sensitivity:1,steeringHelp:t?`low`:`off`,brakeHelp:t?`high`:`off`,assists:!0,counter:!0,driver:``,sound:!0,volume:pb.master,race:{laps:5,qualifying:!0,weather:`dry`,level:`relaxed`}};try{let e=JSON.parse(localStorage.getItem(CE)??`{}`);e.quality&&e.quality in oS&&(n.quality=e.quality);let t=e.livery;f6(t)?n.livery=t:typeof t==`number`&&t>0&&(n.livery=u6[t+3]??n.livery),e.steer===`touch`&&(n.steer=`touch`),typeof e.dynamicReflections==`boolean`&&(n.dynamicReflections=e.dynamicReflections),typeof e.driver==`string`&&(n.driver=e.driver),e.sound===!1&&(n.sound=!1),typeof e.volume==`number`&&(n.volume=H.clamp(e.volume,0,1));let r=e.race;r&&f7.includes(r.laps)&&r.level in E5&&(r.weather in e9||r.weather===`changeable`)&&(n.race={laps:r.laps,level:r.level,weather:r.weather,qualifying:r.qualifying}),e.counter===!1&&(n.counter=!1),h5(e.steeringHelp)&&(n.steeringHelp=e.steeringHelp),h5(e.brakeHelp)&&(n.brakeHelp=e.brakeHelp),e.assists===!1&&(n.assists=!1),typeof e.sensitivity==`number`&&(n.sensitivity=H.clamp(e.sensitivity,.4,2.2))}catch{}let r=e.get(`quality`);r!==null&&r in oS&&(n.quality=r);let i=e.get(`livery`);return n.livery=f6(i)?i:u6[Number(i)-1]??n.livery,n}savePrefs(){try{localStorage.setItem(CE,JSON.stringify(this.prefs))}catch{}}},eD=document.getElementById(`app`);try{await new EE(eD).start()}catch(e){console.error(e);let t=document.createElement(`p`);t.style.cssText=`padding:32px;font-size:18px;max-width:60ch;line-height:1.5`,t.textContent=`The game could not start: ${e instanceof Error?e.message:String(e)}. It needs WebGL 2; check that hardware acceleration is on in your browser.`,eD.replaceChildren(t)}