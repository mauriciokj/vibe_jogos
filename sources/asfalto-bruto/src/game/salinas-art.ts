import { CROSSINGS } from './salinas';
import { visualHash } from './scenery';

type Brush = CanvasRenderingContext2D;
interface Point { x: number; y: number; scale: number; z: number }

function fill(c: Brush, color: string, points: number[]) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0],points[1]);
  for (let i=2;i<points.length;i+=2) c.lineTo(points[i],points[i+1]);
  c.closePath();
  c.fill();
}

export function saltSky(c: Brush, w: number, h: number, horizon: number, drift: number) {
  for (let layer=0;layer<2;layer++) {
    const ridge = [0,horizon+40];
    for (let x=0;x<=w+10;x+=10) {
      const d = x/w + drift*.0009 + layer*.22;
      const hill = .45 + Math.sin(d*16)*.25 + Math.sin(d*43)*.1 + Math.sin(d*83)*.06;
      ridge.push(x, horizon - (hill * h * (layer ? .091 : .14)));
    }
    ridge.push(w+10,horizon+40);
    fill(c,layer?'#8f839f':'#cb8e99',ridge);
  }
  c.fillStyle='#f7d5be';
  c.fillRect(0,horizon,w,h*.13);
  c.fillStyle='#ffe4ad';
  c.fillRect(0,horizon-1,w,2);
}

// Both ponds and the brine on the road use the same near/far projections as the asphalt.
export function saltPonds(c: Brush, a: Point, b: Point) {
  const band = (left:number,right:number,color:string) => {
    fill(c,color,[a.x+left*a.scale,a.y+.5,a.x+right*a.scale,a.y+.5,
      b.x+right*b.scale,b.y,b.x+left*b.scale,b.y]);
  };
  const row = Math.floor(a.z/3);
  const pool = Math.floor(a.z/168);
  for (const side of [-1,1]) {
    const pink = (pool+(side===1?1:0))%2===0;
    const water = pink ? '#e991a4' : '#4eafb5';
    const shine = pink ? '#ffd1bd' : '#a2dee0';
    band(side*7.8,side*800,water);
    band(side*7.8,side*9.6,'#ffecd8');
    band(side*9.6,side*10.1,'#baa6ac');
    band(side*29,side*30,'#ffe6ce');
    if (row%56===0) band(side*9,side*800,'#f8e7ce');
    else if (row%2===0) band(side*10,side*800,shine+'45');
    if (a.scale>1) {
      const offset=10.5+visualHash(row+side)*16;
      band(side*offset,side*(offset+2.7),shine+'75');
    }
  }
}

export function saltReflection(c:Brush,a:Point,b:Point) {
  const crossing = CROSSINGS.find(s=>a.z>=s.start && a.z<s.end);
  if (!crossing) return;
  const side = crossing.wet;
  const edge = 6.8*side;
  fill(c,'#5bbacebd',[a.x,a.y+.5,a.x+edge*a.scale,a.y+.5,b.x+edge*b.scale,b.y,b.x,b.y]);
  const row = Math.floor(a.z/3);
  const shimmer = side*(.45+visualHash(row)*3);
  c.fillStyle = '#b8eee9ad';
  c.fillRect(a.x+shimmer*a.scale,a.y,side*(1.1+visualHash(row+1))*a.scale,Math.max(1,.035*a.scale));
  if (row%4===0) {
    c.fillStyle = '#fff6d4b0';
    c.fillRect(a.x+side*.18*a.scale,a.y,side*.95*a.scale,Math.max(1,.06*a.scale));
  }
}

export function saltScenery(c:Brush, index:number, time:number) {
  if (index%5===1) {
    // Wind pumps along the perimeter of the evaporation ponds.
    fill(c,'#786478',[-.48,0,-.13,-13,.16,-13,.55,0]);
    fill(c,'#fff2cf',[-.45,0,-.14,-13,.04,-13,-.03,0]);
    c.translate(0,-13);
    c.rotate(index+time*.62);
    for (let blade=0;blade<3;blade++) {
      fill(c,'#fff4d1',[-.13,0,-.52,-2,.05,-6.7,.28,-2,.16,0]);
      fill(c,'#ed755a',[-.12,-5,.05,-6.7,.12,-5]);
      c.rotate(Math.PI*2/3);
    }
    c.fillStyle='#584156'; c.beginPath(); c.arc(0,0,.38,0,Math.PI*2); c.fill();
  } else {
    const size=2.5+visualHash(index)*4;
    c.scale(size,size);
    fill(c,'#a79ab1',[-1.9,0,-.55,-.66,-.2,-1,.25,-.98,1.6,0]);
    fill(c,'#fff6dc',[-1.9,0,-.55,-.66,-.2,-1,.25,-.98,.58,-.39,.22,-.57,.16,-.2,-.2,-.48,-.35,-.1]);
    fill(c,'#f6cfc6',[-1.9,0,-.68,-.34,-1.1,0]);
    fill(c,'#6b87962e',[-1.9,0,1.6,0,.6,.22,-.6,.22]);
  }
}

export function flamingos(c:Brush, age:number, reduced:boolean) {
  if (age<0 || age>=7) return;
  const {width:w,height:h}=c.canvas;
  c.save();
  c.globalAlpha=Math.min(1,age*3,7-age);
  const span=Math.min(w*.11,h*.13);
  const leader=reduced?w*.72:w*(-.1+age*.21);
  for(let i=0;i<7;i++) {
    const rank=Math.ceil(i/2);
    const beat=reduced?1:Math.sin(7*age-i);
    c.save();
    c.translate(leader-rank*span*.93,h*.25+(i%2?1:-1)*rank*span*.27);
    c.scale(span/100,span/100);
    c.lineWidth=2; c.strokeStyle='#642f51';
    c.beginPath(); c.moveTo(-14,1); c.lineTo(-56,6); c.moveTo(-14,2); c.lineTo(-58,10); c.stroke();
    c.strokeStyle='#ef4979'; c.lineWidth=5;
    c.beginPath(); c.moveTo(0,0); c.quadraticCurveTo(16,4,26,-7); c.lineTo(40,-8); c.stroke();
    c.fillStyle='#401f43'; c.fillRect(40,-9,6,4);
    c.fillStyle='#ff8a9c'; c.beginPath(); c.ellipse(-4,0,15,6,0,0,Math.PI*2); c.fill();
    fill(c,'#fa4774',[-12,1,-28,-24*beat,3,-14*beat,8,0]);
    fill(c,'#432648',[-12,1,-36,-17*beat,-28,-24*beat,-15,-9*beat]);
    c.restore();
  }
  c.restore();
}
