import {useEffect,useState} from 'react';
import axios from 'axios';
import {Link} from 'react-router-dom';
import {useAuth} from '../../../context/temp';
export function usePromotionalCourses(){
 const {user}=useAuth(),[state,setState]=useState({courses:[],loading:true,error:false});
 const api=import.meta.env.VITE_API_URL||'http://localhost:3001/api';
 useEffect(()=>{let active=true;setState({courses:[],loading:true,error:false});axios.get(`${api}/scholar-subjects/promotion`,{headers:{Authorization:`Bearer ${user.token}`}}).then(({data})=>{if(!Array.isArray(data.courses))throw Error('Course list unavailable');if(active)setState({courses:data.courses,loading:false,error:false});}).catch(()=>{if(active)setState({courses:[],loading:false,error:true});});return()=>{active=false;};},[api,user.token]);return state;
}
export default function PromotionButton({subjectId,state,explain=false}){
 if(state.courses.some(c=>Number(c.subjectId)===Number(subjectId)))return <Link className="btn btn-outline-primary" to={`/promote-course/${subjectId}`}>Create promotional card</Link>;
 return explain?<p className="small" role="status">{state.loading?'Checking promotional card availability…':state.error?'Promotional cards could not be loaded. Refresh to try again.':'Promotional cards become available when your approved course is published and publicly visible.'}</p>:null;
}
