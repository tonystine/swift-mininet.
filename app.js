// SWIFT prototype: browser-only HASH command interpreter and MiniNet sample data.
const knowledge = [
  {id:"MN001",title:"Solar energy basics",category:"Energy",source:"SWIFT sample knowledge base",facts:["Solar panels convert sunlight into electrical energy using photovoltaic cells.","Solar energy is renewable because sunlight is naturally replenished.","Electricity generation varies with sunlight, weather, panel orientation and system design."],text:"Solar panels convert sunlight into electrical energy using photovoltaic cells. Solar energy is renewable because sunlight is naturally replenished. Electricity generation varies with sunlight, weather, panel orientation and system design."},
  {id:"MN002",title:"Wind energy basics",category:"Energy",source:"SWIFT sample knowledge base",facts:["Wind turbines convert the kinetic energy of moving air into electrical energy.","Wind power output depends on wind speed and turbine design.","Wind is a renewable energy resource."],text:"Wind turbines convert the kinetic energy of moving air into electrical energy. Wind power output depends on wind speed and turbine design. Wind is a renewable energy resource."},
  {id:"MN003",title:"Water cycle",category:"Earth science",source:"SWIFT sample knowledge base",facts:["The water cycle includes evaporation, condensation and precipitation.","Solar energy drives much of the water cycle.","Water changes state as it moves through the environment."],text:"The water cycle includes evaporation, condensation and precipitation. Solar energy drives much of the water cycle. Water changes state as it moves through the environment."},
  {id:"MN004",title:"Computer algorithms",category:"Computing",source:"SWIFT sample knowledge base",facts:["An algorithm is a defined sequence of steps for solving a problem.","Algorithms can be evaluated for correctness and efficiency.","Different algorithms can solve the same problem with different resource costs."],text:"An algorithm is a defined sequence of steps for solving a problem. Algorithms can be evaluated for correctness and efficiency. Different algorithms can solve the same problem with different resource costs."},
  {id:"MN005",title:"Data indexing",category:"Computing",source:"SWIFT sample knowledge base",facts:["An index helps a search system locate relevant records more quickly.","Indexes require storage and may need updating when data changes.","A search index can be built for words, fields or other features."],text:"An index helps a search system locate relevant records more quickly. Indexes require storage and may need updating when data changes."}
];
let lastResults = [];
const output = document.querySelector("#output");
const route = document.querySelector("#route");
const commandInput = document.querySelector("#command");

function show(items, note="") {
  output.replaceChildren();
  if (!items.length) { const p=document.createElement("p"); p.className="muted"; p.textContent="No matching records found in MiniNet."; output.append(p); return; }
  items.forEach(item => {
    const div=document.createElement("div"); div.className="result-item";
    const title=document.createElement("strong"); title.textContent=item.title;
    const meta=document.createElement("small"); meta.textContent=`${item.id} · ${item.category} · ${item.source}`;
    const desc=document.createElement("p"); desc.textContent=item.text;
    div.append(title,meta,desc); output.append(div);
  });
  if(note){const p=document.createElement("p");p.className="muted";p.textContent=note;output.append(p);}
}
function runCommand(raw) {
  const command=raw.trim();
  if(!command){return;}
  const search=command.match(/^Search\(["'](.+?)["']\)(?:\.offline\(\))?$/i);
  if(search){
    const q=search[1].toLowerCase();
    lastResults=knowledge.filter(item=>(item.title+" "+item.category+" "+item.text).toLowerCase().includes(q));
    route.textContent="SCA: direct keyword retrieval";
    show(lastResults,`Retrieved ${lastResults.length} record(s) from local MiniNet. No network request was made.`);
    return;
  }
  if(/^Arrange\(results\)\.ascending\(["']title["']\)$/i.test(command)){
    lastResults=[...lastResults].sort((a,b)=>a.title.localeCompare(b.title));
    route.textContent="SCA: deterministic sorting";
    show(lastResults,"Sorted alphabetically by title.");
    return;
  }
  if(/^Extract\(results\)\.facts\(\)$/i.test(command)){
    route.textContent="SCA: direct fact extraction";
    output.replaceChildren();
    if(!lastResults.length){output.textContent="No previous search results. Run a Search command first.";return;}
    lastResults.forEach(item=>item.facts.forEach(fact=>{const p=document.createElement("p");p.textContent="• "+fact;output.append(p);}));
    const note=document.createElement("p");note.className="muted";note.textContent="Facts are extracted from sample records; extraction does not independently verify truth.";output.append(note);
    return;
  }
  if(/^Skills\.list\(\)$/i.test(command)){
    route.textContent="SCA: capability registry";
    output.textContent="Active demo skills: Search · Arrange · Extract · Feedback. More skills can be added in later versions.";
    return;
  }
  route.textContent="SCA: command not recognised";
  output.textContent='I do not recognise that HASH command yet. Try Search("solar energy"), Arrange(results).ascending("title"), or Extract(results).facts().';
}
document.querySelector("#run").addEventListener("click",()=>runCommand(commandInput.value));
commandInput.addEventListener("keydown",e=>{if(e.key==="Enter")runCommand(commandInput.value);});
document.querySelectorAll(".example").forEach(btn=>btn.addEventListener("click",()=>{commandInput.value=btn.dataset.command;runCommand(btn.dataset.command);}));
document.querySelector("#send-feedback").addEventListener("click",()=>{
  const value=document.querySelector("#feedback").value.trim();
  const status=document.querySelector("#feedback-status");
  if(!value){status.textContent="Enter feedback first.";return;}
  const saved=JSON.parse(localStorage.getItem("swift-feedback")||"[]");
  saved.push({text:value,createdAt:new Date().toISOString()});
  localStorage.setItem("swift-feedback",JSON.stringify(saved));
  document.querySelector("#feedback").value="";
  status.textContent="Feedback saved in this browser. It is not yet used to train or change the system.";
});
