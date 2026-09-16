import React, { useState, useEffect } from 'react';
import { 
  Download, 
  BarChart3, 
  Users, 
  Calendar, 
  Briefcase, 
  Activity, 
  Clock, 
  ChevronDown, 
  ChevronUp 
} from 'lucide-react';
import { getStaff, getServices, getCustomers, getSalesSummary, getTopServices, getStaffPerformanceReport, getInvoices, getAppointments, getAllAttendance } from './apiService';

const toISODate = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const monthStartStr = toISODate(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
const todayStr = toISODate(new Date());

function ReportsDashboard() {
  // Master Section Hub Navigation
  const [activeMainTab, setActiveMainTab] = useState('revenue');

  // COLLAPSIBLE CONTAINERS STATE
  const [expandedSections, setExpandedSections] = useState({
    dailySales: true,
    serviceRevenue: false,
    staffRevenue: false,
    collectionReport: false,
    apptSummary: true,
    cancellationReport: false,
    visitHistory: true,
    retentionReport: false,
    performanceReport: true,
    attendanceReport: false,
    utilizationReport: false,
  });

  const toggleSection = (sectionName) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionName]: !prev[sectionName],
    }));
  };

  // DAILY SALES SUMMARY FILTERS
  const [startDate11, setStartDate11] = useState(monthStartStr);
  const [endDate11, setEndDate11] = useState(todayStr);
  const [selectedStaff11, setSelectedStaff11] = useState('All');
  const [selectedPaymentMode11, setSelectedPaymentMode11] = useState('All');
  
  // REVENUE BY SERVICE FILTERS
  const [startDate12, setStartDate12] = useState(monthStartStr);
  const [endDate12, setEndDate12] = useState(todayStr);
  const [selectedCategory12, setSelectedCategory12] = useState('All');

  // REVENUE BY STAFF/THERAPIST FILTERS
  const [startDate13, setStartDate13] = useState(monthStartStr);
  const [endDate13, setEndDate13] = useState(todayStr);
  const [selectedStaff13, setSelectedStaff13] = useState('All');
  const [selectedCategory13, setSelectedCategory13] = useState('All');

  // PAYMENT MODE / COLLECTION REPORT FILTERS
  const [startDate14, setStartDate14] = useState(monthStartStr);
  const [endDate14, setEndDate14] = useState(todayStr);
  const [selectedPaymentMode14, setSelectedPaymentMode14] = useState('All');
  const [selectedStaff14, setSelectedStaff14] = useState('All');

  // APPOINTMENT SUMMARY FILTERS
  const [startDate21, setStartDate21] = useState(monthStartStr);
  const [endDate21, setEndDate21] = useState(todayStr);
  const [selectedStatus21, setSelectedStatus21] = useState('All');
  const [selectedStaff21, setSelectedStaff21] = useState('All');
  const [selectedService21, setSelectedService21] = useState('All');

  // CANCELLATION REPORT FILTERS
  const [startDate22, setStartDate22] = useState(monthStartStr);
  const [endDate22, setEndDate22] = useState(todayStr);
  const [selectedReason22, setSelectedReason22] = useState('All');
  const [selectedStaff22, setSelectedStaff22] = useState('All');

  // CUSTOMER VISIT HISTORY FILTERS
  const [selectedCustomer31, setSelectedCustomer31] = useState('All');
  const [startDate31, setStartDate31] = useState(monthStartStr);
  const [endDate31, setEndDate31] = useState(todayStr);

  // CUSTOMER RETENTION / CHURN REPORT FILTERS
  const [inactivityPeriod33, setInactivityPeriod33] = useState('All');
  const [selectedSegment33, setSelectedSegment33] = useState('All');

  // STAFF PERFORMANCE REPORT FILTERS
  const [startDate41, setStartDate41] = useState(monthStartStr);
  const [selectedStaff41, setSelectedStaff41] = useState('All');
  const [selectedCategory41, setSelectedCategory41] = useState('All');

  // STAFF ATTENDANCE & SHIFT FILTERS
  const [startDate43, setStartDate43] = useState(monthStartStr);
  const [endDate43, setEndDate43] = useState(todayStr);
  const [selectedStaff43, setSelectedStaff43] = useState('All');

  // STAFF UTILIZATION FILTERS
  const [startDate44, setStartDate44] = useState(monthStartStr);
  const [selectedStaff44, setSelectedStaff44] = useState('All');

  const [staffRegistry, setStaffRegistry] = useState([]);
  const [servicesRegistry, setServicesRegistry] = useState([]);
  const [categoriesRegistry, setCategoriesRegistry] = useState([]);
  const [customerRegistry, setCustomerRegistry] = useState([]);
  const [loading, setLoading] = useState(true);

  // Real API data — per-section
  const [salesSummaryData, setSalesSummaryData] = useState(null);
  const [dailyInvoices, setDailyInvoices] = useState([]);
  const [topServicesData, setTopServicesData] = useState([]);
  const [staffPerf13, setStaffPerf13] = useState([]);
  const [collectionBreakdown, setCollectionBreakdown] = useState([]);
  const [appts21, setAppts21] = useState([]);
  const [appts22, setAppts22] = useState([]);
  const [appts31, setAppts31] = useState([]);
  const [allInvoices, setAllInvoices] = useState([]);
  const [allAppointments, setAllAppointments] = useState([]);
  const [staffPerf41, setStaffPerf41] = useState([]);
  const [attendance43, setAttendance43] = useState([]);
  const [attendance44, setAttendance44] = useState([]);
  const [appts44, setAppts44] = useState([]);

  useEffect(() => {
    const fetchRegistries = async () => {
      try {
        const [staff, services, clients, inv, appts] = await Promise.all([
          getStaff({ limit: 50 }),
          getServices({ limit: 50 }),
          getCustomers({ limit: 50 }),
          getInvoices({ limit: 50 }),
          getAppointments({ limit: 50 })
        ]);
        setStaffRegistry(staff || []);
        setServicesRegistry(services || []);
        setCustomerRegistry(clients || []);
        setAllInvoices(inv || []);
        setAllAppointments(appts || []);

        const uniqueCategories = [...new Set((services || []).map(s => s.category).filter(Boolean))];
        setCategoriesRegistry(uniqueCategories);
      } catch (err) {
        console.error("Failed to load metadata registries:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchRegistries();
  }, []);

  // Daily Sales Summary
  useEffect(() => {
    let cancelled = false;
    getSalesSummary({ startDate: startDate11, endDate: endDate11 })
      .then(res => { if (!cancelled) setSalesSummaryData(res?.data?.summary || null); })
      .catch(() => { if (!cancelled) setSalesSummaryData(null); });
    getInvoices({ startDate: startDate11, endDate: endDate11, limit: 50 })
      .then(inv => { if (!cancelled) setDailyInvoices(inv || []); })
      .catch(() => { if (!cancelled) setDailyInvoices([]); });
    return () => { cancelled = true; };
  }, [startDate11, endDate11]);

  // Revenue by Service
  useEffect(() => {
    let cancelled = false;
    getTopServices({ startDate: startDate12, endDate: endDate12, limit: 50 })
      .then(res => { if (!cancelled) setTopServicesData(res?.data?.topServices || []); })
      .catch(() => { if (!cancelled) setTopServicesData([]); });
    return () => { cancelled = true; };
  }, [startDate12, endDate12]);

  // Revenue by Staff
  useEffect(() => {
    let cancelled = false;
    getStaffPerformanceReport({ startDate: startDate13, endDate: endDate13, limit: 50 })
      .then(res => { if (!cancelled) setStaffPerf13(res?.data?.staff || []); })
      .catch(() => { if (!cancelled) setStaffPerf13([]); });
    return () => { cancelled = true; };
  }, [startDate13, endDate13]);

  // Collection Report
  useEffect(() => {
    let cancelled = false;
    getSalesSummary({ startDate: startDate14, endDate: endDate14 })
      .then(res => { if (!cancelled) setCollectionBreakdown(res?.data?.paymentBreakdown || []); })
      .catch(() => { if (!cancelled) setCollectionBreakdown([]); });
    return () => { cancelled = true; };
  }, [startDate14, endDate14]);

  // Appointment Summary
  useEffect(() => {
    let cancelled = false;
    getAppointments({ startDate: startDate21, endDate: endDate21, limit: 50 })
      .then(appts => { if (!cancelled) setAppts21(appts || []); })
      .catch(() => { if (!cancelled) setAppts21([]); });
    return () => { cancelled = true; };
  }, [startDate21, endDate21]);

  // Cancellation Report
  useEffect(() => {
    let cancelled = false;
    getAppointments({ startDate: startDate22, endDate: endDate22, limit: 50 })
      .then(appts => { if (!cancelled) setAppts22(appts || []); })
      .catch(() => { if (!cancelled) setAppts22([]); });
    return () => { cancelled = true; };
  }, [startDate22, endDate22]);

  // Visit History
  useEffect(() => {
    let cancelled = false;
    getAppointments({ startDate: startDate31, endDate: endDate31, limit: 50 })
      .then(appts => { if (!cancelled) setAppts31(appts || []); })
      .catch(() => { if (!cancelled) setAppts31([]); });
    return () => { cancelled = true; };
  }, [startDate31, endDate31]);

  // Staff Performance
  useEffect(() => {
    let cancelled = false;
    getStaffPerformanceReport({ startDate: startDate41, limit: 50 })
      .then(res => { if (!cancelled) setStaffPerf41(res?.data?.staff || []); })
      .catch(() => { if (!cancelled) setStaffPerf41([]); });
    return () => { cancelled = true; };
  }, [startDate41]);

  // Staff Attendance
  useEffect(() => {
    let cancelled = false;
    getAllAttendance({ startDate: startDate43, endDate: endDate43, limit: 50 })
      .then(rows => { if (!cancelled) setAttendance43(rows || []); })
      .catch(() => { if (!cancelled) setAttendance43([]); });
    return () => { cancelled = true; };
  }, [startDate43, endDate43]);

  // Staff Utilization
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getAllAttendance({ startDate: startDate44, limit: 50 }),
      getAppointments({ startDate: startDate44, limit: 50 })
    ])
      .then(([rows, appts]) => {
        if (!cancelled) {
          setAttendance44(rows || []);
          setAppts44(appts || []);
        }
      })
      .catch(() => { if (!cancelled) { setAttendance44([]); setAppts44([]); } });
    return () => { cancelled = true; };
  }, [startDate44]);

  // Derived datasets
  const categoryByName = Object.fromEntries((servicesRegistry || []).map(s => [s.serviceName, s.category]));

  const dailySalesData = (dailyInvoices || []).map(inv => ({
    customerName: inv.customer?.name || inv.guestCustomerName || '—',
    serviceSummary: inv.notes || `Invoice #${inv.invoiceNumber}`,
    discountAmount: Number(inv.discount) || 0,
    paymentMode: inv.paymentMode,
    staffName: inv.creator?.name || '—',
    invoiceNumber: inv.invoiceNumber,
    revenueGenerated: Number(inv.finalAmount) || 0,
    date: inv.date
  }));

  const serviceRevenueData = (topServicesData || []).map(s => ({
    serviceName: s.service,
    category: categoryByName[s.service] || '—',
    quantity: s.totalQuantity || 0,
    discounts: 0,
    revenue: s.totalRevenue || 0
  }));

  const staffRevenueData = (staffPerf13 || []).map(s => ({
    staffName: s.name,
    servicesPerformed: s.completedAppointments,
    revenueGenerated: s.totalRevenue || 0,
    categories: s.categories || []
  }));

  const collectionReportData = (collectionBreakdown || []).map(p => ({
    paymentMode: p.mode,
    transactionAmount: p.total || 0,
    transactionCount: p.count || 0,
    receiptName: p.cashier || '—'
  }));

  const appointmentSummaryData = (appts21 || []).map(a => ({
    customerName: a.customer?.name || '—',
    date: a.bookingDate,
    serviceName: a.serviceDetail?.serviceName || '—',
    staffName: a.staff?.name || '—',
    timeSlot: a.slotTime,
    status: a.status
  }));

  const cancellationReportData = (appts22 || [])
    .filter(a => a.status === 'cancelled')
    .map(a => ({
      cancellationDate: a.bookingDate,
      customerName: a.customer?.name || '—',
      serviceName: a.serviceDetail?.serviceName || '—',
      cancelledBy: '—',
      reason: a.notes || '—',
      staffName: a.staff?.name || '—'
    }));

  const customerVisitHistoryData = (appts31 || []).map(a => ({
    customerName: a.customer?.name || '—',
    visitDate: a.bookingDate,
    servicesTaken: a.serviceDetail?.serviceName || '—',
    amountSpent: 0,
    staffPreference: a.staff?.name || '—'
  }));

  const customerRetentionData = (customerRegistry || []).map(c => {
    const visits = (allAppointments || []).filter(a => a.customerId === c.id);
    const spend = (allInvoices || []).filter(i => i.customerId === c.id).reduce((sum, i) => sum + (Number(i.finalAmount) || 0), 0);
    const lastVisitDate = visits.length ? visits.reduce((max, v) => (v.bookingDate > max ? v.bookingDate : max), visits[0].bookingDate) : null;
    const inactivityPeriod = lastVisitDate ? Math.max(0, Math.floor((new Date(todayStr) - new Date(lastVisitDate)) / 86400000)) : 0;
    let segment = 'Churned';
    if (inactivityPeriod <= 30) segment = 'Regular';
    else if (inactivityPeriod <= 60) segment = 'At Risk';
    return {
      customerName: c.name,
      lastVisitDate: lastVisitDate || '—',
      averageVisitFrequency: visits.length ? `${visits.length} visits/mo` : '—',
      totalLifetimeSpend: spend,
      inactivityPeriod,
      segment
    };
  });

  const staffPerformanceRows = (staffPerf41 || []).map(s => ({
    staffName: s.name,
    servicesPerformed: s.completedAppointments,
    revenueGenerated: s.totalRevenue || 0,
    customerRating: s.averageRating ? `${parseFloat(s.averageRating).toFixed(1)} ⭐` : '—',
    rebookingRate: '—',
    categories: s.categories || []
  }));

  const staffAttendanceData = (staffRegistry || []).map(st => {
    const records = (attendance43 || []).filter(r => r.staffId === st.id);
    const latest = records[0] || {};
    return {
      staffName: st.name,
      checkIn: latest.checkIn || '—',
      checkOut: latest.checkOut || '—',
      shiftSchedule: '—',
      leaves: records.filter(r => r.status === 'leave').length
    };
  });

  const staffUtilizationData = (staffRegistry || []).map(st => {
    const presentDays = new Set((attendance44 || []).filter(r => r.staffId === st.id && r.status === 'present').map(r => r.date)).size;
    const availableHours = presentDays * 8;
    const bookedHours = (appts44 || [])
      .filter(a => a.staffId === st.id && a.status !== 'cancelled')
      .reduce((sum, a) => sum + (a.duration || 30), 0) / 60;
    return {
      staffName: st.name,
      availableHours,
      bookedHours: Math.round(bookedHours * 10) / 10,
      idleHours: Math.max(0, Math.round((availableHours - bookedHours) * 10) / 10)
    };
  });

  // Filter handlers
  const filteredSales = dailySalesData.filter(item => {
    if (selectedStaff11 !== 'All' && item.staffName !== selectedStaff11) return false;
    if (selectedPaymentMode11 !== 'All' && item.paymentMode !== selectedPaymentMode11) return false;
    return true;
  });

  const filteredServices = serviceRevenueData.filter(item => {
    if (selectedCategory12 !== 'All' && item.category !== selectedCategory12) return false;
    return true;
  });

  const filteredStaffRevenue = staffRevenueData.filter(item => {
    if (selectedStaff13 !== 'All' && item.staffName !== selectedStaff13) return false;
    if (selectedCategory13 !== 'All' && !(item.categories || []).includes(selectedCategory13)) return false;
    return true;
  });

  const filteredCollections = collectionReportData.filter(item => {
    if (selectedPaymentMode14 !== 'All' && item.paymentMode !== selectedPaymentMode14) return false;
    if (selectedStaff14 !== 'All' && item.receiptName !== selectedStaff14) return false;
    return true;
  });

  const filteredAppointments = appointmentSummaryData.filter(item => {
    if (selectedStatus21 !== 'All' && item.status !== selectedStatus21) return false;
    if (selectedStaff21 !== 'All' && item.staffName !== selectedStaff21) return false;
    if (selectedService21 !== 'All' && item.serviceName !== selectedService21) return false;
    return true;
  });

  const filteredCancellations = cancellationReportData.filter(item => {
    if (selectedReason22 !== 'All' && !item.reason.toLowerCase().includes(selectedReason22.toLowerCase())) return false;
    if (selectedStaff22 !== 'All' && item.staffName !== selectedStaff22) return false;
    return true;
  });

  const filteredVisits = customerVisitHistoryData.filter(item => {
    if (selectedCustomer31 !== 'All' && item.customerName !== selectedCustomer31) return false;
    return true;
  });

  const filteredRetention = customerRetentionData.filter(item => {
    if (inactivityPeriod33 !== 'All') {
      const threshold = parseInt(inactivityPeriod33, 10);
      if (item.inactivityPeriod < threshold) return false;
    }
    if (selectedSegment33 !== 'All' && item.segment !== selectedSegment33) return false;
    return true;
  });

  const filteredStaffPerformance = staffPerformanceRows.filter(item => {
    if (selectedStaff41 !== 'All' && item.staffName !== selectedStaff41) return false;
    if (selectedCategory41 !== 'All' && !(item.categories || []).includes(selectedCategory41)) return false;
    return true;
  });

  const filteredStaffAttendance = staffAttendanceData.filter(item => {
    if (selectedStaff43 !== 'All' && item.staffName !== selectedStaff43) return false;
    return true;
  });

  const filteredStaffUtil = staffUtilizationData.filter(item => {
    if (selectedStaff44 !== 'All' && item.staffName !== selectedStaff44) return false;
    return true;
  });

  // Aggregated totals
  const totalSalesDiscounts = filteredSales.reduce((acc, curr) => acc + curr.discountAmount, 0);
  const totalSalesGrossRevenue = filteredSales.reduce((acc, curr) => acc + (curr.revenueGenerated || 0), 0);
  const totalServicesQuantity = filteredServices.reduce((acc, curr) => acc + curr.quantity, 0);
  const totalServicesDiscounts = filteredServices.reduce((acc, curr) => acc + curr.discounts, 0);
  const totalServicesRevenue = filteredServices.reduce((acc, curr) => acc + curr.revenue, 0);
  const totalStaffRevenueSum = filteredStaffRevenue.reduce((acc, curr) => acc + curr.revenueGenerated, 0);
  const totalCollectionsAmount = filteredCollections.reduce((acc, curr) => acc + curr.transactionAmount, 0);
  const totalCollectionsCount = filteredCollections.reduce((acc, curr) => acc + curr.transactionCount, 0);
  const totalVisitsAmountSpent = filteredVisits.reduce((acc, curr) => acc + curr.amountSpent, 0);
  const totalLifetimeSpendSum = filteredRetention.reduce((acc, curr) => acc + curr.totalLifetimeSpend, 0);
  const totalStaffServicesCount = filteredStaffPerformance.reduce((acc, curr) => acc + curr.servicesPerformed, 0);
  const totalStaffPerformanceRevenue = filteredStaffPerformance.reduce((acc, curr) => acc + curr.revenueGenerated, 0);
  const totalAttendanceLeaves = filteredStaffAttendance.reduce((acc, curr) => acc + curr.leaves, 0);
  const totalAvailableHoursSum = filteredStaffUtil.reduce((acc, curr) => acc + curr.availableHours, 0);
  const totalBookedHoursSum = filteredStaffUtil.reduce((acc, curr) => acc + curr.bookedHours, 0);
  const totalIdleHoursSum = filteredStaffUtil.reduce((acc, curr) => acc + curr.idleHours, 0);

  const handleDownloadSingleInvoice = (invoiceItem) => {
    alert(`Downloading invoice snapshot: ${invoiceItem.invoiceNumber}`);
  };

  // Export engine
  const exportContainerPDF = async (containerId, documentTitle, sectionKey) => {
    try {
      const { default: jsPDF } = await import('jspdf');
      const { default: html2canvas } = await import('html2canvas');
      
      const element = document.getElementById(containerId);
      if (!element) {
        alert("Target container viewport not loaded.");
        return;
      }

      const containerBody = element.querySelector('.collapsible-body');
      let wasHidden = false;

      if (containerBody && (containerBody.classList.contains('d-none') || !expandedSections[sectionKey])) {
        containerBody.classList.remove('d-none');
        wasHidden = true;
      }

      const actionHeader = element.querySelector('.section-action-header');
      if (actionHeader) actionHeader.style.display = 'none';

      const canvas = await html2canvas(element, { scale: 2, useCORS: true });
      
      if (actionHeader) actionHeader.style.display = 'flex';
      if (wasHidden && containerBody) {
        containerBody.classList.add('d-none');
      }

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const imgWidth = 190; 
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(14);
      pdf.text(`VISTARA OPERATIONS REPORT: ${documentTitle.toUpperCase()}`, 10, 15);
      
      pdf.addImage(imgData, 'PNG', 10, 22, imgWidth, imgHeight);
      pdf.save(`Vistara_${documentTitle.replace(/\s+/g, '_')}_Report.pdf`);
    } catch (err) { 
      console.error(err);
      alert("PDF extraction processing crashed."); 
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5 my-auto">
        <div className="spinner-border text-primary" role="status"></div>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED PAGE HEADING (Identical typography to previous pages) ─── */}
      <div className="flex-shrink-0 mb-3 border-bottom pb-2">
        <h3 className="fw-bold text-dark mb-0 fs-4">Business Analytics &amp; Reports</h3>
        <p className="text-muted small mb-0">Review functional analytical sheets with dynamic total rows calculation parameters.</p>
      </div>

      {/* ─── 2. FIXED HUB TABS ─── */}
      <div className="flex-shrink-0 d-flex flex-row gap-2 mb-3 border-bottom pb-2 overflow-x-auto text-nowrap scrollbar-hidden">
        <button onClick={() => setActiveMainTab('revenue')} className={`btn btn-sm px-3 py-2 fw-bold rounded-2 d-flex align-items-center gap-1.5 border-0 ${activeMainTab === 'revenue' ? 'btn-dark' : 'btn-light text-secondary'}`}>
          <BarChart3 size={15} /> Revenue Reports
        </button>
        <button onClick={() => setActiveMainTab('appointments')} className={`btn btn-sm px-3 py-2 fw-bold rounded-2 d-flex align-items-center gap-1.5 border-0 ${activeMainTab === 'appointments' ? 'btn-dark' : 'btn-light text-secondary'}`}>
          <Calendar size={15} /> Booking Reports
        </button>
        <button onClick={() => setActiveMainTab('customers')} className={`btn btn-sm px-3 py-2 fw-bold rounded-2 d-flex align-items-center gap-1.5 border-0 ${activeMainTab === 'customers' ? 'btn-dark' : 'btn-light text-secondary'}`}>
          <Users size={15} /> Customer Reports
        </button>
        <button onClick={() => setActiveMainTab('staff')} className={`btn btn-sm px-3 py-2 fw-bold rounded-2 d-flex align-items-center gap-1.5 border-0 ${activeMainTab === 'staff' ? 'btn-dark' : 'btn-light text-secondary'}`}>
          <Briefcase size={15} /> Staff Reports
        </button>
      </div>

      {/* ─── 3. SCROLLABLE REPORTS VIEWPORT CONTAINER ─── */}
      <div className="flex-grow-1 d-flex flex-column gap-4" style={{ overflowY: 'auto', minHeight: 0, paddingRight: '2px' }}>
        
        {/* REVENUE CLUSTER VIEW */}
        {activeMainTab === 'revenue' && (
          <div className="d-flex flex-column gap-3">
            
            {/* 1. Daily Sales Summary */}
            <div id="section-dailySales" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('dailySales')}>
                  Daily Sales Summary
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-dailySales', 'Daily Sales Summary', 'dailySales')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('dailySales')} className="p-1">
                    {expandedSections.dailySales ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.dailySales ? '' : 'd-none'}`}>
                {salesSummaryData && (
                  <div className="row g-2 mb-3">
                    <div className="col-6 col-md-3"><div className="card border-0 shadow-sm p-2.5 text-center bg-primary bg-opacity-10 h-100"><h6 className="text-muted mb-1 small">Total Invoices</h6><h5 className="fw-bold text-dark mb-0">{salesSummaryData.totalInvoices}</h5></div></div>
                    <div className="col-6 col-md-3"><div className="card border-0 shadow-sm p-2.5 text-center bg-success bg-opacity-10 h-100"><h6 className="text-muted mb-1 small">Total Revenue</h6><h5 className="fw-bold text-success mb-0">₹{salesSummaryData.totalRevenue.toLocaleString()}</h5></div></div>
                    <div className="col-6 col-md-3"><div className="card border-0 shadow-sm p-2.5 text-center bg-danger bg-opacity-10 h-100"><h6 className="text-muted mb-1 small">Total Discount</h6><h5 className="fw-bold text-danger mb-0">₹{salesSummaryData.totalDiscount.toLocaleString()}</h5></div></div>
                    <div className="col-6 col-md-3"><div className="card border-0 shadow-sm p-2.5 text-center bg-warning bg-opacity-10 h-100"><h6 className="text-muted mb-1 small">Avg Order Value</h6><h5 className="fw-bold text-dark mb-0">₹{salesSummaryData.avgOrderValue.toLocaleString()}</h5></div></div>
                  </div>
                )}
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-6 col-md-5"><label className="form-label small fw-bold text-secondary mb-1">Date Horizon</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate11} onChange={e => setStartDate11(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate11} onChange={e => setEndDate11(e.target.value)} /></div></div>
                    <div className="col-12 col-sm-3 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Staff</label><select className="form-select form-select-sm" value={selectedStaff11} onChange={e => setSelectedStaff11(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                    <div className="col-12 col-sm-3 col-md-4"><label className="form-label small fw-bold text-secondary mb-1">Gateway Mode</label><select className="form-select form-select-sm" value={selectedPaymentMode11} onChange={e => setSelectedPaymentMode11(e.target.value)}><option value="All">All Modes</option><option value="Cash">Cash</option><option value="Card">Card</option><option value="UPI">UPI</option><option value="NetBanking">NetBanking</option><option value="Cheque">Cheque</option></select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Customer Name</th>
                        <th className="bg-dark text-white">Service / Product Sales</th>
                        <th className="bg-dark text-white">Discounts</th>
                        <th className="bg-dark text-white">Gross Revenue</th>
                        <th className="bg-dark text-white">Payment Mode</th>
                        <th className="bg-dark text-white">Staff</th>
                        <th className="text-center bg-dark text-white">Invoice</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredSales.map((d, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{d.customerName}</td>
                          <td>{d.serviceSummary}</td>
                          <td className="text-danger fw-semibold">₹{d.discountAmount}</td>
                          <td className="text-success fw-bold">₹{d.revenueGenerated}</td>
                          <td>{d.paymentMode}</td>
                          <td>{d.staffName}</td>
                          <td className="text-center"><button type="button" className="btn btn-sm btn-outline-primary py-1 px-2.5 rounded-2 fw-bold" onClick={() => handleDownloadSingleInvoice(d)}>Download</button></td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td>TOTAL SUMMARY</td>
                        <td>{filteredSales.length} Invoices Listed</td>
                        <td className="text-danger">₹{totalSalesDiscounts.toLocaleString()}</td>
                        <td className="text-success">₹{totalSalesGrossRevenue.toLocaleString()}</td>
                        <td colSpan="3"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 2. Revenue by Service */}
            <div id="section-serviceRevenue" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('serviceRevenue')}>
                  Revenue by Service
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-serviceRevenue', 'Revenue by Service', 'serviceRevenue')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('serviceRevenue')} className="p-1">
                    {expandedSections.serviceRevenue ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.serviceRevenue ? '' : 'd-none'}`}>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-7"><label className="form-label small fw-bold text-secondary mb-1">Date Horizon</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate12} onChange={e => setStartDate12(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate12} onChange={e => setEndDate12(e.target.value)} /></div></div>
                    <div className="col-12 col-sm-5"><label className="form-label small fw-bold text-secondary mb-1">Service Category</label><select className="form-select form-select-sm" value={selectedCategory12} onChange={e => setSelectedCategory12(e.target.value)}><option value="All">All Categories</option>{categoriesRegistry.map((cat, i) => <option key={i} value={cat}>{cat}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Service Name</th>
                        <th className="bg-dark text-white">Category</th>
                        <th className="bg-dark text-white">Quantity</th>
                        <th className="bg-dark text-white">Discounts Applied</th>
                        <th className="bg-dark text-white">Total Revenue</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredServices.map((s, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{s.serviceName}</td>
                          <td><span className="badge bg-light text-secondary border px-2 py-1">{s.category}</span></td>
                          <td>{s.quantity} appointments</td>
                          <td className="text-danger">-₹{s.discounts}</td>
                          <td className="fw-bold text-success">₹{s.revenue}</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td colSpan="2">TOTAL RUNNING AGGREGATE</td>
                        <td>{totalServicesQuantity} Treatments</td>
                        <td className="text-danger">-₹{totalServicesDiscounts.toLocaleString()}</td>
                        <td className="text-success">₹{totalServicesRevenue.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3. Revenue by Staff */}
            <div id="section-staffRevenue" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('staffRevenue')}>
                  Revenue by Staff/Therapist
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-staffRevenue', 'Revenue by Staff', 'staffRevenue')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('staffRevenue')} className="p-1">
                    {expandedSections.staffRevenue ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.staffRevenue ? '' : 'd-none'}`}>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-md-6"><label className="form-label small fw-bold text-secondary mb-1">Date Horizon</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate13} onChange={e => setStartDate13(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate13} onChange={e => setEndDate13(e.target.value)} /></div></div>
                    <div className="col-12 col-sm-6 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Target Staff</label><select className="form-select form-select-sm" value={selectedStaff13} onChange={e => setSelectedStaff13(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                    <div className="col-12 col-sm-6 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Service Category</label><select className="form-select form-select-sm" value={selectedCategory13} onChange={e => setSelectedCategory13(e.target.value)}><option value="All">All Categories</option>{categoriesRegistry.map((cat, i) => <option key={i} value={cat}>{cat}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Staff Name</th>
                        <th className="bg-dark text-white">Services Performed</th>
                        <th className="bg-dark text-white">Revenue Generated</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredStaffRevenue.map((st, i) => (
                        <tr key={i}>
                          <td className="fw-bold text-capitalize">{st.staffName.toLowerCase()}</td>
                          <td>{st.servicesPerformed}</td>
                          <td className="fw-bold text-success">₹{st.revenueGenerated}</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td colSpan="2">COMBINED TEAM REVENUE</td>
                        <td className="text-success">₹{totalStaffRevenueSum.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 4. Payment Mode / Collection Report */}
            <div id="section-collectionReport" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('collectionReport')}>
                  Payment Mode / Collection Report
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-collectionReport', 'Collection Report', 'collectionReport')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('collectionReport')} className="p-1">
                    {expandedSections.collectionReport ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.collectionReport ? '' : 'd-none'}`}>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-md-6"><label className="form-label small fw-bold text-secondary mb-1">Date Horizon</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate14} onChange={e => setStartDate14(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate14} onChange={e => setEndDate14(e.target.value)} /></div></div>
                    <div className="col-12 col-sm-6 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Payment Mode</label><select className="form-select form-select-sm" value={selectedPaymentMode14} onChange={e => setSelectedPaymentMode14(e.target.value)}><option value="All">All Modes</option><option value="Cash">Cash</option><option value="Card">Card</option><option value="UPI">UPI</option><option value="NetBanking">NetBanking</option><option value="Cheque">Cheque</option></select></div>
                    <div className="col-12 col-sm-6 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Cashier/Staff</label><select className="form-select form-select-sm" value={selectedStaff14} onChange={e => setSelectedStaff14(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Payment Mode</th>
                        <th className="bg-dark text-white">Transaction Amount</th>
                        <th className="bg-dark text-white">Transaction Count</th>
                        <th className="bg-dark text-white">Cashier / Receipt Name</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredCollections.map((c, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{c.paymentMode}</td>
                          <td className="fw-bold text-success">₹{c.transactionAmount}</td>
                          <td>{c.transactionCount} transactions</td>
                          <td className="text-capitalize">{c.receiptName.toLowerCase()}</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td>TOTAL LIQUID COLLECTIONS</td>
                        <td className="text-success">₹{totalCollectionsAmount.toLocaleString()}</td>
                        <td>{totalCollectionsCount} Txns Total</td>
                        <td></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* BOOKINGS CLUSTER VIEW */}
        {activeMainTab === 'appointments' && (
          <div className="d-flex flex-column gap-3">
            
            {/* 1. Appointment Summary */}
            <div id="section-apptSummary" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('apptSummary')}>
                  Appointment Summary
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-apptSummary', 'Appointment Summary', 'apptSummary')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('apptSummary')} className="p-1">
                    {expandedSections.apptSummary ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.apptSummary ? '' : 'd-none'}`}>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-md-4"><label className="form-label small fw-bold text-secondary mb-1">Date Range</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate21} onChange={e => setStartDate21(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate21} onChange={e => setEndDate21(e.target.value)} /></div></div>
                    <div className="col-12 col-sm-4 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Status</label><select className="form-select form-select-sm text-capitalize" value={selectedStatus21} onChange={e => setSelectedStatus21(e.target.value)}><option value="All">All Statuses</option><option value="scheduled">Scheduled</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="no-show">No-Show</option></select></div>
                    <div className="col-12 col-sm-4 col-md-2"><label className="form-label small fw-bold text-secondary mb-1">Staff</label><select className="form-select form-select-sm" value={selectedStaff21} onChange={e => setSelectedStaff21(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                    <div className="col-12 col-sm-4 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Service</label><select className="form-select form-select-sm" value={selectedService21} onChange={e => setSelectedService21(e.target.value)}><option value="All">All Services</option>{servicesRegistry.map(ser => <option key={ser.id} value={ser.serviceName}>{ser.serviceName}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-primary text-dark">
                        <th className="bg-primary text-white">Customer Name</th>
                        <th className="bg-primary text-white">Appointment Date</th>
                        <th className="bg-primary text-white">Selected Service</th>
                        <th className="bg-primary text-white">Staff Operator</th>
                        <th className="bg-primary text-white">Time Slot</th>
                        <th className="text-center bg-primary text-white">Status</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredAppointments.map((apt, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{apt.customerName}</td>
                          <td>{apt.date}</td>
                          <td>{apt.serviceName}</td>
                          <td>{apt.staffName}</td>
                          <td>{apt.timeSlot}</td>
                          <td className="text-center"><span className={`badge px-2.5 py-1 text-capitalize ${apt.status === 'completed' ? 'bg-success' : apt.status === 'confirmed' ? 'bg-info text-dark' : 'bg-warning text-dark'}`}>{apt.status}</span></td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td colSpan="5">TOTAL SCHEDULED APPOINTMENTS</td>
                        <td className="text-center bg-dark text-white rounded">{filteredAppointments.length} Bookings</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 2. Cancellation Report */}
            <div id="section-cancellationReport" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('cancellationReport')}>
                  Cancellation Report
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-cancellationReport', 'Cancellation Report', 'cancellationReport')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('cancellationReport')} className="p-1">
                    {expandedSections.cancellationReport ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.cancellationReport ? '' : 'd-none'}`}>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-md-5"><label className="form-label small fw-bold text-secondary mb-1">Date Range</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate22} onChange={e => setStartDate22(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate22} onChange={e => setEndDate22(e.target.value)} /></div></div>
                    <div className="col-12 col-sm-6 col-md-4"><label className="form-label small fw-bold text-secondary mb-1">Reason Pattern</label><select className="form-select form-select-sm" value={selectedReason22} onChange={e => setSelectedReason22(e.target.value)}><option value="All">All Reasons</option><option value="Emergency">Therapist Emergency</option><option value="Schedule">Schedule Change</option><option value="Delayed">Flight Delayed</option></select></div>
                    <div className="col-12 col-sm-6 col-md-3"><label className="form-label small fw-bold text-secondary mb-1">Staff</label><select className="form-select form-select-sm" value={selectedStaff22} onChange={e => setSelectedStaff22(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-danger text-dark">
                        <th className="bg-danger text-white">Customer Name</th>
                        <th className="bg-danger text-white">Cancellation Date</th>
                        <th className="bg-danger text-white">Service Context</th>
                        <th className="bg-danger text-white">Cancelled By</th>
                        <th className="bg-danger text-white">Reason</th>
                        <th className="bg-danger text-white">Assigned Staff</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredCancellations.map((can, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{can.customerName}</td>
                          <td>{can.cancellationDate}</td>
                          <td>{can.serviceName}</td>
                          <td><span className="badge bg-secondary text-capitalize">{can.cancelledBy}</span></td>
                          <td className="fw-medium text-dark">{can.reason}</td>
                          <td className="text-muted">{can.staffName}</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td colSpan="4">TOTAL VOIDED ENTRIES</td>
                        <td colSpan="2">{filteredCancellations.length} Cancelled Slips</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* CUSTOMERS CLUSTER VIEW */}
        {activeMainTab === 'customers' && (
          <div className="d-flex flex-column gap-3">
            
            {/* 1. Customer Visit History */}
            <div id="section-visitHistory" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('visitHistory')}>
                  Customer Visit History
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-visitHistory', 'Customer Visit History', 'visitHistory')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('visitHistory')} className="p-1">
                    {expandedSections.visitHistory ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.visitHistory ? '' : 'd-none'}`}>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-5"><label className="form-label small fw-bold text-secondary mb-1">Select Customer</label><select className="form-select form-select-sm text-capitalize" value={selectedCustomer31} onChange={e => setSelectedCustomer31(e.target.value)}><option value="All">All System Clients</option>{customerRegistry.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}</select></div>
                    <div className="col-12 col-sm-7"><label className="form-label small fw-bold text-secondary mb-1">Date Range Horizon</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate31} onChange={e => setStartDate31(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate31} onChange={e => setEndDate31(e.target.value)} /></div></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Customer Name</th>
                        <th className="bg-dark text-white">Visit Date</th>
                        <th className="bg-dark text-white">Services Taken</th>
                        <th className="bg-dark text-white">Amount Spent</th>
                        <th className="bg-dark text-white">Staff Preference</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredVisits.map((v, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{v.customerName}</td>
                          <td>{v.visitDate}</td>
                          <td>{v.servicesTaken}</td>
                          <td className="fw-bold text-success">₹{v.amountSpent}</td>
                          <td>{v.staffPreference}</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td colSpan="3">TOTAL AMOUNT CHARGED FROM SELECT ENTRIES</td>
                        <td className="text-success" colSpan="2">₹{totalVisitsAmountSpent.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 2. Customer Retention / Churn */}
            <div id="section-retentionReport" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <h5 className="fw-bold text-dark mb-0 fs-6" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('retentionReport')}>
                  Customer Retention / Churn Report
                </h5>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-retentionReport', 'Customer Retention Report', 'retentionReport')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('retentionReport')} className="p-1">
                    {expandedSections.retentionReport ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.retentionReport ? '' : 'd-none'}`}>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-6"><label className="form-label small fw-bold text-secondary mb-1">Inactivity Period</label><select className="form-select form-select-sm" value={inactivityPeriod33} onChange={e => setInactivityPeriod33(e.target.value)}><option value="All">All Inactivity Thresholds</option><option value="1">1 Day Inactive</option><option value="30">30 Days Inactive</option><option value="60">60 Days Inactive</option><option value="90">90 Days Inactive</option></select></div>
                    <div className="col-12 col-sm-6"><label className="form-label small fw-bold text-secondary mb-1">Customer Segment</label><select className="form-select form-select-sm" value={selectedSegment33} onChange={e => setSelectedSegment33(e.target.value)}><option value="All">All Segments</option><option value="Regular">Regular Active</option><option value="At Risk">At Risk Churn</option><option value="Churned">Churned Dormant</option></select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Customer Name</th>
                        <th className="bg-dark text-white">Last Visit Date</th>
                        <th className="bg-dark text-white">Average Visit Frequency</th>
                        <th className="bg-dark text-white">Total Lifetime Spend</th>
                        <th className="text-center bg-dark text-white">Status Flag</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredRetention.map((cr, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{cr.customerName}</td>
                          <td>{cr.lastVisitDate}</td>
                          <td>{cr.averageVisitFrequency}</td>
                          <td className="fw-bold text-success">₹{cr.totalLifetimeSpend}</td>
                          <td className="text-center"><span className={`badge px-2.5 py-1 ${cr.segment === 'Regular' ? 'bg-success' : cr.segment === 'At Risk' ? 'bg-warning text-dark' : 'bg-danger'}`}>{cr.segment} ({cr.inactivityPeriod}d)</span></td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td colSpan="3">TOTAL PORTFOLIO VALUATION (LTV)</td>
                        <td className="text-success" colSpan="2">₹{totalLifetimeSpendSum.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* STAFF CLUSTER VIEW */}
        {activeMainTab === 'staff' && (
          <div className="d-flex flex-column gap-3">
            
            {/* 1. Staff Performance */}
            <div id="section-performanceReport" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('performanceReport')}>
                  <Activity size={18} className="text-primary" />
                  <h5 className="fw-bold text-dark mb-0 fs-6">Staff Performance Report</h5>
                </div>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-performanceReport', 'Staff Performance', 'performanceReport')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('performanceReport')} className="p-1">
                    {expandedSections.performanceReport ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.performanceReport ? '' : 'd-none'}`}>
                <div className="mb-2 text-muted small">Purpose: Evaluate staff productivity and service quality.</div>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-4"><label className="form-label small fw-bold text-secondary mb-1">Date Bounds</label><input type="date" className="form-control form-control-sm" value={startDate41} onChange={e => setStartDate41(e.target.value)} /></div>
                    <div className="col-12 col-sm-4"><label className="form-label small fw-bold text-secondary mb-1">Staff Member</label><select className="form-select form-select-sm" value={selectedStaff41} onChange={e => setSelectedStaff41(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                    <div className="col-12 col-sm-4"><label className="form-label small fw-bold text-secondary mb-1">Service Category</label><select className="form-select form-select-sm" value={selectedCategory41} onChange={e => setSelectedCategory41(e.target.value)}><option value="All">All Categories</option>{categoriesRegistry.map((cat, i) => <option key={i} value={cat}>{cat}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Staff Name</th>
                        <th className="bg-dark text-white">Services Performed</th>
                        <th className="bg-dark text-white">Revenue Generated</th>
                        <th className="bg-dark text-white">Customer Ratings</th>
                        <th className="bg-dark text-white">Rebooking Rate</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredStaffPerformance.map((st, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{st.staffName}</td>
                          <td>{st.servicesPerformed}</td>
                          <td className="fw-bold text-success">₹{st.revenueGenerated}</td>
                          <td>{st.customerRating}</td>
                          <td className="text-primary fw-medium">{st.rebookingRate}</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td>TOTAL OUTPUT</td>
                        <td>{totalStaffServicesCount} Treatments Sum</td>
                        <td className="text-success">₹{totalStaffPerformanceRevenue.toLocaleString()}</td>
                        <td colSpan="2"></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 2. Staff Attendance */}
            <div id="section-attendanceReport" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('attendanceReport')}>
                  <Clock size={18} className="text-success" />
                  <h5 className="fw-bold text-dark mb-0 fs-6">Staff Attendance &amp; Shift Report</h5>
                </div>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-attendanceReport', 'Staff Attendance', 'attendanceReport')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('attendanceReport')} className="p-1">
                    {expandedSections.attendanceReport ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.attendanceReport ? '' : 'd-none'}`}>
                <div className="mb-2 text-muted small">Purpose: Track working hours and attendance history.</div>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-8"><label className="form-label small fw-bold text-secondary mb-1">Date Horizon</label><div className="d-flex gap-2"><input type="date" className="form-control form-control-sm" value={startDate43} onChange={e => setStartDate43(e.target.value)} /><input type="date" className="form-control form-control-sm" value={endDate43} onChange={e => setEndDate43(e.target.value)} /></div></div>
                    <div className="col-12 col-sm-4"><label className="form-label small fw-bold text-secondary mb-1">Target Staff</label><select className="form-select form-select-sm" value={selectedStaff43} onChange={e => setSelectedStaff43(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Staff Name</th>
                        <th className="bg-dark text-white">Check-In Time</th>
                        <th className="bg-dark text-white">Check-Out Time</th>
                        <th className="bg-dark text-white">Shift Schedule</th>
                        <th className="bg-dark text-white">Leaves Tracking</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredStaffAttendance.map((st, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{st.staffName}</td>
                          <td>{st.checkIn}</td>
                          <td>{st.checkOut}</td>
                          <td>{st.shiftSchedule}</td>
                          <td className="text-danger fw-semibold">{st.leaves} days</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td colSpan="4">TOTAL TEAM ABSENCES RECORDED</td>
                        <td className="text-danger">{totalAttendanceLeaves} Leave Days</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* 3. Staff Utilization */}
            <div id="section-utilizationReport" className="border rounded-3 overflow-hidden bg-white shadow-xs">
              <div className="p-3 d-flex justify-content-between align-items-center border-bottom bg-white flex-wrap gap-2">
                <div className="d-flex align-items-center gap-2" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={() => toggleSection('utilizationReport')}>
                  <Briefcase size={18} className="text-info" />
                  <h5 className="fw-bold text-dark mb-0 fs-6">Staff Utilization Report</h5>
                </div>
                <div className="d-flex align-items-center gap-2 section-action-header">
                  <button onClick={() => exportContainerPDF('section-utilizationReport', 'Staff Utilization', 'utilizationReport')} className="btn btn-xs btn-outline-dark d-flex align-items-center gap-1 fw-semibold py-1 px-2.5 rounded-2 small">
                    <Download size={13} /> Export PDF
                  </button>
                  <div style={{ cursor: 'pointer' }} onClick={() => toggleSection('utilizationReport')} className="p-1">
                    {expandedSections.utilizationReport ? <ChevronUp size={18} className="text-secondary" /> : <ChevronDown size={18} className="text-secondary" />}
                  </div>
                </div>
              </div>
              <div className={`p-3 bg-white collapsible-body ${expandedSections.utilizationReport ? '' : 'd-none'}`}>
                <div className="mb-2 text-muted small">Purpose: Measure how efficiently staff time is used (booked vs idle hours).</div>
                <div className="card border-0 shadow-sm p-3 bg-light bg-opacity-50 rounded-3 mb-3">
                  <div className="row g-2 align-items-end">
                    <div className="col-12 col-sm-6"><label className="form-label small fw-bold text-secondary mb-1">Date Bounds</label><input type="date" className="form-control form-control-sm" value={startDate44} onChange={e => setStartDate44(e.target.value)} /></div>
                    <div className="col-12 col-sm-6"><label className="form-label small fw-bold text-secondary mb-1">Select Staff Member</label><select className="form-select form-select-sm" value={selectedStaff44} onChange={e => setSelectedStaff44(e.target.value)}><option value="All">All Staff</option>{staffRegistry.map(st => <option key={st.id} value={st.name}>{st.name}</option>)}</select></div>
                  </div>
                </div>
                <div className="table-responsive" style={{ maxHeight: '460px', overflowY: 'auto', position: 'relative' }}>
                  <table className="table table-hover align-middle bg-white border mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                    <thead style={{ position: 'sticky', top: 0, zIndex: 10 }}>
                      <tr className="table-dark">
                        <th className="bg-dark text-white">Staff Name</th>
                        <th className="bg-dark text-white">Total Available Hours</th>
                        <th className="bg-dark text-white">Booked Hours</th>
                        <th className="bg-dark text-white">Idle Hours</th>
                      </tr>
                    </thead>
                    <tbody style={{ fontSize: '13.5px' }}>
                      {filteredStaffUtil.map((st, i) => (
                        <tr key={i}>
                          <td className="fw-bold">{st.staffName}</td>
                          <td>{st.availableHours} hrs</td>
                          <td className="text-success fw-bold">{st.bookedHours} hrs</td>
                          <td className="text-muted">{st.idleHours} hrs</td>
                        </tr>
                      ))}
                      <tr className="table-secondary fw-bold text-dark border-top border-secondary">
                        <td>TOTAL CAPACITY METRICS</td>
                        <td>{totalAvailableHoursSum} Available Hrs</td>
                        <td className="text-success">{totalBookedHoursSum} Booked Hrs</td>
                        <td className="text-muted">{totalIdleHoursSum} Idle Hrs</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>

      <style>{`
        .scrollbar-hidden::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hidden {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}

export default ReportsDashboard;