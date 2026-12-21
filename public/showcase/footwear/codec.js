/* ORT1 mesh decoder. Native gzip plus little-endian byte planes.
 * Exposes one classic-script global. Coordinates are in millimeters.
 */
async function decodeShoe(bytes) {
  'use strict';
  if (!(bytes instanceof Uint8Array)) bytes = new Uint8Array(bytes);
  if (bytes[0] === 31 && bytes[1] === 139) {
    if (typeof DecompressionStream === 'undefined') throw new Error('A newer browser is needed for 3D.');
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const u32 = i => view.getUint32(i,true);
  const n = u32(4), q = u32(8), bits = u32(12);
  if (u32(0) !== 0x3154524f || !n || n > 2000000 || !q || q > 2200000 || bits < 7 || bits > 15 ||
      bytes.length !== 16 + 10*n + 6*q) throw new Error('Invalid 3D model.');
  const pos = new Float32Array(3*n), norm = new Float32Array(3*n);
  const tri = new Uint32Array(6*q), ao = new Uint8Array(n);
  const base = 16 + 9*n, scale = 2 ** -bits;
  ao.set(bytes.subarray(base,base+n));
  const t = base + n;
  // Each surface-net quad stores four corners, a diagonal and an implicit winding.
  let a = 0, db = 0, dd = 0;
  for (let i=0,j=0;i<q;i++,j+=6) {
    const flags = bytes[t+i];
    a += flags >>> 1;
    let eb = bytes[t+q+i] + (bytes[t+2*q+i]<<8);
    let ed = bytes[t+3*q+i] + (bytes[t+4*q+i]<<8);
    const ec = bytes[t+5*q+i];
    db += (eb >>> 1) ^ -(eb & 1);
    dd += (ed >>> 1) ^ -(ed & 1);
    const b=a-db, d=a-dd, c=a-db-dd+((ec >>> 1) ^ -(ec & 1));
    if (b<0 || d<0 || c<0 || a>=n || b>=a || d>=a || c>=a) throw new Error('Invalid mesh index.');
    tri[j]=a; tri[j+1]=b; tri[j+4]=c; tri[j+5]=d;
    tri[j+2]=flags&1 ? d : c;
    tri[j+3]=flags&1 ? b : a;
  }
  let k=0;
  for (let i=0;i<n;i++) {
    const j=i*3;
    const quad = tri[k]===i;
    let b,c,d;
    if (quad) {
      b=tri[k+1]*3; c=tri[k+4]*3; d=tri[k+5]*3;
      do {k+=6;} while (k<tri.length && tri[k]===i);
    }
    for (let o=0;o<3;o++) {
      const s=16+i+3*o*n;
      const v=bytes[s] | bytes[s+n]<<8 | bytes[s+2*n]<<16;
      const pred=quad ? pos[b+o]+pos[d+o]-pos[c+o] : i ? pos[j-3+o] : 0;
      pos[j+o]=pred+scale*((v>>>1)^-(v&1));
    }
  }
  if(k!==tri.length) throw new Error('Invalid mesh group.');
  // Same area-weighted normal accumulation as the CAD exporter.
  for(let i=0;i<tri.length;i+=3){
    const a=3*tri[i],b=3*tri[i+1],c=3*tri[i+2];
    const u=pos[b]-pos[a],v=pos[b+1]-pos[a+1],w=pos[b+2]-pos[a+2];
    const x=pos[c]-pos[a],y=pos[c+1]-pos[a+1],z=pos[c+2]-pos[a+2];
    const X=v*z-w*y,Y=w*x-u*z,Z=u*y-v*x;
    norm[a]+=X; norm[a+1]+=Y; norm[a+2]+=Z;
    norm[b]+=X; norm[b+1]+=Y; norm[b+2]+=Z;
    norm[c]+=X; norm[c+1]+=Y; norm[c+2]+=Z;
  }
  for(let a=0;a<norm.length;a+=3){
    const x=norm[a],y=norm[a+1],z=norm[a+2],s=1/Math.sqrt(x*x+y*y+z*z);
    norm[a]=x*s; norm[a+1]=y*s; norm[a+2]=z*s;
  }
  return {pos,norm,ao,tri};
}

