import {pagedGet} from './pagedCollection.mjs';
export async function selectedCourse(client,api,{subjectId,scholarId,token,signal}){
 if(!/^[1-9]\d*$/.test(String(subjectId)))throw Error('Invalid course');
 if(scholarId){
  if(!/^[1-9]\d*$/.test(String(scholarId))||!token)throw Error('Sign in to open this course');
  const {data}=await client.get(`${api}/videos/courses/${subjectId}/${scholarId}`,{headers:{Authorization:`Bearer ${token}`},signal});
  if(!Array.isArray(data.videos))throw Error('Course unavailable');
  return data;
 }
 // Legacy links without a Scholar still resolve solely from the public catalogue.
 const {data}=await pagedGet(client,`${api}/videos/all-videos`,{signal});
 return {hasPurchased:false,videos:(data.videos||[]).filter(v=>Number(v.subject_id)===Number(subjectId)&&Number(v.approved)===1)};
}
