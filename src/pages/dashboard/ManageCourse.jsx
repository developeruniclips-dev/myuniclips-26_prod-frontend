import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useLocation } from 'react-router-dom';
import { ArrowUp, ArrowDown, Plus, Pencil, Trash2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../../context/temp';
import './scholarDashboard.css';
import VideoMetadataFields, { metadataError } from './components/VideoMetadataFields';
import ReviewPlayer from '../../components/ReviewPlayer';
import CourseSubmissionModal from '../../components/CourseSubmissionModal';
import {canEditCourse,workflowLabel} from '../../utils/reviewReadiness.mjs';
import PromotionButton,{usePromotionalCourses} from './components/PromotionButton';

export default function ManageCourse() {
  const promotion=usePromotionalCourses();
  const { subjectId } = useParams();
  const location=useLocation();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.uploadSaved?'Uploaded to draft. Video preparation may still be in progress. Preview and submission become available when it finishes. You can return later; do not upload the same lesson again.':'');
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState(null);
  const [submitting,setSubmitting]=useState(false);
  const submitPending=useRef(false);
  const editable=canEditCourse(data);
  const draft=data?.workflow?.isEditDraft===true;
  const draftQuery=draft?`?offeringId=${data.course.id}`:'';
  const api = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
  const config = { headers: { Authorization: `Bearer ${user.token}` } };
  useEffect(() => {
    if (editing?.id) document.getElementById('lesson-title')?.focus();
  }, [editing?.id]);
  async function refresh() {
    const response = await axios.get(`${api}/videos/scholar/courses/${subjectId}`, config);
    setData(response.data);
  }
  useEffect(() => {
    let active = true;
    setData(null); setError(''); setEditing(null); setPreview(null);
    axios.get(`${api}/videos/scholar/courses/${subjectId}`, { headers: { Authorization: `Bearer ${user.token}` } })
      .then(res => { if (active) setData(res.data); })
      .catch(err => { if (active) setError(err.response?.data?.message || 'Unable to load this course'); });
    return () => { active = false; };
  }, [api, subjectId, user.token]);
  async function mutate(work, message) {
    setBusy(true); setError(''); setNotice('');
    try { await work(); await refresh(); setNotice(message); return true; }
    catch (err) { setError(err.response?.data?.message || 'Unable to save. Refresh and try again.'); return false; }
    finally { setBusy(false); }
  }
  function move(index, direction) {
    const ids = data.videos.map(v => v.id);
    [ids[index], ids[index + direction]] = [ids[index + direction], ids[index]];
    mutate(() => axios.put(`${api}/videos/scholar/courses/${subjectId}/order`, { videoIds: ids }, config), 'Lesson order saved.');
  }
  function save(event) {
    event.preventDefault();
    const textError = metadataError(editing.title, editing.description, data.limits);
    if (textError) { setError(textError); return; }
    mutate(async () => {
      await axios.patch(`${api}/videos/my/${encodeURIComponent(editing.id)}${draftQuery}`, { title: editing.title, description: editing.description }, config);
      setEditing(null);
    }, 'Lesson details saved for admin review.');
  }
  function remove(video) {
    if (!window.confirm(draft?`Remove “${video.title}” from this private revision? The published lesson stays available until approval.`:`Remove the unapproved lesson “${video.title}”? Its Vimeo asset will remain.`)) return;
    mutate(() => axios.delete(`${api}/videos/${draft?'draft':'my'}/${encodeURIComponent(video.id)}${draftQuery}`, config), draft?'Lesson removed from private revision.':'Unapproved lesson deleted.');
  }
  async function submit(){if(submitPending.current)return;submitPending.current=true;setEditing(null);try{const saved=await mutate(()=>axios.post(`${api}/videos/scholar/courses/${subjectId}/submit`,{},config),'Course submitted for review. Editing is now locked.');if(saved){setSubmitting(false);document.getElementById('course-workflow-status')?.focus();}}finally{submitPending.current=false;}}
  return <div className="scholar-workspace"><main className="scholar-shell">
    <section className="scholar-section" aria-label="Promote your course"><PromotionButton subjectId={subjectId} state={promotion} explain/></section>
    <Link className="btn btn-outline-primary mb-4" to="/scholar-dashboard">← Scholar Dashboard</Link>
    {error && <p role="alert" className="alert alert-danger">{error}</p>}
    {notice && <p role="status" className="alert alert-success">{notice}</p>}
    {!data ? !error && <p role="status">Loading course content…</p> : <>
      <header className="scholar-section scholar-section-heading"><div><span className="scholar-eyebrow">COURSE CONTENT</span><h1>{data.course.course_name}</h1><p>{data.videos.length} uploaded {data.videos.length===1?'lesson':'lessons'} | Up to {data.limits.maxVideos} allowed</p><small>{data.course.degree}</small></div>
        {editable && data.videos.length < data.limits.maxVideos && <Link className="btn btn-primary" to={`/upload-video?subject_id=${subjectId}`}><Plus size={18} /> Upload Video</Link>}</header>
      <section className="scholar-section" id="course-workflow-status" tabIndex={-1}><h2>Status: {workflowLabel(data.workflow?.state)}</h2>{data.workflow?.feedback&&<p>{data.workflow.feedback}</p>}{!editable&&<p>This course is locked for review or publication. You can view its lessons.</p>}{editable&&data.videos.length>0&&<button className="btn btn-primary" disabled={busy} onClick={()=>{setError('');setSubmitting(true);}}>{data.workflow?.state==='CHANGES_REQUESTED'?'Resubmit Course for Review':'Submit Course for Review'}</button>}</section>
      <section className="scholar-section"><h2>Your lessons</h2>{draft&&<p role="status">You are editing a private revision. Learners continue to see the approved version until your corrections are reviewed and published.</p>}<p>{data.orderLocked ? 'Lesson order is locked for this course.' : 'Use Move Up and Move Down to arrange your lessons before admin approval. Lesson 1 is the free preview.'}</p>
        {!data.videos.length ? <div className="scholar-empty"><h3>Ready for your first lesson</h3><p>Upload a video to start preparing this course for review.</p></div> : <ol className="scholar-lessons">{data.videos.map((video, index) => <li key={video.id}>
          <span className="scholar-sequence" aria-label={`Lesson ${video.sequence_index}`}>{video.sequence_index}</span>
          <div className="scholar-lesson-info"><h3>{video.title}</h3><span className="scholar-status">{Number(video.approved) === 1 ? 'Approved / Published' : workflowLabel(data.workflow?.state)}</span>{video.description && <p>{video.description}</p>}
            <button className="btn btn-sm btn-link px-0" onClick={() => setPreview(preview === video.id ? null : video.id)}>{preview === video.id ? 'Close preview' : 'Preview lesson'}</button>
            {preview === video.id && <ReviewPlayer videoId={video.id} title={video.title} readinessPath={draft?`/videos/offerings/${data.course.id}/draft-lessons/${encodeURIComponent(video.id)}/readiness`:undefined}/>}
          </div>
          <div className="scholar-lesson-actions">
            {!data.orderLocked && <div className="scholar-order-controls"><button className="btn btn-outline-secondary btn-sm" disabled={busy || index === 0} aria-label={`Move Up: ${video.title}`} onClick={() => move(index, -1)}><ArrowUp size={16} /> Move Up</button><button className="btn btn-outline-secondary btn-sm" disabled={busy || index === data.videos.length - 1} aria-label={`Move Down: ${video.title}`} onClick={() => move(index, 1)}><ArrowDown size={16} /> Move Down</button></div>}
            {editable && Number(video.approved) !== 1 && <div className="d-flex gap-2"><button className="btn btn-outline-primary btn-sm" disabled={busy} onClick={() => setEditing({ ...video })}><Pencil size={15} /> Edit</button>{draft&&<Link className="btn btn-outline-primary btn-sm" to={`/upload-video?subject_id=${subjectId}&replace_video_id=${encodeURIComponent(video.id)}`}>Replace video</Link>}<button className="btn btn-outline-danger btn-sm" disabled={busy} aria-label={`Delete ${video.title}`} onClick={() => remove(video)}><Trash2 size={15} /> Remove from UniClips</button></div>}
          </div>
        </li>)}</ol>}
      </section>
      {editing && editable && <section className="scholar-section" aria-label="Edit lesson"><h2>Edit lesson details</h2><form onSubmit={save}>
        <VideoMetadataFields title={editing.title} description={editing.description} limits={data.limits} onTitleChange={title => setEditing({ ...editing, title })} onDescriptionChange={description => setEditing({ ...editing, description })} />
        <button className="btn btn-primary me-2" disabled={busy}>Save details</button><button className="btn btn-outline-secondary" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button>
      </form></section>}
      {submitting&&editable&&<CourseSubmissionModal courseName={data.course.course_name} lessonCount={data.videos.length} busy={busy} error={error} onCancel={()=>setSubmitting(false)} onSubmit={submit}/>}
    </>}
  </main></div>;
}
