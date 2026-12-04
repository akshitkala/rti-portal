import { NextResponse } from "next/server"; import { z } from "zod"; import { connectDb } from "@/lib/db"; import { Application, User } from "@/lib/models"; import { requireUser } from "@/lib/auth"; import { applicationScopeQuery, canManageApplication } from "@/lib/permissions"; import { errorResponse,reference } from "@/lib/http"; import { analyzeRequest } from "@/lib/ai"; import { audit } from "@/lib/audit";
const input=z.object({subject:z.string().trim().min(10).max(180),body:z.string().trim().min(30).max(12000),mobile:z.string().regex(/^[6-9]\d{9}$/).optional()});
export async function GET(){try{const user=await requireUser();await connectDb();const apps=await Application.find(applicationScopeQuery(user)).populate("citizen","name email").populate("assignedOfficer","name").populate("authority","name").populate("departmentId","name").sort({updatedAt:-1}).lean();const visible=user.role==="officer"?apps.filter(app=>canManageApplication(user,app)):apps;return NextResponse.json({applications:visible})}catch(e){return errorResponse(e)}}
export async function POST(req){try{const user=await requireUser(["citizen"]);const data=input.parse(await req.json());await connectDb();
let ai;let routing;
try{
  const result=await analyzeRequest(data.subject,data.body);
  routing=result;
  ai={summary:"Automatic department classification completed",keywords:[],classification:{department:result.department,authorityId:result.authorityId,departmentId:result.departmentId,confidence:result.confidence,reason:result.reason},manualDepartmentReview:result.manualDepartmentReview};
}catch{ai=undefined}
const manualReview=!ai||Boolean(routing?.manualDepartmentReview)||!routing?.departmentId||!routing?.authorityId;
const assignedAuthority=manualReview?undefined:routing.authorityId;
const assignedDepartmentId=manualReview?undefined:routing.departmentId;
const assignedDepartmentName=manualReview?undefined:routing.departmentName;
const applicant=await User.findById(user.id).select("name mobile");
let app;
for(let attempt=0;attempt<5;attempt++){
  try{
    app=await Application.create({reference:reference(),applicantName:applicant?.name||user.name,mobile:data.mobile||applicant?.mobile||"",subject:data.subject,description:data.body,body:data.body,authority:assignedAuthority,departmentId:assignedDepartmentId,department:assignedDepartmentName,category:routing?.department,recommendedDepartment:routing?.department,aiClassification:routing?.department,aiConfidence:routing?.confidence,aiReason:routing?.reason,manualDepartmentReview:manualReview,ai,citizen:user.id,status:assignedDepartmentId?"assigned":"submitted",timeline:[{status:"submitted",message:"Application submitted",actor:user.id}]});
    break;
  }catch(error){if(error?.code!==11000||attempt===4)throw error}
}
if(!manualReview&&app.authority&&app.departmentId&&app.assignedOfficer===undefined){
  const officer=await User.findOne({role:"officer",authority:app.authority,departmentId:app.departmentId}).select("_id").lean();
  if(officer){
    app.assignedOfficer=officer._id;
    app.timeline.push({status:app.status,message:"Application routed to an authorised department officer",actor:user.id});
    await app.save();
  }
}
await audit(user.id,"application.created","Application",app._id);return NextResponse.json({application:app},{status:201})}catch(e){return errorResponse(e)}}
