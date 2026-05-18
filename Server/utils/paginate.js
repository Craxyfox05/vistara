import { Op } from 'sequelize';

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 10;

export const getPagination = (query = {}) => {
  const limit = Math.min(parseInt(query.limit, 10) || DEFAULT_LIMIT, MAX_LIMIT);
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const offset = (page - 1) * limit;
  const cursor = query.cursor ? parseInt(query.cursor, 10) : null;

  const buildMeta = (total, docs = []) => {
    const totalPages = Math.ceil(total / limit);
    const meta = {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    };
    if (cursor !== null && docs.length > 0) {
      meta.nextCursor = docs[docs.length - 1].id;
    }
    return meta;
  };

  return { offset, limit, page, cursor, buildMeta };
};

export const buildCursorFilter = (cursor) => {
  if (!cursor) {return {};}
  return { id: { [Op.gt]: cursor } };
};

export const parseFieldSelect = (select, forbidden = ['password', 'refreshToken']) => {
  if (!select) {return null;}
  const fields = select
    .split(',')
    .map((f) => f.trim())
    .filter((f) => f && !forbidden.includes(f));
  return fields.length ? fields : null;
};
