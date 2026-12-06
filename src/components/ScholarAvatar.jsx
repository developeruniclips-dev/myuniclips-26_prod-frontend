import LearnerAvatar,{AVATARS} from '../pages/dashboard/components/LearnerAvatar';
export default function ScholarAvatar({id,initials,size=40}){return AVATARS.some(a=>a[0]===id)?<LearnerAvatar id={id} size={size}/>:<span aria-label="Scholar initials">{initials||'?'}</span>;}
