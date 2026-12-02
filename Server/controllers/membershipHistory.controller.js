import { sequelize } from '../config/sequelize.js';
import logger from '../utils/logger.js';

export const getMembershipHistory = async (req, res, next) => {
  try {
    const rawLimit = parseInt(req.query.limit, 10);
    const limit = (!isNaN(rawLimit) && rawLimit > 0) ? Math.min(rawLimit, 200) : 50;
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const offset = (page - 1) * limit;

    const { startDate, endDate, paymentMode } = req.query;

    // 1. Inspect actual columns present in customer_subscriptions
    const [subCols] = await sequelize.query(`
      SELECT COLUMN_NAME 
      FROM INFORMATION_SCHEMA.COLUMNS 
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'customer_subscriptions'
    `);
    const cols = new Set(subCols.map((c) => c.COLUMN_NAME.toLowerCase()));

    // 2. Resolve field expressions safely
    const modeField = cols.has('payment_method')
      ? 'COALESCE(cs.payment_method, "Cash")'
      : cols.has('payment_mode')
      ? 'COALESCE(cs.payment_mode, "Cash")'
      : cols.has('mode')
      ? 'COALESCE(cs.mode, "Cash")'
      : "'Cash'";

    // Price priority: amount_paid first (used by subscription controller), then other variations
    const customPriceCol = cols.has('amount_paid')
      ? 'cs.amount_paid'
      : cols.has('price_paid')
      ? 'cs.price_paid'
      : cols.has('amount')
      ? 'cs.amount'
      : cols.has('price')
      ? 'cs.price'
      : 'NULL';

    const planIdCol = cols.has('plan_id')
      ? 'cs.plan_id'
      : cols.has('membership_plan_id')
      ? 'cs.membership_plan_id'
      : null;

    const planJoin = planIdCol ? `LEFT JOIN membership_plans mp ON ${planIdCol} = mp.id` : '';

    // Plan Name priority: plan_name saved in customer_subscriptions FIRST, then preset mp.name
    let customNameField = 'NULL';
    if (cols.has('plan_name')) {
      customNameField = 'NULLIF(TRIM(cs.plan_name), "")';
    } else if (cols.has('custom_plan_name')) {
      customNameField = 'NULLIF(TRIM(cs.custom_plan_name), "")';
    } else if (cols.has('membership_name')) {
      customNameField = 'NULLIF(TRIM(cs.membership_name), "")';
    } else if (cols.has('notes')) {
      customNameField = 'NULLIF(TRIM(cs.notes), "")';
    }

    const resolvedPlanName = planIdCol
      ? `COALESCE(${customNameField}, mp.name, "Custom Membership")`
      : `COALESCE(${customNameField}, "Custom Membership")`;

    const dateField = cols.has('created_at')
      ? 'cs.created_at'
      : cols.has('createdat')
      ? 'cs.createdAt'
      : cols.has('start_date')
      ? 'cs.start_date'
      : 'NOW()';

    const activeCondition = cols.has('is_active') ? 'AND cs.is_active = 1' : '';

    // 3. Construct resilient query prioritizing custom price over preset price
    let query = `
      SELECT 
        cs.id,
        CONCAT('MEM-', cs.id) AS displayRef,
        ${cols.has('customer_id') ? 'cs.customer_id' : 'NULL'} AS customerId,
        COALESCE(c.name, 'Registered Member') AS clientName,
        COALESCE(c.mobile, '—') AS clientMobile,
        ${modeField} AS paymentMode,
        'Paid' AS paymentStatus,
        CAST(
          COALESCE(
            NULLIF(${customPriceCol}, 0),
            ${planIdCol ? 'NULLIF(mp.price, 0),' : ''}
            0.00
          ) AS DECIMAL(10,2)
        ) AS amount,
        DATE_FORMAT(${dateField}, '%Y-%m-%d') AS date,
        ${dateField} AS createdAt,
        ${resolvedPlanName} AS planName,
        CONCAT('Purchased: ', ${resolvedPlanName}) AS details
      FROM customer_subscriptions cs
      LEFT JOIN customers c ON ${cols.has('customer_id') ? 'cs.customer_id = c.id' : '1=0'}
      ${planJoin}
      WHERE 1=1 ${activeCondition}
    `;

    const replacements = {};
    if (paymentMode && paymentMode.toUpperCase() !== 'ALL') {
      query += ` AND UPPER(${modeField}) = UPPER(:paymentMode)`;
      replacements.paymentMode = paymentMode;
    }
    if (startDate) {
      query += ` AND DATE(${dateField}) >= :startDate`;
      replacements.startDate = startDate;
    }
    if (endDate) {
      query += ` AND DATE(${dateField}) <= :endDate`;
      replacements.endDate = endDate;
    }

    query += ` ORDER BY ${dateField} DESC`;

    const [rows] = await sequelize.query(query, { replacements });
    const memberships = (rows || []).map((r) => ({
      ...r,
      amount: parseFloat(r.amount || 0),
    }));

    const totalSales = memberships.reduce((acc, curr) => acc + curr.amount, 0);
    const paginatedRows = memberships.slice(offset, offset + limit);

    return res.status(200).json({
      success: true,
      data: {
        memberships: paginatedRows,
        totalSales: parseFloat(totalSales.toFixed(2)),
        totalCount: memberships.length,
      },
      memberships: paginatedRows,
      totalSales: parseFloat(totalSales.toFixed(2)),
      totalCount: memberships.length,
      meta: {
        total: memberships.length,
        page,
        limit,
        totalPages: Math.ceil(memberships.length / limit) || 1,
      },
    });
  } catch (error) {
    logger.error(`Get Membership History Error: ${error.message}`);
    next(error);
  }
};