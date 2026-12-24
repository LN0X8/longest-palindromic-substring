import{readdirSync,readFileSync,writeFileSync}from"fs";
const dir=process.env.MAKEFUN_INPUT_DIR||"/input";
const name=readdirSync(dir)[0];
const buf=readFileSync(dir+"/"+name);
const d1=new Int32Array(5001),d2=new Int32Array(5001);
const out=[];
function longest(s,e){
  const n=e-s;
  if(n<2)return n;
  let l=0,r=-1,best=1;
  for(let i=0;i<n;i++){
    let k=i>r?1:Math.min(d1[l+r-i],r-i+1);
    while(i-k>=0&&i+k<n&&buf[s+i-k]===buf[s+i+k])k++;
    d1[i]=k--;
    if(i+k>r){l=i-k;r=i+k}
    if(2*k+1>best)best=2*k+1;
  }
  l=0;r=-1;
  for(let i=0;i<n;i++){
    let k=i>r?0:Math.min(d2[l+r-i+1],r-i+1);
    while(i-k-1>=0&&i+k<n&&buf[s+i-k-1]===buf[s+i+k])k++;
    d2[i]=k--;
    if(i+k>r){l=i-k-1;r=i+k}
    if(2*k+2>best)best=2*k+2;
  }
  return best;
}
let s=0;
for(let i=0;i<buf.length;i++)if(buf[i]===10){out.push(longest(s,i));s=i+1}
writeFileSync((process.env.MAKEFUN_OUTPUT_DIR||"/output")+"/"+name.slice(0,-3)+".out",out.join("\n")+(out.length?"\n":""));
