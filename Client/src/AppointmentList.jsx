import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom'; 
import { CalendarDays, Search, Plus, Trash2, Clock, CheckCircle2, User, ChevronLeft, ChevronRight, X, Pencil, Filter, RotateCcw, ChevronDown, ChevronUp, ArrowUpDown, ArrowDownWideNarrow, ArrowUpNarrowWide, Calendar } from 'lucide-react';
import { getAppointments, getServices, getStaff, getCustomers, createCustomer, bookAppointment, updateAppointment, cancelAppointment } from './apiService';

const DISPLAY_TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
  '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM',
  '09:00 PM',
];

const formatToYMD = (d) => {
  if (!d) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getTodayDateStr = () => formatToYMD(new Date());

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

const displayTimeToSlot = (displayTime) => {
  const [time, period] = displayTime.split(' ');
  let [hours, minutes] = time.split(':');
  hours = parseInt(hours, 10);
  if (period === 'PM' && hours !== 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${minutes}`;
};

const slotToDisplayTime = (slot) => {
  if (!slot) return '09:00 AM';
  let [hours, minutes] = slot.split(':');
  hours = parseInt(hours, 10);
  const period = hours >= 12 ? 'PM' : 'AM';
  if (hours === 0) hours = 12;
  else if (hours > 12) hours -= 12;
  return `${String(hours).padStart(2, '0')}:${minutes} ${period}`;
};

const formatDateForDisplay = (dateStr) => {
  const { year, month, day } = parseDateParts(dateStr);
  if (!year || !month || !day) return '—';
  const d = new Date(`${year}-${month}-${day}T00:00:00`);
  return isNaN(d.getTime()) ? `${year}-${month}-${day}` : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

function AppointmentList() {
  const navigate = useNavigate(); 
  const [appointments, setAppointments] = useState([]);
  const [services, setServices] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // ─── Filter States ───
  const [searchQuery, setSearchQuery] = useState('');
  
  // Date Range States
  const [dateRangePreset, setDateRangePreset] = useState('all'); // 'today' | 'yesterday' | 'last7' | 'thisMonth' | 'custom' | 'all'
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [filterStatus, setFilterStatus] = useState('all');
  const [filterServiceId, setFilterServiceId] = useState('all');
  const [filterStaffId, setFilterStaffId] = useState('all');

  // ─── Sort State ───
  const [sortOrder, setSortOrder] = useState('desc');

  // Mobile Filter Drawer Toggle
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  // Desktop Popover State
  const [openFilterCol, setOpenFilterCol] = useState(null);
  const popoverRef = useRef(null);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingAppointmentId, setEditingAppointmentId] = useState(null);

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Form State (Default date set to today)
  const [customerName, setCustomerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(getTodayDateStr());
  const [appointmentTime, setAppointmentTime] = useState('09:00 AM');
  const [duration, setDuration] = useState(30);
  const [bookedStaffIds, setBookedStaffIds] = useState([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target)) {
        setOpenFilterCol(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (selectedServiceId) {
      const svc = services.find(s => String(s.id) === String(selectedServiceId));
      if (svc) {
        setDuration(svc.duration || 30);
        const providerIds = (svc.providers || []).map((p) => String(p.id));
        if (selectedStaffId && !providerIds.includes(String(selectedStaffId))) {
          setSelectedStaffId('');
        }
      }
    }
  }, [selectedServiceId, services]);

  useEffect(() => {
    if (!appointmentDate || !appointmentTime) {
      setBookedStaffIds([]);
      return;
    }
    checkStaffAvailability();
  }, [appointmentDate, appointmentTime, selectedServiceId, duration]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, startDate, endDate, filterStatus, filterServiceId, filterStaffId, sortOrder]);

  const applyDatePreset = (preset) => {
    setDateRangePreset(preset);
    const now = new Date();

    if (preset === 'today') {
      const today = formatToYMD(now);
      setStartDate(today);
      setEndDate(today);
    } else if (preset === 'yesterday') {
      const yest = new Date(now);
      yest.setDate(yest.getDate() - 1);
      const yestStr = formatToYMD(yest);
      setStartDate(yestStr);
      setEndDate(yestStr);
    } else if (preset === 'last7') {
      const past = new Date(now);
      past.setDate(past.getDate() - 6);
      setStartDate(formatToYMD(past));
      setEndDate(formatToYMD(now));
    } else if (preset === 'thisMonth') {
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      setStartDate(formatToYMD(firstDay));
      setEndDate(formatToYMD(lastDay));
    } else if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    }
  };

  const filteredStaffByService = (() => {
    if (!selectedServiceId) return staffList;
    const svc = services.find((s) => String(s.id) === String(selectedServiceId));
    if (!svc || !Array.isArray(svc.providers) || svc.providers.length === 0) return staffList;
    const providerIds = new Set(svc.providers.map((p) => String(p.id)));
    return staffList.filter((st) => providerIds.has(String(st.id)));
  })();

  const lookupCustomer = async (field, value) => {
    if (!value || value.length < 2) return;
    try {
      const customersRes = await getCustomers({ search: value, limit: 10 });
      const customers = Array.isArray(customersRes?.data?.customers)
        ? customersRes.data.customers
        : Array.isArray(customersRes?.customers)
        ? customersRes.customers
        : Array.isArray(customersRes)
        ? customersRes
        : [];
      const match = customers.find((c) => {
        const fieldVal = c[field]?.toLowerCase().trim();
        return fieldVal === value.toLowerCase().trim();
      });
      if (match) {
        setCustomerName(match.name || '');
        setEmail(match.email || '');
        setPhone(match.mobile || '');
      }
    } catch {
      // ignore
    }
  };

  const loadAllData = async () => {
    setLoading(true);
    setError('');
    try {
      const [apptsData, svcsData, staffData] = await Promise.all([
        getAppointments({ limit: 50, page: 1 }),
        getServices({ limit: 50 }),
        getStaff({ limit: 50 }),
      ]);
      
      const apptList = Array.isArray(apptsData?.data?.appointments)
        ? apptsData.data.appointments
        : Array.isArray(apptsData?.appointments)
        ? apptsData.appointments
        : Array.isArray(apptsData)
        ? apptsData
        : [];

      const svcList = Array.isArray(svcsData?.data?.services)
        ? svcsData.data.services
        : Array.isArray(svcsData?.services)
        ? svcsData.services
        : Array.isArray(svcsData)
        ? svcsData
        : [];

      const stList = Array.isArray(staffData?.data?.staff)
        ? staffData.data.staff
        : Array.isArray(staffData?.staff)
        ? staffData.staff
        : Array.isArray(staffData)
        ? staffData
        : [];

      setAppointments(apptList);
      setServices(svcList);
      setStaffList(stList);
    } catch (err) {
      setError(err.message || 'Failed to load bookings data.');
    } finally {
      setLoading(false);
    }
  };

  const timeToMinutes = (slot) => {
    const [h, m] = slot.split(':').map(Number);
    return h * 60 + m;
  };

  const checkStaffAvailability = async () => {
    setCheckingAvailability(true);
    try {
      const slotTime = displayTimeToSlot(appointmentTime);
      const proposedStart = timeToMinutes(slotTime);
      const proposedEnd = proposedStart + duration;

      const apptsRes = await getAppointments({ bookingDate: appointmentDate, limit: 50 });
      const appts = Array.isArray(apptsRes?.data?.appointments)
        ? apptsRes.data.appointments
        : Array.isArray(apptsRes?.appointments)
        ? apptsRes.appointments
        : Array.isArray(apptsRes)
        ? apptsRes
        : [];

      const booked = appts
        .filter(a => a.status === 'scheduled' && a.id !== editingAppointmentId)
        .filter(a => {
          const existingStart = timeToMinutes(a.slotTime);
          const existingEnd = existingStart + (a.duration || 30);
          return existingStart < proposedEnd && existingEnd > proposedStart;
        })
        .map(a => a.staffId);
      setBookedStaffIds([...new Set(booked)]);
      if (booked.includes(parseInt(selectedStaffId, 10))) {
        setSelectedStaffId('');
      }
    } catch {
      // ignore
    } finally {
      setCheckingAvailability(false);
    }
  };

  const findOrCreateCustomer = async (name, email, phone) => {
    try {
      const existingCustomersRes = await getCustomers({ search: phone, limit: 10 });
      const existingCustomers = Array.isArray(existingCustomersRes?.data?.customers)
        ? existingCustomersRes.data.customers
        : Array.isArray(existingCustomersRes?.customers)
        ? existingCustomersRes.customers
        : Array.isArray(existingCustomersRes)
        ? existingCustomersRes
        : [];
      const existing = existingCustomers.find(c => c.mobile === phone.trim());
      if (existing) return existing;
    } catch {
      // create new
    }

    const created = await createCustomer({ name: name.trim(), mobile: phone.trim(), email: email.trim() || undefined });
    return created?.data?.customer || created;
  };

  const handleOpenEdit = (app) => {
    setEditingAppointmentId(app.id);
    setCustomerName(app.customer?.name || '');
    setEmail(app.customer?.email || '');
    setPhone(app.customer?.mobile || '');
    setSelectedServiceId(app.serviceId ? String(app.serviceId) : (app.serviceDetail?.id ? String(app.serviceDetail.id) : ''));
    setSelectedStaffId(app.staffId ? String(app.staffId) : (app.staff?.id ? String(app.staff.id) : ''));
    
    const { year, month, day } = parseDateParts(app.bookingDate);
    setAppointmentDate(year && month && day ? `${year}-${month}-${day}` : getTodayDateStr());
    setAppointmentTime(slotToDisplayTime(app.slotTime));
    setDuration(app.duration || 30);
    setError('');
    setShowModal(true);
  };

  const handleScheduleAppointment = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    if (phone.replace(/\D/g, '').length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    try {
      const slotTime = displayTimeToSlot(appointmentTime);

      if (editingAppointmentId) {
        const updateBody = {
          bookingDate: appointmentDate,
          slotTime,
          duration: Number(duration),
          serviceId: selectedServiceId ? parseInt(selectedServiceId, 10) : null,
          staffId: selectedStaffId ? parseInt(selectedStaffId, 10) : null,
        };

        const res = await updateAppointment(editingAppointmentId, updateBody);
        const updated = res?.data?.appointment || res?.appointment || res;

        setAppointments(appointments.map(a => a.id === editingAppointmentId ? { ...a, ...updated, serviceId: updateBody.serviceId, staffId: updateBody.staffId, bookingDate: appointmentDate, slotTime } : a));
        setSuccessMessage('Appointment updated successfully!');
        await loadAllData();
      } else {
        const customer = await findOrCreateCustomer(customerName, email, phone);
        const body = {
          customerId: customer.id,
          bookingDate: appointmentDate,
          slotTime,
          duration,
        };

        if (selectedStaffId) body.staffId = parseInt(selectedStaffId, 10);
        if (selectedServiceId) body.serviceId = parseInt(selectedServiceId, 10);

        const res = await bookAppointment(body);
        const newAppt = res?.data?.appointment || res;
        setAppointments([newAppt, ...appointments]);
        setSuccessMessage('Appointment successfully booked!');
        await loadAllData();
      }

      closeFormModal();
    } catch (err) {
      setError(err.message || 'Failed to save appointment slot.');
    }
  };

  const handleCancelAppointment = async (id, cName) => {
    if (!window.confirm(`Are you sure you want to cancel the appointment for ${cName}?`)) return;

    try {
      await cancelAppointment(id);
      setAppointments(appointments.map(app => app.id === id ? { ...app, status: 'cancelled' } : app));
      setSuccessMessage(`Appointment for ${cName} has been canceled.`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCompleteAppointment = async (appt) => {
    const cName = appt.customer?.name || 'Customer';
    if (!window.confirm(`Mark appointment for ${cName} as completed and generate billing invoice?`)) return;

    try {
      await updateAppointment(appt.id, { status: 'completed' });
      setAppointments(appointments.map(app => app.id === appt.id ? { ...app, status: 'completed' } : app));
      
      const matchedServiceName = getServiceName(appt);
      const matchedService = services.find(s => String(s.id) === String(appt.serviceId));

      navigate('/generate-invoice', {
        state: {
          incomingBooking: {
            customerId: appt.customerId || null,
            customerName: cName,
            customerMobile: appt.customer?.mobile || '',
            staffId: appt.staffId || null,
            staffName: appt.staff?.name || '',
            bookingDate: appt.bookingDate || '',
            initialService: {
              name: matchedServiceName && matchedServiceName !== '—' ? matchedServiceName : '',
              price: matchedService?.price || appt.serviceDetail?.price || 0,
              quantity: 1,
              duration: appt.duration ? `${appt.duration} mins` : '30 mins'
            }
          }
        }
      });
    } catch (err) {
      setError(err.message);
    }
  };

  const closeFormModal = () => {
    setShowModal(false);
    setEditingAppointmentId(null);
    setCustomerName('');
    setEmail('');
    setPhone('');
    setSelectedServiceId('');
    setSelectedStaffId('');
    setAppointmentDate(getTodayDateStr());
    setAppointmentTime('09:00 AM');
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setDateRangePreset('all');
    setStartDate('');
    setEndDate('');
    setFilterStatus('all');
    setFilterServiceId('all');
    setFilterStaffId('all');
    setSortOrder('desc');
    setOpenFilterCol(null);
  };

  const getServiceName = (app) => {
    if (app.serviceDetail?.serviceName) return app.serviceDetail.serviceName;
    const svc = services.find(s => String(s.id) === String(app.serviceId));
    return svc ? svc.serviceName : '—';
  };

  // ─── Multi-Field Filter Evaluation & Sorting ───
  const filteredAppointments = appointments
    .filter((app) => {
      const query = searchQuery.toLowerCase().trim();
      const cName = (app.customer?.name || '').toLowerCase();
      const sName = getServiceName(app).toLowerCase();
      const stName = (app.staff?.name || 'unassigned').toLowerCase();
      const cPhone = String(app.customer?.mobile || '');

      const matchesSearch = !query || (
        cName.includes(query) ||
        sName.includes(query) ||
        stName.includes(query) ||
        cPhone.includes(query)
      );

      // Date Range Match
      const { year: aYear, month: aMonth, day: aDay } = parseDateParts(app.bookingDate);
      const apptDateStr = (aYear && aMonth && aDay) ? `${aYear}-${aMonth}-${aDay}` : '';

      let matchesDate = true;
      if (startDate && apptDateStr < startDate) matchesDate = false;
      if (endDate && apptDateStr > endDate) matchesDate = false;

      const matchesStatus = filterStatus === 'all' || (app.status || '').toLowerCase() === filterStatus.toLowerCase();

      const currentServiceId = app.serviceId ?? app.serviceDetail?.id;
      const matchesService = filterServiceId === 'all' || (currentServiceId != null && String(currentServiceId) === String(filterServiceId));

      const currentStaffId = app.staffId ?? app.staff?.id;
      const matchesStaff = filterStaffId === 'all'
        ? true
        : filterStaffId === 'unassigned'
        ? !currentStaffId
        : (currentStaffId != null && String(currentStaffId) === String(filterStaffId));

      return matchesSearch && matchesDate && matchesStatus && matchesService && matchesStaff;
    })
    .sort((a, b) => {
      const { year: yA, month: mA, day: dA } = parseDateParts(a.bookingDate);
      const { year: yB, month: mB, day: dB } = parseDateParts(b.bookingDate);

      const dateStrA = (yA && mA && dA) ? `${yA}-${mA}-${dA}T${a.slotTime || '00:00'}:00` : (a.createdAt || '1970-01-01');
      const dateStrB = (yB && mB && dB) ? `${yB}-${mB}-${dB}T${b.slotTime || '00:00'}:00` : (b.createdAt || '1970-01-01');

      const timeA = new Date(dateStrA).getTime();
      const timeB = new Date(dateStrB).getTime();

      if (sortOrder === 'asc') {
        return timeA - timeB;
      } else {
        return timeB - timeA;
      }
    });

  const totalItems = filteredAppointments.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentAppointments = filteredAppointments.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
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

  const isFiltered = Boolean(
    searchQuery || 
    startDate ||
    endDate ||
    filterStatus !== 'all' || 
    filterServiceId !== 'all' || 
    filterStaffId !== 'all' ||
    sortOrder !== 'desc'
  );

  const toggleFilterCol = (col, e) => {
    if (e) e.stopPropagation();
    setOpenFilterCol(prev => prev === col ? null : col);
  };

  const renderPaginationBar = () => {
    if (totalPages <= 1) return null;
    return (
      <div className="d-flex align-items-center gap-1">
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
    );
  };

  return (
    <div className="d-flex flex-column h-100 p-3 p-md-4 position-relative" style={{ overflow: 'hidden' }}>
      
      {/* ─── 1. FIXED PAGE HEADING ─── */}
      <div className="flex-shrink-0 d-flex flex-column flex-sm-row justify-content-between align-items-start align-items-sm-center gap-2 mb-3 border-bottom pb-2">
        <div>
          <h3 className="fw-bold text-dark mb-0 fs-4">Appointment Desk</h3>
          <p className="text-muted small mb-0">Book client slots and monitor appointment schedules</p>
        </div>

        <div className="d-flex align-items-center gap-2 w-100 w-sm-auto justify-content-between justify-content-sm-end">
          {/* Desktop Sort Toggle Button */}
          <div className="d-none d-md-flex align-items-center gap-1 bg-white p-1 rounded-2 border shadow-xs">
            <button
              type="button"
              onClick={() => setSortOrder('desc')}
              className={`btn btn-xs px-2.5 py-1 rounded-2 fw-bold border-0 d-inline-flex align-items-center gap-1 ${sortOrder === 'desc' ? 'btn-dark text-white' : 'text-secondary'}`}
              style={{ fontSize: '12px', ...(sortOrder === 'desc' ? { backgroundColor: '#1d352e' } : {}) }}
              title="Sort newest appointments first"
            >
              <ArrowDownWideNarrow size={13} /> Newest First
            </button>
            <button
              type="button"
              onClick={() => setSortOrder('asc')}
              className={`btn btn-xs px-2.5 py-1 rounded-2 fw-bold border-0 d-inline-flex align-items-center gap-1 ${sortOrder === 'asc' ? 'btn-dark text-white' : 'text-secondary'}`}
              style={{ fontSize: '12px', ...(sortOrder === 'asc' ? { backgroundColor: '#1d352e' } : {}) }}
              title="Sort oldest appointments first"
            >
              <ArrowUpNarrowWide size={13} /> Oldest First
            </button>
          </div>

          {/* Mobile Filter Toggle Button */}
          <button 
            type="button"
            onClick={() => setShowMobileFilter(prev => !prev)}
            className="btn btn-sm btn-light border d-flex d-md-none align-items-center gap-1 fw-bold text-dark rounded-2 px-2.5 py-1.5"
            style={{ fontSize: '12px' }}
          >
            <Filter size={14} className="text-primary" />
            <span>Filters {isFiltered && `(Active)`}</span>
            {showMobileFilter ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>

          {isFiltered && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="btn btn-sm btn-light border text-danger d-flex align-items-center gap-1 fw-semibold px-2.5 py-1.5 rounded-2"
              style={{ fontSize: '12px' }}
              title="Reset all active filters"
            >
              <RotateCcw size={13} /> Clear
            </button>
          )}

          <button
            onClick={() => { 
              setEditingAppointmentId(null); 
              setAppointmentDate(getTodayDateStr());
              setShowModal(true); 
            }}
            className="btn btn-primary d-flex align-items-center gap-1.5 fw-bold px-3 py-1.5 shadow-xs text-white rounded-2"
            style={{ fontSize: '13px' }}
          >
            <Plus size={15} /> Schedule
          </button>
        </div>
      </div>

      {successMessage && <div className="flex-shrink-0 alert alert-success border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{successMessage}</div>}
      {error && <div className="flex-shrink-0 alert alert-danger border-0 small py-2 shadow-sm mb-2 rounded-2 fw-semibold">{error}</div>}

      {/* ─── 2. MOBILE FILTER DRAWER ─── */}
      {showMobileFilter && (
        <div className="flex-shrink-0 card border-0 shadow-sm p-3 mb-3 bg-white rounded-3 border d-md-none">
          <div className="d-flex flex-column gap-2.5">
            {/* Sort Order Selector */}
            <div>
              <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '10.5px' }}>Sort Order</label>
              <div className="d-flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setSortOrder('desc')}
                  className={`btn btn-sm flex-grow-1 py-1.5 rounded-2 fw-bold border ${sortOrder === 'desc' ? 'btn-dark text-white' : 'btn-light text-secondary'}`}
                  style={{ fontSize: '12px', ...(sortOrder === 'desc' ? { backgroundColor: '#1d352e' } : {}) }}
                >
                  <ArrowDownWideNarrow size={13} className="me-1" /> Newest First
                </button>
                <button
                  type="button"
                  onClick={() => setSortOrder('asc')}
                  className={`btn btn-sm flex-grow-1 py-1.5 rounded-2 fw-bold border ${sortOrder === 'asc' ? 'btn-dark text-white' : 'btn-light text-secondary'}`}
                  style={{ fontSize: '12px', ...(sortOrder === 'asc' ? { backgroundColor: '#1d352e' } : {}) }}
                >
                  <ArrowUpNarrowWide size={13} className="me-1" /> Oldest First
                </button>
              </div>
            </div>

            {/* Search Input */}
            <div>
              <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '10.5px' }}>Search Customer / Phone</label>
              <div className="input-group">
                <span className="input-group-text bg-light border-0"><Search size={14} className="text-muted" /></span>
                <input 
                  type="text" 
                  className="form-control bg-light border-0 ps-0 text-dark" 
                  placeholder="Type name or phone..." 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{ fontSize: '12.5px' }}
                />
                {searchQuery && (
                  <button type="button" className="input-group-text bg-light border-0 text-muted" onClick={() => setSearchQuery('')}>
                    <X size={13} />
                  </button>
                )}
              </div>
            </div>

            {/* Datetime Range Picker Section */}
            <div>
              <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '10.5px' }}>Date Range Presets</label>
              <div className="d-flex flex-wrap gap-1 mb-2">
                <button type="button" onClick={() => applyDatePreset('today')} className={`btn btn-xs px-2 py-1 rounded-2 border ${dateRangePreset === 'today' ? 'btn-dark text-white' : 'btn-light'}`} style={{ fontSize: '11px' }}>Today</button>
                <button type="button" onClick={() => applyDatePreset('yesterday')} className={`btn btn-xs px-2 py-1 rounded-2 border ${dateRangePreset === 'yesterday' ? 'btn-dark text-white' : 'btn-light'}`} style={{ fontSize: '11px' }}>Yesterday</button>
                <button type="button" onClick={() => applyDatePreset('last7')} className={`btn btn-xs px-2 py-1 rounded-2 border ${dateRangePreset === 'last7' ? 'btn-dark text-white' : 'btn-light'}`} style={{ fontSize: '11px' }}>Last 7 Days</button>
                <button type="button" onClick={() => applyDatePreset('thisMonth')} className={`btn btn-xs px-2 py-1 rounded-2 border ${dateRangePreset === 'thisMonth' ? 'btn-dark text-white' : 'btn-light'}`} style={{ fontSize: '11px' }}>This Month</button>
                <button type="button" onClick={() => setDateRangePreset('custom')} className={`btn btn-xs px-2 py-1 rounded-2 border ${dateRangePreset === 'custom' ? 'btn-primary text-white' : 'btn-light'}`} style={{ fontSize: '11px' }}>Custom Range</button>
              </div>

              <div className="row g-1.5">
                <div className="col-6">
                  <label className="text-muted small" style={{ fontSize: '10.5px' }}>From</label>
                  <input 
                    type="date" 
                    className="form-control form-control-sm bg-light border-0 text-dark"
                    value={startDate}
                    onChange={(e) => { setStartDate(e.target.value); setDateRangePreset('custom'); }}
                    style={{ fontSize: '12px' }}
                  />
                </div>
                <div className="col-6">
                  <label className="text-muted small" style={{ fontSize: '10.5px' }}>To</label>
                  <input 
                    type="date" 
                    className="form-control form-control-sm bg-light border-0 text-dark"
                    value={endDate}
                    onChange={(e) => { setEndDate(e.target.value); setDateRangePreset('custom'); }}
                    style={{ fontSize: '12px' }}
                  />
                </div>
              </div>
            </div>

            {/* Service & Specialist Row */}
            <div className="row g-2">
              <div className="col-6">
                <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '10.5px' }}>Service</label>
                <select className="form-select form-select-sm bg-light border-0 text-dark" value={filterServiceId} onChange={e => setFilterServiceId(e.target.value)} style={{ fontSize: '12px' }}>
                  <option value="all">All Services</option>
                  {services.map(s => <option key={s.id} value={String(s.id)}>{s.serviceName}</option>)}
                </select>
              </div>

              <div className="col-6">
                <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '10.5px' }}>Specialist</label>
                <select className="form-select form-select-sm bg-light border-0 text-dark" value={filterStaffId} onChange={e => setFilterStaffId(e.target.value)} style={{ fontSize: '12px' }}>
                  <option value="all">All Specialists</option>
                  <option value="unassigned">Unassigned</option>
                  {staffList.map(st => <option key={st.id} value={String(st.id)}>{st.name}</option>)}
                </select>
              </div>
            </div>

            {/* Status Option */}
            <div>
              <label className="form-label small fw-bold text-secondary text-uppercase mb-1" style={{ fontSize: '10.5px' }}>Status</label>
              <select className="form-select form-select-sm bg-light border-0 text-dark" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ fontSize: '12px' }}>
                <option value="all">All Statuses</option>
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* ─── 3. ACTIVE FILTERS SUMMARY & PAGINATION STRIP ─── */}
      <div className="flex-shrink-0 d-flex justify-content-between align-items-center mb-2 px-1 flex-wrap gap-2">
        <div className="d-flex align-items-center gap-1.5 flex-wrap">
          <span className="badge bg-light text-secondary border px-2.5 py-1.5 rounded-pill font-monospace" style={{ fontSize: '11.5px' }}>
            Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Bookings
          </span>
          <span className="badge bg-secondary bg-opacity-10 text-secondary border px-2 py-1 rounded-2 d-inline-flex align-items-center gap-1" style={{ fontSize: '11px' }}>
            <ArrowUpDown size={11} /> {sortOrder === 'desc' ? 'Newest First' : 'Oldest First'}
          </span>
          {searchQuery && (
            <span className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle d-inline-flex align-items-center gap-1 px-2 py-1 rounded-2" style={{ fontSize: '11px' }}>
              Search: "{searchQuery}" <X size={12} className="cursor-pointer" onClick={() => setSearchQuery('')} />
            </span>
          )}
          {(startDate || endDate) && (
            <span className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle d-inline-flex align-items-center gap-1 px-2 py-1 rounded-2" style={{ fontSize: '11px' }}>
              Range: {startDate || 'Start'} → {endDate || 'End'} <X size={12} className="cursor-pointer" onClick={() => { setStartDate(''); setEndDate(''); setDateRangePreset('all'); }} />
            </span>
          )}
          {filterServiceId !== 'all' && (
            <span className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle d-inline-flex align-items-center gap-1 px-2 py-1 rounded-2" style={{ fontSize: '11px' }}>
              Service: {services.find(s => String(s.id) === String(filterServiceId))?.serviceName} <X size={12} className="cursor-pointer" onClick={() => setFilterServiceId('all')} />
            </span>
          )}
          {filterStaffId !== 'all' && (
            <span className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle d-inline-flex align-items-center gap-1 px-2 py-1 rounded-2" style={{ fontSize: '11px' }}>
              Specialist: {filterStaffId === 'unassigned' ? 'Unassigned' : staffList.find(st => String(st.id) === String(filterStaffId))?.name} <X size={12} className="cursor-pointer" onClick={() => setFilterStaffId('all')} />
            </span>
          )}
          {filterStatus !== 'all' && (
            <span className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle d-inline-flex align-items-center gap-1 px-2 py-1 rounded-2 text-capitalize" style={{ fontSize: '11px' }}>
              Status: {filterStatus} <X size={12} className="cursor-pointer" onClick={() => setFilterStatus('all')} />
            </span>
          )}
        </div>
        {renderPaginationBar()}
      </div>

      {/* ─── 4. APPOINTMENTS LIST CARD ─── */}
      <div className="flex-grow-1 card border-0 shadow-sm overflow-hidden bg-white border d-flex flex-column" style={{ borderRadius: '12px', minHeight: 0 }}>
        {loading ? (
          <div className="text-center py-5 my-auto">
            <div className="spinner-border text-primary" role="status"></div>
          </div>
        ) : filteredAppointments.length === 0 ? (
          <div className="text-center py-5 my-auto text-muted small">
            {isFiltered ? 'No appointments match the active filters.' : 'No appointment slots currently booked.'}
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="table-responsive flex-grow-1 d-none d-md-block" style={{ overflowY: 'auto', minHeight: 0 }}>
              <table className="table table-hover align-middle mb-0 text-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0 }}>
                <thead style={{ position: 'sticky', top: 0, zIndex: 100, backgroundColor: '#f8f9fa' }}>
                  <tr>
                    
                    {/* 1. CUSTOMER PROFILE */}
                    <th className="px-4 py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa' }}>
                      <div className="d-inline-flex align-items-center gap-1.5 position-relative" ref={openFilterCol === 'customer' ? popoverRef : null}>
                        <span>Customer Profile</span>
                        <button 
                          type="button" 
                          onClick={(e) => toggleFilterCol('customer', e)}
                          className={`btn btn-xs p-1 border-0 rounded-circle ${searchQuery ? 'btn-primary text-white shadow-xs' : 'btn-light text-secondary'}`}
                          title="Search Customer Profile"
                          style={{ width: '22px', height: '22px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Search size={12} />
                        </button>

                        {openFilterCol === 'customer' && (
                          <div 
                            className="position-absolute bg-white shadow-lg border rounded-3 p-2.5 text-none" 
                            style={{ top: '100%', left: 0, zIndex: 120, minWidth: '230px', marginTop: '6px' }}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <label className="form-label text-muted fw-bold mb-1" style={{ fontSize: '10px' }}>SEARCH CUSTOMER / PHONE</label>
                            <div className="d-flex align-items-center gap-1">
                              <input
                                type="text"
                                className="form-control form-control-sm text-dark"
                                placeholder="Type name or phone..."
                                value={searchQuery}
                                autoFocus
                                onChange={(e) => setSearchQuery(e.target.value)}
                                style={{ fontSize: '12px' }}
                              />
                              {searchQuery && (
                                <button type="button" className="btn btn-xs btn-light border" onClick={() => setSearchQuery('')}>
                                  <X size={12} />
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </th>

                    {/* 2. REQUESTED SERVICE */}
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa' }}>
                      <div className="d-inline-flex align-items-center gap-1.5 position-relative" ref={openFilterCol === 'service' ? popoverRef : null}>
                        <span>Requested Service</span>
                        <button 
                          type="button" 
                          onClick={(e) => toggleFilterCol('service', e)}
                          className={`btn btn-xs p-1 border-0 rounded-circle ${filterServiceId !== 'all' ? 'btn-primary text-white shadow-xs' : 'btn-light text-secondary'}`}
                          title="Filter Service"
                          style={{ width: '22px', height: '22px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Filter size={12} />
                        </button>

                        {openFilterCol === 'service' && (
                          <div 
                            className="position-absolute bg-white shadow-lg border rounded-3 p-2.5 text-none" 
                            style={{ top: '100%', left: 0, zIndex: 120, minWidth: '220px', marginTop: '6px' }}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <label className="form-label text-muted fw-bold mb-1" style={{ fontSize: '10px' }}>SELECT SERVICE</label>
                            <select
                              className="form-select form-select-sm"
                              value={filterServiceId}
                              onChange={(e) => setFilterServiceId(e.target.value)}
                              style={{ fontSize: '12px' }}
                            >
                              <option value="all">All Services</option>
                              {services.map((s) => (
                                <option key={s.id} value={String(s.id)}>{s.serviceName}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </th>

                    {/* 3. ASSIGNED SPECIALIST */}
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa' }}>
                      <div className="d-inline-flex align-items-center gap-1.5 position-relative" ref={openFilterCol === 'staff' ? popoverRef : null}>
                        <span>Assigned Specialist</span>
                        <button 
                          type="button" 
                          onClick={(e) => toggleFilterCol('staff', e)}
                          className={`btn btn-xs p-1 border-0 rounded-circle ${filterStaffId !== 'all' ? 'btn-primary text-white shadow-xs' : 'btn-light text-secondary'}`}
                          title="Filter Specialist"
                          style={{ width: '22px', height: '22px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Filter size={12} />
                        </button>

                        {openFilterCol === 'staff' && (
                          <div 
                            className="position-absolute bg-white shadow-lg border rounded-3 p-2.5 text-none" 
                            style={{ top: '100%', left: 0, zIndex: 120, minWidth: '210px', marginTop: '6px' }}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <label className="form-label text-muted fw-bold mb-1" style={{ fontSize: '10px' }}>SELECT SPECIALIST</label>
                            <select
                              className="form-select form-select-sm"
                              value={filterStaffId}
                              onChange={(e) => setFilterStaffId(e.target.value)}
                              style={{ fontSize: '12px' }}
                            >
                              <option value="all">All Specialists</option>
                              <option value="unassigned">Unassigned</option>
                              {staffList.map((st) => (
                                <option key={st.id} value={String(st.id)}>{st.name}</option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </th>

                    {/* 4. BOOKING DATE & TIME + VANILLA DATETIME RANGE PICKER */}
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa' }}>
                      <div className="d-inline-flex align-items-center gap-1.5 position-relative" ref={openFilterCol === 'date' ? popoverRef : null}>
                        <span>Booking Date &amp; Time</span>
                        <button 
                          type="button" 
                          onClick={(e) => toggleFilterCol('date', e)}
                          className={`btn btn-xs p-1 border-0 rounded-circle ${(startDate || endDate) ? 'btn-primary text-white shadow-xs' : 'btn-light text-secondary'}`}
                          title="Filter Date Range"
                          style={{ width: '22px', height: '22px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Filter size={12} />
                        </button>

                        {/* Vanilla Datetime Range Picker Dropdown Box */}
                        {openFilterCol === 'date' && (
                          <div 
                            className="position-absolute bg-white shadow-lg border rounded-3 p-3 text-none" 
                            style={{ top: '100%', left: 0, zIndex: 120, minWidth: '380px', marginTop: '6px' }}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="d-flex justify-content-between align-items-center mb-2 pb-1 border-bottom">
                              <span className="fw-bold text-dark small">Datetime Range Picker</span>
                              <span className="text-muted" style={{ fontSize: '11px' }}>
                                {startDate && endDate ? `${startDate} to ${endDate}` : 'Choose date bounds'}
                              </span>
                            </div>

                            <div className="row g-2">
                              {/* Quick Presets Column */}
                              <div className="col-4 border-end pe-2">
                                <div className="d-flex flex-column gap-1">
                                  <button 
                                    type="button" 
                                    onClick={() => applyDatePreset('today')} 
                                    className={`btn btn-xs text-start py-1.5 px-2 rounded-2 border-0 fw-semibold ${dateRangePreset === 'today' ? 'btn-primary text-white' : 'btn-light text-dark'}`}
                                    style={{ fontSize: '11px' }}
                                  >
                                    Today
                                  </button>
                                  <button 
                                    type="button" 
                                    onClick={() => applyDatePreset('yesterday')} 
                                    className={`btn btn-xs text-start py-1.5 px-2 rounded-2 border-0 fw-semibold ${dateRangePreset === 'yesterday' ? 'btn-primary text-white' : 'btn-light text-dark'}`}
                                    style={{ fontSize: '11px' }}
                                  >
                                    Yesterday
                                  </button>
                                  <button 
                                    type="button" 
                                    onClick={() => applyDatePreset('last7')} 
                                    className={`btn btn-xs text-start py-1.5 px-2 rounded-2 border-0 fw-semibold ${dateRangePreset === 'last7' ? 'btn-primary text-white' : 'btn-light text-dark'}`}
                                    style={{ fontSize: '11px' }}
                                  >
                                    Last 7 Days
                                  </button>
                                  <button 
                                    type="button" 
                                    onClick={() => applyDatePreset('thisMonth')} 
                                    className={`btn btn-xs text-start py-1.5 px-2 rounded-2 border-0 fw-semibold ${dateRangePreset === 'thisMonth' ? 'btn-primary text-white' : 'btn-light text-dark'}`}
                                    style={{ fontSize: '11px' }}
                                  >
                                    This Month
                                  </button>
                                  <button 
                                    type="button" 
                                    onClick={() => setDateRangePreset('custom')} 
                                    className={`btn btn-xs text-start py-1.5 px-2 rounded-2 border-0 fw-semibold ${dateRangePreset === 'custom' ? 'btn-primary text-white' : 'btn-light text-dark'}`}
                                    style={{ fontSize: '11px' }}
                                  >
                                    Custom Range
                                  </button>
                                </div>
                              </div>

                              {/* Custom Date Pickers Column */}
                              <div className="col-8 ps-2 d-flex flex-column justify-content-between">
                                <div className="d-flex flex-column gap-2 mb-2">
                                  <div>
                                    <label className="text-muted small mb-0.5 d-block" style={{ fontSize: '10.5px' }}>Start Date</label>
                                    <input 
                                      type="date"
                                      className="form-control form-control-sm bg-light border text-dark"
                                      value={startDate}
                                      onChange={(e) => { setStartDate(e.target.value); setDateRangePreset('custom'); }}
                                      style={{ fontSize: '12px' }}
                                    />
                                  </div>

                                  <div>
                                    <label className="text-muted small mb-0.5 d-block" style={{ fontSize: '10.5px' }}>End Date</label>
                                    <input 
                                      type="date"
                                      className="form-control form-control-sm bg-light border text-dark"
                                      value={endDate}
                                      onChange={(e) => { setEndDate(e.target.value); setDateRangePreset('custom'); }}
                                      style={{ fontSize: '12px' }}
                                    />
                                  </div>
                                </div>

                                <div className="d-flex gap-1">
                                  {(startDate || endDate) && (
                                    <button 
                                      type="button" 
                                      className="btn btn-xs btn-outline-danger flex-grow-1 d-flex align-items-center justify-content-center gap-1"
                                      onClick={() => { setStartDate(''); setEndDate(''); setDateRangePreset('all'); }}
                                      style={{ fontSize: '11px' }}
                                    >
                                      <X size={12} /> Clear
                                    </button>
                                  )}
                                  <button 
                                    type="button" 
                                    className="btn btn-xs btn-dark flex-grow-1"
                                    onClick={() => setOpenFilterCol(null)}
                                    style={{ fontSize: '11px' }}
                                  >
                                    Apply
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </th>

                    {/* 5. STATUS COLUMN */}
                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold" style={{ backgroundColor: '#f8f9fa' }}>
                      <div className="d-inline-flex align-items-center gap-1.5 position-relative" ref={openFilterCol === 'status' ? popoverRef : null}>
                        <span>Status</span>
                        <button 
                          type="button" 
                          onClick={(e) => toggleFilterCol('status', e)}
                          className={`btn btn-xs p-1 border-0 rounded-circle ${filterStatus !== 'all' ? 'btn-primary text-white shadow-xs' : 'btn-light text-secondary'}`}
                          title="Filter Status"
                          style={{ width: '22px', height: '22px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                        >
                          <Filter size={12} />
                        </button>

                        {openFilterCol === 'status' && (
                          <div 
                            className="position-absolute bg-white shadow-lg border rounded-3 p-2.5 text-none" 
                            style={{ top: '100%', right: 0, zIndex: 120, minWidth: '170px', marginTop: '6px' }}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                          >
                            <label className="form-label text-muted fw-bold mb-1" style={{ fontSize: '10px' }}>SELECT STATUS</label>
                            <select
                              className="form-select form-select-sm"
                              value={filterStatus}
                              onChange={(e) => setFilterStatus(e.target.value)}
                              style={{ fontSize: '12px' }}
                            >
                              <option value="all">All Statuses</option>
                              <option value="scheduled">Scheduled</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          </div>
                        )}
                      </div>
                    </th>

                    <th className="py-3 border-bottom border-light-subtle text-uppercase text-secondary small fw-bold text-center px-4" style={{ backgroundColor: '#f8f9fa' }}>Actions</th>
                  </tr>
                </thead>
                <tbody className="text-dark" style={{ fontSize: '13.5px' }}>
                  {currentAppointments.map((app) => {
                    const isCancelled = app.status === 'cancelled';
                    const isCompleted = app.status === 'completed';

                    return (
                      <tr key={app.id} className={isCancelled ? 'bg-light bg-opacity-50' : ''}>
                        <td className="px-4 py-3">
                          <div className={`fw-bold ${isCancelled ? 'text-secondary' : 'text-primary'}`}>
                            {app.customer?.name || '—'}
                          </div>
                          <span className="text-muted small font-monospace">{app.customer?.mobile || ''}</span>
                        </td>
                        <td className="py-3 fw-semibold text-dark">
                          {getServiceName(app)}
                        </td>
                        <td className="py-3">
                          <span className={`badge ${app.staff?.name ? 'bg-primary bg-opacity-10 text-primary border border-primary-subtle' : 'bg-secondary bg-opacity-10 text-muted'} px-2.5 py-1.5 rounded-2 font-monospace fw-bold`} style={{ fontSize: '12px', letterSpacing: '0.3px' }}>
                            {app.staff?.name || 'Unassigned'}
                          </span>
                        </td>
                        <td className="py-3 fw-medium text-dark">
                          <div className="d-flex align-items-center gap-2">
                            <Clock size={14} className="text-muted flex-shrink-0" />
                            <span>{formatDateForDisplay(app.bookingDate)} — <strong>{slotToDisplayTime(app.slotTime)}</strong></span>
                          </div>
                        </td>
                        <td className="py-3">
                          {isCancelled ? (
                            <span className="badge bg-danger bg-opacity-10 text-danger px-2.5 py-1.5 rounded-2 small fw-bold">Cancelled</span>
                          ) : isCompleted ? (
                            <span className="badge bg-success bg-opacity-10 text-success px-2.5 py-1.5 rounded-2 small fw-bold">Completed</span>
                          ) : (
                            <span className="badge bg-primary bg-opacity-10 text-primary px-2.5 py-1.5 rounded-2 small fw-bold">Scheduled</span>
                          )}
                        </td>
                        <td className="py-3 text-center px-4">
                          <div className="d-flex justify-content-center gap-1">
                            {app.status === 'scheduled' && (
                              <>
                                <button
                                  onClick={() => handleOpenEdit(app)}
                                  className="btn btn-sm btn-outline-primary border-0 rounded-2 p-2 d-inline-flex align-items-center"
                                  title="Edit Appointment"
                                >
                                  <Pencil size={15} />
                                </button>
                                <button
                                  onClick={() => handleCompleteAppointment(app)}
                                  className="btn btn-sm btn-outline-success border-0 rounded-2 p-2 d-inline-flex align-items-center"
                                  title="Mark Completed"
                                >
                                  <CheckCircle2 size={16} />
                                </button>
                                <button
                                  onClick={() => handleCancelAppointment(app.id, app.customer?.name)}
                                  className="btn btn-sm btn-outline-danger border-0 rounded-2 p-2 d-inline-flex align-items-center"
                                  title="Cancel Appointment"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards View */}
            <div className="d-flex flex-column gap-3 d-md-none p-3 flex-grow-1" style={{ overflowY: 'auto' }}>
              {currentAppointments.map((app) => {
                const isCancelled = app.status === 'cancelled';
                const isCompleted = app.status === 'completed';

                return (
                  <div key={app.id} className="card border-0 shadow-sm bg-white p-3 rounded-3 border-start border-4" style={{ borderColor: isCancelled ? '#dc3545' : isCompleted ? '#198754' : '#0d6efd' }}>
                    <div className="d-flex justify-content-between align-items-start mb-2">
                      <div>
                        <h6 className="fw-bold text-dark mb-0">{app.customer?.name || '—'}</h6>
                        <span className="text-muted font-monospace small">{app.customer?.mobile || ''}</span>
                      </div>
                      {isCancelled ? (
                        <span className="badge bg-danger bg-opacity-10 text-danger px-2.5 py-1 rounded-pill small fw-bold">Cancelled</span>
                      ) : isCompleted ? (
                        <span className="badge bg-success bg-opacity-10 text-success px-2.5 py-1 rounded-pill small fw-bold">Completed</span>
                      ) : (
                        <span className="badge bg-primary bg-opacity-10 text-primary px-2.5 py-1 rounded-pill small fw-bold">Scheduled</span>
                      )}
                    </div>

                    <div className="bg-light p-2 rounded-2 mb-2">
                      <div className="text-dark small fw-bold mb-1">
                        Service: <span className="text-primary">{getServiceName(app)}</span>
                      </div>
                      <div className="d-flex align-items-center gap-1.5 text-muted small">
                        <User size={12} /> Specialist: <span className="badge bg-primary bg-opacity-10 text-primary border border-primary-subtle px-2 py-0.5 rounded font-monospace fw-bold" style={{ fontSize: '11px' }}>{app.staff?.name || 'Unassigned'}</span>
                      </div>
                    </div>

                    <div className="d-flex align-items-center justify-content-between border-top pt-2 mt-1">
                      <div className="text-muted small d-flex align-items-center gap-1">
                        <Clock size={12} /> {formatDateForDisplay(app.bookingDate)} — <strong>{slotToDisplayTime(app.slotTime)}</strong>
                      </div>

                      {app.status === 'scheduled' && (
                        <div className="d-flex gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(app)}
                            className="btn btn-sm btn-light border px-2 py-1 text-primary fw-bold"
                            title="Edit"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            onClick={() => handleCompleteAppointment(app)}
                            className="btn btn-sm btn-success px-2 py-1 fw-bold d-flex align-items-center gap-1"
                            style={{ fontSize: '12px' }}
                          >
                            <CheckCircle2 size={13} />
                          </button>
                          <button
                            onClick={() => handleCancelAppointment(app.id, app.customer?.name)}
                            className="btn btn-sm btn-outline-danger px-2 py-1 fw-bold"
                            style={{ fontSize: '12px' }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Pagination Footer */}
            <div className="card-footer bg-white border-top py-2.5 px-3 d-flex justify-content-between align-items-center flex-wrap gap-2 flex-shrink-0">
              <span className="text-muted small">
                Showing {totalItems > 0 ? `${startIndex + 1}–${Math.min(startIndex + itemsPerPage, totalItems)}` : 0} of {totalItems} Bookings
              </span>
              {renderPaginationBar()}
            </div>
          </>
        )}
      </div>

      {/* Appointment Booking / Editing Modal */}
      {showModal && (
        <>
          <div className="modal-backdrop fade show" onClick={closeFormModal} style={{ backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1060 }}></div>
          <div className="modal fade show d-block px-2" tabIndex="-1" style={{ zIndex: 1070 }}>
            <div className="modal-dialog modal-dialog-centered mx-auto" style={{ maxWidth: '540px' }}>
              <div className="modal-content border-0 shadow-lg rounded-3">

                <div className="modal-header border-bottom py-2.5 px-3">
                  <h5 className="modal-title fw-bold text-dark d-flex align-items-center gap-2 fs-6">
                    <CalendarDays size={18} className="text-primary flex-shrink-0" /> 
                    {editingAppointmentId ? 'Edit Scheduled Appointment' : 'Book Appointment Slot'}
                  </h5>
                  <button type="button" className="btn-close" onClick={closeFormModal}></button>
                </div>

                <form onSubmit={handleScheduleAppointment}>
                  <div className="modal-body py-3 max-vh-75 overflow-y-auto">

                    <div className="mb-2.5">
                      <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Customer Full Name</label>
                      <input
                        type="text"
                        className="form-control bg-light border-0 py-2 text-dark"
                        placeholder="Enter client's name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        disabled={Boolean(editingAppointmentId)}
                        required
                        style={{ fontSize: '13px' }}
                      />
                    </div>

                    <div className="row g-2 mb-2.5">
                      <div className="col-12 col-sm-6">
                        <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Email Address <span className="text-muted fw-normal">(Optional)</span></label>
                        <input
                          type="email"
                          className="form-control bg-light border-0 py-2 text-dark"
                          placeholder="client@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          onBlur={() => lookupCustomer('email', email)}
                          disabled={Boolean(editingAppointmentId)}
                          style={{ fontSize: '13px' }}
                        />
                      </div>
                      <div className="col-12 col-sm-6">
                        <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Mobile Number</label>
                        <input
                          type="text"
                          maxLength={10}
                          className="form-control bg-light border-0 py-2 font-monospace text-dark"
                          placeholder="10-digit phone number"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                          onBlur={() => lookupCustomer('mobile', phone)}
                          disabled={Boolean(editingAppointmentId)}
                          required
                          style={{ fontSize: '13px' }}
                        />
                      </div>
                    </div>

                    <div className="mb-2.5">
                      <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Select Service</label>
                      <select
                        className="form-select bg-light border-0 py-2 text-dark"
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        required
                        style={{ fontSize: '13px' }}
                      >
                        <option value="">— Select Service —</option>
                        {services.map((s) => (
                          <option key={s.id} value={String(s.id)}>{s.serviceName}</option>
                        ))}
                      </select>
                    </div>

                    <div className="mb-2.5">
                      <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Assign Specialist <span className="text-muted fw-normal">(Optional)</span></label>
                      <select
                        className="form-select bg-light border-0 py-2 text-dark"
                        value={selectedStaffId}
                        onChange={(e) => setSelectedStaffId(e.target.value)}
                        style={{ fontSize: '13px' }}
                      >
                        <option value="">— Unassigned —</option>
                        {filteredStaffByService.map((st) => {
                          const isBusy = appointmentDate && appointmentTime && bookedStaffIds.includes(st.id);
                          return (
                            <option key={st.id} value={String(st.id)} disabled={isBusy}>
                              {st.name}{isBusy ? ' (Busy)' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="row g-2 mb-2">
                      <div className="col-12 col-sm-6">
                        <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Select Date</label>
                        <input
                          type="date"
                          className="form-control bg-light border-0 py-2 text-dark"
                          value={appointmentDate}
                          onChange={(e) => setAppointmentDate(e.target.value)}
                          required
                          style={{ fontSize: '13px' }}
                        />
                      </div>
                      <div className="col-12 col-sm-6">
                        <label className="form-label small text-secondary fw-bold text-uppercase mb-1" style={{ fontSize: '11px' }}>Available Time</label>
                        <select
                          className="form-select bg-light border-0 py-2 fw-bold text-primary"
                          value={appointmentTime}
                          onChange={(e) => setAppointmentTime(e.target.value)}
                          style={{ fontSize: '13px' }}
                        >
                          {DISPLAY_TIME_SLOTS.map((slot, idx) => (
                            <option key={idx} value={slot}>{slot}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                  </div>

                  <div className="modal-footer border-top py-2 px-3 d-flex justify-content-end gap-2">
                    <button type="button" className="btn btn-sm btn-light border fw-semibold px-3 py-1.5" onClick={closeFormModal} style={{ fontSize: '12px' }}>Cancel</button>
                    <button type="submit" className="btn btn-sm btn-dark text-white fw-bold px-3.5 py-1.5 border-0" style={{ backgroundColor: '#1d352e', fontSize: '12px' }}>
                      {editingAppointmentId ? 'Save Changes' : 'Lock Booking Slot'}
                    </button>
                  </div>
                </form>

              </div>
            </div>
          </div>
        </>
      )}

      {/* Styles */}
      <style>{`
        .text-none { text-transform: none !important; }
        .cursor-pointer { cursor: pointer; }
        .btn-xs { padding: 2px 4px; font-size: 11px; }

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

export default AppointmentList;