// Copyright 2026 SwellStack contributors
// SPDX-License-Identifier: Apache-2.0
// Extracted from The Circle of Life. Standalone edition, see README.md.
// Units: XY and displacement use world units, cell positions and signed distance
// use grid cells (32 world units per cell). Positive Z points up. Time in seconds.

// Set to your map dimensions to reproduce the engine's phase seed.
override GRID_WIDTH: u32 = 416u;
override GRID_HEIGHT: u32 = 416u;

fn cloud_hash(p:vec2<f32>)->f32{
    var q=fract(p.xyx*vec3<f32>(0.1031,0.1030,0.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
}
fn cloud_noise(p:vec2<f32>)->f32{
    let q=floor(p);let t=fract(p);let f=t*t*(3.-2.*t);
    return mix(mix(cloud_hash(q),cloud_hash(q+vec2<f32>(1.,0.)),f.x),
        mix(cloud_hash(q+vec2<f32>(0.,1.)),cloud_hash(q+vec2<f32>(1.,1.)),f.x),f.y);
}

fn hash2(p: vec2<f32>) -> f32 {
  return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453);
}

fn value_noise(p: vec2<f32>) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let a = hash2(i);
  let b = hash2(i + vec2<f32>(1.0, 0.0));
  let c = hash2(i + vec2<f32>(0.0, 1.0));
  let d = hash2(i + vec2<f32>(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// Five independent start phases, fixed for the life of the water surface.
// Use the same integer hash in WE and the editor, never frame time or screen UVs.
fn wave_phase(band:u32)->f32 {
  let size=vec2u(GRID_WIDTH, GRID_HEIGHT);
  var k=(size.x*73856093u) ^ (size.y*19349663u) ^ (band*83492791u);
  k=(k ^ (k>>16u))*0x7feb352du;
  k=(k ^ (k>>15u))*0x846ca68bu;
  return f32((k ^ (k>>16u))>>8u)*(6.28318530718/16777216.);
}
// Wavelengths ~51, 23, 16, 11 and 7 cells at 0.66 density. Frequencies
// follow deep-water dispersion (omega proportional to sqrt(|k|)). Packets concentrate
// energy into short arcs. Phase offsets stay bounded as the clock advances.
struct WaveField {
  s: vec4f,
  c: vec4f,
  energy: vec4f,
  swell: vec2f,
}
// Scale space and time together to widen spacing without slowing the fronts.
// Broad lulls suppress short waves but keep the underlying long swell.
const WAVE_DENSITY: f32 = 0.66;
fn wave_field(cell:vec2f, seconds:f32)->WaveField {
  let p=cell*WAVE_DENSITY;
  let t=seconds*WAVE_DENSITY;
  let wind=cloud_noise(cell*0.032-vec2f(0.031,0.013)*seconds+vec2f(82.1,19.5));
  let group=mix(0.54,1.02,smoothstep(0.19,0.61,wind));
  let a = cloud_noise(p*0.057-vec2f(0.056,0.021)*t+vec2f(1.2,37.));
  let b = cloud_noise(p*0.081-vec2f(0.073,-0.04)*t+vec2f(51.,8.));
  let d = cloud_noise(p*0.128-vec2f(0.068,0.083)*t+vec2f(15.,63.));
  let spread = sin(vec2f(dot(p,vec2f(-0.144,0.216))+0.31*t,dot(p,vec2f(0.218,0.136))-0.42*t));
  let phi = vec4f(
    dot(p,vec2f(0.380,0.184))-1.035*t+4.8*a+1.65*d+0.94*spread.x,
    dot(p,vec2f(0.512,-0.303))-1.229*t+4.1*b-1.5*a+0.82*spread.y,
    dot(p,vec2f(0.277,0.827))-1.489*t+4.3*d+1.5*b,
    dot(p,vec2f(-0.400,1.246))-1.821*t+3.4*b-2.7*d)
    + vec4f(wave_phase(1u),wave_phase(2u),wave_phase(3u),wave_phase(4u));
  let longPhase = dot(p,vec2f(0.172,0.075))-0.691*t+wave_phase(5u)+1.5*a-0.58*b;
  let power = vec4f(0.24,0.22,0.42,0.53)+vec4f(0.93,0.88,0.66,0.58)*
    smoothstep(vec4f(0.16),vec4f(0.81),vec4f(b*0.68+d*0.32,1.-a*0.73-d*0.27,a,d));
  return WaveField(sin(phi),cos(phi),power*group,vec2f(sin(longPhase),cos(longPhase)));
}
fn wave_offset(p:vec2f,t:f32)->vec3f {
  let w = wave_field(p,t);
  let push = w.c*w.energy*vec4f(13.1,7.5,4.6,2.3);
  let lift = 7.4*w.swell.x + dot(w.s*w.energy,vec4f(9.6,6.9,4.1,2.35))
    + dot(w.energy.xy,2.0*(w.s.xy*w.s.xy-vec2f(0.5))-1.52*w.s.xy*w.c.xy);
  return vec3f(dot(push,vec4f(0.901,0.861,0.319,-0.305)),
               dot(push,vec4f(0.435,-0.509,0.948,0.952)),lift)
      + vec3f(6.42,2.8,0.)*w.swell.y;
}

// Crests break wherever local wave groups steepen, including at a crossing.
// Track the lip and trailing foam of each group with its own phase.
fn whitecaps(w:WaveField, p:vec2f, t:f32, grain:f32, width:f32)->vec2f {
  let patchiness = cloud_noise(p*0.195-vec2f(0.205,0.09)*t+vec2f(3.4,9.));
  let stress = w.s.xyz*w.energy.xyz;
  let pressure = 0.086*w.swell.x+dot(stress,vec3f(0.39,0.32,0.21))+0.095*w.s.w*w.energy.w;
  let unstable = stress*vec3f(0.66,0.57,0.48)+vec3f(pressure*0.48+(patchiness-0.5)*0.51+(grain-0.5)*0.26);
  let breakingMask = smoothstep(vec3f(0.53),vec3f(0.84),unstable)*smoothstep(vec3f(0.28),vec3f(0.87),w.s.xyz);
  let edge = abs(w.c.xyz+vec3f(0.195+0.64*(grain-0.5)+0.27*(patchiness-0.5)));
  let lip = vec3f(1.)-smoothstep(vec3f(0.019),vec3f(0.125+width*WAVE_DENSITY),edge);
  let tail = smoothstep(vec3f(0.02),vec3f(0.36),w.c.xyz)*
      (vec3f(1.)-smoothstep(vec3f(0.4),vec3f(0.88),w.c.xyz));
  let froth = smoothstep(0.28,0.78,grain+0.19*(patchiness-0.5));
  // Short whitecaps leave unbroken dark water between groups, even where
  // two swell directions arrive in phase.
  let gust = cloud_noise(p*0.29-vec2f(0.31,0.145)*t+vec2f(8.2,49.1));
  let coverage = smoothstep(0.395,0.75,0.61*gust+0.39*patchiness);
  let foam = dot(breakingMask,lip*(0.37+0.76*froth)+tail*(0.49*froth));
  return vec2f(min(1.,(0.075+0.925*coverage)*foam+0.22*froth*smoothstep(0.57,0.92,pressure)),min(1.,dot(breakingMask,vec3f(1.))));
}


// Pass the *undeformed* world coordinates and interpolated water masks.
// On land and in overview mode, skip the call entirely.
fn water_offset(xy:vec2f, seconds:f32, amplitude:f32, coverage:f32, shore:f32)->vec3f {
    if (shore >= 0. || amplitude <= 0.) { return vec3f(0.); }
    return wave_offset(xy/32., seconds) * amplitude
        * smoothstep(0.76,1.,coverage) * smoothstep(0.,1.65,-shore);
}

// Facet normal and foam after distance attenuation, before lighting.
// Fragment shading in the game uses a separate antialiased tile_water factor.
struct WaterSample {
    normal: vec3f,
    foam: f32,
    breaking: f32,
    swell: f32,
}
fn water_sample(xy:vec2f, flow:f32, amplitude:f32, tile_water:f32, camera_range:f32)->WaterSample {
    let cell_pos=xy/32.;
    let w=wave_field(cell_pos,flow);
    let s=w.s*w.energy;
    let crest_slope=(vec2f(9.6,6.9)+4.*w.s.xy)*w.c.xy
                     -1.52*(w.c.xy*w.c.xy-w.s.xy*w.s.xy);
    let slope=vec4f(crest_slope,4.1*w.c.z,2.35*w.c.w)*w.energy;
    let grad=(vec2f(0.172,0.075)*(7.4*w.swell.y)+vec2f(dot(slope,vec4f(0.380,0.512,0.277,-0.400)),
                   dot(slope,vec4f(0.184,-0.303,0.827,1.246))))*(WAVE_DENSITY/32.);
    let strength = amplitude * smoothstep(0.4,1.,tile_water);
    let compression=WAVE_DENSITY*(0.086*w.swell.x+dot(s,vec4f(0.39,0.32,0.21,0.095)));
    let displace=vec2<f32>(flow*0.83,flow*0.49);
    let chop=cloud_noise(cell_pos*1.38-displace);
    let spray=cloud_noise(cell_pos*4.1-displace*1.9);
    let grain=mix(chop,spray,0.4);
    let steep=max(0.31,1.-compression*strength);
    let facet = normalize(vec3<f32>(-grad/steep+vec2<f32>(chop-0.5,spray-0.5)*0.21,1.));
    let caps=whitecaps(w,cell_pos,flow,grain,min(camera_range*0.000081,0.14));
    let swell=0.24*w.swell.x+dot(s,vec4f(0.36,0.23,0.13,0.07));
    let fade=strength*(1.-smoothstep(840.,3900.,camera_range));
    return WaterSample(facet,caps.x*fade,caps.y*fade,swell);
}

// Shore mask for the survey camera. Water is negative, sand positive.
// Supply width= fwidth(shore_distance) computed before divergent control flow.
// Apply only on a wettable bank within 4.7 cells of the shore.
struct WashSample {
    wash: f32,
    bubbles: f32,
    fade: f32,
    runup: f32,
    breaker: f32,
}
fn shore_wash(p:vec2f,seconds:f32,shore_distance:f32,width:f32)->WashSample {
    let aa=clamp(width*0.7,0.013,0.24);
    let swell=value_noise(p*0.0038);
    let chop=value_noise(p*0.029+vec2<f32>(seconds*0.13,0.0));
    let froth=value_noise(p*0.122+vec2<f32>(0.0,seconds*0.42));
    let variation=value_noise(p*0.011+vec2<f32>(0.05*seconds,0.0));
    let group=cloud_noise(p*0.0024-vec2f(0.052,0.033)*seconds);
    let phase=seconds*0.243+0.78*swell+0.30*variation+0.08*chop+0.62*group;
    let u=fract(phase);
    let d=shore_distance+(chop-0.5)*0.20+(froth-0.5)*0.057;
    let runup=-0.46+(0.60+0.68*group)*(smoothstep(0.,0.36,u)-smoothstep(0.36,1.,u));
    let fade=1.-smoothstep(3.2,4.6,abs(d));
    let front=runup-d;
    let wash=smoothstep(-0.07-aa,0.06+aa,front);
    let lip=1.-smoothstep(0.025,0.105+aa,abs(front));
    let lace=smoothstep(0.29,0.75,chop*0.54+froth*0.46);
    let crest=abs(fract((phase-d/2.12)*WAVE_DENSITY+0.19)-0.5)*(2.12/WAVE_DENSITY);
    let patches=smoothstep(0.46,0.77,variation*0.68+chop*0.32);
    let breaker=(1.-smoothstep(0.04,0.22+aa,crest))*smoothstep(0.18,0.92,-d)*
        (1.-smoothstep(1.2,2.85,-d))*patches;
    let streak=wash*(1.-smoothstep(0.12,0.94,front))*lace;
    let bubbles=clamp(lip*(0.19+lace*0.65)+streak*0.58+breaker*(0.13+0.49*lace),0.,1.);
    return WashSample(wash,bubbles,fade,runup,breaker);
}
