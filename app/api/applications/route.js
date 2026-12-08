import { NextResponse } from "next/server"; import mongoose from "mongoose"; import { z } from "zod"; import { connectDb } from "@/lib/db"; import { Application, Authority, Department, User } from "@/lib/models"; import { requireUser } from "@/lib/auth"; import { applicationScopeQuery, canManageApplication } from "@/lib/permissions"; import { sanitizeApplicationForUser } from "@/lib/documents"; import { computeDeadlineState } from "@/lib/deadlines"; import { errorResponse,reference } from "@/lib/http"; import { analyzeRequest } from "@/lib/ai"; import { resolveCitizenRouting } from "@/lib/citizen-routing"; import { audit } from "@/lib/audit";
const input=z.object({subject:z.string().trim().min(10).max(180),body:z.string().trim().min(30).max(12000),mobile:z.string().regex(/^[6-9]\d{9}$/).optional(),routingDecision:z.enum(["accept","ignore"]).optional(),selectedDepartmentId:z.string().trim().optional(),selectedAuthorityId:z.string().trim().optional(),lifeOrLibertyRequested:z.boolean().optional(),lifeOrLibertyReason:z.string().trim().max(500).optional(),bplClaimed:z.boolean().optional(),bplCardNumber:z.string().trim().max(80).optional()});
export async function GET(){try{const user=await requireUser(["citizen","officer","admin"]);await connectDb();const apps=await Application.find(applicationScopeQuery(user)).select("-ai.embedding -documents.embedding -documents.extractedText").populate("citizen","name email").populate("assignedOfficer","name").populate("authority","name").populate("departmentId","name").sort({updatedAt:-1}).limit(100).lean();const scoped=user.role==="officer"?apps.filter(app=>canManageApplication(user,app)):apps;const visible=scoped.map(app=>({...sanitizeApplicationForUser(user,app),deadline:computeDeadlineState(app)}));return NextResponse.json({applications:visible})}catch(e){return errorResponse(e)}}
export async function POST(req){try{const user=await requireUser(["citizen"]);const data=input.parse(await req.json());await connectDb();
const { manualReview, assignedAuthority, assignedDepartmentId, assignedDepartmentName, ai, routing } = await resolveCitizenRouting(data, {
  findActiveDepartmentById: async (id) => mongoose.isValidObjectId(id) ? Department.findOne({ _id: id, active: true }).select("name authority").lean() : null,
  findActiveAuthorityById: async (id) => mongoose.isValidObjectId(id) ? Authority.findOne({ _id: id, active: true }).select("name").lean() : null,
  analyzeRequest,
});
const applicant=await User.findById(user.id).select("name mobile");
let app;
for(let attempt=0;attempt<5;attempt++){
  try{
    app=await Application.create({reference:reference(),applicantName:applicant?.name||user.name,mobile:data.mobile||applicant?.mobile||"",subject:data.subject,description:data.body,body:data.body,authority:assignedAuthority,departmentId:assignedDepartmentId,department:assignedDepartmentName,category:routing?.department,recommendedDepartment:routing?.department,aiClassification:routing?.department,aiConfidence:routing?.confidence,aiReason:routing?.reason,manualDepartmentReview:manualReview,ai,citizen:user.id,receivedAt:new Date(),bpl:data.bplClaimed?{claimed:true,cardNumber:data.bplCardNumber||"",verified:false}:{claimed:false,verified:false},lifeOrLiberty:data.lifeOrLibertyRequested?{requested:true,citizenReason:data.lifeOrLibertyReason||"",decision:"pending"}:{requested:false,decision:"pending"},status:assignedDepartmentId?"assigned":"submitted",timeline:[{status:"submitted",message:data.lifeOrLibertyRequested?"Application submitted (Life or Liberty requested — pending PIO decision)":"Application submitted",actor:user.id}]});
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
