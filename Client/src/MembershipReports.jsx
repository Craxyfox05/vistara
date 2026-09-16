import React, { useState, useEffect } from 'react';
import { BarChart3, Users, DollarSign, Calendar, AlertTriangle, PhoneCall } from 'lucide-react';
import { getMembershipReports } from './apiService';

function MembershipReports() {
  const [loading, setLoading] = useState(false);

  // Metric aggregates fetched from backend GET /api/reports/memberships
  const [kpiData, setKpiData] = useState({
    activeMemberships: 0,
    revenueThisMonth: '0',
    expiring30Days: 0,
    exhaustedNotExpired: 0
  });

  // List for upcoming expiration table tracking outreach rules
  const [expiringSoonList, setExpiringSoonList] = useState([]);

  const formatRevenue = (value) => {
    const num = Number(value || 0);
    if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return String(num);
  };

  useEffect(() => {
    const fetchReportData = async () => {
      try {
        setLoading(true);
        const json = await getMembershipReports();
        const data = json?.data || {};
        setKpiData({
          activeMemberships: data.activeMemberships || 0,
          revenueThisMonth: formatRevenue(data.revenueThisMonth),
          expiring30Days: data.expiring30Days || 0,
          exhaustedNotExpired: data.exhaustedNotExpired || 0
        });
        setExpiringSoonList((data.expiringSoonList || []).map((row, index) => ({
          id: row.id || index,
          customer: row.customer,
          plan: row.plan,
          expires: row.expires ? new Date(row.expires).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No expiry'
        })));
      } catch (err) {
        console.error("Failed to sync reports tables:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchReportData();
  }, []);

  const handleContactCustomer = (customerName) => {
    alert(`Initiating renewal communication outreach workflow for: ${customerName}`);
  };

  return (
    <div className="container-fluid pt-4 pt-md-5 mt-2 pb-5 px-2 px-sm-3 px-md-4">
      
      {/* ─── Page Title Area ─── */}
      <div className="mb-4 border-bottom pb-3">
        <span className="text-muted text-uppercase fw-bold fs-7 tracking-wider">Admin · Analytics</span>
        <h2 className="fw-black text-dark mb-1 mobile-report-title">Membership reports dashboard</h2>
        <p className="text-muted small mb-0">Business visibility into membership health and revenue channels.</p>
      </div>

      {loading ? (
        <div className="text-center py-5 text-muted small">Compiling system transaction records...</div>
      ) : (
        <>
          {/* ─── Metric Dimension Cards Row ─── */}
          <div className="row g-2 g-sm-3 mb-4">
            {/* Active Memberships */}
            <div className="col-6 col-md-3">
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 h-100">
                <div className="d-flex align-items-center justify-content-between gap-1">
                  <div>
                    <h2 className="fw-black text-dark mb-0 mobile-kpi-value">{kpiData.activeMemberships}</h2>
                    <span className="text-muted small fw-medium lh-sm d-block">Active plans</span>
                  </div>
                  <div className="p-2 rounded-3 bg-light text-secondary d-none d-xs-block">
                    <Users size={20} />
                  </div>
                </div>
              </div>
            </div>

            {/* Revenue This Month */}
            <div className="col-6 col-md-3">
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 h-100">
                <div className="d-flex align-items-center justify-content-between gap-1">
                  <div>
                    <h2 className="fw-black text-dark mb-0 mobile-kpi-value">₹{kpiData.revenueThisMonth}</h2>
                    <span className="text-muted small fw-medium lh-sm d-block">Monthly rev</span>
                  </div>
                  <div className="p-2 rounded-3 bg-light text-success d-none d-xs-block">
                    <DollarSign size={20} />
                  </div>
                </div>
              </div>
            </div>

            {/* Expiring in 30 Days */}
            <div className="col-6 col-md-3">
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 h-100">
                <div className="d-flex align-items-center justify-content-between gap-1">
                  <div>
                    <h2 className="fw-black text-dark mb-0 mobile-kpi-value">{kpiData.expiring30Days}</h2>
                    <span className="text-muted small fw-medium lh-sm d-block">Expiring (30d)</span>
                  </div>
                  <div className="p-2 rounded-3 bg-light text-warning d-none d-xs-block">
                    <Calendar size={20} />
                  </div>
                </div>
              </div>
            </div>

            {/* Exhausted, Not Expired */}
            <div className="col-6 col-md-3">
              <div className="card border-0 shadow-sm p-3 bg-white rounded-3 h-100">
                <div className="d-flex align-items-center justify-content-between gap-1">
                  <div>
                    <h2 className="fw-black text-dark mb-0 mobile-kpi-value">{kpiData.exhaustedNotExpired}</h2>
                    <span className="text-muted small fw-medium lh-sm d-block">Exhausted</span>
                  </div>
                  <div className="p-2 rounded-3 bg-light text-danger d-none d-xs-block">
                    <AlertTriangle size={20} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ─── Expiring Soon Renewal Outreach Grid ─── */}
          <div className="card border-0 shadow-sm rounded-3 overflow-hidden bg-white mb-4">
            <div className="card-header bg-transparent border-0 pt-4 px-3 px-sm-4 pb-2">
              <h6 className="fw-black text-dark mb-0 text-uppercase tracking-wider fs-7">Upcoming Plan Expirations</h6>
            </div>
            
            {/* 🖥️ DESKTOP DISPLAY LAYOUT VIEW */}
            <div className="table-responsive d-none d-md-block">
              <table className="table align-middle mb-0">
                <thead className="table-light border-bottom text-muted" style={{ fontSize: '12px', letterSpacing: '0.05em' }}>
                  <tr>
                    <th className="py-3 ps-4">CUSTOMER</th>
                    <th className="py-3">PLAN</th>
                    <th className="py-3">EXPIRES</th>
                    <th className="py-3 pe-4 text-end">ACTION</th>
                  </tr>
                </thead>
                <tbody style={{ fontSize: '14px' }}>
                  {expiringSoonList.map((row) => (
                    <tr key={row.id} className="border-bottom">
                      <td className="py-3 ps-4 fw-medium text-dark">{row.customer}</td>
                      <td className="py-3 text-secondary">{row.plan}</td>
                      <td className="py-3 text-secondary">{row.expires}</td>
                      <td className="py-3 pe-4 text-end">
                        <button 
                          onClick={() => handleContactCustomer(row.customer)}
                          className="btn btn-sm btn-outline-secondary rounded-2 px-3 fw-semibold small bg-white text-dark border-light-subtle shadow-xs"
                          style={{ fontSize: '13px' }}
                        >
                          <PhoneCall size={12} className="me-1.5 inline-block align-text-top" /> Contact
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* 📱 MOBILE OUTREACH CARD STACK */}
            <div className="d-block d-md-none p-2 px-3">
              {expiringSoonList.map((row) => (
                <div key={row.id} className="py-3 border-bottom last-border-none d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <div className="fw-bold text-dark text-truncate">{row.customer}</div>
                    <div className="text-muted small text-truncate">{row.plan}</div>
                    <div className="text-secondary tracking-wide" style={{ fontSize: '12px' }}>
                      Expires: <span className="fw-medium text-dark">{row.expires}</span>
                    </div>
                  </div>
                  <div className="mobile-action-align">
                    <button 
                      onClick={() => handleContactCustomer(row.customer)}
                      className="btn btn-sm btn-outline-secondary rounded-2 px-2.5 py-1.5 fw-semibold d-flex align-items-center justify-content-center bg-white text-dark border-light-subtle shadow-xs"
                      style={{ fontSize: '12px' }}
                    >
                      <PhoneCall size={12} className="me-1" /> Contact
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ─── Visual Analytical Chart Layout Segment Placeholders ─── */}
          <div className="row g-3 g-md-4">
            {/* Revenue Contribution Breakdown Chart Component Container */}
            <div className="col-12 col-md-6">
              <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3 text-center h-100">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <BarChart3 size={16} className="text-secondary flex-shrink-0" />
                  <h6 className="fw-black text-dark mb-0 text-uppercase tracking-wider fs-7 text-start">Revenue by Plan Allocation</h6>
                </div>
                <div className="py-5 my-2 rounded-2 bg-light border border-dashed border-secondary border-opacity-25 text-muted small px-3">
                  Plan distribution graphic module updates dynamically based on checkout pipelines.
                </div>
              </div>
            </div>

            {/* Usage Metrics Breakdown Chart Component Container */}
            <div className="col-12 col-md-6">
              <div className="card border-0 shadow-sm p-3 p-sm-4 bg-white rounded-3 text-center h-100">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <BarChart3 size={16} className="text-secondary flex-shrink-0" />
                  <h6 className="fw-black text-dark mb-0 text-uppercase tracking-wider fs-7 text-start">Usage Distribution Rate (Used vs Sold)</h6>
                </div>
                <div className="py-5 my-2 rounded-2 bg-light border border-dashed border-secondary border-opacity-25 text-muted small px-3">
                  Usage patterns mapping directly from checked session deduction items.
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Internal helper inline custom responsive utility overrides */}
      <style>{`
        .last-border-none:last-child {
          border-bottom: 0 !important;
        }
        @media (max-width: 575.98px) {
          .mobile-report-title {
            font-size: 1.35rem !important;
          }
          .mobile-kpi-value {
            font-size: 1.45rem !important;
          }
        }
        @media (max-width: 360px) {
          .d-none.d-xs-block {
            display: none !important;
          }
          .mobile-action-align {
            width: 100% !important;
            margin-top: 0.25rem;
          }
          .mobile-action-align .btn {
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}

export default MembershipReports;