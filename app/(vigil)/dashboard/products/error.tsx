"use client";
import {DashboardHeading} from "@/components/vigil/DashboardHeading";
export default function ErrorPage({reset}:{reset:()=>void}){return <div><DashboardHeading title="Products" description="One home for the products on your website."/><section role="alert" className="dashboard-state"><h2>We couldn’t load your catalog</h2><p>Please try again in a moment.</p><button className="btn-secondary" onClick={reset}>Try again</button></section></div>;}
