import React, { useEffect, useRef, useState } from "react";
import {
  Alert, Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet,
  Text, View, Image, ImageBackground, useWindowDimensions
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { PLAYER_SPRITE, TOWN_MAP } from "./assets/graphics";

type Creature = { id:number; name:string; emoji:string; level:number; hp:number; maxHp:number; xp:number; type:string; power:number };
type Battle = { wild:Creature; log:string; turn:number };
type Save = { x:number; y:number; party:Creature[]; box:Creature[]; potions:number; balls:number; seen:number[]; caught:number[]; wins:number };

const SPECIES: Creature[] = [
  {id:1,name:"Bulbasaur",emoji:"🌱",level:3,hp:20,maxHp:20,xp:0,type:"PLANTA",power:5},
  {id:4,name:"Charmander",emoji:"🔥",level:3,hp:19,maxHp:19,xp:0,type:"FUEGO",power:6},
  {id:7,name:"Squirtle",emoji:"💧",level:3,hp:22,maxHp:22,xp:0,type:"AGUA",power:5},
  {id:16,name:"Pidgey",emoji:"🐦",level:2,hp:16,maxHp:16,xp:0,type:"VOLADOR",power:4},
  {id:10,name:"Caterpie",emoji:"🐛",level:2,hp:14,maxHp:14,xp:0,type:"BICHO",power:3},
  {id:25,name:"Pikachu",emoji:"⚡",level:4,hp:19,maxHp:19,xp:7,type:"ELÉCTRICO",power:7},
  {id:19,name:"Rattata",emoji:"🐭",level:3,hp:17,maxHp:17,xp:0,type:"NORMAL",power:5},
  {id:21,name:"Spearow",emoji:"🐦",level:3,hp:17,maxHp:17,xp:0,type:"VOLADOR",power:5},
  {id:23,name:"Ekans",emoji:"🐍",level:3,hp:18,maxHp:18,xp:0,type:"VENENO",power:5},
  {id:27,name:"Sandshrew",emoji:"🦔",level:3,hp:21,maxHp:21,xp:0,type:"TIERRA",power:5},
  {id:29,name:"Nidoran♀",emoji:"🐰",level:3,hp:18,maxHp:18,xp:0,type:"VENENO",power:5},
  {id:32,name:"Nidoran♂",emoji:"🐰",level:3,hp:18,maxHp:18,xp:0,type:"VENENO",power:5},
  {id:37,name:"Vulpix",emoji:"🦊",level:4,hp:20,maxHp:20,xp:0,type:"FUEGO",power:6},
  {id:39,name:"Jigglypuff",emoji:"🎤",level:3,hp:23,maxHp:23,xp:0,type:"NORMAL",power:4},
  {id:41,name:"Zubat",emoji:"🦇",level:3,hp:17,maxHp:17,xp:0,type:"VENENO",power:5},
  {id:43,name:"Oddish",emoji:"🌼",level:3,hp:19,maxHp:19,xp:0,type:"PLANTA",power:5},
  {id:46,name:"Paras",emoji:"🍄",level:3,hp:20,maxHp:20,xp:0,type:"BICHO",power:5},
  {id:48,name:"Venonat",emoji:"🪲",level:3,hp:20,maxHp:20,xp:0,type:"BICHO",power:5},
  {id:50,name:"Diglett",emoji:"🕳️",level:4,hp:15,maxHp:15,xp:0,type:"TIERRA",power:7},
  {id:52,name:"Meowth",emoji:"🐱",level:3,hp:18,maxHp:18,xp:0,type:"NORMAL",power:5},
  {id:54,name:"Psyduck",emoji:"🦆",level:4,hp:22,maxHp:22,xp:0,type:"AGUA",power:6},
  {id:56,name:"Mankey",emoji:"🐒",level:4,hp:20,maxHp:20,xp:0,type:"LUCHA",power:7},
  {id:58,name:"Growlithe",emoji:"🐕",level:4,hp:22,maxHp:22,xp:0,type:"FUEGO",power:7},
  {id:60,name:"Poliwag",emoji:"🐸",level:3,hp:19,maxHp:19,xp:0,type:"AGUA",power:5},
  {id:63,name:"Abra",emoji:"🦊",level:4,hp:15,maxHp:15,xp:0,type:"PSÍQUICO",power:8},
  {id:66,name:"Machop",emoji:"💪",level:4,hp:23,maxHp:23,xp:0,type:"LUCHA",power:7},
  {id:69,name:"Bellsprout",emoji:"🌿",level:3,hp:18,maxHp:18,xp:0,type:"PLANTA",power:5},
  {id:72,name:"Tentacool",emoji:"🪼",level:4,hp:20,maxHp:20,xp:0,type:"AGUA",power:6},
  {id:74,name:"Geodude",emoji:"🪨",level:4,hp:24,maxHp:24,xp:0,type:"ROCA",power:7},
  {id:77,name:"Ponyta",emoji:"🐎",level:5,hp:24,maxHp:24,xp:0,type:"FUEGO",power:8}
];
const MAP = [
"#############",
"#..r.c.r....#",
"#..r...r.g..#",
"#..r...r....#",
"#rrrrrrrrrrr#",
"#..g..r..g..#",
"#..g..r.....#",
"#.....r..g..#",
"#..g..rrrr..#",
"#.....r..m..#",
"#..g..r.....#",
"#############"
];
const clone = (c:Creature):Creature => ({...c});
const initial:Save = {x:2,y:2,party:[clone(SPECIES[1])],box:[],potions:3,balls:4,seen:[4],caught:[4],wins:0};

export default function App() {
  const { width } = useWindowDimensions();
  const [save,setSave] = useState<Save>(initial);
  const [battle,setBattle] = useState<Battle|null>(null);
  const [tab,setTab] = useState<"MAP"|"TEAM"|"DEX"|"BAG">("MAP");
  const [message,setMessage] = useState("¡Bienvenido a la Ruta Brasa! Explora la hierba alta.");
  const [loaded,setLoaded] = useState(false);
  const actionLock = useRef(false);
  const cell = Math.min(31, Math.floor((width-38)/13));
  const lead = save.party[0];

  useEffect(() => {
    AsyncStorage.getItem("pif-save-v1").then(raw => {
      if (raw) { try { const parsed = JSON.parse(raw) as Partial<Save>; setSave({...initial,...parsed,box:parsed.box??[]}); } catch { setSave(initial); } }
      setLoaded(true);
    }).catch(()=>setLoaded(true));
  }, []);
  useEffect(() => {
    if (loaded) AsyncStorage.setItem("pif-save-v1",JSON.stringify(save)).catch(()=>{});
  },[save,loaded]);

  const patchLead = (fn:(c:Creature)=>Creature) => setSave(s=>({...s,party:s.party.map((c,i)=>i===0?fn(c):c)}));
  const startBattle = () => {
    const pool = SPECIES.filter(c => !save.party.some(p => p.id === c.id));
    const base = clone(pool[Math.floor(Math.random()*pool.length)] ?? SPECIES[3]);
    const level = 2 + Math.floor(Math.random()*3);
    const wild = {...base,level,maxHp:base.maxHp+level*2,hp:base.maxHp+level*2,power:base.power+Math.floor(level/2)};
    setSave(s=>({...s,seen:s.seen.includes(wild.id)?s.seen:[...s.seen,wild.id]}));
    setBattle({wild,log:`¡Un ${wild.name} salvaje apareció!`,turn:0});
  };
  const move = (dx:number,dy:number) => {
    if (battle) return;
    const nx=Math.max(1,Math.min(11,save.x+dx)), ny=Math.max(1,Math.min(10,save.y+dy));
    if (["#","w","c","m"].includes(MAP[ny]?.[nx] ?? "#")) { setMessage("Un obstáculo bloquea el camino."); return; }
    setSave(s=>({...s,x:nx,y:ny}));
    if (nx===6 && ny===1) {
      setSave(s=>({...s,party:s.party.map(c=>({...c,hp:c.maxHp}))}));
      setMessage("Centro Pokémon: ¡tu equipo está completamente recuperado!");
    } else if (MAP[ny]?.[nx]==="g" && Math.random()<0.27) startBattle();
    else setMessage("La brisa mueve la hierba. Sigue explorando.");
  };
  const finishWin = (wild:Creature) => {
    const xp=wild.level*8;
    setSave(s=>({...s,wins:s.wins+1,party:s.party.map((c,i)=>{
      if(i!==0)return c;
      let next={...c,xp:c.xp+xp};
      while(next.xp>=next.level*12){next.xp-=next.level*12;next.level+=1;next.maxHp+=4;next.hp=Math.min(next.maxHp,next.hp+8);next.power+=1;}
      return next;
    })}));
    setBattle(null); setMessage(`¡Victoria! ${lead.name} ganó ${xp} EXP.`);
    actionLock.current=false;
  };
  const enemyTurn = (current:Battle, playerHp:number, previousLog:string) => {
    const active=save.party[0];
    if(!active){setBattle(null);actionLock.current=false;return;}
    const damage=Math.max(1,current.wild.power-Math.floor(active.level/3));
    const hp=Math.max(0,playerHp-damage);
    setSave(s=>({...s,party:s.party.map((c,i)=>i===0?{...c,hp}:c)}));
    if(hp===0){
      setBattle(null);
      setMessage(`${active.name} se debilitó. El Centro Pokémon recuperó a tu equipo.`);
      setSave(s=>({...s,party:s.party.map(c=>({...c,hp:Math.max(1,Math.floor(c.maxHp/2))}))}));
    } else {
      setBattle({...current,turn:current.turn+1,log:`${previousLog} ${current.wild.name} contraatacó: -${damage} PS.`});
    }
    actionLock.current=false;
  };
  const attack = () => {
    if(!battle||!lead||actionLock.current)return;
    actionLock.current=true;
    const damage=Math.max(2,lead.power+(lead.level>=5?3:0)+Math.floor(Math.random()*4));
    const hp=Math.max(0,battle.wild.hp-damage);
    if(hp===0){finishWin(battle.wild);return;}
    const next={...battle,wild:{...battle.wild,hp},log:`${lead.name} usó Placaje. ¡${damage} de daño!`};
    enemyTurn(next,lead.hp,next.log);
  };
  const potion = () => {
    if(!battle||!lead||save.potions<1||lead.hp===lead.maxHp||actionLock.current)return;
    actionLock.current=true;
    const healed=Math.min(lead.maxHp,lead.hp+18);
    setSave(s=>({...s,potions:s.potions-1,party:s.party.map((c,i)=>i===0?{...c,hp:healed}:c)}));
    enemyTurn(battle,healed,"Usaste una Poción. ¡Recuperaste PS!");
  };
  const capture = () => {
    if(!battle||!lead||save.balls<1||actionLock.current)return;
    actionLock.current=true;
    const chance=0.28+(1-battle.wild.hp/battle.wild.maxHp)*0.62;
    setSave(s=>({...s,balls:Math.max(0,s.balls-1)}));
    if(Math.random()<chance){
      const caught={...battle.wild,hp:battle.wild.maxHp};
      setSave(s=>({...s,party:s.party.length<6?[...s.party,caught]:s.party,box:s.party.length<6?s.box:[...s.box,caught],caught:s.caught.includes(caught.id)?s.caught:[...s.caught,caught.id]}));
      setMessage(`¡${caught.name} fue capturado!${save.party.length>=6?" Fue enviado a la caja del PC.":""}`);
      setBattle(null);
      actionLock.current=false;
    } else {
      enemyTurn(battle,lead.hp,"¡La Poké Ball se abrió! El Pokémon escapó.");
    }
  };
  const run = () => {
    if(actionLock.current)return;
    actionLock.current=true; setBattle(null); setMessage("Escapaste del combate. ¡A seguir explorando!");
    actionLock.current=false;
  };
  const reset = () => Alert.alert("Nueva partida","¿Borrar el progreso y empezar de nuevo?",[{text:"Cancelar",style:"cancel"},{text:"Borrar",style:"destructive",onPress:()=>{setSave(initial);setBattle(null);setMessage("Una nueva aventura comienza.");}}]);
  const tileColor=(t:string)=>t==="#"?"#28553b":t==="g"?"#69a84c":t==="r"?"#d7b879":t==="c"||t==="m"?"#b9d0d4":"#83bf67";
  const tileMark=(t:string,x:number,y:number)=>t==="#"?"🌳":t==="g"?"🌾":t==="c"?"🏥":t==="m"?"🏪":t==="r"?((x+y)%4===0?"▫":""):((x*7+y*3)%11===0?"🌼":(x+y)%7===0?"🪨":"");

  return <SafeAreaView style={styles.safe}>
    <StatusBar barStyle="light-content"/>
    <View style={styles.top}><View><Text style={styles.logo}>POKÉPLAY <Text style={styles.fire}>IN FIRE</Text></Text><Text style={styles.sub}>REGIÓN DE KANTO · DEMO 0.2</Text></View><View style={styles.badge}><Text style={styles.badgeText}>RUTA 01</Text></View></View>
    <View style={styles.hud}><Text style={styles.hudText}>🧢 ENTRENADOR</Text><Text style={styles.hudText}>🏅 {save.wins} victorias</Text><Text style={styles.hudText}>💰 {250+save.wins*35}₽</Text></View>
    <Pressable style={styles.donate} onPress={()=>Alert.alert("Apoyá POKÉPLAY IN FIRE","¡Gracias por querer apoyar el desarrollo! Las donaciones todavía no están habilitadas. Esta opción avisará cuando exista un método oficial y seguro.")}><Text style={styles.donateText}>❤️ DONACIÓN PARA MEJORAR EL JUEGO</Text></Pressable>
    {battle ? <View style={styles.battle}>
      <View style={styles.battleSky}><Text style={styles.encounter}>¡ENCUENTRO SALVAJE!</Text><Text style={styles.wildSprite}>{battle.wild.emoji}</Text><Text style={styles.creatureName}>{battle.wild.name} <Text style={styles.level}>Nv. {battle.wild.level}</Text></Text><View style={styles.hpTrack}><View style={[styles.hpFill,{width:`${100*battle.wild.hp/battle.wild.maxHp}%`,backgroundColor:"#79d66c"}]}/></View><Text style={styles.hpLabel}>PS {battle.wild.hp}/{battle.wild.maxHp}</Text></View>
      <View style={styles.playerPanel}><Image source={{uri:`data:image/webp;base64,${PLAYER_SPRITE}`}} resizeMode="contain" style={styles.playerSpriteImage}/><View style={{flex:1}}><Text style={styles.creatureName}>{lead?.name} <Text style={styles.level}>Nv. {lead?.level}</Text></Text><View style={styles.hpTrack}><View style={[styles.hpFill,{width:`${100*(lead?.hp??0)/(lead?.maxHp??1)}%`,backgroundColor:"#73d46b"}]}/></View><Text style={styles.hpLabel}>PS {lead?.hp}/{lead?.maxHp}</Text></View></View>
      <View style={styles.dialog}><Text style={styles.dialogText}>{battle.log}</Text></View>
      <View style={styles.actions}><Action label="⚔ ATACAR" onPress={attack} primary/><Action label={`🧪 POCIÓN (${save.potions})`} onPress={potion} disabled={save.potions<1||lead.hp===lead.maxHp}/><Action label={`🔴 CAPTURAR (${save.balls})`} onPress={capture} disabled={save.balls<1}/><Action label="↗ HUIR" onPress={run}/></View>
    </View> : <View style={styles.world}>
      <View style={styles.mapFrame}><View style={styles.mapHeader}><View><Text style={styles.mapTitle}>🌲 PUEBLO BRASA</Text><Text style={styles.mapHint}>REGIÓN KANTO · RUTA 01</Text></View><View style={styles.weather}><Text style={styles.weatherText}>☀ 24°</Text></View></View>
        <ImageBackground source={{uri:`data:image/webp;base64,${TOWN_MAP}`}} resizeMode="cover" style={styles.overworldArt}>
          <View style={styles.artTint}/>
          <Image source={{uri:`data:image/webp;base64,${PLAYER_SPRITE}`}} resizeMode="contain" style={{position:"absolute",left:`${(save.x/12)*100}%`,top:`${(save.y/11)*100}%`,width:30,height:42,transform:[{translateX:-15},{translateY:-21}]}}/>
          <View style={styles.mapCoordinates}><Text style={styles.mapCoordinatesText}>PUEBLO BRASA · {save.x+1},{save.y+1}</Text></View>
        </ImageBackground>
        <View style={styles.mapLegend}><Text style={styles.legendText}>🧢 VOS</Text><Text style={styles.legendText}>🌾 HIERBA ALTA</Text><Text style={styles.legendText}>🏥 CENTRO</Text><Text style={styles.legendText}>🏪 TIENDA</Text></View>
      </View>
      <View style={styles.controls}><View style={styles.dpad}><View/><Pad label="▲" onPress={()=>move(0,-1)}/><View/><Pad label="◀" onPress={()=>move(-1,0)}/><Pad label="●" onPress={()=>setMessage("Elegí una dirección para caminar.")} muted/><Pad label="▶" onPress={()=>move(1,0)}/><View/><Pad label="▼" onPress={()=>move(0,1)}/><View/></View><View style={styles.controlText}><Text style={styles.controlTitle}>CONTROLES</Text><Text style={styles.controlHint}>Usá las flechas para caminar y encontrar Pokémon en la hierba.</Text><Text style={styles.message}>{message}</Text></View></View>
    </View>}
    <View style={styles.bottomNav}>{(["MAP","TEAM","DEX","BAG"] as const).map((v)=><Pressable key={v} onPress={()=>setTab(v)} style={[styles.navItem,tab===v&&styles.navActive]}><Text style={[styles.navText,tab===v&&styles.navTextActive]}>{v==="MAP"?"🗺":v==="TEAM"?"👥":v==="DEX"?"📕":"🎒"} {v==="MAP"?"MAPA":v==="TEAM"?"EQUIPO":v==="DEX"?"POKÉDEX":"MOCHILA"}</Text></Pressable>)}</View>
    {tab!=="MAP"&&!battle&&<View style={styles.overlay}><View style={styles.sheet}><View style={styles.sheetHead}><Text style={styles.sheetTitle}>{tab==="TEAM"?"TU EQUIPO":tab==="DEX"?"POKÉDEX":"MOCHILA"}</Text><Pressable onPress={()=>setTab("MAP")}><Text style={styles.close}>✕</Text></Pressable></View>
      <ScrollView style={{maxHeight:260}}>{tab==="TEAM"?save.party.map((c,i)=><Pressable onPress={()=>{if(c.hp>0){setSave(s=>({...s,party:[c,...s.party.filter((_,j)=>j!==i)]}));setMessage(c.name+" ahora lidera el equipo.");}}} key={c.id+"-"+i} style={styles.listRow}><Text style={styles.listEmoji}>{c.emoji}</Text><View style={{flex:1}}><Text style={styles.listName}>{c.name} · Nv. {c.level}</Text><Text style={styles.listSub}>{c.type} · PS {c.hp}/{c.maxHp} · {c.xp} EXP</Text></View></Pressable>):tab==="DEX"?SPECIES.map(c=><View key={c.id} style={styles.listRow}><Text style={styles.listEmoji}>{save.seen.includes(c.id)?c.emoji:"❔"}</Text><View style={{flex:1}}><Text style={styles.listName}>{save.seen.includes(c.id)?c.name:"Pokémon desconocido"}</Text><Text style={styles.listSub}>N.º {String(c.id).padStart(3,"0")} · {save.caught.includes(c.id)?"CAPTURADO":save.seen.includes(c.id)?"VISTO":"NO REGISTRADO"}</Text></View></View>):<><View style={styles.listRow}><Text style={styles.listEmoji}>🧪</Text><View style={{flex:1}}><Text style={styles.listName}>Pociones × {save.potions}</Text><Text style={styles.listSub}>Recuperan 18 PS durante un combate.</Text></View></View><View style={styles.listRow}><Text style={styles.listEmoji}>🔴</Text><View style={{flex:1}}><Text style={styles.listName}>Poké Balls × {save.balls}</Text><Text style={styles.listSub}>Captura Pokémon salvajes debilitados.</Text></View></View><Pressable style={styles.reset} onPress={reset}><Text style={styles.resetText}>REINICIAR PARTIDA</Text></Pressable></>}</ScrollView>
    </View></View>}
    <Text style={styles.footer}>{loaded?"GUARDADO AUTOMÁTICO ACTIVADO":"CARGANDO PARTIDA…"} · FAN GAME NO OFICIAL</Text>
  </SafeAreaView>;
}

function Pad({label,onPress,muted=false}:{label:string;onPress:()=>void;muted?:boolean}){return <Pressable onPress={onPress} style={({pressed})=>[styles.pad,{opacity: pressed ? 0.55 : 1,backgroundColor:muted?"#263640":"#365064"}]}><Text style={styles.padText}>{label}</Text></Pressable>}
function Action({label,onPress,primary=false,disabled=false}:{label:string;onPress:()=>void;primary?:boolean;disabled?:boolean}){return <Pressable disabled={disabled} onPress={onPress} style={[styles.action,{backgroundColor:primary?"#e56d3e":"#263b4b",opacity: disabled ? 0.4 : 1}]}><Text style={styles.actionText}>{label}</Text></Pressable>}

const styles=StyleSheet.create({
 safe:{flex:1,backgroundColor:"#101a23",paddingHorizontal:14,paddingTop:8},
 top:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:10},
 logo:{fontSize:23,fontWeight:"900",color:"#f8f3dc",letterSpacing:1.5,textShadowColor:"#101820",textShadowRadius:4},fire:{color:"#ff9b54"},sub:{fontSize:9,color:"#a7c5a0",letterSpacing:2,marginTop:2},
 badge:{backgroundColor:"#263b4b",borderColor:"#496276",borderWidth:1,borderRadius:7,paddingHorizontal:10,paddingVertical:7},badgeText:{color:"#d8e4e7",fontWeight:"800",fontSize:10},
 hud:{flexDirection:"row",justifyContent:"space-between",backgroundColor:"#1a2a36",padding:10,borderRadius:9,marginBottom:10},hudText:{fontSize:10,color:"#c8d8d9",fontWeight:"800"},
 donate:{backgroundColor:"#563b42",borderColor:"#a65b5b",borderWidth:1,borderRadius:8,paddingVertical:8,alignItems:"center",marginBottom:9},donateText:{color:"#ffe7e2",fontSize:10,fontWeight:"900",letterSpacing:.5},
 world:{flex:1},mapFrame:{backgroundColor:"#1c2c36",borderWidth:3,borderColor:"#718b66",borderRadius:9,overflow:"hidden",shadowColor:"#000",shadowOpacity:.3,shadowRadius:8,elevation:5},
 mapHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingHorizontal:12,paddingTop:10,paddingBottom:6,backgroundColor:"#253d39"},mapTitle:{color:"#fff4d7",fontWeight:"900",fontSize:13,letterSpacing:1},mapHint:{color:"#b4d1a4",fontSize:8,letterSpacing:1,marginTop:2},weather:{backgroundColor:"#365447",paddingHorizontal:9,paddingVertical:5,borderRadius:5,borderWidth:1,borderColor:"#87a77b"},weatherText:{color:"#fff1c8",fontSize:10,fontWeight:"900"},
 tile:{alignItems:"center",justifyContent:"center",borderWidth:.45,borderColor:"rgba(28,67,42,.25)"},hero:{width:"94%",height:"94%",alignItems:"center",justifyContent:"center",backgroundColor:"#f3d36b",borderRadius:4,borderWidth:1,borderColor:"#754b39",position:"relative"},heroHat:{position:"absolute",top:1,width:"76%",height:"28%",backgroundColor:"#d94c45",borderRadius:3,borderWidth:1,borderColor:"#642c35"},heroFace:{position:"absolute",top:"29%",width:"48%",height:"31%",backgroundColor:"#f4c18a",borderRadius:3},heroBody:{position:"absolute",bottom:1,width:"60%",height:"32%",backgroundColor:"#345b91",borderRadius:2},
 mapLegend:{flexDirection:"row",justifyContent:"space-around",paddingVertical:8,backgroundColor:"#17252e"},legendText:{fontSize:9,color:"#c8d7cc"},
 controls:{flexDirection:"row",alignItems:"center",justifyContent:"space-around",paddingVertical:12},dpad:{width:150,flexDirection:"row",flexWrap:"wrap",justifyContent:"center",alignItems:"center",gap:3},pad:{width:45,height:42,borderRadius:8,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#5d7789"},padText:{fontSize:20,color:"#f4f3e9",fontWeight:"900"},
 controlText:{flex:1,paddingLeft:12},controlTitle:{color:"#f1a06b",fontSize:11,fontWeight:"900",letterSpacing:1},controlHint:{color:"#b4c4c9",fontSize:10,lineHeight:15,marginTop:5},message:{color:"#e8dfc7",fontSize:10,lineHeight:15,marginTop:7},
 bottomNav:{flexDirection:"row",backgroundColor:"#1a2a36",borderRadius:10,padding:4,marginTop:4},navItem:{flex:1,alignItems:"center",paddingVertical:10,borderRadius:7},navActive:{backgroundColor:"#344e60"},navText:{color:"#8299a5",fontSize:9,fontWeight:"900"},navTextActive:{color:"#fff"},
 footer:{textAlign:"center",fontSize:8,color:"#607785",paddingVertical:8,letterSpacing:1},
 battle:{flex:1,backgroundColor:"#1b2c38",borderRadius:12,borderWidth:2,borderColor:"#405767",padding:12},battleSky:{backgroundColor:"#b7d8bd",borderRadius:8,padding:12,alignItems:"center",minHeight:210,justifyContent:"center"},encounter:{color:"#315143",fontSize:10,fontWeight:"900",letterSpacing:2},wildSprite:{fontSize:80,marginVertical:8},creatureName:{fontSize:16,fontWeight:"900",color:"#1b2b35"},level:{fontSize:11,color:"#617581"},hpTrack:{height:8,backgroundColor:"#61716c",borderRadius:8,overflow:"hidden",marginTop:7},hpFill:{height:"100%",borderRadius:8},hpLabel:{fontSize:9,color:"#334c45",alignSelf:"flex-end",marginTop:3},
 playerPanel:{flexDirection:"row",alignItems:"center",gap:12,padding:12,backgroundColor:"#d8e3d5",borderRadius:8,marginTop:10},playerSprite:{fontSize:45},playerSpriteImage:{width:54,height:64},overworldArt:{width:"100%",aspectRatio:420/202,position:"relative",overflow:"hidden",borderTopWidth:2,borderBottomWidth:2,borderColor:"#d5d6a0"},artTint:{...StyleSheet.absoluteFill,backgroundColor:"rgba(19,46,30,.06)"},mapCoordinates:{position:"absolute",bottom:5,left:6,backgroundColor:"rgba(20,42,38,.82)",paddingHorizontal:7,paddingVertical:4,borderRadius:3},mapCoordinatesText:{color:"#fff2d1",fontSize:8,fontWeight:"900",letterSpacing:1},dialog:{padding:12,backgroundColor:"#10202a",borderRadius:8,marginTop:10,minHeight:56,justifyContent:"center"},dialogText:{color:"#f3f2e8",fontWeight:"700",fontSize:13,lineHeight:18},actions:{flexDirection:"row",flexWrap:"wrap",gap:8,marginTop:12},action:{width:"48%",minHeight:48,borderRadius:8,justifyContent:"center",alignItems:"center",borderWidth:1,borderColor:"#4d6675"},actionText:{fontSize:10,fontWeight:"900",color:"#fff",textAlign:"center"},
 overlay:{position:"absolute",top:115,bottom:30,left:0,right:0,backgroundColor:"rgba(5,12,18,.86)",justifyContent:"center",padding:12},sheet:{backgroundColor:"#1b2c38",borderColor:"#536c7a",borderWidth:1,borderRadius:12,padding:14},sheetHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:10},sheetTitle:{color:"#f3eee1",fontSize:15,fontWeight:"900",letterSpacing:1},close:{color:"#f17a48",fontSize:20,fontWeight:"900"},listRow:{flexDirection:"row",alignItems:"center",paddingVertical:10,borderBottomWidth:1,borderBottomColor:"#334957",gap:10},listEmoji:{fontSize:30,width:42,textAlign:"center"},listName:{color:"#f3eee1",fontWeight:"900",fontSize:13},listSub:{color:"#a3b7c0",fontSize:10,marginTop:3},reset:{backgroundColor:"#9b443b",padding:12,borderRadius:8,alignItems:"center",marginTop:14},resetText:{color:"#fff",fontWeight:"900",fontSize:11}
});