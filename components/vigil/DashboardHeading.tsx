import type {ReactNode} from 'react';
import './dashboard-heading.css';
/** Compact, shared page identity. Module controls and content follow immediately. */
export function DashboardHeading({title,description,actions,eyebrow}:{title:string;description?:ReactNode;actions?:ReactNode;eyebrow?:string}){
 return <header className="dashboard-heading"><div className="dashboard-heading-copy">{eyebrow&&<span className="dashboard-heading-eyebrow">{eyebrow}</span>}<h1>{title}<span className="dashboard-heading-dot" aria-hidden="true">.</span></h1>{description&&<p>{description}</p>}</div>{actions&&<div className="dashboard-heading-actions">{actions}</div>}</header>;
}
