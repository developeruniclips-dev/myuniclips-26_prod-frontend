import {useEffect} from 'react';
import {useLocation} from 'react-router-dom';
// Public pages with SEO keep their existing metadata. Other routes previously
// inherited the last public page's title after that SEO component unmounted.
export default function RouteTitle(){const {pathname}=useLocation();useEffect(()=>{
 if(['/', '/login','/scholar','/teacher','/aboutUs','/my-library'].includes(pathname))return;
 const titles={'/dashboard':'Learner Dashboard','/scholar-dashboard':'Scholar Dashboard','/admin-dashboard':'Admin Dashboard','/superadmin-dashboard':'SuperAdmin Dashboard','/edit-profile':'Edit Profile','/register':'Create Account','/become-scholar':'Become a Scholar','/all-videos':'Courses','/support':'Support','/privacy-policy':'Privacy Policy','/account-rules':'Account Terms','/agreements':'Your Accepted Agreements','/withdrawal':'Withdraw from a Contract','/forgot-password':'Forgot Password','/reset-password':'Reset Password','/upload-video':'Upload Lessons','/create-course':'Create Course'};
 const legal={learner:'Learner Terms',scholar:'Scholar Agreement',earnings:'Earnings & Payout Policy',cookies:'Cookie Policy'};
 const title=titles[pathname]||(pathname.startsWith('/legal/')?legal[pathname.split('/')[2]]:pathname.startsWith('/course/')?'Course':pathname.startsWith('/watch/')?'Watch Lesson':pathname.startsWith('/manage-course/')?'Manage Course':null);
 document.title=title?`${title} | UniClips`:'UniClips';
 },[pathname]);return null;}
