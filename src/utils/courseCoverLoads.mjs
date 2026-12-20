// Keep catalogue, featured and detail covers within the existing server limits.
export function createCourseCoverLoads(limit=2) {
  let active=0;
  const pending=[];
  function pump() {
    while(active<limit&&pending.length) {
      const job=pending.shift();
      if(job.done)continue;
      job.active=true;active++;
      job.start(job.finish);
    }
  }
  return function schedule(start) {
    const job={start,active:false,done:false,finish() {
      if(job.done)return;
      job.done=true;
      if(job.active)active--;
      else {const index=pending.indexOf(job);if(index>=0)pending.splice(index,1);}
      queueMicrotask(pump);
    }};
    pending.push(job);queueMicrotask(pump);
    return job.finish;
  };
}
export const scheduleCourseCover=createCourseCoverLoads();
