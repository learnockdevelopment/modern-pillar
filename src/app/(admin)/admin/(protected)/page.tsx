import Link from "next/link";
import {
  getAllEnquiries,
  getAllMaterialSpots,
  getAllProjects,
} from "@/lib/cms";
import { getAnalyticsSummary } from "@/lib/analytics";

export const dynamic = "force-dynamic";

export default async function AdminOverviewPage() {
  const [projects, spots, enquiries, analytics] = await Promise.all([
    getAllProjects(false),
    getAllMaterialSpots(),
    getAllEnquiries(),
    getAnalyticsSummary("30d"),
  ]);

  const publishedProjects = projects.filter((p) => p.isPublished).length;
  const newEnquiries = enquiries.filter((e) => e.status === "new").length;
  const recentEnquiries = enquiries.slice(0, 5);

  return (
    <>
      <div className="adm-top">
        <h2>Dashboard Overview</h2>
        <div className="adm-row">
          <Link href="/admin/analytics" className="adm-btn adm-btn--gold">
            View Visit Analytics
          </Link>
          <Link href="/admin/projects" className="adm-btn adm-btn--ghost">
            Manage Projects
          </Link>
        </div>
      </div>

      <div className="adm-kpis">
        <Link href="/admin/analytics" className="adm-kpi">
          <span>Visits (30 Days)</span>
          <strong>{analytics.totalVisits}</strong>
          <small>
            {analytics.uniqueVisitors} unique · {analytics.todayVisits} today
          </small>
        </Link>
        <Link href="/admin/enquiries" className="adm-kpi">
          <span>New Enquiries</span>
          <strong>{newEnquiries}</strong>
          <small>
            {enquiries.length} total · {analytics.conversionRatePct}% conv.
          </small>
        </Link>
        <Link href="/admin/projects" className="adm-kpi">
          <span>Published Projects</span>
          <strong>{publishedProjects}</strong>
          <small>{projects.length} total in MySQL</small>
        </Link>
        <Link href="/admin/materials" className="adm-kpi">
          <span>Material Hotspots</span>
          <strong>{spots.length}</strong>
          <small>Avg scroll {analytics.avgScrollPct}%</small>
        </Link>
      </div>

      <div className="adm-card">
        <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 14 }}>
          <h3 style={{ margin: 0 }}>Quick Pages</h3>
        </div>
        <div className="adm-grid3">
          <Link href="/admin/analytics" className="adm-qlink">
            <strong>Visit Analytics</strong>
            <span>Daily traffic trends, EN vs AR split, devices, countries, referrers & engagement.</span>
          </Link>
          <Link href="/admin/settings" className="adm-qlink">
            <strong>Branding, Theme & Contact</strong>
            <span>Upload logo & studio images to R2, customize colors and contact links.</span>
          </Link>
          <Link href="/admin/sections" className="adm-qlink">
            <strong>Content Sections (EN / AR)</strong>
            <span>Edit every headline, service, vision, client quote, and SEO metadata.</span>
          </Link>
          <Link href="/admin/projects" className="adm-qlink">
            <strong>Projects (Before & After)</strong>
            <span>Add, reorder, publish, and upload before/after photography with notes.</span>
          </Link>
          <Link href="/admin/materials" className="adm-qlink">
            <strong>Materials Board</strong>
            <span>Place and edit interactive material pins in English and Arabic.</span>
          </Link>
          <Link href="/admin/media" className="adm-qlink">
            <strong>Media Library</strong>
            <span>Browse, reuse, and manage all Cloudflare R2 images without re-uploading.</span>
          </Link>
          <Link href="/admin/enquiries" className="adm-qlink">
            <strong>Client Enquiries</strong>
            <span>Review contact form leads, mark as contacted, or archive.</span>
          </Link>
          <Link href="/admin/security" className="adm-qlink">
            <strong>Security & Account</strong>
            <span>Manage administrator credentials and active session security.</span>
          </Link>
        </div>
      </div>

      <div className="adm-card">
        <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <h3 style={{ margin: 0 }}>Recent Enquiries</h3>
          <Link href="/admin/enquiries" className="adm-btn adm-btn--ghost">
            View All
          </Link>
        </div>
        {recentEnquiries.length === 0 ? (
          <p style={{ color: "#555b61", margin: 0 }}>
            No client enquiries submitted yet. Submissions from the contact form appear here automatically.
          </p>
        ) : (
          <table className="adm-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Service</th>
                <th>Status</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {recentEnquiries.map((q) => (
                <tr key={q.id}>
                  <td>
                    <strong>{q.fullName}</strong>
                    <div style={{ fontSize: 13, color: "#555b61" }}>{q.email}</div>
                  </td>
                  <td>{q.service || "—"}</td>
                  <td>
                    <span className={`adm-status adm-status--${q.status}`}>{q.status}</span>
                  </td>
                  <td style={{ fontSize: 13, color: "#555b61" }}>
                    {new Date(q.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
