/* Local, deterministic solver. The worker keeps table construction off the UI thread. */
importScripts('/vendor/cubejs/cube.js','/vendor/cubejs/solve.js');
let initialized=false;
function parity(values){let n=0;for(let i=0;i<values.length;i++)for(let j=i+1;j<values.length;j++)if(values[i]>values[j])n++;return n%2;}
function readCube(state){
 if(typeof state!=='string'||!/^[URFDLB]{54}$/.test(state))throw Error('Fill every sticker using the six face letters.');
 for(const face of 'URFDLB')if([...state].filter(x=>x===face).length!==9)throw Error('Each center color must appear exactly nine times.');
 if([...Array(6)].some((_,i)=>state[i*9+4]!=='URFDLB'[i]))throw Error('The six center stickers must stay in U R F D L B order.');
 const c=Cube.fromString(state);
 if(new Set(c.cp).size!==8||new Set(c.ep).size!==12||c.cp.some(x=>x<0||x>7)||c.ep.some(x=>x<0||x>11))throw Error('Some edges or corners have impossible color combinations. Check how you entered the back and bottom faces.');
 if(c.co.reduce((a,b)=>a+b,0)%3||c.eo.reduce((a,b)=>a+b,0)%2||parity(c.cp)!==parity(c.ep))throw Error('This sticker arrangement is not a legal 3×3 state. Check for an incorrectly entered sticker, twisted corner, or flipped edge.');
 // Round trip detects parser defaults when a cubie is missing or unmatched.
 if(c.asString()!==state)throw Error('The stickers do not describe a valid 3×3. Recheck every face.');return c;
}
self.onmessage=event=>{const {id,action,state}=event.data;try{
 if(action==='example'){self.postMessage({id,state:new Cube().move("R U R' U' F2 D L2 B U2").asString(),example:true});return;}
 const cube=readCube(state);if(!cube.isSolved()&&!initialized){self.postMessage({id,loading:true});Cube.initSolver();initialized=true;}
 const algorithm=cube.isSolved()?'':cube.solve(22),moves=algorithm?algorithm.trim().split(/\s+/):[],verification=cube.clone().move(algorithm);
 if(!verification.isSolved())throw Error('The computed solution did not pass verification. Please recheck the cube and retry.');
 const simulation=cube.clone(),states=[simulation.asString()];for(const move of moves){simulation.move(move);states.push(simulation.asString());}
 self.postMessage({id,algorithm,moves,states,verified:true,solved:moves.length===0});
 }catch(error){self.postMessage({id,error:error.message||'Unable to solve this state.'});}};
