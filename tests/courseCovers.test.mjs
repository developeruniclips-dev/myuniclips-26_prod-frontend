import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {courseCover} from '../src/utils/courseCovers.mjs';
import {publishedCourses} from '../src/utils/publicCourses.mjs';
import {createCourseCoverLoads} from '../src/utils/courseCoverLoads.mjs';
const api='https://api.example.invalid/api';
test('all existing and future covers use current approved media, including same-ID replacements',()=>{
 for(const [subject,scholar,first] of [[1478,18,23],[1479,18,29],[1435,23,35],[1439,25,49],[1374,31,53],[2301,30,64],[2308,30,74],[2308,30,91],[9999,51,200]]) {
  const expected=api+'/videos/covers/'+subject+'/'+scholar;
  assert.equal(courseCover(subject,scholar,first,api),expected);
  assert.equal(courseCover(String(subject),String(scholar),String(first),api+'/'),expected);
  assert.equal(courseCover(subject,scholar,first+1,api),expected);
 }
});
test('missing or unsafe course identifiers cannot form a cover request',()=>{
 for(const ids of [[undefined,18],[1478,undefined],['../1478',18],[1478,'18?video_url=secret'],[0,50],[2147483648,50],['03841',50]])assert.equal(courseCover(...ids,undefined,api),'/course-fallback.svg');
});
test('cover requests reject unsafe API bases and missing configuration',()=>{
 for(const base of [undefined,'javascript:alert(1)','http://untrusted.invalid/api','https://user:password@example.invalid/api','https://example.invalid/api?secret=1','https://example.invalid/api#token'])assert.equal(courseCover(1439,25,49,base),'/course-fallback.svg');
});
test('public grouping follows approved lesson order without including drafts',()=>{
 const rows=[{id:74,subject_id:2308,scholar_user_id:30,sequence_index:2,approved:1,is_free:0},{id:91,subject_id:2308,scholar_user_id:30,sequence_index:1,approved:1,is_free:1},{id:92,subject_id:2308,scholar_user_id:30,sequence_index:0,approved:0,is_free:0}];
 const [course]=publishedCourses(rows);assert.deepEqual(course.videos.map(v=>v.id),[91,74]);assert.equal(course.totalVideos,2);assert.equal(course.firstVideoFree,true);
});
test('lookup contains no fixed course image preference, provider address or playback request',()=>{
 const source=fs.readFileSync(new URL('../src/utils/courseCovers.mjs',import.meta.url),'utf8');
 assert.doesNotMatch(source,/course-covers\/lesson-|vimeo\.com|vimeocdn|vumbnail|player_url|video_url|fetch\(|axios/);
});
test('seven simultaneous covers finish with at most two admitted image loads',async()=>{
 const schedule=createCourseCoverLoads(),running=[],completed=[];let active=0,peak=0;
 for(let id=0;id<7;id++)schedule(finish=>{active++;peak=Math.max(peak,active);running.push(()=>{active--;completed.push(id);finish();});});
 await Promise.resolve();assert.equal(running.length,2);
 while(completed.length<7){const done=running.shift();assert(done);done();await Promise.resolve();}
 assert.equal(peak,2);assert.equal(active,0);assert.deepEqual(completed,[0,1,2,3,4,5,6]);
});
test('cancellation and duplicate completion do not leak slots or start cancelled images',async()=>{
 const schedule=createCourseCoverLoads(1),started=[],finishes=[];
 const cancelFirst=schedule(finish=>{started.push(1);finishes.push(finish);});
 const cancelPending=schedule(()=>{started.push(2);});
 schedule(finish=>{started.push(3);finishes.push(finish);});
 await Promise.resolve();cancelPending();cancelFirst();cancelFirst();await Promise.resolve();assert.deepEqual(started,[1,3]);finishes[0]();finishes[1]();await Promise.resolve();
 schedule(finish=>{started.push(4);finish();});await Promise.resolve();assert.deepEqual(started,[1,3,4]);
});
