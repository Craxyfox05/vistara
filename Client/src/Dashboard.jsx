import React, { useState, useEffect } from 'react';
import { 
  CalendarCheck, 
  Scissors, 
  IndianRupee, 
  RefreshCw, 
  Sparkles, 
  TrendingUp, 
  Clock, 
  ChevronLeft, 
  ChevronRight,
  Phone,
  User
} from 'lucide-react';
import { fetchDashboardData, getAppointments } from './apiService';

function Dashboard() {
  const [data, setData] = useState(null);
  const [allAppointments, setAllAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salesFilter, setSalesFilter] = useState('daily');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const parseDateParts = (raw) => {
    if (!raw) return { year: '', month: '', day: '' };
    if (typeof raw === 'string') {
      const clean = raw.trim().split('T')[0];
      const parts = clean.split('-');
      if (parts.length === 3 && parts[0].length === 4) {
        return {
          year: String(parts[0]),
          month: String(parts[1]).padStart(2, '0'),
          day: String(parts[2]).padStart(2, '0')
        };
      }
    }
    const d = new Date(raw);
    if (isNaN(d.getTime())) return { year: '', month: '', day: '' };
    return {
      year: String(d.getFullYear()),
      month: String(d.getMonth() + 1).padStart(2, '0'),
      day: String(d.getDate()).padStart(2, '0')
    };
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashData, apptRes] = await Promise.all([
        fetchDashboardData(),
        getAppointments({ limit: 1000, page: 1 }),
      ]);

      setData(dashData);

      let list = [];
      if (Array.isArray(apptRes)) {
        list = apptRes;
      } else if (apptRes?.data?.appointments && Array.isArray(apptRes.data.appointments)) {
        list = apptRes.data.appointments;
      } else if (apptRes?.appointments && Array.isArray(apptRes.appointments)) {
        list = apptRes.appointments;
      } else if (dashData?.upcomingAppointments && Array.isArray(dashData.upcomingAppointments)) {
        list = dashData.upcomingAppointments;
      }

      const formatted = list.map((a, index) => ({
        id: a.id || index + 1,
        name: a.customer?.name || a.customerName || a.name || 'Valued Client',
        phone: a.customer?.mobile || a.customerPhone || a.phone || '—',
        rawDate: a.bookingDate || a.date || '',
        rawTime: a.slotTime || a.time || '00:00',
        date: a.bookingDate 
          ? `${a.bookingDate} ${a.slotTime ? `@ ${a.slotTime}` : ''}`.trim()
          : (a.date || '—'),
        status: a.status || 'Scheduled',
        createdAt: a.createdAt || ''
      }));

      // Sort: Newest First (Descending by date & time)
      formatted.sort((a, b) => {
        const { year: yA, month: mA, day: dA } = parseDateParts(a.rawDate);
        const { year: yB, month: mB, day: dB } = parseDateParts(b.rawDate);

        const dateStrA = (yA && mA && dA) 
          ? `${yA}-${mA}-${dA}T${a.rawTime}:00` 
          : (a.createdAt || '1970-01-01');
        const dateStrB = (yB && mB && dB) 
          ? `${yB}-${mB}-${dB}T${b.rawTime}:00` 
          : (b.createdAt || '1970-01-01');

        const timeA = new Date(dateStrA).getTime();
        const timeB = new Date(dateStrB).getTime();

        return timeB - timeA;
      });

      setAllAppointments(formatted);
      setCurrentPage(1);
    } catch (err) {
      console.error("Failed to load records:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="d-flex flex-column justify-content-center align-items-center h-100 text-muted gap-2">
        <RefreshCw size={26} className="animate-spin text-success" /> 
        <span className="fw-semibold small" style={{ color: '#1d352e' }}>
          Synchronizing Vistara Live Ledger...
        </span>
      </div>
    );
  }

  const salonHealth = data?.salonHealth || {};
  const revenueDisplay = salesFilter === 'weekly' 
    ? (salonHealth.weeklyRevenue || salonHealth.revenue || '₹0')
    : (salonHealth.dailyRevenue || salonHealth.revenue || '₹0');

  const totalItems = allAppointments.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentAppointments = allAppointments.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
      const viewport = document.getElementById('dashboard-table-viewport');
      if (viewport) viewport.scrollTop = 0;
      const mobileViewport = document.getElementById('dashboard-mobile-viewport');
      if (mobileViewport) mobileViewport.scrollTop = 0;
    }
  };

  const getPaginationGroup = () => {
    let pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (currentPage <= 3) {
        pages = [1, 2, 3, 4, '...', totalPages];
      } else if (currentPage >= totalPages - 2) {
        pages = [1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
      } else {
        pages = [1, '...', currentPage - 1, currentPage, currentPage + 1, '...', totalPages];
      }
    }
    return pages;
  };

  return (
    <div className="d-flex flex-column h-100 p-2.5 p-md-3 position-relative" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. COMPACT FIXED HEADER ─── */}
      <div className="flex-shrink-0 d-flex justify-content-between align-items-center mb-2 pb-1.5 border-bottom gap-2">
        <div className="d-flex align-items-center gap-2">
          <h3 className="fw-bold text-dark mb-0 fs-5">Vistara Spa &amp; Wellness Console</h3>
          <Sparkles size={16} className="text-warning flex-shrink-0" />
        </div>

        <button 
          type="button"
          onClick={loadData} 
          className="btn btn-sm btn-white border shadow-xs d-inline-flex align-items-center gap-1.5 px-2.5 py-1 text-dark fw-semibold bg-white rounded-2 flex-shrink-0"
          style={{ fontSize: '11.5px', whiteSpace: 'nowrap' }}
        >
          <RefreshCw size={12} className="text-secondary" /> <span>Refresh Status</span>
        </button>
      </div>

      {/* ─── 2. COMPACT SINGLE HORIZONTAL LINE KPI METRICS (Width adjusted: Occupancy smaller, Sales larger) ─── */}
      <div className="flex-shrink-0 row g-1.5 g-md-2 mb-2">
        
        {/* Todays Bookings (col-4) */}
        <div className="col-4">
          <div className="card h-100 border-0 shadow-sm p-2 p-md-2.5 bg-white rounded-3 border">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-uppercase fw-bold text-secondary text-truncate" style={{ fontSize: '9.5px', letterSpacing: '0.03em' }}>
                Bookings
              </span>
              <div className="rounded-circle p-1 flex-shrink-0 d-flex align-items-center justify-content-center" style={{ backgroundColor: '#e8f5e9', color: '#1d352e' }}>
                <CalendarCheck size={13} />
              </div>
            </div>
            <h4 className="text-dark fw-bold m-0 fs-5">
              {totalItems}
            </h4>
            <div className="text-success small fw-semibold text-truncate mt-0.5" style={{ fontSize: '10px' }}>
              <TrendingUp size={11} className="d-none d-sm-inline me-1" />
              <span>Total recorded</span>
            </div>
          </div>
        </div>

        {/* Station Occupancy Rate (col-3: Made smaller) */}
        <div className="col-3">
          <div className="card h-100 border-0 shadow-sm p-2 p-md-2.5 bg-white rounded-3 border">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-uppercase fw-bold text-secondary text-truncate" style={{ fontSize: '9.5px', letterSpacing: '0.03em' }}>
                Occupancy
              </span>
              <div className="rounded-circle p-1 flex-shrink-0 bg-info bg-opacity-10 text-info d-flex align-items-center justify-content-center">
                <Scissors size={13} />
              </div>
            </div>
            <h4 className="text-dark fw-bold m-0 fs-5">
              {salonHealth.occupancy || 0}%
            </h4>
            <div className="progress rounded-pill bg-light mt-1.5" style={{ height: '4px' }}>
              <div 
                className="progress-bar rounded-pill transition-all" 
                role="progressbar" 
                style={{ width: `${salonHealth.occupancy || 0}%`, backgroundColor: '#1d352e' }}
              ></div>
            </div>
          </div>
        </div>

        {/* Gross Counter Sales (col-5: Made slightly larger to fit amounts cleanly) */}
        <div className="col-5">
          <div className="card h-100 border-0 shadow-sm p-2 p-md-2.5 bg-white rounded-3 border">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <span className="text-uppercase fw-bold text-secondary text-truncate" style={{ fontSize: '9.5px', letterSpacing: '0.03em' }}>
                Gross Sales
              </span>
              <div className="rounded-circle p-1 flex-shrink-0 bg-success bg-opacity-10 text-success d-flex align-items-center justify-content-center">
                <IndianRupee size={13} />
              </div>
            </div>

            <div className="d-flex justify-content-between align-items-center gap-1">
              <h4 className="text-dark fw-bold m-0 fs-5 text-truncate">
                {revenueDisplay}
              </h4>

              <div className="d-inline-flex gap-0.5 bg-light p-0.5 rounded-2 border flex-shrink-0">
                <button 
                  type="button" 
                  className={`btn btn-xs py-0 px-1.5 fw-bold rounded-1 ${salesFilter === 'daily' ? 'bg-white text-dark shadow-xs' : 'text-secondary border-0'}`}
                  style={{ fontSize: '9.5px', lineHeight: '1.4' }}
                  onClick={() => setSalesFilter('daily')}
                >
                  D
                </button>
                <button 
                  type="button" 
                  className={`btn btn-xs py-0 px-1.5 fw-bold rounded-1 ${salesFilter === 'weekly' ? 'bg-white text-dark shadow-xs' : 'text-secondary border-0'}`}
                  style={{ fontSize: '9.5px', lineHeight: '1.4' }}
                  onClick={() => setSalesFilter('weekly')}
                >
                  W
                </button>
              </div>
            </div>
            <span className="text-muted d-block text-truncate mt-0.5" style={{ fontSize: '9.5px' }}>
              {salesFilter === 'weekly' ? 'Weekly sales' : 'Today total'}
            </span>
          </div>
        </div>

      </div>

      {/* ─── 3. STATIC CONTAINER CARD WITH EXPANDED VIEWPORT FOR TABLE & SLIDER ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm bg-white rounded-3 border d-flex flex-column overflow-hidden" style={{ minHeight: 0 }}>
        
        {/* Card Header Strip */}
        <div className="card-header bg-white border-bottom py-2 px-3 d-flex align-items-center justify-content-between flex-shrink-0">
          <div className="d-flex align-items-center gap-1.5">
            <div className="rounded-circle p-1" style={{ backgroundColor: '#e8f5e9', color: '#1d352e' }}>
              <Clock size={14} />
            </div>
            <span className="text-dark fw-bold" style={{ fontSize: '13px' }}>
              Upcoming Appointments
            </span>
          </div>
          <span className="badge bg-light text-secondary border px-2 py-0.5 rounded-pill font-monospace" style={{ fontSize: '11px' }}>
            Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Bookings
          </span>
        </div>

        {/* Card Body with Full Scroll Viewport */}
        {currentAppointments.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            No appointments available.
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div 
              id="dashboard-table-viewport"
              className="table-responsive flex-grow-1 d-none d-md-block" 
              style={{ overflowY: 'auto', minHeight: 0 }}
            >
              <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 10, backgroundColor: '#f8f9fa' }}>
                  <tr className="text-uppercase text-secondary small fw-bold">
                    <th className="px-4 py-2.5 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Client Name</th>
                    <th className="py-2.5 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Mobile Number</th>
                    <th className="py-2.5 border-bottom border-light-subtle" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Appointment Date</th>
                    <th className="pe-4 py-2.5 border-bottom border-light-subtle text-end" style={{ backgroundColor: '#f8f9fa', fontSize: '11px', letterSpacing: '0.05em' }}>Status</th>
                  </tr>
                </thead>
                <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                  {currentAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td className="px-4 py-2.5 fw-bold text-dark">{appointment.name}</td>
                      <td className="py-2.5 font-monospace text-secondary">{appointment.phone}</td>
                      <td className="py-2.5 text-secondary font-monospace">{appointment.date}</td>
                      <td className="pe-4 py-2.5 text-end">
                        <span className={`badge px-2.5 py-1 rounded-pill fw-bold text-capitalize ${
                          appointment.status?.toLowerCase() === 'completed' 
                            ? 'bg-success bg-opacity-10 text-success' 
                            : ['cancelled', 'canceled'].includes(appointment.status?.toLowerCase()) 
                            ? 'bg-danger bg-opacity-10 text-danger' 
                            : 'bg-primary bg-opacity-10 text-primary'
                        }`} style={{ fontSize: '11px' }}>
                          {appointment.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div 
              id="dashboard-mobile-viewport"
              className="d-flex flex-column gap-2 d-md-none flex-grow-1 p-2.5 overflow-y-auto" 
              style={{ minHeight: 0 }}
            >
              {currentAppointments.map((appointment) => {
                const status = (appointment.status || 'scheduled').toLowerCase();
                const isCompleted = status === 'completed';
                const isCancelled = ['cancelled', 'canceled'].includes(status);

                return (
                  <div 
                    key={appointment.id}
                    className="card border shadow-xs rounded-3 p-2.5 bg-white border-start border-4"
                    style={{ borderColor: isCompleted ? '#198754' : isCancelled ? '#dc3545' : '#0d6efd' }}
                  >
                    <div className="d-flex justify-content-between align-items-start mb-1.5">
                      <div>
                        <h6 className="fw-bold text-dark mb-0 d-flex align-items-center gap-1.5" style={{ fontSize: '13px' }}>
                          <User size={12} className="text-secondary flex-shrink-0" />
                          <span>{appointment.name}</span>
                        </h6>
                        <span className="text-muted font-monospace small d-flex align-items-center gap-1 mt-0.5" style={{ fontSize: '11px' }}>
                          <Phone size={10} className="text-muted flex-shrink-0" />
                          <span>{appointment.phone}</span>
                        </span>
                      </div>

                      <span className={`badge px-2 py-0.5 rounded-pill fw-bold text-capitalize ${
                        isCompleted 
                          ? 'bg-success bg-opacity-10 text-success' 
                          : isCancelled 
                          ? 'bg-danger bg-opacity-10 text-danger' 
                          : 'bg-primary bg-opacity-10 text-primary'
                      }`} style={{ fontSize: '10px' }}>
                        {appointment.status}
                      </span>
                    </div>

                    <div className="bg-light p-1.5 rounded-2 text-secondary small d-flex align-items-center gap-1.5 font-monospace" style={{ fontSize: '11px' }}>
                      <Clock size={11} className="text-muted flex-shrink-0" />
                      <span>{appointment.date}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ─── 4. BOTTOM SLIDER CONTROLS ─── */}
        <div className="card-footer bg-white border-top py-2 px-3 d-flex justify-content-center align-items-center flex-shrink-0">
          <div className="d-flex align-items-center gap-1.5">
            <button 
              type="button"
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="custom-page-arrow"
              title="Previous Page"
            >
              <ChevronLeft size={15} />
            </button>

            <div className="custom-pagination-bar">
              {getPaginationGroup().map((pageNumber, idx) => {
                if (pageNumber === '...') {
                  return <span key={idx} className="custom-page-dots">...</span>;
                }
                const isActive = currentPage === Number(pageNumber);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePageChange(Number(pageNumber))}
                    className={`custom-page-btn ${isActive ? 'active' : ''}`}
                  >
                    {pageNumber}
                  </button>
                );
              })}
            </div>

            <button 
              type="button"
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              className="custom-page-arrow"
              title="Next Page"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

      </div>

      {/* Embedded Styles */}
      <style>{`
        .shadow-xs { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05); }

        .custom-page-arrow {
          width: 30px !important;
          height: 30px !important;
          border-radius: 50% !important;
          background: #f1f3f5 !important;
          border: none !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          color: #495057 !important;
          cursor: pointer !important;
        }
        .custom-page-arrow:hover:not(:disabled) {
          background: #e2e6ea !important;
        }
        .custom-page-arrow:disabled {
          opacity: 0.4 !important;
          cursor: not-allowed !important;
        }

        .custom-pagination-bar {
          background: #f1f3f5 !important;
          border-radius: 20px !important;
          padding: 2px 6px !important;
          display: flex !important;
          align-items: center !important;
          gap: 2px !important;
        }

        .custom-page-btn {
          min-width: 26px !important;
          height: 26px !important;
          border-radius: 6px !important;
          border: none !important;
          background: transparent !important;
          color: #6c757d !important;
          font-size: 12px !important;
          font-weight: 600 !important;
          display: flex !important;
          align-items: center !important;
          justify-content: center !important;
          cursor: pointer !important;
        }
        .custom-page-btn.active {
          background: #0d6efd !important;
          color: #ffffff !important;
        }

        .custom-page-dots {
          color: #868e96 !important;
          padding: 0 3px !important;
          font-size: 12px !important;
        }
      `}</style>

    </div>
  );
}

export default Dashboard;