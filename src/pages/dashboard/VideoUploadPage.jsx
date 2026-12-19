import { pagedGet } from '../../utils/pagedCollection.mjs';
// src/pages/dashboard/VideoUploadPage.jsx
import { useState, useEffect, useRef } from "react";
import { useAuth } from "../../context/temp";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";
import { Card, Form, Button, Alert, Container, Badge } from "react-bootstrap";
import ScholarTermsModal from "../../components/terms/ScholarTermsModal";

import VideoMetadataFields, { metadataError } from './components/VideoMetadataFields';
import useCourseLimits from './components/useCourseLimits';
import './scholarDashboard.css';
import {canEditCourse,workflowLabel} from '../../utils/reviewReadiness.mjs';
import {uploadProgress} from '../../utils/uploadProgress.mjs';

function VideoUploadPage() {
  const { user } = useAuth();
  const limits = useCourseLimits();
  const MAX_VIDEOS_PER_SUBJECT = limits?.maxVideos;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const replaceId=searchParams.get('replace_video_id');

  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress,setProgress]=useState(0);
  const uploadPending=useRef(false);
  useEffect(()=>{if(!uploading)return;const warn=event=>{event.preventDefault();event.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[uploading]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [sequenceIndex, setSequenceIndex] = useState("1");
  const [subjectId, setSubjectId] = useState("");
  const [subjects, setSubjects] = useState([]);
  const [loadingSubjects, setLoadingSubjects] = useState(true);
  const [videosLoaded, setVideosLoaded] = useState(false);
  const [videoCounts, setVideoCounts] = useState({});
  const [maxSequences, setMaxSequences] = useState({});
  const [error, setError] = useState("");
  const [termsAccepted, setTermsAccepted] = useState(null);
  const [legalOperation,setLegalOperation]=useState(()=>crypto.randomUUID());
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [workflow,setWorkflow]=useState(null);
  const selectedCount=workflow?.videos?.length ?? videoCounts[subjectId] ?? 0;
  useEffect(()=>{let active=true;setWorkflow(null);if(subjectId&&user?.token)axios.get(`${import.meta.env.VITE_API_URL||'http://localhost:3001/api'}/videos/scholar/courses/${subjectId}`,{headers:{Authorization:`Bearer ${user.token}`}}).then(r=>{if(active){setWorkflow(r.data);setVideoCounts(counts=>({...counts,[subjectId]:r.data.videos.length}));if(replaceId){const lesson=r.data.videos.find(v=>String(v.id)===replaceId);if(lesson&&r.data.workflow?.isEditDraft){setTitle(lesson.title);setDescription(lesson.description);setSequenceIndex(String(lesson.sequence_index));}else setError('Replacement lesson is unavailable. Return to Manage Course.');}}}).catch(()=>{if(active)setError('Unable to verify course editing permission. Refresh before uploading.');});return()=>{active=false;};},[subjectId,user?.token]);

  // Fetch scholar's subjects
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_URL || "http://localhost:3001/api"}/scholar-subjects/status`,
          { headers: { Authorization: `Bearer ${user.token}` } }
        );
        const approvedSubjects = res.data.subjects.filter(s => s.approved === 1);
        setSubjects(approvedSubjects);

        // Check if subject_id is in URL params
        const urlSubjectId = searchParams.get('subject_id');
        if (urlSubjectId && approvedSubjects.some(s => s.subject_id === parseInt(urlSubjectId))) {
          setSubjectId(urlSubjectId);
        } else if (approvedSubjects.length > 0) {
          setSubjectId(approvedSubjects[0].subject_id);
        }

        // Fetch video counts for each subject
        const videosRes = await pagedGet(axios,
          `${import.meta.env.VITE_API_URL || "http://localhost:3001/api"}/videos/scholar/my-videos`,
          { headers: { Authorization: `Bearer ${user.token}` } }
        );
        const counts = {};
        const maxSequences = {};
        (videosRes.data.videos || []).forEach(video => {
          counts[video.subject_id] = (counts[video.subject_id] || 0) + 1;
          // Track the highest sequence number for each subject
          const seq = parseInt(video.sequence_index) || 0;
          maxSequences[video.subject_id] = Math.max(maxSequences[video.subject_id] || 0, seq);
        });
        setVideoCounts(counts);
        setVideosLoaded(true);
        setMaxSequences(maxSequences);

        // Set initial sequence for the first subject
        const initialSubjectId = urlSubjectId || (approvedSubjects.length > 0 ? approvedSubjects[0].subject_id : null);
        if (initialSubjectId) {
          setSequenceIndex(String((maxSequences[initialSubjectId] || 0) + 1));
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load your course content. Please refresh before uploading.');
      } finally {
        setLoadingSubjects(false);
      }
    };

    if (user) fetchSubjects();
  }, [user, searchParams]);

  // Auto-update sequence number when subject changes
  useEffect(() => {
    if (subjectId) {
      const nextSequence = (maxSequences[subjectId] || 0) + 1;
      setSequenceIndex(String(nextSequence));
    }
  }, [subjectId, maxSequences]);

  const handleFileChange = (e) => {
    setTermsAccepted(null);
    setLegalOperation(crypto.randomUUID());
    setFile(null);
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      // Check file type
      if (!selectedFile.type.startsWith('video/')) {
        setError('Please select a video file');
        return;
      }
      // Use the same server-provided limit as backend validation
      if (!limits || selectedFile.size > limits.maxVideoBytes) {
        setError('File size must be no larger than 1 GB');
        return;
      }
      setFile(selectedFile);
      setError('');
    }
  };

  const handleTermsAccept = packet => {
    setTermsAccepted(packet);
    setShowTermsModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if(uploadPending.current)return;
    if(!canEditCourse(workflow)){setError('This course is locked or its editing permission is unavailable.');return;}

    if (!termsAccepted) {
      setShowTermsModal(true);
      return;
    }

    if (!file) {
      setError("Please select a video file!");
      return;
    }

    if (!subjectId) {
      setError("Please select a subject!");
      return;
    }

    if (!limits || !videosLoaded || (!replaceId&&(workflow?.videos?.length ?? videoCounts[subjectId] ?? 0) >= limits.maxVideos)) {
      setError('Upload limits or course content are unavailable, or this course is full. Please refresh.');
      return;
    }
    const textError = metadataError(title, description, limits);
    if (textError) { setError(textError); return; }
    uploadPending.current=true;
    setUploading(true);
    setProgress(0);
    setError("");

    try {
      const formData = new FormData();
      formData.append('operationId',legalOperation);formData.append('legalAcceptance',JSON.stringify(termsAccepted));
      formData.append("video", file);
      formData.append("title", title);
      formData.append("description", description);
      formData.append("sequenceIndex", sequenceIndex);
      formData.append("subjectId", subjectId);

      const response=await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:3001/api"}/videos?subjectId=${encodeURIComponent(subjectId)}${replaceId?`&replaceVideoId=${encodeURIComponent(replaceId)}`:''}`,
        formData,
        {
          onUploadProgress:event=>setProgress(previous=>uploadProgress(event,previous)),
          headers: {
            "Content-Type": "multipart/form-data",
            Authorization: `Bearer ${user.token}`,
          },
        }
      );

      if(response.status!==201||response.data?.uploadAccepted!==true)throw new Error('Upload acknowledgement unavailable');
      setProgress(100);
      setUploading(false);
      navigate(`/manage-course/${subjectId}`,{state:{uploadSaved:true}});
    } catch (err) {
      setUploading(false);
      const reference = err.response?.data?.uploadReference;
      const supportReference = typeof reference === 'string' && /^[0-9a-f-]{36}$/.test(reference) ? ` Upload reference: ${reference}.` : '';
      setError((err.response?.data?.message || "We could not confirm that your upload was saved. Check Manage Course or contact support before uploading again.") + supportReference);
    }finally{uploadPending.current=false;}
  };

  if (loadingSubjects) return <Container className="py-5 scholar-management"><Link to="/scholar-dashboard" className="btn btn-outline-primary mb-3">Scholar Dashboard</Link><p role="status">Loading your courses…</p></Container>;

  if (subjects.length === 0) {
    return (
      <Container className="py-5 scholar-management" style={{ maxWidth: "700px" }}>
        <Link to="/scholar-dashboard" className="btn btn-outline-primary mb-3">&larr; Scholar Dashboard</Link>
      {subjectId && <Link to={`/manage-course/${subjectId}`} className="btn btn-outline-primary mb-3 ms-2">Manage Course</Link>}
      {!limits && <Alert variant="warning">Loading upload limits. If this persists, refresh before uploading.</Alert>}
      <Card className="border-0 shadow-sm p-4">
          <Alert variant="warning">
            {error && <p role="alert">{error}</p>}
            <Alert.Heading>No Approved Subjects</Alert.Heading>
            <p>You need to have at least one approved subject before uploading videos.</p>
            <Button variant="primary" onClick={() => navigate("/create-course")}>
              Teach a New Course
            </Button>
          </Alert>
        </Card>
      </Container>
    );
  }

  return (
    <Container className="py-5 scholar-management" style={{ maxWidth: "700px" }}>
      <Link to="/scholar-dashboard" className="btn btn-outline-primary mb-3">&larr; Scholar Dashboard</Link>
      {subjectId && <Link to={`/manage-course/${subjectId}`} className="btn btn-outline-primary mb-3 ms-2">Manage Course</Link>}
      {!limits && <Alert variant="warning">Unable to load upload limits yet. Please refresh before uploading.</Alert>}
      <Card className="border-0 shadow-sm">
        <Card.Body className="p-3 p-sm-4">
          <h3 className="fw-bold mb-2 text-center">Upload New Course Video</h3>
          <p className="text-muted text-center mb-4">Share your knowledge with students</p>

          {error && <Alert variant="danger">{error}</Alert>}
          <p>Status: {workflowLabel(workflow?.workflow?.state)}{workflow&&!canEditCourse(workflow)&&' — course editing is locked.'}</p>

          <Form onSubmit={handleSubmit}>
            <fieldset disabled={uploading}>
            <Form.Group className="mb-4" controlId="upload-video-file">
              <Form.Label className="fw-semibold">Video File <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="file"
                accept="video/*"
                onChange={handleFileChange}
                required
                className="py-2"
              />
              {file && (
                <div className="mt-2 text-success">
                  <i className="bi bi-check-circle me-2"></i>
                  Selected: {file.name} ({(file.size / (1024 * 1024)).toFixed(2)} MB)
                </div>
              )}
              <Form.Text className="text-muted">
                Max file size: 1 GB. Supported formats: MP4, AVI, MOV, MKV, WEBM
              </Form.Text>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">Subject <span className="text-danger">*</span></Form.Label>
              <Form.Select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                disabled={Boolean(replaceId)}
                required
                className="py-2"
              >
                {subjects.map((subject) => {
                  const count = videosLoaded ? (String(subject.subject_id)===String(subjectId)?selectedCount:(videoCounts[subject.subject_id] || 0)) : null;
                  const remaining = limits && videosLoaded ? MAX_VIDEOS_PER_SUBJECT - count : 0;
                  return (
                    <option
                      key={subject.id}
                      value={subject.subject_id}
                      disabled={!replaceId && remaining <= 0}
                    >
                      {subject.subject_name} - {subject.degree} ({count ?? '...'}/{MAX_VIDEOS_PER_SUBJECT ?? '...'} videos)
                    </option>
                  );
                })}
              </Form.Select>
              {subjectId && limits && videosLoaded && (
                <div className="mt-2">
                  {selectedCount >= MAX_VIDEOS_PER_SUBJECT ? (
                    <Badge bg="danger">
                      <i className="bi bi-exclamation-triangle me-1"></i>
                      {replaceId?'Replacing an existing lesson; no additional slot needed':'Maximum videos reached for this subject'}
                    </Badge>
                  ) : (
                    <Badge bg="info">
                      <i className="bi bi-info-circle me-1"></i>
                      {MAX_VIDEOS_PER_SUBJECT - selectedCount} video slots remaining
                    </Badge>
                  )}
                </div>
              )}
            </Form.Group>

            <VideoMetadataFields title={title} description={description} onTitleChange={setTitle} onDescriptionChange={setDescription} limits={limits} />

            <Form.Group className="mb-4">
              <Form.Label className="fw-semibold">Sequence Number <span className="text-danger">*</span></Form.Label>
              <Form.Control
                type="number"
                min="1"
                value={sequenceIndex}
                readOnly
                className="py-2 bg-light"
                style={{ cursor: 'not-allowed' }}
              />
              <Form.Text className="text-muted">
                {replaceId?'Replaces only this lesson in your private revision. The approved video stays available until review.':'Added after existing lessons. You can move it to any position in Manage Course before approval. Lesson 1 is always free.'}
              </Form.Text>
            </Form.Group>

            <Alert variant="info" className="mb-4">
              <i className="bi bi-info-circle me-2"></i>
              <strong>Note:</strong> Learners purchase the complete course. Submit it for review from Manage Course when all lessons are ready.
            </Alert>

            <Form.Group className="mb-4">
              <Form.Check
                type="checkbox" required aria-required="true"
                id="upload-scholar-terms-checkbox"
                checked={Boolean(termsAccepted)}
                onChange={() => setShowTermsModal(true)}
                label={
                  <span>
                    I agree to the{" "}
                    <span
                      className="text-primary"
                      style={{ cursor: 'pointer', textDecoration: 'underline' }}
                      onClick={(e) => { e.preventDefault(); setShowTermsModal(true); }}
                    >
                      Earnings and Payout Policy
                    </span>
                  </span>
                }
              />
            </Form.Group>

            <div className="d-grid">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={uploading || !canEditCourse(workflow) || !termsAccepted || !limits || !videosLoaded || !file || (!replaceId && (workflow?.videos?.length ?? videoCounts[subjectId] ?? 0) >= MAX_VIDEOS_PER_SUBJECT)}
                className="py-3 fw-semibold"
                style={{ borderRadius: '10px' }}
              >
                {uploading ? (
                  <>
                    {progress>=99?'Finishing upload…':'Uploading video…'}
                  </>
                ) : (
                  <>
                    <i className="bi bi-cloud-upload me-2"></i>
                    Upload Video
                  </>
                )}
              </Button>
            </div>

            {uploading&&<div className="mt-3" role="status" aria-live="polite">
              <div className="progress"><div className="progress-bar" role="progressbar" aria-label="Video upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} style={{width:`${progress}%`}}>{progress}%</div></div>
              <p className="mt-2 mb-0">{progress>=99?'File sent. Finishing the transfer and saving your draft. Keep this page open.':'Sending your video. Keep this page open until your draft is saved.'}</p>
            </div>}

            <p className="text-center text-muted mt-3 mb-0">
              <small>After upload, video preparation can take several minutes, or longer for large files. Your draft will be saved, but preview and course submission become available only when preparation finishes.</small>
            </p>
            </fieldset>
          </Form>
        </Card.Body>
      </Card>

      {/* Scholar Terms Modal */}
      <ScholarTermsModal
        show={showTermsModal}
        onHide={() => setShowTermsModal(false)}
        onAccept={handleTermsAccept}
      />
    </Container>
  );
}

export default VideoUploadPage;
