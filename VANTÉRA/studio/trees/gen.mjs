// Turn ez-tree skeletons (MIT) into plain arrays Blender can read.
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
globalThis.self=globalThis;
const {Tree}=await import('@dgreenheck/ez-tree');
import fs from 'fs';
for(const [name,preset,seed] of [['oak','Oak Medium',7],['oak2','Oak Small',21],['ash','Ash Medium',5],['aspen','Aspen Medium',9],['aspen2','Aspen Large',3],['bush','Bush 1',4],['bush2','Bush 2',8],['pine','Pine Medium',2]]){
  const t=new Tree();t.loadPreset(preset);t.options.seed=seed*1000;t.generate();
  const g=t.branchesMesh.geometry,l=t.leavesMesh.geometry;
  const o={b:{p:[...g.attributes.position.array],i:[...g.index.array]},l:{p:[...l.attributes.position.array],i:[...l.index.array]}};
  g.computeBoundingBox();l.computeBoundingBox();
  console.log(name,g.attributes.position.count,l.attributes.position.count/4,l.boundingBox.max.toArray().map(v=>v.toFixed(1)).join(),l.boundingBox.min.toArray().map(v=>v.toFixed(1)).join());
  fs.writeFileSync('../'+name+'.json',JSON.stringify(o));
}
