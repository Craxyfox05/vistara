import { sequelize } from '../config/sequelize.js';
import User from './User.model.js';
import Customer from './Customer.model.js';
import Appointment from './Appointment.model.js';
import Invoice from './Invoice.model.js';
import InvoiceServiceItem from './InvoiceServiceItem.model.js';
import Inventory from './Inventory.model.js';
import Service from './Service.model.js';
import Staff from './Staff.model.js';
import Payment from './Payment.model.js';
import StaffAttendance from './StaffAttendance.model.js';
import CustomerServiceHistory from './CustomerServiceHistory.model.js';
import ServiceStaff from './ServiceStaff.model.js';
import MembershipPlan from './MembershipPlan.model.js';
import CustomerSubscription from './CustomerSubscription.model.js';
import SubscriptionUsage from './SubscriptionUsage.model.js';
import Enquiry from './Enquiry.model.js';
import MembershipSetting from './MembershipSetting.model.js';

// ── User Associations ──────────────────────────────────────────────
User.hasOne(Staff, { foreignKey: 'userId', as: 'staffProfile' });
Staff.belongsTo(User, { foreignKey: 'userId', as: 'userAccount' });

User.hasMany(Invoice, { foreignKey: 'createdBy', as: 'createdInvoices' });
Invoice.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

// ── Customer Associations ──────────────────────────────────────────
Customer.hasMany(Appointment, { foreignKey: 'customerId', as: 'appointments' });
Appointment.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

Customer.hasMany(Invoice, { foreignKey: 'customer_id', as: 'invoices' });
Invoice.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

Customer.belongsToMany(Invoice, {
  through: CustomerServiceHistory,
  foreignKey: 'customerId',
  otherKey: 'invoiceId',
  as: 'serviceHistory',
});
Invoice.belongsToMany(Customer, {
  through: CustomerServiceHistory,
  foreignKey: 'invoiceId',
  otherKey: 'customerId',
  as: 'customers',
});

// ── Service Associations ───────────────────────────────────────────
Appointment.belongsTo(Service, { foreignKey: 'serviceId', as: 'serviceDetail' });
Service.hasMany(Appointment, { foreignKey: 'serviceId', as: 'appointments' });

Service.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
User.hasMany(Service, { foreignKey: 'createdBy', as: 'createdServices' });

Service.belongsToMany(Staff, { through: ServiceStaff, foreignKey: 'serviceId', otherKey: 'staffId', as: 'providers' });
Staff.belongsToMany(Service, { through: ServiceStaff, foreignKey: 'staffId', otherKey: 'serviceId', as: 'services' });

// ── Booking (Appointment) Associations ─────────────────────────────
Invoice.belongsTo(Appointment, { foreignKey: 'bookingId', as: 'booking' });
Appointment.hasOne(Invoice, { foreignKey: 'bookingId', as: 'invoice' });

// ── Payment Associations ───────────────────────────────────────────
Invoice.hasMany(Payment, { foreignKey: 'invoiceId', as: 'payments' });
Payment.belongsTo(Invoice, { foreignKey: 'invoiceId', as: 'invoice' });

// ── Invoice Service Items ──────────────────────────────────────────
Invoice.hasMany(InvoiceServiceItem, { foreignKey: 'invoice_id', as: 'services' });
InvoiceServiceItem.belongsTo(Invoice, { foreignKey: 'invoice_id', as: 'invoice' });

// ── Staff Associations ─────────────────────────────────────────────
Staff.hasMany(Appointment, { foreignKey: 'staffId', as: 'appointments' });
Appointment.belongsTo(Staff, { foreignKey: 'staffId', as: 'staff' });

Staff.hasMany(StaffAttendance, { foreignKey: 'staffId', as: 'attendance' });
StaffAttendance.belongsTo(Staff, { foreignKey: 'staffId', as: 'staff' });

// ── Invoice & Staff Associations ───────────────────────────────────
Invoice.belongsTo(Staff, { foreignKey: 'staff_id', as: 'staff' });
Staff.hasMany(Invoice, { foreignKey: 'staff_id', as: 'invoices' });

// ── Customer Service History ───────────────────────────────────────
CustomerServiceHistory.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });
CustomerServiceHistory.belongsTo(Invoice, { foreignKey: 'invoiceId', as: 'invoice' });

// ── Membership / Subscription Associations ─────────────────────────
Customer.hasMany(CustomerSubscription, { foreignKey: 'customerId', as: 'subscriptions' });
CustomerSubscription.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

MembershipPlan.hasMany(CustomerSubscription, { foreignKey: 'planId', as: 'subscriptions' });
CustomerSubscription.belongsTo(MembershipPlan, { foreignKey: 'planId', as: 'plan' });

CustomerSubscription.hasMany(SubscriptionUsage, { foreignKey: 'subscriptionId', as: 'usages' });
SubscriptionUsage.belongsTo(CustomerSubscription, { foreignKey: 'subscriptionId', as: 'subscription' });

// ── Subscription Usage Associations (Required by Dashboard Ledger) ─
SubscriptionUsage.belongsTo(Service, { foreignKey: 'serviceId', as: 'service' });
Service.hasMany(SubscriptionUsage, { foreignKey: 'serviceId', as: 'subscriptionUsages' });

SubscriptionUsage.belongsTo(Staff, { foreignKey: 'staffId', as: 'staff' });
Staff.hasMany(SubscriptionUsage, { foreignKey: 'staffId', as: 'subscriptionUsages' });

export {
  sequelize,
  User,
  Customer,
  Appointment,
  Invoice,
  InvoiceServiceItem,
  Inventory,
  Payment,
  Service,
  Staff,
  StaffAttendance,
  CustomerServiceHistory,
  ServiceStaff,
  MembershipPlan,
  CustomerSubscription,
  SubscriptionUsage,
  Enquiry,
  MembershipSetting,
};