// SWIFT v0.2 — local MiniNet, safe arithmetic and dictionary cache.
const knowledge = [
  {id:"MN001",title:"Solar energy basics",category:"Energy",source:"SWIFT sample knowledge base",facts:["Solar panels convert sunlight into electrical energy using photovoltaic cells.","Solar energy is renewable because sunlight is naturally replenished.","Electricity generation varies with sunlight, weather, panel orientation and system design."],text:"Solar panels convert sunlight into electrical energy using photovoltaic cells. Solar energy is renewable because sunlight is naturally replenished. Electricity generation varies with sunlight, weather, panel orientation and system design."},
  {id:"MN002",title:"Wind energy basics",category:"Energy",source:"SWIFT sample knowledge base",facts:["Wind turbines convert the kinetic energy of moving air into electrical energy.","Wind power output depends on wind speed and turbine design.","Wind is a renewable energy resource."],text:"Wind turbines convert the kinetic energy of moving air into electrical energy. Wind power output depends on wind speed and turbine design."},
  {id:"MN003",title:"Water cycle",category:"Earth science",source:"SWIFT sample knowledge base",facts:["The water cycle includes evaporation, condensation and precipitation.","Solar energy drives much of the water cycle.","Water changes state as it moves through the environment."],text:"The water cycle includes evaporation, condensation and precipitation. Solar energy drives much of the water cycle."},
  {id:"MN004",title:"Computer algorithms",category:"Computing",source:"SWIFT sample knowledge base",facts:["An algorithm is a defined sequence of steps for solving a problem.","Algorithms can be evaluated for correctness and efficiency.","Different algorithms can solve the same problem with different resource costs."],text:"An algorithm is a defined sequence of steps for solving a problem. Algorithms can be evaluated for correctness and efficiency."},
  {id:"MN005",title:"Data indexing",category:"Computing",source:"SWIFT sample knowledge base",facts:["An index helps a search system locate relevant records more quickly.","Indexes require storage and may need updating when data changes."],text:"An index helps a search system locate relevant records more quickly. Indexes require storage and may need updating when data changes."}
];
let lastResults=[];
const $=s=>document.querySelector(s);
const output=$("#output"), route=$("#route"), commandInput=$("#command");

const MININET_KEY="swift-mininet-imports-v1";
function getImportedKnowledge(){try{return JSON.parse(localStorage.getItem(MININET_KEY)||"[]");}catch{return [];}}
function getAllKnowledge(){return [...knowledge,...getImportedKnowledge()];}
async function searchOnline(query){
  route.textContent="SCA: multi-source web search";
  output.textContent="Searching the wider web…";
  try{
    const response=await fetch("/api/search",{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({query})
    });
    const data=await response.json();
    if(!response.ok)throw Error(data.error||"Web search failed.");
    lastResults=(data.results||[]).map((item,index)=>({
      id:"WEB"+index,
      title:item.title,
      category:"Web search result",
      source:new URL(item.url).hostname,
      facts:[item.content],
      text:item.content,
      url:item.url,
      published_date:item.published_date
    }));
    output.replaceChildren();
    if(data.answer){
      const answer=document.createElement("p");
      answer.textContent=data.answer;
      output.append(answer);
    }
    show(lastResults,`Found ${lastResults.length} public web result(s). Results are from a web search index, not every page on the internet. Check original sources before relying on claims. Use Knowledge.add(results) to save these summaries in this browser's MiniNet.`);
    if(!lastResults.length)output.textContent="No results found. Try a different search phrase.";
  }catch(error){
    output.textContent=(error.message||"Online search failed.")+" If this is the first setup, check the Vercel API key configuration.";
    route.textContent="SCA: web search unavailable";
  }
}

function show(items,note=""){
  output.replaceChildren();
  if(!items.length){output.textContent="No matching records found in local MiniNet.";return;}
  items.forEach(item=>{
    const d=document.createElement("div");d.className="result-item";
    const t=document.createElement("strong");t.textContent=item.title;
    const m=document.createElement("small");m.textContent=`${item.id} · ${item.category} · ${item.source}`;
    const p=document.createElement("p");p.textContent=item.text;
    d.append(t,m,p);
    if(item.url){const a=document.createElement("a");a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Open source";a.className="source-link";d.append(a);}
    output.append(d);
  });
  if(note){const p=document.createElement("p");p.className="muted";p.textContent=note;output.append(p);}
}

// Arithmetic parser: never uses eval() or executes user-supplied JavaScript.
function calculateExpression(expression){
  const s=expression.replace(/\s+/g,"");
  if(!s || s.length>120) throw Error("Enter a calculation of up to 120 characters.");
  const tokens=s.match(/(?:\d+\.?\d*|\.\d+)|[()+\-*/%^]/g)||[];
  if(tokens.join("")!==s) throw Error("Use numbers, +, -, *, /, %, ^ and brackets only.");
  const values=[],ops=[];
  const precedence={"+":1,"-":1,"*":2,"/":2,"%":2,"^":3,"u-":4,"u+":4};
  const rightAssoc=new Set(["^","u-","u+"]);
  let prev="start";
  const apply=op=>{
    if(op==="u-"||op==="u+"){
      if(!values.length)throw Error("Incomplete expression.");
      const a=values.pop();values.push(op==="u-"?-a:a);return;
    }
    if(values.length<2)throw Error("Incomplete expression.");
    const b=values.pop(),a=values.pop();let r;
    if(op==="+")r=a+b;else if(op==="-")r=a-b;else if(op==="*")r=a*b;
    else if(op==="/"){if(b===0)throw Error("Cannot divide by zero.");r=a/b;}
    else if(op==="%"){if(b===0)throw Error("Cannot divide by zero.");r=a%b;}
    else if(op==="^")r=a**b;
    if(!Number.isFinite(r))throw Error("The result is outside the supported number range.");
    values.push(r);
  };
  for(const token of tokens){
    if(/^(?:\d+\.?\d*|\.\d+)$/.test(token)){
      if(prev==="number"||prev===")")throw Error("Missing operator.");
      values.push(Number(token));prev="number";continue;
    }
    if(token==="("){if(prev==="number"||prev===")")throw Error("Missing operator before bracket.");ops.push(token);prev="(" ;continue;}
    if(token===")"){
      if(prev==="operator"||prev==="start"||prev==="(")throw Error("Empty or incomplete brackets.");
      while(ops.length&&ops[ops.length-1]!=="(")apply(ops.pop());
      if(!ops.length)throw Error("Unmatched closing bracket.");
      ops.pop();prev=")";continue;
    }
    let op=token;
    if((op==="+"||op==="-")&&(prev==="start"||prev==="operator"||prev==="("))op="u"+op;
    else if(prev==="start"||prev==="operator"||prev==="(")throw Error("Unexpected operator.");
    while(ops.length&&ops[ops.length-1]!=="("&&
      (precedence[ops[ops.length-1]]>precedence[op]||
       (precedence[ops[ops.length-1]]===precedence[op]&&!rightAssoc.has(op)))) apply(ops.pop());
    ops.push(op);prev="operator";
  }
  if(prev==="operator"||prev==="(")throw Error("Expression is incomplete.");
  while(ops.length){const op=ops.pop();if(op==="(")throw Error("Unmatched opening bracket.");apply(op);}
  if(values.length!==1)throw Error("Could not evaluate that expression.");
  return values[0];
}
function calculateUI(raw){
  try{const result=calculateExpression(raw);$("#calc-result").textContent=Number(result.toPrecision(12)).toString();route.textContent="SCA: local arithmetic";return result;}
  catch(e){$("#calc-result").textContent=e.message;route.textContent="SCA: calculation error";return null;}
}

const DICT_KEY="swift-dictionary-cache-v1";
function getDictionaryCache(){try{return JSON.parse(localStorage.getItem(DICT_KEY)||"{}");}catch{return {};}}
function saveDictionaryEntry(word,data){const cache=getDictionaryCache();cache[word]=data;localStorage.setItem(DICT_KEY,JSON.stringify(cache));}
function renderDictionary(word,data,offline=false){
  const box=$("#word-result");box.replaceChildren();
  const title=document.createElement("h3");title.textContent=data.word||word;box.append(title);
  if(data.phonetic){const ph=document.createElement("div");ph.className="phonetic";ph.textContent=data.phonetic;box.append(ph);}
  let count=0;
  (data.meanings||[]).forEach(meaning=>(meaning.definitions||[]).slice(0,3).forEach(def=>{
    count++;const section=document.createElement("div");section.className="definition";
    const type=document.createElement("b");type.textContent=meaning.partOfSpeech||"Meaning";
    const p=document.createElement("p");p.textContent=def.definition||"";
    section.append(type,p);
    if(def.example){const ex=document.createElement("p");ex.className="muted";ex.textContent="Example: "+def.example;section.append(ex);}
    box.append(section);
  }));
  if(!count){const p=document.createElement("p");p.textContent="No definitions were supplied for this entry.";box.append(p);}
  const note=document.createElement("p");note.className="tiny";note.textContent=offline?"Loaded from this browser's saved dictionary cache.":"Retrieved online and saved in this browser for offline reuse.";box.append(note);
}
async function lookupWord(raw){
  const word=raw.trim().toLowerCase();
  if(!/^[a-z][a-z'-]{0,49}$/.test(word)){ $("#word-result").textContent="Enter one English word using letters, apostrophes or hyphens.";return; }
  const cache=getDictionaryCache();
  if(!navigator.onLine){
    if(cache[word]){renderDictionary(word,cache[word],true);route.textContent="SCA: local dictionary cache";}
    else $("#word-result").textContent="You're offline and this word has not been cached on this device yet.";
    return;
  }
  $("#word-result").textContent="Looking up "+word+"…";
  try{
    const response=await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/"+encodeURIComponent(word));
    if(!response.ok)throw Error(response.status===404?"No entry found for that word.":"Dictionary service is temporarily unavailable.");
    const entries=await response.json();
    const first=entries[0];
    const data={word:first.word||word,phonetic:first.phonetic||"",meanings:first.meanings||[]};
    saveDictionaryEntry(word,data);renderDictionary(word,data,false);route.textContent="SCA: dictionary retrieval";
  }catch(err){
    if(cache[word]){renderDictionary(word,cache[word],true);route.textContent="SCA: cached dictionary fallback";}
    else $("#word-result").textContent=err.message||"Could not reach the dictionary. Check your connection.";
  }
}
async function runCommand(raw){
  const command=raw.trim();if(!command)return;
  let m=command.match(/^Search\(["'](.+?)["']\)\.online\(\)$/i);
  if(m){await searchOnline(m[1]);return;}
  m=command.match(/^Search\(["'](.+?)["']\)(?:\.offline\(\))?$/i);
  if(m){const q=m[1].toLowerCase();lastResults=getAllKnowledge().filter(x=>(x.title+" "+x.category+" "+x.text).toLowerCase().includes(q));route.textContent="SCA: local keyword retrieval";show(lastResults,`Retrieved ${lastResults.length} record(s) from this browser's MiniNet. No network request was made.`);return;}
  if(/^Knowledge\.add\(results\)$/i.test(command)){
    if(!lastResults.length){route.textContent="SCA: MiniNet import";output.textContent="There are no current results to save. Run an online search first.";return;}
    const imported=getImportedKnowledge();const known=new Set(imported.map(x=>x.id));
    const fresh=lastResults.filter(x=>!known.has(x.id)).map(x=>({...x,category:x.category||"Imported",source:x.source||"Imported source"}));
    localStorage.setItem(MININET_KEY,JSON.stringify([...imported,...fresh]));
    route.textContent="SCA: MiniNet storage";output.textContent=`Saved ${fresh.length} new result(s) to this browser's MiniNet. They are available to offline searches on this device.`;return;
  }
  if(/^Arrange\(results\)\.ascending\(["']title["']\)$/i.test(command)){lastResults=[...lastResults].sort((a,b)=>a.title.localeCompare(b.title));route.textContent="SCA: deterministic sorting";show(lastResults,"Sorted alphabetically by title.");return;}
  if(/^Extract\(results\)\.facts\(\)$/i.test(command)){
    route.textContent="SCA: direct fact extraction";output.replaceChildren();
    if(!lastResults.length){output.textContent="Run a Search command first.";return;}
    lastResults.forEach(item=>item.facts.forEach(f=>{const p=document.createElement("p");p.textContent="• "+f;output.append(p);}));
    const n=document.createElement("p");n.className="muted";n.textContent="Extracted statements are not independently verified.";output.append(n);return;
  }
  m=command.match(/^Dictionary\(["']([a-zA-Z'-]+)["']\)$/i);
  if(m){$("#word-input").value=m[1];lookupWord(m[1]);return;}
  m=command.match(/^Calculate\(["'](.+?)["']\)$/i);
  if(m){$("#calc-input").value=m[1];calculateUI(m[1]);return;}
  if(/^Skills\.list\(\)$/i.test(command)){route.textContent="SCA: capability registry";output.textContent="Active: offline search · online Wikipedia search · MiniNet import · Arrange · Extract · Dictionary lookup/cache · Offline calculator · Feedback.";return;}
  route.textContent="SCA: command not recognised";output.textContent='Try Search("gold").online(), Search("solar energy").offline(), Knowledge.add(results), Dictionary("algorithm"), or Calculate("12*(8+2)").';
}
$("#run").addEventListener("click",()=>runCommand(commandInput.value));
commandInput.addEventListener("keydown",e=>{if(e.key==="Enter")runCommand(commandInput.value);});
document.querySelectorAll(".example").forEach(b=>b.addEventListener("click",()=>{commandInput.value=b.dataset.command;runCommand(b.dataset.command);}));
$("#lookup-word").addEventListener("click",()=>lookupWord($("#word-input").value));
$("#word-input").addEventListener("keydown",e=>{if(e.key==="Enter")lookupWord($("#word-input").value);});
$("#calculate").addEventListener("click",()=>calculateUI($("#calc-input").value));
$("#calc-input").addEventListener("keydown",e=>{if(e.key==="Enter")calculateUI($("#calc-input").value);});
$("#send-feedback").addEventListener("click",()=>{
  const value=$("#feedback").value.trim(),status=$("#feedback-status");
  if(!value){status.textContent="Enter feedback first.";return;}
  const saved=JSON.parse(localStorage.getItem("swift-feedback")||"[]");
  saved.push({text:value,createdAt:new Date().toISOString()});localStorage.setItem("swift-feedback",JSON.stringify(saved));
  $("#feedback").value="";status.textContent="Feedback saved in this browser. It does not train SWIFT yet.";
});
