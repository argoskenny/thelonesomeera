const P=`
  attribute vec2 position;
  varying vec2 screenPosition;
  void main() {
    screenPosition = position;
    gl_Position = vec4(position, 0.0, 1.0);
  }`,A=`
  precision highp float;
  varying vec2 screenPosition;
  uniform vec2 viewport;
  uniform vec2 angles;
  uniform sampler2D photo;
  const float PI = 3.14159265359;
  void main() {
    float sy = sin(angles.x), cy = cos(angles.x);
    float sp = sin(angles.y), cp = cos(angles.y);
    vec3 forward = vec3(sy * cp, sp, cy * cp);
    vec3 right = vec3(cy, 0.0, -sy);
    vec3 up = vec3(-sy * sp, cp, -cy * sp);
    vec3 ray = normalize(forward + 0.69 * (right * screenPosition.x * viewport.x / viewport.y + up * screenPosition.y));
    vec2 uv = vec2(0.5 + atan(ray.x, ray.z) / (2.0 * PI), 0.5 + asin(clamp(ray.y, -1.0, 1.0)) / PI);
    gl_FragColor = texture2D(photo, uv);
  }`;function R(r){const e=r.getContext("webgl",{alpha:!1,antialias:!1,depth:!1,powerPreference:"low-power"});if(!e)return null;const i=e.createProgram();for(const[c,a]of[[e.VERTEX_SHADER,P],[e.FRAGMENT_SHADER,A]]){const s=e.createShader(c);e.shaderSource(s,a),e.compileShader(s),e.attachShader(i,s),e.deleteShader(s)}if(e.linkProgram(i),!e.getProgramParameter(i,e.LINK_STATUS))return e.deleteProgram(i),null;e.useProgram(i);const d=e.createBuffer();e.bindBuffer(e.ARRAY_BUFFER,d),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);const u=e.getAttribLocation(i,"position");e.enableVertexAttribArray(u),e.vertexAttribPointer(u,2,e.FLOAT,!1,0,0);const g=e.getUniformLocation(i,"viewport"),f=e.getUniformLocation(i,"angles");let l;return{clear(){l&&e.deleteTexture(l),l=null},upload(c){return this.clear(),l=e.createTexture(),e.bindTexture(e.TEXTURE_2D,l),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!0),e.texImage2D(e.TEXTURE_2D,0,e.RGB,e.RGB,e.UNSIGNED_BYTE,c),e.getError()===e.NO_ERROR},draw(c,a){e.viewport(0,0,r.width,r.height),e.uniform2f(g,r.width,r.height),e.uniform2f(f,c,a),e.drawArrays(e.TRIANGLES,0,3)}}}function v(r){const e=document.createElement("canvas");e.setAttribute("aria-hidden","true"),r.append(e),r.tabIndex=0;let i,d=!1,u=!1,g=0,f=0,l=0,c=0,a=null,s=null;const h=Math.PI;function y(){if(f=0,!d||!s)return;const{width:t,height:o}=r.getBoundingClientRect();if(!(!t||!o))if(e.hidden=!u,e.style.display=u?"block":"none",u){const n=Math.min(window.devicePixelRatio||1,1.6),p=Math.round(t*n),m=Math.round(o*n);e.width!==p&&(e.width=p),e.height!==m&&(e.height=m),i.draw(l,c)}else{const n=Math.max(o*2.15,t/2),p=n*s.naturalWidth/s.naturalHeight,m=(t-p)*.5-l*p/(2*h),T=Math.min(0,Math.max(o-n,(o-n)*.5+c*n/h));r.style.backgroundSize=p+"px "+n+"px",r.style.backgroundPosition=m+"px "+T+"px"}}function w(){d&&!f&&(f=requestAnimationFrame(y))}function x(t,o){l=((l+t)%(h*2)+h*2)%(h*2),c=Math.min(h*.47,Math.max(-h*.47,c+o)),w()}function E(){u=!!i?.upload(s),r.style.backgroundImage=u?"":"url("+JSON.stringify(s.src)+")",r.style.backgroundRepeat="repeat-x",y()}return new ResizeObserver(w).observe(r),e.addEventListener("webglcontextlost",t=>{t.preventDefault(),i=null,s&&E()}),e.addEventListener("webglcontextrestored",()=>{i=R(e),s&&E()}),r.addEventListener("pointerdown",t=>{!d||a||t.button!==0||(r.focus({preventScroll:!0}),r.setPointerCapture(t.pointerId),a={id:t.pointerId,x:t.clientX,y:t.clientY})}),r.addEventListener("pointermove",t=>{if(a?.id!==t.pointerId)return;const o=1.45/Math.max(280,r.clientHeight);x((a.x-t.clientX)*o,(t.clientY-a.y)*o),a.x=t.clientX,a.y=t.clientY}),r.addEventListener("lostpointercapture",()=>{a=null}),window.addEventListener("keydown",t=>{if(!d||document.querySelector("dialog[open]")||t.altKey||t.ctrlKey||t.metaKey)return;const o=t.shiftKey?.13:.055,n={ArrowLeft:[-o,0],ArrowRight:[o,0],ArrowUp:[0,o],ArrowDown:[0,-o]}[t.key];n&&(t.preventDefault(),x(...n))}),{async show(t){const o=++g;d=!0,r.hidden=!1;const n=new Image;n.decoding="async",n.src=t;try{await n.decode()}catch(p){if(o===g)throw p;return}o===g&&(i===void 0&&(i=R(e)),s=n,l=0,c=0,E())},hide(){++g,d=!1,a&&r.hasPointerCapture(a.id)&&r.releasePointerCapture(a.id),a=null,cancelAnimationFrame(f),f=0,i?.clear(),s=null,r.style.backgroundImage="",r.hidden=!0}}}export{v as createPanorama};
