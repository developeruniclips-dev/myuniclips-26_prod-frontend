import {useEffect,useState} from 'react';
import {scheduleCourseCover} from '../utils/courseCoverLoads.mjs';

export default function CourseCoverImage({as:Image='img',src,onLoad,onError,...props}) {
  const [job,setJob]=useState(null);
  useEffect(()=>scheduleCourseCover(finish=>setJob({src,finish})),[src]);
  return <Image {...props} src={job&&job.src===src?job.src:undefined}
    onLoad={event=>{job?.finish();onLoad?.(event);}}
    onError={event=>{job?.finish();onError?.(event);}}/>;
}
