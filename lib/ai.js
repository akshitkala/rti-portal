import OpenAI from "openai";
import { connectDb } from "@/lib/db";
import { Application, Authority, Department } from "@/lib/models";
import { DRAFT_ALLOWED_STATUSES } from "@/lib/workflow";
import { selectEvidenceDocuments } from "@/lib/documents";

const client=()=>{const key=process.env.OPENROUTER_API_KEY;if(!key)throw new Error("AI service is not configured");return new OpenAI({apiKey:key,baseURL:"https://openrouter.ai/api/v1",timeout:25000})};
export async function createEmbedding(text){return []}

async function getActiveRoutingChoices(){
  await connectDb();
  const activeAuthorities=await Authority.find({active:true}).select("name subjectTags").lean();
  const authorityMap=new Map(activeAuthorities.map(a=>[String(a._id),a]));
  const activeDepartments=await Department.find({active:true,authority:{$in:activeAuthorities.map(a=>a._id)}}).select("name description authority").lean();
  return activeDepartments
    .map(d=>{const auth=authorityMap.get(String(d.authority));return auth?{departmentId:String(d._id),departmentName:d.name,description:d.description||"",authorityId:String(auth._id),authorityName:auth.name,tags:auth.subjectTags||[]}:null})
    .filter(Boolean);
}

function buildRoutingResult(choiceMap,data){
  const confidence=Math.max(0,Math.min(1,Number(data.confidence)||0));
  const match=data.departmentId?choiceMap.get(String(data.departmentId)):null;
  if(!match){
    return {authorityId:undefined,departmentId:undefined,department:"Other / Unclassified",confidence,reason:String(data.reason||"The request requires manual department review").slice(0,500),manualDepartmentReview:true};
  }
  return {
    authorityId:match.authorityId,
    authorityName:match.authorityName,
    departmentId:match.departmentId,
    department:`${match.authorityName} — ${match.departmentName}`,
    departmentName:match.departmentName,
    confidence,
    reason:String(data.reason||"Matched active department").slice(0,500),
    manualDepartmentReview:confidence<0.7,
  };
}

export async function analyzeRequest(subject,body){
  const choices=await getActiveRoutingChoices();

  if(choices.length===0){
    return {authorityId:undefined,departmentId:undefined,department:"Other / Unclassified",confidence:0,reason:"No active authorities or departments configured for automatic routing",manualDepartmentReview:true};
  }

  const choiceMap=new Map(choices.map(c=>[c.departmentId,c]));
  const catalog=choices.map(c=>`id=${c.departmentId} | authority="${c.authorityName}" | department="${c.departmentName}"${c.tags.length?` | tags=[${c.tags.join(", ")}]`:""}${c.description?` | desc="${c.description}"`:""}`).join("\n");
  const prompt=`Classify this RTI application into at most one active department from the list below.\nSubject: ${subject.slice(0,180)}\nDescription: ${body.slice(0,12000)}\nActive departments:\n${catalog}\nReturn strict JSON: {"departmentId":"<id or null>","confidence":0.0,"reason":"..."}`;

  const ai=client();
  const r=await ai.chat.completions.create({
    model:process.env.OPENROUTER_MODEL||"openai/gpt-4o-mini",
    temperature:0.1,
    max_tokens:180,
    messages:[{role:"system",content:"You classify Indian RTI requests using only the provided active database departments. Never invent IDs, departments, or legal facts. Return only valid JSON."},{role:"user",content:prompt}],
    response_format:{type:"json_object"}
  });
  const data=JSON.parse(r.choices[0].message.content||"{}");
  return buildRoutingResult(choiceMap,data);
}

export async function assistCitizenRequest(subject,body){
  const choices=await getActiveRoutingChoices();
  const choiceMap=new Map(choices.map(c=>[c.departmentId,c]));
  const catalog=choices.length
    ? choices.map(c=>`id=${c.departmentId} | authority="${c.authorityName}" | department="${c.departmentName}"${c.tags.length?` | tags=[${c.tags.join(", ")}]`:""}${c.description?` | desc="${c.description}"`:""}`).join("\n")
    : "None available";

  const prompt=`Help an Indian citizen refine their RTI request for clarity and specificity without inventing facts, and suggest at most one active department from the list below.\nOriginal subject: ${subject.slice(0,180)}\nOriginal request: ${body.slice(0,12000)}\nActive departments:\n${catalog}\nReturn strict JSON: {"suggestedSubject":"...","suggestedBody":"...","departmentId":"<id or null>","confidence":0.0,"reason":"..."}`;

  const ai=client();
  const r=await ai.chat.completions.create({
    model:process.env.OPENROUTER_MODEL||"openai/gpt-4o-mini",
    temperature:0.2,
    max_tokens:700,
    messages:[{role:"system",content:"You help citizens clarify Indian RTI requests without inventing facts, dates, names, or legal claims, and suggest at most one matching active database department. Return only valid JSON."},{role:"user",content:prompt}],
    response_format:{type:"json_object"}
  });
  const data=JSON.parse(r.choices[0].message.content||"{}");
  const suggestedSubject=String(data.suggestedSubject||subject).trim().slice(0,180)||subject.trim().slice(0,180);
  const suggestedBody=String(data.suggestedBody||body).trim().slice(0,12000)||body.trim().slice(0,12000);
  const routing=choices.length===0
    ? {authorityId:undefined,departmentId:undefined,department:"Other / Unclassified",confidence:0,reason:"No active authorities or departments configured for automatic routing",manualDepartmentReview:true}
    : buildRoutingResult(choiceMap,data);

  return {
    available:true,
    advisory:"AI suggestions are advisory only. Review and edit before submitting.",
    rewrite:{subject:suggestedSubject,body:suggestedBody},
    routing,
  };
}

export async function generateDraft(applicationId,{force=false}={}){
  await connectDb();
  const app=await Application.findById(applicationId);
  if(!app)throw new Error("Application not found");
  if(!DRAFT_ALLOWED_STATUSES.includes(app.status))throw new Error(`AI draft generation is not allowed in status ${app.status}`);
  if(app.officialResponse?.body)throw new Error("Issued responses are immutable");
  if(app.ai?.draft&&!force)return app;
  const evidenceDocs=selectEvidenceDocuments(app);
  const documents=evidenceDocs.map(doc=>`[${doc.originalName}] ${doc.extractedText.slice(0,3000)}`).join("\n");
  const r=await client().chat.completions.create({
    model:process.env.OPENROUTER_MODEL||"openai/gpt-4o-mini",
    temperature:0.2,
    max_tokens:1200,
    messages:[
      {role:"system",content:"Draft a formal preliminary RTI response using only the application and officer-supplied/document evidence below. Do not invent facts or documents. Clearly state unavailable information and officer/legal input needed. Identify potentially applicable RTI Act Section 8(1)/9 exemptions and Section 10 severability considerations for PIO review, but do not claim legal verification and never automatically refuse a request."},,
      {role:"user",content:`Subject: ${app.subject}\nDepartment: ${app.department||app.recommendedDepartment||"Other / Unclassified"}\nCitizen query: ${app.body}\nSupporting documents: ${documents||"None available"}\n\nWrite the draft only.`}
    ]
  });
  const draft=r.choices[0].message.content||"";
  app.ai={...(app.ai||{}),draft,sources:evidenceDocs.map(doc=>doc.originalName)};
  app.status="draft_ready";
  await app.save();
  return app;
}
