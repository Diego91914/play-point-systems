import { useEffect, useState } from "react";
import { lookup, type Course } from "./shotCaddy";

export default function CoursePicker({count,onChange}:{count:number;onChange:(course:Course,layout:string)=>void}) {
  const [name,setName]=useState("");
  const [selected,setSelected]=useState<Course>();
  const [matches,setMatches]=useState<Course[]>([]);
  const [layout,setLayout]=useState("WHITE");
  const [message,setMessage]=useState("");
  useEffect(()=>{
    let active=true;
    const fallback={name:name.trim() || "Practice round",id:"custom"};
    onChange(selected ?? fallback,layout);
    const timer=setTimeout(async()=>{
      try {
        if(selected){
          const pars=await lookup(selected,layout,count);
          if(active){
            onChange({...selected,pars},layout);
            setMessage(pars ? "Check the par on each hole." : "No layout found. Adjust par as you play.");
          }
        } else if(name.trim().length>=2){
          const params=new URLSearchParams({query:name.trim(),sport:"disc_golf",limit:"6"});
          const response=await fetch("/api/courses/search?"+params);
          if(!response.ok) throw Error();
          const {courses}=await response.json();
          if(active){
            setMatches(courses);
            setMessage(courses.length ? "Choose a course or keep your own name." : "Custom course · Set par as you play.");
          }
        }
      } catch { if(active) setMessage("Course data unavailable. You can set par as you play."); }
    },300);
    return ()=>{active=false;clearTimeout(timer)};
  },[name,selected,count,layout,onChange]);
  return <>
    <label>Course<input maxLength={90} value={name} placeholder="Search or enter a course" onChange={e=>{
      setName(e.target.value);setMatches([]);setSelected(undefined);setMessage("");
    }}/></label>
    {matches.map(c=><button type="button" key={c.id} onClick={()=>{
      setName(c.name);setSelected(c);setMatches([]);setMessage("Looking up pars…");
    }}>{c.name}</button>)}
    {selected && <label>Layout <select value={layout} onChange={e=>setLayout(e.target.value)}>
      {["RED","WHITE","BLUE","GOLD"].map(l=><option key={l}>{l}</option>)}
    </select></label>}
    <small role="status">{message}</small>
  </>;
}
