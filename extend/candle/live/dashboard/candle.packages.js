"use strict";
window.candlePackageFactory = function(Module) {
 const imports = Object.create(null);
 const instance = () => Module.cwInstance();
 const decoder = new TextDecoder("utf-8",{ignoreBOM:true}), encoder = new TextEncoder();
 function read(ref) {
   if(!ref) return "";
   const w=instance(), addr=w.candle_string_bytes(ref), n=Number(w.candle_string_length(ref));
   const heap=Module.cwHeap();
   return decoder.decode(heap.buffer instanceof ArrayBuffer ? heap.subarray(addr,addr+n) : heap.slice(addr,addr+n));
 }
 // Paint, measurement and accessibility must use the same localized label.
 const readLabel = Module.candleLabel ? ref => Module.candleLabel(read(ref)) : read;
 function write(str) {
   const w=instance(), bytes=encoder.encode(str ?? ""), addr=w.candle_string_alloc(bytes.length);
   if(!addr) throw new RangeError("Package string allocation failed");
   Module.cwHeap().set(bytes,addr);
   const ref=w.candle_string_adopt(addr,bytes.length);
   w.candle_string_drop(ref);
   return ref;
 }
{
const host=(
// candle-web: grandeur_
function(Module, instance) {
    "use strict";
    // App.tick remains the single owner of the widget tree, event routing
    // and layout. The browser supplies a retained surface and per-frame input.
    const canvas = document.createElement("canvas"), input = document.createElement("textarea");
    const a11y = document.createElement("div");
    const state = {frame:0, draw:0, time:0, w:1,h:1,dpr:1, x:-1,y:-1,down:false,
        click:false,dbl:false,wheel:0,keys:[],text:"",preedit:"",clipboard:"",roles:[],frames:0};
    let ctx = canvas.getContext("2d"), exporting = null, clips = 0, lastClick = -1000;
    const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
    const cleanup=[];
    let observer;
    const roles=["","button","checkbox","switch","textbox","textbox","slider","tab","link","img","heading","text","menuitem","dialog"];
    function schedule() {
        if (state.frame && !state.draw) state.draw=requestAnimationFrame(draw);
        return 1;
    }
    function resize() {
        const box=canvas.getBoundingClientRect(), dpr=window.devicePixelRatio||1;
        const w=Math.max(1,box.width), h=Math.max(1,box.height);
        if (state.w!==w || state.h!==h || state.dpr!==dpr) {
            state.w=w; state.h=h; state.dpr=dpr;
            canvas.width=Math.ceil(w*dpr);canvas.height=Math.ceil(h*dpr);
            schedule();
        }
    }
    function flushA11y() {
        const items=state.roles;
        for (let i=0;i<items.length;i++) {
            const s=items[i];
            let node=a11y.children[i];
            if (!node) {
                node=a11y.appendChild(document.createElement("div"));
                node.addEventListener("click",()=>{
                    const item=state.roles[i];
                    if (!item || item.disabled) return;
                    state.x=item.x+item.w/2;state.y=item.y+item.h/2;state.click=true;
                    schedule();
                });
            }
            if (node.getAttribute("role")!==roles[s.role]) node.setAttribute("role",roles[s.role]||"group");
            if (node.getAttribute("aria-label")!==s.label) node.setAttribute("aria-label",s.label);
            if(node.getAttribute("aria-disabled")!==String(!!s.disabled))
                node.setAttribute("aria-disabled",String(!!s.disabled));
            if(node.dataset.id!==String(s.id))node.dataset.id=s.id;
            const box="position:absolute;left:"+s.x+"px;top:"+s.y+"px;width:"+s.w+"px;height:"+s.h+"px";
            if(node.grandeurBox!==box){node.style.cssText=box;node.grandeurBox=box;}
        }
        while(a11y.children.length>items.length) a11y.lastChild.remove();
    }
    function draw(time) {
        state.draw=0;
        if(!state.frame)return;
        resize();
        state.time=time;state.frames++;
        canvas.style.cursor="default";
        ctx.save();ctx.setTransform(state.dpr,0,0,state.dpr,0,0);
        ctx.clearRect(0,0,state.w,state.h);
        try {
            instance().cweb_dispatch(state.frame,1,0,0);
            flushA11y();
        } finally {
            flushLines();
            while(clips>0){ctx.restore();clips--;}
            ctx.restore();
            state.click=false;state.dbl=false;state.wheel=0;state.text="";state.keys.length=0;
        }
    }
    const modifiers=e=>Number(e.ctrlKey||e.metaKey)+2*Number(e.shiftKey)+4*Number(e.altKey);
    function position(e) {
        const r=canvas.getBoundingClientRect();
        state.x=e.clientX-r.left;state.y=e.clientY-r.top;
    }
    function listen() {
        const lifetime=new AbortController();
        cleanup.push(()=>lifetime.abort());
        const options={signal:lifetime.signal};
        canvas.addEventListener("pointerdown",e=>{
            if(e.button || !e.isPrimary)return;
            // Suppress the compatibility mouse-down that would move focus
            // from the IME textarea to the document after a pointer press.
            e.preventDefault();
            position(e);state.down=true;state.click=true;
            const t=performance.now();
            state.dbl=t-lastClick<400 && Math.hypot(state.x-state.lastX,state.y-state.lastY)<6;
            state.lastX=state.x;state.lastY=state.y;lastClick=t;
            canvas.setPointerCapture(e.pointerId);input.focus({preventScroll:true});schedule();
        },options);
        canvas.addEventListener("pointermove",e=>{if(e.isPrimary){position(e);schedule();}},options);
        canvas.addEventListener("pointerup",e=>{if(e.isPrimary){position(e);state.down=false;schedule();}},options);
        canvas.addEventListener("pointerleave",()=>{if(!state.down){state.x=state.y=-1;schedule();}},options);
        const cancel=()=>{state.down=state.click=false;state.x=state.y=-1;schedule();};
        canvas.addEventListener("pointercancel",cancel,options);window.addEventListener("blur",cancel,options);
        canvas.addEventListener("wheel",e=>{
            position(e);state.wheel-=e.deltaY*(e.deltaMode===1?1:e.deltaMode===2?state.h/40:1/40);
            e.preventDefault();schedule();
        },{passive:false,...options});
        input.addEventListener("keydown",e=>{
            if(e.isComposing || e.key==="Process" || e.keyCode===229)return;
            const m=modifiers(e);
            if((m&1) && e.key.toLowerCase()==="v")return;
            if(e.key==="Tab" || e.key==="Enter" || e.key==="Backspace" || e.key==="Delete" ||
               e.key.startsWith("Arrow") || ((m&1) && "axc".includes(e.key.toLowerCase())))e.preventDefault();
            state.keys.push([e.key,m]);schedule();
        },options);
        input.addEventListener("compositionupdate",e=>{state.preedit=e.data;schedule();},options);
        input.addEventListener("compositionend",e=>{
            state.text+=e.data||"";state.preedit="";input.value="";schedule();
        },options);
        input.addEventListener("input",e=>{
            if(e.isComposing)return;
            state.text+=input.value;input.value="";schedule();
        },options);
        input.addEventListener("paste",e=>{
            e.preventDefault();state.clipboard=e.clipboardData.getData("text/plain");
            state.keys.push(["v",1]);schedule();
        },options);
        window.addEventListener("resize",resize,options);
        document.fonts?.addEventListener("loadingdone",()=>{widths.clear();metrics.clear();schedule();},options);
        observer=new ResizeObserver(resize);observer.observe(canvas);
    }
    function run(frame) {
        if(state.frame)throw new Error("Grandeur already running");
        if(document.title==="Candle")document.title="Grandeur";
        state.opened=true;state.frame=frame;instance().candle_host_pin(frame);
        canvas.id="grandeur";canvas.setAttribute("aria-label",document.title);
        canvas.style.cssText="display:block;position:fixed;inset:0;width:100%;height:100%;touch-action:none;user-select:none";
        input.setAttribute("aria-label","Grandeur text input");
        input.style.cssText="position:fixed;opacity:0;width:1px;height:1px;pointer-events:none;padding:0;border:0";
        a11y.id="grandeur-semantics";
        a11y.style.cssText="pointer-events:none;opacity:0;position:fixed;inset:0;overflow:hidden";
        document.body.append(canvas,input,a11y);
        const oldMargin=document.body.style.margin, oldOverflow=document.body.style.overflow;
        cleanup.push(()=>{document.body.style.margin=oldMargin;document.body.style.overflow=oldOverflow;});
        document.body.style.margin="0";
        document.body.style.overflow="hidden";
        listen();resize();if(window.origin!=="null") input.focus({preventScroll:true});schedule();
    }
    function quit(){
        if(state.draw)cancelAnimationFrame(state.draw);
        if(state.frame)instance().candle_host_release(state.frame);
        state.frame=state.draw=0;state.opened=false;
        observer?.disconnect();
        for(const dispose of cleanup.splice(0))dispose();
        canvas.remove();input.remove();a11y.remove();
    }
    const colors=new Map(), widths=new Map(), fonts=new Map(), metrics=new Map();
    function cache(map,key,value,limit=2048){
        if(map.size>=limit)map.clear();
        map.set(key,value);return value;
    }
    function css(c){
        c=c>>>0;
        return colors.get(c) || cache(colors,c,"#"+(((c<<8)|(c>>>24))>>>0).toString(16).padStart(8,"0"));
    }
    const byte=x=>clamp(Math.round(x),0,255);
    const pack=(a,r,g,b)=>((byte(a)<<24)|(byte(r)<<16)|(byte(g)<<8)|byte(b))>>>0;
    function mix(a,b,t){
        t=clamp(t,0,1);
        const at=i=>((a>>>i)&255)*(1-t)+((b>>>i)&255)*t;
        return pack(at(24),at(16),at(8),at(0));
    }
    function rect(x,y,w,h,r){
        ctx.beginPath();
        if(w<=0||h<=0)return;
        if(r>0)ctx.roundRect(x,y,w,h,Math.min(w/2,h/2,r));
        else ctx.rect(x,y,w,h);
    }
    function push(){ctx.save();clips++;}
    function pop(){if(clips){ctx.restore();clips--;}}
    // Join the opaque segments emitted for a continuous curve. A line with
    // different paint, a disconnected endpoint, or a new mark ends the path.
    let strokePending=false, penX, penY, penWidth, penColor;
    function flushLines() {
        if(strokePending){ctx.stroke();strokePending=false;}
    }
    function line(a,b,c,d,width,color) {
        if(width<=0)return;
        if(!strokePending || width!==penWidth || color!==penColor || a!==penX || b!==penY) {
            flushLines();
            ctx.strokeStyle=css(color);ctx.lineWidth=width;ctx.lineCap="round";ctx.lineJoin="round";
            ctx.beginPath();ctx.moveTo(a,b);
            penWidth=width;penColor=color;
        }
        ctx.lineTo(c,d);penX=c;penY=d;strokePending=true;
        if((color>>>24)!==255)flushLines();
    }
    function font(size,bold,family){
        const key=size+"-"+bold+"-"+family;
        if(!fonts.has(key)){
            const latin=["Segoe UI","Consolas","Cambria Math","Times New Roman","Arial","Georgia","Microsoft YaHei","Times New Roman"][family&15]||"Segoe UI";
            const cjk=["Microsoft YaHei","SimSun","KaiTi","SimHei"][(family>>4)&3];
            const face='"'+latin+'", "'+cjk+'", '+(family===1?"monospace":"sans-serif");
            cache(fonts,key,((family&15)===7?"italic ":"")+(bold?"bold ":"")+Math.max(1,size)+"px "+face,128);
        }
        return fonts.get(key);
    }
    function measure(text,size,bold=0,family=0) {
        const f=font(size,bold,family),key=f+"\n"+text;
        const known=widths.get(key);
        if(known!==undefined)return known;
        ctx.font=f;
        const w=ctx.measureText(text).width;
        if(text.length<256)cache(widths,key,w,4096);
        return w;
    }
    // A stable alphabetic baseline across Latin, CJK and symbol runs.
    function vertical(size,bold,family) {
        const f=font(size,bold,family);
        let m=metrics.get(f);
        if(!m){
            ctx.font=f;const t=ctx.measureText("Hg");
            const a=t.fontBoundingBoxAscent||size*.9,d=t.fontBoundingBoxDescent||size*.22;
            m=cache(metrics,f,[a,d,(size*1.45+a-d)/2],256);
        }
        return m;
    }
    function label(text,x,y,size,bold,color,family,baseline=false) {
        ctx.font=font(size,bold,family);
        ctx.textBaseline="alphabetic";
        if(!baseline)y+=vertical(size,bold,family)[2];
        ctx.fillStyle=css(color);
        ctx.fillText(text,x,y);
        return measure(text,size,bold,family);
    }
    const segments=typeof Intl.Segmenter==="function"?new Intl.Segmenter(undefined,{granularity:"grapheme"}):null;
    function stops(s) {
        const arr=[0];
        for(const x of (segments?segments.segment(s):s))arr.push(arr.at(-1)+Array.from(x.segment||x).length);
        return arr;
    }
    function caretX(t,i,size,bold) {return measure(Array.from(t).slice(0,i).join(""),size,bold);}
    const tweens=new Map();
    function sample(t){
        const u=clamp((state.time-t.start)/t.ms,0,1);
        const v=t.curve===0?u:t.curve===2?(u<0.5?4*u*u*u:1-4*(1-u)**3):1-(1-u)**3;
        return t.from+(t.to-t.from)*v;
    }
    function drive(id,channel,goal,start,ms,curve){
        const key=id+":"+channel;
        const old=tweens.get(key);
        if(ms<=0){tweens.delete(key);return goal;}
        if(!old && goal===start)return goal;
        if(!old || old.to!==goal){
            tweens.set(key,{from:old?sample(old):start,to:goal,start:state.time,ms,curve});
        }
        const v=tweens.get(key);
        v.seen=state.frames;
        if(state.time<v.start+v.ms)schedule();
        return sample(v);
    }
    const textures=new Map(), ids=new Map();
    let nextImage=1;
    function imageLoad(path){
        if(!path)return 0;
        if(ids.has(path)){const id=ids.get(path);textures.get(id).refs++;return id;}
        const image=new Image(),id=nextImage++;
        const entry={image,path,refs:1};textures.set(id,entry);ids.set(path,id);
        image.onload=schedule;image.onerror=schedule;
        image.src=path.replaceAll("\\","/");return id;
    }
    function imageRelease(id){
        const rec=textures.get(id);
        if(rec && --rec.refs<=0){ids.delete(rec.path);rec.image.close?.();textures.delete(id);}
    }
    function imageRect(id,sx,sy,sw,sh,x,y,w,h,r,tint){
        const image=textures.get(id)?.image;
        if(!image || (image instanceof Image && (!image.naturalWidth||!image.complete)) || w<=0||h<=0)return;
        ctx.save();if(r>0){rect(x,y,w,h,r);ctx.clip();}
        ctx.globalAlpha=(tint>>>24)/255;
        if(sw>0&&sh>0)ctx.drawImage(image,sx,sy,sw,sh,x,y,w,h);
        else ctx.drawImage(image,x,y,w,h);
        ctx.restore();
    }
    const imageSize=(im,x)=>im?(x?im.naturalWidth||im.displayWidth||im.width:im.naturalHeight||im.displayHeight||im.height)||0:0;
    const host={
        run,quit,request_redraw:schedule,window_request_redraw:schedule,
        width:()=>state.w,height:()=>state.h,scale:()=>state.dpr,
        now:()=>state.time,clock_ms:()=>performance.now(),
        window_id:()=>1,window_count:()=>1,focused_window:()=>document.hasFocus()?1:0,
        take_closed_window:()=>0,open_window(title){
            if(state.opened)return 0;
            state.opened=true;document.title=title;return 1;
        },
        set_title(id,title){document.title=title;},window_title:()=>document.title,
        window_width:()=>state.w,window_height:()=>state.h,window_x:()=>0,window_y:()=>0,
        monitor_width:()=>screen.width,monitor_height:()=>screen.height,
        window_is_minimized:()=>+document.hidden,window_is_maximized:()=>+!!document.fullscreenElement,
        window_size:()=>Math.round(state.w)*4294967296+Math.round(state.h),
        window_position:()=>0,window_monitor:()=>0,monitor_size:()=>screen.width*4294967296+screen.height,
        // The embedding page owns geometry. Desktop-only calls return unavailable.
        hwnd:()=>0,window_set_min_size:()=>0,window_set_max_size:()=>0,window_set_resizable:()=>0,
        window_set_size(){resize();},window_center(){},window_maximize(){},window_minimize(){},
        window_always_on_top(){},window_borderless(){},window_backdrop(){},window_dark_titlebar(){},
        window_corner(){},window_extend_frame(){},background_transparent(on){document.body.style.background=on?"transparent":"";},
        window_opacity(id,a){canvas.style.opacity=clamp(a,0,1);},show_window(id,on){canvas.style.visibility=on?"visible":"hidden";},
        window_set_icon(id,path){
            const icon=document.querySelector("link[rel=icon]")||document.createElement("link");
            icon.rel="icon";icon.href=path;document.head.append(icon);return 1;
        },
        tray_add:()=>0,tray_menu_add(){},tray_menu_separator(){},tray_set_tooltip(){},
        tray_set_visible(){},tray_remove(){},tray_event:()=>"",set_close_to_tray(){},
        gpu_count:()=>0,gpu_name:()=>"",gpu_is_discrete:()=>0,select_gpu(){},active_gpu:()=>"Browser",
        file_open:()=>"",
        window_fullscreen(id,on){(on?canvas.requestFullscreen?.():document.exitFullscreen?.())?.catch(()=>{});},
        close_window:quit,window_focus(){input.focus({preventScroll:true});},
        mouse_x:()=>state.x,mouse_y:()=>state.y,mouse_down:()=>+state.down,mouse_clicked:()=>+state.click,
        mouse_double_click:()=>+state.dbl,wheel:()=>state.wheel,
        key_count:()=>state.keys.length,key_at:i=>state.keys[i]?.[0]||"",
        key_mods:()=>state.keys.at(-1)?.[1]||0,key_mods_at:i=>state.keys[i]?.[1]||0,
        typed:()=>state.text,preedit:()=>state.preedit,preedit_cursor:()=>Array.from(state.preedit).length,
        set_ime_rect(x,y,w,h){input.style.left=x+"px";input.style.top=(y+h)+"px";},
        open_url(s){
            if(/[\s\x00-\x1f\x7f"\\<>]/.test(s))return 0;
            const mail=/^mailto:[^/?]+@[^/?]+/i.test(s);
            if(mail ? /%0[ad]/i.test(s) : !/^https?:\/\/[^/?#]/i.test(s))return 0;
            try{
                const u=new URL(s);
                if(u.username || u.password || (!mail && !u.hostname))return 0;
                window.open(u.href,"_blank","noopener,noreferrer");
                return 1;
            }catch{return 0;}
        },
        clipboard_get:()=>state.clipboard,
        clipboard_set(s){state.clipboard=s;navigator.clipboard?.writeText(s).catch(()=>{});},
        cursor(name){canvas.style.cursor=name==="hand"?"pointer":name;},
        background(c){ctx.fillStyle=css(c);ctx.fillRect(0,0,state.w,state.h);},
        clear_background(){ctx.clearRect(0,0,state.w,state.h);},
        clear_commands(){ctx.clearRect(0,0,state.w,state.h);},
        clip_push(x,y,w,h){push();rect(x,y,w,h,0);ctx.clip();},clip_pop:pop,
        xform_push(x,y,angle,scale){push();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(scale,scale);ctx.translate(-x,-y);},xform_pop:pop,
        fill(x,y,w,h,r,c){
            if(w<=0||h<=0)return;
            ctx.fillStyle=css(c);
            if(!r)ctx.fillRect(x,y,w,h);
            else {rect(x,y,w,h,r);ctx.fill();}
        },
        stroke(x,y,w,h,r,width,c){
            if(width<=0)return;
            rect(x,y,w,h,r);ctx.strokeStyle=css(c);ctx.lineWidth=width;ctx.stroke();
        },
        shadow(x,y,w,h,r,softness,c){
            // Canvas already multiplies the shadow by the source alpha.
            ctx.save();ctx.shadowBlur=softness*state.dpr;ctx.shadowOffsetY=softness*0.16*state.dpr;
            ctx.shadowColor=css(c|0xff000000);ctx.fillStyle=css(c);
            rect(x,y,w,h,r);ctx.fill();ctx.restore();
        },
        line,measure,text:label,text_baseline:(...args)=>label(...args,true),
        text_ascent:(size,b,f)=>vertical(size,b,f)[0],
        text_descent:(size,b,f)=>vertical(size,b,f)[1],
        fits_line:(s,size,w)=>+(!/[\r\n\t]/.test(s)&&measure(s,size)<=w),
        caret_x:caretX,
        caret_index(t,x,size,bold){
            const a=stops(t);let lo=0,hi=a.length-1;
            while(lo<hi){const m=(lo+hi)>>1;
                if(x<(caretX(t,a[m],size,bold)+caretX(t,a[m+1],size,bold))/2)hi=m;else lo=m+1;}
            return a[lo];
        },
        caret_step(t,i,dir){const a=stops(t);return dir>0?(a.find(x=>x>i)??a.at(-1)):(a.reverse().find(x=>x<i)??0);},
        color_mix:mix,color_pack:pack,color_alpha:(c,f)=>((byte((c>>>24)*f)<<24)|(c&0xffffff))>>>0,
        anim_begin(t){state.time=t;for(const [k,v] of tweens)if(state.frames-v.seen>2)tweens.delete(k);},
        anim_now:()=>state.time,anim_drive:drive,
        anim_animating(id,ch){const t=tweens.get(id+":"+ch);return +(!!t&&state.time<t.start+t.ms);},
        anim_active(){for(const t of tweens.values())if(state.time<t.start+t.ms)return 1;return 0;},
        anim_forget(id){for(const k of tweens.keys())if(k.startsWith(id+":"))tweens.delete(k);},
        gc_stat:n=>n===0?Number(instance().candle_host_live()):Module.cwHeap().byteLength,
        gc_collect:()=>Number(instance().candle_host_collect()),gc_tick:()=>0,
        image_load:imageLoad,image_load_scaled:imageLoad,image_release:imageRelease,
        image_width:id=>imageSize(textures.get(id)?.image,true),image_height:id=>imageSize(textures.get(id)?.image,false),
        image_retain(id){const v=textures.get(id);if(v)v.refs++;},image_refs:id=>textures.get(id)?.refs||0,
        image_rect:imageRect,image:(id,...args)=>imageRect(id,0,0,0,0,...args),
        path_begin(){ctx.beginPath();},path_point(x,y){ctx.lineTo(x,y);},
        path_fill(c){ctx.closePath();ctx.fillStyle=css(c);ctx.fill("evenodd");},
        file_save:()=>window.prompt("Download PNG","chart.png")||"",
        message_box:(text,title,kind)=>kind?+window.confirm(text):(window.alert(text),1),
        a11y_reset(){state.roles.length=0;},
        a11y_add(id,role,label,x,y,w,h,focused,disabled){state.roles.push({id,role,label,x,y,w,h,focused,disabled});},
        a11y_count:()=>state.roles.length,a11y_label:i=>state.roles[i]?.label||"",
        a11y_number(i,n){const item=state.roles[i];return item?Object.values(item)[[0,1,3,4,5,6,7,8][n]]||0:0;}
    };
    // Screen-space triangles from the chart engine. WebGL2 handles depth,
    // colour interpolation and antialiasing. No second full-page framebuffer.
    let layer=null, gl=null, program=null, vb=null, vertices=[], count=0, layerW=0, layerH=0;
    function initDepth(){
        if(layer)return !!gl;
        layer=document.createElement("canvas");
        gl=layer.getContext("webgl2",{alpha:true,antialias:true,premultipliedAlpha:false});
        if(!gl)return false;
        program=gl.createProgram();
        for(const [type,body] of [[gl.VERTEX_SHADER,`#version 300 es
            layout(location=0) in vec3 position;
            layout(location=1) in vec4 color;
            out vec4 tint;
            void main(){gl_Position=vec4(position,1.);tint=color;}`],
            [gl.FRAGMENT_SHADER,`#version 300 es
            precision highp float;
            in vec4 tint;
            out vec4 result;
            void main(){result=tint;}`]]){
            const shader=gl.createShader(type);
            gl.shaderSource(shader,body);gl.compileShader(shader);
            gl.attachShader(program,shader);gl.deleteShader(shader);
        }
        gl.linkProgram(program);
        if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl=null;return false;}
        gl.useProgram(program);
        vb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vb);
        gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(1,4,gl.FLOAT,false,28,12);gl.enableVertexAttribArray(1);
        gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
        vertices=new Float32Array(7*2048);
        return true;
    }
    function beginSurface(w,h){
        layerW=w;layerH=h;count=0;
        return Number(w>0&&h>0&&initDepth()&&!gl.isContextLost());
    }
    function vertex(x,y,z,c){
        if(count+7>vertices.length){
            const v=new Float32Array(vertices.length*2);v.set(vertices);vertices=v;
        }
        vertices[count++]=2*x/layerW-1;vertices[count++]=1-2*y/layerH;vertices[count++]=z;
        vertices[count++]=((c>>>16)&255)/255;vertices[count++]=((c>>>8)&255)/255;
        vertices[count++]=(c&255)/255;vertices[count++]=(c>>>24)/255;
    }
    function endSurface(x,y) {
        if(!count)return;
        const w=Math.ceil(layerW*state.dpr),h=Math.ceil(layerH*state.dpr);
        if(layer.width!==w)layer.width=w;
        if(layer.height!==h)layer.height=h;
        let max=1e-6;
        for(let i=2;i<count;i+=7)max=Math.max(max,Math.abs(vertices[i]));
        for(let i=2;i<count;i+=7)vertices[i]/=-max;
        gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        gl.bufferData(gl.ARRAY_BUFFER,vertices.subarray(0,count),gl.STREAM_DRAW);
        gl.drawArrays(gl.TRIANGLES,0,Math.floor(count/7));ctx.drawImage(layer,x,y,layerW,layerH);
        count=0;
    }

    Object.assign(host,{surface_begin:beginSurface,surface_vertex:vertex,surface_end:endSurface});






    for(const key of ["fill","stroke","shadow","clip_push","clip_pop","xform_push","xform_pop","text",
        "text_baseline","image","image_rect","clear_commands","clear_background","background","path_begin",
        "surface_end","scene3d","scene3d_transparent","png_begin","png_end","quit"]){
        const call=host[key];
        if(call)host[key]=(...args)=>{flushLines();return call(...args);};
    }
    return host;
}

)(Module,instance);
imports.grandeur_background=(p0)=>host.background(Number(p0));
imports.grandeur_clip_push=(p0,p1,p2,p3)=>host.clip_push(p0,p1,p2,p3);
imports.grandeur_clip_pop=()=>host.clip_pop();
imports.grandeur_cursor=(p0)=>host.cursor(read(p0));
imports.grandeur_fill=(p0,p1,p2,p3,p4,p5)=>host.fill(p0,p1,p2,p3,p4,Number(p5));
imports.grandeur_stroke=(p0,p1,p2,p3,p4,p5,p6)=>host.stroke(p0,p1,p2,p3,p4,p5,Number(p6));
imports.grandeur_shadow=(p0,p1,p2,p3,p4,p5,p6)=>host.shadow(p0,p1,p2,p3,p4,p5,Number(p6));
imports.grandeur_text=(p0,p1,p2,p3,p4,p5,p6)=>host.text(readLabel(p0),p1,p2,p3,Number(p4),Number(p5),Number(p6));
imports.grandeur_text_baseline=(p0,p1,p2,p3,p4,p5,p6)=>host.text_baseline(readLabel(p0),p1,p2,p3,Number(p4),Number(p5),Number(p6));
imports.grandeur_measure=(p0,p1,p2,p3)=>host.measure(readLabel(p0),p1,Number(p2),Number(p3));
imports.grandeur_line=(p0,p1,p2,p3,p4,p5)=>host.line(p0,p1,p2,p3,p4,Number(p5));
imports.grandeur_take_closed_window=()=>BigInt(Math.trunc(host.take_closed_window()));
imports.grandeur_a11y_reset=()=>host.a11y_reset();
imports.grandeur_a11y_add=(p0,p1,p2,p3,p4,p5,p6,p7,p8)=>host.a11y_add(Number(p0),Number(p1),readLabel(p2),p3,p4,p5,p6,Number(p7),Number(p8));
imports.grandeur_width=()=>host.width();
imports.grandeur_scale=()=>host.scale();
imports.grandeur_height=()=>host.height();
imports.grandeur_mouse_x=()=>host.mouse_x();
imports.grandeur_mouse_y=()=>host.mouse_y();
imports.grandeur_mouse_down=()=>BigInt(Math.trunc(host.mouse_down()));
imports.grandeur_mouse_clicked=()=>BigInt(Math.trunc(host.mouse_clicked()));
imports.grandeur_wheel=()=>host.wheel();
imports.grandeur_request_redraw=()=>BigInt(Math.trunc(host.request_redraw()));
imports.grandeur_key_count=()=>BigInt(Math.trunc(host.key_count()));
imports.grandeur_key_at=(p0)=>write(host.key_at(Number(p0)));
imports.grandeur_typed=()=>write(host.typed());
imports.grandeur_key_mods_at=(p0)=>BigInt(Math.trunc(host.key_mods_at(Number(p0))));
imports.grandeur_now=()=>host.now();
imports.grandeur_color_mix=(p0,p1,p2)=>BigInt(Math.trunc(host.color_mix(Number(p0),Number(p1),p2)));
imports.grandeur_color_alpha=(p0,p1)=>BigInt(Math.trunc(host.color_alpha(Number(p0),p1)));
imports.grandeur_anim_begin=(p0)=>host.anim_begin(p0);
imports.grandeur_anim_drive=(p0,p1,p2,p3,p4,p5)=>host.anim_drive(Number(p0),Number(p1),p2,p3,p4,Number(p5));
imports.grandeur_anim_active=()=>BigInt(Math.trunc(host.anim_active()));
imports.grandeur_run=(p0)=>host.run(p0);
imports.grandeur_open_window=(p0,p1,p2)=>BigInt(Math.trunc(host.open_window(read(p0),p1,p2)));
imports.grandeur_window_id=()=>BigInt(Math.trunc(host.window_id()));
imports.grandeur_surface_begin=(p0,p1)=>BigInt(Math.trunc(host.surface_begin(p0,p1)));
imports.grandeur_surface_vertex=(p0,p1,p2,p3)=>host.surface_vertex(p0,p1,p2,Number(p3));
imports.grandeur_surface_end=(p0,p1)=>host.surface_end(p0,p1);
imports.grandeur_path_begin=()=>host.path_begin();
imports.grandeur_path_point=(p0,p1)=>host.path_point(p0,p1);
imports.grandeur_path_fill=(p0,p1)=>host.path_fill(Number(p0),Number(p1));
}
return imports;
};
