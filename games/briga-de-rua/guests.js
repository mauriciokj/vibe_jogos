// Read-only training samples. No account or ranking data.
const TrainingGuests=[
  {
    "key": "farol",
    "name": "Farol",
    "city": "Fortaleza",
    "design": {
      "style": "Boxe do Pêndulo",
      "build": "medio",
      "stance": "boxe",
      "face": "masculino",
      "skin": "#A96F4F",
      "hair": "#000000",
      "shirt": "#F2C230",
      "pants": "#26364A",
      "accent": "#F27828",
      "gloves": "#F27828",
      "hairstyle": "careca",
      "outfit": "regata",
      "headgear": "nenhum",
      "eyes": "oculos",
      "beard": true,
      "mask": false,
      "cape": false,
      "badge": "nenhum",
      "arena": {
        "name": "Praia de Fortaleza",
        "landscape": "praia",
        "sky": "#101B3D",
        "horizon": "#E88450",
        "accent": "#30A8A0",
        "time": "noite",
        "weather": "estrelas",
        "landmark": "palmeira"
      },
      "simple1": {
        "name": "Pêndulo",
        "color": "#F27828",
        "steps": [
          {
            "op": "program",
            "at": 0,
            "duration": 1.8,
            "label": "Lâmina pêndulo",
            "color": "#F27828",
            "shape": "blade",
            "weight": 1,
            "hold": 0.15,
            "lift": 0,
            "push": "away",
            "fall": false,
            "code": "x=lerp(0.5,2.4,if(u<0.5,u*2,2-u*2));y=1.3+0.7*sin(2*pi*u);radius=0.25;visible=1;hit=u>0.5"
          }
        ]
      },
      "simple2": {
        "name": "Cacto",
        "color": "#55A84F",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.3,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "projectile",
            "at": 0.2,
            "duration": 0.7,
            "anchor": "self",
            "to": "enemy",
            "shape": "shard",
            "y": 1.5,
            "arc": 0.2,
            "radius": 0.3,
            "fx": "dust",
            "weight": 1,
            "hold": 0.2,
            "lift": 0,
            "push": "away",
            "fall": true
          }
        ]
      },
      "bar1": {
        "name": "Sobe e desce",
        "color": "#F2C230",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.35,
            "actor": "self",
            "pose": "uppercut"
          },
          {
            "op": "projectile",
            "at": 0.3,
            "duration": 0.8,
            "anchor": "enemy",
            "to": "feet",
            "shape": "orb",
            "y": 4,
            "arc": 0,
            "radius": 0.55,
            "fx": "glow",
            "weight": 1,
            "hold": 0.2,
            "lift": 9,
            "push": "away",
            "fall": false
          }
        ]
      },
      "bar2": {
        "name": "Serpentina",
        "color": "#31C8D8",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.25,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "program",
            "at": 0.2,
            "duration": 1.2,
            "label": "Orbe ondulante",
            "color": "#31C8D8",
            "shape": "orb",
            "weight": 1,
            "hold": 0.2,
            "lift": 0,
            "push": "away",
            "fall": true,
            "code": "x=lerp(0.2,tx,u);y=1.25+0.55*sin(10*pi*u);radius=0.3;visible=1;hit=u>0.94"
          }
        ]
      }
    }
  },
  {
    "key": "cadencia",
    "name": "Cadência",
    "city": "São Luís",
    "design": {
      "style": "Kickboxing",
      "build": "medio",
      "stance": "kickboxing",
      "face": "feminino",
      "skin": "#A66A4F",
      "hair": "#211A24",
      "shirt": "#7136A6",
      "pants": "#17171B",
      "accent": "#20E0D0",
      "gloves": "#20E0D0",
      "hairstyle": "tranças",
      "outfit": "jaqueta",
      "headgear": "faixa",
      "eyes": "normal",
      "beard": false,
      "mask": false,
      "cape": false,
      "badge": "nenhum",
      "arena": {
        "name": "Cais Neon",
        "landscape": "porto",
        "sky": "#171B49",
        "horizon": "#30275D",
        "accent": "#20E0D0",
        "time": "entardecer",
        "weather": "estrelas",
        "landmark": "ponte"
      },
      "simple1": {
        "name": "Rebobinar",
        "color": "#20E0D0",
        "steps": [
          {
            "op": "program",
            "at": 0,
            "duration": 1,
            "label": "Rastro inverso",
            "color": "#20E0D0",
            "shape": "ring",
            "weight": 0,
            "hold": 0,
            "lift": 0,
            "push": "none",
            "fall": false,
            "code": "bodyX=agoX(2*u);bodyY=agoY(2*u);x=bodyX;y=bodyY+1.4;radius=0.65;angle=2*pi*u"
          }
        ]
      },
      "simple2": {
        "name": "Olho vivo",
        "color": "#E6B943",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.25,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "program",
            "at": 0,
            "duration": 2,
            "label": "Estrela perseguidora",
            "color": "#E6B943",
            "shape": "star",
            "weight": 1,
            "hold": 0.2,
            "lift": 0,
            "push": "away",
            "fall": false,
            "code": "m0=if(low && m0==0,t+0.001,m0);phase=clamp((t-m0)/0.45,0,1);x=lerp(0.8,ex,phase);y=lerp(1.8,0.35,phase);radius=0.24;visible=m0>0;hit=m0>0 && phase>0.85 && hits==0"
          }
        ]
      },
      "bar1": {
        "name": "Lua elastica",
        "color": "#9A54DB",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.2,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "program",
            "at": 0.1,
            "duration": 1.35,
            "label": "Disco em tres saltos",
            "color": "#9A54DB",
            "shape": "ring",
            "weight": 1,
            "hold": 0.35,
            "lift": 0,
            "push": "away",
            "fall": true,
            "code": "x=lerp(0.8,ex,u);bounce=abs(sin(3*pi*u));y=0.2+1.05*bounce*(1-u*0.62);radius=0.35;angle=6*pi*u;hit=u>0.92 && hits==0"
          }
        ]
      },
      "bar2": {
        "name": "Sol duplo",
        "color": "#20E0D0",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.25,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "program",
            "at": 0,
            "duration": 1.35,
            "label": "Orbe um",
            "color": "#20E0D0",
            "shape": "orb",
            "weight": 1,
            "hold": 0.2,
            "lift": 0,
            "push": "away",
            "fall": false,
            "code": "phase=clamp(t/0.5,0,1);launch=clamp((t-0.5)/0.85,0,1);x=if(t<0.5,0.5*cos(4*pi*t),lerp(0.5,ex,launch));y=if(t<0.5,1.25+0.55*sin(4*pi*t),lerp(1.25,1.25,launch));radius=0.25;visible=1;hit=t>1.25 && hits==0"
          },
          {
            "op": "program",
            "at": 0,
            "duration": 1.45,
            "label": "Orbe dois",
            "color": "#20E0D0",
            "shape": "orb",
            "weight": 1,
            "hold": 0.2,
            "lift": 9,
            "push": "away",
            "fall": true,
            "code": "launch=clamp((t-0.62)/0.83,0,1);x=if(t<0.62,0.5*cos(-4*pi*t),lerp(-0.5,ex,launch));y=if(t<0.62,1.25+0.55*sin(-4*pi*t),1.25);radius=0.25;visible=1;hit=t>1.32 && hits==0"
          }
        ]
      }
    }
  },
  {
    "key": "rendeira",
    "name": "Rendeira",
    "city": "Florianópolis",
    "design": {
      "style": "Kickboxing",
      "build": "medio",
      "stance": "kickboxing",
      "face": "feminino",
      "skin": "#A96A49",
      "hair": "#D9E3E8",
      "shirt": "#27C6C3",
      "pants": "#172C52",
      "accent": "#FF6F76",
      "gloves": "#FF6F76",
      "hairstyle": "tranças",
      "outfit": "regata",
      "headgear": "faixa",
      "eyes": "normal",
      "beard": false,
      "mask": false,
      "cape": false,
      "badge": "lua",
      "arena": {
        "name": "Baía ao Entardecer",
        "landscape": "metropole",
        "sky": "#A99ACB",
        "horizon": "#F39B78",
        "accent": "#27C6C3",
        "time": "entardecer",
        "weather": "limpo",
        "landmark": "ponte"
      },
      "simple1": {
        "name": "Agulha de Maré",
        "color": "#27C6C3",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.3,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "projectile",
            "at": 0.12,
            "duration": 0.68,
            "anchor": "self",
            "to": "enemy",
            "shape": "shard",
            "y": 1.45,
            "arc": 0,
            "radius": 0.22,
            "fx": "ice",
            "weight": 0.8,
            "hold": 0.12,
            "lift": 0,
            "push": "away",
            "fall": false
          }
        ]
      },
      "simple2": {
        "name": "Ponto Cruz",
        "color": "#FF6F76",
        "steps": [
          {
            "op": "move",
            "at": 0,
            "duration": 0.9,
            "distance": 0.65,
            "height": 0,
            "through": false
          },
          {
            "op": "pose",
            "at": 0,
            "duration": 0.3,
            "actor": "self",
            "pose": "kick"
          },
          {
            "op": "hit",
            "at": 0.12,
            "duration": 0.16,
            "anchor": "self",
            "x": 0.85,
            "y": 1.25,
            "radius": 0.75,
            "weight": 0.45,
            "hold": 0.08,
            "lift": 0,
            "push": "away",
            "fall": false
          },
          {
            "op": "draw",
            "at": 0.12,
            "duration": 0.35,
            "anchor": "self",
            "shape": "arc",
            "x": 0.45,
            "y": 1.35,
            "endX": 1.25,
            "endY": 1.1,
            "width": 0.12,
            "height": 0.4,
            "turns": 1,
            "color": "#FF6F76"
          },
          {
            "op": "pose",
            "at": 0.48,
            "duration": 0.32,
            "actor": "self",
            "pose": "kick"
          },
          {
            "op": "hit",
            "at": 0.62,
            "duration": 0.18,
            "anchor": "self",
            "x": 0.85,
            "y": 1.25,
            "radius": 0.75,
            "weight": 0.55,
            "hold": 0.12,
            "lift": 0,
            "push": "away",
            "fall": true
          },
          {
            "op": "draw",
            "at": 0.62,
            "duration": 0.38,
            "anchor": "self",
            "shape": "arc",
            "x": 0.45,
            "y": 1.1,
            "endX": 1.25,
            "endY": 1.4,
            "width": 0.12,
            "height": 0.4,
            "turns": -1,
            "color": "#FF6F76"
          }
        ]
      },
      "bar1": {
        "name": "Nó de Renda",
        "color": "#27C6C3",
        "steps": [
          {
            "op": "react",
            "at": 0,
            "duration": 5,
            "trigger": "block",
            "rebuild": false
          },
          {
            "op": "effect",
            "at": 0,
            "duration": 2,
            "anchor": "enemy",
            "x": 0,
            "y": 1.1,
            "radius": 0.7,
            "fx": "glow",
            "color": "#27C6C3"
          },
          {
            "op": "draw",
            "at": 0,
            "duration": 2,
            "anchor": "enemy",
            "shape": "ring",
            "x": 0,
            "y": 1.1,
            "endX": 0,
            "endY": 1.1,
            "width": 0.12,
            "height": 0.7,
            "turns": 1,
            "color": "#27C6C3"
          },
          {
            "op": "hit",
            "at": 0,
            "duration": 2,
            "anchor": "enemy",
            "x": 0,
            "y": 1.1,
            "radius": 0.65,
            "weight": 0,
            "hold": 2,
            "lift": 0,
            "push": "none",
            "fall": false
          }
        ]
      },
      "bar2": {
        "name": "Ressaca",
        "color": "#27C6C3",
        "steps": [
          {
            "op": "effect",
            "at": 0,
            "duration": 0.28,
            "anchor": "enemy",
            "x": 0,
            "y": 0,
            "radius": 1,
            "fx": "water",
            "color": "#27C6C3"
          },
          {
            "op": "hit",
            "at": 0,
            "duration": 0.22,
            "anchor": "enemy",
            "x": 0,
            "y": 0,
            "radius": 1,
            "weight": 0.45,
            "hold": 0.1,
            "lift": 9.5,
            "push": "none",
            "fall": false
          },
          {
            "op": "draw",
            "at": 0.08,
            "duration": 0.38,
            "anchor": "enemy",
            "shape": "arc",
            "x": -0.8,
            "y": 0.05,
            "endX": 0.8,
            "endY": 0.05,
            "width": 0.3,
            "height": 0.8,
            "turns": 1,
            "color": "#27C6C3"
          },
          {
            "op": "program",
            "at": 0.55,
            "duration": 0.35,
            "label": "Explosão aérea",
            "color": "#27C6C3",
            "shape": "orb",
            "weight": 0.65,
            "hold": 0.1,
            "lift": 0,
            "push": "away",
            "fall": true,
            "code": "x=ex;y=ey;radius=0.95;visible=t>0.02;hit=t>0.05 && t<0.3 && ey>1.4"
          },
          {
            "op": "effect",
            "at": 0.55,
            "duration": 0.4,
            "anchor": "enemy",
            "x": 0,
            "y": 0,
            "radius": 0.95,
            "fx": "water",
            "color": "#27C6C3"
          }
        ]
      }
    }
  },
  {
    "key": "giro",
    "name": "Giro",
    "city": "Salvador",
    "design": {
      "style": "Kickboxing ágil",
      "build": "medio",
      "stance": "kickboxing",
      "face": "masculino",
      "skin": "#A66B4F",
      "hair": "#1A1716",
      "shirt": "#F5D500",
      "pants": "#006B4F",
      "accent": "#FFFFFF",
      "gloves": "#FFFFFF",
      "hairstyle": "curto",
      "outfit": "regata",
      "headgear": "nenhum",
      "eyes": "oculos",
      "beard": true,
      "mask": false,
      "cape": false,
      "badge": "nenhum",
      "arena": {
        "name": "Farol da Barra",
        "landscape": "praia",
        "sky": "#E992B5",
        "horizon": "#F3B26B",
        "accent": "#E7B637",
        "time": "entardecer",
        "weather": "limpo",
        "landmark": "torre"
      },
      "simple1": {
        "name": "Disco de Sol",
        "color": "#F4C72D",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.45,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "projectile",
            "at": 0.08,
            "duration": 0.72,
            "anchor": "self",
            "to": "enemy",
            "shape": "blade",
            "y": 1.45,
            "arc": 0.08,
            "radius": 0.55,
            "fx": "glow",
            "weight": 1,
            "hold": 0,
            "lift": 0,
            "push": "away",
            "fall": false
          }
        ]
      },
      "simple2": {
        "name": "Passo da Maré",
        "color": "#2DABC0",
        "steps": [
          {
            "op": "move",
            "at": 0,
            "duration": 0.35,
            "distance": 0.45,
            "height": 0,
            "through": false
          },
          {
            "op": "pose",
            "at": 0.08,
            "duration": 0.22,
            "actor": "self",
            "pose": "kick"
          },
          {
            "op": "hit",
            "at": 0.12,
            "duration": 0.14,
            "anchor": "self",
            "x": 0.95,
            "y": 0.75,
            "radius": 0.85,
            "weight": 1,
            "hold": 0,
            "lift": 0,
            "push": "away",
            "fall": false
          },
          {
            "op": "pose",
            "at": 0.43,
            "duration": 0.23,
            "actor": "self",
            "pose": "kick"
          },
          {
            "op": "hit",
            "at": 0.48,
            "duration": 0.16,
            "anchor": "self",
            "x": 0.95,
            "y": 0.75,
            "radius": 0.85,
            "weight": 1,
            "hold": 0,
            "lift": 0,
            "push": "away",
            "fall": true
          }
        ]
      },
      "bar1": {
        "name": "Volta da Luz",
        "color": "#F4C72D",
        "steps": [
          {
            "op": "effect",
            "at": 0,
            "duration": 0.2,
            "anchor": "self",
            "x": 0,
            "y": 1.3,
            "radius": 1.1,
            "fx": "glow",
            "color": "#FFE66D"
          },
          {
            "op": "blink",
            "at": 0.05,
            "duration": 0.25,
            "side": "behind",
            "distance": 1.6
          },
          {
            "op": "pose",
            "at": 0.3,
            "duration": 0.25,
            "actor": "self",
            "pose": "punch"
          },
          {
            "op": "hit",
            "at": 0.32,
            "duration": 0.18,
            "anchor": "self",
            "x": 0.85,
            "y": 1.4,
            "radius": 0.8,
            "weight": 2.5,
            "hold": 0.15,
            "lift": 0,
            "push": "away",
            "fall": true
          },
          {
            "op": "effect",
            "at": 0.32,
            "duration": 0.28,
            "anchor": "self",
            "x": 0.85,
            "y": 1.4,
            "radius": 0.8,
            "fx": "lightning",
            "color": "#FFE66D"
          }
        ]
      },
      "bar2": {
        "name": "Maré Dourada",
        "color": "#D8A92D",
        "steps": [
          {
            "op": "pose",
            "at": 0,
            "duration": 0.55,
            "actor": "self",
            "pose": "cast"
          },
          {
            "op": "effect",
            "at": 0.18,
            "duration": 0.6,
            "anchor": "enemy",
            "x": 0,
            "y": 0.65,
            "radius": 1.3,
            "fx": "water",
            "color": "#D8A92D"
          },
          {
            "op": "hit",
            "at": 0.2,
            "duration": 0.2,
            "anchor": "enemy",
            "x": 0,
            "y": 0.65,
            "radius": 1.25,
            "weight": 2,
            "hold": 0,
            "lift": 8.5,
            "push": "away",
            "fall": true
          }
        ]
      },
      "details": {
        "shoes": "#1763C5",
        "shape": "oval",
        "curls": true,
        "glasses": "redondo"
      }
    }
  }
]
if(typeof module!=="undefined")module.exports=TrainingGuests
