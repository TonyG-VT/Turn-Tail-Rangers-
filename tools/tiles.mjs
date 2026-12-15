import sharp from "sharp";
const asset=(src,key)=>src.webp({quality:90}).toFile('public/'+key+'.webp')
for(const key of ['market','ride','mine','east']) await asset(sharp('art/'+key+'.png'),key)
for(const [key,names] of Object.entries({outdoors:['orchard','pier','roof','green'],rooms:['bakery','shop','workshop','sanctuary'],depths:['yard','repair','river','forge'],stationrooms:['station','hall','vault','forest'],friends:['claw','clatter','foreman','otto','tess','cart'],locals:['mara','tilly','reed','juniper','gus','bird']})){
let p='art/'+key+'.png',m=await sharp(p).metadata(),cols=names.length/2,w=m.width/cols,h=m.height/2;
console.log(key,w,h,m.hasAlpha)
for(const [i,name] of names.entries()){
let left=i%cols*w,top=Math.floor(i/cols)*h,width=w,height=h;
if(key==='friends'){[left,top,width,height]=[[0,0,511,476],[515,0,490,487],[1010,0,526,492],[0,493,512,531],[523,489,482,535],[1010,500,526,524]][i]}
let item=sharp(p).extract({left,top,width,height})
if(cols===3)item=sharp(await item.png().toBuffer()).trim({threshold:26}).resize({width:410,height:410,fit:'inside'})
await asset(item,name)
}}
const pics='ride orchard pier roof green bakery shop workshop sanctuary claw cart mara reed'.split(' ')
await sharp({create:{width:780,height:Math.ceil(pics.length/3)*168,channels:3,background:'#93bfc2'}}).composite(await Promise.all(pics.map(async(k,i)=>({input:await sharp('public/'+k+'.webp').resize(248,164,{fit:'contain',background:'#93bfc2'}).png().toBuffer(),left:i%3*260,top:Math.floor(i/3)*168})))).png().toFile('reports/contact.png')
